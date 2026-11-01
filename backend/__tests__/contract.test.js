import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import app from '../app.js';
import pool from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.join(__dirname, '..');
const frontendSrc = path.join(backendRoot, '..', 'frontend', 'src');

const normalizePath = (p) => p.replace(/:[^/]+/g, '*').replace(/\$\{[^}]+\}/g, '*').replace(/\/+$/, '') || '/';

function collectBackendRoutes() {
  const routesDir = path.join(backendRoot, 'routes');
  const files = fs.readdirSync(routesDir).filter((f) => f.endsWith('.js'));

  const routesByFile = {};
  for (const f of files) {
    const src = fs.readFileSync(path.join(routesDir, f), 'utf8');
    const routes = [];
    const re = /router\.(get|post|put|delete|patch)\(\s*'([^']+)'/g;
    let m;
    while ((m = re.exec(src))) {
      routes.push({ method: m[1].toUpperCase(), path: m[2] });
    }
    routesByFile[f] = routes;
  }

  const indexSrc = fs.readFileSync(path.join(routesDir, 'index.js'), 'utf8');
  const appSrc = ['app.js', 'index.js']
    .map((f) => {
      try { return fs.readFileSync(path.join(backendRoot, f), 'utf8'); } catch { return ''; }
    })
    .join('\n');
  const appMount = appSrc.match(/app\.use\(\s*'([^']+)'\s*,\s*routes\s*\)/);
  const appPrefix = appMount ? appMount[1] : '';

  const mounts = [];
  const mountRe = /router\.use\(\s*'([^']+)'\s*,\s*(\w+)/g;
  let m;
  while ((m = mountRe.exec(indexSrc))) {
    mounts.push({ prefix: m[1], module: m[2] });
  }

  const result = new Set();
  for (const mount of mounts) {
    const routes = routesByFile[`${mount.module}.js`] || [];
    for (const r of routes) {
      const full = appPrefix + (mount.prefix === '/' ? '' : mount.prefix) + r.path;
      result.add(`${r.method} ${normalizePath(full)}`);
    }
  }
  // Rotas definidas direto em routes/index.js (ex.: /status)
  for (const r of routesByFile['index.js'] || []) {
    result.add(`${r.method} ${normalizePath(appPrefix + r.path)}`);
  }
  return result;
}

function collectFrontendCalls() {
  const calls = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === '__tests__') continue;
        walk(full);
      } else if (/\.jsx?$/.test(entry.name)) {
        const src = fs.readFileSync(full, 'utf8');

        const fetchRe = /fetch\(\s*`([^`]*\$\{API_BASE_URL\}[^`]*)`/g;
        let m;
        while ((m = fetchRe.exec(src))) {
          const p = m[1].replace(/^\$\{API_BASE_URL\}/, '');
          const after = src.slice(m.index + m[0].length, m.index + m[0].length + 250);
          const methodMatch = after.match(/method:\s*['"`]([A-Za-z]+)['"`]/);
          calls.push({ method: methodMatch ? methodMatch[1].toUpperCase() : 'GET', path: p, file: entry.name });
        }

        // url = `${API_BASE_URL}...` (ex.: Admin.jsx monta url/método em variáveis
        // separadas). O método vale o último atribuído entre esta url e a próxima.
        const urlRe = /url\s*=\s*`([^`]*\$\{API_BASE_URL\}[^`]*)`/g;
        const urlMatches = [...src.matchAll(urlRe)];
        for (let i = 0; i < urlMatches.length; i++) {
          const match = urlMatches[i];
          const p = match[1].replace(/^\$\{API_BASE_URL\}/, '');
          const nextUrlIdx = i + 1 < urlMatches.length ? urlMatches[i + 1].index : match.index + 300;
          const between = src.slice(match.index, nextUrlIdx);
          const methodMatches = [...between.matchAll(/method\s*=\s*['"`]([A-Za-z]+)['"`]/g)];
          const method = methodMatches.length
            ? methodMatches[methodMatches.length - 1][1].toUpperCase()
            : 'POST';
          calls.push({ method, path: p, file: entry.name, via: 'url-var' });
        }
      }
    }
  };
  walk(frontendSrc);
  return calls;
}

const backendRoutes = collectBackendRoutes();
const frontendCalls = collectFrontendCalls();

describe('contrato FE×BE: paths e métodos', () => {
  it('encontra rotas no backend e chamadas no frontend', () => {
    expect(backendRoutes.size).toBeGreaterThan(0);
    expect(frontendCalls.length).toBeGreaterThan(0);
  });

  it('todo path chamado pelo frontend existe no backend', () => {
    const backendPaths = new Set([...backendRoutes].map((r) => r.split(' ')[1]));
    const missing = frontendCalls
      .map((c) => normalizePath(c.path))
      .filter((p) => !backendPaths.has(p));
    expect(missing).toEqual([]);
  });

  it('todo par (método, path) do frontend existe no backend', () => {
    const missing = frontendCalls
      .map((c) => `${c.method} ${normalizePath(c.path)} (${c.file})`)
      .filter((entry) => {
        const key = entry.replace(/ \(.*\)$/, '');
        return !backendRoutes.has(key);
      });
    expect(missing).toEqual([]);
  });
});

describe('contrato FE×BE: API real respondendo', () => {
  let server;
  let base;

  beforeAll((done) => {
    server = app.listen(0, () => {
      base = `http://127.0.0.1:${server.address().port}`;
      done();
    });
  });

  afterAll(async () => {
    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }
    await new Promise((resolve) => server.close(resolve));
    // O smoke test de request-password-reset usa o pool real; encerra
    // para o processo do jest não ficar preso com a conexão ociosa.
    await pool.end();
  });

  it('POST /api/login espera { email } (não { name })', async () => {
    const res = await fetch(`${base}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'qualquer' }),
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toMatch(/email/i);
  });

  it('GET /api/me existe e exige token', async () => {
    const res = await fetch(`${base}/api/me`);
    expect(res.status).toBe(401);
  });

  it('GET /api/admin/all_indicados existe e exige token', async () => {
    const res = await fetch(`${base}/api/admin/all_indicados`);
    expect(res.status).toBe(401);
  });

  it('GET /api/admin/list_users existe e exige token de admin', async () => {
    const res = await fetch(`${base}/api/admin/list_users`);
    expect(res.status).toBe(401);
  });

  it('DELETE /api/admin/indicados/:id existe e exige token de admin', async () => {
    const res = await fetch(`${base}/api/admin/indicados/1`, { method: 'DELETE' });
    expect(res.status).toBe(401);
  });

  it('POST /api/request-password-reset responde 200 para email inexistente', async () => {
    const res = await fetch(`${base}/api/request-password-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nao-existe-contract-test@amigo.com' }),
    });
    expect(res.status).toBe(200);
  });

  it('GET /api/status responde', async () => {
    const res = await fetch(`${base}/api/status`);
    expect(res.status).toBe(200);
  });
});

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';

// FRONTEND_URL com barra final é um caso real de configuração na Vercel.
process.env.FRONTEND_URL = 'https://amigo-lvlb.vercel.app/';

const app = (await import('../app.js')).default;
const { default: pool } = await import('../config/db.js');

describe('CORS', () => {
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
    await pool.end();
  });

  it('aceita a origem sem barra final mesmo quando FRONTEND_URL termina com /', async () => {
    const res = await fetch(`${base}/api/status`, {
      headers: { Origin: 'https://amigo-lvlb.vercel.app' },
    });

    expect(res.headers.get('access-control-allow-origin')).toBe(
      'https://amigo-lvlb.vercel.app'
    );
  });

  it('não libera origem diferente', async () => {
    const res = await fetch(`${base}/api/status`, {
      headers: { Origin: 'https://outro-exemplo.com' },
    });

    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });
});

import { test, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import User from '../components/User.jsx';

const user = { id: 1, name: 'User', email: 'test@test.com', admin: false };

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  globalThis.fetch = vi.fn();
  delete window.location;
  window.location = { href: '' };
});

function getInput(name) {
  return document.querySelector(`input[name="${name}"]`);
}

function renderAsUser(indicadosResponse = []) {
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.setItem('token', 'fake-token');
  globalThis.fetch.mockImplementation((url) => {
    if (String(url).includes('/api/me')) {
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(user) });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve(indicadosResponse) });
  });
  render(<User />);
}

test("User - redireciona para #login se não logado", () => {
  render(<User />);
  expect(window.location.href).toBe('#login');
});

test("User - redireciona para #admin se for admin", () => {
  localStorage.setItem('user', JSON.stringify({ name: 'User', admin: true }));
  localStorage.setItem('token', 'fake-token');
  render(<User />);
  expect(window.location.href).toBe('#admin');
});

test("User - mostra Carregando...", () => {
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.setItem('token', 'fake-token');
  globalThis.fetch.mockReturnValue(new Promise(() => { }));
  render(<User />);
  expect(screen.getByText('Carregando...')).toBeDefined();
});

test("User - mostra mensagem quando vazio", async () => {
  renderAsUser();
  expect(await screen.findByText('Você ainda não tem indicados.')).toBeDefined();
});

test("User - renderiza painel se for user comum", () => {
  renderAsUser();
  expect(screen.getByText('Minha Conta')).toBeDefined();
  expect(screen.getByText('Olá, User')).toBeDefined();
  expect(screen.getByText('Meus Indicados')).toBeDefined();
});

test("User - logout limpa localStorage e redireciona", () => {
  renderAsUser();
  fireEvent.click(screen.getByText('Sair'));
  expect(localStorage.getItem('token')).toBeNull();
  expect(localStorage.getItem('user')).toBeNull();
  expect(window.location.href).toBe('#home');
});

test("User - fetch indicados com sucesso", async () => {
  renderAsUser([
    { id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 100, image: null }
  ]);
  expect(await screen.findByText('Filme A')).toBeDefined();
  expect(screen.getByText('Categoria: Filme')).toBeDefined();
  expect(screen.getByText('Posição: 1')).toBeDefined();
  expect(screen.getByText('Pontos: 100')).toBeDefined();
});

test("User - toggle formulário com + Adicionar", async () => {
  renderAsUser();
  expect(screen.queryByText('Adicionar Indicado')).toBeNull();

  fireEvent.click(screen.getByText('+ Adicionar'));
  expect(screen.getByText('Adicionar Indicado')).toBeDefined();
  expect(screen.getByText('Cancelar')).toBeDefined();
  expect(getInput('name')).toBeDefined();
  expect(getInput('category')).toBeDefined();
  expect(getInput('place')).toBeNull();
  expect(getInput('points')).toBeNull();
  [1, 2, 3, 4, 5].forEach((p) => {
    expect(screen.getByRole('button', { name: String(p) })).toBeDefined();
  });
  expect(screen.getByText('1º = 5 pontos · 5º = 1 ponto')).toBeDefined();

  fireEvent.click(screen.getByText('Cancelar'));
  expect(screen.queryByText('Adicionar Indicado')).toBeNull();
});

test("User - selecionar posição mostra os pontos correspondentes", async () => {
  renderAsUser();
  fireEvent.click(screen.getByText('+ Adicionar'));

  fireEvent.click(screen.getByRole('button', { name: '1' }));
  expect(screen.getByText('1º lugar = 5 pontos')).toBeDefined();

  fireEvent.click(screen.getByRole('button', { name: '5' }));
  expect(screen.getByText('5º lugar = 1 ponto')).toBeDefined();
});

test("User - submit indicado com sucesso calcula pontos pela posição", async () => {
  renderAsUser();
  globalThis.fetch
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ message: 'Indicado adicionado' }) })
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([{ id: 1, name: 'Filme B', category: 'Série', place: 2, points: 4, image: null }]) });
  fireEvent.click(screen.getByText('+ Adicionar'));
  fireEvent.change(getInput('name'), { target: { value: 'Filme B' } });
  fireEvent.change(getInput('category'), { target: { value: 'Série' } });
  fireEvent.click(screen.getByRole('button', { name: '2' }));
  fireEvent.click(screen.getByText('Adicionar Indicado'));
  await waitFor(() => {
    expect(screen.getByText('Filme B')).toBeDefined();
  });
  const post = globalThis.fetch.mock.calls.find((c) => c[1]?.method === 'POST');
  expect(post[0]).toBe('http://localhost:3001/api/indicados');
  expect(JSON.parse(post[1].body)).toEqual({
    name: 'Filme B',
    category: 'Série',
    place: 2,
    points: 4,
    user_id: 1,
  });
});

test("User - submit sem selecionar posição mostra erro e não chama a API", async () => {
  renderAsUser();
  fireEvent.click(screen.getByText('+ Adicionar'));
  fireEvent.change(getInput('name'), { target: { value: 'Filme' } });
  fireEvent.change(getInput('category'), { target: { value: 'Filme' } });
  fireEvent.click(screen.getByText('Adicionar Indicado'));
  expect(await screen.findByText('Selecione a posição de 1 a 5')).toBeDefined();
  expect(globalThis.fetch.mock.calls.some((c) => c[1]?.method === 'POST')).toBe(false);
});

test("User - submit indicado com erro", async () => {
  renderAsUser();
  globalThis.fetch.mockResolvedValueOnce({ ok: false, json: () => Promise.resolve({ error: 'Erro ao adicionar' }) });
  fireEvent.click(screen.getByText('+ Adicionar'));
  fireEvent.change(getInput('name'), { target: { value: 'Filme' } });
  fireEvent.change(getInput('category'), { target: { value: 'Filme' } });
  fireEvent.click(screen.getByRole('button', { name: '1' }));
  fireEvent.click(screen.getByText('Adicionar Indicado'));
  await waitFor(() => {
    expect(screen.getByText('Erro ao adicionar')).toBeDefined();
  });
});

test("User - mostra imagem do indicado se tiver", async () => {
  renderAsUser([
    { id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 100, image: 'https://img.com/1.jpg' }
  ]);
  await waitFor(() => {
    const img = screen.getByAltText('Filme A');
    expect(img).toBeDefined();
    expect(img.src).toBe('https://img.com/1.jpg');
  });
});

test("User - indicados com erro no fetch", async () => {
  const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.setItem('token', 'fake-token');
  globalThis.fetch.mockImplementation(() => Promise.reject(new Error('Network error')));
  render(<User />);
  await waitFor(() => {
    expect(consoleSpy).toHaveBeenCalled();
    expect(screen.getByText('Você ainda não tem indicados.')).toBeDefined();
  });
  consoleSpy.mockRestore();
});

test("User - links Voltar para Home e Alterar Senha", () => {
  renderAsUser();
  expect(screen.getByText('Voltar para Home')).toBeDefined();
  expect(screen.getByText('Alterar Senha')).toBeDefined();
});

test("User - redireciona para #login se token inválido (401 no /me)", async () => {
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.setItem('token', 'expired-token');
  globalThis.fetch.mockResolvedValue({ ok: false, status: 401, json: () => Promise.resolve({ error: 'Token inválido' }) });
  render(<User />);
  await waitFor(() => {
    expect(window.location.href).toBe('#login');
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });
});

test("User - redireciona para #admin se backend diz que é admin", async () => {
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.setItem('token', 'fake-token');
  globalThis.fetch.mockImplementation((url) => {
    if (String(url).includes('/api/me')) {
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ id: 1, name: 'User', admin: true }) });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
  });
  render(<User />);
  await waitFor(() => {
    expect(window.location.href).toBe('#admin');
  });
});

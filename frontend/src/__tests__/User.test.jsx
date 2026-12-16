import { test, expect, beforeEach, vi } from 'vitest';
import { API_BASE_URL } from '../utils/api';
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
  expect(post[0]).toBe(`${API_BASE_URL}/api/indicados`);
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

function renderVoting(votingResponse) {
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.setItem('token', 'fake-token');
  globalThis.fetch.mockImplementation((url, options = {}) => {
    if (String(url).includes('/api/me')) {
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(user) });
    }
    if (String(url).includes('/api/user_list_indicados')) {
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    }
    if (String(url).includes('/api/voting') && options.method === 'POST') {
      return Promise.resolve({ ok: true, status: 201, json: () => Promise.resolve({ message: 'Voto registrado com sucesso' }) });
    }
    if (String(url).includes('/api/voting')) {
      return Promise.resolve({ ok: true, json: () => Promise.resolve(votingResponse) });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
  });
  render(<User />);
}

test("User - votação vazia mostra mensagem", async () => {
  renderVoting({ indicados: [], myVotes: [] });
  expect(await screen.findByText('Nenhum indicado aberto para votação no momento.')).toBeDefined();
});

test("User - votação por categoria: posições e confirmação indo para a próxima", async () => {
  renderVoting({
    indicados: [
      { id: 1, name: 'filme a', category: 'filme', points: 5, image: null },
      { id: 2, name: 'filme b', category: 'filme', points: 4, image: null },
      { id: 3, name: 'serie c', category: 'serie', points: 3, image: null },
    ],
    myVotes: [],
  });

  expect(await screen.findByText(/Categoria 1 de 2/)).toBeDefined();
  expect(screen.getByText('filme')).toBeDefined();
  expect(screen.getByText('filme a')).toBeDefined();
  expect(screen.getByText('filme b')).toBeDefined();

  // card filme a → posição 1, card filme b → posição 2
  fireEvent.click(screen.getAllByRole('button', { name: '1' })[0]);
  fireEvent.click(screen.getAllByRole('button', { name: '2' })[1]);
  fireEvent.click(screen.getByText('Confirmar e próxima'));

  expect(await screen.findByText(/Categoria 2 de 2/)).toBeDefined();
  expect(screen.getByText('serie')).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: '1' }));
  fireEvent.click(screen.getByText('Confirmar voto'));

  await waitFor(() => {
    expect(screen.getByText('Votação confirmada em todas as categorias!')).toBeDefined();
  });

  const posts = globalThis.fetch.mock.calls.filter((c) => c[1]?.method === 'POST');
  expect(posts).toHaveLength(2);
  expect(posts[0][0]).toBe(`${API_BASE_URL}/api/voting`);
  expect(JSON.parse(posts[0][1].body)).toEqual({
    category: 'filme',
    votes: [
      { indicado_id: 1, place: 1 },
      { indicado_id: 2, place: 2 },
    ],
  });
  expect(JSON.parse(posts[1][1].body)).toEqual({
    category: 'serie',
    votes: [{ indicado_id: 3, place: 1 }],
  });
});

test("User - confirmar sem posicionar todos mostra erro e não vota", async () => {
  renderVoting({
    indicados: [
      { id: 1, name: 'filme a', category: 'filme', points: 5, image: null },
      { id: 2, name: 'filme b', category: 'filme', points: 4, image: null },
    ],
    myVotes: [],
  });

  expect(await screen.findByText(/Categoria 1 de 1/)).toBeDefined();
  fireEvent.click(screen.getByText('Confirmar voto'));

  expect(await screen.findByText('Posicione todos os indicados antes de confirmar')).toBeDefined();
  expect(globalThis.fetch.mock.calls.some((c) => c[1]?.method === 'POST')).toBe(false);
});

test("User - voto anterior é pré-preenchido nas posições", async () => {
  renderVoting({
    indicados: [
      { id: 1, name: 'filme a', category: 'filme', points: 5, image: null },
      { id: 2, name: 'filme b', category: 'filme', points: 4, image: null },
    ],
    myVotes: [
      { indicado_id: 1, place: 2 },
      { indicado_id: 2, place: 1 },
    ],
  });

  expect(await screen.findByText(/Categoria 1 de 1/)).toBeDefined();
  const selectedButtons = document.querySelectorAll('.place-option.selected');
  expect(selectedButtons).toHaveLength(2);
  expect(selectedButtons[0].textContent).toBe('2');
  expect(selectedButtons[1].textContent).toBe('1');
});

test("User - indicados repetidos somam pontos na lista do usuário", async () => {
  renderAsUser([
    { id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 5, image: null },
    { id: 2, name: 'Filme A', category: 'Filme', place: 2, points: 4, image: null },
  ]);
  expect(await screen.findByText('Filme A')).toBeDefined();
  expect(screen.getByText('Posições: 1º, 2º')).toBeDefined();
  expect(screen.getByText('Pontos: 9 (soma de 2 indicações)')).toBeDefined();
});

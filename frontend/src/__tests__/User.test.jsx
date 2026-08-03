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

function renderAsUser() {
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.setItem('token', 'fake-token');
  render(<User />);
}

test("User - redireciona para #login se não logado", () => {
  render(<User />);
  expect(window.location.href).toBe('#login');
});

test("User - redireciona para #admin se for admin", () => {
  localStorage.setItem('user', JSON.stringify({ name: 'User', admin: true }));
  render(<User />);
  expect(window.location.href).toBe('#admin');
});

test("User - mostra Carregando...", () => {
  globalThis.fetch.mockReturnValue(new Promise(() => { }));
  renderAsUser();
  expect(screen.getByText('Carregando...')).toBeDefined();
});

test("User - mostra mensagem quando vazio", async () => {
  globalThis.fetch.mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });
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
  globalThis.fetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve([
      { id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 100, image: null }
    ])
  });
  renderAsUser();
  expect(await screen.findByText('Filme A')).toBeDefined();
  expect(screen.getByText('Categoria: Filme')).toBeDefined();
  expect(screen.getByText('Posição: 1')).toBeDefined();
  expect(screen.getByText('Pontos: 100')).toBeDefined();
});

test("User - toggle formulário com + Adicionar", async () => {
  globalThis.fetch.mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });
  renderAsUser();
  expect(screen.queryByText('Adicionar Indicado')).toBeNull();

  fireEvent.click(screen.getByText('+ Adicionar'));
  expect(screen.getByText('Adicionar Indicado')).toBeDefined();
  expect(screen.getByText('Cancelar')).toBeDefined();
  expect(getInput('name')).toBeDefined();
  expect(getInput('category')).toBeDefined();
  expect(getInput('place')).toBeDefined();
  expect(getInput('points')).toBeDefined();

  fireEvent.click(screen.getByText('Cancelar'));
  expect(screen.queryByText('Adicionar Indicado')).toBeNull();
});

test("User - submit indicado com sucesso", async () => {
  globalThis.fetch
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([]) })
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ message: 'Indicado adicionado' }) })
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([{ id: 1, name: 'Filme B', category: 'Série', place: 2, points: 80, image: null }]) });
  renderAsUser();
  fireEvent.click(screen.getByText('+ Adicionar'));
  fireEvent.change(getInput('name'), { target: { value: 'Filme B' } });
  fireEvent.change(getInput('category'), { target: { value: 'Série' } });
  fireEvent.change(getInput('place'), { target: { value: '2' } });
  fireEvent.change(getInput('points'), { target: { value: '80' } });
  fireEvent.click(screen.getByText('Adicionar Indicado'));
  await waitFor(() => {
    expect(screen.getByText('Filme B')).toBeDefined();
  });
});

test("User - submit indicado com erro", async () => {
  globalThis.fetch
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([]) })
    .mockResolvedValueOnce({ ok: false, json: () => Promise.resolve({ error: 'Erro ao adicionar' }) });
  renderAsUser();
  fireEvent.click(screen.getByText('+ Adicionar'));
  fireEvent.change(getInput('name'), { target: { value: 'Filme' } });
  fireEvent.change(getInput('category'), { target: { value: 'Filme' } });
  fireEvent.change(getInput('place'), { target: { value: '1' } });
  fireEvent.change(getInput('points'), { target: { value: '50' } });
  fireEvent.click(screen.getByText('Adicionar Indicado'));
  await waitFor(() => {
    expect(screen.getByText('Erro ao adicionar')).toBeDefined();
  });
});

test("User - mostra imagem do indicado se tiver", async () => {
  globalThis.fetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve([
      { id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 100, image: 'https://img.com/1.jpg' }
    ])
  });
  renderAsUser();
  await waitFor(() => {
    const img = screen.getByAltText('Filme A');
    expect(img).toBeDefined();
    expect(img.src).toBe('https://img.com/1.jpg');
  });
});

test("User - indicados com erro no fetch", async () => {
  const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
  renderAsUser();
  globalThis.fetch.mockRejectedValue(new Error('Network error'));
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

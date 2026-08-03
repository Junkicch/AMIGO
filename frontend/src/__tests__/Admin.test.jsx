import { test, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Admin from '../components/Admin.jsx';

const adminUser = { id: 1, name: 'Admin', email: 'admin@test.com', admin: true };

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

function renderAsAdmin() {
  localStorage.setItem('user', JSON.stringify(adminUser));
  localStorage.setItem('token', 'fake-token');
  render(<Admin />);
}

test("Admin - redireciona para #login se não logado", () => {
  render(<Admin />);
  expect(window.location.href).toBe('#login');
});

test("Admin - redireciona para #user se não for admin", () => {
  localStorage.setItem('user', JSON.stringify({ name: 'User', admin: false }));
  render(<Admin />);
  expect(window.location.href).toBe('#user');
});

test("Admin - renderiza painel se for admin", () => {
  renderAsAdmin();
  expect(screen.getByText('Painel Admin')).toBeDefined();
  expect(screen.getByText('Olá, Admin')).toBeDefined();
});

test("Admin - logout limpa localStorage e redireciona", () => {
  renderAsAdmin();
  fireEvent.click(screen.getByText('Sair'));
  expect(localStorage.getItem('token')).toBeNull();
  expect(localStorage.getItem('user')).toBeNull();
  expect(window.location.href).toBe('#home');
});

test("Admin - tab padrão é Registrar Usuário", () => {
  renderAsAdmin();
  expect(screen.getByText('Registrar Novo Usuário')).toBeDefined();
  expect(getInput('name')).toBeDefined();
  expect(getInput('email')).toBeDefined();
  expect(getInput('password')).toBeDefined();
});

test("Admin - troca para aba Indicados", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });
  fireEvent.click(screen.getByText('Indicados'));
  await waitFor(() => {
    expect(screen.getByText('Todos os Indicados')).toBeDefined();
  });
});

test("Admin - troca para aba Vencedores", () => {
  renderAsAdmin();
  fireEvent.click(screen.getByText('Vencedores'));
  expect(screen.getByText('Adicionar Vencedor')).toBeDefined();
  expect(getInput('year')).toBeDefined();
  expect(getInput('indicado_id')).toBeDefined();
});

test("Admin - troca para aba Recomendações", () => {
  renderAsAdmin();
  fireEvent.click(screen.getByText('Recomendações'));
  expect(screen.getByText('Adicionar Recomendação')).toBeDefined();
  expect(getInput('author')).toBeDefined();
  expect(getInput('month')).toBeDefined();
});

test("Admin - submit registro com sucesso", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ message: 'Usuário registrado com sucesso' })
  });
  fireEvent.change(getInput('name'), { target: { value: 'Novo User' } });
  fireEvent.change(getInput('email'), { target: { value: 'novo@test.com' } });
  fireEvent.change(getInput('password'), { target: { value: 'Senha@123' } });
  fireEvent.click(screen.getByText('Registrar'));
  await waitFor(() => {
    expect(screen.getByText('Usuário registrado com sucesso')).toBeDefined();
  });
});

test("Admin - submit registro com erro", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({
    ok: false,
    json: () => Promise.resolve({ error: 'Email já existe' })
  });
  fireEvent.change(getInput('name'), { target: { value: 'User' } });
  fireEvent.change(getInput('email'), { target: { value: 'exist@test.com' } });
  fireEvent.change(getInput('password'), { target: { value: '123' } });
  fireEvent.click(screen.getByText('Registrar'));
  await waitFor(() => {
    expect(screen.getByText('Email já existe')).toBeDefined();
  });
});

test("Admin - fetch indicados ao trocar para aba", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve([
      { id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 100, user_name: 'User1', image: null }
    ])
  });
  fireEvent.click(screen.getByText('Indicados'));
  await waitFor(() => {
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:3001/api/admin/all_indicados',
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer fake-token' }) })
    );
    expect(screen.getByText('Filme A')).toBeDefined();
    expect(screen.getByText('Categoria: Filme')).toBeDefined();
  });
});

test("Admin - indicados vazios mostra mensagem", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });
  fireEvent.click(screen.getByText('Indicados'));
  await waitFor(() => {
    expect(screen.getByText('Nenhum indicado encontrado.')).toBeDefined();
  });
});

test("Admin - botão editar imagem abre formulário", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve([
      { id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 100, user_name: 'User1', image: null }
    ])
  });
  fireEvent.click(screen.getByText('Indicados'));
  await waitFor(() => {
    expect(screen.getByText('Adicionar Imagem')).toBeDefined();
  });
  fireEvent.click(screen.getByText('Adicionar Imagem'));
  expect(screen.getByText('Atualizar Imagem do Indicado')).toBeDefined();
  expect(document.querySelector('input[type="file"]')).toBeDefined();
});

test("Admin - cancelar edição volta para lista", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve([
      { id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 100, user_name: 'User1', image: null }
    ])
  });
  fireEvent.click(screen.getByText('Indicados'));
  await waitFor(() => {
    fireEvent.click(screen.getByText('Adicionar Imagem'));
  });
  fireEvent.click(screen.getByText('Cancelar'));
  expect(screen.getByText('Todos os Indicados')).toBeDefined();
});

test("Admin - editar imagem com sucesso", async () => {
  renderAsAdmin();
  globalThis.fetch
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([{ id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 100, user_name: 'User1', image: null }]) })
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ message: 'Imagem atualizada' }) })
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([{ id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 100, user_name: 'User1', image: '/uploads/foto.jpg' }]) });
  fireEvent.click(screen.getByText('Indicados'));
  await waitFor(() => {
    fireEvent.click(screen.getByText('Adicionar Imagem'));
  });
  const file = new File(['(binary)'], 'foto.jpg', { type: 'image/jpeg' });
  const fileInput = document.querySelector('input[type="file"]');
  fireEvent.change(fileInput, { target: { files: [file] } });
  fireEvent.click(screen.getByText('Salvar'));
  await waitFor(() => {
    expect(screen.getByText('Imagem atualizada')).toBeDefined();
  });
});

test("Admin - submit vencedor com sucesso", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ message: 'Vencedor adicionado' })
  });
  fireEvent.click(screen.getByText('Vencedores'));
  fireEvent.change(getInput('year'), { target: { value: '2026' } });
  fireEvent.change(getInput('indicado_id'), { target: { value: '1' } });
  fireEvent.click(screen.getByText('Adicionar'));
  await waitFor(() => {
    expect(screen.getByText('Vencedor adicionado')).toBeDefined();
  });
});

test("Admin - submit recomendação com sucesso", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ message: 'Recomendação adicionada' })
  });
  fireEvent.click(screen.getByText('Recomendações'));
  fireEvent.change(getInput('name'), { target: { value: 'Livro A' } });
  fireEvent.change(getInput('author'), { target: { value: 'Autor X' } });
  fireEvent.change(getInput('month'), { target: { value: 'Agosto' } });
  fireEvent.click(screen.getByText('Adicionar'));
  await waitFor(() => {
    expect(screen.getByText('Recomendação adicionada')).toBeDefined();
  });
});

test("Admin - submit recomendação com erro", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({
    ok: false,
    json: () => Promise.resolve({ error: 'Erro ao salvar' })
  });
  fireEvent.click(screen.getByText('Recomendações'));
  fireEvent.change(getInput('name'), { target: { value: 'Livro' } });
  fireEvent.change(getInput('author'), { target: { value: 'Autor' } });
  fireEvent.change(getInput('month'), { target: { value: 'Julho' } });
  fireEvent.click(screen.getByText('Adicionar'));
  await waitFor(() => {
    expect(screen.getByText('Erro ao salvar')).toBeDefined();
  });
});

test("Admin - mostra imagem do indicado se tiver", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve([
      { id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 100, user_name: 'User1', image: '/uploads/foto.jpg' }
    ])
  });
  fireEvent.click(screen.getByText('Indicados'));
  await waitFor(() => {
    const img = screen.getByAltText('Filme A');
    expect(img).toBeDefined();
    expect(img.src).toContain('/uploads/foto.jpg');
    expect(screen.getByText('Editar Imagem')).toBeDefined();
  });
});

test("Admin - indicados com erro no fetch", async () => {
  const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  renderAsAdmin();
  globalThis.fetch.mockRejectedValue(new Error('Network error'));
  fireEvent.click(screen.getByText('Indicados'));
  await waitFor(() => {
    expect(consoleSpy).toHaveBeenCalled();
  });
  consoleSpy.mockRestore();
});

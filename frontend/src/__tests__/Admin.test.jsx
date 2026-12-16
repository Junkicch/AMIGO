import { test, expect, beforeEach, vi } from 'vitest';
import { API_BASE_URL } from '../utils/api';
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

function getSelect(name) {
  return document.querySelector(`select[name="${name}"]`);
}

function renderAsAdmin() {
  localStorage.setItem('user', JSON.stringify(adminUser));
  localStorage.setItem('token', 'fake-token');
  globalThis.fetch.mockImplementation((url) => {
    if (String(url).includes('/api/me')) {
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(adminUser) });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
  });
  render(<Admin />);
}

test("Admin - redireciona para #login se não logado", () => {
  render(<Admin />);
  expect(window.location.href).toBe('#login');
});

test("Admin - redireciona para #user se não for admin", () => {
  localStorage.setItem('user', JSON.stringify({ name: 'User', admin: false }));
  localStorage.setItem('token', 'fake-token');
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
  expect(getInput('category')).toBeDefined();
  expect(getSelect('indicado_id')).toBeDefined();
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
  fireEvent.change(getInput('password'), { target: { value: 'Senha@123' } });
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
      `${API_BASE_URL}/api/admin/all_indicados`,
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

test("Admin - submit vencedor com sucesso usando nome do indicado", async () => {
  renderAsAdmin();
  globalThis.fetch.mockImplementation((url) => {
    if (String(url).includes('/api/admin/all_indicados')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve([{ id: 1, name: 'filme a', category: 'filme' }])
      });
    }
    return Promise.resolve({
      ok: true,
      json: () => Promise.resolve({ message: 'Vencedor adicionado' })
    });
  });

  fireEvent.click(screen.getByText('Vencedores'));
  await waitFor(() => {
    expect(screen.getByText('filme a - filme')).toBeDefined();
  });

  fireEvent.change(getInput('category'), { target: { value: 'filme' } });
  fireEvent.change(getInput('year'), { target: { value: '2026' } });
  fireEvent.change(getSelect('indicado_id'), { target: { value: '1' } });
  fireEvent.click(screen.getByText('Adicionar'));

  await waitFor(() => {
    expect(screen.getByText('Vencedor adicionado')).toBeDefined();
  });

  const calls = globalThis.fetch.mock.calls.filter(
    (call) => String(call[0]).includes('/api/admin/vencedores')
  );
  expect(JSON.parse(calls[0][1].body)).toEqual({
    category: 'filme',
    year: 2026,
    indicado_id: 1
  });
});

test("Admin - submit vencedor histórico com nome livre", async () => {
  renderAsAdmin();
  globalThis.fetch.mockImplementation((url) => {
    if (String(url).includes('/api/admin/vencedores')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ message: 'Vencedor adicionado' })
      });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
  });

  fireEvent.click(screen.getByText('Vencedores'));
  fireEvent.click(document.querySelector('input[name="historico"]'));
  fireEvent.change(getInput('category'), { target: { value: 'filme' } });
  fireEvent.change(getInput('year'), { target: { value: '2025' } });
  fireEvent.change(getInput('indicado_nome'), { target: { value: 'filme antigo' } });
  fireEvent.click(screen.getByText('Adicionar'));

  await waitFor(() => {
    expect(screen.getByText('Vencedor adicionado')).toBeDefined();
  });

  const calls = globalThis.fetch.mock.calls.filter(
    (call) => String(call[0]).includes('/api/admin/vencedores')
  );
  expect(JSON.parse(calls[0][1].body)).toEqual({
    category: 'filme',
    year: 2025,
    indicado_nome: 'filme antigo'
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
  const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
  renderAsAdmin();
  globalThis.fetch.mockRejectedValue(new Error('Network error'));
  fireEvent.click(screen.getByText('Indicados'));
  await waitFor(() => {
    expect(consoleSpy).toHaveBeenCalled();
  });
  consoleSpy.mockRestore();
});

test("Admin - redireciona para #login se token inválido (401 no /me)", async () => {
  localStorage.setItem('user', JSON.stringify(adminUser));
  localStorage.setItem('token', 'expired-token');
  globalThis.fetch.mockResolvedValue({ ok: false, status: 401, json: () => Promise.resolve({ error: 'Token inválido' }) });
  render(<Admin />);
  await waitFor(() => {
    expect(window.location.href).toBe('#login');
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });
});

test("Admin - redireciona para #user se backend diz que não é admin", async () => {
  localStorage.setItem('user', JSON.stringify(adminUser));
  localStorage.setItem('token', 'fake-token');
  globalThis.fetch.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({ id: 1, name: 'Admin', admin: false }) });
  render(<Admin />);
  await waitFor(() => {
    expect(window.location.href).toBe('#user');
  });
});

test("Admin - aba Usuários lista usuários via list_users", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve([
      { id: 2, name: 'João', email: 'joao@amigo.com' },
      { id: 3, name: 'Maria', email: 'maria@amigo.com' },
    ])
  });
  fireEvent.click(screen.getByText('Usuários'));
  await waitFor(() => {
    expect(globalThis.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/api/admin/list_users`,
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer fake-token' }) })
    );
    expect(screen.getByText('João')).toBeDefined();
    expect(screen.getByText('joao@amigo.com')).toBeDefined();
    expect(screen.getByText('Maria')).toBeDefined();
    expect(screen.getByText('maria@amigo.com')).toBeDefined();
  });
});

test("Admin - aba Usuários mostra mensagem quando vazio", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });
  fireEvent.click(screen.getByText('Usuários'));
  await waitFor(() => {
    expect(screen.getByText('Nenhum usuário encontrado.')).toBeDefined();
  });
});

test("Admin - remover usuário chama deleteUsers e atualiza a lista", async () => {
  renderAsAdmin();
  window.confirm = vi.fn(() => true);
  globalThis.fetch
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([{ id: 2, name: 'João', email: 'joao@amigo.com' }]) })
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ message: 'Perfil excluído com sucesso' }) })
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([]) });
  fireEvent.click(screen.getByText('Usuários'));
  expect(await screen.findByText('João')).toBeDefined();

  fireEvent.click(screen.getByText('Remover'));

  await waitFor(() => {
    expect(window.confirm).toHaveBeenCalledWith('Remover o usuário João?');
    expect(globalThis.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/api/admin/deleteUsers`,
      expect.objectContaining({
        method: 'DELETE',
        headers: expect.objectContaining({ Authorization: 'Bearer fake-token' }),
        body: JSON.stringify({ id: 2 }),
      })
    );
    expect(screen.getByText('Usuário removido com sucesso')).toBeDefined();
    expect(screen.getByText('Nenhum usuário encontrado.')).toBeDefined();
  });
});

test("Admin - cancelar confirmação não remove o usuário", async () => {
  renderAsAdmin();
  window.confirm = vi.fn(() => false);
  globalThis.fetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([{ id: 2, name: 'João', email: 'joao@amigo.com' }]) });
  fireEvent.click(screen.getByText('Usuários'));
  expect(await screen.findByText('João')).toBeDefined();

  fireEvent.click(screen.getByText('Remover'));

  await waitFor(() => {
    expect(window.confirm).toHaveBeenCalled();
  });
  expect(globalThis.fetch.mock.calls.some((c) => c[1]?.method === 'DELETE')).toBe(false);
  expect(screen.getByText('João')).toBeDefined();
});

test("Admin - erro da API ao remover usuário", async () => {
  renderAsAdmin();
  window.confirm = vi.fn(() => true);
  globalThis.fetch
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([{ id: 2, name: 'João', email: 'joao@amigo.com' }]) })
    .mockResolvedValueOnce({ ok: false, json: () => Promise.resolve({ error: 'Erro ao excluir' }) });
  fireEvent.click(screen.getByText('Usuários'));
  expect(await screen.findByText('João')).toBeDefined();

  fireEvent.click(screen.getByText('Remover'));

  expect(await screen.findByText('Erro ao excluir')).toBeDefined();
  expect(screen.getByText('João')).toBeDefined();
});

test("Admin - aba Alterar Senha renderiza o formulário", () => {
  renderAsAdmin();
  fireEvent.click(screen.getByText('Alterar Senha'));
  expect(document.getElementById('currentPassword')).toBeDefined();
  expect(document.getElementById('newPassword')).toBeDefined();
  expect(document.getElementById('confirmPassword')).toBeDefined();
  expect(screen.getByRole('button', { name: 'Salvar Nova Senha' })).toBeDefined();
});

test("Admin - formulário de indicado mostra botões 1-5 sem inputs manuais", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });
  fireEvent.click(screen.getByText('Indicados'));
  await waitFor(() => {
    expect(screen.getByText('Todos os Indicados')).toBeDefined();
  });

  fireEvent.click(screen.getByText('+ Adicionar'));
  expect(screen.getByRole('button', { name: 'Adicionar Indicado' })).toBeDefined();
  expect(document.querySelector('input[name="place"]')).toBeNull();
  expect(document.querySelector('input[name="points"]')).toBeNull();
  [1, 2, 3, 4, 5].forEach((p) => {
    expect(screen.getByRole('button', { name: String(p) })).toBeDefined();
  });
  expect(screen.getByText('1º = 5 pontos · 5º = 1 ponto')).toBeDefined();
});

test("Admin - selecionar posição mostra os pontos correspondentes", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });
  fireEvent.click(screen.getByText('Indicados'));
  await waitFor(() => {
    expect(screen.getByText('Todos os Indicados')).toBeDefined();
  });

  fireEvent.click(screen.getByText('+ Adicionar'));
  fireEvent.click(screen.getByRole('button', { name: '1' }));
  expect(screen.getByText('1º lugar = 5 pontos')).toBeDefined();

  fireEvent.click(screen.getByRole('button', { name: '5' }));
  expect(screen.getByText('5º lugar = 1 ponto')).toBeDefined();
});

test("Admin - criar indicado calcula points = 6 - place", async () => {
  renderAsAdmin();
  globalThis.fetch
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([]) })
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ message: 'Indicado registrado' }) })
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([]) });
  fireEvent.click(screen.getByText('Indicados'));
  await waitFor(() => {
    expect(screen.getByText('Todos os Indicados')).toBeDefined();
  });

  fireEvent.click(screen.getByText('+ Adicionar'));
  fireEvent.change(getInput('name'), { target: { value: 'Filme X' } });
  fireEvent.change(getInput('category'), { target: { value: 'Filme' } });
  fireEvent.click(screen.getByRole('button', { name: '2' }));
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar Indicado' }));

  await waitFor(() => {
    expect(screen.getByText('Indicado registrado')).toBeDefined();
  });
  const post = globalThis.fetch.mock.calls.find((c) => c[1]?.method === 'POST');
  expect(post[0]).toBe(`${API_BASE_URL}/api/indicados`);
  expect(JSON.parse(post[1].body)).toEqual({
    name: 'Filme X',
    category: 'Filme',
    place: 2,
    points: 4,
    user_id: 1,
  });
});

test("Admin - criar indicado sem posição mostra erro e não chama a API", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });
  fireEvent.click(screen.getByText('Indicados'));
  await waitFor(() => {
    expect(screen.getByText('Todos os Indicados')).toBeDefined();
  });

  fireEvent.click(screen.getByText('+ Adicionar'));
  fireEvent.change(getInput('name'), { target: { value: 'Filme' } });
  fireEvent.change(getInput('category'), { target: { value: 'Filme' } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar Indicado' }));

  expect(await screen.findByText('Selecione a posição de 1 a 5')).toBeDefined();
  expect(globalThis.fetch.mock.calls.some((c) => c[1]?.method === 'POST')).toBe(false);
});

test("Admin - remover indicado chama DELETE e atualiza a lista", async () => {
  renderAsAdmin();
  window.confirm = vi.fn(() => true);
  globalThis.fetch
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([{ id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 5, user_name: 'User1', image: null }]) })
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ message: 'Indicado removido com sucesso' }) })
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([]) });
  fireEvent.click(screen.getByText('Indicados'));
  expect(await screen.findByText('Filme A')).toBeDefined();

  fireEvent.click(screen.getByText('Remover'));

  await waitFor(() => {
    expect(window.confirm).toHaveBeenCalledWith('Remover o indicado Filme A?');
    expect(globalThis.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/api/admin/indicados/1`,
      expect.objectContaining({
        method: 'DELETE',
        headers: expect.objectContaining({ Authorization: 'Bearer fake-token' }),
      })
    );
    expect(screen.getByText('Indicado removido com sucesso')).toBeDefined();
    expect(screen.getByText('Nenhum indicado encontrado.')).toBeDefined();
  });
});

test("Admin - cancelar confirmação não remove o indicado", async () => {
  renderAsAdmin();
  window.confirm = vi.fn(() => false);
  globalThis.fetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([{ id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 5, user_name: 'User1', image: null }]) });
  fireEvent.click(screen.getByText('Indicados'));
  expect(await screen.findByText('Filme A')).toBeDefined();

  fireEvent.click(screen.getByText('Remover'));

  await waitFor(() => {
    expect(window.confirm).toHaveBeenCalled();
  });
  expect(globalThis.fetch.mock.calls.some((c) => c[1]?.method === 'DELETE')).toBe(false);
  expect(screen.getByText('Filme A')).toBeDefined();
});

test("Admin - erro da API ao remover indicado", async () => {
  renderAsAdmin();
  window.confirm = vi.fn(() => true);
  globalThis.fetch
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([{ id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 5, user_name: 'User1', image: null }]) })
    .mockResolvedValueOnce({ ok: false, json: () => Promise.resolve({ error: 'Indicado não encontrado' }) });
  fireEvent.click(screen.getByText('Indicados'));
  expect(await screen.findByText('Filme A')).toBeDefined();

  fireEvent.click(screen.getByText('Remover'));

  expect(await screen.findByText('Indicado não encontrado')).toBeDefined();
  expect(screen.getByText('Filme A')).toBeDefined();
});

test("Admin - indicados repetidos agrupam somando pontos", async () => {
  renderAsAdmin();
  globalThis.fetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve([
      { id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 5, user_name: 'User1', image: null },
      { id: 2, name: 'Filme A', category: 'Filme', place: 2, points: 4, user_name: 'User2', image: null },
    ]),
  });
  fireEvent.click(screen.getByText('Indicados'));

  expect(await screen.findByText('Filme A')).toBeDefined();
  expect(screen.getByText('Pontos: 9 (soma de 2 indicações)')).toBeDefined();
  expect(screen.getByText('User1 · 1º · 5 pts')).toBeDefined();
  expect(screen.getByText('User2 · 2º · 4 pts')).toBeDefined();
  expect(screen.getAllByText('Para votação')).toHaveLength(2);
});

test("Admin - botão Para votação abre a votação via PUT", async () => {
  renderAsAdmin();
  globalThis.fetch
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([{ id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 5, user_name: 'User1', image: null, voting: false }]) })
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ message: 'Indicado aberto para votação' }) })
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([{ id: 1, name: 'Filme A', category: 'Filme', place: 1, points: 5, user_name: 'User1', image: null, voting: true }]) });
  fireEvent.click(screen.getByText('Indicados'));
  expect(await screen.findByText('Filme A')).toBeDefined();

  fireEvent.click(screen.getByText('Para votação'));

  await waitFor(() => {
    expect(globalThis.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/api/admin/indicados/1/voting`,
      expect.objectContaining({
        method: 'PUT',
        headers: expect.objectContaining({ Authorization: 'Bearer fake-token' }),
        body: JSON.stringify({ voting: true }),
      })
    );
    expect(screen.getByText('Indicado aberto para votação')).toBeDefined();
    expect(screen.getByText('Encerrar votação')).toBeDefined();
    expect(screen.queryByText('Para votação')).toBeNull();
  });
});

import { test, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Register from '../components/Register.jsx';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  globalThis.fetch = vi.fn();
});

test("Register - redireciona para #login se não logado", () => {
  delete window.location;
  window.location = { href: '' };
  render(<Register />);
  expect(window.location.href).toBe('#login');
});

test("Register - redireciona para #user se não for admin", () => {
  localStorage.setItem('user', JSON.stringify({ name: 'User', admin: false }));
  localStorage.setItem('token', 'fake-token');
  delete window.location;
  window.location = { href: '' };
  render(<Register />);
  expect(window.location.href).toBe('#user');
});

test("Register - mostra formulário quando é admin", () => {
  localStorage.setItem('user', JSON.stringify({ name: 'Admin', admin: true }));
  localStorage.setItem('token', 'fake-token');
  render(<Register />);
  expect(screen.getByText('Registrar Novo Usuário')).toBeDefined();
  expect(screen.getByLabelText('Nome')).toBeDefined();
  expect(screen.getByLabelText('Email')).toBeDefined();
  expect(screen.getByLabelText('Senha')).toBeDefined();
  expect(screen.getByLabelText('Confirmar Senha')).toBeDefined();
});

test("Register - erro: senhas não coincidem", async () => {
  localStorage.setItem('user', JSON.stringify({ name: 'Admin', admin: true }));
  localStorage.setItem('token', 'fake-token');
  render(<Register />);
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Teste' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'teste@test.com' } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'Senha@123' } });
  fireEvent.change(screen.getByLabelText('Confirmar Senha'), { target: { value: 'Senha@456' } });
  fireEvent.click(screen.getByText('Criar Conta'));
  expect(await screen.findByText('As senhas não coincidem')).toBeDefined();
});

test("Register - erro: senha com menos de 8 caracteres", async () => {
  localStorage.setItem('user', JSON.stringify({ name: 'Admin', admin: true }));
  localStorage.setItem('token', 'fake-token');
  render(<Register />);
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Teste' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'teste@test.com' } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'Ab@1' } });
  fireEvent.change(screen.getByLabelText('Confirmar Senha'), { target: { value: 'Ab@1' } });
  fireEvent.click(screen.getByText('Criar Conta'));
  expect(await screen.findByText('A senha deve ter pelo menos 8 caracteres')).toBeDefined();
});

test("Register - erro: senha sem maiúscula", async () => {
  localStorage.setItem('user', JSON.stringify({ name: 'Admin', admin: true }));
  localStorage.setItem('token', 'fake-token');
  render(<Register />);
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Teste' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'teste@test.com' } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha@123' } });
  fireEvent.change(screen.getByLabelText('Confirmar Senha'), { target: { value: 'senha@123' } });
  fireEvent.click(screen.getByText('Criar Conta'));
  expect(await screen.findByText('A senha deve ter pelo menos 1 letra maiúscula')).toBeDefined();
});

test("Register - erro: senha sem número", async () => {
  localStorage.setItem('user', JSON.stringify({ name: 'Admin', admin: true }));
  localStorage.setItem('token', 'fake-token');
  render(<Register />);
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Teste' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'teste@test.com' } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'Senha@abc' } });
  fireEvent.change(screen.getByLabelText('Confirmar Senha'), { target: { value: 'Senha@abc' } });
  fireEvent.click(screen.getByText('Criar Conta'));
  expect(await screen.findByText('A senha deve ter pelo menos 1 número')).toBeDefined();
});

test("Register - erro: senha sem símbolo", async () => {
  localStorage.setItem('user', JSON.stringify({ name: 'Admin', admin: true }));
  localStorage.setItem('token', 'fake-token');
  render(<Register />);
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Teste' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'teste@test.com' } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'Senha123' } });
  fireEvent.change(screen.getByLabelText('Confirmar Senha'), { target: { value: 'Senha123' } });
  fireEvent.click(screen.getByText('Criar Conta'));
  expect(await screen.findByText('A senha deve ter pelo menos 1 símbolo')).toBeDefined();
});

test("Register - registro com sucesso", async () => {
  localStorage.setItem('user', JSON.stringify({ name: 'Admin', admin: true }));
  localStorage.setItem('token', 'fake-token');
  globalThis.fetch.mockResolvedValue({ ok: true, json: () => Promise.resolve({ message: 'Sucesso' }) });
  window.alert = vi.fn();
  render(<Register />);
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Teste' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'teste@test.com' } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'Senha@123' } });
  fireEvent.change(screen.getByLabelText('Confirmar Senha'), { target: { value: 'Senha@123' } });
  fireEvent.click(screen.getByText('Criar Conta'));
  await waitFor(() => {
    expect(window.alert).toHaveBeenCalledWith('Usuário registrado com sucesso!');
  });
});

test("Register - erro na API", async () => {
  localStorage.setItem('user', JSON.stringify({ name: 'Admin', admin: true }));
  localStorage.setItem('token', 'fake-token');
  globalThis.fetch.mockResolvedValue({ ok: false, json: () => Promise.resolve({ error: 'Email já cadastrado' }) });
  render(<Register />);
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Teste' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'existente@test.com' } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'Senha@123' } });
  fireEvent.change(screen.getByLabelText('Confirmar Senha'), { target: { value: 'Senha@123' } });
  fireEvent.click(screen.getByText('Criar Conta'));
  expect(await screen.findByText('Email já cadastrado')).toBeDefined();
});

test("Register - redireciona para #login se token inválido (401 no /me)", async () => {
  localStorage.setItem('user', JSON.stringify({ name: 'Admin', admin: true }));
  localStorage.setItem('token', 'expired-token');
  delete window.location;
  window.location = { href: '' };
  globalThis.fetch.mockResolvedValue({ ok: false, status: 401, json: () => Promise.resolve({ error: 'Token inválido' }) });
  render(<Register />);
  await waitFor(() => {
    expect(window.location.href).toBe('#login');
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });
});

test("Register - redireciona para #user se backend diz que não é admin", async () => {
  localStorage.setItem('user', JSON.stringify({ name: 'Admin', admin: true }));
  localStorage.setItem('token', 'fake-token');
  delete window.location;
  window.location = { href: '' };
  globalThis.fetch.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({ id: 1, name: 'Admin', admin: false }) });
  render(<Register />);
  await waitFor(() => {
    expect(window.location.href).toBe('#user');
  });
});

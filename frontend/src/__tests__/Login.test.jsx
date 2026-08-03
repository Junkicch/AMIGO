import { test, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Login from '../components/Login.jsx';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  globalThis.fetch = vi.fn();
});

test("Login - mostra formulário de login", () => {
  render(<Login />);
  expect(screen.getByText('Login')).toBeDefined();
  expect(screen.getByLabelText('Nome')).toBeDefined();
  expect(screen.getByLabelText('Senha')).toBeDefined();
  expect(screen.getByText('Entrar')).toBeDefined();
});

test("Login - login com sucesso", async () => {
  delete window.location;
  window.location = { href: '' };
  globalThis.fetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ token: 'fake-token', user: { id: 1, name: 'Admin', admin: true } })
  });
  render(<Login />);
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Admin' } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'Senha@123' } });
  fireEvent.click(screen.getByText('Entrar'));
  await waitFor(() => {
    expect(window.location.href).toBe('#admin');
  });
  expect(localStorage.getItem('token')).toBe('fake-token');
});

test("Login - erro de credenciais inválidas", async () => {
  globalThis.fetch.mockResolvedValue({
    ok: false,
    json: () => Promise.resolve({ error: 'Credenciais inválidas' })
  });
  render(<Login />);
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'User' } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'errada' } });
  fireEvent.click(screen.getByText('Entrar'));
  expect(await screen.findByText('Credenciais inválidas')).toBeDefined();
});

test("Login - conta bloqueada", async () => {
  globalThis.fetch.mockResolvedValue({
    ok: false,
    json: () => Promise.resolve({ error: 'Conta bloqueada. Altere sua senha para desbloquear.', locked: true })
  });
  render(<Login />);
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'User' } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'errada' } });
  fireEvent.click(screen.getByText('Entrar'));
  expect(await screen.findByText('Conta bloqueada. Altere sua senha para desbloquear.')).toBeDefined();
  expect(screen.getByText('Redefinir senha para desbloquear')).toBeDefined();
});

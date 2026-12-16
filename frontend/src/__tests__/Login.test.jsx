import { test, expect, beforeEach, vi } from 'vitest';
import { API_BASE_URL } from '../utils/api';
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
  expect(screen.getByLabelText('Email')).toBeDefined();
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
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'admin@amigo.com' } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'Senha@123' } });
  fireEvent.click(screen.getByText('Entrar'));
  await waitFor(() => {
    expect(window.location.href).toBe('#admin');
  });
  expect(localStorage.getItem('token')).toBe('fake-token');
  expect(globalThis.fetch).toHaveBeenCalledWith(
    `${API_BASE_URL}/api/login`,
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ email: 'admin@amigo.com', password: 'Senha@123' })
    })
  );
});

test("Login - erro de credenciais inválidas", async () => {
  globalThis.fetch.mockResolvedValue({
    ok: false,
    json: () => Promise.resolve({ error: 'Credenciais inválidas' })
  });
  render(<Login />);
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'user@amigo.com' } });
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
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'user@amigo.com' } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'errada' } });
  fireEvent.click(screen.getByText('Entrar'));
  expect(await screen.findByText('Conta bloqueada. Altere sua senha para desbloquear.')).toBeDefined();
  expect(screen.getByText('Redefinir senha para desbloquear')).toBeDefined();
});

test("Login - mostra e oculta a senha", () => {
  render(<Login />);
  const input = screen.getByLabelText('Senha');
  expect(input.type).toBe('password');

  fireEvent.click(screen.getByText('Mostrar'));
  expect(input.type).toBe('text');
  expect(screen.getByText('Ocultar')).toBeDefined();

  fireEvent.click(screen.getByText('Ocultar'));
  expect(input.type).toBe('password');
  expect(screen.getByText('Mostrar')).toBeDefined();
});

test("Login - botão de mostrar senha não envia o form", () => {
  const fetchSpy = vi.fn();
  globalThis.fetch = fetchSpy;
  render(<Login />);
  fireEvent.click(screen.getByText('Mostrar'));
  expect(fetchSpy).not.toHaveBeenCalled();
});

import { test, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ForgotPassword from '../components/ForgotPassword.jsx';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  globalThis.fetch = vi.fn();
});

function getInput() {
  return document.getElementById('email');
}

function getSubmitButton() {
  return screen.getByRole('button', { name: 'Enviar Link de Redefinição' });
}

test("ForgotPassword - renderiza título e formulário", () => {
  render(<ForgotPassword />);
  expect(screen.getByText('Esqueci a Senha')).toBeDefined();
  expect(getInput()).toBeDefined();
  expect(getSubmitButton()).toBeDefined();
});

test("ForgotPassword - link Voltar ao login", () => {
  render(<ForgotPassword />);
  const link = screen.getByText('Voltar ao login');
  expect(link).toBeDefined();
  expect(link.closest('a').href).toContain('#login');
});

test("ForgotPassword - submit com sucesso", async () => {
  globalThis.fetch.mockResolvedValueOnce({
    ok: true,
    json: () => Promise.resolve({ message: 'Email enviado' })
  });
  render(<ForgotPassword />);
  fireEvent.change(getInput(), { target: { value: 'test@test.com' } });
  fireEvent.click(getSubmitButton());
  expect(await screen.findByText('Se o email existir, um link de redefinição foi enviado.')).toBeDefined();
  expect(getInput().value).toBe('');
});

test("ForgotPassword - submit com erro da API", async () => {
  globalThis.fetch.mockResolvedValueOnce({
    ok: false,
    json: () => Promise.resolve({ error: 'Email inválido' })
  });
  render(<ForgotPassword />);
  fireEvent.change(getInput(), { target: { value: 'bad@test.com' } });
  fireEvent.click(getSubmitButton());
  expect(await screen.findByText('Email inválido')).toBeDefined();
});

test("ForgotPassword - erro de rede", async () => {
  globalThis.fetch.mockRejectedValueOnce(new Error('Network error'));
  render(<ForgotPassword />);
  fireEvent.change(getInput(), { target: { value: 'test@test.com' } });
  fireEvent.click(getSubmitButton());
  expect(await screen.findByText('Network error')).toBeDefined();
});

test("ForgotPassword - mostra 'Enviando...' durante loading", async () => {
  globalThis.fetch.mockReturnValueOnce(new Promise(() => {}));
  render(<ForgotPassword />);
  fireEvent.change(getInput(), { target: { value: 'test@test.com' } });
  fireEvent.click(getSubmitButton());
  const loadingBtn = screen.getByRole('button', { name: 'Enviando...' });
  expect(loadingBtn).toBeDefined();
  expect(loadingBtn.disabled).toBe(true);
});

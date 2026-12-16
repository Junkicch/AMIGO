import { test, expect, beforeEach, vi } from 'vitest';
import { API_BASE_URL } from '../utils/api';
import { render, screen, fireEvent } from '@testing-library/react';
import PasswordForm from '../components/PasswordForm.jsx';

const storedUser = { id: 1, name: 'User', email: 'user@test.com', admin: false };

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  globalThis.fetch = vi.fn();
  localStorage.setItem('user', JSON.stringify(storedUser));
  localStorage.setItem('token', 'fake-token');
});

function getInput(id) {
  return document.getElementById(id);
}

function getSubmitButton() {
  return screen.getByRole('button', { name: 'Salvar Nova Senha' });
}

function fillForm(current = 'Atual@1234', novo = 'Nova@1234', confirm = 'Nova@1234') {
  fireEvent.change(getInput('currentPassword'), { target: { value: current } });
  fireEvent.change(getInput('newPassword'), { target: { value: novo } });
  fireEvent.change(getInput('confirmPassword'), { target: { value: confirm } });
}

test("PasswordForm - renderiza campos e botão", () => {
  render(<PasswordForm />);
  expect(getInput('currentPassword')).toBeDefined();
  expect(getInput('newPassword')).toBeDefined();
  expect(getInput('confirmPassword')).toBeDefined();
  expect(getSubmitButton()).toBeDefined();
});

test("PasswordForm - submit com sucesso envia name, email, currentPassword e password", async () => {
  globalThis.fetch.mockResolvedValue({ ok: true, json: () => Promise.resolve({ message: 'ok' }) });
  render(<PasswordForm />);
  fillForm('Atual@1234', 'Nova@1234', 'Nova@1234');
  fireEvent.click(getSubmitButton());
  expect(await screen.findByText('Senha alterada com sucesso')).toBeDefined();

  const call = globalThis.fetch.mock.calls[0];
  expect(call[0]).toBe(`${API_BASE_URL}/api/update`);
  expect(call[1].method).toBe('PUT');
  expect(call[1].headers.Authorization).toBe('Bearer fake-token');
  expect(JSON.parse(call[1].body)).toEqual({
    name: 'User',
    email: 'user@test.com',
    currentPassword: 'Atual@1234',
    password: 'Nova@1234',
  });
  expect(getInput('currentPassword').value).toBe('');
  expect(getInput('newPassword').value).toBe('');
  expect(getInput('confirmPassword').value).toBe('');
});

test("PasswordForm - senhas não coincidem não chama a API", () => {
  render(<PasswordForm />);
  fillForm('Senha@1234', 'Senha@1234', 'Senha@1235');
  fireEvent.click(getSubmitButton());
  expect(screen.getByText('As senhas não coincidem')).toBeDefined();
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test("PasswordForm - senha atual obrigatória", () => {
  render(<PasswordForm />);
  fillForm('', 'Senha@1234', 'Senha@1234');
  fireEvent.submit(getInput('currentPassword').form);
  expect(screen.getByText('Senha atual é obrigatória')).toBeDefined();
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test("PasswordForm - senha muito curta", () => {
  render(<PasswordForm />);
  fillForm('Senha@1234', 'Ab1@', 'Ab1@');
  fireEvent.click(getSubmitButton());
  expect(screen.getByText('A senha deve ter pelo menos 8 caracteres')).toBeDefined();
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test("PasswordForm - senha sem maiúscula", () => {
  render(<PasswordForm />);
  fillForm('Senha@1234', 'senha@1234', 'senha@1234');
  fireEvent.click(getSubmitButton());
  expect(screen.getByText('A senha deve ter pelo menos 1 letra maiúscula')).toBeDefined();
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test("PasswordForm - senha sem número", () => {
  render(<PasswordForm />);
  fillForm('Senha@1234', 'Senha@abcd', 'Senha@abcd');
  fireEvent.click(getSubmitButton());
  expect(screen.getByText('A senha deve ter pelo menos 1 número')).toBeDefined();
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test("PasswordForm - senha sem símbolo", () => {
  render(<PasswordForm />);
  fillForm('Senha@1234', 'Senha1234', 'Senha1234');
  fireEvent.click(getSubmitButton());
  expect(screen.getByText('A senha deve ter pelo menos 1 símbolo')).toBeDefined();
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test("PasswordForm - erro da API exibe mensagem", async () => {
  globalThis.fetch.mockResolvedValue({
    ok: false,
    json: () => Promise.resolve({ error: 'Senha atual incorreta' }),
  });
  render(<PasswordForm />);
  fillForm();
  fireEvent.click(getSubmitButton());
  expect(await screen.findByText('Senha atual incorreta')).toBeDefined();
});

test("PasswordForm - sem email na sessão mostra erro e não chama a API", () => {
  localStorage.setItem('user', JSON.stringify({ id: 1, name: 'User', admin: false }));
  render(<PasswordForm />);
  fillForm();
  fireEvent.click(getSubmitButton());
  expect(screen.getByText('Sessão inválida. Faça login novamente.')).toBeDefined();
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test("PasswordForm - mostra Alterando... durante loading", () => {
  globalThis.fetch.mockReturnValue(new Promise(() => { }));
  render(<PasswordForm />);
  fillForm();
  fireEvent.click(getSubmitButton());
  expect(screen.getByText('Alterando...')).toBeDefined();
});

test("PasswordForm - erro de rede exibe mensagem", async () => {
  globalThis.fetch.mockRejectedValue(new Error('Network error'));
  render(<PasswordForm />);
  fillForm();
  fireEvent.click(getSubmitButton());
  expect(await screen.findByText('Network error')).toBeDefined();
});

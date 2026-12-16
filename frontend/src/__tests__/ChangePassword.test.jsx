import { test, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ChangePassword from '../components/ChangePassword.jsx';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  globalThis.fetch = vi.fn();
  delete window.location;
  window.location = { href: '' };
});

function getInput(id) {
  return document.getElementById(id);
}

function getSubmitButton() {
  return screen.getByRole('button', { name: 'Alterar Senha' });
}

function mockVerifyToken(valid, name = 'User') {
  globalThis.fetch.mockResolvedValueOnce({
    ok: true,
    json: () => Promise.resolve(valid ? { valid: true, name } : { valid: false })
  });
}

function mockResetPassword(ok, errorMsg = 'Erro ao alterar senha') {
  globalThis.fetch.mockResolvedValueOnce({
    ok,
    json: () => Promise.resolve(ok ? { message: 'Senha alterada' } : { error: errorMsg })
  });
}

async function waitForForm() {
  await waitFor(() => {
    expect(getInput('password')).toBeDefined();
  });
}

test("ChangePassword - mostra 'Validando link...' ao carregar", () => {
  window.location.hash = '#change-password?token=abc123';
  mockVerifyToken(true);
  render(<ChangePassword />);
  expect(screen.getByText('Validando link...')).toBeDefined();
});

test("ChangePassword - link inválido (sem token na URL)", async () => {
  window.location.hash = '#change-password';
  render(<ChangePassword />);
  expect(await screen.findByText('Link inválido')).toBeDefined();
});

test("ChangePassword - token expirado/inválido da API", async () => {
  window.location.hash = '#change-password?token=expired123';
  mockVerifyToken(false);
  render(<ChangePassword />);
  expect(await screen.findByText('Link inválido ou expirado')).toBeDefined();
});

test("ChangePassword - token válido mostra nome do usuário e formulário", async () => {
  window.location.hash = '#change-password?token=valid123';
  mockVerifyToken(true, 'João');
  render(<ChangePassword />);
  expect(await screen.findByText('Redefinindo senha para:')).toBeDefined();
  expect(screen.getByText('João')).toBeDefined();
  expect(getInput('password')).toBeDefined();
  expect(getInput('confirmPassword')).toBeDefined();
});

test("ChangePassword - erro ao validar token", async () => {
  window.location.hash = '#change-password?token=error123';
  globalThis.fetch.mockRejectedValueOnce(new Error('Network error'));
  render(<ChangePassword />);
  expect(await screen.findByText('Network error')).toBeDefined();
});

test("ChangePassword - mostra erro do backend ao validar token inválido", async () => {
  window.location.hash = '#change-password?token=expired123';
  globalThis.fetch.mockResolvedValueOnce({
    ok: false,
    json: () => Promise.resolve({ error: 'Token inválido ou expirado' })
  });
  render(<ChangePassword />);
  expect(await screen.findByText('Token inválido ou expirado')).toBeDefined();
});

test("ChangePassword - senhas não coincidem", async () => {
  window.location.hash = '#change-password?token=valid123';
  mockVerifyToken(true);
  render(<ChangePassword />);
  await waitForForm();
  fireEvent.change(getInput('password'), { target: { value: 'Senha@1234' } });
  fireEvent.change(getInput('confirmPassword'), { target: { value: 'Senha@1235' } });
  fireEvent.click(getSubmitButton());
  expect(screen.getByText('As senhas não coincidem')).toBeDefined();
});

test("ChangePassword - senha muito curta", async () => {
  window.location.hash = '#change-password?token=valid123';
  mockVerifyToken(true);
  render(<ChangePassword />);
  await waitForForm();
  fireEvent.change(getInput('password'), { target: { value: 'Ab1@' } });
  fireEvent.change(getInput('confirmPassword'), { target: { value: 'Ab1@' } });
  fireEvent.click(getSubmitButton());
  expect(screen.getByText('A senha deve ter pelo menos 8 caracteres')).toBeDefined();
});

test("ChangePassword - senha sem maiúscula", async () => {
  window.location.hash = '#change-password?token=valid123';
  mockVerifyToken(true);
  render(<ChangePassword />);
  await waitForForm();
  fireEvent.change(getInput('password'), { target: { value: 'senha@1234' } });
  fireEvent.change(getInput('confirmPassword'), { target: { value: 'senha@1234' } });
  fireEvent.click(getSubmitButton());
  expect(screen.getByText('A senha deve ter pelo menos 1 letra maiúscula')).toBeDefined();
});

test("ChangePassword - senha sem número", async () => {
  window.location.hash = '#change-password?token=valid123';
  mockVerifyToken(true);
  render(<ChangePassword />);
  await waitForForm();
  fireEvent.change(getInput('password'), { target: { value: 'Senha@abcd' } });
  fireEvent.change(getInput('confirmPassword'), { target: { value: 'Senha@abcd' } });
  fireEvent.click(getSubmitButton());
  expect(screen.getByText('A senha deve ter pelo menos 1 número')).toBeDefined();
});

test("ChangePassword - senha sem símbolo", async () => {
  window.location.hash = '#change-password?token=valid123';
  mockVerifyToken(true);
  render(<ChangePassword />);
  await waitForForm();
  fireEvent.change(getInput('password'), { target: { value: 'Senha1234' } });
  fireEvent.change(getInput('confirmPassword'), { target: { value: 'Senha1234' } });
  fireEvent.click(getSubmitButton());
  expect(screen.getByText('A senha deve ter pelo menos 1 símbolo')).toBeDefined();
});

test("ChangePassword - submit com sucesso", async () => {
  window.location.hash = '#change-password?token=valid123';
  mockVerifyToken(true);
  render(<ChangePassword />);
  await waitForForm();
  fireEvent.change(getInput('password'), { target: { value: 'Senha@1234' } });
  fireEvent.change(getInput('confirmPassword'), { target: { value: 'Senha@1234' } });
  mockResetPassword(true);
  fireEvent.click(getSubmitButton());
  expect(await screen.findByText('Senha alterada com sucesso! Você pode fazer login agora.')).toBeDefined();
  expect(screen.queryByRole('button', { name: 'Alterar Senha' })).toBeNull();
});

test("ChangePassword - submit com erro da API", async () => {
  window.location.hash = '#change-password?token=valid123';
  mockVerifyToken(true);
  render(<ChangePassword />);
  await waitForForm();
  fireEvent.change(getInput('password'), { target: { value: 'Senha@1234' } });
  fireEvent.change(getInput('confirmPassword'), { target: { value: 'Senha@1234' } });
  mockResetPassword(false, 'Token expirado');
  fireEvent.click(getSubmitButton());
  expect(await screen.findByText('Token expirado')).toBeDefined();
});

test("ChangePassword - link Voltar ao login", async () => {
  window.location.hash = '#change-password?token=valid123';
  mockVerifyToken(true);
  render(<ChangePassword />);
  await waitForForm();
  const link = screen.getByText('Voltar ao login');
  expect(link).toBeDefined();
  expect(link.closest('a').href).toContain('#login');
});

test("ChangePassword - mostra 'Alterando...' durante loading", async () => {
  window.location.hash = '#change-password?token=valid123';
  mockVerifyToken(true);
  render(<ChangePassword />);
  await waitForForm();
  fireEvent.change(getInput('password'), { target: { value: 'Senha@1234' } });
  fireEvent.change(getInput('confirmPassword'), { target: { value: 'Senha@1234' } });
  globalThis.fetch.mockReturnValueOnce(new Promise(() => {}));
  fireEvent.click(getSubmitButton());
  expect(screen.getByText('Alterando...')).toBeDefined();
});

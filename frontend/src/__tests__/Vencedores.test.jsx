import { test, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Vencedores from '../components/Vencedores.jsx';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  globalThis.fetch = vi.fn();
});

test("Vencedores - renderiza NavBar e Footer", async () => {
  globalThis.fetch.mockResolvedValue({ json: () => Promise.resolve([]) });
  render(<Vencedores />);
  expect(screen.getByText('Vencedores')).toBeDefined();
  const year = new Date().getFullYear();
  expect(screen.getByText(new RegExp(`${year} AMIGO\\. Todos os direitos reservados\\.`))).toBeDefined();
});

test("Vencedores - mostra Carregando...", () => {
  globalThis.fetch.mockReturnValue(new Promise(() => {}));
  render(<Vencedores />);
  expect(screen.getByText('Carregando...')).toBeDefined();
});

test("Vencedores - mostra mensagem quando vazio", async () => {
  globalThis.fetch.mockResolvedValue({ json: () => Promise.resolve([]) });
  render(<Vencedores />);
  expect(await screen.findByText('Nenhum vencedor registrado ainda.')).toBeDefined();
});

test("Vencedores - renderiza lista da API", async () => {
  globalThis.fetch.mockResolvedValue({
    json: () => Promise.resolve([
      { id: 1, category: 'Filme', year: 2024, indicado_nome: 'filme antigo' },
      { id: 2, category: 'Série', year: 2024 }
    ])
  });
  render(<Vencedores />);
  expect(await screen.findByText('Filme - 2024 - filme antigo')).toBeDefined();
  expect(screen.getByText('Série - 2024')).toBeDefined();
});

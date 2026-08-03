import { test, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import Recomendacoes from '../components/Recomendacoes.jsx';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  globalThis.fetch = vi.fn();
});

test("Recomendacoes - renderiza NavBar e Footer", async () => {
  globalThis.fetch.mockResolvedValue({ json: () => Promise.resolve([]) });
  render(<Recomendacoes />);
  expect(screen.getByText('Recomendações')).toBeDefined();
  const year = new Date().getFullYear();
  expect(screen.getByText(new RegExp(`${year} AMIGO\\. Todos os direitos reservados\\.`))).toBeDefined();
});

test("Recomendacoes - mostra Carregando...", () => {
  globalThis.fetch.mockReturnValue(new Promise(() => { }));
  render(<Recomendacoes />);
  expect(screen.getByText('Carregando...')).toBeDefined();
});

test("Recomendacoes - mostra mensagem quando vazio", async () => {
  globalThis.fetch.mockResolvedValue({ json: () => Promise.resolve([]) });
  render(<Recomendacoes />);
  expect(await screen.findByText('Nenhuma recomendação registrada ainda.')).toBeDefined();
});

test("Recomendacoes - renderiza lista da API", async () => {
  globalThis.fetch.mockResolvedValue({
    json: () => Promise.resolve([
      { id: 1, name: 'Filme', author: 'Autor1', month: 'July' },
      { id: 2, name: 'Série', author: 'Autor2', month: 'July' }
    ])
  });
  render(<Recomendacoes />);
  expect(await screen.findByText('July')).toBeDefined();
  expect(screen.getByText('Filme')).toBeDefined();
  expect(screen.getByText('Autor1')).toBeDefined();
  expect(screen.getByText('Série')).toBeDefined();
  expect(screen.getByText('Autor2')).toBeDefined();
});

import { test, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Home from '../components/Home.jsx';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

test("Home - renderiza components", async () => {
  globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });
  render(<Home />);
  expect(screen.getByText('AMIGO')).toBeDefined();
  expect(await screen.findByText('Nenhuma recomendação ainda')).toBeDefined();
  const year = new Date().getFullYear();
  expect(screen.getByText(new RegExp(`${year} AMIGO\\. Todos os direitos reservados\\.`))).toBeDefined();
})

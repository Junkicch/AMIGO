import { test, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import Sobre from '../components/Sobre.jsx';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

test("Sobre - renderiza NavBar e Footer", () => {
  render(<Sobre />);
  expect(screen.getByText('Sobre o AMIGO')).toBeDefined();
  expect(screen.getByText(/Lorem ipsum/)).toBeDefined();
  const year = new Date().getFullYear();
  expect(screen.getByText(new RegExp(`${year} AMIGO\\. Todos os direitos reservados\\.`))).toBeDefined();
});


import { test, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Home from '../components/Home.jsx';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

test("Home - renderiza components", () => {
  render(<Home />);
  expect(screen.getByText('AMIGO')).toBeDefined();
  expect(screen.getByText('Slide 1')).toBeDefined();
  const year = new Date().getFullYear();
  expect(screen.getByText(new RegExp(`${year} AMIGO\\. Todos os direitos reservados\\.`))).toBeDefined();
})

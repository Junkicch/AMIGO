import { test, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Footer from '../components/Footer.jsx';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

test("Footer - mostra o ano atual", () => {
  render(<Footer />);
  const year = new Date().getFullYear();
  expect(screen.getByText(new RegExp(`${year} AMIGO\\. Todos os direitos reservados\\.`))).toBeDefined();
})

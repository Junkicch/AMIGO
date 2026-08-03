import { test, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Body from '../components/Body.jsx';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

test('Body - renderiza slider com 3 slides', () => {
  render(<Body />);
  expect(screen.getByText('Slide 1')).toBeDefined();
  expect(screen.getByText('Slide 2')).toBeDefined();
  expect(screen.getByText('Slide 3')).toBeDefined();
});

test('Body - navega para próximo slide', () => {
  render(<Body />);
  const nextBtn = screen.getAllByText('\u203A')[0].closest('button');
  fireEvent.click(nextBtn);
  const track = document.querySelector('.slider-track');
  expect(track.style.transform).toBe('translateX(-100%)');
});

test('Body - navega para slide anterior', () => {
  render(<Body />);
  const prevBtn = screen.getAllByText('\u2039')[0].closest('button');
  fireEvent.click(prevBtn);
  const track = document.querySelector('.slider-track');
  expect(track.style.transform).toBe('translateX(-200%)');
});

test('Body - renderiza vencedores padrão quando API retorna vazio', async () => {
  vi.fn().mockResolvedValue({ json: () => Promise.resolve([]), ok: true });
  globalThis.fetch = vi.fn().mockResolvedValue({ json: () => Promise.resolve([]) });
  render(<Body />);
  expect(await screen.findByText('Filme do Ano')).toBeDefined();
  expect(screen.getByText('Album do Ano')).toBeDefined();
  expect(screen.getByText('Musica do Ano')).toBeDefined();
});

test('Body - renderiza recomendações padrão quando API retorna vazio', async () => {
  globalThis.fetch = vi.fn().mockResolvedValue({ json: () => Promise.resolve([]) });
  render(<Body />);
  expect(await screen.findByText('Recomendação 1')).toBeDefined();
  expect(screen.getByText('Recomendação 5')).toBeDefined();
});

test('Body - renderiza vencedores da API', async () => {
  globalThis.fetch = vi.fn()
    .mockResolvedValueOnce({ json: () => Promise.resolve([{ id: 1, category: 'Filme' }, { id: 2, category: 'Série' }, { id: 3, category: 'Álbum' }]) })
    .mockResolvedValueOnce({ json: () => Promise.resolve([]) });
  render(<Body />);
  expect(await screen.findByText('Filme')).toBeDefined();
  expect(screen.getByText('Série')).toBeDefined();
  expect(screen.getByText('Álbum')).toBeDefined();
});

test('Body - renderiza recomendações da API', async () => {
  globalThis.fetch = vi.fn()
    .mockResolvedValueOnce({ json: () => Promise.resolve([]) })
    .mockResolvedValueOnce({ json: () => Promise.resolve([{ id: 1, name: 'Interestelar' }, { id: 2, name: 'Oppenheimer' }]) });
  render(<Body />);
  expect(await screen.findByText('Interestelar')).toBeDefined();
  expect(screen.getByText('Oppenheimer')).toBeDefined();
});

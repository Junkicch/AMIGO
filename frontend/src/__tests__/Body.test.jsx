import { test, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Body from '../components/Body.jsx';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });
});

function mockApi({ vencedores = [], recomendacoes = [] } = {}) {
  globalThis.fetch = vi.fn()
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(vencedores) })
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(recomendacoes) });
}

function getSlideTitles() {
  return [...document.querySelectorAll('.slider-track .slider-slide-title')].map(el => el.textContent);
}

test('Body - slider mostra fallback quando não há recomendações', async () => {
  render(<Body />);
  expect(await screen.findByText('Nenhuma recomendação ainda')).toBeDefined();
});

test('Body - slider mostra as 3 últimas recomendações (mais recente primeiro)', async () => {
  mockApi({
    recomendacoes: [
      { id: 1, name: 'Antiga', author: 'Autor A', month: 'Janeiro' },
      { id: 4, name: 'Mais Nova', author: 'Autor D', month: 'Abril' },
      { id: 3, name: 'Nova', author: 'Autor C', month: 'Março' },
      { id: 2, name: 'Meio', author: 'Autor B', month: 'Fevereiro' },
    ],
  });
  render(<Body />);
  await waitFor(() => {
    expect(getSlideTitles()).toEqual(['Mais Nova', 'Nova', 'Meio']);
  });
  expect(getSlideTitles()).not.toContain('Antiga');
});

test('Body - recomendação antiga não entra no slider mas continua na grade', async () => {
  mockApi({
    recomendacoes: [
      { id: 1, name: 'Antiga', author: 'A', month: 'Janeiro' },
      { id: 2, name: 'Meio', author: 'B', month: 'Fevereiro' },
      { id: 3, name: 'Nova', author: 'C', month: 'Março' },
      { id: 4, name: 'Mais Nova', author: 'D', month: 'Abril' },
    ],
  });
  render(<Body />);
  await waitFor(() => {
    expect(getSlideTitles()).toEqual(['Mais Nova', 'Nova', 'Meio']);
  });
  const gridLabels = [...document.querySelectorAll('.recomendacoes-grid .recomendacao-label')].map(el => el.textContent);
  expect(gridLabels).toContain('Antiga');
});

test('Body - navega para próximo slide', async () => {
  mockApi({
    recomendacoes: [
      { id: 1, name: 'Rec Um', author: 'A', month: 'Janeiro' },
      { id: 2, name: 'Rec Dois', author: 'B', month: 'Fevereiro' },
      { id: 3, name: 'Rec Três', author: 'C', month: 'Março' },
    ],
  });
  render(<Body />);
  await waitFor(() => expect(getSlideTitles()).toHaveLength(3));
  const nextBtn = screen.getAllByText('›')[0].closest('button');
  fireEvent.click(nextBtn);
  const track = document.querySelector('.slider-track');
  expect(track.style.transform).toBe('translateX(-100%)');
});

test('Body - navega para slide anterior', async () => {
  mockApi({
    recomendacoes: [
      { id: 1, name: 'Rec Um', author: 'A', month: 'Janeiro' },
      { id: 2, name: 'Rec Dois', author: 'B', month: 'Fevereiro' },
      { id: 3, name: 'Rec Três', author: 'C', month: 'Março' },
    ],
  });
  render(<Body />);
  await waitFor(() => expect(getSlideTitles()).toHaveLength(3));
  const prevBtn = screen.getAllByText('‹')[0].closest('button');
  fireEvent.click(prevBtn);
  const track = document.querySelector('.slider-track');
  expect(track.style.transform).toBe('translateX(-200%)');
});

test('Body - renderiza vencedores padrão quando API retorna vazio', async () => {
  render(<Body />);
  expect(await screen.findByText('Filme do Ano')).toBeDefined();
  expect(screen.getByText('Album do Ano')).toBeDefined();
  expect(screen.getByText('Musica do Ano')).toBeDefined();
});

test('Body - renderiza recomendações padrão quando API retorna vazio', async () => {
  render(<Body />);
  expect(await screen.findByText('Recomendação 1')).toBeDefined();
  expect(screen.getByText('Recomendação 5')).toBeDefined();
});

test('Body - renderiza vencedores da API', async () => {
  mockApi({ vencedores: [{ id: 1, category: 'Filme' }, { id: 2, category: 'Série' }, { id: 3, category: 'Álbum' }] });
  render(<Body />);
  expect(await screen.findByText('Filme')).toBeDefined();
  expect(screen.getByText('Série')).toBeDefined();
  expect(screen.getByText('Álbum')).toBeDefined();
});

test('Body - renderiza recomendações da API', async () => {
  mockApi({ recomendacoes: [{ id: 1, name: 'Interestelar' }, { id: 2, name: 'Oppenheimer' }] });
  render(<Body />);
  await waitFor(() => {
    const labels = [...document.querySelectorAll('.recomendacoes-grid .recomendacao-label')].map(el => el.textContent);
    expect(labels).toContain('Interestelar');
    expect(labels).toContain('Oppenheimer');
  });
});

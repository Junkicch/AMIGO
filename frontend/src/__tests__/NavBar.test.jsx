import { test, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import NavBar from '../components/NavBar.jsx';

beforeEach(() => {
  localStorage.clear();
});

test('NavBar - renderiza links corretos', () => {
  render(<NavBar page="home" />);
  expect(screen.getByText('AMIGO')).toBeDefined();
  expect(screen.getByText('Sobre')).toBeDefined();
  expect(screen.getByText('Vencedores')).toBeDefined();
  expect(screen.getByText('Recomendações')).toBeDefined();
  expect(screen.queryByText('Login')).toBeNull();
});

test('NavBar - filtra link da página atual', () => {
  render(<NavBar page="sobre" />);
  expect(screen.queryByText('Sobre')).toBeNull();
  expect(screen.getByText('Home')).toBeDefined();
});

test('NavBar - não mostra Login quando não logado', () => {
  render(<NavBar page="home" />);
  expect(screen.queryByText('Login')).toBeNull();
  expect(screen.queryByText('Admin')).toBeNull();
});

test('NavBar - mostra nome do usuário quando logado', () => {
  localStorage.setItem('user', JSON.stringify({ name: 'João', admin: false }));
  render(<NavBar page="home" />);
  expect(screen.getByText('João')).toBeDefined();
  expect(screen.queryByText('Login')).toBeNull();
});

test('NavBar - link do admin vai para #admin', () => {
  localStorage.setItem('user', JSON.stringify({ name: 'Admin', admin: true }));
  render(<NavBar page="home" />);
  const link = screen.getByText('Admin');
  expect(link.getAttribute('href')).toBe('#admin');
});

test('NavBar - link do usuário vai para #user', () => {
  localStorage.setItem('user', JSON.stringify({ name: 'João', admin: false }));
  render(<NavBar page="home" />);
  const link = screen.getByText('João');
  expect(link.getAttribute('href')).toBe('#user');
});

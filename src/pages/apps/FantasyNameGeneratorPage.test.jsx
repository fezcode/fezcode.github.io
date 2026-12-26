import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ToastContext } from '../../context/ToastContext';
import FantasyNameGeneratorPage from './FantasyNameGeneratorPage';

vi.mock('../../components/Seo', () => ({ default: () => null }));
vi.mock('../../components/studio/StudioSurface', () => ({
  default: ({ children }) => <div>{children}</div>,
}));
vi.mock('../../components/studio/StudioFlow', () => ({ default: () => null }));
vi.mock('../../components/studio/StudioShapes', () => ({
  default: () => null,
}));

const names = () =>
  screen
    .getAllByTitle('Show in spotlight')
    .map((el) => el.firstChild.textContent);

afterEach(cleanup);
beforeEach(() => window.localStorage.clear());

const renderPage = () =>
  render(
    <ToastContext.Provider value={{ addToast: vi.fn() }}>
      <MemoryRouter>
        <FantasyNameGeneratorPage />
      </MemoryRouter>
    </ToastContext.Provider>,
  );

it('shows a full batch and never repeats it', () => {
  renderPage();
  const first = names();
  expect(first).toHaveLength(12);
  fireEvent.click(screen.getByRole('button', { name: 'Roll batch' }));
  expect(names().some((name) => first.includes(name))).toBe(false);
});

it('rolls wastelanders with surnames', () => {
  renderPage();
  fireEvent.click(screen.getByRole('button', { name: 'Wastelander' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Surname' }));
  expect(names().every((name) => name.includes(' '))).toBe(true);
  expect(screen.getAllByText('Wastelander').length).toBeGreaterThan(12);
});

it('rolls one name into the top of the batch', () => {
  renderPage();
  const before = names();
  fireEvent.click(screen.getByRole('button', { name: 'Roll name' }));
  expect(names().slice(1)).toEqual(before.slice(0, 11));
});

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ToastContext } from '../../context/ToastContext';
import MedinaPage from './MedinaPage';

vi.mock('../../components/studio/StudioSurface', () => ({
  default: ({ children }) => <div>{children}</div>,
}));
vi.mock('../../components/Seo', () => ({ default: () => null }));

beforeEach(() => {
  // No WebGL here, so the page draws the flat map.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    (type) =>
      type === '2d' ? { fillRect: vi.fn(), setTransform: vi.fn() } : null,
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const addToast = vi.fn();
const renderPage = () =>
  render(
    <ToastContext.Provider value={{ addToast }}>
      <MemoryRouter>
        <MedinaPage />
      </MemoryRouter>
    </ToastContext.Provider>,
  );
const button = (name) => screen.getByRole('button', { name });
const map = () => screen.getByRole('img').getAttribute('aria-label');
const seed = () => screen.getByLabelText(/^Seed/);

describe('MedinaPage', () => {
  it('builds a new city and returns to the previous one', async () => {
    renderPage();
    const [first, firstSeed] = [map(), seed().value];
    expect(button('Previous')).toBeDisabled();
    await userEvent.click(button('New city'));
    expect(seed().value).not.toBe(firstSeed);
    await userEvent.click(button('Previous'));
    expect(seed().value).toBe(firstSeed);
    expect(map()).toBe(first);
  });

  it('builds another city with the space bar, but not while typing', () => {
    renderPage();
    const before = seed().value;
    fireEvent.keyDown(seed(), { key: ' ' });
    expect(seed().value).toBe(before);
    fireEvent.keyDown(document.body, { key: ' ' });
    expect(seed().value).not.toBe(before);
  });

  it('keeps the city when only its colours change', async () => {
    renderPage();
    const before = map();
    await userEvent.click(button('Night'));
    expect(button('Night')).toHaveAttribute('aria-pressed', 'true');
    expect(map()).toBe(before);
  });

  it('shows only the figures and settings that apply', async () => {
    renderPage();
    expect(screen.getByText('Bridges')).toBeInTheDocument();
    await userEvent.click(button('Dry'));
    expect(screen.queryByText('Bridges')).not.toBeInTheDocument();
    await userEvent.click(button('City walls and fields'));
    expect(screen.queryByText('Gates')).not.toBeInTheDocument();
    await userEvent.click(button('Spiral'));
    expect(screen.queryByLabelText(/^Crooked/)).not.toBeInTheDocument();
  });

  it('zooms in steps and stops at both ends', async () => {
    renderPage();
    expect(button('Zoom out')).toBeDisabled();
    for (let i = 0; i < 3; i += 1) await userEvent.click(button('Zoom in'));
    expect(screen.getByText('8×')).toBeInTheDocument();
    expect(button('Zoom in')).toBeDisabled();
    await userEvent.click(button('Zoom out'));
    expect(screen.getByText('4×')).toBeInTheDocument();
  });

  it('offers only the flat finish without WebGL', () => {
    renderPage();
    expect(screen.queryByText('Textured')).not.toBeInTheDocument();
    expect(button('Shadows')).toBeInTheDocument();
    expect(button('Save PNG')).toBeInTheDocument();
  });

  it('saves the map as SVG', async () => {
    const create = vi.fn(() => 'blob:map');
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: create,
      revokeObjectURL: vi.fn(),
    });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    renderPage();
    await userEvent.click(button('Save SVG'));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(create.mock.calls[0][0].type).toBe('image/svg+xml');
    vi.unstubAllGlobals();
  });
});

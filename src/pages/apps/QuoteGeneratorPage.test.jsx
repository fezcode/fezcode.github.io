import React from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ToastContext } from '../../context/ToastContext';
import QuoteGeneratorPage from './QuoteGeneratorPage';

// The Studio backdrop draws with WebGL; none of that matters here.
vi.mock('../../components/studio/StudioSurface', () => ({
  default: ({ children }) => <div>{children}</div>,
}));
vi.mock('../../components/studio/StudioFlow', () => ({ default: () => null }));
vi.mock('../../components/studio/StudioShapes', () => ({
  default: () => null,
}));
vi.mock('../../components/Seo', () => ({ default: () => null }));

// jsdom has no 2D canvas: hand back a context that accepts every call.
beforeAll(() => {
  const ctx = new Proxy(
    {},
    {
      get: (target, key) =>
        key in target
          ? target[key]
          : key === 'measureText'
            ? () => ({ width: 10 })
            : key.startsWith('create')
              ? () => ({ addColorStop: () => {} })
              : () => {},
      set: (target, key, value) => {
        target[key] = value;
        return true;
      },
    },
  );
  HTMLCanvasElement.prototype.getContext = () => ctx;
  if (!document.fonts) document.fonts = { ready: Promise.resolve() };
});

afterEach(cleanup);

const renderPage = () =>
  render(
    <ToastContext.Provider value={{ addToast: vi.fn() }}>
      <MemoryRouter>
        <QuoteGeneratorPage />
      </MemoryRouter>
    </ToastContext.Provider>,
  );

describe('QuoteGeneratorPage', () => {
  it('shows every look as a tile, with Aurora picked first', () => {
    renderPage();
    expect(
      screen.getByRole('heading', { name: 'Quote generator' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Aurora/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const looks = screen
      .getAllByRole('button')
      .filter((b) => b.className === 'qg-look');
    expect(looks).toHaveLength(42);
    expect(
      looks.filter((b) => b.getAttribute('aria-pressed') === 'true'),
    ).toHaveLength(1);
  });

  it('resets the background to solid when leaving a gradient look', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: /Tarot/ }));
    await userEvent.click(screen.getByRole('button', { name: /Modern/ }));
    await userEvent.click(screen.getByRole('tab', { name: 'Canvas' }));
    expect(screen.getByRole('button', { name: 'Solid' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('switches size from the stage bar', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: /Story/ }));
    expect(screen.getByText(/1080 × 1920/)).toBeInTheDocument();
    const canvas = screen.getByRole('img', { name: /Quote preview/ });
    expect(canvas.width).toBe(1080);
    expect(canvas.height).toBe(1920);
  });

  it('cycles sample quotes into the words tab', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('tab', { name: 'Words' }));
    await userEvent.click(screen.getByRole('button', { name: /Sample quote/ }));
    expect(screen.getByLabelText('Author')).toHaveValue('Seneca');
  });

  it('asks Google Fonts for every typeface, not just the first', () => {
    renderPage();
    // The font stylesheet lives in <head>, which no screen query reaches.
    // eslint-disable-next-line testing-library/no-node-access
    const link = [...document.head.querySelectorAll('link')].find((l) =>
      l.href.includes('fonts.googleapis.com'),
    );
    const families = new URL(link.href).searchParams.getAll('family');
    expect(families).toHaveLength(14);
    expect(families).toContain('Cinzel:wght@400;700');
  });

  it('lists the typefaces in the type tab', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('tab', { name: 'Type' }));
    const panel = screen.getByRole('tabpanel');
    expect(
      within(panel).getByRole('button', { name: 'Playfair Display' }),
    ).toBeInTheDocument();
  });

  it('swaps the colour fields and offers variations for modern looks', async () => {
    renderPage();
    expect(
      screen.getByRole('button', { name: /New variation/ }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Canvas' }));
    expect(screen.getByText('Accent 2')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Radial' })).toBeNull();
  });

  it('gives classic looks their default size back', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: /Typewriter/ }));
    await userEvent.click(screen.getByRole('tab', { name: 'Type' }));
    expect(screen.getByText('48px')).toBeInTheDocument();
  });
});

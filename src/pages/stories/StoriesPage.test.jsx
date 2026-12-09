/* eslint-disable testing-library/no-node-access -- checks the rendered theme's DOM structure */
import React from 'react';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import StoriesPage from './StoriesPage';
import { parseStoriesUrl, storiesUrl } from './storiesRoutes';

// The page is served the real files in public/, so this also checks that the
// data, the generated stats and the painted plates are where it looks.
const PUBLIC = join(process.cwd(), 'public');
const requested = [];
const serveFromPublic = async (input) => {
  const url = String(input).split('?')[0];
  requested.push(url);
  const file = join(PUBLIC, url);
  const found = url.startsWith('/stories/') && existsSync(file);
  const body = found ? readFileSync(file, 'utf8') : '';
  return {
    ok: found,
    status: found ? 200 : 404,
    text: async () => body,
    json: async () => JSON.parse(body),
  };
};

let where = '';
const Probe = () => {
  const location = useLocation();
  where = location.pathname + location.search;
  return null;
};
const open = (url) =>
  render(
    <React.StrictMode>
      <MemoryRouter initialEntries={[url]}>
        <StoriesPage />
        <Probe />
      </MemoryRouter>
    </React.StrictMode>,
  );
const host = () => document.querySelector('[data-stories-host]');

describe('stories URLs', () => {
  it('round-trips every kind of location', () => {
    [
      '/stories',
      '/stories/books/3',
      '/stories/books/3/pages/2',
      '/stories/characters',
      '/stories/places?book=2&category=city&q=old+town',
      '/stories/items/soul-of-viyu',
      '/stories/timeline?book=5',
      '/stories/authors',
    ].forEach((url) => {
      const [pathname, search = ''] = url.split('?');
      const { route, known } = parseStoriesUrl(pathname, search);
      expect(known).toBe(true);
      expect(storiesUrl(route)).toBe(url);
    });
  });

  it('sends retired and unknown paths to the wall', () => {
    ['/stories/lore', '/stories/books', '/stories/authors/x'].forEach((p) => {
      expect(parseStoriesUrl(p, '')).toEqual({
        route: { name: 'wall' },
        known: false,
      });
    });
    expect(parseStoriesUrl('/stories/', '').known).toBe(true);
  });
});

describe('StoriesPage', () => {
  beforeEach(() => {
    requested.length = 0;
    localStorage.clear();
    vi.stubGlobal('fetch', vi.fn(serveFromPublic));
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('mounts the module on a story URL and unmounts cleanly', async () => {
    const view = open('/stories/books/1/pages/1');
    await waitFor(() => expect(host()?.querySelector('.snf2')).toBeTruthy());
    // StrictMode mounted, destroyed and mounted again: one root, not two.
    expect(document.querySelectorAll('.snf2')).toHaveLength(1);
    expect(document.title).toBe(
      'The Case of the Mirror Man | From Serfs and Frauds',
    );
    expect(document.getElementById('stories-fonts')).toBeTruthy();
    expect(requested).toContain('/stories/stats_en.json');
    await waitFor(() =>
      expect(requested).toContain(
        '/stories/vol-1-thornus/the-reflections/en/the-case-of-the-mirror-man.txt',
      ),
    );
    expect(where).toBe('/stories/books/1/pages/1');

    view.unmount();
    expect(document.querySelector('.snf2')).toBeNull();
    expect(document.getElementById('stories-fonts')).toBeNull();
  });

  it('puts the location the reader moves to in the address', async () => {
    open('/stories/books/1');
    await waitFor(() => expect(host()?.querySelector('.snf2')).toBeTruthy());
    fireEvent.click(host().querySelector('.scr.on [data-key="1.2"]'));
    await waitFor(() => expect(where).toBe('/stories/books/1/pages/2'));
    await waitFor(() =>
      expect(document.title).toBe(
        'The Skulls in the Ceiling | From Serfs and Frauds',
      ),
    );
  });

  it('rewrites a retired URL to the wall', async () => {
    open('/stories/lore');
    await waitFor(() => expect(host()?.querySelector('.snf2')).toBeTruthy());
    await waitFor(() => expect(where).toBe('/stories'));
    expect(document.title).toBe('From Serfs and Frauds | Fezcodex');
  });

  it('shows a plain error with a retry, in the remembered language', async () => {
    // Turkish has not been loaded by the tests above, so nothing is cached.
    localStorage.setItem('stories-language', JSON.stringify('tr'));
    fetch.mockImplementation(async () => ({ ok: false, status: 500 }));
    open('/stories');
    await screen.findByRole('alert');
    fetch.mockImplementation(serveFromPublic);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(host()?.querySelector('.snf2')).toBeTruthy());
    expect(requested).toContain('/stories/books_tr.piml');
    expect(requested).toContain('/stories/stats_tr.json');
  });
});

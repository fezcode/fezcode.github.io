import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import DirectorCollectionPage from './DirectorCollectionPage';
import { clearDemystifyCache, parseBlocks, toEntry } from './demystifyData';

vi.mock('../../components/Seo', () => ({ default: () => null }));

const DIRECTOR_INDEX = `===
id: michael-mann
rank: 01
name: MICHAEL MANN
years: 1981 → present
films:
 - Thief | 1981
 - Heat | 1995 | heat-1995-movie
 - Collateral | 2004

===
id: guy-ritchie
rank: 02
name: GUY RITCHIE
films:
 - Snatch | 2000
`;

const MOVIE_INDEX = `===
id: cross-cutting
rank: 01
name: CROSS-CUTTING
family: Cut
examples:
 - Heat | the crew and the cops assembling in parallel

===
id: low-key-light
rank: 02
name: LOW-KEY LIGHT
family: Light
examples:
 - Collateral | Los Angeles at night
`;

let files;

const mockFetch = () =>
  vi.fn((url) => {
    const body = files[url];
    if (body === undefined) return Promise.resolve({ ok: false, status: 404 });
    return Promise.resolve({ ok: true, text: () => Promise.resolve(body) });
  });

const renderDirector = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/demystify/director"
          element={<DirectorCollectionPage />}
        />
        <Route
          path="/demystify/director/:entryId"
          element={<DirectorCollectionPage />}
        />
      </Routes>
    </MemoryRouter>,
  );

/** The film's own row: the list item that names it and holds no other list. */
const filmRow = (title) =>
  screen
    .getAllByRole('listitem')
    .find(
      (item) =>
        within(item).queryByText(title) &&
        within(item).queryAllByRole('listitem').length === 0,
    );

beforeEach(() => {
  files = {
    '/demystify/director/index.txt': DIRECTOR_INDEX,
    '/demystify/movie/index.txt': MOVIE_INDEX,
  };
  clearDemystifyCache();
  global.fetch = mockFetch();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  clearDemystifyCache();
});

describe('films field', () => {
  it('reads title, year and an optional log slug', () => {
    const [mann] = parseBlocks(DIRECTOR_INDEX).map(toEntry);
    expect(mann.films).toEqual([
      { title: 'Thief', year: '1981', log: '' },
      { title: 'Heat', year: '1995', log: 'heat-1995-movie' },
      { title: 'Collateral', year: '2004', log: '' },
    ]);
  });
});

describe('DirectorCollectionPage', () => {
  it('lists the directors in file order', async () => {
    renderDirector('/demystify/director');
    const names = await screen.findAllByRole('heading', { level: 2 });
    expect(names.map((h) => h.textContent)).toEqual([
      'MICHAEL MANN',
      'GUY RITCHIE',
    ]);
  });

  it('links a logged film to its log and a cited film to its technique', async () => {
    renderDirector('/demystify/director');
    await screen.findByText('Heat');
    const heat = filmRow('Heat');
    expect(within(heat).getByRole('link', { name: 'LOG' })).toHaveAttribute(
      'href',
      '/logs/movie/heat-1995-movie',
    );
    expect(
      await within(heat).findByRole('link', { name: 'CROSS-CUTTING' }),
    ).toHaveAttribute('href', '/demystify/movie/cross-cutting');

    const collateral = filmRow('Collateral');
    expect(within(collateral).queryByRole('link', { name: 'LOG' })).toBeNull();
    expect(
      await within(collateral).findByRole('link', { name: 'LOW-KEY LIGHT' }),
    ).toHaveAttribute('href', '/demystify/movie/low-key-light');
  });

  it('lists a film that is neither logged nor cited without links', async () => {
    renderDirector('/demystify/director');
    await screen.findByText('Thief');
    const thief = filmRow('Thief');
    expect(within(thief).queryAllByRole('link')).toHaveLength(0);
  });

  it('still lists every film when the movie collection cannot be read', async () => {
    delete files['/demystify/movie/index.txt'];
    renderDirector('/demystify/director');
    await screen.findByText('Heat');
    const heat = filmRow('Heat');
    expect(within(heat).getByRole('link', { name: 'LOG' })).toBeInTheDocument();
    expect(screen.getByText('Collateral')).toBeInTheDocument();
  });

  it('shows one director with a way to the next', async () => {
    renderDirector('/demystify/director/michael-mann');
    expect(
      await screen.findByRole('heading', { level: 2, name: 'MICHAEL MANN' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Snatch')).toBeNull();
    expect(screen.getByRole('link', { name: /GUY RITCHIE/ })).toHaveAttribute(
      'href',
      '/demystify/director/guy-ritchie',
    );
  });

  it('says so when no director has that id', async () => {
    renderDirector('/demystify/director/nobody');
    expect(
      await screen.findByText(/NO DIRECTOR FILED UNDER/),
    ).toBeInTheDocument();
  });
});

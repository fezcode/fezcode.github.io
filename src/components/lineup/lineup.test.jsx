import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { vi } from 'vitest';
import LineupSearch from './LineupSearch';
import { SKINS } from './skins';
import { fold, lineUp, splitTitle } from './lineup';

const items = [
  ['Orlando', 'post'],
  ['Milan', 'post'],
  ['Lanzarote', 'log'],
  ['Atlanta', 'app'],
  ['Oslo', 'app', ['land']],
  ['Toggle lan', 'command'],
].map(([title, type, tags]) => ({
  title,
  type,
  tags,
  path: type === 'command' ? undefined : `/${title.toLowerCase()}`,
}));

vi.mock('../../hooks/useSearchableData', () => ({
  default: () => ({ items, isLoading: false }),
}));

describe('lineUp', () => {
  it('cuts titles around the match and ranks early matches first', () => {
    const { rows, lined, total } = lineUp(items, 'lan');
    expect(rows.map((row) => row.item.title)).toEqual([
      'Lanzarote',
      'Orlando',
      'Milan',
      'Atlanta',
      'Oslo',
    ]);
    expect(rows[3]).toMatchObject({ pre: 'At', hit: 'lan', post: 'ta' });
    expect([lined, total]).toEqual([4, 5]);
  });

  it('keeps indexes right with Turkish letters and accents', () => {
    expect(fold('İstanbul IŞIK ığdır')).toHaveLength(19);
    expect(splitTitle('Güzel İstanbul', 'ist')).toMatchObject({
      pre: 'Güzel ',
      hit: 'İst',
      post: 'anbul',
    });
  });

  it('prefers the start of a word', () => {
    expect(splitTitle('Smart art', 'art').pre).toBe('Smart ');
  });
});

const Where = () => <output>{useLocation().pathname}</output>;
const open = (theme = 'studio') => {
  const toggleSearch = vi.fn();
  render(
    <MemoryRouter>
      <LineupSearch theme={theme} toggleSearch={toggleSearch} />
      <Where />
    </MemoryRouter>,
  );
  return toggleSearch;
};
const field = () => screen.getByRole('combobox');

describe('LineupSearch', () => {
  it.each(Object.keys(SKINS))('lists matches in the %s theme', (theme) => {
    open(theme);
    expect(field()).toHaveFocus();
    userEvent.type(field(), 'lan');
    expect(screen.getAllByRole('option')).toHaveLength(5);
    expect(
      screen.getByRole('option', { name: 'Orlando, post' }),
    ).toHaveTextContent('Orlandopost');
  });

  it('opens the highlighted result with the arrow keys and Enter', () => {
    const toggleSearch = open();
    userEvent.type(field(), 'lan');
    fireEvent.keyDown(field(), { key: 'ArrowDown' });
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(screen.getByText('/orlando')).toBeInTheDocument();
    expect(toggleSearch).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape and says when nothing matches', () => {
    const toggleSearch = open();
    userEvent.type(field(), 'zzz');
    expect(screen.queryByRole('option')).toBeNull();
    expect(screen.getByText(SKINS.studio.empty)).toBeInTheDocument();
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(toggleSearch).toHaveBeenCalledTimes(1);
  });
});

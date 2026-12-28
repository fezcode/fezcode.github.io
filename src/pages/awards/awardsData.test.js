// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import piml from 'piml';
import {
  countLine,
  dateLine,
  logFolders,
  numberWord,
  resolveAwards,
  splitTitle,
  titleLines,
} from './awardsData';

const parse = (path) => piml.parse(readFileSync(join('public', path), 'utf8'));

describe('awards text helpers', () => {
  it('takes the year and the medium out of log titles', () => {
    expect(splitTitle('Heat (1995)')).toEqual({
      title: 'Heat',
      released: '1995',
    });
    expect(splitTitle('The Jason Bourne Series (2002–2007)').released).toBe(
      '2002',
    );
    expect(splitTitle('Severance (TV Series)').title).toBe('Severance');
    expect(splitTitle(1670).title).toBe('1670');
    expect(splitTitle('True Detective (Season 1)').title).toBe(
      'True Detective (Season 1)',
    );
  });

  it('breaks long titles near the middle and leaves short ones whole', () => {
    expect(titleLines('Heat')).toEqual(['Heat']);
    expect(titleLines('Children of Men')).toEqual(['Children', 'of Men']);
    expect(titleLines('Kingdom Two Crowns: Norse Lands')).toEqual([
      'Kingdom',
      'Two Crowns:',
      'Norse Lands',
    ]);
  });

  it('writes numbers and dates as words', () => {
    expect([4, 20, 25, 100].map(numberWord)).toEqual([
      'four',
      'twenty',
      'twenty-five',
      '100',
    ]);
    expect(dateLine({ kind: '', released: '', logged: 'May 2026' })).toBe(
      'Logged May 2026',
    );
    expect(
      dateLine({ kind: 'Album', released: '2018', logged: 'May 2026' }),
    ).toBe('Album, released 2018, logged May 2026');
  });
});

describe('resolveAwards', () => {
  const logs = {
    movie: [
      {
        slug: 'heat',
        title: 'Heat (1995)',
        director: 'Michael Mann',
        date: '2025-08-28',
        image: '/heat.webp',
      },
      { slug: 'relay', title: 'Relay', date: '2025-10-16', image: '/r.webp' },
    ],
  };
  const award = (category) => ({
    awards: [
      {
        year: 2025,
        categories: [{ name: 'Movie', log: 'movie', ...category }],
      },
    ],
  });

  it('puts the winner first and fills it in from the log', () => {
    const [year] = resolveAwards(
      award({
        winner: 'heat',
        nominees: [{ slug: 'relay' }, { slug: 'heat' }],
      }),
      logs,
    );
    expect(year.categories[0].items.map((item) => item.title)).toEqual([
      'Heat',
      'Relay',
    ]);
    expect(year.categories[0].items[0]).toMatchObject({
      by: 'Michael Mann',
      dates: 'Released 1995, logged August 2025',
      path: '/discovery/movie/heat',
    });
    expect(countLine(year)).toContain('Two things');
  });

  it('lets the awards file override the log, or stand without one', () => {
    const [year] = resolveAwards(
      award({
        winner: 'unlogged',
        nominees: [
          { slug: 'unlogged', title: 'Unlogged', art: '/u.webp' },
          { slug: 'heat', by: 'M. Mann', art: '/big.webp' },
        ],
      }),
      logs,
    );
    expect(year.categories[0].items[0]).toMatchObject({ path: '', dates: '' });
    expect(year.categories[0].items[1]).toMatchObject({
      by: 'M. Mann',
      art: '/big.webp',
    });
  });

  it('leaves out categories that have no winner', () => {
    expect(
      resolveAwards(
        award({ winner: 'nobody', nominees: [{ slug: 'heat' }] }),
        logs,
      ),
    ).toEqual([]);
  });
});

describe('a locked year', () => {
  const locked = { year: 2027, style: 'dunes', locked: true };

  it('is kept without any picks', () => {
    expect(resolveAwards({ awards: [locked] }, {})).toEqual([
      { ...locked, categories: [] },
    ]);
  });

  it('gives nothing away when picks were written down early', () => {
    const nominee = { slug: 'heat', title: 'Heat', art: '/heat.webp' };
    const categories = [
      { name: 'Movie', winner: 'heat', nominees: [nominee] },
    ];
    const [early] = resolveAwards({ awards: [{ ...locked, categories }] }, {});
    expect(early.categories).toEqual([]);
    const open = { ...locked, locked: false, categories };
    expect(resolveAwards({ awards: [open] }, {})[0].categories).toHaveLength(1);
  });
});

describe('public/awards/awards.piml', () => {
  const raw = parse('awards/awards.piml');
  const logs = Object.fromEntries(
    logFolders(raw).map((folder) => [
      folder,
      parse(`logs/${folder}/${folder}.piml`).logs,
    ]),
  );
  const awards = resolveAwards(raw, logs);

  it('resolves every nominee, winner and picture', () => {
    expect(awards).toHaveLength(raw.awards.length);
    for (const award of raw.awards) {
      const resolved = awards.find((entry) => entry.year === award.year);
      for (const category of award.categories || []) {
        const label = `${award.year} ${category.name}`;
        const match = resolved.categories.find((c) => c.name === category.name);
        expect(match, `${label} has a winner`).toBeTruthy();
        expect(match.items[0].slug, label).toBe(category.winner);
        expect(match.items, label).toHaveLength(category.nominees.length);
        for (const item of match.items) {
          expect(existsSync(join('public', item.art)), item.art).toBe(true);
        }
      }
    }
  });
});

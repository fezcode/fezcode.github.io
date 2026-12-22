import { describe, expect, it } from 'vitest';
import { GENRES, MOODS, SETTINGS } from '../data/gameNameWords';
import { GENRE_TWISTS, SHARED } from '../data/gameNameTwists';
import {
  DEFAULT_OPTIONS,
  SHAPES,
  WORD_COUNTS,
  generateNames,
  matchingTemplates,
  rerollName,
} from './gameNames';

// Small seeded generator, so a failure can be repeated.
const seeded = (seed = 1) => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
};
const make = (options, count = 40) =>
  generateNames({ ...DEFAULT_OPTIONS, ...options }, count, seeded(7));
const count = (text) => text.split(' ').length;
const content = (name) => name.tokens.filter((token) => !token.fixed);

describe('game name generator', () => {
  it.each(Object.keys(GENRES))('fills every word count for %s', (genre) => {
    for (const words of WORD_COUNTS) {
      const names = make({ genre, words }, 12);
      expect(names).toHaveLength(12);
      expect(names.every((name) => count(name.main) === words)).toBe(true);
      expect(new Set(names.map((name) => name.title)).size).toBe(12);
    }
  });

  it('keeps every pool entry a single word', () => {
    for (const group of [GENRES, SETTINGS, MOODS, GENRE_TWISTS, { SHARED }])
      for (const { label, sound, ...slots } of Object.values(group))
        for (const words of Object.values(slots))
          for (const word of words) expect(word).toMatch(/^[A-Za-z]+$/);
  });

  it('has the stranger words for every genre', () => {
    expect(Object.keys(GENRE_TWISTS).sort()).toEqual(
      Object.keys(GENRES).sort(),
    );
  });

  it.each(SHAPES.slice(1).map(({ value }) => value))(
    'sticks to the %s style for every genre',
    (shape) => {
      for (const genre of Object.keys(GENRES)) {
        const names = make({ genre, shape }, 6);
        expect(names).toHaveLength(6);
        expect(names.every(({ style }) => style === shape)).toBe(true);
        // A lowercase leftover would be a slot name with a typo in it.
        const printed = names.flatMap(({ tokens }) =>
          tokens.filter(({ fixed }) => fixed).map(({ text }) => text),
        );
        for (const text of printed)
          expect(text).toMatch(/^([A-Z].*|the|of|and|an?|in|to|at)$/);
      }
    },
  );

  it('lets the boldness setting choose between plain and strange', () => {
    const bold = (options) => make(options).map((n) => n.template.bold);
    expect(bold({ boldness: 'classic' })).not.toContain(true);
    expect(bold({ boldness: 'wild' })).not.toContain(false);
    expect(new Set(bold({})).size).toBe(2);
  });

  it('writes "an" before a vowel', () => {
    for (const { title } of make({ shape: 'phrase', genre: 'horror' }, 150)) {
      expect(title).not.toMatch(/\ba [AEIOU]/);
      expect(title).not.toMatch(/\ban [^AEIOU]/);
    }
  });

  it('obeys the rule for "The"', () => {
    expect(make({ the: 'always' }).every((n) => /^The /.test(n.main))).toBe(
      true,
    );
    expect(make({ the: 'never' }).some((n) => /^The /.test(n.main))).toBe(
      false,
    );
  });

  it('starts with the chosen letter, looking past "The"', () => {
    const names = make({ letter: 'S' });
    expect(names.length).toBeGreaterThan(10);
    for (const { main } of names) expect(main).toMatch(/^(The )?S/);
  });

  it('gives every main word the same initial when asked', () => {
    const names = make({ alliterate: true, words: 4 }, 10);
    expect(names.length).toBeGreaterThan(3);
    for (const name of names)
      expect(new Set(content(name).map((t) => t.text[0])).size).toBe(1);
  });

  it('places your own words and counts them', () => {
    const include = 'space goat';
    for (const name of make({ include, words: 4 }, 10)) {
      expect(name.main).toContain('Space Goat');
      expect(count(name.main)).toBe(4);
    }
    for (const { main } of make({ include, position: 'first' }))
      expect(main).toMatch(/^(The )?Space Goat/);
    for (const { main } of make({ include, position: 'last' }))
      expect(main).toMatch(/Space Goat$/);
  });

  it('respects the length limit and the banned words', () => {
    for (const { title } of make({
      maxLength: 18,
      avoid: 'crown, OATH',
      subtitle: false,
    })) {
      expect(title.length).toBeLessThanOrEqual(18);
      expect(title).not.toMatch(/crown|oath/i);
    }
  });

  it('adds subtitles and sequel numbers after the counted title', () => {
    for (const name of make({ words: 2, subtitle: true, extra: 'roman' })) {
      expect(count(name.main)).toBe(2);
      expect(name.tail).toMatch(/^ (II|III|IV|V): \S/);
    }
  });

  it('rerolls everything except the locked words', () => {
    const options = { ...DEFAULT_OPTIONS, words: 5 };
    const [name] = generateNames(options, 1, seeded(3));
    const index = name.tokens.findIndex((token) => !token.fixed);
    const locked = {
      ...name,
      tokens: name.tokens.map((token, i) =>
        i === index ? { ...token, locked: true } : token,
      ),
    };
    const next = rerollName(locked, options, seeded(9));
    expect(next.title).not.toBe(name.title);
    expect(next.tokens[index].text).toBe(name.tokens[index].text);
    expect(count(next.main)).toBe(5);
  });

  it('returns nothing for rules that cannot go together', () => {
    const impossible = { ...DEFAULT_OPTIONS, words: 1, the: 'always' };
    expect(matchingTemplates(impossible)).toHaveLength(0);
    expect(generateNames(impossible, 5)).toEqual([]);
  });
});

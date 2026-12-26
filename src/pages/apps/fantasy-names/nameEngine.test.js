import { describe, expect, it } from 'vitest';
import {
  CADENCES,
  LINEAGE_KEYS,
  SOUNDS,
  STYLES,
  createNameMaker,
  isRude,
} from './nameEngine';

// A small seeded generator, so a failure can be reproduced.
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const draw = (lineage, count, options, seed = 7) => {
  const next = createNameMaker(seeded(seed));
  return Array.from({ length: count }, () => next(lineage, options));
};

describe.each(LINEAGE_KEYS)('%s names', (lineage) => {
  it('never shows a name twice, in any cadence or style', () => {
    const next = createNameMaker(seeded(3));
    const names = [];
    for (const { id: cadence } of CADENCES)
      for (const { id: style } of STYLES)
        for (let i = 0; i < 80; i += 1)
          names.push(next(lineage, { cadence, style }));
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) {
      expect(name).toMatch(/^[A-Z][A-Za-z-]*( [A-Za-z0-9-]+)*$/);
      expect(isRude(name)).toBe(false);
    }
  });

  it('fills a batch with names that do not look alike', () => {
    for (let seed = 1; seed <= 10; seed += 1) {
      const batch = draw(lineage, 18, {}, seed);
      const openings = batch.map((name) => name.split(' ')[0].slice(0, 3));
      expect(new Set(openings).size).toBe(18);
    }
  });

  it('adds a surname or a title when asked', () => {
    const surnames = draw(lineage, 30, { style: 'surname' });
    expect(surnames.every((name) => name.includes(' '))).toBe(true);
    const titles = draw(lineage, 30, { style: 'title' });
    expect(titles.every((name) => / (the|of|from) /.test(name))).toBe(true);
  });

  it('has hundreds of thousands of first names', () => {
    expect(SOUNDS[lineage].combinations).toBeGreaterThan(500000);
  });
});

it('keeps consonants sayable', () => {
  for (const lineage of LINEAGE_KEYS)
    for (const name of draw(lineage, 200, {}))
      expect(name.toLowerCase()).not.toMatch(
        /[bcdfgjklmnpqrstvwxz]{6}|(.)\1\1/,
      );
});

it('spots rude words inside a name', () => {
  expect(isRude('Fukka')).toBe(true);
  expect(isRude('Cassidy Brassbell')).toBe(false);
});

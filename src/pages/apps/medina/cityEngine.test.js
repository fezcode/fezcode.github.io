import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CITY,
  FORMATS,
  PLANS,
  SCALES,
  WATERS,
  citySvg,
  generateCity,
} from './cityEngine';
import { MATERIAL } from './motifs';
import { PALETTES } from './palettes';
import { stampCity } from './surface';

const variations = PLANS.flatMap(({ value: plan }) =>
  WATERS.flatMap(({ value: water }) =>
    [true, false].map((walls) => ({
      ...DEFAULT_CITY,
      scale: 'town',
      plan,
      water,
      walls,
    })),
  ),
);
const rectsOf = (city) => [
  ...city.base,
  ...city.lots.flatMap(({ rects }) => rects),
];

describe('cityEngine', () => {
  it('rebuilds the same city from the same seed', () => {
    expect(generateCity(DEFAULT_CITY, 'a')).toEqual(
      generateCity(DEFAULT_CITY, 'a'),
    );
    expect(generateCity(DEFAULT_CITY, 'a').lots).not.toEqual(
      generateCity(DEFAULT_CITY, 'b').lots,
    );
  });

  it.each(variations)(
    'builds $plan / $water / walls $walls inside its frame',
    (options) => {
      for (const seed of ['1', '2', '3']) {
        const city = generateCity(options, seed);
        expect(city.counts.houses).toBeGreaterThan(100);
        if (!options.walls) expect(city.counts.gates).toBe(0);
        const known = PALETTES.zellige.colors;
        const wrong = rectsOf(city).filter(
          ([x, y, w, h, token]) =>
            !(x >= 0 && y >= 0 && w > 0 && h > 0) ||
            x + w > city.width ||
            y + h > city.height ||
            !known[token],
        );
        expect(wrong).toEqual([]);
      }
    },
  );

  it('never lets two houses overlap', () => {
    const city = generateCity(DEFAULT_CITY, 'overlap');
    const seen = new Set();
    let clashes = 0;
    for (const { rects } of city.lots) {
      // A house starts with its outline; shadows and fields do not.
      const outline = rects.find(([, , , , token]) => token === 'line');
      if (!outline || !Number.isInteger(outline[0])) continue;
      const [x, y, w, h] = outline;
      if (w === 5 && h === 5) continue; // towers sit on the wall
      for (let j = y; j < y + h; j += 1)
        for (let i = x; i < x + w; i += 1) {
          const key = `${i},${j}`;
          if (seen.has(key)) clashes += 1;
          seen.add(key);
        }
    }
    expect(clashes).toBe(0);
    expect(seen.size).toBeGreaterThan(1000);
  });

  it('fills the map with fine detail', () => {
    const city = generateCity(DEFAULT_CITY, 'detail');
    expect(rectsOf(city).length).toBeGreaterThan(25000);
    expect(city.counts.landmarks).toBeGreaterThan(5);
  });

  it('gives every box a height and a material', () => {
    const city = generateCity(DEFAULT_CITY, 'surface');
    const known = new Set(Object.values(MATERIAL));
    const wrong = rectsOf(city).filter(
      ([, , , , , z, material]) => !(z > -1 && z < 6.9) || !known.has(material),
    );
    expect(wrong).toEqual([]);
    const used = new Set(rectsOf(city).map((rect) => rect[6]));
    expect(used.size).toBe(known.size);
  });

  it('stamps colour, height and material on whole texels', () => {
    const options = { ...DEFAULT_CITY, scale: 'town' };
    const city = generateCity(options, 'stamp');
    const { colors } = PALETTES.zellige;
    const { width, height, color, data } = stampCity(city, colors);
    expect([width, height]).toEqual([city.width * 8, city.height * 8]);
    expect(color.includes(0)).toBe(false); // nothing left unpainted
    expect(data.includes(0)).toBe(false);
    const [r, g, b] = [1, 3, 5].map((i) =>
      parseInt(colors.shade.slice(i, i + 2), 16),
    );
    const shade = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
    expect(color.includes(shade)).toBe(false); // the sun casts shadows instead
    expect(stampCity(city, colors, { lit: false }).color).toContain(shade);
  });

  it('handles every size and shape', () => {
    for (const { value: scale } of SCALES)
      for (const { value: format } of FORMATS) {
        const city = generateCity({ ...DEFAULT_CITY, scale, format }, '7');
        expect(Math.sign(city.width - city.height)).toBe(
          { square: 0, portrait: -1, landscape: 1 }[format],
        );
      }
  });

  it('writes an SVG with right angles only', () => {
    const city = generateCity(DEFAULT_CITY, '1');
    const svg = citySvg(city, PALETTES.night.colors);
    expect(svg).not.toContain('undefined');
    for (const [, d] of svg.matchAll(/ d="([^"]+)"/g))
      expect(d).toMatch(/^(M[\d.]+ [\d.]+h[\d.]+v[\d.]+h-[\d.]+z)+$/);
    const boxes = svg.match(/z/g).length;
    expect(boxes).toBeGreaterThanOrEqual(rectsOf(city).length);
    const { shade } = PALETTES.night.colors;
    expect(citySvg(city, PALETTES.night.colors, false)).not.toContain(shade);
  });

  it('gives every palette the same colours to fill', () => {
    const keys = Object.keys(PALETTES.zellige.colors).sort();
    for (const { colors } of Object.values(PALETTES))
      expect(Object.keys(colors).sort()).toEqual(keys);
  });
});

import { describe, expect, it } from 'vitest';
import { MAX_BLOBS, MELTS, fieldAt, gooAt, loopAt } from './motion';
import { coverFit } from './renderer';

// The shader adds ripples of up to 0.026 on top of this field.
const RIPPLE = 0.026;
const ASPECTS = [0.5, 9 / 16, 1, 16 / 9, 2];
const SEEDS = [1, 7, 42, 500, 999];

function everyFrame(progress, check) {
  MELTS.forEach(({ id }) =>
    ASPECTS.forEach((aspect) =>
      SEEDS.forEach((seed) =>
        [0.55, 1.45].forEach((size) => {
          const phase = progress / 2;
          const goo = gooAt({ melt: id, progress, phase, aspect, seed, size });
          for (let y = 0; y <= 1; y += 0.1) {
            for (let x = 0; x <= 1; x += 0.1) {
              check(fieldAt(goo, x * aspect, y, 0.185), `${id} ${aspect}`);
            }
          }
        }),
      ),
    ),
  );
}

describe('goo motion', () => {
  it('starts with none of the liquid photo showing', () => {
    let lowest = Infinity;
    everyFrame(0, (d) => (lowest = Math.min(lowest, d)));
    expect(lowest).toBeGreaterThan(RIPPLE + 0.05);
  });

  it('ends with the whole frame covered, past the rim of the lens', () => {
    let highest = -Infinity;
    everyFrame(1, (d) => (highest = Math.max(highest, d)));
    expect(highest).toBeLessThan(-RIPPLE - 0.05);
  });

  it('shows both photos halfway through', () => {
    MELTS.forEach(({ id }) => {
      let wet = 0;
      let dry = 0;
      const goo = gooAt({
        melt: id,
        progress: 0.5,
        phase: 0.25,
        aspect: 1,
        seed: 7,
        size: 1,
      });
      for (let i = 0; i < 400; i += 1) {
        const d = fieldAt(goo, (i % 20) / 19, Math.floor(i / 20) / 19, 0.1);
        if (d < 0) wet += 1;
        else dry += 1;
      }
      expect(wet, id).toBeGreaterThan(60);
      expect(dry, id).toBeGreaterThan(60);
    });
  });

  it('never makes more blobs than the shader has room for', () => {
    MELTS.forEach(({ id }) => {
      const { blobs } = gooAt({
        melt: id,
        progress: 0.4,
        phase: 0.2,
        aspect: 1,
        seed: 3,
        size: 1,
      });
      expect(blobs.length).toBeLessThanOrEqual(MAX_BLOBS);
      expect(blobs.flat().every(Number.isFinite)).toBe(true);
    });
  });

  it('melts there and back in one loop with no seam', () => {
    expect(loopAt(0)).toEqual({ progress: 0, swapped: false });
    expect(loopAt(0.499)).toEqual({ progress: 1, swapped: false });
    expect(loopAt(0.5)).toEqual({ progress: 0, swapped: true });
    expect(loopAt(0.999)).toEqual({ progress: 1, swapped: true });
    expect(loopAt(1)).toEqual(loopAt(0));
  });
});

describe('coverFit', () => {
  it('crops the long side of a photo and never stretches it', () => {
    expect(coverFit(2, 1)).toEqual([0.5, 1]);
    expect(coverFit(0.5, 1)).toEqual([1, 0.5]);
    expect(coverFit(1.5, 1.5)).toEqual([1, 1]);
  });
});

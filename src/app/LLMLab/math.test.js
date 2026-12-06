import { describe, expect, it } from 'vitest';
import {
  LOSSES,
  bpeSteps,
  cosine,
  crossEntropy,
  gradientDescent,
  nextWordDistribution,
  sample,
  softmax,
  topK,
  topP,
  trainBigram,
} from './math';

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const close = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

describe('softmax', () => {
  it('gives probabilities that sum to 1, largest logit largest', () => {
    const p = softmax([2, 1, 0.1]);
    expect(close(sum(p), 1)).toBe(true);
    expect(p[0]).toBeGreaterThan(p[1]);
    expect(p[1]).toBeGreaterThan(p[2]);
  });

  it('matches the hand calculation for [2, 1, 0]', () => {
    const e = [Math.exp(2), Math.exp(1), 1];
    const t = sum(e);
    softmax([2, 1, 0]).forEach((q, i) => expect(close(q, e[i] / t)).toBe(true));
  });

  it('is unchanged by adding a constant (the max-subtraction trick is safe)', () => {
    const a = softmax([1, 2, 3]);
    const b = softmax([1001, 1002, 1003]);
    a.forEach((q, i) => expect(close(q, b[i])).toBe(true));
  });

  it('low temperature sharpens, high temperature flattens', () => {
    const cold = softmax([2, 1, 0], 0.2);
    const hot = softmax([2, 1, 0], 5);
    expect(cold[0]).toBeGreaterThan(0.99);
    expect(Math.max(...hot) - Math.min(...hot)).toBeLessThan(0.2);
  });
});

describe('sampling helpers', () => {
  it('cross-entropy is -ln(p) of the correct token', () => {
    expect(close(crossEntropy([0.5, 0.25, 0.25], 0), Math.log(2))).toBe(true);
  });

  it('top-k keeps k tokens and renormalizes', () => {
    const p = topK([0.5, 0.3, 0.15, 0.05], 2);
    expect(p.filter((q) => q > 0)).toHaveLength(2);
    expect(close(sum(p), 1)).toBe(true);
    expect(close(p[0], 0.5 / 0.8)).toBe(true);
  });

  it('top-p keeps the smallest set reaching p', () => {
    const p = topP([0.5, 0.3, 0.15, 0.05], 0.75);
    expect(p.filter((q) => q > 0)).toHaveLength(2);
    expect(close(sum(p), 1)).toBe(true);
  });

  it('sample follows the cumulative distribution', () => {
    expect(sample([0.2, 0.5, 0.3], () => 0.1)).toBe(0);
    expect(sample([0.2, 0.5, 0.3], () => 0.6)).toBe(1);
    expect(sample([0.2, 0.5, 0.3], () => 0.95)).toBe(2);
  });
});

describe('vectors', () => {
  it('cosine: same direction 1, perpendicular 0, opposite -1', () => {
    expect(close(cosine([1, 2], [2, 4]), 1)).toBe(true);
    expect(close(cosine([1, 0], [0, 3]), 0)).toBe(true);
    expect(close(cosine([1, 1], [-1, -1]), -1)).toBe(true);
    expect(cosine([0, 0], [1, 1])).toBe(0);
  });
});

describe('byte-pair encoding', () => {
  it('merges the most frequent pair first and shrinks the token count', () => {
    const steps = bpeSteps('low lower lowest', 3);
    expect(steps[0].tokens).toHaveLength('low lower lowest'.length);
    expect(steps[1].merge).toEqual(['l', 'o']);
    expect(steps[1].count).toBe(3);
    expect(steps[2].merge).toEqual(['lo', 'w']);
    expect(steps.at(-1).tokens.length).toBeLessThan(steps[0].tokens.length);
    expect(steps.at(-1).tokens.join('')).toBe('low lower lowest');
  });

  it('stops when no pair repeats', () => {
    expect(bpeSteps('abc', 5)).toHaveLength(1);
  });
});

describe('gradient descent', () => {
  it('walks downhill to the bottom of the bowl', () => {
    const { g } = LOSSES.bowl;
    const path = gradientDescent({ grad: g, start: -1, lr: 0.1, steps: 60 });
    expect(Math.abs(path.at(-1) - 3)).toBeLessThan(1e-3);
  });

  it('a learning rate that is too large diverges', () => {
    const { g } = LOSSES.bowl;
    const path = gradientDescent({ grad: g, start: -1, lr: 1.1, steps: 60 });
    expect(Math.abs(path.at(-1) - 3)).toBeGreaterThan(10);
  });
});

describe('bigram model', () => {
  it('counts which word follows which', () => {
    const table = trainBigram('the cat sat. the cat ran. the dog sat.');
    const after = nextWordDistribution(table, 'the');
    expect(after[0]).toMatchObject({ word: 'cat', count: 2 });
    expect(close(after[0].p, 2 / 3)).toBe(true);
    expect(nextWordDistribution(table, 'zebra')).toEqual([]);
  });
});

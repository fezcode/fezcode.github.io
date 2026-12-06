import { attend, attentionMatrix, countParams, layernorm, rmsnorm, rope, route } from './transformerMath';
import { dot } from './math';

it('attention matches the Lesson 7 hand calculation', () => {
  // 'sat' query [1,1] against keys of the, cat, sat (lesson07_attention/attention_by_hand.py)
  const { weights } = attend([1, 1], [[1, 0], [0, 2], [1, 2]], [[1, 0], [0, 1], [1, 1]]);
  expect(weights.map((w) => +w.toFixed(3))).toEqual([0.14, 0.284, 0.576]);
});

it('the causal mask zeroes attention to later tokens', () => {
  const m = attentionMatrix([[1, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]], { causal: true });
  expect(m[0]).toEqual([1, 0, 0]);
  expect(m[1][2]).toBe(0);
  m.forEach((row) => expect(row.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10));
});

it('RoPE dot products depend only on the distance between positions', () => {
  const q = [0.3, -1.2, 0.8, 0.5];
  const k = [1.1, 0.4, -0.6, 0.9];
  const a = dot(rope(q, 5), rope(k, 2));
  const b = dot(rope(q, 105), rope(k, 102));
  expect(a).toBeCloseTo(b, 8);
  expect(Math.hypot(...rope(q, 7))).toBeCloseTo(Math.hypot(...q), 10); // rotation keeps length
});

it('norms rescale to unit root-mean-square', () => {
  const r = rmsnorm([3, 4]);
  expect(Math.sqrt((r[0] ** 2 + r[1] ** 2) / 2)).toBeCloseTo(1, 5);
  const l = layernorm([1, 2, 3, 6]);
  expect(l.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 10);
});

it('top-k routing keeps k experts with weights summing to one', () => {
  const r = route([2, 0.5, 1.5, -1], 2);
  expect(r.map((c) => c.expert)).toEqual([0, 2]);
  expect(r[0].weight + r[1].weight).toBeCloseTo(1, 10);
});

it('parameter counts match real checkpoints exactly', () => {
  // Llama 3.1 8B: 8,030,261,248 in its safetensors files
  expect(countParams({ vocab: 128256, dModel: 4096, layers: 32, heads: 32, kvHeads: 8, ffDim: 14336 }).total)
    .toBe(8030261248);
  // Qwen3-0.6B-Base: 596,049,920 (tied embeddings, QK-norm)
  expect(countParams({ vocab: 151936, dModel: 1024, layers: 28, heads: 16, kvHeads: 8, headDim: 128, ffDim: 3072, tied: true, qkNorm: true }).total)
    .toBe(596049920);
  // Qwen3-30B-A3B: 30,532,122,624 total, "3.3B activated"
  const moe = countParams({ vocab: 151936, dModel: 2048, layers: 48, heads: 32, kvHeads: 4, headDim: 128, qkNorm: true, experts: 128, activeExperts: 8, expertFfDim: 768 });
  expect(moe.total).toBe(30532122624);
  expect(moe.active / 1e9).toBeCloseTo(3.35, 2);
});

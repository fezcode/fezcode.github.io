import { decodeName, memoryEstimate, QUANTS } from './openModels';

const meanings = (name) => Object.fromEntries(decodeName(name).map((r) => [r.piece, r.meaning]));

it('decodes mixture-of-experts sizes, active parameters and date tags', () => {
  const m = meanings('Qwen/Qwen3-30B-A3B-Instruct-2507');
  expect(m.Qwen).toMatch(/uploaded/);
  expect(m['30B']).toMatch(/^Size/);
  expect(m.A3B).toMatch(/active per token/);
  expect(m['2507']).toMatch(/2025-07/);
  expect(m['8x7B'] ?? meanings('Mixtral-8x7B-v0.1')['8x7B']).toMatch(/8 experts/);
});

it('reads a size-like piece after the parameter count as context length', () => {
  expect(meanings('Qwen/Qwen2.5-7B-Instruct-1M')['1M']).toMatch(/Context length/);
});

it('keeps multi-dash pieces whole and names GGUF quant files', () => {
  expect(meanings('unsloth/Llama-3.2-3B-Instruct-bnb-4bit')['bnb-4bit']).toMatch(/NF4/);
  const m = meanings('unsloth/Qwen3-0.6B-GGUF/Qwen3-0.6B-UD-Q4_K_XL.gguf');
  expect(m['(file)']).toMatch(/Qwen3-0.6B-GGUF/);
  expect(m.Q4_K_XL).toMatch(/GGUF quant/);
  expect(meanings('Grok-100B-v1.0-Q4_0-00003-of-00009.gguf')['00003-of-00009']).toMatch(/Shard 3 of 9/);
});

it('estimates memory like the course script', () => {
  // Qwen3-0.6B at 4096 tokens: KV = 2*28*8*128*4096*2 bytes = 0.47 GB (read_gguf.py output)
  const est = memoryEstimate({ params: 0.6, bpw: 16, layers: 28, kvHeads: 8, headDim: 128, context: 4096 });
  expect(est.kv).toBeCloseTo(0.47, 2);
  expect(est.weights).toBeCloseTo(1.2, 5);
  // Llama 3.1 8B at Q4_K_M: llama.cpp lists 4.58 GiB = 4.92 GB
  const q4km = QUANTS.find((q) => q.id === 'Q4_K_M').bpw;
  expect(memoryEstimate({ params: 8.03, bpw: q4km, layers: 32, kvHeads: 8, headDim: 128, context: 0 }).weights).toBeCloseTo(4.91, 1);
});

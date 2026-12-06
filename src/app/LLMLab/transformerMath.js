// Part II helpers (Lessons 7-12): attention, masks, RoPE, RMSNorm, MoE routing,
// parameter and FLOP counting. Pure functions; every lab imports from here.
import { dot, softmax } from './math';

/** Scaled dot-product attention for one query: weights over keys and the mixed value. */
export function attend(query, keys, values, { mask } = {}) {
  const scale = Math.sqrt(query.length);
  const scores = keys.map((k, j) => (mask && !mask[j] ? -Infinity : dot(query, k) / scale));
  const finite = scores.map((s) => (Number.isFinite(s) ? s : -1e9));
  const weights = softmax(finite).map((w, j) => (Number.isFinite(scores[j]) ? w : 0));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const norm = weights.map((w) => w / total);
  const out = values[0].map((_, d) => norm.reduce((sum, w, j) => sum + w * values[j][d], 0));
  return { scores, weights: norm, out };
}

/** Full attention matrix (rows = queries) with an optional causal mask. */
export function attentionMatrix(queries, keys, { causal = false } = {}) {
  return queries.map((q, i) =>
    attend(q, keys, keys, { mask: causal ? keys.map((_, j) => j <= i) : undefined }).weights,
  );
}

/** Rotate each consecutive pair of numbers by position * frequency (RoPE). */
export function rope(vec, position, base = 10000) {
  const out = vec.slice();
  const d = vec.length;
  for (let i = 0; i < d; i += 2) {
    const theta = position * base ** (-i / d);
    const [a, b] = [vec[i], vec[i + 1]];
    out[i] = a * Math.cos(theta) - b * Math.sin(theta);
    out[i + 1] = a * Math.sin(theta) + b * Math.cos(theta);
  }
  return out;
}

export function rmsnorm(vec, eps = 1e-6) {
  const rms = Math.sqrt(vec.reduce((s, x) => s + x * x, 0) / vec.length + eps);
  return vec.map((x) => x / rms);
}

export function layernorm(vec, eps = 1e-6) {
  const mean = vec.reduce((s, x) => s + x, 0) / vec.length;
  const centred = vec.map((x) => x - mean);
  return rmsnorm(centred, eps);
}

/** Top-k routing: softmax over router scores, keep the k best, renormalise. */
export function route(routerLogits, k) {
  const probs = softmax(routerLogits);
  const chosen = probs
    .map((p, e) => ({ e, p }))
    .sort((a, b) => b.p - a.p)
    .slice(0, k);
  const sum = chosen.reduce((s, c) => s + c.p, 0);
  return chosen.map((c) => ({ expert: c.e, weight: c.p / sum }));
}

/**
 * Parameters of a decoder-only Transformer (Llama/Qwen style), counted the
 * way the safetensors files count them. Biases are ignored (modern models
 * have none). Returns total and active-per-token counts.
 */
export function countParams({
  vocab, dModel, layers, heads, kvHeads = heads, headDim = dModel / heads,
  ffDim, gated = true, tied = false, qkNorm = false,
  experts = 0, activeExperts = 0, expertFfDim = ffDim, sharedExperts = 0,
}) {
  const embed = vocab * dModel;
  const attn = dModel * heads * headDim * 2 + dModel * kvHeads * headDim * 2;
  const norms = 2 * dModel + (qkNorm ? 2 * headDim : 0);
  const mlpOne = (ff) => (gated ? 3 : 2) * dModel * ff;
  let mlp;
  let mlpActive;
  if (experts > 0) {
    const router = dModel * experts;
    const shared = sharedExperts * mlpOne(expertFfDim);
    mlp = router + experts * mlpOne(expertFfDim) + shared;
    mlpActive = router + activeExperts * mlpOne(expertFfDim) + shared;
  } else {
    mlp = mlpOne(ffDim);
    mlpActive = mlp;
  }
  const perLayer = attn + norms + mlp;
  const outHead = tied ? 0 : embed;
  const total = embed + outHead + layers * perLayer + dModel;
  const active = embed + outHead + layers * (attn + norms + mlpActive) + dModel;
  return { total, active, embed: embed + outHead, perLayer, attn, mlp };
}

/** Rule-of-thumb compute: training ~ 6 N D, generating ~ 2 N per token. */
export const trainingFlops = (activeParams, tokens) => 6 * activeParams * tokens;
export const inferenceFlopsPerToken = (activeParams) => 2 * activeParams;

/** Softmax each row of a score matrix, hiding future positions if causal. */
export function maskedSoftmaxRows(scores, causal) {
  return scores.map((row, i) => {
    const visible = row.map((s, j) => (!causal || j <= i ? s : -Infinity));
    const max = Math.max(...visible.filter(Number.isFinite));
    const exps = visible.map((s) => (Number.isFinite(s) ? Math.exp(s - max) : 0));
    const sum = exps.reduce((a, b) => a + b, 0);
    return exps.map((e) => e / sum);
  });
}

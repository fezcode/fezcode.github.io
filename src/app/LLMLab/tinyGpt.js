// A complete forward pass of the course's tiny GPT (common/gpt.py, Lesson 10's
// "4 blocks, modern" Shakespeare model) in plain JavaScript, so the visualizer
// can show every intermediate number. Weights come from visualizer/export_weights.py.

function halfToFloat(h) {
  const s = (h & 0x8000) >> 15;
  const e = (h & 0x7c00) >> 10;
  const f = h & 0x03ff;
  if (e === 0) return (s ? -1 : 1) * 2 ** -14 * (f / 1024);
  if (e === 31) return f ? NaN : (s ? -1 : 1) * Infinity;
  return (s ? -1 : 1) * 2 ** (e - 15) * (1 + f / 1024);
}

/** Build the model from model.json and the bytes of model.bin. */
export function loadModel(manifest, buffer) {
  const halves = new Uint16Array(buffer);
  const w = {};
  for (const t of manifest.tensors) {
    const n = t.shape.reduce((a, b) => a * b, 1);
    const arr = new Float32Array(n);
    for (let i = 0; i < n; i++) arr[i] = halfToFloat(halves[t.offset + i]);
    w[t.name] = { data: arr, shape: t.shape };
  }
  const stoi = Object.fromEntries(manifest.chars.map((c, i) => [c, i]));
  return { config: manifest.config, chars: manifest.chars, stoi, w };
}

// y = W x for W of shape (out, in), stored row-major.
function linear(W, x) {
  const [out, inp] = W.shape;
  const y = new Float32Array(out);
  for (let o = 0; o < out; o++) {
    let s = 0;
    const row = o * inp;
    for (let i = 0; i < inp; i++) s += W.data[row + i] * x[i];
    y[o] = s;
  }
  return y;
}

function rmsnorm(x, weight, eps) {
  let ss = 0;
  for (let i = 0; i < x.length; i++) ss += x[i] * x[i];
  const r = 1 / Math.sqrt(ss / x.length + eps);
  const y = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) y[i] = x[i] * r * weight.data[i];
  return y;
}

function rope(x, pos, base) {
  const d = x.length;
  const y = new Float32Array(d);
  for (let i = 0; i < d; i += 2) {
    const theta = pos * base ** (-i / d);
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    y[i] = x[i] * c - x[i + 1] * s;
    y[i + 1] = x[i] * s + x[i + 1] * c;
  }
  return y;
}

const silu = (v) => v / (1 + Math.exp(-v));

/**
 * Run the model on token ids.
 * options.headMask: optional [layer][head] booleans; false switches a head off.
 * Returns { hidden: [layer 0..L][T] residual vectors, attention: [layer][head][T][T],
 *           probs: next-token probabilities after the last position }.
 */
export function forward(model, ids, { headMask } = {}) {
  const { d_model: D, n_layers: L, n_heads: H, n_kv_heads: KV, rope_base: base, eps } = model.config;
  const hd = D / H;
  const rep = H / KV;
  const W = model.w;
  const T = ids.length;
  let x = ids.map((id) => W['embed.weight'].data.slice(id * D, (id + 1) * D));
  const hidden = [x.map((v) => Float32Array.from(v))];
  const attention = [];
  for (let l = 0; l < L; l++) {
    const p = `blocks.${l}.`;
    const qs = [];
    const ks = [];
    const vs = [];
    for (let t = 0; t < T; t++) {
      const h = rmsnorm(x[t], W[`${p}norm1.weight`], eps);
      const q = linear(W[`${p}attn.q.weight`], h);
      const kv = linear(W[`${p}attn.kv.weight`], h);
      qs.push([]);
      ks.push([]);
      vs.push([]);
      for (let a = 0; a < H; a++) {
        qs[t].push(rope(rmsnorm(q.subarray(a * hd, (a + 1) * hd), W[`${p}attn.q_norm.weight`], eps), t, base));
      }
      for (let a = 0; a < KV; a++) {
        ks[t].push(rope(rmsnorm(kv.subarray(a * hd, (a + 1) * hd), W[`${p}attn.k_norm.weight`], eps), t, base));
        vs[t].push(kv.slice(KV * hd + a * hd, KV * hd + (a + 1) * hd));
      }
    }
    const pattern = Array.from({ length: H }, () => Array.from({ length: T }, () => new Float32Array(T)));
    const next = [];
    for (let t = 0; t < T; t++) {
      const y = new Float32Array(D);
      for (let a = 0; a < H; a++) {
        const kvh = Math.floor(a / rep);
        const scores = new Float32Array(t + 1);
        let max = -Infinity;
        for (let s = 0; s <= t; s++) {
          let dot = 0;
          for (let i = 0; i < hd; i++) dot += qs[t][a][i] * ks[s][kvh][i];
          scores[s] = dot / Math.sqrt(hd);
          if (scores[s] > max) max = scores[s];
        }
        let sum = 0;
        for (let s = 0; s <= t; s++) {
          scores[s] = Math.exp(scores[s] - max);
          sum += scores[s];
        }
        const on = !headMask || headMask[l][a] !== false;
        for (let s = 0; s <= t; s++) {
          const pr = scores[s] / sum;
          pattern[a][t][s] = pr;
          if (on) for (let i = 0; i < hd; i++) y[a * hd + i] += pr * vs[s][kvh][i];
        }
      }
      const attnOut = linear(W[`${p}attn.out.weight`], y);
      const r = new Float32Array(D);
      for (let i = 0; i < D; i++) r[i] = x[t][i] + attnOut[i];
      const h2 = rmsnorm(r, W[`${p}norm2.weight`], eps);
      const g = linear(W[`${p}mlp.gate.weight`], h2);
      const u = linear(W[`${p}mlp.up.weight`], h2);
      for (let i = 0; i < g.length; i++) g[i] = silu(g[i]) * u[i];
      const m = linear(W[`${p}mlp.down.weight`], g);
      for (let i = 0; i < D; i++) r[i] += m[i];
      next.push(r);
    }
    attention.push(pattern);
    x = next;
    hidden.push(x.map((v) => Float32Array.from(v)));
  }
  return { hidden, attention, probs: readout(model, x[T - 1]) };
}

/** Final norm + tied output layer + softmax: what the model predicts from a residual vector. */
export function readout(model, vec, { logits: wantLogits = false } = {}) {
  const W = model.w;
  const h = rmsnorm(vec, W['norm.weight'], model.config.eps);
  const logits = linear(W['embed.weight'], h);
  if (wantLogits) return logits;
  let max = -Infinity;
  for (const v of logits) if (v > max) max = v;
  let sum = 0;
  const p = logits.map((v) => {
    const e = Math.exp(v - max);
    sum += e;
    return e;
  });
  return p.map((v) => v / sum);
}

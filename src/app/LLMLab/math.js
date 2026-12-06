// The math behind the LLM Lab experiments. Pure functions, no React, so the
// lessons, the lab widgets and the model visualizer all share one tested copy.

// ---------------------------------------------------------------- vectors

export const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);

export const norm = (a) => Math.sqrt(dot(a, a));

/** Cosine similarity: 1 = same direction, 0 = unrelated, -1 = opposite. */
export const cosine = (a, b) => {
  const n = norm(a) * norm(b);
  return n === 0 ? 0 : dot(a, b) / n;
};

export const add = (a, b) => a.map((x, i) => x + b[i]);
export const sub = (a, b) => a.map((x, i) => x - b[i]);

// ---------------------------------------------------------------- softmax

/**
 * Turn logits (any real numbers) into probabilities that sum to 1.
 * Temperature divides the logits first: below 1 sharpens, above 1 flattens.
 * Subtracting the max before exp() is the standard trick that keeps the
 * numbers from overflowing; it doesn't change the result.
 */
export const softmax = (logits, temperature = 1) => {
  if (!logits.length) return [];
  const t = Math.max(temperature, 1e-6);
  const scaled = logits.map((z) => z / t);
  const max = Math.max(...scaled);
  const exps = scaled.map((z) => Math.exp(z - max));
  const total = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / total);
};

/** Cross-entropy loss for the correct token: -ln(probability given to it). */
export const crossEntropy = (probs, correctIndex) =>
  -Math.log(Math.max(probs[correctIndex] ?? 0, 1e-12));

/** Keep only the k most likely tokens, renormalized. */
export const topK = (probs, k) => {
  const keep = new Set(
    probs
      .map((p, i) => [p, i])
      .sort((a, b) => b[0] - a[0])
      .slice(0, Math.max(1, k))
      .map(([, i]) => i),
  );
  const kept = probs.map((p, i) => (keep.has(i) ? p : 0));
  const total = kept.reduce((a, b) => a + b, 0);
  return kept.map((p) => p / total);
};

/** Nucleus (top-p): keep the smallest set of tokens whose total reaches p. */
export const topP = (probs, p) => {
  const order = probs.map((q, i) => [q, i]).sort((a, b) => b[0] - a[0]);
  const keep = new Set();
  let running = 0;
  for (const [q, i] of order) {
    keep.add(i);
    running += q;
    if (running >= p) break;
  }
  const kept = probs.map((q, i) => (keep.has(i) ? q : 0));
  const total = kept.reduce((a, b) => a + b, 0);
  return kept.map((q) => q / total);
};

/** Pick an index with the given probabilities. `rand` is injectable for tests. */
export const sample = (probs, rand = Math.random) => {
  const r = rand();
  let running = 0;
  for (let i = 0; i < probs.length; i++) {
    running += probs[i];
    if (r < running) return i;
  }
  return probs.length - 1;
};

// ---------------------------------------------------------------- tokens

/**
 * Byte-pair encoding, the way it's taught: start from single characters and
 * repeatedly merge the most frequent adjacent pair into a new token.
 * Returns every step so the lab can show the vocabulary growing.
 * Spaces are kept as their own symbol so word boundaries stay visible.
 */
export const bpeSteps = (text, maxMerges = 10) => {
  let tokens = Array.from(text);
  const steps = [{ merge: null, count: 0, tokens: tokens.slice() }];
  for (let m = 0; m < maxMerges; m++) {
    const counts = new Map();
    for (let i = 0; i < tokens.length - 1; i++) {
      const pair = `${tokens[i]}\u0000${tokens[i + 1]}`;
      counts.set(pair, (counts.get(pair) || 0) + 1);
    }
    let best = null;
    let bestCount = 1; // only merge pairs that occur at least twice
    for (const [pair, c] of counts) {
      if (c > bestCount) {
        best = pair;
        bestCount = c;
      }
    }
    if (!best) break;
    const [a, b] = best.split('\u0000');
    const merged = [];
    for (let i = 0; i < tokens.length; i++) {
      if (i < tokens.length - 1 && tokens[i] === a && tokens[i + 1] === b) {
        merged.push(a + b);
        i++;
      } else {
        merged.push(tokens[i]);
      }
    }
    tokens = merged;
    steps.push({ merge: [a, b], count: bestCount, tokens: tokens.slice() });
  }
  return steps;
};

// ---------------------------------------------------------------- learning

/**
 * Gradient descent on a one-dimensional loss. `loss` and `grad` are plain
 * functions; each step moves w against the slope: w := w - lr * grad(w).
 */
export const gradientDescent = ({ grad, start, lr, steps }) => {
  const path = [start];
  let w = start;
  for (let i = 0; i < steps; i++) {
    w -= lr * grad(w);
    path.push(w);
    if (!Number.isFinite(w) || Math.abs(w) > 1e6) break; // diverged
  }
  return path;
};

// Two loss curves for the lab: a simple bowl, and a bumpy one with a trap.
export const LOSSES = {
  bowl: {
    label: 'Smooth bowl',
    f: (w) => (w - 3) ** 2 + 1,
    g: (w) => 2 * (w - 3),
    domain: [-2, 8],
  },
  bumpy: {
    label: 'Bumpy (has a local minimum)',
    f: (w) => 0.1 * (w - 3) ** 2 + Math.sin(2 * w) + 2,
    g: (w) => 0.2 * (w - 3) + 2 * Math.cos(2 * w),
    domain: [-3, 9],
  },
};

// ---------------------------------------------------------------- a tiny "model"

/**
 * The smallest possible language model: count which word follows which.
 * It's what Lesson 1 builds by hand before anything neural appears.
 */
export const trainBigram = (text) => {
  const words = text
    .toLowerCase()
    .replace(/[^a-z\s.]/g, ' ')
    .replace(/\./g, ' . ')
    .split(/\s+/)
    .filter(Boolean);
  const table = new Map();
  for (let i = 0; i < words.length - 1; i++) {
    const row = table.get(words[i]) || new Map();
    row.set(words[i + 1], (row.get(words[i + 1]) || 0) + 1);
    table.set(words[i], row);
  }
  return table;
};

/** Next-word probabilities after `word`, most likely first. */
export const nextWordDistribution = (table, word) => {
  const row = table.get(word);
  if (!row) return [];
  const total = [...row.values()].reduce((a, b) => a + b, 0);
  return [...row.entries()]
    .map(([w, c]) => ({ word: w, p: c / total, count: c }))
    .sort((a, b) => b.p - a.p || a.word.localeCompare(b.word));
};

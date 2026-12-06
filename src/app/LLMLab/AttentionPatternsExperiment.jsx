import React, { useState } from 'react';
import LabFrame from './LabFrame';

const N = 24;
const PATTERNS = {
  full: { label: 'Full causal', see: (i, j) => j <= i },
  sliding: { label: 'Sliding window (6)', see: (i, j) => j <= i && j > i - 6 },
  global: { label: 'Local + global tokens', see: (i, j) => j <= i && (j > i - 4 || j < 2) },
  dilated: { label: 'Strided (every 4th)', see: (i, j) => j <= i && (j > i - 3 || (i - j) % 4 === 0) },
  topk: {
    label: 'Learned top-k (like DSA)',
    // a fixed pseudo-random choice standing in for an indexer's picks
    see: (i, j) => j <= i && (j > i - 2 || ((i * 7 + j * 13) % 9 < 2 && j < i)),
  },
};

// Per-token, per-layer cached numbers for Llama-3.1-8B-shaped attention variants.
const CACHES = [
  ['MHA: 32 KV heads × 128', 2 * 32 * 128],
  ['GQA: 8 KV heads × 128 (Llama 3.1)', 2 * 8 * 128],
  ['MQA: 1 KV head × 128', 2 * 128],
  ['MLA: latent 512 + RoPE key 64 (DeepSeek-V3)', 512 + 64],
];

export default function AttentionPatternsExperiment({ embedded = true }) {
  const [p, setP] = useState('sliding');
  const see = PATTERNS[p].see;
  let visible = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) visible += see(i, j) ? 1 : 0;
  const full = (N * (N + 1)) / 2;

  return (
    <LabFrame id="attention-patterns" embedded={embedded}>
      <label className="pc-field">
        <span>Which keys each query may attend to</span>
        <select value={p} onChange={(e) => setP(e.target.value)}>
          {Object.entries(PATTERNS).map(([id, x]) => <option key={id} value={id}>{x.label}</option>)}
        </select>
      </label>
      <svg viewBox={`0 0 ${N * 10} ${N * 10}`} className="lab-chart" style={{ maxWidth: 280, margin: '0 auto' }}
        role="img" aria-label="Attention mask: rows are queries, columns keys">
        {Array.from({ length: N * N }, (_, k) => {
          const i = Math.floor(k / N);
          const j = k % N;
          return <rect key={k} x={j * 10} y={i * 10} width={9} height={9}
            fill={see(i, j) ? '#c8862a' : 'currentColor'} fillOpacity={see(i, j) ? 0.9 : 0.06} />;
        })}
      </svg>
      <p aria-live="polite">
        {visible} of {full} causal scores computed ({((visible / full) * 100).toFixed(0)}%). At 128k tokens a
        full causal layer computes about 8.2 billion scores per head; a 4,096-token window about 0.5 billion.
      </p>
      <table className="lab-table">
        <thead><tr><th>KV cache design</th><th>numbers per token per layer</th></tr></thead>
        <tbody>
          {CACHES.map(([name, n]) => (
            <tr key={name}><td>{name}</td><td className="lab-mono">{n.toLocaleString('en')} ({((n / CACHES[0][1]) * 100).toFixed(0)}%)</td></tr>
          ))}
        </tbody>
      </table>
      <p className="pc-note">
        Two separate levers: <em>which</em> scores are computed (the masks above:
        compute), and <em>what</em> is cached per token (the table: memory).
        Hybrid models mix both: most layers local, linear or sparse, a few
        layers full.
      </p>
    </LabFrame>
  );
}

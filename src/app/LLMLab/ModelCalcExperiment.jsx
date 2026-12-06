import React, { useState } from 'react';
import LabFrame from './LabFrame';
import { countParams, inferenceFlopsPerToken, trainingFlops } from './transformerMath';

// Real configurations from config.json on Hugging Face (plus the course's tiny GPT).
const PRESETS = {
  'Course tiny GPT': { vocab: 65, dModel: 128, layers: 4, heads: 4, ffDim: 341, tied: true, qkNorm: true, tokens: 0.0246 },
  'Qwen3-0.6B': { vocab: 151936, dModel: 1024, layers: 28, heads: 16, kvHeads: 8, headDim: 128, ffDim: 3072, tied: true, qkNorm: true, tokens: 36000 },
  'Llama-3.1-8B': { vocab: 128256, dModel: 4096, layers: 32, heads: 32, kvHeads: 8, ffDim: 14336, tokens: 15000 },
  'Qwen3-30B-A3B': { vocab: 151936, dModel: 2048, layers: 48, heads: 32, kvHeads: 4, headDim: 128, qkNorm: true, experts: 128, activeExperts: 8, expertFfDim: 768, ffDim: 768, tokens: 36000 },
};
const FIELDS = [
  ['dModel', 'Width (d_model)'], ['layers', 'Layers'], ['heads', 'Query heads'],
  ['kvHeads', 'KV heads'], ['ffDim', 'MLP width'], ['vocab', 'Vocabulary'],
];
const fmt = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n.toLocaleString('en'));
const sci = (n) => n.toExponential(1).replace('e+', ' × 10^');
const RTX = 27.6e12; // what Lesson 0 measured on an RTX 5070 Ti

export default function ModelCalcExperiment({ model, embedded = true }) {
  const [name, setName] = useState(PRESETS[model] ? model : 'Llama-3.1-8B');
  const [cfg, setCfg] = useState({ ...PRESETS[name] });
  const pick = (n) => { setName(n); setCfg({ ...PRESETS[n] }); };
  const c = { ...cfg, kvHeads: cfg.kvHeads || cfg.heads, headDim: cfg.headDim || cfg.dModel / cfg.heads };
  const { total, active, embed } = countParams(c);
  const tokens = cfg.tokens * 1e9;
  const train = trainingFlops(active, tokens);

  return (
    <LabFrame id="model-calculator" embedded={embedded}>
      <label className="pc-field">
        <span>Start from</span>
        <select value={name} onChange={(e) => pick(e.target.value)}>
          {Object.keys(PRESETS).map((n) => <option key={n}>{n}</option>)}
        </select>
      </label>
      <div className="lab-row">
        {FIELDS.map(([key, label]) => (
          <label key={key} className="pc-field">
            <span>{label}</span>
            <input type="number" min={1} value={c[key]} aria-label={label}
              onChange={(e) => {
                const v = Math.max(1, Math.round(Number(e.target.value) || 1));
                setCfg((x) => ({ ...x, [key]: v, ...(key === 'ffDim' && x.experts ? { expertFfDim: v } : {}) }));
              }} />
          </label>
        ))}
        <label className="pc-field">
          <span>Training tokens (billions)</span>
          <input type="number" min={0} step="any" value={cfg.tokens} aria-label="Training tokens"
            onChange={(e) => setCfg((x) => ({ ...x, tokens: Math.max(0, Number(e.target.value) || 0) }))} />
        </label>
      </div>
      <table className="lab-table">
        <tbody>
          <tr><th>Parameters</th><td>{fmt(total)}{cfg.experts ? ` total, ${fmt(active)} active per token` : ''}</td></tr>
          <tr><th>…of which embeddings</th><td>{fmt(embed)} ({((embed / total) * 100).toFixed(1)}%)</td></tr>
          <tr><th>Training compute ≈ 6·N·D</th><td>{sci(train)} FLOPs ({(train / RTX / 3.15e7).toPrecision(3)} years on one RTX 5070 Ti)</td></tr>
          <tr><th>Per generated token ≈ 2·N</th><td>{fmt(inferenceFlopsPerToken(active))} FLOPs</td></tr>
          <tr><th>Weights in BF16 / 4-bit</th><td>{(total * 2 / 1e9).toFixed(1)} GB / {(total * 0.5 / 1e9).toFixed(1)} GB</td></tr>
          <tr><th>Training memory (AdamW, ~16 B/param)</th><td>{(total * 16 / 1e9).toFixed(1)} GB, before activations</td></tr>
        </tbody>
      </table>
      <p className="pc-note">
        Per layer: attention has d·(heads + KV heads)·head size·2 weights; a
        gated MLP has 3·d·width. Embeddings add vocab·d (twice if the output
        layer isn&apos;t tied). These formulas reproduce the real checkpoints of
        all three presets to the exact parameter.
      </p>
    </LabFrame>
  );
}

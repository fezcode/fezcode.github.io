import React, { useState } from 'react';
import LabFrame from './LabFrame';
import { PRESETS, QUANTS, memoryEstimate } from './openModels';

const CONTEXTS = [2048, 4096, 8192, 16384, 32768, 65536, 131072, 262144];

export default function FitExperiment({ model, quant, memory, embedded = true }) {
  const [presetId, setPresetId] = useState(
    PRESETS.some((p) => p.id === model) ? model : 'Llama-3.1-8B',
  );
  const [quantId, setQuantId] = useState(QUANTS.some((q) => q.id === quant) ? quant : 'Q4_K_M');
  const m0 = Number(memory);
  const [gb, setGb] = useState(m0 >= 2 && m0 <= 192 ? m0 : 16);
  const [ctxIndex, setCtxIndex] = useState(1);
  const [kvBits, setKvBits] = useState(16);

  const preset = PRESETS.find((p) => p.id === presetId);
  const contexts = CONTEXTS.filter((c) => c <= preset.maxContext);
  const context = contexts[Math.min(ctxIndex, contexts.length - 1)];
  const { bpw } = QUANTS.find((q) => q.id === quantId);
  const est = memoryEstimate({ ...preset, bpw, context, kvBits });
  const headroom = gb - est.total;
  const scale = Math.max(gb, est.total);

  return (
    <LabFrame id="will-it-fit" embedded={embedded}>
      <div className="lab-row">
        <label className="pc-field">
          <span>Model</span>
          <select value={presetId} onChange={(e) => setPresetId(e.target.value)}>
            {PRESETS.map((p) => <option key={p.id}>{p.id}</option>)}
          </select>
        </label>
        <label className="pc-field">
          <span>Quant</span>
          <select value={quantId} onChange={(e) => setQuantId(e.target.value)}>
            {QUANTS.map((q) => <option key={q.id} value={q.id}>{q.id} ({q.bpw} bits)</option>)}
          </select>
        </label>
        <label className="pc-field">
          <span>KV cache</span>
          <select value={kvBits} onChange={(e) => setKvBits(Number(e.target.value))}>
            <option value={16}>F16 (default)</option>
            <option value={8.5}>Q8_0</option>
          </select>
        </label>
      </div>
      <label className="pc-field">
        <span>Context: {context.toLocaleString('en')} tokens</span>
        <input type="range" min={0} max={contexts.length - 1} step={1}
          value={Math.min(ctxIndex, contexts.length - 1)} aria-label="Context length"
          onChange={(e) => setCtxIndex(Number(e.target.value))} />
      </label>
      <label className="pc-field">
        <span>Your GPU memory (or RAM): {gb} GB</span>
        <input type="range" min={2} max={192} step={1} value={gb} aria-label="Available memory"
          onChange={(e) => setGb(Number(e.target.value))} />
      </label>
      <div className="lab-fit" role="img"
        aria-label={`Weights ${est.weights.toFixed(1)} GB, KV cache ${est.kv.toFixed(1)} GB, available ${gb} GB`}>
        <span className="lab-fit-weights" style={{ width: `${(est.weights / scale) * 100}%` }} />
        <span className="lab-fit-kv" style={{ width: `${(est.kv / scale) * 100}%` }} />
        <span className="lab-fit-limit" style={{ left: `${(gb / scale) * 100}%` }} />
      </div>
      <p aria-live="polite">
        Weights <strong>{est.weights.toFixed(1)} GB</strong> + KV cache{' '}
        <strong>{est.kv.toFixed(1)} GB</strong> = <strong>{est.total.toFixed(1)} GB</strong>.{' '}
        {headroom >= 1.5
          ? `Fits, with ${headroom.toFixed(1)} GB to spare.`
          : headroom >= 0
            ? 'Only just: runtimes need some working memory too, so expect trouble.'
            : `Doesn't fit: ${(-headroom).toFixed(1)} GB short. Layers would spill to system RAM and run far slower.`}
      </p>
      <p className="pc-note">
        Weights = parameters × bits ÷ 8. KV cache = 2 × layers × KV heads ×
        head size × context × bytes per number. Leave 1–2 GB spare for the
        runtime&apos;s working buffers. A mixture-of-experts model still needs
        all its weights in memory, even though each token uses only a few
        experts.
      </p>
    </LabFrame>
  );
}

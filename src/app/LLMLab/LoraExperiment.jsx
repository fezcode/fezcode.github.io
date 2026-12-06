import React, { useState } from 'react';
import LabFrame from './LabFrame';

const LAYERS = {
  'Our tiny GPT (d 256, 6 layers)': { d: 256, ff: 682, layers: 6, total: 4.75e6 },
  'Llama-3.1-8B (d 4096, 32 layers)': { d: 4096, ff: 14336, layers: 32, total: 8.03e9 },
};

export default function LoraExperiment({ embedded = true }) {
  const [name, setName] = useState('Llama-3.1-8B (d 4096, 32 layers)');
  const [r, setR] = useState(16);
  const [targets, setTargets] = useState('attention');
  const m = LAYERS[name];
  // matrices adapted per layer: attention q,k,v,o (d x d) and optionally MLP gate/up/down
  const mats = targets === 'attention' ? [[m.d, m.d], [m.d, m.d], [m.d, m.d], [m.d, m.d]]
    : [[m.d, m.d], [m.d, m.d], [m.d, m.d], [m.d, m.d], [m.d, m.ff], [m.d, m.ff], [m.ff, m.d]];
  const full = mats.reduce((s, [a, b]) => s + a * b, 0) * m.layers;
  const lora = mats.reduce((s, [a, b]) => s + r * (a + b), 0) * m.layers;

  return (
    <LabFrame id="lora" embedded={embedded}>
      <div className="lab-row">
        <label className="pc-field"><span>Model</span>
          <select value={name} onChange={(e) => setName(e.target.value)}>
            {Object.keys(LAYERS).map((x) => <option key={x}>{x}</option>)}
          </select></label>
        <label className="pc-field"><span>Rank r: {r}</span>
          <input type="range" min={0} max={8} value={Math.log2(r)} aria-label="Rank"
            onChange={(e) => setR(2 ** Number(e.target.value))} /></label>
        <label className="pc-field"><span>Adapt</span>
          <select value={targets} onChange={(e) => setTargets(e.target.value)}>
            <option value="attention">attention only (q, k, v, o)</option>
            <option value="all">attention + MLP</option>
          </select></label>
      </div>
      <table className="lab-table">
        <tbody>
          <tr><th>Weights in the adapted matrices</th><td>{(full / 1e6).toFixed(1)}M</td></tr>
          <tr><th>LoRA parameters (A and B, rank {r})</th><td>{(lora / 1e6).toFixed(2)}M ({((lora / m.total) * 100).toFixed(3)}% of the model)</td></tr>
          <tr><th>AdamW memory to train them (~16 B each)</th><td>{((lora * 16) / 1e9).toFixed(3)} GB, vs {((m.total * 16) / 1e9).toFixed(0)} GB for full fine-tuning</td></tr>
          <tr><th>Adapter file in BF16</th><td>{((lora * 2) / 1e6).toFixed(1)} MB</td></tr>
        </tbody>
      </table>
      <p className="pc-note">
        LoRA freezes each weight matrix W (d × k) and learns a change ΔW = B·A
        with B (d × r) and A (r × k): r·(d + k) numbers instead of d·k. After
        training, ΔW can be added into W, so the fine-tuned model runs exactly
        as fast as the original, or kept separate and swapped like a patch.
      </p>
    </LabFrame>
  );
}

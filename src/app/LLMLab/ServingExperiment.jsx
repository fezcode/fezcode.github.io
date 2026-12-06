import React, { useState } from 'react';
import LabFrame from './LabFrame';

// A simple roofline serving model (Lessons 13 and 27). One decode step for a batch
// of B users reads all weights once plus each user's KV cache, and does 2*N*B FLOPs.
const MODELS = {
  'Llama-3.1-8B, 4-bit': { N: 8.03e9, bytes: 4.9e9, kvPerToken: 131072 },
  'Llama-3.1-8B, BF16': { N: 8.03e9, bytes: 16.1e9, kvPerToken: 131072 },
  'Qwen3-30B-A3B, 4-bit': { N: 3.35e9, bytes: 18.7e9, kvPerToken: 98304 },
};

export default function ServingExperiment({ embedded = true }) {
  const [model, setModel] = useState('Llama-3.1-8B, 4-bit');
  const [batch, setBatch] = useState(1);
  const [ctx, setCtx] = useState(4096);
  const [bw, setBw] = useState(744);     // GB/s, measured in Lesson 13
  const [tf, setTf] = useState(94);      // TFLOPS BF16, measured in Lesson 13
  const m = MODELS[model];
  const bytes = m.bytes + batch * ctx * m.kvPerToken;
  const tMem = bytes / (bw * 1e9);
  const tCompute = (2 * m.N * batch) / (tf * 1e12);
  const step = Math.max(tMem, tCompute);
  const perUser = 1 / step;
  const memGb = bytes / 1e9;

  return (
    <LabFrame id="serving" embedded={embedded}>
      <div className="lab-row">
        <label className="pc-field"><span>Model</span>
          <select value={model} onChange={(e) => setModel(e.target.value)}>
            {Object.keys(MODELS).map((x) => <option key={x}>{x}</option>)}
          </select></label>
        <label className="pc-field"><span>Users served at once (batch): {batch}</span>
          <input type="range" min={0} max={9} value={Math.log2(batch)} aria-label="Batch"
            onChange={(e) => setBatch(2 ** Number(e.target.value))} /></label>
        <label className="pc-field"><span>Context per user: {ctx.toLocaleString('en')}</span>
          <input type="range" min={9} max={17} value={Math.log2(ctx)} aria-label="Context"
            onChange={(e) => setCtx(2 ** Number(e.target.value))} /></label>
        <label className="pc-field"><span>Memory bandwidth: {bw} GB/s</span>
          <input type="range" min={100} max={8000} step={10} value={bw} aria-label="Bandwidth"
            onChange={(e) => setBw(Number(e.target.value))} /></label>
        <label className="pc-field"><span>Compute: {tf} TFLOPS</span>
          <input type="range" min={10} max={2500} step={1} value={tf} aria-label="Compute"
            onChange={(e) => setTf(Number(e.target.value))} /></label>
      </div>
      <table className="lab-table">
        <tbody>
          <tr><th>Each decode step</th><td>{(step * 1000).toFixed(1)} ms ({tMem >= tCompute ? 'memory-bound' : 'compute-bound'})</td></tr>
          <tr><th>Speed per user</th><td>{perUser.toFixed(0)} tokens/s</td></tr>
          <tr><th>Total throughput</th><td>{(perUser * batch).toFixed(0)} tokens/s</td></tr>
          <tr><th>Memory needed</th><td>{memGb.toFixed(1)} GB (weights + KV caches)</td></tr>
        </tbody>
      </table>
      <p className="pc-note">
        With one user, every step re-reads all the weights to make a single
        token: memory-bound. Batching shares that read across users, so total
        throughput climbs almost for free, until the KV caches dominate memory
        traffic or the arithmetic becomes the limit. This is the core economics
        of serving, and why providers price tokens the way they do. Real systems add
        overheads this model ignores.
      </p>
    </LabFrame>
  );
}

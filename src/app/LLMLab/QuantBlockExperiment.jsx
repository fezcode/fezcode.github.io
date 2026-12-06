import React, { useState } from 'react';
import LabFrame from './LabFrame';

// 32 weights: small values plus one outlier you control.
const BASE = [0.12, -0.08, 0.05, 0.31, -0.22, 0.09, -0.15, 0.02, 0.18, -0.04, 0.07, -0.27, 0.11, 0.0, -0.09, 0.14,
  -0.06, 0.21, -0.13, 0.03, 0.08, -0.19, 0.16, -0.01, 0.1, -0.11, 0.04, 0.25, -0.17, 0.06, -0.03, 0.13];

function quant(ws, bits, group) {
  const qmax = 2 ** (bits - 1) - 1;
  const out = [];
  for (let s = 0; s < ws.length; s += group) {
    const blk = ws.slice(s, s + group);
    const scale = Math.max(...blk.map(Math.abs)) / qmax || 1;
    blk.forEach((w) => out.push(Math.max(-qmax - 1, Math.min(qmax, Math.round(w / scale))) * scale));
  }
  return out;
}

export default function QuantBlockExperiment({ embedded = true }) {
  const [outlier, setOutlier] = useState(3);
  const [bits, setBits] = useState(4);
  const [group, setGroup] = useState(32);
  const ws = BASE.map((w, i) => (i === 5 ? outlier : w));
  const q = quant(ws, bits, group);
  const err = Math.sqrt(ws.reduce((s, w, i) => s + (w - q[i]) ** 2, 0) / ws.length);
  const zeroed = ws.filter((w, i) => w !== 0 && q[i] === 0).length;
  const max = Math.max(...ws.map(Math.abs));

  return (
    <LabFrame id="quant-blocks" embedded={embedded}>
      <div className="lab-row">
        <label className="pc-field"><span>Outlier weight: {outlier.toFixed(2)}</span>
          <input type="range" min={0.1} max={8} step={0.05} value={outlier} aria-label="Outlier"
            onChange={(e) => setOutlier(Number(e.target.value))} /></label>
        <label className="pc-field"><span>Bits: {bits}</span>
          <input type="range" min={2} max={8} value={bits} aria-label="Bits"
            onChange={(e) => setBits(Number(e.target.value))} /></label>
        <label className="pc-field"><span>Weights per scale (block): {group}</span>
          <select value={group} onChange={(e) => setGroup(Number(e.target.value))} aria-label="Block size">
            {[4, 8, 16, 32].map((g) => <option key={g} value={g}>{g}</option>)}
          </select></label>
      </div>
      <svg viewBox="0 0 640 160" className="lab-chart" role="img" aria-label="Original and quantized weights">
        <line x1={0} y1={80} x2={640} y2={80} stroke="currentColor" strokeOpacity="0.25" />
        {ws.map((w, i) => {
          const h = (Math.min(Math.abs(w), max) / max) * 70;
          const hq = (Math.min(Math.abs(q[i]), max) / max) * 70;
          return (
            <g key={i}>
              <rect x={i * 20 + 2} y={w >= 0 ? 80 - h : 80} width={8} height={h} fill="#c8862a" />
              <rect x={i * 20 + 10} y={q[i] >= 0 ? 80 - hq : 80} width={8} height={hq} fill="#4f7a3a" />
            </g>
          );
        })}
      </svg>
      <p aria-live="polite">
        <span style={{ color: '#c8862a' }}>■ original</span>{' '}
        <span style={{ color: '#4f7a3a' }}>■ {bits}-bit</span>. Error (RMS) {err.toFixed(4)};{' '}
        {zeroed} of 32 non-zero weights rounded to exactly 0.
      </p>
      <p className="pc-note">
        One scale has to stretch to reach the biggest weight in its block. Make
        the outlier large with one block of 32 and nearly every ordinary weight
        collapses to zero. Smaller blocks confine the damage: that&apos;s why
        GGUF, MXFP4 and NVFP4 all use small blocks with their own scales, and
        why methods like AWQ and SmoothQuant tame outliers before rounding.
      </p>
    </LabFrame>
  );
}

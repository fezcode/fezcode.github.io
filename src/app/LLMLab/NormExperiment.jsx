import React, { useState } from 'react';
import LabFrame from './LabFrame';
import { layernorm, rmsnorm } from './transformerMath';

const START = [2.0, -1.0, 0.5, 6.0];

function Row({ label, values, max }) {
  return (
    <div className="lab-vec">
      <span className="lab-mono">{label}</span>
      {values.map((v, i) => (
        <span key={i} className="lab-vec-cell" title={v.toFixed(3)}>
          <span className={v < 0 ? 'is-neg' : ''} style={{ height: `${Math.min(100, (Math.abs(v) / max) * 100)}%` }} />
          <small>{v.toFixed(2)}</small>
        </span>
      ))}
    </div>
  );
}

export default function NormExperiment({ embedded = true }) {
  const [vec, setVec] = useState(START);
  const [scale, setScale] = useState(1);
  const scaled = vec.map((x) => x * scale);
  const ln = layernorm(scaled);
  const rms = rmsnorm(scaled);
  const max = Math.max(...scaled.map(Math.abs), ...ln.map(Math.abs), ...rms.map(Math.abs), 1e-9);

  return (
    <LabFrame id="norms" embedded={embedded}>
      <p>
        One token&apos;s vector in the residual stream (four numbers instead of
        thousands). Change the numbers, or blow the whole vector up with the
        scale slider, and compare the two normalisations.
      </p>
      <div className="lab-row">
        {vec.map((v, i) => (
          <label key={i} className="pc-field">
            <span>x{i + 1}</span>
            <input type="number" step={0.5} value={v} aria-label={`Number ${i + 1}`}
              onChange={(e) => {
                const n = Number(e.target.value);
                setVec((xs) => xs.map((x, j) => (j === i ? (Number.isFinite(n) ? n : 0) : x)));
              }} />
          </label>
        ))}
      </div>
      <label className="pc-field">
        <span>Scale the whole vector: ×{scale}</span>
        <input type="range" min={0.1} max={100} step={0.1} value={scale} aria-label="Scale"
          onChange={(e) => setScale(Number(e.target.value))} />
      </label>
      <Row label="input" values={scaled} max={max} />
      <Row label="LayerNorm" values={ln} max={max} />
      <Row label="RMSNorm" values={rms} max={max} />
      <p className="pc-note">
        LayerNorm subtracts the mean, then divides by the spread. RMSNorm
        skips the subtraction and divides by the root-mean-square: cheaper, and
        it works as well. Both outputs ignore the scale slider entirely, which
        is the point. Whatever size the residual stream grows to, every layer
        receives numbers of a sensible size. (Real models then multiply by a
        learned gain per dimension.)
      </p>
    </LabFrame>
  );
}

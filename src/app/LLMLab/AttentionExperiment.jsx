import React, { useState } from 'react';
import LabFrame from './LabFrame';
import { attend } from './transformerMath';

// Five earlier tokens with 2-D keys (what each one "offers"). Values = keys here,
// so the output is a point you can see on the same picture.
const TOKENS = [
  { token: 'The', key: [0.2, 1.6] },
  { token: 'cat', key: [1.8, 0.6] },
  { token: 'that', key: [-0.4, 1.2] },
  { token: 'chased', key: [1.2, -1.4] },
  { token: 'mice', key: [1.9, 0.1] },
];
const SIZE = 260;
const SCALE = 52;
const px = ([x, y]) => [SIZE / 2 + x * SCALE, SIZE / 2 - y * SCALE];

export default function AttentionExperiment({ angle, strength, embedded = true }) {
  const a0 = Number(angle);
  const s0 = Number(strength);
  const [deg, setDeg] = useState(Number.isFinite(a0) ? a0 : 20);
  const [len, setLen] = useState(s0 > 0 && s0 <= 6 ? s0 : 2);
  const rad = (deg * Math.PI) / 180;
  const query = [len * Math.cos(rad), len * Math.sin(rad)];
  const keys = TOKENS.map((t) => t.key);
  const { weights, scores, out } = attend(query, keys, keys);
  const [qx, qy] = px([query[0] / 2, query[1] / 2]);
  const [ox, oy] = px(out);

  return (
    <LabFrame id="attention" embedded={embedded}>
      <p>
        The token <em>“sat”</em> sends out a <strong>query</strong> (the arrow).
        Each earlier token has a <strong>key</strong> (the dots). Turn the query
        and make it longer or shorter, and watch where the attention goes.
      </p>
      <div className="lab-row">
        <label className="pc-field">
          <span>Query direction: {deg}°</span>
          <input type="range" min={-180} max={180} value={deg} aria-label="Query direction"
            onChange={(e) => setDeg(Number(e.target.value))} />
        </label>
        <label className="pc-field">
          <span>Query length (sharpness): {len.toFixed(1)}</span>
          <input type="range" min={0.1} max={6} step={0.1} value={len} aria-label="Query length"
            onChange={(e) => setLen(Number(e.target.value))} />
        </label>
      </div>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="lab-chart" style={{ maxWidth: 320, margin: '0 auto' }}
        role="img" aria-label="Keys, query and output on a plane">
        <line x1={0} y1={SIZE / 2} x2={SIZE} y2={SIZE / 2} stroke="currentColor" strokeOpacity="0.2" />
        <line x1={SIZE / 2} y1={0} x2={SIZE / 2} y2={SIZE} stroke="currentColor" strokeOpacity="0.2" />
        {TOKENS.map((t, i) => {
          const [x, y] = px(t.key);
          return (
            <g key={t.token}>
              <circle cx={x} cy={y} r={4 + weights[i] * 14} fill="#c8862a" fillOpacity={0.25 + weights[i] * 0.75} />
              <text x={x + 8} y={y - 8} fontSize="11" fill="currentColor">{t.token}</text>
            </g>
          );
        })}
        <line x1={SIZE / 2} y1={SIZE / 2} x2={qx} y2={qy} stroke="currentColor" strokeWidth="2.5" />
        <circle cx={ox} cy={oy} r={5} fill="#4f7a3a" />
        <text x={ox + 7} y={oy + 14} fontSize="11" fill="#4f7a3a">output</text>
      </svg>
      <div className="lab-bars" aria-label="Attention weights">
        {TOKENS.map((t, i) => (
          <React.Fragment key={t.token}>
            <span className="lab-mono">{t.token} <small>({scores[i].toFixed(2)})</small></span>
            <span className="pc-bar"><span style={{ width: `${(weights[i] * 100).toFixed(1)}%` }} /></span>
            <span className="lab-num">{(weights[i] * 100).toFixed(1)}%</span>
          </React.Fragment>
        ))}
      </div>
      <p className="pc-note">
        score = query · key ÷ √2, then softmax turns scores into weights. The
        output (green) is the weighted average of the values. A longer query
        makes scores more extreme, so attention focuses on one token; a short
        one spreads it evenly.
      </p>
    </LabFrame>
  );
}

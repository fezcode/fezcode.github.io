import React, { useState } from 'react';
import LabFrame from './LabFrame';
import { dot } from './math';
import { rope } from './transformerMath';

const Q = [1.4, 0.3];
const K = [1.0, 0.9];
const SIZE = 220;
const S = 60;
const end = ([x, y]) => [SIZE / 2 + x * S, SIZE / 2 - y * S];

export default function RopeExperiment({ query, key: keyPos, embedded = true }) {
  const q0 = Number(query);
  const k0 = Number(keyPos);
  const [m, setM] = useState(Number.isInteger(q0) && q0 >= 0 && q0 <= 40 ? q0 : 5);
  const [n, setN] = useState(Number.isInteger(k0) && k0 >= 0 && k0 <= 40 ? k0 : 2);
  // A 2-number vector rotates by (position x 0.3 rad): the fastest RoPE pair.
  const freq = 0.3;
  const rq = rope(Q, m * freq, 1);
  const rk = rope(K, n * freq, 1);
  const score = dot(rq, rk);
  const shifted = dot(rope(Q, (m + 10) * freq, 1), rope(K, (n + 10) * freq, 1));

  return (
    <LabFrame id="rope" embedded={embedded}>
      <div className="lab-row">
        <label className="pc-field">
          <span>Query position m: {m}</span>
          <input type="range" min={0} max={40} value={m} aria-label="Query position"
            onChange={(e) => setM(Number(e.target.value))} />
        </label>
        <label className="pc-field">
          <span>Key position n: {n}</span>
          <input type="range" min={0} max={40} value={n} aria-label="Key position"
            onChange={(e) => setN(Number(e.target.value))} />
        </label>
        <button onClick={() => { setM((x) => Math.min(40, x + 1)); setN((x) => Math.min(40, x + 1)); }}>
          Move both +1
        </button>
      </div>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="lab-chart" style={{ maxWidth: 260, margin: '0 auto' }}
        role="img" aria-label="Rotated query and key vectors">
        <circle cx={SIZE / 2} cy={SIZE / 2} r={S * 1.43} fill="none" stroke="currentColor" strokeOpacity="0.15" />
        {[[rq, '#c8862a', `q @ ${m}`], [rk, '#4f7a3a', `k @ ${n}`]].map(([v, color, label]) => {
          const [x, y] = end(v);
          return (
            <g key={label}>
              <line x1={SIZE / 2} y1={SIZE / 2} x2={x} y2={y} stroke={color} strokeWidth="3" />
              <text x={x + 4} y={y - 4} fontSize="11" fill={color}>{label}</text>
            </g>
          );
        })}
      </svg>
      <p aria-live="polite">
        Distance m − n = <strong>{m - n}</strong>. Score q·k ={' '}
        <strong>{score.toFixed(3)}</strong>. Moved 10 positions later, both
        rotate by the same extra angle and the score is still{' '}
        <strong>{shifted.toFixed(3)}</strong>.
      </p>
      <p className="pc-note">
        RoPE rotates the query by m·θ and the key by n·θ. Rotating both by the
        same amount never changes the angle between them, so the score depends
        only on m − n: attention “knows” how far apart two tokens are, not where
        they sit in the text. A real head has many pairs spinning at different
        speeds, from fast (nearby detail) to very slow (long range).
      </p>
    </LabFrame>
  );
}

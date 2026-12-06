import React, { useState } from 'react';
import LabFrame from './LabFrame';
import { LOSSES, gradientDescent } from './math';

const W = 640;
const H = 260;
const PAD = 30;

export default function GradientExperiment({ loss, lr, start, embedded = true }) {
  const [curve, setCurve] = useState(LOSSES[loss] ? loss : 'bowl');
  const [rate, setRate] = useState(Number(lr) > 0 && Number(lr) <= 1.2 ? Number(lr) : 0.1);
  const { f, g, domain } = LOSSES[curve];
  const [s, setS] = useState(Number.isFinite(Number(start)) ? Number(start) : domain[0] + 1);
  const [steps, setSteps] = useState(10);

  const begin = Math.min(Math.max(s, domain[0]), domain[1]);
  const path = gradientDescent({ grad: g, start: begin, lr: rate, steps });
  const xs = Array.from({ length: 121 }, (_, i) => domain[0] + ((domain[1] - domain[0]) * i) / 120);
  const ys = xs.map(f);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const px = (x) => PAD + ((x - domain[0]) / (domain[1] - domain[0])) * (W - 2 * PAD);
  const py = (y) => H - PAD - ((y - yMin) / (yMax - yMin || 1)) * (H - 2 * PAD);
  const visible = path.filter((w) => w >= domain[0] && w <= domain[1]);
  const end = path[path.length - 1];
  const diverged = !Number.isFinite(end) || end < domain[0] - 50 || end > domain[1] + 50;

  return (
    <LabFrame id="gradient-descent" embedded={embedded}>
      <div className="lab-row">
        <label className="pc-field">
          <span>Loss curve</span>
          <select
            value={curve}
            onChange={(e) => {
              setCurve(e.target.value);
              setS(LOSSES[e.target.value].domain[0] + 1);
            }}
          >
            {Object.entries(LOSSES).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
        <label className="pc-field">
          <span>Learning rate: {rate.toFixed(2)}</span>
          <input type="range" min={0.01} max={1.2} step={0.01} value={rate}
            onChange={(e) => setRate(Number(e.target.value))} />
        </label>
        <label className="pc-field">
          <span>Start at w = {begin.toFixed(1)}</span>
          <input type="range" min={domain[0]} max={domain[1]} step={0.1} value={begin}
            onChange={(e) => setS(Number(e.target.value))} />
        </label>
        <label className="pc-field">
          <span>Steps: {steps}</span>
          <input type="range" min={0} max={40} value={steps}
            onChange={(e) => setSteps(Number(e.target.value))} />
        </label>
      </div>
      <svg className="lab-chart" viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={`Loss curve with ${visible.length} gradient descent positions`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="currentColor" strokeOpacity="0.4" />
        <polyline fill="none" stroke="currentColor" strokeWidth="2.5"
          points={xs.map((x, i) => `${px(x)},${py(ys[i])}`).join(' ')} />
        <polyline fill="none" stroke="#c8862a" strokeWidth="1.5" strokeDasharray="4 3"
          points={visible.map((w) => `${px(w)},${py(f(w))}`).join(' ')} />
        {visible.map((w, i) => (
          <circle key={i} cx={px(w)} cy={py(f(w))} r={i === visible.length - 1 ? 7 : 4}
            fill={i === visible.length - 1 ? '#b8442e' : '#c8862a'} />
        ))}
        <text x={W - PAD} y={H - 8} textAnchor="end" fontSize="13" fill="currentColor">w →</text>
        <text x={PAD} y={18} fontSize="13" fill="currentColor">loss</text>
      </svg>
      <p aria-live="polite">
        {diverged
          ? 'Diverged: each step overshoots by more than the last, and w flies off. The learning rate is too large.'
          : `After ${path.length - 1} step(s): w = ${end.toFixed(3)}, loss = ${f(end).toFixed(3)}.`}
      </p>
      <p className="pc-note">
        Each step: w ← w − learning rate × slope. Too small and it crawls; too big
        and it overshoots. On the bumpy curve, try starting at different places:
        plain gradient descent can settle in a local dip that isn't the lowest point.
      </p>
    </LabFrame>
  );
}

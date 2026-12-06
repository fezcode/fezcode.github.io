import React, { useState } from 'react';
import LabFrame from './LabFrame';

// Same formulas as lesson15_pretraining/pretraining_run.py
function lrAt(kind, step, { steps, peak, warmup, decayFrac = 0.2, floor = 0.1 }) {
  if (kind === 'constant') return peak;
  if (step < warmup) return (peak * (step + 1)) / warmup;
  const progress = (step - warmup) / Math.max(1, steps - warmup);
  if (kind === 'cosine') return peak * (floor + (1 - floor) * 0.5 * (1 + Math.cos(Math.PI * progress)));
  if (kind === 'wsd') return progress < 1 - decayFrac ? peak : (peak * (1 - progress)) / decayFrac;
  return peak;
}

const W = 600;
const H = 220;
const PAD = 34;
const KINDS = [
  ['constant', 'Constant', '#9b3d3d'],
  ['cosine', 'Warm-up + cosine', '#c8862a'],
  ['wsd', 'Warm-up, stable, decay', '#4f7a3a'],
];

export default function ScheduleExperiment({ embedded = true }) {
  const [steps, setSteps] = useState(2000);
  const [warmup, setWarmup] = useState(100);
  const [decay, setDecay] = useState(20);
  const [stopAt, setStopAt] = useState(100);
  const peak = 2e-3;
  const opts = { steps, peak, warmup, decayFrac: decay / 100 };
  const px = (s) => PAD + (s / steps) * (W - 2 * PAD);
  const py = (lr) => H - PAD - (lr / peak) * (H - 2 * PAD);
  const n = 160;
  const path = (kind) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const s = Math.round((i / n) * (steps - 1));
      return `${i ? 'L' : 'M'}${px(s).toFixed(1)},${py(lrAt(kind, s, opts)).toFixed(1)}`;
    }).join(' ');
  const cut = Math.round((stopAt / 100) * steps);

  return (
    <LabFrame id="lr-schedule" embedded={embedded}>
      <div className="lab-row">
        <label className="pc-field">
          <span>Total steps: {steps}</span>
          <input type="range" min={200} max={10000} step={100} value={steps} aria-label="Total steps"
            onChange={(e) => setSteps(Number(e.target.value))} />
        </label>
        <label className="pc-field">
          <span>Warm-up steps: {warmup}</span>
          <input type="range" min={0} max={1000} step={10} value={warmup} aria-label="Warm-up steps"
            onChange={(e) => setWarmup(Number(e.target.value))} />
        </label>
        <label className="pc-field">
          <span>WSD decay phase: last {decay}%</span>
          <input type="range" min={5} max={50} value={decay} aria-label="Decay phase"
            onChange={(e) => setDecay(Number(e.target.value))} />
        </label>
        <label className="pc-field">
          <span>Stop training early at: {stopAt}%</span>
          <input type="range" min={10} max={100} value={stopAt} aria-label="Stop early"
            onChange={(e) => setStopAt(Number(e.target.value))} />
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="lab-chart" role="img" aria-label="Learning rate over training">
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="currentColor" strokeOpacity="0.3" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="currentColor" strokeOpacity="0.3" />
        <text x={PAD} y={PAD - 10} fontSize="11" fill="currentColor">learning rate (peak 2e-3)</text>
        <text x={W - PAD} y={H - 10} fontSize="11" fill="currentColor" textAnchor="end">step</text>
        {KINDS.map(([k, , color]) => <path key={k} d={path(k)} fill="none" stroke={color} strokeWidth="2.5" />)}
        {stopAt < 100 && (
          <line x1={px(cut)} y1={PAD} x2={px(cut)} y2={H - PAD} stroke="currentColor" strokeDasharray="4 4" />
        )}
      </svg>
      <div className="pc-actions">
        {KINDS.map(([k, label, color]) => (
          <span key={k} className="lab-mono" style={{ color }}>■ {label}: {lrAt(k, Math.min(cut, steps - 1), opts).toExponential(1)} at step {Math.min(cut, steps)}</span>
        ))}
      </div>
      <p className="pc-note">
        Warm-up protects the first steps, when the optimizer&apos;s statistics
        are still unreliable. Decaying at the end lets the weights settle into
        a lower-loss valley. Cosine has to know the total length in advance;
        stop it early (the dashed line) and the learning rate is still high.
        WSD stays flat until a short decay at the end, so a run can be
        extended, or branched from any point, and only the decay redone.
      </p>
    </LabFrame>
  );
}

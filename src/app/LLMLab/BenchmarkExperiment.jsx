import React, { useState } from 'react';
import LabFrame from './LabFrame';

const pct = (x) => `${(x * 100).toFixed(1)}%`;

export default function BenchmarkExperiment({ embedded = true }) {
  const [p, setP] = useState(0.7);
  const [k, setK] = useState(8);
  const [n, setN] = useState(200);
  const [a, setA] = useState(0.72);
  const [b, setB] = useState(0.68);
  const passAt = 1 - (1 - p) ** k;
  const passHat = p ** k;
  const se = (x) => Math.sqrt((x * (1 - x)) / n);
  const diffSe = Math.sqrt(se(a) ** 2 + se(b) ** 2);
  const z = (a - b) / (diffSe || 1);

  return (
    <LabFrame id="benchmarks" embedded={embedded}>
      <h3>One task, many tries</h3>
      <div className="lab-row">
        <label className="pc-field">
          <span>Chance of success per attempt: {pct(p)}</span>
          <input type="range" min={0.01} max={0.99} step={0.01} value={p} aria-label="Per-attempt success"
            onChange={(e) => setP(Number(e.target.value))} />
        </label>
        <label className="pc-field">
          <span>Attempts k: {k}</span>
          <input type="range" min={1} max={50} value={k} aria-label="Attempts"
            onChange={(e) => setK(Number(e.target.value))} />
        </label>
      </div>
      <div className="lab-bars">
        <span className="lab-mono">pass@{k}</span>
        <span className="pc-bar"><span style={{ width: pct(passAt) }} /></span>
        <span className="lab-num">{pct(passAt)}</span>
        <span className="lab-mono">pass^{k}</span>
        <span className="pc-bar"><span style={{ width: pct(passHat) }} /></span>
        <span className="lab-num">{pct(passHat)}</span>
      </div>
      <p>
        <strong>pass@k</strong>: at least one of k tries succeeds (what a coding
        benchmark reports when you may pick the best sample).{' '}
        <strong>pass^k</strong>: all k tries succeed (what you need from an agent
        that must work every time).
      </p>
      <h3>Is model A really better than model B?</h3>
      <div className="lab-row">
        <label className="pc-field">
          <span>Questions in the benchmark: {n}</span>
          <input type="range" min={50} max={10000} step={50} value={n} aria-label="Benchmark size"
            onChange={(e) => setN(Number(e.target.value))} />
        </label>
        <label className="pc-field">
          <span>Model A scores: {pct(a)}</span>
          <input type="range" min={0.3} max={0.95} step={0.005} value={a} aria-label="Model A"
            onChange={(e) => setA(Number(e.target.value))} />
        </label>
        <label className="pc-field">
          <span>Model B scores: {pct(b)}</span>
          <input type="range" min={0.3} max={0.95} step={0.005} value={b} aria-label="Model B"
            onChange={(e) => setB(Number(e.target.value))} />
        </label>
      </div>
      <p aria-live="polite">
        A: {pct(a)} ± {pct(1.96 * se(a))}, B: {pct(b)} ± {pct(1.96 * se(b))} (95% intervals).{' '}
        {Math.abs(z) >= 1.96
          ? `The gap of ${pct(Math.abs(a - b))} is statistically meaningful (z = ${z.toFixed(1)}).`
          : `The gap of ${pct(Math.abs(a - b))} could easily be noise (z = ${z.toFixed(1)}); you need more questions.`}
      </p>
      <p className="pc-note">
        Standard error of an accuracy p on n questions: √(p(1 − p)/n). A
        200-question benchmark can&apos;t separate models a few points apart, and
        leaderboards often rank models by gaps smaller than their own noise.
      </p>
    </LabFrame>
  );
}

import React, { useState } from 'react';
import LabFrame from './LabFrame';

/** Expected tokens produced per big-model pass when a draft proposes k tokens,
 *  each accepted with probability a (Leviathan et al., 2023): (1 - a^(k+1)) / (1 - a). */
const expected = (a, k) => (a >= 1 ? k + 1 : (1 - a ** (k + 1)) / (1 - a));

export default function SpeculativeExperiment({ embedded = true }) {
  const [a, setA] = useState(0.75);
  const [k, setK] = useState(4);
  const [c, setC] = useState(0.05); // draft cost relative to one big-model pass
  const ks = [1, 2, 3, 4, 5, 6, 8, 10];
  const speed = (kk) => expected(a, kk) / (1 + c * kk);

  return (
    <LabFrame id="speculative" embedded={embedded}>
      <div className="lab-row">
        <label className="pc-field"><span>Chance the big model accepts a draft token: {(a * 100).toFixed(0)}%</span>
          <input type="range" min={0.1} max={0.98} step={0.01} value={a} aria-label="Acceptance"
            onChange={(e) => setA(Number(e.target.value))} /></label>
        <label className="pc-field"><span>Draft tokens per round k: {k}</span>
          <input type="range" min={1} max={10} value={k} aria-label="Draft length"
            onChange={(e) => setK(Number(e.target.value))} /></label>
        <label className="pc-field"><span>Draft cost per token: {(c * 100).toFixed(0)}% of a big pass</span>
          <input type="range" min={0} max={0.5} step={0.01} value={c} aria-label="Draft cost"
            onChange={(e) => setC(Number(e.target.value))} /></label>
      </div>
      <p aria-live="polite">
        Each round: the draft writes {k} tokens, the big model checks all of them in one pass, keeping
        the accepted prefix plus one token of its own. Expected tokens per round:{' '}
        <strong>{expected(a, k).toFixed(2)}</strong>; speed-up ≈ <strong>{speed(k).toFixed(2)}×</strong>.
      </p>
      <div className="lab-bars" aria-label="Speed-up by draft length">
        {ks.map((kk) => (
          <React.Fragment key={kk}>
            <span className="lab-mono">k = {kk}</span>
            <span className="pc-bar"><span style={{ width: `${Math.min(100, (speed(kk) / 5) * 100)}%` }} /></span>
            <span className="lab-num">{speed(kk).toFixed(2)}×</span>
          </React.Fragment>
        ))}
      </div>
      <p className="pc-note">
        The output is exactly what the big model alone would produce: rejected
        tokens are resampled from a corrected distribution. The speed-up comes
        from Lesson 13: one pass over the weights checks k tokens for nearly
        the price of one. Longer drafts help only while acceptance stays high.
      </p>
    </LabFrame>
  );
}

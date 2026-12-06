import React, { useState } from 'react';
import LabFrame from './LabFrame';

// Chinchilla's loss formula with the parameters re-estimated by Besiroglu et
// al. (2024) from Hoffmann et al.'s own data; the originally published fit
// (E 1.69, A 406.4, B 410.7, alpha 0.34, beta 0.28) contradicts the paper's
// other two methods and implies ~90 tokens per parameter instead of ~20.
const E = 1.8172;
const A = 482.01;
const B = 2085.43;
const ALPHA = 0.3478;
const BETA = 0.3658;
const loss = (N, D) => E + A / N ** ALPHA + B / D ** BETA;

/** The model size with the lowest predicted loss at training compute C = 6ND,
 *  found by scanning N on a log grid. */
function optimal(C) {
  let best = null;
  for (let i = 0; i <= 600; i++) {
    const N = 10 ** (6 + (i / 600) * 8); // 1M .. 100T params
    const D = C / (6 * N);
    const l = loss(N, D);
    if (!best || l < best.l) best = { N, D, l };
  }
  return best;
}

const fmt = (n) => (n >= 1e12 ? `${(n / 1e12).toFixed(1)}T` : n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : `${(n / 1e6).toFixed(0)}M`);

export default function ScalingExperiment({ embedded = true }) {
  const [logC, setLogC] = useState(23);
  const [shrink, setShrink] = useState(0); // log10 factor applied to N (negative = smaller model)
  const [served, setServed] = useState(12); // log10 tokens generated over the model's life
  const C = 10 ** logC;
  const opt = optimal(C);
  const N = opt.N * 10 ** shrink;
  const D = C / (6 * N);
  const l = loss(N, D);
  const inference = 2 * N * 10 ** served;
  const optInference = 2 * opt.N * 10 ** served;

  return (
    <LabFrame id="scaling" embedded={embedded}>
      <label className="pc-field">
        <span>Training compute: 10^{logC} FLOPs</span>
        <input type="range" min={18} max={26} step={0.25} value={logC} aria-label="Training compute"
          onChange={(e) => setLogC(Number(e.target.value))} />
      </label>
      <p aria-live="polite">
        Compute-optimal: <strong>{fmt(opt.N)}</strong> parameters trained on{' '}
        <strong>{fmt(opt.D)}</strong> tokens ({(opt.D / opt.N).toFixed(0)} tokens per
        parameter), predicted loss <strong>{opt.l.toFixed(3)}</strong>.
      </p>
      <label className="pc-field">
        <span>Use a model {shrink < 0 ? `${(10 ** -shrink).toFixed(1)}× smaller` : shrink > 0 ? `${(10 ** shrink).toFixed(1)}× bigger` : 'of the optimal size'} (same compute)</span>
        <input type="range" min={-1.5} max={1} step={0.05} value={shrink} aria-label="Model size factor"
          onChange={(e) => setShrink(Number(e.target.value))} />
      </label>
      <label className="pc-field">
        <span>Tokens it will generate in its lifetime: 10^{served}</span>
        <input type="range" min={9} max={15} step={0.5} value={served} aria-label="Tokens served"
          onChange={(e) => setServed(Number(e.target.value))} />
      </label>
      <table className="lab-table">
        <tbody>
          <tr><th>Your model</th><td>{fmt(N)} params, {fmt(D)} tokens ({(D / N).toFixed(0)} per param)</td></tr>
          <tr><th>Predicted loss</th><td>{l.toFixed(3)} ({l > opt.l ? `+${(l - opt.l).toFixed(3)}` : 'optimal'})</td></tr>
          <tr><th>Lifetime inference compute</th><td>{inference.toExponential(1)} FLOPs ({((inference / optInference) * 100).toFixed(0)}% of the optimal-size model&apos;s)</td></tr>
          <tr><th>Training + inference</th><td>{(C + inference).toExponential(1)} vs {(C + optInference).toExponential(1)} FLOPs</td></tr>
        </tbody>
      </table>
      <p className="pc-note">
        Uses Chinchilla&apos;s formula, L = 1.82 + 482/N^0.348 + 2085/D^0.366 (as re-fitted by Epoch AI in 2024). At fixed
        training compute, a smaller model trained on more tokens loses a little
        loss but is cheaper every time it&apos;s used. When a model will serve
        trillions of tokens, the smaller one wins overall, which is why Llama
        3.1 8B was trained on ~1,900 tokens per parameter instead of ~20.
      </p>
    </LabFrame>
  );
}

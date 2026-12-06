import React, { useState } from 'react';
import LabFrame from './LabFrame';

const logsigmoid = (x) => -Math.log1p(Math.exp(-x));

export default function DpoExperiment({ embedded = true }) {
  const [chosen, setChosen] = useState(0);     // policy log-prob minus reference log-prob, chosen reply
  const [rejected, setRejected] = useState(0); // same for the rejected reply
  const [beta, setBeta] = useState(0.1);
  const margin = beta * (chosen - rejected);
  const loss = -logsigmoid(margin);
  const prob = 1 / (1 + Math.exp(-margin));

  return (
    <LabFrame id="dpo" embedded={embedded}>
      <p>
        A labeller preferred reply A over reply B. DPO looks at how much more
        (or less) likely the model being trained makes each reply, compared
        with a frozen copy of the starting model.
      </p>
      <div className="lab-row">
        <label className="pc-field">
          <span>Preferred reply A: log-prob change {chosen >= 0 ? '+' : ''}{chosen.toFixed(1)}</span>
          <input type="range" min={-20} max={20} step={0.5} value={chosen} aria-label="Chosen change"
            onChange={(e) => setChosen(Number(e.target.value))} />
        </label>
        <label className="pc-field">
          <span>Rejected reply B: log-prob change {rejected >= 0 ? '+' : ''}{rejected.toFixed(1)}</span>
          <input type="range" min={-20} max={20} step={0.5} value={rejected} aria-label="Rejected change"
            onChange={(e) => setRejected(Number(e.target.value))} />
        </label>
        <label className="pc-field">
          <span>β (how far it may drift): {beta.toFixed(2)}</span>
          <input type="range" min={0.01} max={1} step={0.01} value={beta} aria-label="Beta"
            onChange={(e) => setBeta(Number(e.target.value))} />
        </label>
      </div>
      <table className="lab-table">
        <tbody>
          <tr><th>Margin β·(ΔA − ΔB)</th><td className="lab-mono">{margin.toFixed(3)}</td></tr>
          <tr><th>Implied chance A is preferred, σ(margin)</th><td className="lab-mono">{(prob * 100).toFixed(1)}%</td></tr>
          <tr><th>DPO loss −log σ(margin)</th><td className="lab-mono">{loss.toFixed(3)}</td></tr>
        </tbody>
      </table>
      <p className="pc-note">
        The loss falls as A gains probability relative to B, whether by
        raising A or lowering B. That&apos;s why DPO can reduce the likelihood of
        both replies as long as B falls faster. β·Δ is the &quot;implicit reward&quot;:
        DPO never trains a separate reward model; the policy&apos;s own
        probabilities, measured against the reference, play that role.
      </p>
    </LabFrame>
  );
}

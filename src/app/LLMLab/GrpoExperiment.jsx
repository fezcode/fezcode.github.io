import React, { useState } from 'react';
import LabFrame from './LabFrame';

const ANSWERS = ['04690', '04680', '04690', '05690', '04690', '04609', '04690', '03690'];

export default function GrpoExperiment({ embedded = true }) {
  const [correct, setCorrect] = useState(ANSWERS.map((a) => a === '04690'));
  const r = correct.map((c) => (c ? 1 : 0));
  const mean = r.reduce((s, x) => s + x, 0) / r.length;
  const std = Math.sqrt(r.reduce((s, x) => s + (x - mean) ** 2, 0) / (r.length - 1));
  const adv = r.map((x) => (std > 0 ? (x - mean) / std : 0));

  return (
    <LabFrame id="grpo" embedded={embedded}>
      <p>
        Problem: <span className="lab-mono">0123+4567=</span>. The model sampled
        8 answers. Click an answer to flip whether the checker accepts it.
      </p>
      <div className="lab-bars" aria-label="Samples and advantages">
        {ANSWERS.map((a, i) => (
          <React.Fragment key={i}>
            <button className="lab-mono" onClick={() => setCorrect((c) => c.map((x, j) => (j === i ? !x : x)))}
              aria-pressed={correct[i]}>
              {a} {correct[i] ? '✓' : '✗'}
            </button>
            <span className="pc-bar lab-signed">
              <span className={adv[i] < 0 ? 'is-neg' : ''}
                style={{ width: `${Math.min(50, Math.abs(adv[i]) * 20)}%`, marginLeft: adv[i] < 0 ? `${50 - Math.min(50, Math.abs(adv[i]) * 20)}%` : '50%' }} />
            </span>
            <span className="lab-num">{adv[i] >= 0 ? '+' : ''}{adv[i].toFixed(2)}</span>
          </React.Fragment>
        ))}
      </div>
      <p aria-live="polite">
        Group mean reward {mean.toFixed(2)}.{' '}
        {std === 0
          ? 'Every answer got the same reward, so every advantage is zero: this problem teaches nothing. GRPO learns only from groups with a mix of right and wrong.'
          : 'Right answers get positive advantages (their tokens are made more likely); wrong ones negative.'}
      </p>
      <p className="pc-note">
        GRPO&apos;s advantage: (reward − group mean) ÷ group standard deviation.
        The group itself is the baseline, so no value network is needed, unlike
        PPO. The rarer a right answer in its group, the bigger its advantage.
      </p>
    </LabFrame>
  );
}

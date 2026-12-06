import React, { useMemo, useState } from 'react';
import LabFrame from './LabFrame';

// Majority voting (self-consistency): each sample is right with probability p;
// wrong samples scatter over `spread` different wrong answers. Simulated.
function simulate(p, k, spread, trials = 4000) {
  let seed = 12345;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  let wins = 0;
  for (let t = 0; t < trials; t++) {
    const counts = new Map();
    for (let i = 0; i < k; i++) {
      const ans = rand() < p ? 'right' : `wrong${Math.floor(rand() * spread)}`;
      counts.set(ans, (counts.get(ans) || 0) + 1);
    }
    let best = -1;
    let winners = [];
    counts.forEach((c, a) => {
      if (c > best) { best = c; winners = [a]; } else if (c === best) winners.push(a);
    });
    if (winners.includes('right')) wins += 1 / winners.length;   // ties broken at random
  }
  return wins / trials;
}

export default function VoteExperiment({ embedded = true }) {
  const [p, setP] = useState(0.4);
  const [spread, setSpread] = useState(5);
  const ks = [1, 3, 5, 9, 15, 25, 49];
  const curve = useMemo(() => ks.map((k) => simulate(p, k, spread)), [p, spread]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <LabFrame id="majority-vote" embedded={embedded}>
      <div className="lab-row">
        <label className="pc-field">
          <span>Chance one sample is right: {(p * 100).toFixed(0)}%</span>
          <input type="range" min={0.05} max={0.95} step={0.01} value={p} aria-label="Per-sample accuracy"
            onChange={(e) => setP(Number(e.target.value))} />
        </label>
        <label className="pc-field">
          <span>Different wrong answers it scatters over: {spread}</span>
          <input type="range" min={1} max={20} value={spread} aria-label="Wrong answer spread"
            onChange={(e) => setSpread(Number(e.target.value))} />
        </label>
      </div>
      <div className="lab-bars" aria-label="Majority-vote accuracy by number of samples">
        {ks.map((k, i) => (
          <React.Fragment key={k}>
            <span className="lab-mono">{k} sample{k > 1 ? 's' : ''}</span>
            <span className="pc-bar"><span style={{ width: `${(curve[i] * 100).toFixed(1)}%` }} /></span>
            <span className="lab-num">{(curve[i] * 100).toFixed(0)}%</span>
          </React.Fragment>
        ))}
      </div>
      <p className="pc-note">
        Self-consistency: sample many answers and keep the most common. It helps
        as long as the right answer is more common than any single wrong one.
        Wrong answers usually disagree with each other, so even a 40% sampler
        can vote its way to near-certainty. If the model makes the same mistake
        consistently (spread = 1 with p &lt; 50%), voting makes things worse.
      </p>
    </LabFrame>
  );
}

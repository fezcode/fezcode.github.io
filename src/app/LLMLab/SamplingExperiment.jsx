import React, { useState } from 'react';
import LabFrame from './LabFrame';
import { softmax } from './math';

// A realistic next-token distribution after "The little girl went to the".
const TOKENS = [
  ['park', 3.1], ['store', 2.6], ['beach', 2.3], ['zoo', 2.0], ['forest', 1.6], ['big', 1.2],
  ['kitchen', 1.0], ['river', 0.8], ['moon', -0.3], ['library', 0.2], ['castle', -0.1], ['banana', -2.0],
];

function filterProbs(probs, { topK, topP, minP }) {
  const order = probs.map((p, i) => [p, i]).sort((a, b) => b[0] - a[0]);
  const keep = new Set();
  let cum = 0;
  order.forEach(([p, i], rank) => {
    const inK = rank < topK;
    const inP = cum < topP;
    const inMin = p >= minP * order[0][0];
    if (inK && inP && inMin) keep.add(i);
    cum += p;
  });
  const kept = probs.map((p, i) => (keep.has(i) ? p : 0));
  const total = kept.reduce((a, b) => a + b, 0) || 1;
  return kept.map((p) => p / total);
}

export default function SamplingExperiment({ embedded = true }) {
  const [temp, setTemp] = useState(1);
  const [topK, setTopK] = useState(TOKENS.length);
  const [topP, setTopP] = useState(1);
  const [minP, setMinP] = useState(0);
  const raw = softmax(TOKENS.map(([, l]) => l), temp);
  const final = filterProbs(raw, { topK, topP, minP });
  const survivors = final.filter((p) => p > 0).length;

  return (
    <LabFrame id="sampling" embedded={embedded}>
      <p>Prompt: <em>“The little girl went to the …”</em></p>
      <div className="lab-row">
        <label className="pc-field"><span>Temperature: {temp.toFixed(2)}</span>
          <input type="range" min={0.1} max={2.5} step={0.05} value={temp} aria-label="Temperature"
            onChange={(e) => setTemp(Number(e.target.value))} /></label>
        <label className="pc-field"><span>Top-k: {topK}</span>
          <input type="range" min={1} max={TOKENS.length} value={topK} aria-label="Top k"
            onChange={(e) => setTopK(Number(e.target.value))} /></label>
        <label className="pc-field"><span>Top-p: {topP.toFixed(2)}</span>
          <input type="range" min={0.05} max={1} step={0.01} value={topP} aria-label="Top p"
            onChange={(e) => setTopP(Number(e.target.value))} /></label>
        <label className="pc-field"><span>Min-p: {minP.toFixed(2)}</span>
          <input type="range" min={0} max={0.5} step={0.01} value={minP} aria-label="Min p"
            onChange={(e) => setMinP(Number(e.target.value))} /></label>
      </div>
      <div className="lab-bars" aria-label="Probabilities after filtering">
        {TOKENS.map(([t], i) => (
          <React.Fragment key={t}>
            <span className="lab-mono" style={{ opacity: final[i] > 0 ? 1 : 0.4 }}>{t}</span>
            <span className="pc-bar"><span style={{ width: `${(final[i] * 100).toFixed(1)}%` }} /></span>
            <span className="lab-num">{final[i] > 0 ? `${(final[i] * 100).toFixed(1)}%` : 'cut'}</span>
          </React.Fragment>
        ))}
      </div>
      <p aria-live="polite">{survivors} of {TOKENS.length} tokens can still be chosen.</p>
      <p className="pc-note">
        Temperature reshapes the whole distribution first. Then the filters cut
        the tail: top-k keeps a fixed number of tokens, top-p the smallest set
        whose probability adds up to p, min-p every token at least p times as
        likely as the best one. Min-p adapts: it keeps many options when the model is unsure and
        few when it&apos;s confident, which is why it tolerates high temperatures.
      </p>
    </LabFrame>
  );
}

import React, { useState } from 'react';
import LabFrame from './LabFrame';
import { crossEntropy, sample, softmax } from './math';

const START = [
  { token: 'Paris', logit: 4.0 },
  { token: 'Lyon', logit: 2.0 },
  { token: 'London', logit: 1.5 },
  { token: 'the', logit: 0.5 },
  { token: 'banana', logit: -1.0 },
];

export default function SoftmaxExperiment({ temperature, embedded = true }) {
  const [rows, setRows] = useState(START);
  const t0 = Number(temperature);
  const [temp, setTemp] = useState(t0 > 0 && t0 <= 3 ? t0 : 1);
  const [picked, setPicked] = useState(null);
  const probs = softmax(rows.map((r) => r.logit), temp);
  const loss = crossEntropy(probs, 0);

  return (
    <LabFrame id="softmax" embedded={embedded}>
      <p>
        Prompt: <em>“The capital of France is …”</em>. The model scores each
        candidate token. Edit the scores (logits) and the temperature.
      </p>
      <label className="pc-field">
        <span>Temperature: {temp.toFixed(2)}</span>
        <input type="range" min={0.05} max={3} step={0.05} value={temp}
          onChange={(e) => setTemp(Number(e.target.value))} />
      </label>
      <div className="lab-bars" aria-label="Token probabilities">
        {rows.map((r, i) => (
          <React.Fragment key={r.token}>
            <label className="lab-mono">
              {r.token}{' '}
              <input type="number" step={0.5} value={r.logit} style={{ width: '5.5em' }}
                aria-label={`Logit for ${r.token}`}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setRows((rs) => rs.map((x, j) => (j === i ? { ...x, logit: Number.isFinite(v) ? v : 0 } : x)));
                  setPicked(null);
                }} />
            </label>
            <span className={`pc-bar ${picked === i ? 'is-picked' : ''}`}>
              <span style={{ width: `${(probs[i] * 100).toFixed(1)}%` }} />
            </span>
            <span className="lab-num">{(probs[i] * 100).toFixed(1)}%</span>
          </React.Fragment>
        ))}
      </div>
      <div className="pc-actions">
        <button className="pc-primary" onClick={() => setPicked(sample(probs))}>
          Sample a token
        </button>
        <button onClick={() => { setRows(START); setTemp(1); setPicked(null); }}>Reset</button>
      </div>
      <p aria-live="polite">
        {picked !== null ? `Sampled: “${rows[picked].token}”. ` : ''}
        If the right answer is “Paris”, the training loss for this prediction is
        −ln({probs[0].toFixed(3)}) = <strong>{loss.toFixed(3)}</strong>.
      </p>
      <p className="pc-note">
        softmax(zᵢ) = e^(zᵢ/T) ÷ Σⱼ e^(zⱼ/T). Low temperature makes the top token
        dominate, which is nearly the same as always picking it. High temperature
        flattens everything towards a coin toss. Loss is low when the correct
        token gets a high probability.
      </p>
    </LabFrame>
  );
}

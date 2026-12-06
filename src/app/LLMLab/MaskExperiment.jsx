import React, { useState } from 'react';
import LabFrame from './LabFrame';
import { maskedSoftmaxRows } from './transformerMath';

const WORDS = ['the', 'cat', 'sat', 'on', 'the', 'mat'];

// Each head is a different rule for scoring (query i, key j). Real heads learn
// rules like these; researchers have found all four kinds in trained models.
const HEADS = {
  previous: { label: 'Previous token', score: (i, j) => (j === i - 1 ? 4 : 0) },
  same: { label: 'Same word earlier', score: (i, j) => (WORDS[i] === WORDS[j] && i !== j ? 4 : 0) },
  first: { label: 'First token', score: (i, j) => (j === 0 ? 3 : 0) },
  uniform: { label: 'Average everything', score: () => 0 },
};

export default function MaskExperiment({ head, causal, embedded = true }) {
  const [h, setH] = useState(HEADS[head] ? head : 'previous');
  const [masked, setMasked] = useState(causal !== 'false');
  const scores = WORDS.map((_, i) => WORDS.map((__, j) => HEADS[h].score(i, j)));
  const weights = maskedSoftmaxRows(scores, masked);

  return (
    <LabFrame id="causal-mask" embedded={embedded}>
      <div className="lab-row">
        <label className="pc-field">
          <span>Head</span>
          <select value={h} onChange={(e) => setH(e.target.value)}>
            {Object.entries(HEADS).map(([id, x]) => <option key={id} value={id}>{x.label}</option>)}
          </select>
        </label>
        <label className="pc-field">
          <span>
            <input type="checkbox" checked={masked} onChange={(e) => setMasked(e.target.checked)} />{' '}
            Causal mask (no peeking at later tokens)
          </span>
        </label>
      </div>
      <div className="lab-grid" style={{ gridTemplateColumns: `auto repeat(${WORDS.length}, 1fr)` }}
        role="table" aria-label="Attention weights, rows are queries">
        <span />
        {WORDS.map((w, j) => <span key={`h${j}`} className="lab-mono lab-grid-head">{w}</span>)}
        {weights.map((row, i) => (
          <React.Fragment key={`r${i}`}>
            <span className="lab-mono lab-grid-head">{WORDS[i]}</span>
            {row.map((w, j) => (
              <span key={j} className="lab-cell" title={`${WORDS[i]} → ${WORDS[j]}: ${(w * 100).toFixed(0)}%`}
                style={{ background: `color-mix(in srgb, #c8862a ${Math.round(w * 100)}%, transparent)` }}>
                {w >= 0.005 ? Math.round(w * 100) : '·'}
              </span>
            ))}
          </React.Fragment>
        ))}
      </div>
      <p aria-live="polite">
        {masked
          ? 'Everything above the diagonal is zero: each word only sees itself and earlier words, which is what a model generating text left to right needs.'
          : 'Without the mask, early words can attend to later ones. Fine for reading a finished text (as BERT does), but a model that predicts the next word would be cheating.'}
      </p>
      <p className="pc-note">
        Rows are the word asking (the query), columns the words it looks at.
        Numbers are percentages; each row sums to 100. A multi-head layer runs
        several such heads at once and mixes their results.
      </p>
    </LabFrame>
  );
}

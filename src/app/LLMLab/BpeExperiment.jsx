import React, { useMemo, useState } from 'react';
import LabFrame from './LabFrame';
import { bpeSteps } from './math';

const DEFAULT_TEXT = 'low lower lowest newer newest';

export default function BpeExperiment({ text, merges, embedded = true }) {
  const [input, setInput] = useState(
    typeof text === 'string' && text.trim() ? text : DEFAULT_TEXT,
  );
  const steps = useMemo(() => bpeSteps(input, 20), [input]);
  const initial = Math.min(Math.max(Number(merges) || 0, 0), steps.length - 1);
  const [step, setStep] = useState(initial);
  const at = Math.min(step, steps.length - 1);
  const current = steps[at];
  const newToken = current.merge ? current.merge.join('') : null;
  const vocab = new Set(current.tokens).size;

  return (
    <LabFrame id="bpe" embedded={embedded}>
      <label className="pc-field">
        <span>Text to tokenize</span>
        <input
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setStep(0);
          }}
        />
      </label>
      <label className="pc-field">
        <span>
          Merges applied: {at} of {steps.length - 1}
        </span>
        <input
          type="range"
          min={0}
          max={steps.length - 1}
          value={at}
          onChange={(e) => setStep(Number(e.target.value))}
        />
      </label>
      <div className="lab-tokens" aria-label="Tokens">
        {current.tokens.map((t, i) => (
          <span key={i} className={`lab-token ${t === newToken ? 'is-new' : ''}`}>
            {t === ' ' ? '␣' : t.replace(/ /g, '␣')}
          </span>
        ))}
      </div>
      <p aria-live="polite">
        <strong>{current.tokens.length}</strong> tokens, using{' '}
        <strong>{vocab}</strong> different ones.{' '}
        {current.merge
          ? `Last merge: “${current.merge[0]}” + “${current.merge[1]}” → “${newToken}” (seen ${current.count} times).`
          : 'Every character starts as its own token.'}
      </p>
      {at > 0 && (
        <div className="pc-table-wrap">
          <table className="pc-table">
            <caption>Merge rules learned so far, in order</caption>
            <thead>
              <tr>
                <th>#</th>
                <th>Pair</th>
                <th>New token</th>
                <th>Times seen</th>
              </tr>
            </thead>
            <tbody>
              {steps.slice(1, at + 1).map((s, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td className="lab-mono">
                    {s.merge[0].replace(/ /g, '␣')} + {s.merge[1].replace(/ /g, '␣')}
                  </td>
                  <td className="lab-mono">{s.merge.join('').replace(/ /g, '␣')}</td>
                  <td>{s.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="pc-note">
        Real tokenizers run tens of thousands of merges over huge amounts of text,
        and usually work on bytes rather than characters. The merge list is the
        tokenizer: new text is split by replaying it in order.
      </p>
    </LabFrame>
  );
}

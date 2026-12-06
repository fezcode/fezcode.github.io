import React, { useMemo, useState } from 'react';
import LabFrame from './LabFrame';
import { nextWordDistribution, sample, trainBigram } from './math';

export const DEFAULT_CORPUS =
  'the cat sat on the mat. the cat ate the fish. the dog sat on the rug. ' +
  'the dog chased the cat. a bird sat on the fence. the bird sang a song. ' +
  'the cat watched the bird.';

export default function NextTokenExperiment({ text, embedded = true }) {
  const [corpus, setCorpus] = useState(
    typeof text === 'string' && text.trim() ? text : DEFAULT_CORPUS,
  );
  const [words, setWords] = useState(['the']);
  const table = useMemo(() => trainBigram(corpus), [corpus]);
  const last = words[words.length - 1];
  const dist = nextWordDistribution(table, last);
  const [picked, setPicked] = useState(null);

  const append = (word) => {
    setPicked(word);
    setWords((w) => [...w, word]);
  };
  const sampleNext = () => {
    if (!dist.length) return;
    append(dist[sample(dist.map((d) => d.p))].word);
  };

  return (
    <LabFrame id="next-token" embedded={embedded}>
      <div className="lab-text" aria-live="polite">
        {words.map((w, i) => (
          <span key={i} className={i === words.length - 1 ? 'lab-last' : ''}>
            {w === '.' ? '.' : ` ${w}`}
          </span>
        ))}
      </div>
      <p className="pc-note">
        After “{last}”, this text has been followed by{' '}
        {dist.length ? `${dist.length} different word(s):` : 'nothing. Start over.'}
      </p>
      {dist.length > 0 && (
        <div className="lab-bars" role="list" aria-label="Next-word probabilities">
          {dist.slice(0, 8).map((d) => (
            <React.Fragment key={d.word}>
              <span role="listitem">{d.word}</span>
              <span className={`pc-bar ${picked === d.word ? 'is-picked' : ''}`}>
                <span style={{ width: `${(d.p * 100).toFixed(1)}%` }} />
              </span>
              <span className="lab-num">{(d.p * 100).toFixed(0)}%</span>
            </React.Fragment>
          ))}
        </div>
      )}
      <div className="pc-actions">
        <button className="pc-primary" disabled={!dist.length} onClick={sampleNext}>
          Sample the next word
        </button>
        <button disabled={!dist.length} onClick={() => append(dist[0].word)}>
          Always pick the most likely
        </button>
        <button
          onClick={() => {
            setWords(['the']);
            setPicked(null);
          }}
        >
          Start over
        </button>
      </div>
      <label className="pc-field">
        <span>Training text · edit it and the model retrains instantly</span>
        <textarea
          rows={3}
          value={corpus}
          onChange={(e) => {
            setCorpus(e.target.value);
            setWords(['the']);
            setPicked(null);
          }}
        />
      </label>
      <p className="pc-note">
        This “model” only looks one word back, so it soon drifts into nonsense.
        Real LLMs look at thousands of tokens and learn patterns instead of
        storing counts, but the loop is the same: predict, pick, append, repeat.
      </p>
    </LabFrame>
  );
}

import React from 'react';
import {
  usePulseFromRoute,
  REACTIONS,
  formatCount,
} from '../../hooks/usePulse';
import './editorial-pulse.css';

const reactionLabel = (label, n) =>
  `${label}, ${formatCount(n)} ${n === 1 ? 'reaction' : 'reactions'}`;

const EditorialPulse = () => {
  const { status, visits, reactions, mine, pending, toggle } =
    usePulseFromRoute();

  if (status === 'off') return null;

  if (status === 'loading') {
    return (
      <section
        className="edt-pulse"
        aria-label="Reader reactions"
        aria-busy="true"
      >
        <div className="edt-pulse-kicker" aria-hidden="true">
          <span className="edt-pulse-spin" />
          <span>Loading responses</span>
          <span className="edt-pulse-sep">{'//'}</span>
          <span>
            <span className="edt-pulse-bar edt-pulse-bar-k" />
            Reads
          </span>
        </div>
        <h2 className="edt-pulse-prompt">How did this land?</h2>
        <div className="edt-pulse-row" aria-hidden="true">
          {REACTIONS.map((r) => (
            <div key={r.id} className="edt-pulse-fig">
              <span className="edt-pulse-bar edt-pulse-bar-e" />
              <span className="edt-pulse-bar edt-pulse-bar-n" />
              <span className="edt-pulse-bar edt-pulse-bar-l" />
            </div>
          ))}
        </div>
        <p className="edt-pulse-hint">&nbsp;</p>
        <span className="sr-only">Loading reactions</span>
      </section>
    );
  }

  const total = REACTIONS.reduce((sum, r) => sum + (reactions[r.id] || 0), 0);

  return (
    <section className="edt-pulse" aria-label="Reader reactions">
      <div className="edt-pulse-kicker">
        <span className="edt-pulse-reads">
          <span className="edt-pulse-reads-n">{formatCount(visits)}</span>{' '}
          Reads
        </span>
        <span className="edt-pulse-sep" aria-hidden="true">
          {'//'}
        </span>
        <span>
          {formatCount(total)} {total === 1 ? 'Reaction' : 'Reactions'}
        </span>
      </div>
      <h2 className="edt-pulse-prompt">How did this land?</h2>
      <div className="edt-pulse-row" role="group" aria-label="Reactions">
        {REACTIONS.map((r) => {
          const n = reactions[r.id] || 0;
          return (
            <button
              key={r.id}
              type="button"
              className="edt-pulse-fig"
              aria-pressed={mine.includes(r.id)}
              aria-label={reactionLabel(r.label, n)}
              disabled={!!pending[r.id]}
              onClick={() => toggle(r.id)}
            >
              <span className="edt-pulse-emo" aria-hidden="true">
                {r.emoji}
              </span>
              <span className="edt-pulse-num" aria-hidden="true">
                {formatCount(n)}
              </span>
              <span className="edt-pulse-lbl" aria-hidden="true">
                {r.label}
              </span>
            </button>
          );
        })}
      </div>
      <p className="edt-pulse-hint">Pick any. Tap again to take it back.</p>
    </section>
  );
};

export default EditorialPulse;

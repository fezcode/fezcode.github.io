import React from 'react';
import { REACTIONS, formatCount } from '../../hooks/usePulse';
import './bliss-pulse.css';

/*
 * Bliss's post footer is built from XP's own furniture: the reactions are a
 * row of Luna toolbar toggles in a groupbox, and the read count is a sunken
 * pane in the document window's status bar. Both take the same `pulse` (the
 * view calls usePulseFromRoute() once, so a visit is counted once).
 */

const reactionLabel = (label, count) =>
  `${label}, ${formatCount(count)} ${count === 1 ? 'reaction' : 'reactions'}`;

/** The "How did this land?" groupbox, between the paper and the links. */
export const BlissPulse = ({ pulse }) => {
  if (!pulse || pulse.status === 'off') return null;
  const { status, reactions, mine, pending, toggle } = pulse;
  const loading = status !== 'ready';

  return (
    <section
      className="bl-groupbox bl-pulse"
      aria-label="Reader reactions"
      aria-busy={loading || undefined}
    >
      <span className="bl-groupbox-label">How did this land?</span>
      {loading ? (
        <div className="bl-pulse-loading" role="status">
          <div className="bl-progress bl-pulse-progress" aria-hidden="true">
            <span className="bl-pulse-marquee" />
          </div>
          <span className="bl-pulse-loading-text">Fetching reactions…</span>
        </div>
      ) : (
        <div className="bl-pulse-bar">
          {REACTIONS.map(({ id, emoji, label }) => {
            const count = reactions[id] || 0;
            return (
              <button
                key={id}
                type="button"
                className="bl-pulse-btn"
                aria-pressed={mine.includes(id)}
                aria-label={reactionLabel(label, count)}
                disabled={!!pending[id]}
                onClick={() => toggle(id)}
              >
                <span className="bl-pulse-emoji" aria-hidden="true">
                  {emoji}
                </span>
                <span className="bl-pulse-count" aria-hidden="true">
                  {formatCount(count)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};

/** The reads pane for the article window's status bar. */
export const BlissPulseReads = ({ pulse }) => {
  if (!pulse || pulse.status === 'off') return null;
  if (pulse.status !== 'ready')
    return <span className="bl-pulse-reads">Counting reads…</span>;
  return (
    <span className="bl-pulse-reads">
      <strong>{formatCount(pulse.visits)}</strong>{' '}
      {pulse.visits === 1 ? 'read' : 'reads'}
    </span>
  );
};

export default BlissPulse;

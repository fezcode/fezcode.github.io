import React from 'react';
import {
  usePulseFromRoute,
  REACTIONS,
  formatCount,
} from '../../hooks/usePulse';
import './studio-pulse.css';

const reactionLabel = (label, count) =>
  `${label}, ${formatCount(count)} ${count === 1 ? 'reaction' : 'reactions'}`;

/**
 * Studio's post footer: a sage bookend card that answers the terra-tint
 * header. The read count is a big display numeral on the left; the reactions
 * are pills on the right, filled with the accent green when given.
 */
const StudioPulse = () => {
  const { status, visits, reactions, mine, pending, toggle } =
    usePulseFromRoute();
  if (status === 'off') return null;

  if (status !== 'ready')
    return (
      <section
        className="std-pulse"
        aria-label="Reader reactions"
        aria-busy="true"
      >
        <span className="sr-only" role="status">
          Loading reactions
        </span>
        <div className="std-pulse-reads" aria-hidden="true">
          <span className="std-pulse-skel std-pulse-skel-num" />
          <span className="std-pulse-skel std-pulse-skel-unit" />
        </div>
        <div className="std-pulse-react" aria-hidden="true">
          <p className="std-pulse-prompt std-pulse-prompt-muted">
            How did this land?
          </p>
          <div className="std-pulse-pills">
            {REACTIONS.map(({ id }) => (
              <span key={id} className="std-pulse-skel std-pulse-skel-pill" />
            ))}
          </div>
        </div>
      </section>
    );

  return (
    <section className="std-pulse" aria-label="Reader reactions">
      <p className="std-pulse-reads">
        <span className="std-pulse-num">{formatCount(visits)}</span>
        <span className="std-pulse-unit">
          {visits === 1 ? 'read' : 'reads'}
        </span>
      </p>
      <div className="std-pulse-react">
        <h2 className="std-pulse-prompt">How did this land?</h2>
        <div className="std-pulse-pills">
          {REACTIONS.map(({ id, emoji, label }) => {
            const count = reactions[id] || 0;
            return (
              <button
                key={id}
                type="button"
                className="std-pulse-pill"
                aria-pressed={mine.includes(id)}
                aria-label={reactionLabel(label, count)}
                disabled={!!pending[id]}
                onClick={() => toggle(id)}
              >
                <span className="std-pulse-emoji" aria-hidden="true">
                  {emoji}
                </span>
                <span aria-hidden="true">{formatCount(count)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default StudioPulse;

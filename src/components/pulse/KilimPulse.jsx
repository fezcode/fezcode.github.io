import React from 'react';
import {
  usePulseFromRoute,
  REACTIONS,
  formatCount,
} from '../../hooks/usePulse';
import { KilimBand, WOOL } from '../kilim';
import './kilim-pulse.css';

// The selvedge: offset saffron and walnut checks framing the knot row.
const SELVEDGE = [
  ['stripe', { a: WOOL.saffron, b: WOOL.walnut, mid: WOOL.walnut }],
];

const reactionLabel = (label, count) =>
  `${label}, ${formatCount(count)} ${count === 1 ? 'reaction' : 'reactions'}`;

/**
 * Kilim's post footer: the reactions woven into the runner as one more band,
 * a madder strip split by walnut warps into a reads cell and six knot cells.
 * A given reaction becomes the theme's stitched ivory tag.
 */
const KilimPulse = () => {
  const { status, visits, reactions, mine, pending, toggle } =
    usePulseFromRoute();
  if (status === 'off') return null;
  const loading = status !== 'ready';

  return (
    <section
      className="klm-pulse"
      aria-label="Reader reactions"
      aria-busy={loading || undefined}
    >
      <KilimBand pattern={SELVEDGE} className="klm-pulse-selvedge" />
      {loading && (
        <span className="sr-only" role="status">
          Loading reactions
        </span>
      )}
      <div className="klm-pulse-loom">
        <div className="klm-pulse-tally">
          <p className="klm-pulse-prompt">
            {loading ? 'Counting the knots…' : 'How did this land?'}
          </p>
          <p className="klm-pulse-reads">
            {loading ? (
              <span className="klm-pulse-skel-num" aria-hidden="true" />
            ) : (
              <strong>{formatCount(visits)}</strong>
            )}
            {!loading && visits === 1 ? 'read' : 'reads'}
          </p>
        </div>
        {loading
          ? REACTIONS.map(({ id }) => (
              <div
                key={id}
                className="klm-pulse-knot klm-pulse-knot-skel"
                aria-hidden="true"
              >
                <span className="klm-pulse-skel-bead" />
                <span className="klm-pulse-skel-line" />
              </div>
            ))
          : REACTIONS.map(({ id, emoji, label }) => {
              const count = reactions[id] || 0;
              return (
                <button
                  key={id}
                  type="button"
                  className="klm-pulse-knot"
                  aria-pressed={mine.includes(id)}
                  aria-label={reactionLabel(label, count)}
                  disabled={!!pending[id]}
                  onClick={() => toggle(id)}
                >
                  <span className="klm-pulse-emoji" aria-hidden="true">
                    {emoji}
                  </span>
                  <span className="klm-pulse-count" aria-hidden="true">
                    {formatCount(count)}
                  </span>
                </button>
              );
            })}
      </div>
      <KilimBand pattern={SELVEDGE} className="klm-pulse-selvedge" />
    </section>
  );
};

export default KilimPulse;

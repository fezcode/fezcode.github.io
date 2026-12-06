import React from 'react';
import {
  usePulseFromRoute,
  REACTIONS,
  formatCount,
} from '../../hooks/usePulse';
import './brutalist-pulse.css';

const toCode = (label) => label.replace(/[\s-]+/g, '_');

const reactionLabel = (label, n) =>
  `${label}, ${formatCount(n)} ${n === 1 ? 'reaction' : 'reactions'}`;

const BrutalistPulse = () => {
  const { status, visits, reactions, mine, pending, toggle } =
    usePulseFromRoute();

  if (status === 'off') return null;

  const head = (reads) => (
    <div className="brt-pulse-head">
      <div>
        <h3 className="brt-pulse-title">{'//'} SIGNAL_RESPONSE</h3>
        <p className="brt-pulse-prompt">How did this land?</p>
      </div>
      <div className="brt-pulse-reads">
        {reads}
        <span className="brt-pulse-reads-k">Reads</span>
      </div>
    </div>
  );

  if (status === 'loading') {
    return (
      <section
        className="brt-pulse"
        aria-label="Reader reactions"
        aria-busy="true"
      >
        {head(
          <span
            className="brt-pulse-sk brt-pulse-sk-reads"
            aria-hidden="true"
          />,
        )}
        <div className="brt-pulse-cells brt-pulse-scan" aria-hidden="true">
          {REACTIONS.map((r) => (
            <div key={r.id} className="brt-pulse-cell">
              <span className="brt-pulse-sk brt-pulse-sk-emo" />
              <span className="brt-pulse-body">
                <span className="brt-pulse-sk brt-pulse-sk-num" />
                <span className="brt-pulse-sk brt-pulse-sk-lbl" />
              </span>
              <span className="brt-pulse-meter" />
            </div>
          ))}
        </div>
        <div className="brt-pulse-foot">
          <span>Awaiting_telemetry...</span>
        </div>
        <span className="sr-only">Loading reactions</span>
      </section>
    );
  }

  const counts = REACTIONS.map((r) => reactions[r.id] || 0);
  const total = counts.reduce((sum, n) => sum + n, 0);
  const max = Math.max(0, ...counts);

  return (
    <section className="brt-pulse" aria-label="Reader reactions">
      {head(<span className="brt-pulse-reads-n">{formatCount(visits)}</span>)}
      <div className="brt-pulse-cells" role="group" aria-label="Reactions">
        {REACTIONS.map((r, i) => {
          const n = counts[i];
          const selected = mine.includes(r.id);
          return (
            <button
              key={r.id}
              type="button"
              className="brt-pulse-cell"
              aria-pressed={selected}
              aria-label={reactionLabel(r.label, n)}
              disabled={!!pending[r.id]}
              onClick={() => toggle(r.id)}
            >
              <span className="brt-pulse-emo" aria-hidden="true">
                {r.emoji}
              </span>
              <span className="brt-pulse-body" aria-hidden="true">
                <span className="brt-pulse-count">{formatCount(n)}</span>
                <span className="brt-pulse-lbl">{toCode(r.label)}</span>
              </span>
              <span className="brt-pulse-meter" aria-hidden="true">
                <span
                  className="brt-pulse-meter-fill"
                  style={{ width: `${max ? (n / max) * 100 : 0}%` }}
                />
              </span>
              <span className="brt-pulse-on" aria-hidden="true">
                ON
              </span>
            </button>
          );
        })}
      </div>
      <div className="brt-pulse-foot">
        <span>{formatCount(total)} responses logged</span>
        <span>Tap again to retract</span>
      </div>
    </section>
  );
};

export default BrutalistPulse;

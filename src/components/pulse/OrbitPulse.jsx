/*
 * ORBIT · Reader signal. An instrument card in Orbit's dashboard vocabulary: a leader row for the read
 * count, a segmented spectrum bar showing how the reactions split, and six reaction keys, each keyed to
 * its segment by one of Orbit's category inks (so the day and night registers both apply).
 */
import React from 'react';
import {
  usePulseFromRoute,
  REACTIONS,
  formatCount,
} from '../../hooks/usePulse';
import './orbit-pulse.css';

const plural = (n) => (n === 1 ? 'reaction' : 'reactions');

const OrbitPulse = () => {
  const { status, visits, reactions, mine, pending, toggle } =
    usePulseFromRoute();

  if (status === 'off') return null;

  const loading = status === 'loading';
  const total = REACTIONS.reduce((sum, r) => sum + (reactions[r.id] || 0), 0);

  if (loading) {
    return (
      <section
        className="orb-pulse is-pending"
        aria-label="Reader reactions"
        aria-busy="true"
      >
        <div className="orb-pulse-head">
          <span className="orb-pulse-label">Reader signal</span>
          <span className="orb-pulse-leader" aria-hidden="true" />
          <span
            className="orb-pulse-sk orb-pulse-sk-reads"
            aria-hidden="true"
          />
        </div>
        <div className="orb-pulse-spectrum" aria-hidden="true">
          <span className="orb-pulse-sk orb-pulse-sk-bar" />
        </div>
        <div className="orb-pulse-grid" aria-hidden="true">
          {REACTIONS.map((r) => (
            <div key={r.id} className="orb-pulse-rx is-ghost">
              <span className="orb-pulse-glyph">{r.emoji}</span>
              <span className="orb-pulse-sk orb-pulse-sk-n" />
              <span className="orb-pulse-sk orb-pulse-sk-lbl" />
            </div>
          ))}
        </div>
        <div className="orb-pulse-foot">
          <span className="orb-pulse-ask">Loading reactions…</span>
        </div>
      </section>
    );
  }

  return (
    <section className="orb-pulse" aria-label="Reader reactions">
      <div className="orb-pulse-head">
        <span className="orb-pulse-label">Reader signal</span>
        <span className="orb-pulse-leader" aria-hidden="true" />
        <span className="orb-pulse-reads">
          <strong>{formatCount(visits)}</strong>
          reads
        </span>
      </div>

      <div className="orb-pulse-spectrum" aria-hidden="true">
        {total > 0 &&
          REACTIONS.filter((r) => (reactions[r.id] || 0) > 0).map((r) => (
            <span
              key={r.id}
              className={`orb-pulse-seg orb-pulse-ink-${r.id}`}
              style={{ flexGrow: (reactions[r.id] || 0) / total }}
            />
          ))}
      </div>

      <div className="orb-pulse-grid">
        {REACTIONS.map((r) => {
          const n = reactions[r.id] || 0;
          const on = mine.includes(r.id);
          return (
            <button
              key={r.id}
              type="button"
              className={`orb-pulse-rx orb-pulse-ink-${r.id}`}
              aria-pressed={on}
              aria-label={`${r.label}, ${formatCount(n)} ${plural(n)}`}
              disabled={!!pending[r.id]}
              onClick={() => toggle(r.id)}
            >
              <span className="orb-pulse-glyph" aria-hidden="true">
                {r.emoji}
              </span>
              <span className="orb-pulse-n">{formatCount(n)}</span>
              <span className="orb-pulse-lbl">
                <span className="orb-pulse-sw" aria-hidden="true" />
                {r.label.toLowerCase()}
              </span>
            </button>
          );
        })}
      </div>

      <div className="orb-pulse-foot">
        <span className="orb-pulse-ask">How did this land?</span>
        <span className="orb-pulse-tot">
          {formatCount(total)} {plural(total)}
          {mine.length > 0 && (
            <>
              {' · '}
              <b>{mine.length} from you</b>
            </>
          )}
        </span>
      </div>
    </section>
  );
};

export default OrbitPulse;

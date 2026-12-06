/*
 * GALLEY · Readers' marks. The reactions are set as one line of italic type on the proof, each word
 * carrying its count as a superior figure over a printer's tally line, with the read count pulled in Fraunces.
 * Marking a reaction is a proof correction: the word is ringed in proof-red ink and a matching "stet/" is
 * written into the right-hand margin, the way a proof-reader answers every mark in the text.
 */
import React from 'react';
import {
  usePulseFromRoute,
  REACTIONS,
  formatCount,
} from '../../hooks/usePulse';
import './galley-pulse.css';

const plural = (n) => (n === 1 ? 'reaction' : 'reactions');

const GalleyPulse = () => {
  const { status, visits, reactions, mine, pending, toggle } =
    usePulseFromRoute();

  if (status === 'off') return null;

  const loading = status === 'loading';
  const total = REACTIONS.reduce((sum, r) => sum + (reactions[r.id] || 0), 0);
  const marked = REACTIONS.filter((r) => mine.includes(r.id));

  return (
    <section
      className="glly-pulse"
      aria-label="Reader reactions"
      aria-busy={loading || undefined}
    >
      <aside className="glly-pulse-margin" aria-hidden="true">
        <span className="glly-pulse-margin-glyph">§</span>
        <span className="glly-pulse-margin-note">marks</span>
      </aside>

      <div className="glly-pulse-head">
        <span className="glly-pulse-kicker">Readers&rsquo; marks</span>
        <span className="glly-pulse-rule" aria-hidden="true" />
        {loading ? (
          <span className="glly-pulse-reads glly-pulse-breathe">
            composing · · ·
          </span>
        ) : (
          <span className="glly-pulse-reads">
            <strong>{formatCount(visits)}</strong>
            reads
          </span>
        )}
      </div>

      <div className="glly-pulse-proof">
        {loading ? (
          <div className="glly-pulse-line" aria-hidden="true">
            {REACTIONS.map((r, i) => (
              <React.Fragment key={r.id}>
                {i > 0 && <span className="glly-pulse-sep">·</span>}
                <span className="glly-pulse-ghost">
                  <span className="glly-pulse-emoji">{r.emoji}</span>
                  <span className="glly-pulse-word">{r.label}</span>
                  <span className="glly-pulse-skel" />
                </span>
              </React.Fragment>
            ))}
          </div>
        ) : (
          <div className="glly-pulse-line">
            {REACTIONS.map((r, i) => {
              const n = reactions[r.id] || 0;
              const on = mine.includes(r.id);
              return (
                <React.Fragment key={r.id}>
                  {i > 0 && (
                    <span className="glly-pulse-sep" aria-hidden="true">
                      ·
                    </span>
                  )}
                  <button
                    type="button"
                    className="glly-pulse-sort"
                    aria-pressed={on}
                    aria-label={`${r.label}, ${formatCount(n)} ${plural(n)}`}
                    disabled={!!pending[r.id]}
                    onClick={() => toggle(r.id)}
                  >
                    <span className="glly-pulse-emoji" aria-hidden="true">
                      {r.emoji}
                    </span>
                    <span className="glly-pulse-word">{r.label}</span>
                    <span className="glly-pulse-sup">{formatCount(n)}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        )}

        <div
          className={`glly-pulse-gutter${marked.length ? '' : ' is-clean'}`}
          aria-hidden="true"
        >
          <span className="glly-pulse-gutter-label">margin</span>
          {marked.length > 0 ? (
            marked.map((r) => (
              <span key={r.id} className="glly-pulse-stet">
                <span className="glly-pulse-stet-emoji">{r.emoji}</span>
                stet
                <span className="glly-pulse-stet-slash">/</span>
              </span>
            ))
          ) : (
            <span className="glly-pulse-gutter-empty">
              {loading ? 'in the stick' : 'clean proof'}
            </span>
          )}
        </div>
      </div>

      <div className="glly-pulse-tally">
        <em>How did this read?</em>
        <span className="glly-pulse-tally-count">
          {loading ? (
            'setting type'
          ) : (
            <>
              {formatCount(total)} marks
              {mine.length > 0 && (
                <>
                  {' · '}
                  <b>{mine.length} yours</b>
                </>
              )}
            </>
          )}
        </span>
      </div>
    </section>
  );
};

export default GalleyPulse;

import React from 'react';
import {
  usePulseFromRoute,
  REACTIONS,
  formatCount,
} from '../../hooks/usePulse';
import './dokument-pulse.css';

const reactionAriaLabel = (label, count) =>
  `${label}, ${formatCount(count)} ${count === 1 ? 'reaction' : 'reactions'}`;

const formNumber = (i) => String(i + 1).padStart(2, '0');

// Reader reactions and read count for the dokument post view: a printed
// "Reader Assessment" form whose marked cells are stamped in emerald ink.
const DokumentPulse = () => {
  const { status, visits, reactions, mine, pending, toggle } =
    usePulseFromRoute();

  if (status === 'off') return null;

  if (status === 'loading') {
    return (
      <section
        className="dok-pulse"
        aria-label="Reader reactions"
        aria-busy="true"
      >
        <header className="dok-pulse-bar">
          <span role="status">Retrieving_Assessment...</span>
          <span className="dok-pulse-load" aria-hidden="true" />
        </header>
        <div className="dok-pulse-prompt">
          <h3 className="dok-pulse-prompt-title">How did this land?</h3>
          <p className="dok-pulse-prompt-note">
            Mark any. Mark again to withdraw.
          </p>
        </div>
        <div className="dok-pulse-grid" aria-hidden="true">
          {REACTIONS.map((r) => (
            <div className="dok-pulse-skel" key={r.id}>
              <span className="dok-pulse-skel-ph" style={{ width: '30%' }} />
              <span className="dok-pulse-skel-sq" />
              <span className="dok-pulse-skel-ph dok-pulse-skel-ph-wide" />
            </div>
          ))}
        </div>
        <div className="dok-pulse-slip">
          <span>Stand by</span>
          <span>&nbsp;</span>
        </div>
      </section>
    );
  }

  const filed = REACTIONS.filter((r) => mine.includes(r.id));

  return (
    <section className="dok-pulse" aria-label="Reader reactions">
      <header className="dok-pulse-bar">
        <span>Reader_Assessment {'//'} Form R-06</span>
        <span>
          <b className="dok-pulse-reads-num">{formatCount(visits)}</b> Reads on
          file
        </span>
      </header>
      <div className="dok-pulse-prompt">
        <h3 className="dok-pulse-prompt-title">How did this land?</h3>
        <p className="dok-pulse-prompt-note">
          Mark any. Mark again to withdraw.
        </p>
      </div>
      <div className="dok-pulse-grid" role="group" aria-label="Reactions">
        {REACTIONS.map((r, i) => {
          const count = reactions[r.id] || 0;
          const selected = mine.includes(r.id);
          return (
            <button
              key={r.id}
              type="button"
              className="dok-pulse-mark"
              aria-pressed={selected}
              aria-label={reactionAriaLabel(r.label, count)}
              disabled={Boolean(pending[r.id])}
              onClick={() => toggle(r.id)}
            >
              <span className="dok-pulse-top" aria-hidden="true">
                <span className="dok-pulse-idx">
                  {selected ? '✓' : formNumber(i)}
                </span>
                <span className="dok-pulse-label">{r.label}</span>
              </span>
              <span className="dok-pulse-emo" aria-hidden="true">
                {r.emoji}
              </span>
              <span className="dok-pulse-cnt" aria-hidden="true">
                {formatCount(count)}
              </span>
            </button>
          );
        })}
      </div>
      <div className="dok-pulse-slip" aria-live="polite">
        <span className={filed.length ? 'dok-pulse-slip-on' : undefined}>
          {filed.length
            ? `${filed.length} ${filed.length === 1 ? 'mark' : 'marks'} filed: ${filed
                .map((r) => r.label)
                .join(', ')}`
            : 'No marks filed by you'}
        </span>
        <span>Anonymous</span>
      </div>
    </section>
  );
};

export default DokumentPulse;

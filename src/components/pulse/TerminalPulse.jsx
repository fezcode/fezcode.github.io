import React from 'react';
import {
  usePulseFromRoute,
  REACTIONS,
  formatCount,
} from '../../hooks/usePulse';
import './terminal-pulse.css';

// Bar widths for the loading menu lines, one per reaction.
const SKELETON_WIDTHS = [48, 48, 56, 96, 56, 40];

const reactionAriaLabel = (label, count) =>
  `${label}, ${formatCount(count)} ${count === 1 ? 'reaction' : 'reactions'}`;

// Reader reactions and read count for the terminal (amber CRT) post view:
// a terminal menu screen whose selected lines flip to inverse video.
const TerminalPulse = () => {
  const { status, visits, reactions, mine, pending, toggle } =
    usePulseFromRoute();

  if (status === 'off') return null;

  if (status === 'loading') {
    return (
      <section
        className="term-pulse"
        aria-label="Reader reactions"
        aria-busy="true"
      >
        <div className="term-pulse-head">
          <span className="term-pulse-title">{'//'} PULSE</span>
          <span>-,--- READS</span>
        </div>
        <p className="term-pulse-prompt">&gt; How did this land? Pick any.</p>
        <div className="term-pulse-grid" aria-hidden="true">
          {SKELETON_WIDTHS.map((width, i) => (
            <div className="term-pulse-skel" key={i}>
              <span className="term-pulse-skel-box">[ ]</span>
              <span className="term-pulse-skel-bar" style={{ width: 18 }} />
              <span className="term-pulse-skel-bar" style={{ width }} />
              <span className="term-pulse-lead" />
              <span className="term-pulse-skel-bar" style={{ width: 20 }} />
            </div>
          ))}
        </div>
        <p className="term-pulse-status" role="status">
          &gt; Connecting to pulse server{' '}
          <span className="term-pulse-cursor" aria-hidden="true" />
        </p>
      </section>
    );
  }

  const picked = REACTIONS.filter((r) => mine.includes(r.id));

  return (
    <section className="term-pulse" aria-label="Reader reactions">
      <div className="term-pulse-head">
        <span className="term-pulse-title">{'//'} PULSE</span>
        <span>
          <span className="term-pulse-reads-num">{formatCount(visits)}</span>{' '}
          READS
        </span>
      </div>
      <p className="term-pulse-prompt">&gt; How did this land? Pick any.</p>
      <div className="term-pulse-grid" role="group" aria-label="Reactions">
        {REACTIONS.map((r) => {
          const count = reactions[r.id] || 0;
          const selected = mine.includes(r.id);
          return (
            <button
              key={r.id}
              type="button"
              className="term-pulse-rx"
              aria-pressed={selected}
              aria-label={reactionAriaLabel(r.label, count)}
              disabled={Boolean(pending[r.id])}
              onClick={() => toggle(r.id)}
            >
              <span className="term-pulse-caret" aria-hidden="true">
                &gt;
              </span>
              <span className="term-pulse-box" aria-hidden="true">
                {selected ? '[x]' : '[ ]'}
              </span>
              <span className="term-pulse-emo" aria-hidden="true">
                {r.emoji}
              </span>
              <span className="term-pulse-label" aria-hidden="true">
                {r.label}
              </span>
              <span className="term-pulse-lead" aria-hidden="true" />
              <span className="term-pulse-count" aria-hidden="true">
                {formatCount(count)}
              </span>
            </button>
          );
        })}
      </div>
      <p className="term-pulse-status" aria-live="polite">
        {picked.length === 0 ? (
          <>
            &gt; Awaiting input{' '}
            <span className="term-pulse-cursor" aria-hidden="true" />
          </>
        ) : (
          `> ${picked.length} ${picked.length === 1 ? 'signal' : 'signals'} sent: ${picked
            .map((r) => r.label.toLowerCase())
            .join(', ')}. Select again to undo.`
        )}
      </p>
    </section>
  );
};

export default TerminalPulse;

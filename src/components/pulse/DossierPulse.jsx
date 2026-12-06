import React from 'react';
import { useParams } from 'react-router-dom';
import {
  usePulseFromRoute,
  REACTIONS,
  formatCount,
} from '../../hooks/usePulse';
import './dossier-pulse.css';

const reactionLabel = (label, n) =>
  `${label}, ${formatCount(n)} ${n === 1 ? 'reaction' : 'reactions'}`;

const DossierPulse = () => {
  const { slug, episodeSlug } = useParams();
  const { status, visits, reactions, mine, pending, toggle } =
    usePulseFromRoute();

  if (status === 'off') return null;

  // Same file number the dossier header shows.
  const fileNo = (episodeSlug || slug || '').substring(0, 6).toUpperCase();
  const loading = status === 'loading';
  const className = `dsr-pulse${episodeSlug ? ' dsr-pulse-after-series' : ''}`;

  const top = (
    <div className="dsr-pulse-top">
      <div>
        <span className="dsr-pulse-k">Reader acknowledgement</span>
        <p className="dsr-pulse-prompt">
          How did this land?{' '}
          <span className="dsr-pulse-prompt-aside">Mark all that apply.</span>
        </p>
      </div>
      <div className="dsr-pulse-circ">
        <span className="dsr-pulse-k">Circulation</span>
        <span className="dsr-pulse-circ-v">
          {loading ? (
            <span
              className="dsr-pulse-redact dsr-pulse-redact-r"
              aria-hidden="true"
            />
          ) : (
            formatCount(visits)
          )}
          <span className="dsr-pulse-circ-unit">READS</span>
        </span>
      </div>
    </div>
  );

  if (loading) {
    return (
      <section
        className={className}
        aria-label="Reader reactions"
        aria-busy="true"
      >
        <div className="dsr-pulse-bar">
          <h3 className="dsr-pulse-title">{'//'} Reader response</h3>
          <span>Retrieving...</span>
        </div>
        {top}
        <div className="dsr-pulse-fields" aria-hidden="true">
          {REACTIONS.map((r) => (
            <div key={r.id} className="dsr-pulse-field">
              <span className="dsr-pulse-box" />
              <span className="dsr-pulse-emo">{r.emoji}</span>
              <span className="dsr-pulse-lbl">{r.label}</span>
              <span className="dsr-pulse-leader" />
              <span className="dsr-pulse-redact dsr-pulse-redact-n" />
            </div>
          ))}
        </div>
        <div className="dsr-pulse-foot">
          <span>
            Total marks:{' '}
            <span
              className="dsr-pulse-redact dsr-pulse-redact-l"
              aria-hidden="true"
            />
          </span>
        </div>
        <span className="sr-only">Loading reactions</span>
      </section>
    );
  }

  const total = REACTIONS.reduce((sum, r) => sum + (reactions[r.id] || 0), 0);

  return (
    <section className={className} aria-label="Reader reactions">
      <div className="dsr-pulse-bar">
        <h3 className="dsr-pulse-title">{'//'} Reader response</h3>
        {fileNo && <span>File #{fileNo}</span>}
      </div>
      {top}
      <div className="dsr-pulse-fields" role="group" aria-label="Reactions">
        {REACTIONS.map((r) => {
          const n = reactions[r.id] || 0;
          return (
            <button
              key={r.id}
              type="button"
              className="dsr-pulse-field"
              aria-pressed={mine.includes(r.id)}
              aria-label={reactionLabel(r.label, n)}
              disabled={!!pending[r.id]}
              onClick={() => toggle(r.id)}
            >
              <span className="dsr-pulse-box" aria-hidden="true">
                X
              </span>
              <span className="dsr-pulse-emo" aria-hidden="true">
                {r.emoji}
              </span>
              <span className="dsr-pulse-lbl" aria-hidden="true">
                {r.label}
              </span>
              <span className="dsr-pulse-leader" aria-hidden="true" />
              <span className="dsr-pulse-count" aria-hidden="true">
                {formatCount(n)}
              </span>
            </button>
          );
        })}
      </div>
      <div className="dsr-pulse-foot">
        <span>Total marks: {formatCount(total)}</span>
        <span>Mark again to withdraw</span>
      </div>
    </section>
  );
};

export default DossierPulse;

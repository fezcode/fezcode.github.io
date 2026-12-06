/*
 * KNIT · the hem. The post ends in a full-width band of K1P1 ribbing edged with peerie rows, like the
 * knitted header. The read count is set in bold Nunito, embossed into the rib with a gold running stitch
 * under it, and the six reactions are wool buttons with felt count tabs that follow Knit's pressed rule.
 */
import React from 'react';
import {
  usePulseFromRoute,
  REACTIONS,
  formatCount,
} from '../../hooks/usePulse';
import { KnitBand, KnitText, YARN } from '../knit';
import './knit-pulse.css';

const plural = (n) => (n === 1 ? 'reaction' : 'reactions');

const KnitPulse = () => {
  const { status, visits, reactions, mine, pending, toggle } =
    usePulseFromRoute();

  if (status === 'off') return null;

  const loading = status === 'loading';
  const total = REACTIONS.reduce((sum, r) => sum + (reactions[r.id] || 0), 0);

  return (
    <section
      className="knt-pulse"
      aria-label="Reader reactions"
      aria-busy={loading || undefined}
    >
      <KnitBand pattern="peerie" />
      <div className="knt-pulse-rib">
        <div className="knt-page">
          <div className="knt-reader knt-pulse-inner">
            <div className="knt-pulse-tally">
              {loading ? (
                <span className="knt-pulse-cast" aria-hidden="true" />
              ) : (
                <span className="knt-pulse-count">{formatCount(visits)}</span>
              )}
              <KnitText
                text="Reads"
                size="big"
                fg={YARN.cream}
                fit
                className="knt-pulse-label"
              />
              <p className="knt-pulse-sub">
                {loading ? (
                  ' '
                ) : (
                  <>
                    <b>{formatCount(total)}</b> {plural(total)}
                    {mine.length > 0 && ` · ${mine.length} yours`}
                  </>
                )}
              </p>
            </div>

            <div className="knt-pulse-react">
              <KnitText
                as="p"
                text={loading ? 'Casting on…' : 'How did this land?'}
                size="big"
                fg={YARN.cream}
                fit
                className="knt-pulse-ask"
              />
              {loading ? (
                <div className="knt-pulse-buttons" aria-hidden="true">
                  {REACTIONS.map((r) => (
                    <div key={r.id} className="knt-pulse-slot">
                      <span className="knt-pulse-glyph">{r.emoji}</span>
                      <span className="knt-pulse-tab-sk" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="knt-pulse-buttons">
                  {REACTIONS.map((r) => {
                    const n = reactions[r.id] || 0;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        className="knt-pulse-wool"
                        aria-pressed={mine.includes(r.id)}
                        aria-label={`${r.label}, ${formatCount(n)} ${plural(n)}`}
                        disabled={!!pending[r.id]}
                        onClick={() => toggle(r.id)}
                      >
                        <span className="knt-pulse-glyph" aria-hidden="true">
                          {r.emoji}
                        </span>
                        <span className="knt-pulse-tab">{formatCount(n)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <KnitBand pattern="peerie" />
    </section>
  );
};

export default KnitPulse;

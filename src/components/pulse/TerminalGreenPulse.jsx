import React from 'react';
import {
  usePulseFromRoute,
  REACTIONS,
  formatCount,
} from '../../hooks/usePulse';
import './terminal-green-pulse.css';

const reactionAriaLabel = (label, count) =>
  `${label}, ${formatCount(count)} ${count === 1 ? 'reaction' : 'reactions'}`;

// Meter width in percent, scaled to the top reaction. Any reaction above zero
// keeps at least one lit segment.
const meterWidth = (count, max) => {
  if (!count || !max) return 0;
  return Math.max(4, Math.round((count / max) * 100));
};

// Reader reactions and read count for the terminal-green post view: a
// full-width telemetry band with a glowing readout and six signal cells.
const TerminalGreenPulse = () => {
  const { status, visits, reactions, mine, pending, toggle } =
    usePulseFromRoute();

  if (status === 'off') return null;

  if (status === 'loading') {
    return (
      <section
        className="tgr-pulse tgr-pulse-loading"
        aria-label="Reader reactions"
        aria-busy="true"
      >
        <div className="tgr-pulse-inner">
          <div className="tgr-pulse-readout">
            <span className="tgr-pulse-k10">{'//'} Pulse: reads_logged</span>
            <div>
              <div
                className="tgr-pulse-num tgr-pulse-num-ghost"
                aria-hidden="true"
              >
                ----
              </div>
              <div className="tgr-pulse-unit" aria-hidden="true">
                Reads
              </div>
            </div>
          </div>
          <div>
            <div className="tgr-pulse-sig-head">
              <span className="tgr-pulse-k10 tgr-pulse-ask">
                {'//'} How did this land?
              </span>
              <span className="tgr-pulse-k10" role="status">
                Awaiting_uplink...
              </span>
            </div>
            <div className="tgr-pulse-cells" aria-hidden="true">
              {REACTIONS.map((r) => (
                <div className="tgr-pulse-skel" key={r.id}>
                  <span className="tgr-pulse-skel-sq" />
                  <span className="tgr-pulse-skel-ln" />
                  <span className="tgr-pulse-meter" />
                </div>
              ))}
            </div>
            <div className="tgr-pulse-k10 tgr-pulse-foot">&nbsp;</div>
          </div>
        </div>
      </section>
    );
  }

  const max = Math.max(0, ...REACTIONS.map((r) => reactions[r.id] || 0));
  const sent = REACTIONS.filter((r) => mine.includes(r.id)).length;

  return (
    <section className="tgr-pulse" aria-label="Reader reactions">
      <div className="tgr-pulse-inner">
        <div className="tgr-pulse-readout">
          <span className="tgr-pulse-k10">{'//'} Pulse: reads_logged</span>
          <div>
            <div className="tgr-pulse-num">{formatCount(visits)}</div>
            <div className="tgr-pulse-unit">Reads</div>
          </div>
        </div>
        <div>
          <div className="tgr-pulse-sig-head">
            <span className="tgr-pulse-k10 tgr-pulse-ask">
              {'//'} How did this land?
            </span>
            <span className="tgr-pulse-k10">Toggle to transmit</span>
          </div>
          <div className="tgr-pulse-cells" role="group" aria-label="Reactions">
            {REACTIONS.map((r) => {
              const count = reactions[r.id] || 0;
              const selected = mine.includes(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  className="tgr-pulse-cell"
                  aria-pressed={selected}
                  aria-label={reactionAriaLabel(r.label, count)}
                  disabled={Boolean(pending[r.id])}
                  onClick={() => toggle(r.id)}
                >
                  <span className="tgr-pulse-top">
                    <span className="tgr-pulse-emo" aria-hidden="true">
                      {r.emoji}
                    </span>
                    <span className="tgr-pulse-tx" aria-hidden="true">
                      TX
                    </span>
                  </span>
                  <span className="tgr-pulse-lbl" aria-hidden="true">
                    {r.label}
                  </span>
                  <span className="tgr-pulse-cnt" aria-hidden="true">
                    {formatCount(count)}
                  </span>
                  <span className="tgr-pulse-meter" aria-hidden="true">
                    <span
                      className="tgr-pulse-meter-fill"
                      style={{ width: `${meterWidth(count, max)}%` }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
          <div
            className={`tgr-pulse-k10 tgr-pulse-foot${sent ? ' tgr-pulse-foot-on' : ''}`}
            aria-live="polite"
          >
            {sent
              ? `// ${sent} ${sent === 1 ? 'signal' : 'signals'} transmitted. Toggle again to retract.`
              : '// No signal sent'}
          </div>
        </div>
      </div>
    </section>
  );
};

export default TerminalGreenPulse;

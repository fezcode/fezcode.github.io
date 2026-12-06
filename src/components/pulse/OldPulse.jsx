// Concept: a "transmission log" strip, not a card grid: an open band of the post
// hero's blueprint grid framed by cyan corner ticks, read top to bottom like
// three lines of terminal output (an RX header with the read count, a "> how
// did this land?" prompt, a status line). The reactions are bracketed inline
// tokens, [ emoji label count ], that wrap like words in a log line and latch
// emerald when sent, with no cells or share bars.
import React from 'react';
import {
  usePulseFromRoute,
  REACTIONS,
  formatCount,
} from '../../hooks/usePulse';

const EMOJI =
  "font-['Apple_Color_Emoji','Segoe_UI_Emoji','Noto_Color_Emoji',sans-serif] not-italic";

const reactionLabel = (label, n) =>
  `${label}, ${formatCount(n)} ${n === 1 ? 'reaction' : 'reactions'}`;

const Corner = ({ className }) => (
  <span
    aria-hidden="true"
    className={`absolute w-3 h-3 border-cyan-400 ${className}`}
  />
);

const TOKEN =
  'inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-sm leading-none';

const OldPulse = () => {
  const { status, visits, reactions, mine, pending, toggle } =
    usePulseFromRoute();

  if (status === 'off') return null;
  const loading = status === 'loading';
  const sent = mine.length;
  let statusLine = 'select to transmit, again to retract';
  if (loading) statusLine = 'opening channel';
  else if (sent) {
    statusLine = `${sent} ${sent === 1 ? 'signal' : 'signals'} sent from this terminal`;
  }

  return (
    <section
      aria-label="Reader reactions"
      aria-busy={loading || undefined}
      className="relative mt-16 px-4 sm:px-6 py-5 font-mono border-y border-cyan-900/60 bg-gray-900/40 bg-[linear-gradient(to_right,#4f4f4f1a_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f1a_1px,transparent_1px)] bg-[size:24px_24px]"
    >
      <Corner className="-top-px -left-px border-t-2 border-l-2" />
      <Corner className="-top-px -right-px border-t-2 border-r-2" />
      <Corner className="-bottom-px -left-px border-b-2 border-l-2" />
      <Corner className="-bottom-px -right-px border-b-2 border-r-2" />

      {/* Line 1: RX header + read count */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pb-3 mb-4 border-b border-dashed border-gray-800">
        <h2 className="m-0 flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-widest text-cyan-400">
          <span
            aria-hidden="true"
            className="inline-block w-2 h-2 rounded-sm bg-cyan-500"
          />
          RX <span className="text-cyan-700">{'//'}</span> Reader Signal
        </h2>
        <p className="m-0 flex items-baseline gap-2">
          {loading ? (
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-400 motion-safe:animate-pulse">
              Acquiring&hellip;
            </span>
          ) : (
            <span className="text-2xl font-bold leading-none text-emerald-400 tabular-nums">
              {formatCount(visits)}
            </span>
          )}
          <span className="text-[11px] uppercase tracking-[0.14em] text-gray-500">
            {visits === 1 && !loading ? 'read' : 'reads'}
          </span>
        </p>
      </div>

      {/* Line 2: prompt + tokens */}
      <p className="m-0 mb-3 text-sm text-gray-400">
        <span aria-hidden="true" className="text-cyan-500">
          &gt;{' '}
        </span>
        how did this land?
        <span
          aria-hidden="true"
          className="inline-block w-2 h-4 ml-1.5 align-[-2px] bg-cyan-400/80 motion-safe:animate-pulse"
        />
      </p>

      {loading ? (
        <ul className="list-none m-0 p-0 flex flex-wrap gap-2" aria-hidden="true">
          {REACTIONS.map((r) => (
            <li
              key={r.id}
              className={`${TOKEN} border-gray-800 bg-gray-900/70 text-gray-600`}
            >
              <span className="text-cyan-900">[</span>
              <i className={`${EMOJI} text-base grayscale opacity-30`}>
                {r.emoji}
              </i>
              <span className="w-12 h-2 rounded-sm bg-gray-800 motion-safe:animate-pulse" />
              <span className="text-cyan-900">]</span>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="list-none m-0 p-0 flex flex-wrap gap-2">
          {REACTIONS.map((r) => {
            const n = reactions[r.id] || 0;
            const on = mine.includes(r.id);
            return (
              <li key={r.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={reactionLabel(r.label, n)}
                  disabled={!!pending[r.id]}
                  onClick={() => toggle(r.id)}
                  className={`group ${TOKEN} cursor-pointer transition-colors duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 disabled:cursor-wait disabled:opacity-80 ${
                    on
                      ? 'border-emerald-500 bg-emerald-500/15 shadow-[inset_0_0_0_1px_#10B981] hover:bg-emerald-500/25'
                      : 'border-gray-800 bg-gray-900/70 hover:border-cyan-600 hover:bg-cyan-950/50'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={on ? 'text-emerald-500' : 'text-cyan-700'}
                  >
                    [
                  </span>
                  <i aria-hidden="true" className={`${EMOJI} text-base`}>
                    {r.emoji}
                  </i>
                  <span
                    className={`lowercase ${
                      on
                        ? 'text-emerald-300'
                        : 'text-gray-400 group-hover:text-cyan-300'
                    }`}
                  >
                    {r.label}
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      on
                        ? 'text-emerald-200'
                        : 'text-gray-100 group-hover:text-white'
                    }`}
                  >
                    {formatCount(n)}
                  </span>
                  <span
                    aria-hidden="true"
                    className={on ? 'text-emerald-500' : 'text-cyan-700'}
                  >
                    ]
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* Line 3: status */}
      <p className="m-0 mt-4 text-[11px] text-gray-500">
        <span aria-hidden="true" className="text-cyan-700">
          {'//'}{' '}
        </span>
        {statusLine}
        <span className="text-gray-600"> &middot; no names kept</span>
      </p>
    </section>
  );
};

export default OldPulse;

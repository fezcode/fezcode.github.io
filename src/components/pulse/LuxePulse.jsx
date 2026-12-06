// Luxe "Reader Register": an editorial colophon card in the Source Specimen
// anatomy. Left, the visit count set like a print edition mark; right, six
// round medallions on a hairline baseline. A given reaction turns to solid
// ink with a sienna ring.
import React from 'react';
import {
  usePulseFromRoute,
  REACTIONS,
  formatCount,
} from '../../hooks/usePulse';

const EMOJI =
  "font-['Apple_Color_Emoji','Segoe_UI_Emoji','Noto_Color_Emoji',sans-serif] not-italic";

// Short names so six medallions fit one row.
const SHORT = { think: 'Think' };

const reactionLabel = (label, n) =>
  `${label}, ${formatCount(n)} ${n === 1 ? 'reaction' : 'reactions'}`;

const Caption = ({ right }) => (
  <div className="flex justify-between items-center gap-4 px-6 py-3 bg-[#FAFAF8] border-b border-[#1A1A1A]/5 font-outfit text-[10px] font-semibold uppercase tracking-[0.2em] text-[#1A1A1A]/30">
    <span className="shrink-0">Reader Register</span>
    <span className="truncate min-w-0">{right}</span>
  </div>
);

const Prompt = () => (
  <p className="m-0 mb-6 font-playfairDisplay italic text-2xl leading-tight text-[#1A1A1A]">
    How did this land?
  </p>
);

const MEDALS =
  'relative list-none m-0 p-0 grid grid-cols-3 gap-y-6 sm:grid-cols-6 sm:gap-y-0';
const BASELINE =
  'hidden sm:block absolute left-0 right-0 top-7 h-px bg-[#1A1A1A]/[0.08]';

const LuxePulse = ({ title }) => {
  const { status, visits, reactions, mine, pending, toggle } =
    usePulseFromRoute();

  if (status === 'off') return null;
  const loading = status === 'loading';

  return (
    <section
      aria-label="Reader reactions"
      aria-busy={loading || undefined}
      className="mt-16 bg-white border border-[#1A1A1A]/10 shadow-[0_1px_2px_rgba(26,26,26,0.04)]"
    >
      <Caption right={loading ? 'Loading Entry…' : title} />

      <div className="grid grid-cols-1 md:grid-cols-[272px_1fr]">
        {/* Edition mark */}
        <div className="flex flex-col justify-center px-8 py-8 md:py-9 border-b md:border-b-0 md:border-r border-[#1A1A1A]/[0.08]">
          <span className="font-outfit text-[10px] font-medium uppercase tracking-[0.2em] text-[#1A1A1A]/40">
            Read
          </span>
          {loading ? (
            <>
              <span
                aria-hidden="true"
                className="block mt-3 w-[150px] h-[58px] bg-[#EBEBEB] motion-safe:animate-pulse"
              />
              <span
                aria-hidden="true"
                className="block mt-3.5 w-14 h-3.5 bg-[#EBEBEB] motion-safe:animate-pulse"
              />
            </>
          ) : (
            <>
              <span className="mt-2.5 font-playfairDisplay text-5xl sm:text-6xl leading-[0.9] tracking-[-0.01em] text-[#1A1A1A] tabular-nums">
                {formatCount(visits)}
              </span>
              <span className="mt-2.5 font-playfairDisplay italic text-lg text-[#1A1A1A]/60">
                {visits === 1 ? 'time' : 'times'}
              </span>
            </>
          )}
        </div>

        {/* Response */}
        <div className="px-6 sm:px-9 pt-7 pb-7">
          <Prompt />

          {loading ? (
            <ul className={MEDALS} aria-hidden="true">
              <li className={BASELINE} />
              {REACTIONS.map((r) => (
                <li key={r.id} className="relative flex flex-col items-center">
                  <span className="block w-14 h-14 rounded-full bg-white border border-[#EBEBEB] motion-safe:animate-pulse" />
                  <span className="block mt-3.5 w-[22px] h-3 bg-[#EBEBEB] motion-safe:animate-pulse" />
                  <span className="block mt-1.5 w-[34px] h-2 bg-[#EBEBEB] motion-safe:animate-pulse" />
                </li>
              ))}
            </ul>
          ) : (
            <ul className={MEDALS}>
              <li className={BASELINE} aria-hidden="true" />
              {REACTIONS.map((r) => {
                const n = reactions[r.id] || 0;
                const on = mine.includes(r.id);
                return (
                  <li key={r.id} className="relative">
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={reactionLabel(r.label, n)}
                      disabled={!!pending[r.id]}
                      onClick={() => toggle(r.id)}
                      className="group flex flex-col items-center w-full pb-1 bg-transparent border-0 cursor-pointer focus:outline-none disabled:cursor-wait"
                    >
                      <span
                        className={`grid place-items-center w-14 h-14 rounded-full border transition-[background-color,border-color,transform,box-shadow] duration-200 motion-reduce:transition-none motion-safe:group-hover:-translate-y-0.5 motion-safe:group-active:translate-y-0 motion-safe:group-active:scale-[0.97] group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-[#8D4004] group-disabled:opacity-80 ${
                          on
                            ? 'bg-[#1A1A1A] border-[#1A1A1A] shadow-[0_0_0_3px_#fff,0_0_0_4px_#8D4004] group-focus-visible:outline-offset-[7px]'
                            : 'bg-[#F5F5F0] border-[#1A1A1A]/[0.15] group-hover:border-[#1A1A1A] group-focus-visible:outline-offset-4'
                        }`}
                      >
                        <i
                          aria-hidden="true"
                          className={`${EMOJI} text-2xl leading-none`}
                        >
                          {r.emoji}
                        </i>
                      </span>
                      <span
                        className={`mt-3 font-outfit text-[15px] tabular-nums ${
                          on
                            ? 'text-[#8D4004] font-semibold'
                            : 'text-[#1A1A1A] font-medium'
                        }`}
                      >
                        {formatCount(n)}
                      </span>
                      <span
                        className={`mt-0.5 font-outfit text-[10px] uppercase tracking-[0.12em] whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none ${
                          on
                            ? 'text-[#8D4004]'
                            : 'text-[#1A1A1A]/40 group-hover:text-[#1A1A1A]/80'
                        }`}
                      >
                        {SHORT[r.id] || r.label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};

export default LuxePulse;

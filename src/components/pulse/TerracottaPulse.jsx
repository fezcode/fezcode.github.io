// Terracotta "// FIELD_RESPONSE": a ruled field-survey form on the bone paper,
// six numbered columns; a given reaction fills its column with terra ink. The
// read count lives in the INTEL_SPECIFICATIONS rail (TerracottaPulseReads).
//
// The view calls usePulseFromRoute() once and passes the result to both
// pieces as `pulse`, so the visit is counted once.
import React from 'react';
import { EyeIcon } from '@phosphor-icons/react';
import {
  usePulseFromRoute,
  REACTIONS,
  formatCount,
} from '../../hooks/usePulse';

const EMOJI =
  "font-['Apple_Color_Emoji','Segoe_UI_Emoji','Noto_Color_Emoji',sans-serif] not-italic";

// Short column names so six columns fit one row.
const SHORT = { laugh: 'Laugh', mindblown: 'Blown', think: 'Think' };

const reactionLabel = (label, n) =>
  `${label}, ${formatCount(n)} ${n === 1 ? 'reaction' : 'reactions'}`;

const FORM =
  'list-none m-0 p-0 grid grid-cols-3 sm:grid-cols-6 gap-px bg-[#1A161340] border border-[#1A161340]';
const COL =
  'flex flex-col justify-between w-full h-full min-h-[128px] px-3.5 pt-3 pb-3.5 text-left';
const COL_K =
  'font-mono text-[9.5px] uppercase tracking-[0.14em] whitespace-nowrap';

const ColKey = ({ index, name }) => (
  <>
    <span className="opacity-[0.55] mr-1.5">
      {String(index + 1).padStart(2, '0')}
    </span>
    {name}
  </>
);

const FieldForm = ({ pulse }) => {
  const { status, reactions, mine, pending, toggle } = pulse;
  if (status === 'off') return null;
  const loading = status === 'loading';
  const total = REACTIONS.reduce((sum, r) => sum + (reactions[r.id] || 0), 0);

  return (
    <section
      aria-label="Reader reactions"
      aria-busy={loading || undefined}
      className="mt-24 pt-10 border-t border-[#1A161320]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 mb-5">
        <div>
          <h2 className="m-0 mb-2.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#2E2620]/60">
            {'//'} Field_Response
          </h2>
          <p className="m-0 font-fraunces italic text-[30px] leading-[1.05] tracking-[-0.01em] text-[#1A1613]">
            How did this land?
          </p>
        </div>
        {loading ? (
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2E2620]/60 whitespace-nowrap motion-safe:animate-pulse">
            Loading...
          </span>
        ) : (
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2E2620]/60 whitespace-nowrap">
            <b className="font-bold text-[#1A1613]">{formatCount(total)}</b>{' '}
            {total === 1 ? 'response' : 'responses'} logged
          </span>
        )}
      </div>

      {loading ? (
        <ul className={FORM} aria-hidden="true">
          {REACTIONS.map((r, i) => (
            <li key={r.id} className="bg-[#F3ECE0]">
              <div className={`${COL} text-[#1A1613]`}>
                <span className={`${COL_K} text-[#2E2620]/60`}>
                  <ColKey index={i} name={SHORT[r.id] || r.label} />
                </span>
                <i
                  className={`${EMOJI} block text-[28px] leading-none mt-3 mb-2.5 opacity-25 grayscale`}
                >
                  {r.emoji}
                </i>
                <span className="font-mono text-2xl font-bold leading-none text-[#2E2620]/30 motion-safe:animate-pulse">
                  ··
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ul className={FORM}>
          {REACTIONS.map((r, i) => {
            const n = reactions[r.id] || 0;
            const on = mine.includes(r.id);
            return (
              <li key={r.id} className="bg-[#F3ECE0]">
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={reactionLabel(r.label, n)}
                  disabled={!!pending[r.id]}
                  onClick={() => toggle(r.id)}
                  className={`group ${COL} cursor-pointer border-0 transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-dashed focus-visible:outline-2 focus-visible:[outline-color:currentColor] focus-visible:[outline-offset:-7px] disabled:cursor-wait ${
                    on
                      ? 'bg-[#C2410C] text-[#F3ECE0] shadow-[inset_0_-4px_0_#9A3412] hover:bg-[#9A3412]'
                      : 'bg-[#F3ECE0] text-[#1A1613] hover:bg-[#1A1613] hover:text-[#F3ECE0] active:bg-[#2E2620]'
                  }`}
                >
                  <span
                    className={`${COL_K} ${
                      on
                        ? 'text-[#F3ECE0]/80'
                        : 'text-[#2E2620]/60 group-hover:text-[#F3ECE0]/[0.65]'
                    }`}
                  >
                    <ColKey index={i} name={SHORT[r.id] || r.label} />
                  </span>
                  <i
                    aria-hidden="true"
                    className={`${EMOJI} block text-[28px] leading-none mt-3 mb-2.5`}
                  >
                    {r.emoji}
                  </i>
                  <span className="font-mono text-2xl font-bold leading-none tabular-nums">
                    {formatCount(n)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {!loading && (
        <div className="mt-2.5 flex flex-wrap justify-between gap-x-6 gap-y-1 font-mono text-[9px] uppercase tracking-[0.14em] text-[#2E2620]/50">
          <span>Mark any. Mark again to clear.</span>
          <span>No names kept</span>
        </div>
      )}
    </section>
  );
};

const SelfFetchingForm = () => {
  const pulse = usePulseFromRoute();
  return <FieldForm pulse={pulse} />;
};

// The form. Pass `pulse` (from usePulseFromRoute) when the reads entry is
// also on the page; without it the form fetches for itself.
const TerracottaPulse = ({ pulse }) =>
  pulse ? <FieldForm pulse={pulse} /> : <SelfFetchingForm />;

// The "Reads" entry for the INTEL_SPECIFICATIONS rail, styled like the
// view's SpecItem. Disappears when the service is off.
export const TerracottaPulseReads = ({ pulse }) => {
  if (!pulse || pulse.status === 'off') return null;
  const loading = pulse.status === 'loading';
  return (
    <div className="flex flex-col gap-1">
      <span className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-widest text-[#2E2620]/60">
        <EyeIcon size={14} /> Reads
      </span>
      {loading ? (
        <span className="font-mono text-sm uppercase text-[#2E2620]/[0.35] motion-safe:animate-pulse">
          <span aria-hidden="true">&mdash;</span>
          <span className="sr-only">Loading</span>
        </span>
      ) : (
        <span className="font-mono text-sm uppercase text-[#1A1613] tabular-nums">
          {formatCount(pulse.visits)}
        </span>
      )}
    </div>
  );
};

export default TerracottaPulse;

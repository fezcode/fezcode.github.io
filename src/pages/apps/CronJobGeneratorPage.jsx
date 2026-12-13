import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CopySimpleIcon,
  CheckIcon,
  CalendarIcon,
  ClockIcon,
  ArrowCounterClockwiseIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import { useToast } from '../../hooks/useToast';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './CronJobGenerator.css';

const MONTH_NAMES = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MONTH_SHORT = [
  '',
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const DOW_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const DOW_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const MONTH_ALIASES = {
  JAN: 1,
  FEB: 2,
  MAR: 3,
  APR: 4,
  MAY: 5,
  JUN: 6,
  JUL: 7,
  AUG: 8,
  SEP: 9,
  OCT: 10,
  NOV: 11,
  DEC: 12,
};

const DOW_ALIASES = {
  SUN: 0,
  MON: 1,
  TUE: 2,
  WED: 3,
  THU: 4,
  FRI: 5,
  SAT: 6,
};

const PRESETS = [
  { label: 'Every minute', expr: '* * * * *', parts: ['*', '*', '*', '*', '*'] },
  { label: 'Every 5 min', expr: '*/5 * * * *', parts: ['*/5', '*', '*', '*', '*'] },
  { label: 'Every 15 min', expr: '*/15 * * * *', parts: ['*/15', '*', '*', '*', '*'] },
  { label: 'Hourly', expr: '0 * * * *', parts: ['0', '*', '*', '*', '*'] },
  { label: 'Daily (midnight)', expr: '0 0 * * *', parts: ['0', '0', '*', '*', '*'] },
  { label: 'Daily (9 AM)', expr: '0 9 * * *', parts: ['0', '9', '*', '*', '*'] },
  { label: 'Weekdays (9 AM)', expr: '0 9 * * 1-5', parts: ['0', '9', '*', '*', '1-5'] },
  { label: 'Weekly (Sun)', expr: '0 0 * * 0', parts: ['0', '0', '*', '*', '0'] },
  { label: 'Monthly (1st)', expr: '0 0 1 * *', parts: ['0', '0', '1', '*', '*'] },
];

function parseAtom(token, min, max, aliases, allowSevenAsZero) {
  const upper = token.trim().toUpperCase();
  if (!upper) return null;
  if (aliases && Object.prototype.hasOwnProperty.call(aliases, upper)) {
    return aliases[upper];
  }
  if (!/^\d+$/.test(upper)) return null;
  const num = Number(upper);
  if (allowSevenAsZero && num === 7) return 7;
  if (num < min || num > max) return null;
  return num;
}

function parseCronField(rawExpr, { min, max, aliases, allowSevenAsZero }) {
  const expr = rawExpr.trim();
  if (!expr) {
    return { valid: false, error: 'Field cannot be empty.' };
  }

  const values = new Set();
  const segments = expr.split(',');

  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i].trim();
    if (!seg) {
      return { valid: false, error: 'Remove extra commas.' };
    }

    const slashParts = seg.split('/');
    if (slashParts.length > 2) {
      return { valid: false, error: `Invalid step syntax "${seg}".` };
    }

    const base = slashParts[0].trim();
    let step = 1;
    if (slashParts.length === 2) {
      const stepStr = slashParts[1].trim();
      if (!/^\d+$/.test(stepStr)) {
        return { valid: false, error: `Step must be a positive number.` };
      }
      step = Number(stepStr);
      if (step < 1 || step > max - min + 1) {
        return {
          valid: false,
          error: `Step must be between 1 and ${max - min + 1}.`,
        };
      }
    }

    if (base === '*') {
      for (let v = min; v <= max; v += step) {
        values.add(v);
      }
    } else if (base.includes('-')) {
      const bounds = base.split('-');
      if (bounds.length !== 2) {
        return { valid: false, error: `Invalid range "${base}".` };
      }
      const start = parseAtom(bounds[0], min, max, aliases, allowSevenAsZero);
      const end = parseAtom(bounds[1], min, max, aliases, allowSevenAsZero);
      if (start === null || end === null) {
        return {
          valid: false,
          error: `Values must be between ${min} and ${max}.`,
        };
      }
      const normalizedStart = allowSevenAsZero && start === 7 ? 0 : start;
      if (normalizedStart > end) {
        return { valid: false, error: `Range start exceeds end in "${base}".` };
      }
      for (let v = normalizedStart; v <= end; v += step) {
        values.add(allowSevenAsZero && v === 7 ? 0 : v);
      }
    } else {
      const single = parseAtom(base, min, max, aliases, allowSevenAsZero);
      if (single === null) {
        return {
          valid: false,
          error: `Use ${min}–${max}, *, ranges, or steps.`,
        };
      }
      const norm = allowSevenAsZero && single === 7 ? 0 : single;
      if (slashParts.length === 2) {
        for (let v = norm; v <= max; v += step) {
          values.add(v);
        }
      } else {
        values.add(norm);
      }
    }
  }

  return {
    valid: true,
    values,
    isWildcard: expr === '*',
    expr,
  };
}

function ordinal(n) {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function formatClock(hourNum, minNum) {
  const paddedMin = String(minNum).padStart(2, '0');
  if (hourNum === 0 && minNum === 0) return 'midnight (12:00 AM)';
  if (hourNum === 12 && minNum === 0) return 'noon (12:00 PM)';
  const period = hourNum >= 12 ? 'PM' : 'AM';
  const h12 = hourNum % 12 === 0 ? 12 : hourNum % 12;
  return `${h12}:${paddedMin} ${period}`;
}

function joinNatural(items) {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function describeFieldList(expr, parsed, formatter) {
  if (/^\*\/(\d+)$/.test(expr)) {
    return null;
  }
  if (/^([A-Za-z0-9]+)-([A-Za-z0-9]+)$/.test(expr)) {
    const sorted = Array.from(parsed.values).sort((a, b) => a - b);
    if (sorted.length >= 2) {
      return `${formatter(sorted[0])} through ${formatter(sorted[sorted.length - 1])}`;
    }
  }
  const sorted = Array.from(parsed.values).sort((a, b) => a - b);
  return joinNatural(sorted.map(formatter));
}

function describeCronSchedule(fields) {
  const { minute, hour, dayOfMonth, month, dayOfWeek } = fields;
  const minExpr = minute.expr;
  const hrExpr = hour.expr;
  const domExpr = dayOfMonth.expr;
  const monExpr = month.expr;
  const dowExpr = dayOfWeek.expr;

  const isSingleMin = minute.values.size === 1;
  const isSingleHr = hour.values.size === 1;

  // Time portion
  let timePart = '';
  if (minExpr === '*' && hrExpr === '*') {
    timePart = 'Every minute';
  } else if (/^\*\/(\d+)$/.test(minExpr) && hrExpr === '*') {
    const step = Number(minExpr.split('/')[1]);
    timePart = step === 1 ? 'Every minute' : `Every ${step} minutes`;
  } else if (isSingleMin && hrExpr === '*') {
    const m = Array.from(minute.values)[0];
    timePart = m === 0 ? 'Every hour, on the hour' : `Every hour at minute ${m}`;
  } else if (isSingleMin && /^\*\/(\d+)$/.test(hrExpr)) {
    const step = Number(hrExpr.split('/')[1]);
    const m = Array.from(minute.values)[0];
    const hrText = step === 1 ? 'Every hour' : `Every ${step} hours`;
    timePart = m === 0 ? `${hrText}, on the hour` : `${hrText} at minute ${m}`;
  } else if (isSingleMin && isSingleHr) {
    const m = Array.from(minute.values)[0];
    const h = Array.from(hour.values)[0];
    timePart = `At ${formatClock(h, m)}`;
  } else {
    let minDesc = '';
    if (minExpr === '*') minDesc = 'Every minute';
    else if (/^\*\/(\d+)$/.test(minExpr))
      minDesc = `Every ${minExpr.split('/')[1]} minutes`;
    else minDesc = `At minute ${describeFieldList(minExpr, minute, String)}`;

    let hrDesc = '';
    if (hrExpr === '*') hrDesc = '';
    else if (/^\*\/(\d+)$/.test(hrExpr))
      hrDesc = `every ${hrExpr.split('/')[1]} hours`;
    else if (isSingleHr) {
      const h = Array.from(hour.values)[0];
      hrDesc = `during the ${formatClock(h, 0).replace(':00', '')} hour`;
    } else {
      hrDesc = `past hours ${describeFieldList(hrExpr, hour, String)}`;
    }

    timePart = hrDesc ? `${minDesc}, ${hrDesc}` : minDesc;
  }

  // Day & Month portions
  const extras = [];

  if (domExpr !== '*') {
    if (/^\*\/(\d+)$/.test(domExpr)) {
      extras.push(`every ${domExpr.split('/')[1]} days`);
    } else if (dayOfMonth.values.size === 1) {
      const d = Array.from(dayOfMonth.values)[0];
      extras.push(`on the ${ordinal(d)} of the month`);
    } else {
      extras.push(
        `on days ${describeFieldList(domExpr, dayOfMonth, String)} of the month`,
      );
    }
  }

  if (dowExpr !== '*') {
    if (dowExpr === '1-5') {
      extras.push('Monday through Friday');
    } else if (dowExpr === '0,6' || dowExpr === '6,0') {
      extras.push('on weekends');
    } else if (/^\*\/(\d+)$/.test(dowExpr)) {
      extras.push(`every ${dowExpr.split('/')[1]} days of the week`);
    } else {
      const dowDesc = describeFieldList(dowExpr, dayOfWeek, (d) => DOW_NAMES[d]);
      extras.push(
        dayOfWeek.values.size === 1 ? `only on ${dowDesc}` : `on ${dowDesc}`,
      );
    }
  }

  if (monExpr !== '*') {
    if (/^\*\/(\d+)$/.test(monExpr)) {
      extras.push(`every ${monExpr.split('/')[1]} months`);
    } else {
      const monDesc = describeFieldList(monExpr, month, (m) => MONTH_NAMES[m]);
      extras.push(`in ${monDesc}`);
    }
  }

  if (extras.length === 0) {
    if (isSingleMin && isSingleHr) {
      return `Every day ${timePart.charAt(0).toLowerCase()}${timePart.slice(1)}`;
    }
    return timePart;
  }

  return `${timePart}, ${extras.join(', ')}`;
}

function computeNextRuns(fields, count = 5, fromDate = new Date()) {
  const { minute, hour, dayOfMonth, month, dayOfWeek } = fields;
  const results = [];
  const cursor = new Date(fromDate.getTime());
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);

  const maxYear = fromDate.getFullYear() + 8;
  let guard = 0;

  while (results.length < count && cursor.getFullYear() <= maxYear && guard < 20000) {
    guard += 1;

    const currentMonth = cursor.getMonth() + 1;
    if (!month.values.has(currentMonth)) {
      cursor.setMonth(cursor.getMonth() + 1, 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }

    const domMatch = dayOfMonth.values.has(cursor.getDate());
    const dowMatch = dayOfWeek.values.has(cursor.getDay());
    let dayMatches;
    if (dayOfMonth.isWildcard && dayOfWeek.isWildcard) {
      dayMatches = true;
    } else if (dayOfMonth.isWildcard) {
      dayMatches = dowMatch;
    } else if (dayOfWeek.isWildcard) {
      dayMatches = domMatch;
    } else {
      dayMatches = domMatch || dowMatch;
    }

    if (!dayMatches) {
      cursor.setDate(cursor.getDate() + 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }

    if (!hour.values.has(cursor.getHours())) {
      cursor.setHours(cursor.getHours() + 1, 0, 0, 0);
      continue;
    }

    if (!minute.values.has(cursor.getMinutes())) {
      cursor.setMinutes(cursor.getMinutes() + 1, 0, 0);
      continue;
    }

    results.push(new Date(cursor.getTime()));
    cursor.setMinutes(cursor.getMinutes() + 1, 0, 0);
  }

  return results;
}

function formatRelative(targetDate, nowDate) {
  const diffMin = Math.max(
    1,
    Math.round((targetDate.getTime() - nowDate.getTime()) / 60000),
  );
  if (diffMin < 60) return `in ${diffMin} min`;
  const hours = Math.floor(diffMin / 60);
  const remMin = diffMin % 60;
  if (hours < 24) {
    return remMin > 0 ? `in ${hours}h ${remMin}m` : `in ${hours} hr`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  if (days < 30) {
    return remHours > 0 ? `in ${days}d ${remHours}h` : `in ${days}d`;
  }
  const months = Math.round(days / 30);
  return `in ~${months} mo`;
}

function formatRunDisplay(date) {
  return date.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatRunIsoLocal(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const CronJobGeneratorPage = () => {
  const { addToast } = useToast();

  const [minute, setMinute] = useState('*');
  const [hour, setHour] = useState('*');
  const [dayOfMonth, setDayOfMonth] = useState('*');
  const [month, setMonth] = useState('*');
  const [dayOfWeek, setDayOfWeek] = useState('*');

  const [activeField, setActiveField] = useState(null);
  const [copied, setCopied] = useState(false);
  const [nowTick, setNowTick] = useState(() => new Date());

  const inputRefs = useRef({});

  // Keep relative run timestamps fresh
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowTick(new Date());
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const generatedCron = `${minute.trim() || '*'} ${hour.trim() || '*'} ${dayOfMonth.trim() || '*'} ${month.trim() || '*'} ${dayOfWeek.trim() || '*'}`;

  const parsed = useMemo(() => {
    const pMin = parseCronField(minute, { min: 0, max: 59 });
    const pHr = parseCronField(hour, { min: 0, max: 23 });
    const pDom = parseCronField(dayOfMonth, { min: 1, max: 31 });
    const pMon = parseCronField(month, {
      min: 1,
      max: 12,
      aliases: MONTH_ALIASES,
    });
    const pDow = parseCronField(dayOfWeek, {
      min: 0,
      max: 6,
      aliases: DOW_ALIASES,
      allowSevenAsZero: true,
    });

    const allValid =
      pMin.valid && pHr.valid && pDom.valid && pMon.valid && pDow.valid;

    return {
      allValid,
      minute: pMin,
      hour: pHr,
      dayOfMonth: pDom,
      month: pMon,
      dayOfWeek: pDow,
    };
  }, [minute, hour, dayOfMonth, month, dayOfWeek]);

  const humanDescription = useMemo(() => {
    if (!parsed.allValid) {
      return 'Check the highlighted field below to fix the cron expression.';
    }
    return describeCronSchedule(parsed);
  }, [parsed]);

  const nextRuns = useMemo(() => {
    if (!parsed.allValid) return [];
    return computeNextRuns(parsed, 5, nowTick);
  }, [parsed, nowTick]);

  const timeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local time';
    } catch {
      return 'Local time';
    }
  }, []);

  const applyPreset = (parts) => {
    const [m, h, dom, mon, dow] = parts;
    setMinute(m);
    setHour(h);
    setDayOfMonth(dom);
    setMonth(mon);
    setDayOfWeek(dow);
    setNowTick(new Date());
  };

  const resetAll = () => {
    applyPreset(['*', '*', '*', '*', '*']);
  };

  const copyCron = () => {
    navigator.clipboard.writeText(generatedCron).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
      addToast({
        title: 'Copied',
        message: `Copied "${generatedCron}" to clipboard.`,
        duration: 2000,
      });
    });
  };

  const focusField = (key) => {
    setActiveField(key);
    const el = inputRefs.current[key];
    if (el) {
      el.focus();
      el.select();
    }
  };

  const fieldDefs = useMemo(
    () => [
      {
        key: 'minute',
        label: 'Minute',
        short: 'min',
        range: '0–59',
        value: minute,
        setter: setMinute,
        parsed: parsed.minute,
        chips: ['*', '0', '30', '*/5', '*/15', '0,30'],
        options: [
          { label: 'Every minute (*)', value: '*' },
          ...Array.from({ length: 60 }, (_, i) => ({
            label: `Minute ${String(i).padStart(2, '0')}`,
            value: String(i),
          })),
        ],
      },
      {
        key: 'hour',
        label: 'Hour',
        short: 'hour',
        range: '0–23',
        value: hour,
        setter: setHour,
        parsed: parsed.hour,
        chips: ['*', '0', '9', '12', '18', '*/2', '9-17'],
        options: [
          { label: 'Every hour (*)', value: '*' },
          ...Array.from({ length: 24 }, (_, i) => ({
            label: `${String(i).padStart(2, '0')}:00 (${formatClock(i, 0)})`,
            value: String(i),
          })),
        ],
      },
      {
        key: 'dayOfMonth',
        label: 'Day of month',
        short: 'day',
        range: '1–31',
        value: dayOfMonth,
        setter: setDayOfMonth,
        parsed: parsed.dayOfMonth,
        chips: ['*', '1', '15', '1,15', '*/2'],
        options: [
          { label: 'Every day (*)', value: '*' },
          ...Array.from({ length: 31 }, (_, i) => ({
            label: `Day ${i + 1}`,
            value: String(i + 1),
          })),
        ],
      },
      {
        key: 'month',
        label: 'Month',
        short: 'month',
        range: '1–12',
        value: month,
        setter: setMonth,
        parsed: parsed.month,
        chips: ['*', '1', '6', '12', '*/3'],
        options: [
          { label: 'Every month (*)', value: '*' },
          ...MONTH_SHORT.slice(1).map((name, i) => ({
            label: `${i + 1} · ${name}`,
            value: String(i + 1),
          })),
        ],
      },
      {
        key: 'dayOfWeek',
        label: 'Day of week',
        short: 'weekday',
        range: '0–6 (Sun–Sat)',
        value: dayOfWeek,
        setter: setDayOfWeek,
        parsed: parsed.dayOfWeek,
        chips: ['*', '1-5', '0,6', '1', '5', '0'],
        options: [
          { label: 'Every weekday (*)', value: '*' },
          ...DOW_SHORT.map((name, i) => ({
            label: `${i} · ${name}`,
            value: String(i),
          })),
        ],
      },
    ],
    [minute, hour, dayOfMonth, month, dayOfWeek, parsed],
  );

  return (
    <StudioSurface>
      <Seo
        title="CRON Generator | Fezcodex"
        description="Build cron expressions visually with plain-English schedule previews, live next-run timestamps, and common presets."
        keywords={[
          'Fezcodex',
          'cron job',
          'cron generator',
          'cron schedule preview',
          'scheduler',
          'automation',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DEVELOPER · SCHEDULING</p>
            <h1 className="std-title">Cron job generator</h1>
            <p className="std-intro">
              Compose standard 5-field cron schedules with a plain-English
              preview, common presets, and live upcoming execution timestamps in
              your local timezone.
            </p>
          </div>
        </header>

        <section
          className="sapp-stage std-flow cron-stage"
          aria-labelledby="cron-stage-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="cron-stage-title" className="sapp-sr">
            Cron expression preview
          </h2>

          <div className="cron-stage-top">
            <span
              className={`sapp-chip ${parsed.allValid ? 'sapp-chip-sage' : 'sapp-chip-terra'}`}
            >
              {parsed.allValid ? (
                <>
                  <ClockIcon weight="fill" size={14} aria-hidden="true" />
                  Valid 5-field cron
                </>
              ) : (
                <>
                  <WarningCircleIcon
                    weight="fill"
                    size={14}
                    aria-hidden="true"
                  />
                  Syntax needs attention
                </>
              )}
            </span>
            <span className="sapp-chip sapp-chip-neutral">{timeZone}</span>
          </div>

          <div className="cron-display-box">
            <div className="cron-tokens" role="group" aria-label="Cron fields">
              {fieldDefs.map((field) => (
                <button
                  key={field.key}
                  type="button"
                  className={`cron-token${activeField === field.key ? ' is-active' : ''}${!field.parsed.valid ? ' is-invalid' : ''}`}
                  onClick={() => focusField(field.key)}
                >
                  <span className="cron-token-val">
                    {field.value.trim() || '·'}
                  </span>
                  <span className="cron-token-label">{field.short}</span>
                </button>
              ))}
            </div>

            <div className="cron-summary-row">
              <p
                className={`cron-human${parsed.allValid ? '' : ' is-error'}`}
                aria-live="polite"
              >
                {humanDescription}
              </p>

              <div className="cron-stage-actions">
                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={copyCron}
                  disabled={!parsed.allValid}
                >
                  {copied ? (
                    <>
                      <CheckIcon weight="bold" size={18} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <CopySimpleIcon
                        weight="bold"
                        size={18}
                        aria-hidden="true"
                      />
                      Copy cron
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="sapp-btn-glass"
                  onClick={resetAll}
                >
                  <ArrowCounterClockwiseIcon
                    weight="bold"
                    size={17}
                    aria-hidden="true"
                  />
                  Reset
                </button>
              </div>
            </div>
          </div>

          <div
            className="cron-presets-bar"
            role="group"
            aria-label="Common schedule presets"
          >
            <span className="cron-presets-label">Presets:</span>
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="sapp-pill"
                aria-pressed={generatedCron === preset.expr}
                onClick={() => applyPreset(preset.parts)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </section>

        <div className="sapp-grid">
          <section className="sapp-card" aria-labelledby="cron-builder-title">
            <div className="sapp-card-head">
              <h2 id="cron-builder-title">Schedule fields</h2>
              <span className="sapp-chip sapp-chip-neutral">
                Supports *, /, -, and ,
              </span>
            </div>

            <div className="cron-fields">
              {fieldDefs.map((field) => {
                const isSelectExact = field.options.some(
                  (opt) => opt.value === field.value.trim(),
                );
                return (
                  <div
                    key={field.key}
                    className={`cron-field-card${activeField === field.key ? ' is-active' : ''}${!field.parsed.valid ? ' is-invalid' : ''}`}
                  >
                    <div className="cron-field-head">
                      <label
                        htmlFor={`cron-input-${field.key}`}
                        className="cron-field-title"
                      >
                        {field.label}
                      </label>
                      <span className="cron-field-range">{field.range}</span>
                    </div>

                    <div className="cron-field-controls">
                      <input
                        id={`cron-input-${field.key}`}
                        ref={(el) => {
                          inputRefs.current[field.key] = el;
                        }}
                        type="text"
                        className="sapp-input is-mono"
                        value={field.value}
                        onFocus={() => setActiveField(field.key)}
                        onBlur={() =>
                          setActiveField((cur) =>
                            cur === field.key ? null : cur,
                          )
                        }
                        onChange={(e) => field.setter(e.target.value)}
                        aria-invalid={!field.parsed.valid}
                        spellCheck={false}
                      />

                      <select
                        aria-label={`Choose ${field.label}`}
                        className="sapp-select"
                        value={isSelectExact ? field.value.trim() : '__custom__'}
                        onChange={(e) => {
                          if (e.target.value !== '__custom__') {
                            field.setter(e.target.value);
                          }
                        }}
                      >
                        {!isSelectExact && (
                          <option value="__custom__">
                            Custom ({field.value.trim() || 'empty'})
                          </option>
                        )}
                        {field.options.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="cron-field-chips">
                      {field.chips.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          className="cron-field-chip"
                          aria-pressed={field.value.trim() === chip}
                          onClick={() => field.setter(chip)}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>

                    {!field.parsed.valid && (
                      <p className="cron-field-err" role="alert">
                        {field.parsed.error}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="cron-runs-title">
              <div className="sapp-card-head">
                <h2 id="cron-runs-title">Next 5 runs</h2>
                <span className="sapp-chip sapp-chip-sage">
                  <CalendarIcon weight="fill" size={14} aria-hidden="true" />
                  Live
                </span>
              </div>

              {!parsed.allValid ? (
                <div className="sapp-error">
                  Fix the syntax error in your cron fields to compute upcoming
                  run times.
                </div>
              ) : nextRuns.length === 0 ? (
                <div className="sapp-error">
                  No matching dates found within the next 8 years. Check for
                  impossible calendar combinations such as February 31.
                </div>
              ) : (
                <ol className="cron-runs" aria-live="polite">
                  {nextRuns.map((runDate, idx) => (
                    <li key={runDate.toISOString()} className="cron-run-item">
                      <div className="cron-run-left">
                        <span className="cron-run-num">{idx + 1}</span>
                        <div>
                          <p className="cron-run-date">
                            {formatRunDisplay(runDate)}
                          </p>
                          <p className="cron-run-iso">
                            {formatRunIsoLocal(runDate)}
                          </p>
                        </div>
                      </div>
                      <span className="sapp-chip sapp-chip-neutral cron-run-rel">
                        {formatRelative(runDate, nowTick)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section className="sapp-card" aria-labelledby="cron-ref-title">
              <h2 id="cron-ref-title">Quick syntax guide</h2>
              <dl className="cron-syntax-table">
                <dt>*</dt>
                <dd>Any value (matches every tick in the field)</dd>
                <dt>*/n</dt>
                <dd>Step interval — e.g., */15 runs every 15 minutes</dd>
                <dt>a-b</dt>
                <dd>Inclusive range — e.g., 1-5 for Monday to Friday</dd>
                <dt>a,b</dt>
                <dd>List of specific values — e.g., 0,30 or 1,15</dd>
              </dl>
              <p
                className="std-muted"
                style={{ margin: 0, fontSize: '0.85rem' }}
              >
                When both day-of-month and day-of-week are set, standard Vixie
                cron runs when either condition matches.
              </p>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default CronJobGeneratorPage;

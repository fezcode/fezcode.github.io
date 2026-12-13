import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CalendarBlankIcon,
  CheckIcon,
  CopySimpleIcon,
  PlanetIcon,
  SortAscendingIcon,
  SortDescendingIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './GalacticAge.css';

const EARTH_YEAR_DAYS = 365.2425;
const MS_PER_DAY = 86_400_000;

const WORLDS = [
  {
    name: 'Mercury',
    period: 0.2408467,
    kind: 'solar',
    tag: 'Inner planet',
    tone: 'terra',
    gradient: 'radial-gradient(circle at 32% 30%, #d8cfc3, #9f9385 68%, #6c6258)',
    fact: 'Completes a full lap around the Sun in just 88 Earth days.',
  },
  {
    name: 'Venus',
    period: 0.61519726,
    kind: 'solar',
    tag: 'Inner planet',
    tone: 'brass',
    gradient: 'radial-gradient(circle at 32% 30%, #f3d79d, #d8a656 66%, #9d6d2d)',
    fact: 'Spins backwards so slowly that one Venusian day outlasts its year.',
  },
  {
    name: 'Mars',
    period: 1.8808158,
    kind: 'solar',
    tag: 'Inner planet',
    tone: 'terra',
    gradient: 'radial-gradient(circle at 32% 30%, #e49374, #c96442 64%, #8a3d22)',
    fact: 'A Martian year stretches across 687 Earth days — nearly two Earth years.',
  },
  {
    name: 'Jupiter',
    period: 11.862615,
    kind: 'solar',
    tag: 'Gas giant',
    tone: 'brass',
    gradient:
      'linear-gradient(155deg, #e7c99f 10%, #c98c5c 38%, #efe0c6 55%, #b87446 78%, #8f5634)',
    fact: 'The largest planet takes nearly 12 Earth years to orbit the Sun once.',
  },
  {
    name: 'Saturn',
    period: 29.447498,
    kind: 'solar',
    tag: 'Gas giant',
    tone: 'brass',
    hasRing: true,
    gradient: 'radial-gradient(circle at 32% 30%, #f2e1b8, #d8b571 65%, #9f7c3c)',
    fact: 'Your first Saturn return arrives just before turning 30 on Earth.',
  },
  {
    name: 'Uranus',
    period: 84.016846,
    kind: 'solar',
    tag: 'Ice giant',
    tone: 'sage',
    gradient: 'radial-gradient(circle at 32% 30%, #d5ece5, #89b9ad 65%, #538176)',
    fact: 'Orbits on its side; a single Uranian year spans a full human lifetime.',
  },
  {
    name: 'Neptune',
    period: 164.79132,
    kind: 'solar',
    tag: 'Ice giant',
    tone: 'sage',
    gradient: 'radial-gradient(circle at 32% 30%, #99bed6, #4b789d 64%, #2c4d6b)',
    fact: 'Only completed its first full orbit since discovery in 2011.',
  },
  {
    name: 'Pluto',
    period: 248.0,
    kind: 'solar',
    tag: 'Dwarf planet',
    tone: 'neutral',
    gradient: 'radial-gradient(circle at 32% 30%, #dfd5c8, #b29f8d 66%, #776659)',
    fact: 'Follows a wide elliptical path taking 248 Earth years per orbit.',
  },
  {
    name: 'Canine',
    period: 1 / 7,
    kind: 'bonus',
    tag: 'Dog years',
    tone: 'terra',
    gradient: 'radial-gradient(circle at 32% 30%, #e7c4a0, #be8553 66%, #7d4f28)',
    fact: 'Classic 7-to-1 companion scale where seven cycles pass each Earth year.',
  },
  {
    name: 'LotR Elf',
    period: 100,
    kind: 'bonus',
    tag: 'Mythic',
    tone: 'sage',
    gradient: 'radial-gradient(circle at 32% 30%, #dcebe1, #69a082 65%, #2f6148)',
    fact: 'Century-long elven coming-of-age rhythm — one cycle per hundred Earth years.',
  },
];

const AGE_PRESETS = [18, 25, 30, 40, 50, 65];

function formatDefaultBirthday() {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 25);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTargetDate(date) {
  if (!date || Number.isNaN(date.getTime())) return '—';
  const year = date.getFullYear();
  if (year > 9999 || year < 1900) return `Year ${year}`;
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatDurationDays(days) {
  if (!Number.isFinite(days) || days < 0) return '—';
  if (days === 0) return 'Today!';
  if (days === 1) return '1 Earth day';
  if (days < 730) return `${days.toLocaleString()} Earth days`;
  const years = days / EARTH_YEAR_DAYS;
  return `${years.toFixed(1)} Earth yrs (${days.toLocaleString()} d)`;
}

function formatOrbitLength(period) {
  const days = period * EARTH_YEAR_DAYS;
  if (days < 365) {
    return `${Math.round(days)} Earth days`;
  }
  return `${period < 10 ? period.toFixed(2) : Math.round(period)} Earth yrs`;
}

const GalacticAgePage = () => {
  const { addToast } = useToast();

  const [inputMode, setInputMode] = useState('birthday'); // 'birthday' | 'age'
  const [birthday, setBirthday] = useState(formatDefaultBirthday);
  const [earthAgeInput, setEarthAgeInput] = useState('25');
  const [sortBy, setSortBy] = useState('orbit-asc'); // 'orbit-asc' | 'orbit-desc' | 'next-bday'
  const [scope, setScope] = useState('all'); // 'solar' | 'all'
  const [copied, setCopied] = useState(false);

  const nowMs = useMemo(() => Date.now(), []);
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const baseline = useMemo(() => {
    if (inputMode === 'birthday') {
      if (!birthday) return { valid: false, years: 0, daysLived: 0, birthMs: null };
      const parsed = new Date(`${birthday}T00:00:00`);
      if (Number.isNaN(parsed.getTime())) {
        return { valid: false, years: 0, daysLived: 0, birthMs: null };
      }
      const diffMs = nowMs - parsed.getTime();
      if (diffMs < 0) {
        return {
          valid: false,
          future: true,
          years: 0,
          daysLived: 0,
          birthMs: null,
        };
      }
      const daysLived = diffMs / MS_PER_DAY;
      return {
        valid: true,
        years: daysLived / EARTH_YEAR_DAYS,
        daysLived,
        birthMs: parsed.getTime(),
      };
    }

    const parsedAge = parseFloat(earthAgeInput);
    if (Number.isNaN(parsedAge) || parsedAge < 0) {
      return { valid: false, years: 0, daysLived: 0, birthMs: null };
    }
    const daysLived = parsedAge * EARTH_YEAR_DAYS;
    return {
      valid: true,
      years: parsedAge,
      daysLived,
      birthMs: nowMs - daysLived * MS_PER_DAY,
    };
  }, [inputMode, birthday, earthAgeInput, nowMs]);

  const computedWorlds = useMemo(() => {
    const filtered =
      scope === 'solar' ? WORLDS.filter((w) => w.kind === 'solar') : WORLDS;

    const enriched = filtered.map((world) => {
      if (!baseline.valid) {
        return {
          ...world,
          planetAge: 0,
          progressPct: 0,
          nextMilestone: 1,
          daysUntilNext: Infinity,
          nextDate: null,
        };
      }

      const planetAge = baseline.years / world.period;
      const completed = Math.floor(planetAge);
      const nextMilestone = completed + 1;
      const fractional = planetAge - completed;
      const orbitMs = world.period * EARTH_YEAR_DAYS * MS_PER_DAY;
      const nextBirthdayMs = baseline.birthMs + nextMilestone * orbitMs;
      const daysUntilNext = Math.max(
        0,
        Math.ceil((nextBirthdayMs - nowMs) / MS_PER_DAY),
      );

      return {
        ...world,
        planetAge,
        progressPct: Math.min(100, Math.max(0, fractional * 100)),
        nextMilestone,
        daysUntilNext,
        nextDate: new Date(nextBirthdayMs),
      };
    });

    return enriched.sort((a, b) => {
      if (sortBy === 'orbit-asc') return a.period - b.period;
      if (sortBy === 'orbit-desc') return b.period - a.period;
      return a.daysUntilNext - b.daysUntilNext;
    });
  }, [baseline, scope, sortBy, nowMs]);

  const soonestSolarBirthday = useMemo(() => {
    if (!baseline.valid) return null;
    const solar = WORLDS.filter((w) => w.kind === 'solar').map((w) => {
      const planetAge = baseline.years / w.period;
      const nextMilestone = Math.floor(planetAge) + 1;
      const orbitMs = w.period * EARTH_YEAR_DAYS * MS_PER_DAY;
      const nextMs = baseline.birthMs + nextMilestone * orbitMs;
      const daysUntilNext = Math.max(0, Math.ceil((nextMs - nowMs) / MS_PER_DAY));
      return {
        name: w.name,
        nextMilestone,
        daysUntilNext,
        nextDate: new Date(nextMs),
      };
    });
    solar.sort((a, b) => a.daysUntilNext - b.daysUntilNext);
    return solar[0] || null;
  }, [baseline, nowMs]);

  const applyPresetAge = (years) => {
    if (inputMode === 'age') {
      setEarthAgeInput(String(years));
    } else {
      const d = new Date();
      d.setFullYear(d.getFullYear() - years);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      setBirthday(`${y}-${m}-${day}`);
    }
  };

  const handleCopySummary = async () => {
    if (!baseline.valid) return;
    const lines = [
      `Galactic Age (${baseline.years.toFixed(2)} Earth years)`,
      ...computedWorlds.map(
        (w) =>
          `${w.name}: ${w.planetAge.toFixed(2)} yrs (turning ${w.nextMilestone} in ${formatDurationDays(w.daysUntilNext)})`,
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      addToast({
        title: 'Copied',
        message: 'Planetary age summary copied to clipboard.',
        duration: 2000,
      });
    } catch {
      addToast({
        title: 'Copy failed',
        message: 'Could not access the clipboard.',
        type: 'error',
      });
    }
  };

  return (
    <StudioSurface>
      <Seo
        title="Galactic Age | Fezcodex"
        description="Calculate your age across Mercury through Pluto, see your next planetary birthday countdown, and compare orbital cycles."
        keywords={[
          'Fezcodex',
          'galactic age',
          'age converter',
          'planets',
          'planetary birthday',
          'space',
        ]}
      />
      <div className="std-page sapp ga">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">SCIENCE · PLANETARY TIME</p>
            <h1 className="std-title">Galactic age</h1>
            <p className="std-intro">
              Enter your birthday or Earth age to see how many orbits you have
              completed from Mercury to Pluto — and how many days remain until
              your next planetary birthday.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleCopySummary}
              disabled={!baseline.valid}
            >
              {copied ? (
                <>
                  <CheckIcon weight="bold" size={16} aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <CopySimpleIcon weight="bold" size={16} aria-hidden="true" />
                  Copy summary
                </>
              )}
            </button>
          </div>
        </header>

        <section
          className="sapp-stage std-flow ga-stage"
          aria-labelledby="ga-stage-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="ga-stage-title" className="sapp-sr">
            Earth age input
          </h2>

          <div className="ga-stage-top">
            <div className="sapp-tabs" role="group" aria-label="Input mode">
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={inputMode === 'birthday'}
                onClick={() => setInputMode('birthday')}
              >
                <CalendarBlankIcon weight="bold" size={15} aria-hidden="true" />
                Birthday date
              </button>
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={inputMode === 'age'}
                onClick={() => setInputMode('age')}
              >
                <PlanetIcon weight="bold" size={15} aria-hidden="true" />
                Earth age
              </button>
            </div>

            <div className="ga-presets" aria-label="Quick age presets">
              {AGE_PRESETS.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  className="sapp-btn-glass"
                  style={{ padding: '7px 13px', fontSize: '0.8125rem' }}
                  onClick={() => applyPresetAge(yr)}
                >
                  {yr} yrs
                </button>
              ))}
            </div>
          </div>

          <div className="ga-input-panel">
            <div className="ga-input-box">
              {inputMode === 'birthday' ? (
                <>
                  <label htmlFor="ga-birthday" className="sapp-label">
                    Your Earth birthday
                  </label>
                  <input
                    id="ga-birthday"
                    type="date"
                    max={todayIso}
                    value={birthday}
                    onChange={(e) => setBirthday(e.target.value)}
                    className="ga-big-input"
                  />
                </>
              ) : (
                <>
                  <label htmlFor="ga-age" className="sapp-label">
                    Your age in Earth years
                  </label>
                  <input
                    id="ga-age"
                    type="number"
                    min="0"
                    max="1000"
                    step="0.1"
                    value={earthAgeInput}
                    onChange={(e) => setEarthAgeInput(e.target.value)}
                    placeholder="25"
                    className="ga-big-input"
                  />
                </>
              )}

              {baseline.future && (
                <div className="sapp-error">
                  Pick a date on or before today to calculate planetary orbits.
                </div>
              )}
            </div>

            <div className="ga-summary-box">
              <dl className="ga-summary-grid">
                <div>
                  <dt>Earth age</dt>
                  <dd>
                    {baseline.valid ? `${baseline.years.toFixed(2)} yrs` : '—'}
                  </dd>
                </div>
                <div>
                  <dt>Earth days lived</dt>
                  <dd>
                    {baseline.valid
                      ? Math.floor(baseline.daysLived).toLocaleString()
                      : '—'}
                  </dd>
                </div>
              </dl>

              {soonestSolarBirthday ? (
                <div className="ga-next-highlight">
                  <span>
                    Next solar birthday: <strong>{soonestSolarBirthday.name}</strong>{' '}
                    (#{soonestSolarBirthday.nextMilestone})
                  </span>
                  <strong>
                    {formatDurationDays(soonestSolarBirthday.daysUntilNext)}
                  </strong>
                </div>
              ) : (
                <div className="ga-next-highlight">
                  <span>Enter a valid birthday or age to see countdowns.</span>
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="sapp-bar ga-controls">
          <div className="ga-controls-group" role="group" aria-label="Sort worlds">
            <span className="ga-controls-label">Sort by:</span>
            <button
              type="button"
              className="sapp-pill"
              aria-pressed={sortBy === 'orbit-asc'}
              onClick={() => setSortBy('orbit-asc')}
            >
              <SortAscendingIcon weight="bold" size={14} aria-hidden="true" />
              Shortest orbit
            </button>
            <button
              type="button"
              className="sapp-pill"
              aria-pressed={sortBy === 'orbit-desc'}
              onClick={() => setSortBy('orbit-desc')}
            >
              <SortDescendingIcon weight="bold" size={14} aria-hidden="true" />
              Longest orbit
            </button>
            <button
              type="button"
              className="sapp-pill"
              aria-pressed={sortBy === 'next-bday'}
              onClick={() => setSortBy('next-bday')}
            >
              <SparkleIcon weight="bold" size={14} aria-hidden="true" />
              Soonest birthday
            </button>
          </div>

          <div className="ga-controls-group" role="group" aria-label="Filter worlds">
            <button
              type="button"
              className="sapp-pill"
              aria-pressed={scope === 'solar'}
              onClick={() => setScope('solar')}
            >
              Mercury to Pluto (8)
            </button>
            <button
              type="button"
              className="sapp-pill"
              aria-pressed={scope === 'all'}
              onClick={() => setScope('all')}
            >
              All scales (10)
            </button>
          </div>
        </div>

        <section className="ga-planets-grid" aria-label="Planetary ages">
          {computedWorlds.map((world) => (
            <article key={world.name} className="sapp-card ga-planet-card">
              <div className="ga-planet-top">
                <div className="ga-planet-id">
                  <div className="ga-orb-wrap" aria-hidden="true">
                    <span
                      className="ga-orb"
                      style={{ background: world.gradient }}
                    />
                    {world.hasRing && <span className="ga-orb-ring" />}
                  </div>
                  <div>
                    <h2 className="ga-planet-name">{world.name}</h2>
                    <p className="ga-planet-orbit">
                      1 year = {formatOrbitLength(world.period)}
                    </p>
                  </div>
                </div>
                <span className={`sapp-chip sapp-chip-${world.tone}`}>
                  {world.tag}
                </span>
              </div>

              <div className="ga-age-readout">
                <span className="ga-age-num">
                  {baseline.valid ? world.planetAge.toFixed(2) : '—'}
                </span>
                <span className="ga-age-unit">
                  {world.kind === 'solar' ? 'planet years' : 'cycles'}
                </span>
              </div>

              <div className="ga-progress-block">
                <div className="ga-progress-track" aria-hidden="true">
                  <div
                    className={`ga-progress-fill${
                      world.tone === 'terra'
                        ? ' is-terra'
                        : world.tone === 'brass'
                          ? ' is-brass'
                          : ''
                    }`}
                    style={{ width: `${baseline.valid ? world.progressPct : 0}%` }}
                  />
                </div>

                <div className="ga-countdown">
                  <div className="ga-countdown-main">
                    <span>
                      {baseline.valid
                        ? `Turning ${world.nextMilestone}`
                        : 'Next birthday'}
                    </span>
                    <span className="ga-countdown-days">
                      {baseline.valid
                        ? formatDurationDays(world.daysUntilNext)
                        : '—'}
                    </span>
                  </div>
                  <div className="ga-countdown-date">
                    <span>
                      {baseline.valid
                        ? `${Math.round(world.progressPct)}% of current orbit`
                        : 'Awaiting input'}
                    </span>
                    <span>
                      {baseline.valid ? formatTargetDate(world.nextDate) : ''}
                    </span>
                  </div>
                </div>
              </div>

              <p className="ga-fact">{world.fact}</p>
            </article>
          ))}
        </section>

        <section className="sapp-card ga-footnote" aria-labelledby="ga-note-title">
          <div className="sapp-card-head">
            <h3 id="ga-note-title">How planetary years work</h3>
            <span className="sapp-chip sapp-chip-neutral">
              Baseline: 365.2425 Earth days
            </span>
          </div>
          <p className="std-muted" style={{ margin: 0, fontSize: '0.9375rem' }}>
            A planetary year is one full revolution around the Sun. Inner
            planets travel faster along tighter orbits, so your birthdays arrive
            far more often on Mercury than on Neptune or Pluto. Bonus scales
            include classic dog years (7 per Earth year) and elven centuries.
          </p>
        </section>
      </div>
    </StudioSurface>
  );
};

export default GalacticAgePage;

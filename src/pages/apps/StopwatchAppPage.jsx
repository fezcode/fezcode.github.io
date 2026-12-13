import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  PlayIcon,
  PauseIcon,
  ArrowCounterClockwiseIcon,
  FlagIcon,
  CopySimpleIcon,
  CheckIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useAchievements } from '../../context/AchievementContext';
import { useToast } from '../../hooks/useToast';
import './Stopwatch.css';

// ---------------------------------------------------------------------------
// Stopwatch, in the Studio (Daylight) style: a colour-field stage with a
// sweeping 60-second dial ring and drift-free timing, paired with split-pace
// analysis, fastest/slowest lap highlighting, keyboard shortcuts, and export.
// ---------------------------------------------------------------------------

const RING_RADIUS = 152;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const TICK_ANGLES = Array.from({ length: 60 }, (_, i) => i * 6);

function formatParts(ms) {
  const safe = Math.max(0, Math.floor(ms));
  const centis = String(Math.floor((safe % 1000) / 10)).padStart(2, '0');
  const seconds = String(Math.floor(safe / 1000) % 60).padStart(2, '0');
  const minutes = String(Math.floor(safe / 60000) % 60).padStart(2, '0');
  const hours = Math.floor(safe / 3600000);
  return {
    hours,
    hoursStr: String(hours).padStart(2, '0'),
    minutes,
    seconds,
    centis,
  };
}

function formatCompact(ms) {
  const p = formatParts(ms);
  const base = `${p.minutes}:${p.seconds}.${p.centis}`;
  return p.hours > 0 ? `${p.hoursStr}:${base}` : base;
}

const StopwatchAppPage = () => {
  const [time, setTime] = useState(0);
  const [laps, setLaps] = useState([]); // [{ id, split, total }] newest first
  const [isRunning, setIsRunning] = useState(false);
  const [copied, setCopied] = useState(false);

  const { unlockAchievement } = useAchievements();
  const { addToast } = useToast();

  const startRef = useRef(0);
  const elapsedRef = useRef(0);
  const rafRef = useRef(0);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    if (!isRunning) {
      cancelAnimationFrame(rafRef.current);
      return undefined;
    }
    startRef.current = performance.now() - elapsedRef.current;
    const tick = (now) => {
      const next = now - startRef.current;
      elapsedRef.current = next;
      setTime(next);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isRunning]);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const handleToggle = useCallback(() => {
    setIsRunning((running) => {
      if (running) {
        const stoppedAt = elapsedRef.current;
        if (stoppedAt >= 10000 && stoppedAt < 10010) {
          unlockAchievement('perfect_timing');
        }
        return false;
      }
      return true;
    });
  }, [unlockAchievement]);

  const handleReset = useCallback(() => {
    setIsRunning(false);
    elapsedRef.current = 0;
    setTime(0);
    setLaps([]);
  }, []);

  const handleLap = useCallback(() => {
    if (!isRunning) return;
    const total = elapsedRef.current;
    setLaps((prev) => {
      const prevTotal = prev.length > 0 ? prev[0].total : 0;
      const split = Math.max(0, total - prevTotal);
      return [{ id: prev.length + 1, split, total }, ...prev];
    });
  }, [isRunning]);

  // Keyboard shortcuts: Space starts/pauses, L records a lap, R resets.
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable
      )
        return;

      if (e.code === 'Space' || e.key === ' ') {
        if (tag === 'button' || tag === 'a') return;
        e.preventDefault();
        handleToggle();
      } else if (e.key === 'l' || e.key === 'L') {
        if (isRunning) {
          e.preventDefault();
          handleLap();
        }
      } else if (e.key === 'r' || e.key === 'R') {
        if (!isRunning && (time > 0 || laps.length > 0)) {
          e.preventDefault();
          handleReset();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleToggle, handleLap, handleReset, isRunning, time, laps.length]);

  const lapStats = useMemo(() => {
    if (laps.length === 0) {
      return {
        fastestId: null,
        slowestId: null,
        fastest: null,
        average: null,
        maxSplit: 1,
      };
    }
    let fastest = laps[0];
    let slowest = laps[0];
    let sum = 0;
    for (const lap of laps) {
      sum += lap.split;
      if (lap.split < fastest.split) fastest = lap;
      if (lap.split > slowest.split) slowest = lap;
    }
    return {
      fastestId: laps.length >= 2 ? fastest.id : null,
      slowestId: laps.length >= 2 ? slowest.id : null,
      fastest: fastest.split,
      average: sum / laps.length,
      maxSplit: Math.max(slowest.split, 1),
    };
  }, [laps]);

  const handleCopyLaps = () => {
    if (laps.length === 0) return;
    const rows = [
      'Lap,Split,Total',
      ...[...laps]
        .reverse()
        .map(
          (l) =>
            `${l.id},${formatCompact(l.split)},${formatCompact(l.total)}`,
        ),
    ];
    navigator.clipboard.writeText(rows.join('\n')).then(() => {
      setCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
      addToast({
        title: 'Laps copied',
        message: `${laps.length} lap${laps.length === 1 ? '' : 's'} copied as CSV.`,
        duration: 2200,
      });
    });
  };

  const parts = formatParts(time);
  const currentLapMs = laps.length > 0 ? Math.max(0, time - laps[0].total) : 0;
  const secondProgress = (time % 60000) / 60000;
  const strokeOffset = RING_CIRCUMFERENCE * (1 - secondProgress);
  const statusLabel = isRunning ? 'Running' : time > 0 ? 'Paused' : 'Ready';
  const recentLaps = [...laps].slice(0, 8).reverse();

  return (
    <StudioSurface>
      <Seo
        title="Stopwatch | Fezcodex"
        description="A clean stopwatch with split tracking, fastest lap highlights, and keyboard shortcuts."
        keywords={['stopwatch', 'timer', 'utility', 'time', 'lap timer']}
      />
      <div className="std-page sw">
        <Link to="/apps" className="sw-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sw-head">
          <p className="std-eyebrow">UTILITIES · TIMEKEEPING</p>
          <h1 className="std-title">Stopwatch</h1>
          <p className="std-intro">
            Measure intervals to the hundredth of a second, log split times as
            you go, and spot your fastest lap at a glance.
          </p>
        </header>

        <div className="sw-grid">
          <section
            className="sw-stage std-flow"
            aria-labelledby="sw-stage-title"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="sw-stage-title" className="sw-sr">
              Timer
            </h2>

            <span
              className={`sw-status${isRunning ? ' is-running' : time > 0 ? ' is-paused' : ''}`}
            >
              <span className="sw-status-dot" aria-hidden="true" />
              {statusLabel}
            </span>

            <div className="sw-dial-wrap">
              <svg
                className="sw-dial-svg"
                viewBox="0 0 340 340"
                aria-hidden="true"
              >
                <circle
                  className="sw-dial-track"
                  cx="170"
                  cy="170"
                  r={RING_RADIUS}
                />
                {TICK_ANGLES.map((deg) => {
                  const major = deg % 30 === 0;
                  const rad = (deg * Math.PI) / 180;
                  const r1 = major ? 132 : 138;
                  const r2 = 144;
                  return (
                    <line
                      key={deg}
                      className="sw-dial-ticks"
                      x1={170 + r1 * Math.cos(rad)}
                      y1={170 + r1 * Math.sin(rad)}
                      x2={170 + r2 * Math.cos(rad)}
                      y2={170 + r2 * Math.sin(rad)}
                    />
                  );
                })}
                <circle
                  className={`sw-dial-progress${isRunning ? ' is-running' : ''}`}
                  cx="170"
                  cy="170"
                  r={RING_RADIUS}
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={strokeOffset}
                />
              </svg>

              <div className="sw-readout" aria-live="off">
                {parts.hours > 0 && (
                  <span className="sw-hours">{parts.hoursStr} hr</span>
                )}
                <p className="sw-number">
                  <span>{parts.minutes}</span>
                  <span className="sw-sep">:</span>
                  <span>{parts.seconds}</span>
                  <span className="sw-ms">.{parts.centis}</span>
                </p>
                <p className="sw-current-lap">
                  {laps.length > 0
                    ? `Lap ${laps.length + 1} · ${formatCompact(currentLapMs)}`
                    : 'Hundredths of a second'}
                </p>
              </div>
            </div>

            <div className="sw-controls">
              <button
                type="button"
                className={`sw-btn-main${isRunning ? ' is-running' : ''}`}
                onClick={handleToggle}
              >
                {isRunning ? (
                  <>
                    <PauseIcon weight="fill" size={18} aria-hidden="true" />
                    Pause
                  </>
                ) : (
                  <>
                    <PlayIcon weight="fill" size={18} aria-hidden="true" />
                    {time > 0 ? 'Resume' : 'Start'}
                  </>
                )}
              </button>

              <button
                type="button"
                className="sw-btn-secondary"
                onClick={handleLap}
                disabled={!isRunning}
              >
                <FlagIcon weight="bold" size={17} aria-hidden="true" />
                Lap
              </button>

              <button
                type="button"
                className="sw-btn-secondary"
                onClick={handleReset}
                disabled={time === 0 && laps.length === 0}
              >
                <ArrowCounterClockwiseIcon
                  weight="bold"
                  size={17}
                  aria-hidden="true"
                />
                Reset
              </button>
            </div>

            <p className="sw-hints">
              <span>
                <kbd>Space</kbd> Start / pause
              </span>
              <span>
                <kbd>L</kbd> Lap
              </span>
              <span>
                <kbd>R</kbd> Reset
              </span>
            </p>
          </section>

          <div className="sw-side">
            <section className="sw-card" aria-labelledby="sw-pace-title">
              <div className="sw-card-head">
                <h2 id="sw-pace-title">Lap pace</h2>
                <span
                  className={`sw-chip ${laps.length > 0 ? 'sw-chip-sage' : 'sw-chip-neutral'}`}
                >
                  {laps.length} {laps.length === 1 ? 'lap' : 'laps'}
                </span>
              </div>

              <div className="sw-bars" aria-hidden="true">
                {Array.from({ length: 8 }, (_, i) => {
                  const lap = recentLaps[i];
                  const isFast = lap && lap.id === lapStats.fastestId;
                  const isSlow = lap && lap.id === lapStats.slowestId;
                  const cls = lap
                    ? isFast
                      ? ' is-fast'
                      : isSlow
                        ? ' is-slow'
                        : ' is-filled'
                    : '';
                  return (
                    <span
                      key={i}
                      className={`sw-bar${cls}`}
                      style={
                        lap
                          ? {
                              height: `${22 + (lap.split / lapStats.maxSplit) * 78}%`,
                            }
                          : undefined
                      }
                    />
                  );
                })}
              </div>

              <dl className="sw-stats">
                <div>
                  <dt>Best split</dt>
                  <dd>
                    {lapStats.fastest !== null
                      ? formatCompact(lapStats.fastest)
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt>Average split</dt>
                  <dd>
                    {lapStats.average !== null
                      ? formatCompact(lapStats.average)
                      : '—'}
                  </dd>
                </div>
              </dl>
            </section>

            <section
              className="sw-card sw-laps-card"
              aria-labelledby="sw-laps-title"
            >
              <div className="sw-card-head">
                <h2 id="sw-laps-title">Splits</h2>
                <button
                  type="button"
                  className="sw-copy-btn"
                  onClick={handleCopyLaps}
                  disabled={laps.length === 0}
                >
                  {copied ? (
                    <>
                      <CheckIcon weight="bold" size={14} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <CopySimpleIcon
                        weight="bold"
                        size={14}
                        aria-hidden="true"
                      />
                      Copy CSV
                    </>
                  )}
                </button>
              </div>

              {laps.length > 0 ? (
                <ol className="sw-lap-list">
                  {laps.map((lap) => {
                    const isFast = lap.id === lapStats.fastestId;
                    const isSlow = lap.id === lapStats.slowestId;
                    return (
                      <li
                        key={lap.id}
                        className={`sw-lap-row${isFast ? ' is-fast' : isSlow ? ' is-slow' : ''}`}
                      >
                        <span className="sw-lap-idx">
                          #{String(lap.id).padStart(2, '0')}
                        </span>
                        <span className="sw-lap-split">
                          {formatCompact(lap.split)}
                          {isFast && <span className="sw-lap-tag">Best</span>}
                          {isSlow && <span className="sw-lap-tag">Slow</span>}
                        </span>
                        <span className="sw-lap-total">
                          {formatCompact(lap.total)}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="sw-empty">
                  Hit Lap while the clock is running to record splits and
                  compare your pace.
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default StopwatchAppPage;

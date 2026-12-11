import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowCounterClockwiseIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useAchievements } from '../../context/AchievementContext';
import './BpmGuesser.css';

// ---------------------------------------------------------------------------
// BPM guesser, in the Studio (Daylight) style: a colour-field stage with one big
// number and a round ink tap pad, plus two quiet cards: the taps themselves
// (how steady you are) and the tempo marks the number falls into. The pad's
// rings pulse at the measured tempo; the number always carries the reading,
// so nothing is lost when motion is reduced.
// ---------------------------------------------------------------------------

// The traditional Italian tempo marks, with what they mean in plain words.
const MARKS = [
  { from: 0, to: 39, name: 'grave', gloss: 'slower than largo' },
  { from: 40, to: 59, name: 'largo', gloss: 'very slow, broad' },
  { from: 60, to: 65, name: 'larghetto', gloss: 'rather slow' },
  { from: 66, to: 75, name: 'adagio', gloss: 'slow, at ease' },
  { from: 76, to: 107, name: 'andante', gloss: 'a walking pace' },
  { from: 108, to: 119, name: 'moderato', gloss: 'moderate' },
  { from: 120, to: 167, name: 'allegro', gloss: 'fast and bright' },
  { from: 168, to: 199, name: 'presto', gloss: 'very fast' },
  { from: 200, to: Infinity, name: 'prestissimo', gloss: 'as fast as it goes' },
];

const markFor = (bpm) => MARKS.find((m) => bpm >= m.from && bpm <= m.to);

// The gauge runs from 40 to 208 on a log scale, like a metronome's.
const GAUGE_MIN = 40;
const GAUGE_MAX = 208;
const gaugePct = (bpm) => {
  const v = Math.min(GAUGE_MAX, Math.max(GAUGE_MIN, bpm));
  return (
    ((Math.log(v) - Math.log(GAUGE_MIN)) /
      (Math.log(GAUGE_MAX) - Math.log(GAUGE_MIN))) *
    100
  );
};

const MAX_TAPS = 8; // intervals averaged for the reading
const RESET_AFTER_MS = 2000; // a pause this long starts a new count

// How even the taps are: the spread of the intervals against their average.
function steadiness(intervals) {
  if (intervals.length < 3) return null;
  const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const sd = Math.sqrt(
    intervals.reduce((a, b) => a + (b - mean) ** 2, 0) / intervals.length,
  );
  const cv = sd / mean;
  if (cv < 0.03) return { label: 'Steady', tone: 'sage' };
  if (cv < 0.08) return { label: 'Settling', tone: 'brass' };
  return { label: 'Uneven', tone: 'terra' };
}

const BpmGuesserPage = () => {
  const [bpm, setBpm] = useState(0);
  const [taps, setTaps] = useState([]);
  const [pressed, setPressed] = useState(0); // bumps on every tap, restarts the press ring
  const lastTapTime = useRef(0);
  const { unlockAchievement } = useAchievements();

  const prevBpmRef = useRef(0);
  const streakRef = useRef(0);

  useEffect(() => {
    if (bpm === 90) unlockAchievement('on_the_beat');
  }, [bpm, unlockAchievement]);

  const clear = () => {
    setTaps([]);
    setBpm(0);
    streakRef.current = 0;
    prevBpmRef.current = 0;
  };

  const handleTap = useCallback(() => {
    const now = performance.now();
    setPressed((n) => n + 1);

    if (lastTapTime.current === 0) {
      lastTapTime.current = now;
      clear();
      return;
    }

    const diff = now - lastTapTime.current;
    lastTapTime.current = now;

    if (diff > RESET_AFTER_MS) {
      clear();
      return;
    }

    setTaps((prev) => {
      const next = [...prev, diff];
      if (next.length > MAX_TAPS) next.shift();

      const average = next.reduce((a, b) => a + b, 0) / next.length;
      const calculated = Math.round(60000 / average);

      if (next.length > 3) {
        if (calculated === prevBpmRef.current) {
          streakRef.current += 1;
          if (streakRef.current >= 15) unlockAchievement('human_metronome');
        } else {
          streakRef.current = 0;
        }
      }
      prevBpmRef.current = calculated;
      setBpm(calculated);
      return next;
    });
  }, [unlockAchievement]);

  const reset = () => {
    clear();
    lastTapTime.current = 0;
  };

  // Space taps from anywhere on the page, as on any tap-tempo tool.
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'Space' && e.key !== ' ') return;
      if (e.repeat) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable
      )
        return;
      // Leave Space alone on other buttons and links, so they still work.
      if (
        (tag === 'button' || tag === 'a') &&
        !e.target.classList.contains('bpm-pad')
      )
        return;
      e.preventDefault();
      handleTap();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleTap]);

  const reading = bpm > 0;
  const mark = reading ? markFor(bpm) : null;
  const pulsing = bpm >= 30 && bpm <= 260;
  const steady = steadiness(taps);
  const longest = Math.max(...taps, 1);
  const average = taps.length
    ? taps.reduce((a, b) => a + b, 0) / taps.length
    : 0;

  return (
    <StudioSurface>
      <Seo
        title="BPM Guesser | Fezcodex"
        description="Find the tempo of any song by tapping along to the beat."
        keywords={[
          'Fezcodex',
          'BPM counter',
          'tap tempo',
          'music tools',
          'metronome',
        ]}
      />
      <div className="std-page bpm">
        <Link to="/apps" className="bpm-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="bpm-head">
          <p className="std-eyebrow">MUSIC · TAP TEMPO</p>
          <h1 className="std-title">BPM guesser</h1>
          <p className="std-intro">
            Tap along to any song and read its tempo. Four taps give a reading;
            keep going and it settles.
          </p>
        </header>

        <div className="bpm-grid">
          <section
            className="bpm-stage std-flow"
            aria-labelledby="bpm-stage-title"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="bpm-stage-title" className="bpm-sr">
              Tempo
            </h2>

            <div className="bpm-readout" aria-live="polite" aria-atomic="true">
              <p className="bpm-number">
                <span>{reading ? bpm : '—'}</span>
                <span className="bpm-unit">bpm</span>
              </p>
              <p className="bpm-mark">
                {mark ? (
                  <>
                    <em>{mark.name}</em> · {mark.gloss}
                  </>
                ) : (
                  'Waiting for a beat'
                )}
              </p>
            </div>

            <div className="bpm-pad-wrap">
              <span
                className={`bpm-ring${pulsing ? ' is-pulsing' : ''}`}
                style={pulsing ? { '--beat': `${60 / bpm}s` } : undefined}
                aria-hidden="true"
              />
              <span
                key={pressed}
                className={`bpm-press${pressed ? ' is-on' : ''}`}
                aria-hidden="true"
              />
              <button
                type="button"
                className="bpm-pad"
                onPointerDown={(e) => {
                  if (e.button === 0) handleTap();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.repeat) {
                    e.preventDefault();
                    handleTap();
                  }
                }}
              >
                Tap
              </button>
            </div>
            <p className="bpm-hint">
              or press <kbd>Space</kbd>
            </p>
          </section>

          <div className="bpm-side">
            <section className="bpm-card" aria-labelledby="bpm-taps-title">
              <div className="bpm-card-head">
                <h2 id="bpm-taps-title">Your taps</h2>
                {steady && (
                  <span className={`bpm-chip bpm-chip-${steady.tone}`}>
                    {steady.label}
                  </span>
                )}
              </div>
              <div className="bpm-bars" aria-hidden="true">
                {Array.from({ length: MAX_TAPS }, (_, i) => {
                  const t = taps[i];
                  const off =
                    t && average ? Math.abs(t - average) / average : 0;
                  return (
                    <span
                      key={i}
                      className={`bpm-bar${t ? (off < 0.05 ? ' is-on' : ' is-off') : ''}`}
                      style={
                        t
                          ? { height: `${20 + (t / longest) * 80}%` }
                          : undefined
                      }
                    />
                  );
                })}
              </div>
              <dl className="bpm-stats">
                <div>
                  <dt>Taps counted</dt>
                  <dd>{taps.length}</dd>
                </div>
                <div>
                  <dt>Average gap</dt>
                  <dd>{average ? `${Math.round(average)} ms` : '—'}</dd>
                </div>
              </dl>
              <button
                type="button"
                className="std-btn bpm-reset"
                onClick={reset}
              >
                <ArrowCounterClockwiseIcon weight="bold" aria-hidden="true" />{' '}
                Start over
              </button>
            </section>

            <section className="bpm-card" aria-labelledby="bpm-marks-title">
              <h2 id="bpm-marks-title">Tempo marks</h2>
              <div className="bpm-gauge" aria-hidden="true">
                {reading && (
                  <span
                    className="bpm-gauge-dot"
                    style={{ left: `${gaugePct(bpm)}%` }}
                  />
                )}
              </div>
              <div className="bpm-gauge-scale" aria-hidden="true">
                <span>40</span>
                <span>80</span>
                <span>120</span>
                <span>208</span>
              </div>
              <ul className="bpm-marks">
                {MARKS.slice(1).map((m) => (
                  <li
                    key={m.name}
                    aria-current={mark?.name === m.name ? 'true' : undefined}
                  >
                    <span className="bpm-marks-name">{m.name}</span>
                    <span className="bpm-marks-range">
                      {m.to === Infinity ? `${m.from}+` : `${m.from}–${m.to}`}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default BpmGuesserPage;

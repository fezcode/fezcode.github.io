import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  PlayIcon,
  PauseIcon,
  ArrowCounterClockwiseIcon,
  SkipForwardIcon,
  CoffeeIcon,
  BrainIcon,
  SunHorizonIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  ArrowsClockwiseIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import './PomodoroTimer.css';

// ---------------------------------------------------------------------------
// Focus Timer (Pomodoro), Studio (Daylight) style: drift-free countdown ring,
// custom duration presets, intention note, 4-block cycle rhythm, and a soft
// Web Audio harmonic chime.
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'fezcodex_studio_pomo_v1';

const PRESETS = [
  { id: 'classic', label: 'Classic 25 / 5', work: 25, shortBreak: 5, longBreak: 15 },
  { id: 'deep', label: 'Deep 50 / 10', work: 50, shortBreak: 10, longBreak: 20 },
  { id: 'sprint', label: 'Sprint 15 / 3', work: 15, shortBreak: 3, longBreak: 10 },
];

const MODES = [
  { id: 'work', label: 'Focus', icon: BrainIcon },
  { id: 'shortBreak', label: 'Short break', icon: CoffeeIcon },
  { id: 'longBreak', label: 'Long break', icon: SunHorizonIcon },
];

const RING_RADIUS = 140;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5 warm triad
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + i * 0.14;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.15);
    });
  } catch {
    // Audio unavailable; fail quietly
  }
}

function loadSavedDurations() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { work: 25, shortBreak: 5, longBreak: 15 };
    const parsed = JSON.parse(raw);
    return {
      work: Math.min(90, Math.max(5, Number(parsed.work) || 25)),
      shortBreak: Math.min(30, Math.max(1, Number(parsed.shortBreak) || 5)),
      longBreak: Math.min(45, Math.max(5, Number(parsed.longBreak) || 15)),
    };
  } catch {
    return { work: 25, shortBreak: 5, longBreak: 15 };
  }
}

const PomodoroTimerPage = () => {
  const { addToast } = useToast();
  const [durations, setDurations] = useState(loadSavedDurations);
  const [mode, setMode] = useState('work');
  const [secondsLeft, setSecondsLeft] = useState(() => loadSavedDurations().work * 60);
  const [phaseTotalSeconds, setPhaseTotalSeconds] = useState(
    () => loadSavedDurations().work * 60,
  );
  const [isActive, setIsActive] = useState(false);
  const [pomodoroCount, setPomodoroCount] = useState(0);
  const [focusedMinutes, setFocusedMinutes] = useState(0);
  const [taskNote, setTaskNote] = useState('');
  const [autoStart, setAutoStart] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const endTimeRef = useRef(0);
  const modeRef = useRef(mode);
  const durationsRef = useRef(durations);
  const countRef = useRef(pomodoroCount);
  const autoStartRef = useRef(autoStart);
  const soundRef = useRef(soundEnabled);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  useEffect(() => {
    durationsRef.current = durations;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(durations));
    } catch {
      // ignore storage quota errors
    }
  }, [durations]);
  useEffect(() => {
    countRef.current = pomodoroCount;
  }, [pomodoroCount]);
  useEffect(() => {
    autoStartRef.current = autoStart;
  }, [autoStart]);
  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  const switchMode = useCallback((nextMode, shouldRun = false) => {
    const secs = durationsRef.current[nextMode] * 60;
    setMode(nextMode);
    setSecondsLeft(secs);
    setPhaseTotalSeconds(secs);
    if (shouldRun) {
      endTimeRef.current = Date.now() + secs * 1000;
      setIsActive(true);
    } else {
      setIsActive(false);
    }
  }, []);

  const completePhase = useCallback(
    (manualSkip = false) => {
      if (!manualSkip && soundRef.current) {
        playGentleChime();
      }
      if (modeRef.current === 'work') {
        const nextCount = countRef.current + 1;
        if (!manualSkip) {
          setPomodoroCount(nextCount);
          setFocusedMinutes((m) => m + durationsRef.current.work);
          addToast({
            title: 'Focus block complete',
            message:
              nextCount % 4 === 0
                ? 'Four blocks done — time for a long break.'
                : 'Nice work. Step away for a short break.',
          });
        }
        const nextBreak = nextCount % 4 === 0 ? 'longBreak' : 'shortBreak';
        switchMode(nextBreak, !manualSkip && autoStartRef.current);
      } else {
        if (!manualSkip) {
          addToast({
            title: 'Break finished',
            message: 'Ready for the next focus block.',
          });
        }
        switchMode('work', !manualSkip && autoStartRef.current);
      }
    },
    [addToast, switchMode],
  );

  // Drift-free timer anchored to wall-clock target endTime.
  useEffect(() => {
    if (!isActive) return undefined;
    if (endTimeRef.current <= Date.now()) {
      endTimeRef.current = Date.now() + secondsLeft * 1000;
    }
    const id = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) {
        clearInterval(id);
        completePhase(false);
      }
    }, 250);
    return () => clearInterval(id);
  }, [isActive, completePhase]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleTimer = useCallback(() => {
    setIsActive((active) => {
      if (!active) {
        endTimeRef.current = Date.now() + secondsLeft * 1000;
        return true;
      }
      return false;
    });
  }, [secondsLeft]);

  const resetTimer = useCallback(() => {
    const secs = durationsRef.current[modeRef.current] * 60;
    setIsActive(false);
    setSecondsLeft(secs);
    setPhaseTotalSeconds(secs);
  }, []);

  const extendOneMinute = () => {
    setSecondsLeft((s) => {
      const next = s + 60;
      if (isActive) {
        endTimeRef.current = Date.now() + next * 1000;
      }
      return next;
    });
    setPhaseTotalSeconds((t) => t + 60);
  };

  const applyPreset = (preset) => {
    const next = {
      work: preset.work,
      shortBreak: preset.shortBreak,
      longBreak: preset.longBreak,
    };
    setDurations(next);
    durationsRef.current = next;
    if (!isActive) {
      const secs = next[mode] * 60;
      setSecondsLeft(secs);
      setPhaseTotalSeconds(secs);
    }
  };

  const adjustDuration = (key, delta) => {
    const limits =
      key === 'work'
        ? [5, 90]
        : key === 'shortBreak'
          ? [1, 30]
          : [5, 45];
    setDurations((prev) => {
      const nextVal = Math.min(limits[1], Math.max(limits[0], prev[key] + delta));
      const next = { ...prev, [key]: nextVal };
      durationsRef.current = next;
      if (!isActive && mode === key) {
        setSecondsLeft(nextVal * 60);
        setPhaseTotalSeconds(nextVal * 60);
      }
      return next;
    });
  };

  // Keyboard shortcuts: Space starts/pauses, R resets, 1/2/3 switch modes.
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
        toggleTimer();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        resetTimer();
      } else if (e.key === '1') {
        switchMode('work', false);
      } else if (e.key === '2') {
        switchMode('shortBreak', false);
      } else if (e.key === '3') {
        switchMode('longBreak', false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleTimer, resetTimer, switchMode]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const progress =
    phaseTotalSeconds > 0
      ? Math.min(1, Math.max(0, 1 - secondsLeft / phaseTotalSeconds))
      : 0;
  const strokeOffset = RING_CIRCUMFERENCE * (1 - progress);
  const completedInCycle = pomodoroCount % 4;
  const isBreak = mode !== 'work';

  return (
    <StudioSurface>
      <Seo
        title="Focus Timer | Fezcodex"
        description="A calm Pomodoro timer with customizable focus blocks, cycle tracking, and gentle audio chimes."
        keywords={['Fezcodex', 'pomodoro', 'timer', 'productivity', 'focus']}
      />
      <div className="std-page pomo">
        <Link to="/apps" className="pomo-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="pomo-head">
          <p className="std-eyebrow">UTILITIES · POMODORO</p>
          <h1 className="std-title">Focus timer</h1>
          <p className="std-intro">
            Work in unhurried blocks, take deliberate breaks, and let the chime
            mark the turn. Four focus blocks earn a longer rest.
          </p>
        </header>

        <div className="pomo-grid">
          <section
            className="pomo-stage std-flow"
            aria-labelledby="pomo-stage-title"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="pomo-stage-title" className="pomo-sr">
              Countdown
            </h2>

            <div className="pomo-tabs" role="group" aria-label="Timer phase">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="pomo-tab"
                  aria-pressed={mode === m.id}
                  onClick={() => switchMode(m.id, false)}
                >
                  <m.icon weight="bold" size={16} aria-hidden="true" />
                  {m.label}
                </button>
              ))}
            </div>

            <div className="pomo-ring-wrap">
              <svg
                className="pomo-ring-svg"
                viewBox="0 0 320 320"
                aria-hidden="true"
              >
                <circle
                  className="pomo-ring-track"
                  cx="160"
                  cy="160"
                  r={RING_RADIUS}
                />
                <circle
                  className={`pomo-ring-progress${isBreak ? ' is-break' : ''}`}
                  cx="160"
                  cy="160"
                  r={RING_RADIUS}
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={strokeOffset}
                />
              </svg>

              <div className="pomo-readout" aria-live="off">
                <span className="pomo-phase-label">
                  {mode === 'work'
                    ? isActive
                      ? 'Focusing now'
                      : 'Ready to focus'
                    : mode === 'shortBreak'
                      ? 'Short breather'
                      : 'Long recovery'}
                </span>
                <p className="pomo-time">
                  <span>{mins}</span>
                  <span className="pomo-time-sep">:</span>
                  <span>{secs}</span>
                </p>
                <button
                  type="button"
                  className="pomo-extend"
                  onClick={extendOneMinute}
                >
                  +1 min
                </button>
              </div>
            </div>

            <div className="pomo-task-wrap">
              <input
                type="text"
                className="pomo-task-input"
                aria-label="Current focus task"
                placeholder="What are you working on?"
                value={taskNote}
                onChange={(e) => setTaskNote(e.target.value)}
                maxLength={80}
              />
            </div>

            <div className="pomo-controls">
              <button
                type="button"
                className="pomo-btn-icon"
                onClick={resetTimer}
                aria-label="Reset current timer"
                title="Reset (R)"
              >
                <ArrowCounterClockwiseIcon weight="bold" size={20} />
              </button>

              <button
                type="button"
                className={`pomo-btn-main${isActive ? ' is-active' : ''}`}
                onClick={toggleTimer}
              >
                {isActive ? (
                  <>
                    <PauseIcon weight="fill" size={18} aria-hidden="true" />
                    Pause
                  </>
                ) : (
                  <>
                    <PlayIcon weight="fill" size={18} aria-hidden="true" />
                    {secondsLeft < phaseTotalSeconds ? 'Resume' : 'Start'}
                  </>
                )}
              </button>

              <button
                type="button"
                className="pomo-btn-icon"
                onClick={() => completePhase(true)}
                aria-label="Skip to next phase"
                title="Skip phase"
              >
                <SkipForwardIcon weight="bold" size={20} />
              </button>
            </div>

            <p className="pomo-hints">
              <span>
                <kbd>Space</kbd> Start / pause
              </span>
              <span>
                <kbd>R</kbd> Reset
              </span>
              <span>
                <kbd>1</kbd>–<kbd>3</kbd> Switch phase
              </span>
            </p>
          </section>

          <div className="pomo-side">
            <section className="pomo-card" aria-labelledby="pomo-rhythm-title">
              <div className="pomo-card-head">
                <h2 id="pomo-rhythm-title">Session rhythm</h2>
                <span
                  className={`pomo-chip ${isBreak ? 'pomo-chip-terra' : 'pomo-chip-sage'}`}
                >
                  Block {completedInCycle + 1} of 4
                </span>
              </div>

              <div className="pomo-dots" aria-hidden="true">
                {Array.from({ length: 4 }, (_, i) => {
                  const done = i < completedInCycle;
                  const current = i === completedInCycle && mode === 'work';
                  return (
                    <span
                      key={i}
                      className={`pomo-dot${done ? ' is-done' : current ? ' is-current' : ''}`}
                    />
                  );
                })}
              </div>

              <dl className="pomo-stats">
                <div>
                  <dt>Completed blocks</dt>
                  <dd>{pomodoroCount}</dd>
                </div>
                <div>
                  <dt>Focused time</dt>
                  <dd>{focusedMinutes} min</dd>
                </div>
              </dl>

              <div className="pomo-toggles">
                <button
                  type="button"
                  className="pomo-toggle"
                  aria-pressed={autoStart}
                  onClick={() => setAutoStart((v) => !v)}
                >
                  <span className="pomo-toggle-label">
                    <ArrowsClockwiseIcon weight="bold" size={16} />
                    Auto-start next phase
                  </span>
                  <span className="pomo-switch" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  className="pomo-toggle"
                  aria-pressed={soundEnabled}
                  onClick={() => setSoundEnabled((v) => !v)}
                >
                  <span className="pomo-toggle-label">
                    {soundEnabled ? (
                      <SpeakerHighIcon weight="bold" size={16} />
                    ) : (
                      <SpeakerSlashIcon weight="bold" size={16} />
                    )}
                    Completion chime
                  </span>
                  <span className="pomo-switch" aria-hidden="true" />
                </button>
              </div>
            </section>

            <section className="pomo-card" aria-labelledby="pomo-custom-title">
              <h2 id="pomo-custom-title">Intervals</h2>

              <div className="pomo-presets">
                {PRESETS.map((p) => {
                  const active =
                    durations.work === p.work &&
                    durations.shortBreak === p.shortBreak &&
                    durations.longBreak === p.longBreak;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`pomo-preset${active ? ' is-selected' : ''}`}
                      onClick={() => applyPreset(p)}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              <div className="pomo-steppers">
                {[
                  { key: 'work', label: 'Focus block', step: 5, min: 5, max: 90 },
                  {
                    key: 'shortBreak',
                    label: 'Short break',
                    step: 1,
                    min: 1,
                    max: 30,
                  },
                  {
                    key: 'longBreak',
                    label: 'Long break',
                    step: 5,
                    min: 5,
                    max: 45,
                  },
                ].map((item) => (
                  <div key={item.key} className="pomo-stepper-row">
                    <span className="pomo-stepper-name">{item.label}</span>
                    <div className="pomo-stepper-ctl">
                      <button
                        type="button"
                        className="pomo-stepper-btn"
                        aria-label={`Decrease ${item.label}`}
                        disabled={durations[item.key] <= item.min}
                        onClick={() => adjustDuration(item.key, -item.step)}
                      >
                        −
                      </button>
                      <span className="pomo-stepper-val">
                        {durations[item.key]}m
                      </span>
                      <button
                        type="button"
                        className="pomo-stepper-btn"
                        aria-label={`Increase ${item.label}`}
                        disabled={durations[item.key] >= item.max}
                        onClick={() => adjustDuration(item.key, item.step)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default PomodoroTimerPage;

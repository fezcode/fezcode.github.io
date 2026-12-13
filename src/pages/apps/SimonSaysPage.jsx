import React, {
  useState,
  useEffect,
  useCallback,
  useContext,
  useRef,
} from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowCounterClockwiseIcon,
  PlayIcon,
  StopIcon,
  TrophyIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  ShieldCheckIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { ToastContext } from '../../context/ToastContext';
import '../../styles/StudioApp.css';
import './SimonSays.css';

const HIGH_SCORE_KEY = 'simon_high_score';

const PADS = [
  { id: 'sage', label: 'Sage', note: 'E4', freq: 329.63, key: '1' },
  { id: 'terra', label: 'Terra', note: 'A4', freq: 440.0, key: '2' },
  { id: 'brass', label: 'Brass', note: 'C#5', freq: 554.37, key: '3' },
  { id: 'slate', label: 'Slate', note: 'E5', freq: 659.25, key: '4' },
];

const PAD_BY_ID = Object.fromEntries(PADS.map((p) => [p.id, p]));

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function loadHighScore() {
  try {
    const val = parseInt(localStorage.getItem(HIGH_SCORE_KEY) || '0', 10);
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(val) {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(val));
  } catch {
    // Ignore storage errors
  }
}

const SimonSaysPage = () => {
  const { addToast } = useContext(ToastContext);

  const [sequence, setSequence] = useState([]);
  const [userSequence, setUserSequence] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameActive, setGameActive] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [activePad, setActivePad] = useState(null);
  const [errorFlash, setErrorFlash] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    'Press Start or Space to begin.',
  );
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [strictMode, setStrictMode] = useState(true);
  const [highScore, setHighScore] = useState(loadHighScore);

  const audioCtxRef = useRef(null);
  const runIdRef = useRef(0);
  const padTimerRef = useRef(null);
  const errorTimerRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const getAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const playTone = useCallback(
    (freq, durationMs = 280, type = 'triangle', peakGain = 0.22) => {
      if (!soundEnabledRef.current) return;
      const ctx = getAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const dur = durationMs / 1000;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + dur + 0.02);
    },
    [getAudioContext],
  );

  const playErrorTone = useCallback(() => {
    playTone(155, 340, 'sawtooth', 0.14);
  }, [playTone]);

  const playSequence = useCallback(
    async (seq, runId) => {
      setIsPlaying(true);
      setActivePad(null);
      setStatusMessage('Watch and listen closely…');

      // Gently tighten pace as rounds progress.
      const litMs = Math.max(250, 480 - seq.length * 18);
      const gapMs = Math.max(110, 190 - seq.length * 6);

      await wait(520);
      if (runIdRef.current !== runId) return;

      for (let i = 0; i < seq.length; i += 1) {
        if (runIdRef.current !== runId) return;
        const padId = seq[i];
        const pad = PAD_BY_ID[padId];
        setActivePad(padId);
        if (pad) playTone(pad.freq, litMs);
        await wait(litMs);
        if (runIdRef.current !== runId) return;
        setActivePad(null);
        await wait(gapMs);
      }

      if (runIdRef.current !== runId) return;
      setIsPlaying(false);
      setStatusMessage(`Your turn — repeat ${seq.length} ${seq.length === 1 ? 'step' : 'steps'}.`);
    },
    [playTone],
  );

  const pickRandomPad = () => PADS[Math.floor(Math.random() * PADS.length)].id;

  const startGame = useCallback(() => {
    getAudioContext();
    runIdRef.current += 1;
    const runId = runIdRef.current;
    clearTimeout(padTimerRef.current);
    clearTimeout(errorTimerRef.current);

    const firstSeq = [pickRandomPad()];
    setGameActive(true);
    setGameOver(false);
    setErrorFlash(false);
    setScore(0);
    setUserSequence([]);
    setSequence(firstSeq);
    playSequence(firstSeq, runId);
  }, [getAudioContext, playSequence]);

  const stopGame = useCallback(() => {
    runIdRef.current += 1;
    clearTimeout(padTimerRef.current);
    clearTimeout(errorTimerRef.current);
    setGameActive(false);
    setIsPlaying(false);
    setActivePad(null);
    setGameOver(false);
    setSequence([]);
    setUserSequence([]);
    setStatusMessage('Session stopped. Press Start to play again.');
  }, []);

  const handlePadPress = useCallback(
    (padId) => {
      if (!gameActive || isPlaying || gameOver) return;
      if (userSequence.length >= sequence.length) return;

      const pad = PAD_BY_ID[padId];
      const nextIndex = userSequence.length;
      const isCorrect = sequence[nextIndex] === padId;

      clearTimeout(padTimerRef.current);
      setActivePad(padId);
      padTimerRef.current = setTimeout(() => setActivePad(null), 210);

      if (!isCorrect) {
        playErrorTone();
        setErrorFlash(true);
        clearTimeout(errorTimerRef.current);
        errorTimerRef.current = setTimeout(() => setErrorFlash(false), 380);

        if (strictMode) {
          runIdRef.current += 1;
          setGameOver(true);
          setGameActive(false);
          setStatusMessage(
            `Wrong tile on step ${nextIndex + 1}. Final streak: ${score}.`,
          );
          addToast({
            message: 'Wrong tile — run ended.',
            type: 'error',
          });
          if (score > highScore) {
            setHighScore(score);
            saveHighScore(score);
            addToast({ message: 'New best streak saved!', type: 'success' });
          }
        } else {
          // Forgiving mode: replay the current sequence for another try.
          const runId = runIdRef.current;
          setUserSequence([]);
          setIsPlaying(true);
          setStatusMessage('Not quite — watch the pattern again.');
          setTimeout(() => {
            if (runIdRef.current === runId) {
              playSequence(sequence, runId);
            }
          }, 700);
        }
        return;
      }

      if (pad) playTone(pad.freq, 220);

      const nextUserSeq = [...userSequence, padId];
      setUserSequence(nextUserSeq);

      if (nextUserSeq.length === sequence.length) {
        const completedStreak = sequence.length;
        setScore(completedStreak);
        if (completedStreak > highScore) {
          setHighScore(completedStreak);
          saveHighScore(completedStreak);
        }

        const runId = runIdRef.current;
        setIsPlaying(true);
        setStatusMessage('Nice! Adding one more step…');
        const nextSeq = [...sequence, pickRandomPad()];
        setTimeout(() => {
          if (runIdRef.current !== runId) return;
          setSequence(nextSeq);
          setUserSequence([]);
          playSequence(nextSeq, runId);
        }, 720);
      }
    },
    [
      gameActive,
      isPlaying,
      gameOver,
      userSequence,
      sequence,
      strictMode,
      score,
      highScore,
      playTone,
      playErrorTone,
      playSequence,
      addToast,
    ],
  );

  // Keyboard 1–4 controls for the four pads; Space starts when idle.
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

      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx !== -1) {
        if (gameActive && !isPlaying && !gameOver) {
          e.preventDefault();
          handlePadPress(PADS[idx].id);
        }
        return;
      }

      if (!gameActive && (e.code === 'Space' || e.key === ' ')) {
        if (tag === 'button' || tag === 'a') return;
        e.preventDefault();
        startGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameActive, isPlaying, gameOver, handlePadPress, startGame]);

  useEffect(() => {
    const currentAudio = audioCtxRef;
    return () => {
      runIdRef.current += 1;
      clearTimeout(padTimerRef.current);
      clearTimeout(errorTimerRef.current);
      if (currentAudio.current) {
        currentAudio.current.close().catch(() => {});
      }
    };
  }, []);

  const canInput = gameActive && !isPlaying && !gameOver;

  const statusChip = gameActive
    ? isPlaying
      ? { label: 'Watching', cls: 'sapp-chip-brass' }
      : { label: 'Your turn', cls: 'sapp-chip-sage' }
    : gameOver
      ? { label: 'Round over', cls: 'sapp-chip-terra' }
      : { label: 'Ready', cls: 'sapp-chip-neutral' };

  return (
    <StudioSurface>
      <Seo
        title="Simon Says | Fezcodex"
        description="Train your memory by repeating musical color sequences across four Studio Daylight tones with keyboard controls and strict mode."
        keywords={[
          'Fezcodex',
          'simon says',
          'memory game',
          'color sequence',
          'audio memory',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">MEMORY · SEQUENCE</p>
            <h1 className="std-title">Simon says</h1>
            <p className="std-intro">
              Watch and listen as the four pads chime in order, then repeat the
              sequence back. Every completed round adds one more step.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-pill"
              aria-pressed={soundEnabled}
              onClick={() => setSoundEnabled((prev) => !prev)}
            >
              {soundEnabled ? (
                <SpeakerHighIcon weight="bold" size={16} aria-hidden="true" />
              ) : (
                <SpeakerSlashIcon weight="bold" size={16} aria-hidden="true" />
              )}
              {soundEnabled ? 'Sound on' : 'Muted'}
            </button>
          </div>
        </header>

        <div className="sapp-grid">
          <section
            className="sapp-stage std-flow sim-stage"
            aria-labelledby="sim-board-heading"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="sim-board-heading" className="sapp-sr">
              Sequence pads
            </h2>

            <div className="sim-stage-bar">
              <div className="sim-stage-bar-group">
                <span className={`sapp-chip ${statusChip.cls}`}>
                  {statusChip.label}
                </span>
                {strictMode && (
                  <span className="sapp-chip sapp-chip-neutral">
                    <ShieldCheckIcon
                      weight="fill"
                      size={14}
                      aria-hidden="true"
                    />
                    Strict
                  </span>
                )}
              </div>
              <span className="sapp-chip sapp-chip-neutral">
                Streak: {score}
              </span>
            </div>

            <div className="sim-pad-shell">
              <div
                className={`sim-board${errorFlash ? ' is-error' : ''}`}
                role="group"
                aria-label="Four color tones"
              >
                {PADS.map((pad) => {
                  const isLit = activePad === pad.id;
                  const isDimmed = activePad !== null && !isLit;
                  return (
                    <button
                      key={pad.id}
                      type="button"
                      disabled={!canInput}
                      onPointerDown={(e) => {
                        if (e.button === 0 && canInput) {
                          handlePadPress(pad.id);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (
                          (e.key === 'Enter' || e.key === ' ') &&
                          !e.repeat &&
                          canInput
                        ) {
                          e.preventDefault();
                          handlePadPress(pad.id);
                        }
                      }}
                      aria-label={`${pad.label} pad, key ${pad.key}, note ${pad.note}`}
                      className={`sim-pad sim-pad-${pad.id}${isLit ? ' is-lit' : ''}${isDimmed ? ' is-dimmed' : ''}`}
                    >
                      <span className="sim-pad-key" aria-hidden="true">
                        {pad.key}
                      </span>
                      <span className="sim-pad-meta">
                        <span className="sim-pad-name">{pad.label}</span>
                        <span className="sim-pad-note">{pad.note}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="sim-progress" aria-hidden="true">
                {sequence.map((_, idx) => {
                  const isDone = idx < userSequence.length;
                  const isNext = canInput && idx === userSequence.length;
                  return (
                    <span
                      key={idx}
                      className={`sim-dot${isDone ? ' is-done' : ''}${isNext ? ' is-next' : ''}`}
                    />
                  );
                })}
              </div>

              <p className="sim-status-banner" role="status" aria-live="polite">
                {statusMessage}
              </p>
            </div>

            <div className="sim-stage-actions">
              {!gameActive ? (
                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={startGame}
                >
                  <PlayIcon weight="fill" size={16} aria-hidden="true" />
                  {gameOver ? 'Play again' : 'Start game'}
                </button>
              ) : (
                <>
                  {!strictMode && !isPlaying && (
                    <button
                      type="button"
                      className="sapp-btn-glass"
                      onClick={() => {
                        const runId = runIdRef.current;
                        setUserSequence([]);
                        playSequence(sequence, runId);
                      }}
                    >
                      <ArrowCounterClockwiseIcon
                        weight="bold"
                        size={15}
                        aria-hidden="true"
                      />
                      Replay pattern
                    </button>
                  )}
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={stopGame}
                  >
                    <StopIcon weight="fill" size={15} aria-hidden="true" />
                    Stop
                  </button>
                </>
              )}
            </div>
          </section>

          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="sim-score-heading">
              <div className="sapp-card-head">
                <h2 id="sim-score-heading">Progress</h2>
                <span className="sapp-chip sapp-chip-sage">
                  <TrophyIcon weight="fill" size={14} aria-hidden="true" />
                  Best: {highScore}
                </span>
              </div>

              <dl className="sapp-stats">
                <div>
                  <dt>Current streak</dt>
                  <dd>{score}</dd>
                </div>
                <div>
                  <dt>Best streak</dt>
                  <dd>{highScore}</dd>
                </div>
                <div>
                  <dt>Pattern length</dt>
                  <dd>{sequence.length || '—'}</dd>
                </div>
              </dl>
            </section>

            <section
              className="sapp-card"
              aria-labelledby="sim-settings-heading"
            >
              <h2 id="sim-settings-heading">Settings</h2>
              <div className="sim-controls-list">
                <button
                  type="button"
                  className="sapp-toggle"
                  aria-pressed={soundEnabled}
                  onClick={() => setSoundEnabled((prev) => !prev)}
                >
                  <span className="sim-toggle-copy">
                    <span className="sim-toggle-title">Audio tones</span>
                    <span className="sim-toggle-desc">
                      Play harmonic Web Audio notes for each pad
                    </span>
                  </span>
                  <span className="sapp-switch" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  className="sapp-toggle"
                  aria-pressed={strictMode}
                  onClick={() => setStrictMode((prev) => !prev)}
                >
                  <span className="sim-toggle-copy">
                    <span className="sim-toggle-title">Strict mode</span>
                    <span className="sim-toggle-desc">
                      {strictMode
                        ? 'One mistake ends the run immediately'
                        : 'Mistakes replay the current pattern for another try'}
                    </span>
                  </span>
                  <span className="sapp-switch" aria-hidden="true" />
                </button>
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="sim-how-heading">
              <h2 id="sim-how-heading">How to play</h2>
              <ul className="sim-rules">
                <li>
                  <span className="sim-rule-num">1</span>
                  <span>
                    Watch the four pads light up and listen to their tones.
                  </span>
                </li>
                <li>
                  <span className="sim-rule-num">2</span>
                  <span>
                    Repeat the sequence by clicking the pads or pressing keys{' '}
                    <kbd className="sapp-kbd">1</kbd>–
                    <kbd className="sapp-kbd">4</kbd>.
                  </span>
                </li>
                <li>
                  <span className="sim-rule-num">3</span>
                  <span>
                    Each round adds one more step and gently picks up speed.
                    Your best streak is saved automatically.
                  </span>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default SimonSaysPage;

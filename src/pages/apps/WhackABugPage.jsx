import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  BugIcon,
  PlayIcon,
  StopIcon,
  ArrowsClockwiseIcon,
  FireIcon,
  TimerIcon,
  TrophyIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './WhackABug.css';

const HOLE_COUNT = 9;
const GAME_DURATION = 30;
const BEST_STORAGE_KEY = 'fez_whack_a_bug_best';

const DIFFICULTIES = [
  {
    id: 'chill',
    label: 'Chill',
    minShow: 950,
    maxShow: 1350,
    minGap: 280,
    maxGap: 520,
    points: 10,
    note: 'Generous timing windows, 10 pts base per hit.',
  },
  {
    id: 'normal',
    label: 'Normal',
    minShow: 620,
    maxShow: 980,
    minGap: 180,
    maxGap: 360,
    points: 10,
    note: 'Classic arcade rhythm, 10 pts base per hit.',
  },
  {
    id: 'turbo',
    label: 'Turbo',
    minShow: 400,
    maxShow: 660,
    minGap: 90,
    maxGap: 220,
    points: 15,
    note: 'Rapid pops with 15 pts base per hit.',
  },
];

const COMBO_TIERS = [
  { mult: 1, minStreak: 0, label: '0–2 hits' },
  { mult: 2, minStreak: 3, label: '3–5 hits' },
  { mult: 3, minStreak: 6, label: '6–9 hits' },
  { mult: 4, minStreak: 10, label: '10+ hits' },
];

function getMultiplier(streak) {
  if (streak >= 10) return 4;
  if (streak >= 6) return 3;
  if (streak >= 3) return 2;
  return 1;
}

function loadHighScores() {
  try {
    const raw = localStorage.getItem(BEST_STORAGE_KEY);
    if (!raw) return { chill: 0, normal: 0, turbo: 0 };
    const parsed = JSON.parse(raw);
    return {
      chill: Number(parsed?.chill) || 0,
      normal: Number(parsed?.normal) || 0,
      turbo: Number(parsed?.turbo) || 0,
    };
  } catch {
    return { chill: 0, normal: 0, turbo: 0 };
  }
}

function saveHighScores(scores) {
  try {
    localStorage.setItem(BEST_STORAGE_KEY, JSON.stringify(scores));
  } catch {
    // Ignore storage errors
  }
}

const WhackABugPage = () => {
  const [difficultyId, setDifficultyId] = useState('normal');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [activeHole, setActiveHole] = useState(null);
  const [gameActive, setGameActive] = useState(false);
  const [roundEnded, setRoundEnded] = useState(false);

  const [streak, setStreak] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [feedback, setFeedback] = useState(null); // { index, type: 'hit'|'miss', points? }
  const [isNewBest, setIsNewBest] = useState(false);
  const [highScores, setHighScores] = useState(loadHighScores);

  const difficulty =
    DIFFICULTIES.find((d) => d.id === difficultyId) || DIFFICULTIES[1];
  const currentBest = highScores[difficulty.id] || 0;
  const multiplier = getMultiplier(streak);

  const activeRef = useRef(false);
  const activeHoleRef = useRef(null);
  const lastHoleRef = useRef(null);
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const difficultyRef = useRef(difficulty);
  const highScoresRef = useRef(highScores);

  const countdownRef = useRef(null);
  const bugHideRef = useRef(null);
  const nextSpawnRef = useRef(null);
  const feedbackTimerRef = useRef(null);

  useEffect(() => {
    difficultyRef.current = difficulty;
  }, [difficulty]);

  useEffect(() => {
    highScoresRef.current = highScores;
  }, [highScores]);

  const clearTimers = useCallback(() => {
    clearInterval(countdownRef.current);
    clearTimeout(bugHideRef.current);
    clearTimeout(nextSpawnRef.current);
    clearTimeout(feedbackTimerRef.current);
  }, []);

  const endGame = useCallback(
    (completed = true) => {
      activeRef.current = false;
      activeHoleRef.current = null;
      clearTimers();
      setGameActive(false);
      setActiveHole(null);

      if (completed) {
        setRoundEnded(true);
        const diffKey = difficultyRef.current.id;
        const finalScore = scoreRef.current;
        const prevBest = highScoresRef.current[diffKey] || 0;
        if (finalScore > prevBest) {
          const next = { ...highScoresRef.current, [diffKey]: finalScore };
          setHighScores(next);
          saveHighScores(next);
          setIsNewBest(true);
        }
      }
    },
    [clearTimers],
  );

  const scheduleNextBug = useCallback((delayMs) => {
    clearTimeout(nextSpawnRef.current);
    nextSpawnRef.current = setTimeout(() => {
      if (!activeRef.current) return;
      const preset = difficultyRef.current;

      let nextHole;
      do {
        nextHole = Math.floor(Math.random() * HOLE_COUNT);
      } while (nextHole === lastHoleRef.current);

      lastHoleRef.current = nextHole;
      activeHoleRef.current = nextHole;
      setActiveHole(nextHole);

      const visibleMs =
        Math.random() * (preset.maxShow - preset.minShow) + preset.minShow;

      clearTimeout(bugHideRef.current);
      bugHideRef.current = setTimeout(() => {
        if (!activeRef.current) return;
        // Bug escaped without being whacked -> break streak.
        activeHoleRef.current = null;
        setActiveHole(null);
        streakRef.current = 0;
        setStreak(0);
        const gap =
          Math.random() * (preset.maxGap - preset.minGap) + preset.minGap;
        scheduleNextBug(gap);
      }, visibleMs);
    }, delayMs);
  }, []);

  const startGame = useCallback(() => {
    clearTimers();
    scoreRef.current = 0;
    streakRef.current = 0;
    lastHoleRef.current = null;
    activeHoleRef.current = null;
    activeRef.current = true;

    setScore(0);
    setStreak(0);
    setBestCombo(0);
    setHits(0);
    setMisses(0);
    setFeedback(null);
    setIsNewBest(false);
    setRoundEnded(false);
    setTimeLeft(GAME_DURATION);
    setActiveHole(null);
    setGameActive(true);

    scheduleNextBug(250);

    countdownRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          endGame(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [clearTimers, scheduleNextBug, endGame]);

  const stopGame = useCallback(() => {
    endGame(false);
    setTimeLeft(GAME_DURATION);
    setRoundEnded(false);
    setFeedback(null);
  }, [endGame]);

  const handleDifficultyChange = (id) => {
    if (gameActive) return;
    setDifficultyId(id);
    setRoundEnded(false);
    setIsNewBest(false);
    setTimeLeft(GAME_DURATION);
  };

  const triggerFeedback = useCallback((payload) => {
    clearTimeout(feedbackTimerRef.current);
    setFeedback(payload);
    feedbackTimerRef.current = setTimeout(() => {
      setFeedback(null);
    }, 340);
  }, []);

  const handleHolePress = useCallback(
    (index) => {
      if (!activeRef.current) return;

      if (index === activeHoleRef.current) {
        const nextStreak = streakRef.current + 1;
        const mult = getMultiplier(nextStreak);
        const gained = difficultyRef.current.points * mult;

        streakRef.current = nextStreak;
        scoreRef.current += gained;
        activeHoleRef.current = null;

        setStreak(nextStreak);
        setBestCombo((prev) => Math.max(prev, nextStreak));
        setHits((prev) => prev + 1);
        setScore(scoreRef.current);
        setActiveHole(null);
        clearTimeout(bugHideRef.current);

        triggerFeedback({ index, type: 'hit', points: gained });
        scheduleNextBug(110);
      } else {
        streakRef.current = 0;
        setStreak(0);
        setMisses((prev) => prev + 1);
        triggerFeedback({ index, type: 'miss' });
      }
    },
    [scheduleNextBug, triggerFeedback],
  );

  // Keyboard support: keys 1-9 whack holes, Space starts a round when idle.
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

      if (activeRef.current && e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        handleHolePress(Number(e.key) - 1);
      } else if (!activeRef.current && (e.code === 'Space' || e.key === ' ')) {
        if (tag === 'button' || tag === 'a') return;
        e.preventDefault();
        startGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleHolePress, startGame]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const totalAttempts = hits + misses;
  const accuracy =
    totalAttempts > 0 ? Math.round((hits / totalAttempts) * 100) : 100;
  const timePct = (timeLeft / GAME_DURATION) * 100;
  const comboChipClass =
    multiplier >= 4
      ? 'sapp-chip-terra'
      : multiplier === 3
        ? 'sapp-chip-sage'
        : multiplier === 2
          ? 'sapp-chip-brass'
          : 'sapp-chip-neutral';

  return (
    <StudioSurface>
      <Seo
        title="Whack-a-Bug | Fezcodex"
        description="Test your reflexes by squashing bugs on a 3x3 board with Chill, Normal, and Turbo speeds plus combo multipliers."
        keywords={['Fezcodex', 'whack a bug', 'game', 'reflexes', 'fun']}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">ARCADE · REFLEX</p>
            <h1 className="std-title">Whack-a-bug</h1>
            <p className="std-intro">
              Squash bugs as they pop out of the board before the 30-second
              clock runs out. Chain consecutive hits to raise your combo
              multiplier up to 4×.
            </p>
          </div>
          <div className="sapp-head-actions">
            <div
              className="sapp-tabs"
              role="group"
              aria-label="Difficulty speed"
            >
              {DIFFICULTIES.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="sapp-tab"
                  aria-pressed={difficultyId === preset.id}
                  disabled={gameActive}
                  onClick={() => handleDifficultyChange(preset.id)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="sapp-grid">
          <section
            className="sapp-stage std-flow wab-stage"
            aria-labelledby="wab-board-heading"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="wab-board-heading" className="sapp-sr">
              Game board
            </h2>

            <div className="wab-hud">
              <div className="wab-hud-group">
                <span className="sapp-chip sapp-chip-neutral">
                  Score: {score}
                </span>
                <span className={`sapp-chip ${comboChipClass}`}>
                  <FireIcon weight="fill" size={14} aria-hidden="true" />
                  {multiplier}× combo{streak > 0 ? ` (${streak})` : ''}
                </span>
              </div>

              <span
                className={`sapp-chip ${timeLeft <= 5 && gameActive ? 'sapp-chip-terra' : 'sapp-chip-neutral'}`}
              >
                <TimerIcon weight="bold" size={14} aria-hidden="true" />
                {timeLeft}s
              </span>
            </div>

            <div className="wab-timer-track" aria-hidden="true">
              <div
                className={`wab-timer-fill${timeLeft <= 5 && gameActive ? ' is-low' : ''}`}
                style={{ width: `${timePct}%` }}
              />
            </div>

            <div className="wab-board-wrap">
              <div className="wab-board" role="group" aria-label="3 by 3 board">
                {Array.from({ length: HOLE_COUNT }, (_, index) => {
                  const hasBug = activeHole === index;
                  const isHit =
                    feedback?.index === index && feedback.type === 'hit';
                  const isMiss =
                    feedback?.index === index && feedback.type === 'miss';
                  return (
                    <button
                      key={index}
                      type="button"
                      disabled={!gameActive}
                      onPointerDown={(e) => {
                        if (e.button === 0) handleHolePress(index);
                      }}
                      onKeyDown={(e) => {
                        if (
                          (e.key === 'Enter' || e.key === ' ') &&
                          !e.repeat
                        ) {
                          e.preventDefault();
                          handleHolePress(index);
                        }
                      }}
                      aria-label={`Hole ${index + 1}${hasBug ? ', bug active' : ''}`}
                      className={`wab-hole${hasBug ? ' is-active' : ''}${isHit ? ' is-hit' : ''}${isMiss ? ' is-miss' : ''}`}
                    >
                      <span className="wab-hole-key" aria-hidden="true">
                        {index + 1}
                      </span>
                      <span className="wab-hole-nest" aria-hidden="true" />
                      {hasBug && (
                        <span className="wab-bug" aria-hidden="true">
                          <BugIcon size={46} weight="fill" />
                        </span>
                      )}
                      {isHit && (
                        <span className="wab-pop-score" aria-hidden="true">
                          +{feedback.points}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {roundEnded && !gameActive && (
                <div className="wab-overlay" role="status" aria-live="polite">
                  {isNewBest && (
                    <span className="sapp-chip sapp-chip-sage">
                      <TrophyIcon weight="fill" size={14} aria-hidden="true" />
                      New {difficulty.label} high score
                    </span>
                  )}
                  <h3>Time&apos;s up</h3>
                  <p className="wab-overlay-score">{score}</p>
                  <div className="wab-overlay-meta">
                    <span className="sapp-chip sapp-chip-neutral">
                      {hits} squashed
                    </span>
                    <span className="sapp-chip sapp-chip-neutral">
                      {accuracy}% accuracy
                    </span>
                    <span className="sapp-chip sapp-chip-brass">
                      Best streak: {bestCombo}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="sapp-btn-main"
                    onClick={startGame}
                  >
                    <ArrowsClockwiseIcon
                      weight="bold"
                      size={16}
                      aria-hidden="true"
                    />
                    Play again
                  </button>
                </div>
              )}
            </div>

            <div className="wab-stage-foot">
              <p className="wab-preset-note">{difficulty.note}</p>
              {!gameActive ? (
                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={startGame}
                >
                  <PlayIcon weight="fill" size={16} aria-hidden="true" />
                  {roundEnded ? 'Play again' : 'Start round'}
                </button>
              ) : (
                <button
                  type="button"
                  className="sapp-btn-glass"
                  onClick={stopGame}
                >
                  <StopIcon weight="fill" size={15} aria-hidden="true" />
                  End round
                </button>
              )}
            </div>
          </section>

          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="wab-stats-heading">
              <div className="sapp-card-head">
                <h2 id="wab-stats-heading">Session stats</h2>
                <span className="sapp-chip sapp-chip-sage">
                  <TrophyIcon weight="fill" size={14} aria-hidden="true" />
                  Best ({difficulty.label}): {currentBest}
                </span>
              </div>

              <dl className="sapp-stats">
                <div>
                  <dt>Score</dt>
                  <dd>{score}</dd>
                </div>
                <div>
                  <dt>Squashed</dt>
                  <dd>{hits}</dd>
                </div>
                <div>
                  <dt>Best streak</dt>
                  <dd>{bestCombo}</dd>
                </div>
                <div>
                  <dt>Accuracy</dt>
                  <dd>{totalAttempts > 0 ? `${accuracy}%` : '—'}</dd>
                </div>
              </dl>

              <div className="sapp-sunken">
                <span className="sapp-label">High scores by speed</span>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '8px',
                    marginTop: '6px',
                  }}
                >
                  {DIFFICULTIES.map((preset) => (
                    <span
                      key={preset.id}
                      className={`sapp-chip ${preset.id === difficultyId ? 'sapp-chip-brass' : 'sapp-chip-neutral'}`}
                    >
                      {preset.label}: {highScores[preset.id] || 0}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="wab-combo-heading">
              <div className="sapp-card-head">
                <h2 id="wab-combo-heading">Combo multiplier</h2>
                <span className={`sapp-chip ${comboChipClass}`}>
                  Current: {multiplier}×
                </span>
              </div>
              <div className="wab-combo-ladder">
                {COMBO_TIERS.map((tier) => (
                  <div
                    key={tier.mult}
                    className={`wab-combo-step${multiplier === tier.mult ? ' is-current' : ''}`}
                  >
                    <strong>{tier.mult}×</strong>
                    <span>{tier.label}</span>
                  </div>
                ))}
              </div>
              <p className="wab-preset-note">
                Missing a hole or letting a bug slip back down resets your
                streak to 1×. Click directly or press keys{' '}
                <kbd className="sapp-kbd">1</kbd>–
                <kbd className="sapp-kbd">9</kbd> to whack.
              </p>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default WhackABugPage;

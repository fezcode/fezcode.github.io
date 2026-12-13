import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ArrowsClockwiseIcon,
  TrophyIcon,
  EyeIcon,
  EyeSlashIcon,
  FireIcon,
  CardsThreeIcon,
} from '@phosphor-icons/react';
import { motion, AnimatePresence } from 'framer-motion';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import { useAchievements } from '../../context/AchievementContext';
import { useAnimation } from '../../context/AnimationContext';
import '../../styles/StudioApp.css';
import './CardGame.css';

// ---------------------------------------------------------------------------
// Higher or Lower, in the Studio (Daylight) style: warm tactile playing cards
// on the colour-field stage, live remaining-deck probability hints, streak and
// best score persistence, recent card trail, and Up/Down keyboard controls.
// ---------------------------------------------------------------------------

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = [
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
  'A',
];
const BEST_SCORE_KEY = 'fezcodex_cardgame_best_v1';

const shuffleDeck = (cards) => {
  const arr = [...cards];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const createDeck = () => {
  const deck = [];
  for (const suit of SUITS) {
    for (let i = 0; i < RANKS.length; i++) {
      deck.push({
        id: `${RANKS[i]}${suit}`,
        suit,
        rank: RANKS[i],
        value: i + 2,
      });
    }
  }
  return shuffleDeck(deck);
};

const loadBestScore = () => {
  try {
    const val = Number(localStorage.getItem(BEST_SCORE_KEY));
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
};

const CardGamePage = () => {
  const { addToast } = useToast();
  const { unlockAchievement } = useAchievements();
  const { reduceMotion } = useAnimation();

  const [deck, setDeck] = useState([]);
  const [currentCard, setCurrentCard] = useState(null);
  const [nextCard, setNextCard] = useState(null);
  const [history, setHistory] = useState([]);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(loadBestScore);
  const [gameOver, setGameOver] = useState(false);
  const [deckCleared, setDeckCleared] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [verdict, setVerdict] = useState(null); // null | { tone, text }
  const [showOdds, setShowOdds] = useState(true);

  const timerRef = useRef(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const startGame = useCallback(
    (notify = true) => {
      clearTimer();
      const freshDeck = createDeck();
      const firstCard = freshDeck.pop();
      setDeck(freshDeck);
      setCurrentCard(firstCard);
      setNextCard(null);
      setHistory([firstCard]);
      setScore(0);
      setGameOver(false);
      setDeckCleared(false);
      setIsProcessing(false);
      setVerdict(null);
      if (notify) {
        addToast({ message: 'Fresh 52-card deck shuffled.', type: 'info' });
      }
    },
    [addToast, clearTimer],
  );

  useEffect(() => {
    startGame(false);
  }, [startGame]);

  const updateBest = useCallback((candidate) => {
    setBestScore((prev) => {
      if (candidate > prev) {
        try {
          localStorage.setItem(BEST_SCORE_KEY, String(candidate));
        } catch {
          // Ignore storage quota errors
        }
        return candidate;
      }
      return prev;
    });
  }, []);

  const checkAchievements = useCallback(
    (finalScore) => {
      if (finalScore > 20) unlockAchievement('legendary_gambler');
      if (finalScore > 14) unlockAchievement('high_roller');
      if (finalScore > 7) unlockAchievement('card_shark');
    },
    [unlockAchievement],
  );

  const handleGuess = useCallback(
    (guess) => {
      if (gameOver || !currentCard || isProcessing) return;
      if (deck.length === 0) {
        setDeckCleared(true);
        setGameOver(true);
        checkAchievements(score);
        return;
      }

      setIsProcessing(true);
      const nextDeck = [...deck];
      const drawnNextCard = nextDeck.pop();
      setDeck(nextDeck);
      setNextCard(drawnNextCard);

      const isHigher = drawnNextCard.value > currentCard.value;
      const isLower = drawnNextCard.value < currentCard.value;
      const isSame = drawnNextCard.value === currentCard.value;

      const correct =
        (guess === 'higher' && isHigher) || (guess === 'lower' && isLower);

      if (isSame) {
        setVerdict({
          tone: 'tie',
          text: `Tie (${drawnNextCard.rank}) — streak stays alive`,
        });
      } else if (correct) {
        setVerdict({
          tone: 'correct',
          text:
            guess === 'higher'
              ? `Higher! ${drawnNextCard.rank}${drawnNextCard.suit} beats ${currentCard.rank}${currentCard.suit}`
              : `Lower! ${drawnNextCard.rank}${drawnNextCard.suit} is under ${currentCard.rank}${currentCard.suit}`,
        });
      } else {
        setVerdict({
          tone: 'wrong',
          text: `Missed — drew ${drawnNextCard.rank}${drawnNextCard.suit}`,
        });
      }

      timerRef.current = setTimeout(() => {
        if (isSame) {
          setCurrentCard(drawnNextCard);
          setHistory((prev) => [drawnNextCard, ...prev].slice(0, 12));
          setNextCard(null);
          setVerdict(null);
          if (nextDeck.length === 0) {
            setDeckCleared(true);
            setGameOver(true);
            checkAchievements(score);
            addToast({
              message: 'You cleared the entire deck!',
              type: 'success',
            });
          } else {
            addToast({ message: 'Tie — your streak is safe.', type: 'warning' });
          }
          setIsProcessing(false);
          return;
        }

        if (correct) {
          const nextScore = score + 1;
          setScore(nextScore);
          updateBest(nextScore);
          setCurrentCard(drawnNextCard);
          setHistory((prev) => [drawnNextCard, ...prev].slice(0, 12));
          setNextCard(null);
          setVerdict(null);

          if (nextDeck.length === 0) {
            setDeckCleared(true);
            setGameOver(true);
            checkAchievements(nextScore);
            addToast({
              message: 'You cleared the entire 52-card deck!',
              type: 'success',
            });
          }
        } else {
          setHistory((prev) => [drawnNextCard, ...prev].slice(0, 12));
          setGameOver(true);
          checkAchievements(score);
          addToast({
            message: `Run ended with a streak of ${score}.`,
            type: 'error',
          });
        }
        setIsProcessing(false);
      }, 620);
    },
    [
      gameOver,
      currentCard,
      isProcessing,
      deck,
      score,
      checkAchievements,
      updateBest,
      addToast,
    ],
  );

  // Keyboard shortcuts: ArrowUp = Higher, ArrowDown = Lower, Enter/R = Deal again
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable
      )
        return;

      if (!gameOver && !isProcessing) {
        if (e.key === 'ArrowUp' || e.key === 'h' || e.key === 'H') {
          e.preventDefault();
          handleGuess('higher');
        } else if (e.key === 'ArrowDown' || e.key === 'l' || e.key === 'L') {
          e.preventDefault();
          handleGuess('lower');
        }
      } else if (gameOver && (e.key === 'Enter' || e.key === 'r' || e.key === 'R')) {
        if (tag === 'button' || tag === 'a') return;
        e.preventDefault();
        startGame(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameOver, isProcessing, handleGuess, startGame]);

  // Exact probability calculated from remaining cards in deck
  const odds = useMemo(() => {
    if (!currentCard || deck.length === 0) {
      return {
        higherCount: 0,
        lowerCount: 0,
        tieCount: 0,
        higherPct: 0,
        lowerPct: 0,
        tiePct: 0,
      };
    }
    let higherCount = 0;
    let lowerCount = 0;
    let tieCount = 0;
    for (const c of deck) {
      if (c.value > currentCard.value) higherCount++;
      else if (c.value < currentCard.value) lowerCount++;
      else tieCount++;
    }
    const total = deck.length;
    return {
      higherCount,
      lowerCount,
      tieCount,
      higherPct: Math.round((higherCount / total) * 100),
      lowerPct: Math.round((lowerCount / total) * 100),
      tiePct: Math.round((tieCount / total) * 100),
    };
  }, [currentCard, deck]);

  const renderCardFace = (card, stateTone = null, isReveal = false) => {
    if (!card) return null;
    const isRed = card.suit === '♥' || card.suit === '♦';
    return (
      <motion.div
        key={card.id}
        initial={
          reduceMotion
            ? false
            : isReveal
              ? { y: 18, scale: 0.92, opacity: 0 }
              : { scale: 0.96, opacity: 0 }
        }
        animate={{ y: 0, scale: 1, opacity: 1 }}
        exit={reduceMotion ? undefined : { opacity: 0, scale: 0.94 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className={`cg-card ${isRed ? 'is-red' : 'is-ink'}${
          stateTone ? ` is-${stateTone}` : ''
        }`}
        aria-label={`${card.rank} of ${
          card.suit === '♠'
            ? 'Spades'
            : card.suit === '♥'
              ? 'Hearts'
              : card.suit === '♦'
                ? 'Diamonds'
                : 'Clubs'
        }`}
      >
        <div className="cg-corner">
          <span className="cg-rank">{card.rank}</span>
          <span className="cg-suit-sm" aria-hidden="true">
            {card.suit}
          </span>
        </div>

        <div className="cg-suit-center" aria-hidden="true">
          {card.suit}
        </div>

        <div className="cg-corner cg-corner-bottom" aria-hidden="true">
          <span className="cg-rank">{card.rank}</span>
          <span className="cg-suit-sm">{card.suit}</span>
        </div>
      </motion.div>
    );
  };

  return (
    <StudioSurface>
      <Seo
        title="Higher or Lower | Fezcodex"
        description="Guess whether the next card drawn from a 52-card deck is higher or lower, with live deck probability hints and streak tracking."
        keywords={[
          'Fezcodex',
          'card game',
          'higher or lower',
          'probability',
          'playing cards',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">GAMES · PROBABILITY</p>
            <h1 className="std-title">Higher or lower</h1>
            <p className="std-intro">
              Call whether the next card drawn from a 52-card deck will be
              higher or lower. Aces play high, and ties keep your streak alive.
            </p>
          </div>

          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => setShowOdds((v) => !v)}
              aria-pressed={showOdds}
            >
              {showOdds ? (
                <>
                  <EyeSlashIcon weight="bold" aria-hidden="true" /> Hide odds
                </>
              ) : (
                <>
                  <EyeIcon weight="bold" aria-hidden="true" /> Show odds
                </>
              )}
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => startGame(true)}
            >
              <ArrowsClockwiseIcon weight="bold" aria-hidden="true" /> New deck
            </button>
          </div>
        </header>

        <div className="sapp-grid">
          {/* Card Stage */}
          <section
            className="sapp-stage std-flow cg-stage"
            aria-labelledby="cg-stage-heading"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="cg-stage-heading" className="sapp-sr">
              Card table
            </h2>

            <div className="cg-stage-top">
              <div className="cg-streak-pill" aria-live="polite">
                <FireIcon weight="fill" aria-hidden="true" />
                <span>Streak</span>
                <strong>{score}</strong>
              </div>
              <div className="cg-deck-pill">
                <CardsThreeIcon
                  weight="bold"
                  aria-hidden="true"
                  style={{ verticalAlign: '-2px', marginRight: 6 }}
                />
                {deck.length} {deck.length === 1 ? 'card' : 'cards'} left
              </div>
            </div>

            <div className="cg-table">
              <div className="cg-card-slot">
                <span className="cg-slot-label">Current card</span>
                <AnimatePresence mode="wait">
                  {renderCardFace(currentCard)}
                </AnimatePresence>
              </div>

              <div className="cg-vs-col" aria-hidden="true">
                <div className="cg-vs-badge">vs</div>
              </div>

              <div className="cg-card-slot">
                <span className="cg-slot-label">Next draw</span>
                <AnimatePresence mode="wait">
                  {nextCard ? (
                    renderCardFace(nextCard, verdict?.tone || null, true)
                  ) : (
                    <motion.div
                      key="card-back"
                      initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduceMotion ? undefined : { opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="cg-card-back"
                      aria-label="Face-down next card"
                    >
                      <div className="cg-card-back-inner">
                        <span className="cg-card-back-mark">?</span>
                        <span className="cg-card-back-sub">
                          {deck.length} in deck
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="cg-verdict" aria-live="polite">
              {verdict && (
                <span
                  className={`sapp-chip ${
                    verdict.tone === 'correct'
                      ? 'sapp-chip-sage'
                      : verdict.tone === 'tie'
                        ? 'sapp-chip-brass'
                        : 'sapp-chip-terra'
                  }`}
                >
                  {verdict.text}
                </span>
              )}
            </div>

            {!gameOver ? (
              <>
                <div className="cg-actions">
                  <button
                    type="button"
                    className="cg-guess-btn cg-guess-higher"
                    onClick={() => handleGuess('higher')}
                    disabled={isProcessing}
                  >
                    <ArrowUpIcon weight="bold" size={18} aria-hidden="true" />
                    <span>Higher</span>
                    {showOdds && (
                      <span className="cg-guess-pct">{odds.higherPct}%</span>
                    )}
                  </button>
                  <button
                    type="button"
                    className="cg-guess-btn cg-guess-lower"
                    onClick={() => handleGuess('lower')}
                    disabled={isProcessing}
                  >
                    <ArrowDownIcon weight="bold" size={18} aria-hidden="true" />
                    <span>Lower</span>
                    {showOdds && (
                      <span className="cg-guess-pct">{odds.lowerPct}%</span>
                    )}
                  </button>
                </div>

                <p className="cg-stage-hint">
                  <span>Use</span>
                  <kbd className="sapp-kbd">↑</kbd>
                  <span>for higher or</span>
                  <kbd className="sapp-kbd">↓</kbd>
                  <span>for lower</span>
                </p>
              </>
            ) : (
              <div className="cg-gameover-banner" role="status">
                <TrophyIcon
                  size={34}
                  weight="fill"
                  style={{
                    color: deckCleared
                      ? 'var(--std-accent)'
                      : 'var(--std-terra)',
                  }}
                  aria-hidden="true"
                />
                <h3>
                  {deckCleared
                    ? 'Deck cleared!'
                    : score >= bestScore && score > 0
                      ? 'New personal best!'
                      : 'Streak ended'}
                </h3>
                <p>
                  You called <strong>{score}</strong>{' '}
                  {score === 1 ? 'card' : 'cards'} in a row
                  {bestScore > 0 ? ` · Best streak: ${bestScore}` : ''}.
                </p>
                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={() => startGame(true)}
                >
                  <ArrowsClockwiseIcon weight="bold" aria-hidden="true" /> Deal
                  a new deck
                </button>
              </div>
            )}
          </section>

          {/* Sidebar */}
          <div className="sapp-stack">
            {/* Probability Hint Card */}
            <section className="sapp-card" aria-labelledby="cg-odds-heading">
              <div className="sapp-card-head">
                <h2 id="cg-odds-heading">Deck odds</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  {showOdds ? 'Live count' : 'Hidden'}
                </span>
              </div>

              {showOdds ? (
                <>
                  <div
                    className="cg-odds-bar"
                    role="img"
                    aria-label={`${odds.higherPct}% chance higher, ${odds.tiePct}% tie, ${odds.lowerPct}% lower`}
                  >
                    <div
                      className="cg-odds-seg-higher"
                      style={{ width: `${odds.higherPct}%` }}
                    />
                    <div
                      className="cg-odds-seg-tie"
                      style={{ width: `${odds.tiePct}%` }}
                    />
                    <div
                      className="cg-odds-seg-lower"
                      style={{ width: `${odds.lowerPct}%` }}
                    />
                  </div>

                  <div className="cg-odds-rows">
                    <div className="cg-odds-item is-higher">
                      <span>Higher</span>
                      <strong>{odds.higherPct}%</strong>
                      <small>{odds.higherCount} cards</small>
                    </div>
                    <div className="cg-odds-item">
                      <span>Tie (safe)</span>
                      <strong>{odds.tiePct}%</strong>
                      <small>{odds.tieCount} cards</small>
                    </div>
                    <div className="cg-odds-item is-lower">
                      <span>Lower</span>
                      <strong>{odds.lowerPct}%</strong>
                      <small>{odds.lowerCount} cards</small>
                    </div>
                  </div>
                </>
              ) : (
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.9rem',
                    color: 'var(--std-muted)',
                  }}
                >
                  Probability hints are hidden. Toggle{' '}
                  <strong>Show odds</strong> above if you want live card
                  counting.
                </p>
              )}
            </section>

            {/* Score & Milestones */}
            <section className="sapp-card" aria-labelledby="cg-stats-heading">
              <h2 id="cg-stats-heading">Session &amp; ranks</h2>
              <dl className="sapp-stats">
                <div>
                  <dt>Current streak</dt>
                  <dd>{score}</dd>
                </div>
                <div>
                  <dt>Best streak</dt>
                  <dd>{bestScore}</dd>
                </div>
                <div>
                  <dt>Cards drawn</dt>
                  <dd>{52 - deck.length}</dd>
                </div>
              </dl>

              <div className="cg-milestones">
                <span
                  className={`sapp-chip ${bestScore > 7 || score > 7 ? 'sapp-chip-sage' : 'sapp-chip-neutral'}`}
                >
                  Card Shark · 8+
                </span>
                <span
                  className={`sapp-chip ${bestScore > 14 || score > 14 ? 'sapp-chip-brass' : 'sapp-chip-neutral'}`}
                >
                  High Roller · 15+
                </span>
                <span
                  className={`sapp-chip ${bestScore > 20 || score > 20 ? 'sapp-chip-terra' : 'sapp-chip-neutral'}`}
                >
                  Legendary · 21+
                </span>
              </div>
            </section>

            {/* Recent Cards & Rules */}
            <section className="sapp-card" aria-labelledby="cg-history-heading">
              <h2 id="cg-history-heading">Recent draws</h2>
              <div className="cg-history-list" aria-label="Recently drawn cards">
                {history.map((c) => {
                  const isRed = c.suit === '♥' || c.suit === '♦';
                  return (
                    <span
                      key={c.id}
                      className={`cg-mini-card ${isRed ? 'is-red' : 'is-ink'}`}
                    >
                      {c.rank}
                      {c.suit}
                    </span>
                  );
                })}
              </div>

              <ul className="cg-rules">
                <li>Order runs 2 through 10, J, Q, K, then Ace (highest).</li>
                <li>Matching ranks count as a tie and keep your streak safe.</li>
                <li>
                  Press <kbd className="sapp-kbd">↑</kbd> /{' '}
                  <kbd className="sapp-kbd">↓</kbd> to call, or{' '}
                  <kbd className="sapp-kbd">Enter</kbd> to reshuffle after a
                  run.
                </li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default CardGamePage;

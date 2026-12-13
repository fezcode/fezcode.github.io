import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  CheckIcon,
  CopySimpleIcon,
  SparkleIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './MagicEightBall.css';

const STORAGE_KEY = 'fezcodex_magic_eight_ball_history';

const ANSWERS = [
  // 10 Affirmative
  { text: 'It is certain', short: 'Certain', tone: 'affirmative' },
  { text: 'It is decidedly so', short: 'Decidedly', tone: 'affirmative' },
  { text: 'Without a doubt', short: 'No doubt', tone: 'affirmative' },
  { text: 'Yes, definitely', short: 'Definitely', tone: 'affirmative' },
  { text: 'You may rely on it', short: 'Rely on it', tone: 'affirmative' },
  { text: 'As I see it, yes', short: 'Yes', tone: 'affirmative' },
  { text: 'Most likely', short: 'Likely', tone: 'affirmative' },
  { text: 'Outlook good', short: 'Good', tone: 'affirmative' },
  { text: 'Yes', short: 'Yes', tone: 'affirmative' },
  { text: 'Signs point to yes', short: 'Point yes', tone: 'affirmative' },
  // 5 Neutral
  { text: 'Reply hazy, try again', short: 'Try again', tone: 'neutral' },
  { text: 'Ask again later', short: 'Ask later', tone: 'neutral' },
  { text: 'Better not tell you now', short: 'Not now', tone: 'neutral' },
  { text: 'Cannot predict now', short: 'Unclear', tone: 'neutral' },
  { text: 'Concentrate and ask again', short: 'Ask again', tone: 'neutral' },
  // 5 Negative
  { text: "Don't count on it", short: 'Doubtful', tone: 'negative' },
  { text: 'My reply is no', short: 'No', tone: 'negative' },
  { text: 'My sources say no', short: 'Sources no', tone: 'negative' },
  { text: 'Outlook not so good', short: 'Not good', tone: 'negative' },
  { text: 'Very doubtful', short: 'Very dim', tone: 'negative' },
];

const TONE_META = {
  affirmative: {
    label: 'Affirmative',
    chipClass: 'sapp-chip-sage',
    dieClass: 'is-sage',
    freq: 523.25,
  },
  neutral: {
    label: 'Neutral',
    chipClass: 'sapp-chip-brass',
    dieClass: 'is-brass',
    freq: 392.0,
  },
  negative: {
    label: 'Negative',
    chipClass: 'sapp-chip-terra',
    dieClass: 'is-terra',
    freq: 293.66,
  },
};

const SAMPLE_QUESTIONS = [
  'Should I ship it today?',
  'Will coffee help right now?',
  'Is it time for a break?',
  'Should I take the leap?',
];

function loadHistory() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function playRevealTone(freq) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(
      freq * 1.12,
      ctx.currentTime + 0.16,
    );
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.34);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 450);
  } catch {
    // Audio playback is optional
  }
}

function formatClock(ts) {
  try {
    return new Date(ts).toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

const MagicEightBallPage = () => {
  const { addToast } = useToast();

  const [question, setQuestion] = useState('');
  const [lastAsked, setLastAsked] = useState('');
  const [currentAnswer, setCurrentAnswer] = useState(null);
  const [isShaking, setIsShaking] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [copied, setCopied] = useState(false);
  const [filterTone, setFilterTone] = useState('all');
  const [history, setHistory] = useState(loadHistory);

  const timerRef = useRef(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const shakeOrb = useCallback(
    (overrideQuestion) => {
      if (isShaking) return;
      const rawQ =
        typeof overrideQuestion === 'string' ? overrideQuestion : question;
      const cleanedQ = rawQ.trim();
      const displayQ = cleanedQ || 'Silent question';

      setIsShaking(true);
      setShakeTick((n) => n + 1);
      setCopied(false);
      setLastAsked(displayQ);

      timerRef.current = setTimeout(() => {
        const picked = ANSWERS[Math.floor(Math.random() * ANSWERS.length)];
        setCurrentAnswer(picked);
        setIsShaking(false);

        if (soundOn) {
          playRevealTone(TONE_META[picked.tone].freq);
        }

        const entry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          question: displayQ,
          answer: picked.text,
          tone: picked.tone,
          timestamp: Date.now(),
        };
        setHistory((prev) => [entry, ...prev].slice(0, 30));
      }, 900);
    },
    [isShaking, question, soundOn],
  );

  // Space shakes the orb when focus is not inside a text input or button.
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'Space' && e.key !== ' ') return;
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable
      )
        return;
      if (
        (tag === 'button' || tag === 'a') &&
        !e.target.classList.contains('m8b-orb')
      )
        return;
      e.preventDefault();
      shakeOrb();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shakeOrb]);

  const handleSubmit = (e) => {
    e.preventDefault();
    shakeOrb();
  };

  const copyReading = async (qText, aText, markStage = false) => {
    if (!aText) return;
    const formatted =
      qText && qText !== 'Silent question' ? `${qText} — ${aText}` : aText;
    try {
      await navigator.clipboard.writeText(formatted);
      if (markStage) {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
      addToast({
        title: 'Copied',
        message: 'Oracle reading copied to clipboard.',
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

  const toneCounts = useMemo(() => {
    return history.reduce(
      (acc, item) => {
        if (acc[item.tone] !== undefined) acc[item.tone] += 1;
        return acc;
      },
      { affirmative: 0, neutral: 0, negative: 0 },
    );
  }, [history]);

  const filteredHistory = useMemo(() => {
    if (filterTone === 'all') return history;
    return history.filter((item) => item.tone === filterTone);
  }, [history, filterTone]);

  const activeMeta = currentAnswer ? TONE_META[currentAnswer.tone] : null;

  return (
    <StudioSurface>
      <Seo
        title="Magic 8-Ball | Fezcodex"
        description="Ask a yes-or-no question, shake the tactile oracle orb, and track every reading in your answer history."
        keywords={[
          'Fezcodex',
          'magic 8-ball',
          'decision maker',
          'oracle',
          'fun app',
          'random answer',
        ]}
      />
      <div className="std-page sapp m8b">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">FUN · ORACLE</p>
            <h1 className="std-title">Magic 8-ball</h1>
            <p className="std-intro">
              Ask a yes-or-no question—or keep it in your head—and shake the
              orb. Every reading is logged with its affirmative, neutral, or
              negative lean.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              aria-pressed={soundOn}
              onClick={() => setSoundOn((v) => !v)}
            >
              {soundOn ? (
                <>
                  <SpeakerHighIcon weight="bold" size={16} aria-hidden="true" />
                  Sound on
                </>
              ) : (
                <>
                  <SpeakerSlashIcon
                    weight="bold"
                    size={16}
                    aria-hidden="true"
                  />
                  Sound off
                </>
              )}
            </button>
          </div>
        </header>

        <div className="sapp-grid">
          <section
            className="sapp-stage std-flow m8b-stage"
            aria-labelledby="m8b-stage-title"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="m8b-stage-title" className="sapp-sr">
              Oracle orb
            </h2>

            <div className="m8b-stage-top">
              <span className="sapp-chip sapp-chip-neutral">
                {isShaking
                  ? 'Consulting the orb…'
                  : currentAnswer
                    ? 'Reading settled'
                    : 'Ready to shake'}
              </span>
              {activeMeta && !isShaking && (
                <span className={`sapp-chip ${activeMeta.chipClass}`}>
                  {activeMeta.label}
                </span>
              )}
            </div>

            <div className="m8b-orb-area">
              <span
                key={shakeTick}
                className={`m8b-ripple${shakeTick > 0 ? ' is-on' : ''}`}
                aria-hidden="true"
              />
              <span className="m8b-orb-shadow" aria-hidden="true" />
              <button
                type="button"
                className={`m8b-orb${isShaking ? ' is-shaking' : ''}`}
                onClick={() => shakeOrb()}
                disabled={isShaking}
                aria-label="Shake the Magic 8-Ball"
              >
                <span className="m8b-window" aria-hidden="true">
                  {!currentAnswer && !isShaking ? (
                    <span className="m8b-idle-eight">8</span>
                  ) : (
                    <span
                      className={`m8b-die ${
                        activeMeta ? activeMeta.dieClass : 'is-brass'
                      }${isShaking ? ' is-swirling' : ''}`}
                    >
                      <span className="m8b-die-label">
                        {isShaking ? '…' : currentAnswer?.short}
                      </span>
                    </span>
                  )}
                </span>
              </button>
            </div>

            <div
              className="m8b-answer-box"
              aria-live="polite"
              aria-atomic="true"
            >
              {lastAsked && (
                <p className="m8b-answer-question">“{lastAsked}”</p>
              )}
              <p className="m8b-answer-text">
                {isShaking
                  ? 'Shaking the orb…'
                  : currentAnswer
                    ? currentAnswer.text
                    : 'Tap the orb or press Shake'}
              </p>
            </div>

            <div className="m8b-stage-actions">
              <button
                type="button"
                className="sapp-btn-main"
                onClick={() => shakeOrb()}
                disabled={isShaking}
              >
                <ArrowsClockwiseIcon
                  weight="bold"
                  size={18}
                  aria-hidden="true"
                />
                {isShaking ? 'Shaking…' : 'Shake orb'}
              </button>

              {currentAnswer && !isShaking && (
                <button
                  type="button"
                  className="sapp-btn-glass"
                  onClick={() =>
                    copyReading(lastAsked, currentAnswer.text, true)
                  }
                >
                  {copied ? (
                    <>
                      <CheckIcon weight="bold" size={16} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <CopySimpleIcon
                        weight="bold"
                        size={16}
                        aria-hidden="true"
                      />
                      Copy reading
                    </>
                  )}
                </button>
              )}
            </div>

            <p className="m8b-hint">
              Press <kbd className="sapp-kbd">Space</kbd> to shake anytime
            </p>
          </section>

          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="m8b-ask-title">
              <h2 id="m8b-ask-title">Ask a question</h2>
              <form className="m8b-form" onSubmit={handleSubmit}>
                <div>
                  <label htmlFor="m8b-question" className="sapp-label">
                    Your yes-or-no question (optional)
                  </label>
                  <div className="m8b-input-row">
                    <input
                      id="m8b-question"
                      type="text"
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder="Will today go smoothly?"
                      className="sapp-input"
                    />
                    <button
                      type="submit"
                      className="sapp-btn-sage"
                      disabled={isShaking}
                      style={{ flexShrink: 0, padding: '12px 18px' }}
                    >
                      <SparkleIcon weight="bold" size={16} aria-hidden="true" />
                      Ask
                    </button>
                  </div>
                </div>

                <div>
                  <span className="sapp-label">Quick prompts</span>
                  <div className="m8b-samples">
                    {SAMPLE_QUESTIONS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        className="sapp-pill"
                        onClick={() => {
                          setQuestion(prompt);
                          shakeOrb(prompt);
                        }}
                        disabled={isShaking}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </form>
            </section>

            <section className="sapp-card" aria-labelledby="m8b-history-title">
              <div className="sapp-card-head">
                <h2 id="m8b-history-title">Answer history</h2>
                {history.length > 0 && (
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => setHistory([])}
                  >
                    <TrashIcon weight="bold" size={14} aria-hidden="true" />
                    Clear
                  </button>
                )}
              </div>

              <dl className="m8b-tone-counts">
                <div>
                  <dt>Affirmative</dt>
                  <dd>{toneCounts.affirmative}</dd>
                </div>
                <div>
                  <dt>Neutral</dt>
                  <dd>{toneCounts.neutral}</dd>
                </div>
                <div>
                  <dt>Negative</dt>
                  <dd>{toneCounts.negative}</dd>
                </div>
              </dl>

              {history.length > 0 && (
                <div
                  className="m8b-filter-row"
                  role="group"
                  aria-label="Filter history by tone"
                >
                  {[
                    { id: 'all', label: `All (${history.length})` },
                    { id: 'affirmative', label: 'Affirmative' },
                    { id: 'neutral', label: 'Neutral' },
                    { id: 'negative', label: 'Negative' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      className="sapp-pill"
                      aria-pressed={filterTone === tab.id}
                      onClick={() => setFilterTone(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}

              {filteredHistory.length > 0 ? (
                <ul className="m8b-history-list">
                  {filteredHistory.map((item) => {
                    const meta = TONE_META[item.tone] || TONE_META.neutral;
                    return (
                      <li key={item.id} className="m8b-history-item">
                        <div className="m8b-history-top">
                          <span className="m8b-history-answer">
                            {item.answer}
                          </span>
                          <span className={`sapp-chip ${meta.chipClass}`}>
                            {meta.label}
                          </span>
                        </div>
                        <div className="m8b-history-meta">
                          <span className="m8b-history-q">
                            {item.question}
                          </span>
                          <span className="m8b-history-time">
                            {formatClock(item.timestamp)}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p
                  className="std-muted"
                  style={{ margin: 0, fontSize: '0.9375rem' }}
                >
                  {history.length === 0
                    ? 'Shake the orb to log your first reading here.'
                    : 'No readings match this tone filter yet.'}
                </p>
              )}
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default MagicEightBallPage;

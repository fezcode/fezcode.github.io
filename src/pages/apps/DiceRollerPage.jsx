import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  DiceSixIcon,
  PlusIcon,
  MinusIcon,
  TrashIcon,
  CopySimpleIcon,
  CheckIcon,
  ArrowsClockwiseIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import { motion, AnimatePresence } from 'framer-motion';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './DiceRoller.css';

const DICE_TYPES = [
  { sides: 4, label: 'd4', shape: 'Tetrahedron' },
  { sides: 6, label: 'd6', shape: 'Cube' },
  { sides: 8, label: 'd8', shape: 'Octahedron' },
  { sides: 10, label: 'd10', shape: 'Decahedron' },
  { sides: 12, label: 'd12', shape: 'Dodecahedron' },
  { sides: 20, label: 'd20', shape: 'Icosahedron' },
  { sides: 100, label: 'd100', shape: 'Percentile' },
];

const QUICK_PRESETS = [
  { label: '1d20', pool: { 20: 1 }, modifier: 0 },
  { label: '2d6', pool: { 6: 2 }, modifier: 0 },
  { label: '3d6', pool: { 6: 3 }, modifier: 0 },
  { label: '4d6', pool: { 6: 4 }, modifier: 0 },
  { label: '2d20', pool: { 20: 2 }, modifier: 0 },
  { label: '1d8 + 1d6', pool: { 8: 1, 6: 1 }, modifier: 0 },
  { label: '1d100', pool: { 100: 1 }, modifier: 0 },
];

const PIP_COORDS = {
  1: [[50, 50]],
  2: [
    [25, 25],
    [75, 75],
  ],
  3: [
    [25, 25],
    [50, 50],
    [75, 75],
  ],
  4: [
    [25, 25],
    [75, 25],
    [25, 75],
    [75, 75],
  ],
  5: [
    [25, 25],
    [75, 25],
    [50, 50],
    [25, 75],
    [75, 75],
  ],
  6: [
    [25, 22],
    [75, 22],
    [25, 50],
    [75, 50],
    [25, 78],
    [75, 78],
  ],
};

const MAX_DICE_PER_TYPE = 50;
const MAX_VISIBLE_TILES = 48;

function emptyPool() {
  return { 4: 0, 6: 0, 8: 0, 10: 0, 12: 0, 20: 0, 100: 0 };
}

function buildFormula(pool, modifier) {
  const parts = DICE_TYPES.filter((d) => (pool[d.sides] || 0) > 0).map(
    (d) => `${pool[d.sides]}${d.label}`,
  );
  if (parts.length === 0) return 'Empty tray';
  if (modifier > 0) return `${parts.join(' + ')} + ${modifier}`;
  if (modifier < 0) return `${parts.join(' + ')} - ${Math.abs(modifier)}`;
  return parts.join(' + ');
}

function randomDie(sides) {
  return Math.floor(Math.random() * sides) + 1;
}

const DaylightDieTile = ({ sides, value, isRolling }) => {
  const isMax = !isRolling && value === sides && sides > 1;
  const isMin = !isRolling && value === 1 && sides >= 4;
  const toneClass = isMax ? ' is-max' : isMin ? ' is-min' : '';

  return (
    <div
      className={`dice-tile${toneClass}${isRolling ? ' is-rolling' : ''}`}
      aria-label={`d${sides} rolled ${value}`}
      title={`d${sides}: ${value}`}
    >
      <span className="dice-tile-tag">d{sides}</span>
      {sides === 6 && !isRolling && PIP_COORDS[value] ? (
        <div className="dice-pips" aria-hidden="true">
          {PIP_COORDS[value].map(([x, y], i) => (
            <span
              key={i}
              className="dice-pip"
              style={{ left: `${x}%`, top: `${y}%` }}
            />
          ))}
        </div>
      ) : (
        <span className="dice-tile-val">{isRolling ? '·' : value}</span>
      )}
    </div>
  );
};

const DiceRollerPage = () => {
  const { addToast } = useToast();

  const [pool, setPool] = useState(() => ({ ...emptyPool(), 6: 2 }));
  const [modifier, setModifier] = useState(0);
  const [rolling, setRolling] = useState(false);
  const [currentRoll, setCurrentRoll] = useState(null);
  const [history, setHistory] = useState([]);
  const [muted, setMuted] = useState(false);
  const [copied, setCopied] = useState(false);

  const audioCtxRef = useRef(null);
  const rollTimeoutRef = useRef(null);

  const playRollSound = useCallback(
    (diceCount) => {
      if (muted) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});

      const clicks = Math.min(Math.max(diceCount + 2, 3), 8);
      const baseTime = ctx.currentTime;
      for (let i = 0; i < clicks; i++) {
        const t = baseTime + i * 0.042 + Math.random() * 0.015;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(260 + Math.random() * 340, t);
        osc.frequency.exponentialRampToValueAtTime(110, t + 0.028);

        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.032);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.035);
      }
    },
    [muted],
  );

  useEffect(() => {
    return () => {
      if (rollTimeoutRef.current) clearTimeout(rollTimeoutRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const totalDiceInPool = useMemo(
    () => Object.values(pool).reduce((sum, n) => sum + n, 0),
    [pool],
  );

  const activeFormula = useMemo(
    () => buildFormula(pool, modifier),
    [pool, modifier],
  );

  const adjustDie = (sides, delta) => {
    setPool((prev) => {
      const nextCount = Math.max(
        0,
        Math.min(MAX_DICE_PER_TYPE, (prev[sides] || 0) + delta),
      );
      return { ...prev, [sides]: nextCount };
    });
  };

  const applyPreset = (preset) => {
    const nextPool = { ...emptyPool(), ...preset.pool };
    setPool(nextPool);
    setModifier(preset.modifier || 0);
  };

  const executeRoll = useCallback(
    (overridePool, overrideMod) => {
      const targetPool = overridePool || pool;
      const targetMod = overrideMod !== undefined ? overrideMod : modifier;
      const count = Object.values(targetPool).reduce((s, n) => s + n, 0);

      if (count === 0) {
        addToast({
          title: 'Empty tray',
          message: 'Add at least one die to roll.',
          duration: 2000,
        });
        return;
      }

      if (rollTimeoutRef.current) clearTimeout(rollTimeoutRef.current);
      setRolling(true);
      playRollSound(count);

      const dice = [];
      const groups = [];
      DICE_TYPES.forEach(({ sides, label }) => {
        const qty = targetPool[sides] || 0;
        if (qty <= 0) return;
        const rolls = [];
        for (let i = 0; i < qty; i++) {
          const val = randomDie(sides);
          rolls.push(val);
          dice.push({ id: `${sides}-${i}`, sides, value: val });
        }
        const subtotal = rolls.reduce((a, b) => a + b, 0);
        groups.push({ sides, label, qty, rolls, subtotal });
      });

      const diceSum = dice.reduce((sum, d) => sum + d.value, 0);
      const total = diceSum + targetMod;
      const formula = buildFormula(targetPool, targetMod);

      const rollRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        formula,
        pool: { ...targetPool },
        modifier: targetMod,
        dice,
        groups,
        diceSum,
        total,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      };

      rollTimeoutRef.current = setTimeout(() => {
        setCurrentRoll(rollRecord);
        setHistory((prev) => [rollRecord, ...prev].slice(0, 25));
        setRolling(false);
      }, 360);
    },
    [pool, modifier, playRollSound, addToast],
  );

  // Space shortcut rolls the tray
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code !== 'Space' && e.key !== ' ') return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        tag === 'button' ||
        tag === 'a'
      ) {
        return;
      }
      e.preventDefault();
      if (!rolling) executeRoll();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [executeRoll, rolling]);

  const copyRoll = useCallback(
    (roll) => {
      if (!roll) return;
      const groupText = roll.groups
        .map((g) => `${g.qty}${g.label} [${g.rolls.join(', ')}]`)
        .join(' + ');
      const modText =
        roll.modifier !== 0
          ? ` ${roll.modifier > 0 ? '+' : '-'} ${Math.abs(roll.modifier)}`
          : '';
      const summary = `${roll.formula} = ${roll.total} (${groupText}${modText})`;
      navigator.clipboard.writeText(summary).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
        addToast({
          title: 'Copied',
          message: 'Roll breakdown copied to clipboard.',
          duration: 2000,
        });
      });
    },
    [addToast],
  );

  const sessionStats = useMemo(() => {
    if (history.length === 0) {
      return { rolls: 0, avg: '—', high: '—', low: '—', diceRolled: 0 };
    }
    const totals = history.map((h) => h.total);
    const sum = totals.reduce((a, b) => a + b, 0);
    const diceRolled = history.reduce((acc, h) => acc + h.dice.length, 0);
    return {
      rolls: history.length,
      avg: (sum / history.length).toFixed(1),
      high: Math.max(...totals),
      low: Math.min(...totals),
      diceRolled,
    };
  }, [history]);

  const d20Rolls = currentRoll
    ? currentRoll.dice.filter((d) => d.sides === 20)
    : [];
  const hasNat20 = d20Rolls.some((d) => d.value === 20);
  const hasNat1 = d20Rolls.some((d) => d.value === 1);

  const rollingPreviewDice = useMemo(() => {
    const preview = [];
    DICE_TYPES.forEach(({ sides }) => {
      const qty = pool[sides] || 0;
      for (let i = 0; i < qty && preview.length < MAX_VISIBLE_TILES; i++) {
        preview.push({ id: `preview-${sides}-${i}`, sides });
      }
    });
    return preview;
  }, [pool]);

  return (
    <StudioSurface>
      <Seo
        title="Dice Roller | Fezcodex"
        description="Roll mixed polyhedral dice trays (d4, d6, d8, d10, d12, d20, d100) with modifiers, breakdowns, and roll history."
        keywords={[
          'Fezcodex',
          'dice roller',
          'd4',
          'd6',
          'd8',
          'd10',
          'd12',
          'd20',
          'd100',
          'games',
          'rpg',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">GAMES · TABLETOP</p>
            <h1 className="std-title">Dice roller</h1>
            <p className="std-intro">
              Build a mixed tray of polyhedral dice, add a modifier, and roll
              with instant breakdowns and session stats.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => setMuted((v) => !v)}
              aria-pressed={muted}
            >
              {muted ? (
                <>
                  <SpeakerSlashIcon weight="bold" size={16} aria-hidden="true" />
                  Sound off
                </>
              ) : (
                <>
                  <SpeakerHighIcon weight="bold" size={16} aria-hidden="true" />
                  Sound on
                </>
              )}
            </button>
          </div>
        </header>

        <div className="dice-grid">
          <div className="sapp-stack">
            <section
              className="sapp-stage std-flow dice-stage"
              aria-labelledby="dice-stage-title"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="dice-stage-title" className="sapp-sr">
                Roll result
              </h2>

              <div className="dice-stage-top">
                <span className="dice-formula-pill">
                  <DiceSixIcon weight="duotone" size={16} aria-hidden="true" />
                  {activeFormula}
                </span>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {hasNat20 && !rolling && (
                    <span className="sapp-chip sapp-chip-sage">
                      <SparkleIcon weight="fill" size={14} aria-hidden="true" />
                      Natural 20
                    </span>
                  )}
                  {hasNat1 && !rolling && (
                    <span className="sapp-chip sapp-chip-terra">Natural 1</span>
                  )}
                  {currentRoll && !rolling && (
                    <span className="sapp-chip sapp-chip-neutral">
                      {currentRoll.dice.length}{' '}
                      {currentRoll.dice.length === 1 ? 'die' : 'dice'}
                    </span>
                  )}
                </div>
              </div>

              <div
                className="dice-hero-total"
                aria-live="polite"
                aria-atomic="true"
              >
                <p className="dice-total-num">
                  {rolling ? '…' : currentRoll ? currentRoll.total : '—'}
                </p>
                <p className="dice-total-sub">
                  {rolling ? (
                    'Rolling the tray…'
                  ) : currentRoll ? (
                    <>
                      <span>Dice sum {currentRoll.diceSum}</span>
                      {currentRoll.modifier !== 0 && (
                        <span>
                          · Modifier{' '}
                          {currentRoll.modifier > 0
                            ? `+${currentRoll.modifier}`
                            : currentRoll.modifier}
                        </span>
                      )}
                      <span>
                        · Mean{' '}
                        {(
                          currentRoll.diceSum / currentRoll.dice.length
                        ).toFixed(2)}
                      </span>
                    </>
                  ) : (
                    'Pick your dice below and press Roll'
                  )}
                </p>
              </div>

              <div className="dice-results-box">
                <AnimatePresence mode="wait">
                  {rolling ? (
                    <motion.div
                      key="rolling"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="dice-tiles"
                    >
                      {rollingPreviewDice.map((d) => (
                        <DaylightDieTile
                          key={d.id}
                          sides={d.sides}
                          value={0}
                          isRolling
                        />
                      ))}
                    </motion.div>
                  ) : currentRoll ? (
                    <motion.div
                      key={currentRoll.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22 }}
                    >
                      <div className="dice-tiles">
                        {currentRoll.dice
                          .slice(0, MAX_VISIBLE_TILES)
                          .map((d, index) => (
                            <motion.div
                              key={d.id}
                              initial={{ scale: 0.72, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{
                                type: 'spring',
                                stiffness: 360,
                                damping: 22,
                                delay: Math.min(index * 0.02, 0.25),
                              }}
                            >
                              <DaylightDieTile
                                sides={d.sides}
                                value={d.value}
                                isRolling={false}
                              />
                            </motion.div>
                          ))}
                        {currentRoll.dice.length > MAX_VISIBLE_TILES && (
                          <span className="sapp-chip sapp-chip-neutral">
                            +{currentRoll.dice.length - MAX_VISIBLE_TILES} more
                            dice
                          </span>
                        )}
                      </div>

                      <div className="dice-breakdown">
                        {currentRoll.groups.map((g) => (
                          <span key={g.sides} className="dice-breakdown-item">
                            <strong>
                              {g.qty}
                              {g.label}
                            </strong>
                            <span>
                              [{g.rolls.slice(0, 12).join(', ')}
                              {g.rolls.length > 12 ? ', …' : ''}]
                            </span>
                            <span>= {g.subtotal}</span>
                          </span>
                        ))}
                        {currentRoll.modifier !== 0 && (
                          <span className="dice-breakdown-item">
                            <strong>Mod</strong>
                            <span>
                              {currentRoll.modifier > 0
                                ? `+${currentRoll.modifier}`
                                : currentRoll.modifier}
                            </span>
                          </span>
                        )}
                      </div>
                    </motion.div>
                  ) : (
                    <div className="dice-empty">
                      Your rolled dice and per-type breakdown will appear here.
                    </div>
                  )}
                </AnimatePresence>
              </div>

              <div className="dice-stage-actions">
                <div className="dice-action-group">
                  <button
                    type="button"
                    className="sapp-btn-main"
                    onClick={() => executeRoll()}
                    disabled={rolling || totalDiceInPool === 0}
                  >
                    <DiceSixIcon weight="bold" size={18} aria-hidden="true" />
                    {rolling ? 'Rolling…' : 'Roll dice'}
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={() => copyRoll(currentRoll)}
                    disabled={!currentRoll || rolling}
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
                        Copy result
                      </>
                    )}
                  </button>
                </div>

                <span style={{ fontSize: '0.8125rem', color: '#4a433c' }}>
                  Press <kbd className="sapp-kbd">Space</kbd> to roll
                </span>
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="dice-tray-title">
              <div className="sapp-card-head">
                <h2 id="dice-tray-title">Dice tray</h2>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={() => {
                    setPool(emptyPool());
                    setModifier(0);
                  }}
                  disabled={totalDiceInPool === 0 && modifier === 0}
                >
                  <TrashIcon weight="bold" size={13} aria-hidden="true" />
                  Clear tray
                </button>
              </div>

              <div>
                <span className="sapp-label">Quick presets</span>
                <div className="dice-presets">
                  {QUICK_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      className="sapp-pill"
                      onClick={() => applyPreset(preset)}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="dice-picker-grid">
                {DICE_TYPES.map((die) => {
                  const count = pool[die.sides] || 0;
                  return (
                    <div
                      key={die.sides}
                      className={`dice-type-card${count > 0 ? ' is-active' : ''}`}
                    >
                      <div className="dice-type-top">
                        <span className="dice-type-name">{die.label}</span>
                        <span className="dice-type-sub">{die.shape}</span>
                      </div>
                      <div className="dice-stepper">
                        <button
                          type="button"
                          className="dice-step-btn"
                          onClick={() => adjustDie(die.sides, -1)}
                          disabled={count === 0}
                          aria-label={`Remove one ${die.label}`}
                        >
                          <MinusIcon weight="bold" size={13} />
                        </button>
                        <span className="dice-step-count">{count}</span>
                        <button
                          type="button"
                          className="dice-step-btn"
                          onClick={() => adjustDie(die.sides, 1)}
                          disabled={count >= MAX_DICE_PER_TYPE}
                          aria-label={`Add one ${die.label}`}
                        >
                          <PlusIcon weight="bold" size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="dice-mod-row">
                <div>
                  <span
                    className="sapp-label"
                    style={{ marginBottom: '2px', color: 'var(--std-fg)' }}
                  >
                    Flat modifier
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--std-muted)' }}>
                    Added to the final roll total
                  </span>
                </div>
                <div className="dice-mod-controls">
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => setModifier((m) => Math.max(-100, m - 5))}
                  >
                    −5
                  </button>
                  <button
                    type="button"
                    className="dice-step-btn"
                    onClick={() => setModifier((m) => Math.max(-100, m - 1))}
                    aria-label="Decrease modifier by 1"
                  >
                    <MinusIcon weight="bold" size={13} />
                  </button>
                  <input
                    type="number"
                    className="dice-mod-input"
                    value={modifier}
                    min={-100}
                    max={100}
                    aria-label="Roll modifier"
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      setModifier(
                        Number.isNaN(v) ? 0 : Math.max(-100, Math.min(100, v)),
                      );
                    }}
                  />
                  <button
                    type="button"
                    className="dice-step-btn"
                    onClick={() => setModifier((m) => Math.min(100, m + 1))}
                    aria-label="Increase modifier by 1"
                  >
                    <PlusIcon weight="bold" size={13} />
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => setModifier((m) => Math.min(100, m + 5))}
                  >
                    +5
                  </button>
                </div>
              </div>
            </section>
          </div>

          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="dice-stats-title">
              <h2 id="dice-stats-title">Session stats</h2>
              <dl className="sapp-stats">
                <div>
                  <dt>Rolls</dt>
                  <dd>{sessionStats.rolls}</dd>
                </div>
                <div>
                  <dt>Average</dt>
                  <dd>{sessionStats.avg}</dd>
                </div>
                <div>
                  <dt>Highest</dt>
                  <dd>{sessionStats.high}</dd>
                </div>
                <div>
                  <dt>Lowest</dt>
                  <dd>{sessionStats.low}</dd>
                </div>
              </dl>
            </section>

            <section className="sapp-card" aria-labelledby="dice-history-title">
              <div className="sapp-card-head">
                <h2 id="dice-history-title">Roll history</h2>
                {history.length > 0 && (
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => setHistory([])}
                  >
                    <TrashIcon weight="bold" size={13} aria-hidden="true" />
                    Clear
                  </button>
                )}
              </div>

              {history.length > 0 ? (
                <ul className="dice-history-list">
                  {history.map((item) => {
                    const detail = item.groups
                      .map((g) => `${g.qty}${g.label}: ${g.rolls.join(', ')}`)
                      .join(' · ');
                    return (
                      <li key={item.id} className="dice-history-item">
                        <div className="dice-history-main">
                          <span className="dice-history-formula">
                            {item.formula}
                          </span>
                          <span className="dice-history-detail" title={detail}>
                            {detail} · {item.timestamp}
                          </span>
                        </div>
                        <div className="dice-history-right">
                          <span className="dice-history-total">
                            {item.total}
                          </span>
                          <button
                            type="button"
                            className="sapp-btn-sm"
                            title="Reroll this formula"
                            onClick={() => {
                              setPool(item.pool);
                              setModifier(item.modifier);
                              executeRoll(item.pool, item.modifier);
                            }}
                          >
                            <ArrowsClockwiseIcon weight="bold" size={13} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="dice-empty" style={{ margin: 0 }}>
                  Recent rolls from this session will appear here with quick
                  reroll buttons.
                </p>
              )}
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default DiceRollerPage;

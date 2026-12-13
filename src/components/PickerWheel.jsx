import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import {
  TrashIcon,
  PlusIcon,
  ListBulletsIcon,
  ArrowsClockwiseIcon,
  ShuffleIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  CopySimpleIcon,
  CheckIcon,
  XIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import StudioFlow from './studio/StudioFlow';
import StudioShapes from './studio/StudioShapes';
import { useToast } from '../hooks/useToast';
import './PickerWheel.css';

const MAX_ENTRIES = 30;

// Warm Studio (Daylight) slice palette — harmonious pastel clay, sage, brass & linen
const DAYLIGHT_PALETTE = [
  '#f7dfd3', // terracotta tint
  '#dcebe1', // sage soft
  '#f5e6c4', // warm brass tint
  '#f1d5c4', // warm clay
  '#cfe2d6', // eucalyptus
  '#ece7dc', // warm linen
  '#f4d3b8', // apricot
  '#d7e6de', // soft sage
  '#eed9ad', // pale ochre
  '#e9cfc4', // blush clay
  '#e2eadb', // olive mist
  '#e8dfd1', // sandstone
];

const WHEEL_PRESETS = [
  {
    id: 'lunch',
    label: 'Lunch',
    entries: [
      'Ramen',
      'Tacos',
      'Sushi',
      'Pizza',
      'Burgers',
      'Thai curry',
      'Salad bowl',
      'Sandwiches',
    ],
  },
  {
    id: 'yesno',
    label: 'Yes / No',
    entries: ['Yes', 'No', 'Yes', 'No', 'Maybe', 'Go for it'],
  },
  {
    id: 'team',
    label: 'Team',
    entries: ['Alex', 'Sam', 'Jordan', 'Taylor', 'Casey', 'Morgan'],
  },
  {
    id: 'evening',
    label: 'Evening',
    entries: ['Movie', 'Board game', 'Walk', 'Cook', 'Read', 'Video game'],
  },
];

function normalizeAngle(rad) {
  const twoPi = 2 * Math.PI;
  return ((rad % twoPi) + twoPi) % twoPi;
}

function getSliceIndexAtPin(rotation, count) {
  if (count <= 0) return -1;
  const arc = (2 * Math.PI) / count;
  const pointerAngle = normalizeAngle(-Math.PI / 2 - rotation);
  return Math.floor(pointerAngle / arc) % count;
}

const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

const PickerWheel = () => {
  const { addToast } = useToast();

  const [entries, setEntries] = useState(WHEEL_PRESETS[0].entries);
  const [newEntry, setNewEntry] = useState('');
  const [winner, setWinner] = useState(null); // { label, index, color, removed }
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [removeWinnerAfterSpin, setRemoveWinnerAfterSpin] = useState(false);
  const [muted, setMuted] = useState(false);
  const [history, setHistory] = useState([]);
  const [showBulkEditor, setShowBulkEditor] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [copiedWinner, setCopiedWinner] = useState(false);

  const canvasRef = useRef(null);
  const newEntryInputRef = useRef(null);
  const animationFrameRef = useRef(null);
  const removeTimerRef = useRef(null);
  const audioCtxRef = useRef(null);
  const lastTickSliceRef = useRef(-1);
  const rotationRef = useRef(0);

  const palette = useMemo(() => DAYLIGHT_PALETTE, []);

  const ensureAudio = useCallback(() => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }, []);

  const playTick = useCallback(() => {
    if (muted) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.018);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.024);
  }, [muted, ensureAudio]);

  const playWinChime = useCallback(() => {
    if (muted) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const t = now + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }, [muted, ensureAudio]);

  const drawWheel = useCallback(
    (angle) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = 560;
      if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
        canvas.width = size * dpr;
        canvas.height = size * dpr;
      }

      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const radius = size / 2 - 10;

      if (entries.length === 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fillStyle = '#f2f0eb';
        ctx.fill();
        ctx.strokeStyle = '#e5e2dc';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#6c655d';
        ctx.font = '600 18px "Studio Inter", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Add at least 2 options', cx, cy + 72);
        ctx.restore();
        return;
      }

      const arc = (2 * Math.PI) / entries.length;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      const fontSize =
        entries.length <= 8 ? 19 : entries.length <= 16 ? 15 : 12;
      const maxLabelWidth = radius - 106;

      for (let i = 0; i < entries.length; i++) {
        const start = i * arc;
        const end = start + arc;

        // Slice fill
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius, start, end);
        ctx.closePath();
        ctx.fillStyle = palette[i % palette.length];
        ctx.fill();

        // Crisp Daylight divider line
        ctx.strokeStyle = '#faf9f6';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Label drawn radially outward
        ctx.save();
        ctx.rotate(start + arc / 2);
        ctx.fillStyle = '#16130f';
        ctx.font = `600 ${fontSize}px "Studio Inter", system-ui, sans-serif`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';

        let label = entries[i];
        while (label.length > 1 && ctx.measureText(label).width > maxLabelWidth) {
          label = `${label.slice(0, -2)}…`;
        }
        ctx.fillText(label, radius - 24, 0);
        ctx.restore();
      }

      // Subtle rim ring
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(22, 19, 15, 0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
      ctx.restore();
    },
    [entries, palette],
  );

  useEffect(() => {
    rotationRef.current = rotation;
    drawWheel(rotation);
  }, [rotation, drawWheel]);

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (removeTimerRef.current) clearTimeout(removeTimerRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const addEntry = () => {
    const trimmed = newEntry.trim();
    if (!trimmed || entries.length >= MAX_ENTRIES || spinning) return;
    setEntries((prev) => [...prev, trimmed]);
    setNewEntry('');
    newEntryInputRef.current?.focus();
  };

  const deleteEntry = (index) => {
    if (spinning) return;
    setEntries((prev) => prev.filter((_, i) => i !== index));
    if (winner && winner.index === index) {
      setWinner(null);
    }
  };

  const shuffleEntries = () => {
    if (spinning || entries.length < 2) return;
    setEntries((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
  };

  const loadPreset = (preset) => {
    if (spinning) return;
    if (removeTimerRef.current) {
      clearTimeout(removeTimerRef.current);
      removeTimerRef.current = null;
    }
    setEntries(preset.entries);
    setWinner(null);
  };

  const openBulkEditor = () => {
    setBulkText(entries.join('\n'));
    setShowBulkEditor(true);
  };

  const applyBulkList = () => {
    const parsed = bulkText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, MAX_ENTRIES);
    setEntries(parsed);
    setWinner(null);
    setShowBulkEditor(false);
  };

  const spin = useCallback(() => {
    if (entries.length < 2 || spinning) return;
    if (removeTimerRef.current) {
      clearTimeout(removeTimerRef.current);
      removeTimerRef.current = null;
    }

    const activeEntries = [...entries];
    setSpinning(true);
    setWinner(null);

    const duration = 4600;
    const startTime = performance.now();
    const startRotation = rotationRef.current;
    const extraSpins = 5 + Math.random() * 4;
    const endRotation = startRotation + extraSpins * 2 * Math.PI;
    lastTickSliceRef.current = getSliceIndexAtPin(
      startRotation,
      activeEntries.length,
    );

    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const currentAngle =
        startRotation + (endRotation - startRotation) * easeOutQuart(progress);

      setRotation(currentAngle);

      const sliceNow = getSliceIndexAtPin(currentAngle, activeEntries.length);
      if (sliceNow !== lastTickSliceRef.current) {
        lastTickSliceRef.current = sliceNow;
        playTick();
      }

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        const winningIndex = getSliceIndexAtPin(
          currentAngle,
          activeEntries.length,
        );
        const winningLabel = activeEntries[winningIndex];
        const winningColor = palette[winningIndex % palette.length];
        const time = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });

        setSpinning(false);
        playWinChime();
        setWinner({
          label: winningLabel,
          index: winningIndex,
          color: winningColor,
          removed: removeWinnerAfterSpin,
        });
        setHistory((prev) =>
          [
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              label: winningLabel,
              color: winningColor,
              time,
            },
            ...prev,
          ].slice(0, 30),
        );

        if (removeWinnerAfterSpin) {
          removeTimerRef.current = setTimeout(() => {
            setEntries((prev) => prev.filter((_, i) => i !== winningIndex));
          }, 850);
        }
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);
  }, [entries, spinning, palette, playTick, playWinChime, removeWinnerAfterSpin]);

  // Space shortcut to spin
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
      spin();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [spin]);

  const removeCurrentWinnerManually = () => {
    if (!winner || winner.removed || spinning) return;
    setEntries((prev) => prev.filter((_, i) => i !== winner.index));
    setWinner((prev) => (prev ? { ...prev, removed: true } : null));
  };

  const copyWinner = () => {
    if (!winner) return;
    navigator.clipboard.writeText(winner.label).then(() => {
      setCopiedWinner(true);
      setTimeout(() => setCopiedWinner(false), 1800);
      addToast({
        title: 'Copied',
        message: `“${winner.label}” copied to clipboard.`,
        duration: 2000,
      });
    });
  };

  return (
    <div className="pwheel-grid">
      <section
        className="sapp-stage std-flow pwheel-stage"
        aria-labelledby="pwheel-stage-title"
      >
        <StudioFlow />
        <StudioShapes />
        <h2 id="pwheel-stage-title" className="sapp-sr">
          Spinning picker wheel
        </h2>

        <div className="pwheel-stage-top">
          <span className="sapp-chip sapp-chip-neutral">
            {entries.length} {entries.length === 1 ? 'option' : 'options'} on
            wheel
          </span>
          <button
            type="button"
            className="sapp-btn-glass"
            onClick={() => setMuted((v) => !v)}
            aria-pressed={muted}
          >
            {muted ? (
              <>
                <SpeakerSlashIcon weight="bold" size={15} aria-hidden="true" />
                Sound off
              </>
            ) : (
              <>
                <SpeakerHighIcon weight="bold" size={15} aria-hidden="true" />
                Sound on
              </>
            )}
          </button>
        </div>

        <div className="pwheel-dial-wrap">
          <div className="pwheel-pin" aria-hidden="true" />
          <canvas
            ref={canvasRef}
            className="pwheel-canvas"
            aria-label="Picker wheel canvas"
          />
          <button
            type="button"
            className="pwheel-hub"
            onClick={spin}
            disabled={spinning || entries.length < 2}
          >
            {spinning ? '…' : 'Spin'}
          </button>
        </div>

        <div className="pwheel-result" aria-live="polite" aria-atomic="true">
          <div className="pwheel-result-copy">
            <span className="pwheel-result-eyebrow">
              {spinning
                ? 'Spinning the wheel…'
                : winner
                  ? winner.removed
                    ? 'Selected · removed from wheel'
                    : 'Selected option'
                  : 'Ready to spin'}
            </span>
            <span className="pwheel-result-name">
              {spinning
                ? 'Good luck'
                : winner
                  ? winner.label
                  : entries.length < 2
                    ? 'Add at least 2 options'
                    : 'Click Spin to pick'}
            </span>
          </div>

          {winner && !spinning && (
            <div className="pwheel-result-actions">
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={copyWinner}
              >
                {copiedWinner ? (
                  <>
                    <CheckIcon weight="bold" size={13} aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <CopySimpleIcon weight="bold" size={13} aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
              {!winner.removed && (
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={removeCurrentWinnerManually}
                >
                  <XIcon weight="bold" size={13} aria-hidden="true" />
                  Remove winner
                </button>
              )}
            </div>
          )}
        </div>

        <div className="pwheel-stage-foot">
          <button
            type="button"
            className="sapp-btn-main"
            onClick={spin}
            disabled={spinning || entries.length < 2}
          >
            <ArrowsClockwiseIcon
              weight="bold"
              size={16}
              aria-hidden="true"
            />
            {spinning ? 'Spinning…' : 'Spin the wheel'}
          </button>
          <span>
            Press <kbd className="sapp-kbd">Space</kbd> to spin
          </span>
        </div>
      </section>

      <div className="sapp-stack">
        <section className="sapp-card" aria-labelledby="pwheel-options-title">
          <div className="sapp-card-head">
            <h2 id="pwheel-options-title">Options</h2>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={shuffleEntries}
                disabled={spinning || entries.length < 2}
                title="Shuffle options"
              >
                <ShuffleIcon weight="bold" size={13} aria-hidden="true" />
                Shuffle
              </button>
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={openBulkEditor}
                disabled={spinning}
              >
                <ListBulletsIcon weight="bold" size={13} aria-hidden="true" />
                Bulk edit
              </button>
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={() => {
                  setEntries([]);
                  setWinner(null);
                }}
                disabled={spinning || entries.length === 0}
              >
                <TrashIcon weight="bold" size={13} aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>

          <div>
            <span className="sapp-label">Quick presets</span>
            <div className="pwheel-presets">
              {WHEEL_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="sapp-pill"
                  onClick={() => loadPreset(preset)}
                  disabled={spinning}
                >
                  <SparkleIcon weight="duotone" size={13} aria-hidden="true" />
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pwheel-add-row">
            <input
              ref={newEntryInputRef}
              type="text"
              className="sapp-input"
              value={newEntry}
              onChange={(e) => setNewEntry(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addEntry();
                }
              }}
              placeholder={`Add an option (${entries.length}/${MAX_ENTRIES})`}
              disabled={spinning || entries.length >= MAX_ENTRIES}
              aria-label="New wheel option"
            />
            <button
              type="button"
              className="sapp-btn-main"
              onClick={addEntry}
              disabled={
                spinning || !newEntry.trim() || entries.length >= MAX_ENTRIES
              }
              aria-label="Add option"
            >
              <PlusIcon weight="bold" size={17} aria-hidden="true" />
              Add
            </button>
          </div>

          {showBulkEditor && (
            <div className="pwheel-bulk-box">
              <label htmlFor="pwheel-bulk-input" className="sapp-label">
                One option per line (up to {MAX_ENTRIES})
              </label>
              <textarea
                id="pwheel-bulk-input"
                className="sapp-textarea"
                style={{ minHeight: '130px', background: '#fff' }}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'Option one\nOption two\nOption three'}
              />
              <div className="pwheel-bulk-actions">
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={() => setShowBulkEditor(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="sapp-btn-sage"
                  style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                  onClick={applyBulkList}
                >
                  Apply list
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            className="sapp-toggle"
            aria-pressed={removeWinnerAfterSpin}
            onClick={() => setRemoveWinnerAfterSpin((v) => !v)}
          >
            <span>Remove winner after spin</span>
            <span className="sapp-switch" aria-hidden="true" />
          </button>

          {entries.length > 0 ? (
            <ul className="pwheel-entry-list">
              {entries.map((entry, index) => (
                <li key={`${entry}-${index}`} className="pwheel-entry-item">
                  <span className="pwheel-entry-label" title={entry}>
                    <span
                      className="pwheel-dot"
                      style={{
                        background: palette[index % palette.length],
                      }}
                      aria-hidden="true"
                    />
                    <span>{entry}</span>
                  </span>
                  <button
                    type="button"
                    className="pwheel-remove-btn"
                    onClick={() => deleteEntry(index)}
                    disabled={spinning}
                    aria-label={`Remove ${entry}`}
                  >
                    <TrashIcon size={14} weight="bold" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pwheel-empty">
              No options yet. Pick a preset above or type your own choices.
            </p>
          )}
        </section>

        <section className="sapp-card" aria-labelledby="pwheel-history-title">
          <div className="sapp-card-head">
            <h2 id="pwheel-history-title">Spin history</h2>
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
            <ul className="pwheel-history-list">
              {history.map((item, idx) => (
                <li key={item.id} className="pwheel-history-item">
                  <div className="pwheel-history-left">
                    <span className="pwheel-history-round">
                      #{history.length - idx}
                    </span>
                    <span
                      className="pwheel-dot"
                      style={{ background: item.color }}
                      aria-hidden="true"
                    />
                    <span className="pwheel-history-winner">{item.label}</span>
                  </div>
                  <span className="pwheel-history-time">{item.time}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pwheel-empty">
              Winners from your spins will be logged here in order.
            </p>
          )}
        </section>
      </div>
    </div>
  );
};

export default PickerWheel;

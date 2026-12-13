import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  TrophyIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useAchievements } from '../../context/AchievementContext';
import '../../styles/StudioApp.css';
import './BubbleWrap.css';

const GRID_PRESETS = [
  { size: 6, label: '6 × 6', count: 36 },
  { size: 8, label: '8 × 8', count: 64 },
  { size: 10, label: '10 × 10', count: 100 },
];

const RATE_WINDOW_MS = 2500;

const BubbleWrapPage = () => {
  const { unlockAchievement } = useAchievements();

  const [gridSize, setGridSize] = useState(10);
  const totalBubbles = gridSize * gridSize;

  const [bubbles, setBubbles] = useState(() => Array(100).fill(false));
  const [popCount, setPopCount] = useState(0);
  const [sessionTotal, setSessionTotal] = useState(0);
  const [sheetsCleared, setSheetsCleared] = useState(0);
  const [muted, setMuted] = useState(false);
  const [autoRefill, setAutoRefill] = useState(false);
  const [popsPerSec, setPopsPerSec] = useState(0);
  const [peakRate, setPeakRate] = useState(0);

  const audioCtxRef = useRef(null);
  const noiseBufferRef = useRef(null);
  const popTimesRef = useRef([]);
  const isPointerDownRef = useRef(false);
  const sheetCountedRef = useRef(false);
  const refillTimerRef = useRef(null);
  const bubblesRef = useRef(bubbles);

  const ensureAudio = useCallback(() => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!noiseBufferRef.current) {
      const length = Math.floor(ctx.sampleRate * 0.045);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        // Tapered white noise burst for a crisp plastic snap
        const env = Math.pow(1 - i / length, 2.2);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      noiseBufferRef.current = buffer;
    }
    return ctx;
  }, []);

  const playPopSound = useCallback(() => {
    if (muted) return;
    const ctx = ensureAudio();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pitchJitter = 0.88 + Math.random() * 0.28;

    // 1. Crisp filtered noise snap
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBufferRef.current;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650 * pitchJitter, now);
    filter.Q.setValueAtTime(1.4, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.42, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.042);

    // 2. Quick pitch-dropping body thump
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(115 * pitchJitter, now + 0.042);

    oscGain.gain.setValueAtTime(0.32, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }, [muted, ensureAudio]);

  useEffect(() => {
    return () => {
      if (refillTimerRef.current) clearTimeout(refillTimerRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const resetSheet = useCallback((nextSize) => {
    if (refillTimerRef.current) {
      clearTimeout(refillTimerRef.current);
      refillTimerRef.current = null;
    }
    const targetSize = nextSize ?? gridSize;
    sheetCountedRef.current = false;
    const fresh = Array(targetSize * targetSize).fill(false);
    bubblesRef.current = fresh;
    setBubbles(fresh);
    setPopCount(0);
  }, [gridSize]);

  const handlePresetChange = (size) => {
    if (size === gridSize) return;
    setGridSize(size);
    resetSheet(size);
  };

  // Achievement & sheet completion handling
  useEffect(() => {
    if (popCount === totalBubbles && totalBubbles > 0) {
      unlockAchievement('entropy_increaser');
      if (!sheetCountedRef.current) {
        sheetCountedRef.current = true;
        setSheetsCleared((prev) => prev + 1);
      }
      if (autoRefill) {
        refillTimerRef.current = setTimeout(() => {
          resetSheet(gridSize);
        }, 700);
      }
    }
    return () => {
      if (refillTimerRef.current) {
        clearTimeout(refillTimerRef.current);
        refillTimerRef.current = null;
      }
    };
  }, [popCount, totalBubbles, unlockAchievement, autoRefill, resetSheet, gridSize]);

  // Smooth rolling pops-per-second ticker
  useEffect(() => {
    const id = setInterval(() => {
      const cutoff = performance.now() - RATE_WINDOW_MS;
      const recent = popTimesRef.current.filter((t) => t >= cutoff);
      popTimesRef.current = recent;
      const rate = recent.length / (RATE_WINDOW_MS / 1000);
      setPopsPerSec(rate);
    }, 180);
    return () => clearInterval(id);
  }, []);

  // End pointer drag globally
  useEffect(() => {
    const stopDrag = () => {
      isPointerDownRef.current = false;
    };
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
    return () => {
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
    };
  }, []);

  // Keyboard shortcuts: R for fresh sheet, M for mute
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        resetSheet();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setMuted((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [resetSheet]);

  const popBubble = useCallback(
    (index) => {
      if (bubblesRef.current[index]) return;
      const next = [...bubblesRef.current];
      next[index] = true;
      bubblesRef.current = next;
      setBubbles(next);

      const now = performance.now();
      popTimesRef.current.push(now);
      const cutoff = now - RATE_WINDOW_MS;
      const recent = popTimesRef.current.filter((t) => t >= cutoff);
      popTimesRef.current = recent;
      const rate = recent.length / (RATE_WINDOW_MS / 1000);
      setPopsPerSec(rate);
      setPeakRate((best) => (rate > best ? rate : best));

      setPopCount((c) => c + 1);
      setSessionTotal((s) => s + 1);
      playPopSound();
    },
    [playPopSound],
  );

  const progress = Math.round((popCount / totalBubbles) * 100);
  const isCleared = popCount === totalBubbles;

  return (
    <StudioSurface>
      <Seo
        title="Bubble Wrap | Fezcodex"
        description="Pop virtual bubble wrap with crisp synthesized audio, custom sheet sizes, and live pop rate tracking."
        keywords={['Fezcodex', 'bubble wrap', 'stress relief', 'pop', 'game']}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">PLAY · TACTILE</p>
            <h1 className="std-title">Bubble wrap</h1>
            <p className="std-intro">
              A fresh sheet of virtual bubble wrap whenever you need a quick
              break. Tap or drag across bubbles to pop them with crisp
              synthesized sound.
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
            <button
              type="button"
              className="sapp-btn-main"
              onClick={() => resetSheet()}
            >
              <ArrowsClockwiseIcon weight="bold" size={16} aria-hidden="true" />
              Fresh sheet
            </button>
          </div>
        </header>

        <div className="bwrap-grid">
          <section
            className="sapp-stage std-flow bwrap-stage"
            aria-labelledby="bwrap-stage-title"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="bwrap-stage-title" className="sapp-sr">
              Bubble wrap sheet
            </h2>

            <div className="bwrap-stage-top">
              <div className="sapp-tabs" role="group" aria-label="Sheet size">
                {GRID_PRESETS.map((preset) => (
                  <button
                    key={preset.size}
                    type="button"
                    className="sapp-tab"
                    aria-pressed={gridSize === preset.size}
                    onClick={() => handlePresetChange(preset.size)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {isCleared ? (
                <span className="bwrap-cleared-banner" role="status">
                  <TrophyIcon weight="fill" size={15} aria-hidden="true" />
                  {autoRefill ? 'Sheet cleared — refilling…' : 'Sheet cleared'}
                </span>
              ) : (
                <span className="sapp-chip sapp-chip-neutral">
                  {totalBubbles - popCount} left
                </span>
              )}
            </div>

            <div
              className="bwrap-sheet-wrap"
              onPointerLeave={() => {
                isPointerDownRef.current = false;
              }}
            >
              <div
                className="bwrap-sheet"
                style={{ '--bwrap-cols': gridSize }}
                role="grid"
                aria-label={`${gridSize} by ${gridSize} bubble wrap sheet`}
              >
                {bubbles.map((isPopped, index) => (
                  <button
                    key={`${gridSize}-${index}`}
                    type="button"
                    aria-label={
                      isPopped
                        ? `Bubble ${index + 1}, popped`
                        : `Pop bubble ${index + 1}`
                    }
                    aria-pressed={isPopped}
                    className={`bwrap-bubble${isPopped ? ' is-popped' : ''}`}
                    onPointerDown={(e) => {
                      if (e.button !== 0) return;
                      isPointerDownRef.current = true;
                      popBubble(index);
                    }}
                    onPointerEnter={() => {
                      if (isPointerDownRef.current) {
                        popBubble(index);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        popBubble(index);
                      }
                    }}
                  >
                    <span className="bwrap-bubble-dimple" aria-hidden="true" />
                    {isPopped && (
                      <span className="bwrap-bubble-burst" aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="bwrap-stage-foot">
              <span>Click or sweep across bubbles to pop</span>
              <span>
                <kbd className="sapp-kbd">R</kbd> Fresh sheet ·{' '}
                <kbd className="sapp-kbd">M</kbd> Mute
              </span>
            </div>
          </section>

          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="bwrap-stats-title">
              <div className="sapp-card-head">
                <h2 id="bwrap-stats-title">Sheet progress</h2>
                <span className="bwrap-progress-pct">{progress}%</span>
              </div>

              <div
                className="bwrap-progress-track"
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`bwrap-progress-fill${isCleared ? ' is-done' : ''}`}
                  style={{ width: `${progress}%` }}
                />
              </div>

              <dl className="sapp-stats">
                <div>
                  <dt>Popped</dt>
                  <dd>
                    {popCount} / {totalBubbles}
                  </dd>
                </div>
                <div>
                  <dt>Pops / sec</dt>
                  <dd>{popsPerSec.toFixed(1)}</dd>
                </div>
                <div>
                  <dt>Session total</dt>
                  <dd>{sessionTotal}</dd>
                </div>
                <div>
                  <dt>Peak rate</dt>
                  <dd>{peakRate.toFixed(1)}/s</dd>
                </div>
              </dl>
            </section>

            <section className="sapp-card" aria-labelledby="bwrap-opts-title">
              <div className="sapp-card-head">
                <h2 id="bwrap-opts-title">Options</h2>
                {sheetsCleared > 0 && (
                  <span className="sapp-chip sapp-chip-sage">
                    <SparkleIcon weight="fill" size={13} aria-hidden="true" />
                    {sheetsCleared}{' '}
                    {sheetsCleared === 1 ? 'sheet cleared' : 'sheets cleared'}
                  </span>
                )}
              </div>

              <button
                type="button"
                className="sapp-toggle"
                aria-pressed={autoRefill}
                onClick={() => setAutoRefill((v) => !v)}
              >
                <span>Auto-refill sheet when cleared</span>
                <span className="sapp-switch" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="sapp-toggle"
                aria-pressed={!muted}
                onClick={() => setMuted((v) => !v)}
              >
                <span>Pop sound effects</span>
                <span className="sapp-switch" aria-hidden="true" />
              </button>

              <div className="bwrap-actions">
                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={() => resetSheet()}
                >
                  <ArrowsClockwiseIcon
                    weight="bold"
                    size={16}
                    aria-hidden="true"
                  />
                  Roll a fresh sheet
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default BubbleWrapPage;

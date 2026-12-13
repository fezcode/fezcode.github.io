import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  DownloadSimpleIcon,
  PlayIcon,
  PauseIcon,
  ShuffleIcon,
  ArrowCounterClockwiseIcon,
  CopySimpleIcon,
  CheckIcon,
  SunIcon,
  MoonIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './SymbolFlow.css';

// ---------------------------------------------------------------------------
// Symbol Flow, Studio (Daylight) style: real-time generative flow field using
// crisp glyph streams on Daylight or Dark canvases with interactive cursor
// forces, custom symbol sets, one-click randomization, and PNG export.
// ---------------------------------------------------------------------------

const SYMBOL_SETS = [
  { id: 'binary', label: 'Binary', symbols: ['0', '1'] },
  {
    id: 'geometric',
    label: 'Geometric',
    symbols: ['+', '×', '□', '○', '△', '⬡'],
  },
  {
    id: 'alpha',
    label: 'Greek & Latin',
    symbols: ['A', 'B', 'X', 'Y', 'Z', 'Σ', 'Φ', 'Ω'],
  },
  {
    id: 'blocks',
    label: 'Shade blocks',
    symbols: ['█', '▓', '▒', '░', '▖', '▗', '▘', '▙'],
  },
  {
    id: 'botanical',
    label: 'Starlight',
    symbols: ['✦', '✧', '·', '∗', '◦', '❋'],
  },
  {
    id: 'custom',
    label: 'Custom glyphs',
    symbols: ['~', '*', '/', ':'],
  },
];

const CANVAS_PRESETS = [
  {
    id: 'paper',
    name: 'Studio paper',
    mode: 'daylight',
    bg: '#FAF9F6',
    ink: '#3F7A5C',
    sample: '✦',
  },
  {
    id: 'linen',
    name: 'Warm linen',
    mode: 'daylight',
    bg: '#F5EFE6',
    ink: '#C96442',
    sample: '○',
  },
  {
    id: 'sage-mist',
    name: 'Sage mist',
    mode: 'daylight',
    bg: '#DCEBE1',
    ink: '#16130F',
    sample: 'Σ',
  },
  {
    id: 'midnight',
    name: 'Midnight ink',
    mode: 'dark',
    bg: '#16130F',
    ink: '#6DB38E',
    sample: '0',
  },
  {
    id: 'obsidian',
    name: 'Obsidian brass',
    mode: 'dark',
    bg: '#11100E',
    ink: '#E3B65B',
    sample: '⬡',
  },
  {
    id: 'slate',
    name: 'Deep slate',
    mode: 'dark',
    bg: '#0E1520',
    ink: '#5EEAD4',
    sample: '▓',
  },
];

const INK_SWATCHES = [
  { name: 'Warm Ink', hex: '#16130F' },
  { name: 'Studio Sage', hex: '#3F7A5C' },
  { name: 'Terracotta', hex: '#C96442' },
  { name: 'Brass Gold', hex: '#E3B65B' },
  { name: 'Soft Sage', hex: '#6DB38E' },
  { name: 'Cyan Stream', hex: '#5EEAD4' },
  { name: 'Paper Ivory', hex: '#FAF9F6' },
];

const CURSOR_MODES = [
  { id: 'repel', label: 'Repel' },
  { id: 'attract', label: 'Attract' },
  { id: 'off', label: 'Off' },
];

function hexToRgb(hex) {
  const clean = (hex || '#faf9f6').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  return {
    r: parseInt(full.slice(0, 2), 16) || 0,
    g: parseInt(full.slice(2, 4), 16) || 0,
    b: parseInt(full.slice(4, 6), 16) || 0,
  };
}

const SymbolFlowPage = () => {
  const { addToast } = useToast();
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const requestRef = useRef(null);
  const sizeRef = useRef({ width: 800, height: 500 });
  const mouseRef = useRef({ x: -1000, y: -1000 });
  const particlesRef = useRef([]);

  const [presetId, setPresetId] = useState('paper');
  const [inkColor, setInkColor] = useState('#3F7A5C');
  const [symbolSetId, setSymbolSetId] = useState('geometric');
  const [customText, setCustomText] = useState('✦ · ○ + ×');
  const [density, setDensity] = useState(55);
  const [chaos, setChaos] = useState(0.0022);
  const [velocity, setVelocity] = useState(2.2);
  const [trail, setTrail] = useState(0.14);
  const [cursorMode, setCursorMode] = useState('repel');
  const [isPaused, setIsPaused] = useState(false);
  const [particleCount, setParticleCount] = useState(0);
  const [copiedPng, setCopiedPng] = useState(false);

  const activePreset =
    CANVAS_PRESETS.find((p) => p.id === presetId) || CANVAS_PRESETS[0];

  const activeSymbols = useMemo(() => {
    if (symbolSetId === 'custom') {
      const cleaned = customText.trim();
      if (!cleaned) return ['·'];
      const parts = cleaned.includes(' ')
        ? cleaned.split(/\s+/).filter(Boolean)
        : Array.from(cleaned);
      return parts.length > 0 ? parts : ['·'];
    }
    const found = SYMBOL_SETS.find((s) => s.id === symbolSetId);
    return found ? found.symbols : SYMBOL_SETS[0].symbols;
  }, [symbolSetId, customText]);

  const fillCanvasBackground = useCallback((bgHex) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { width, height } = sizeRef.current;
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }, []);

  const initParticles = useCallback(
    (width, height) => {
      if (!width || !height) return;
      const baseCount = Math.floor((width * height) / 1800);
      const count = Math.max(80, Math.min(900, Math.floor(baseCount * (density / 50))));
      particlesRef.current = Array.from({ length: count }, () => {
        const life = Math.random() * 200 + 100;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: 0,
          vy: 0,
          symbol:
            activeSymbols[Math.floor(Math.random() * activeSymbols.length)],
          size: Math.random() * 13 + 11,
          life,
          maxLife: life,
        };
      });
      setParticleCount(count);
    },
    [density, activeSymbols],
  );

  // Immediately repaint background cleanly whenever canvas preset changes
  useEffect(() => {
    fillCanvasBackground(activePreset.bg);
  }, [activePreset.bg, fillCanvasBackground]);

  // Resize listener + particle initialization
  useEffect(() => {
    const handleResize = () => {
      if (!containerRef.current || !canvasRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = window.devicePixelRatio || 1;

      sizeRef.current = { width: rect.width, height: rect.height };
      canvasRef.current.width = Math.round(rect.width * dpr);
      canvasRef.current.height = Math.round(rect.height * dpr);

      const ctx = canvasRef.current.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      fillCanvasBackground(activePreset.bg);
      initParticles(rect.width, rect.height);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [initParticles, fillCanvasBackground, activePreset.bg]);

  // Animation loop
  useEffect(() => {
    if (isPaused) return undefined;

    const { r, g, b } = hexToRgb(activePreset.bg);

    const step = (time) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const { width, height } = sizeRef.current;

      // Soft background fade for trails
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${trail})`;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = inkColor;

      const list = particlesRef.current;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];

        p.life -= 0.5;
        if (p.life <= 0) {
          p.x = Math.random() * width;
          p.y = Math.random() * height;
          p.life = Math.random() * 200 + 100;
          p.maxLife = p.life;
          p.symbol =
            activeSymbols[Math.floor(Math.random() * activeSymbols.length)];
        }

        const noise = p.x * chaos + p.y * chaos + time * 0.00045;
        const angle =
          Math.sin(noise * 10) * Math.PI + Math.cos(noise * 5) * Math.PI;

        const tx = Math.cos(angle) * velocity;
        const ty = Math.sin(angle) * velocity;

        p.vx += (tx - p.vx) * 0.1;
        p.vy += (ty - p.vy) * 0.1;

        if (cursorMode !== 'off') {
          const dx = mouseRef.current.x - p.x;
          const dy = mouseRef.current.y - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 1 && dist < 190) {
            const force = ((190 - dist) / 190) * 14 * (velocity / 2);
            const dir = cursorMode === 'attract' ? 1 : -1;
            p.vx += (dx / dist) * force * dir * 0.35;
            p.vy += (dy / dist) * force * dir * 0.35;
          }
        }

        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;

        const alpha = Math.max(
          0,
          Math.min(1, p.life / 20, (p.maxLife - p.life) / 20),
        );
        ctx.globalAlpha = alpha;
        ctx.font = `700 ${p.size}px "IBM Plex Mono", ui-monospace, monospace`;
        ctx.fillText(p.symbol, p.x, p.y);
      }

      ctx.globalAlpha = 1;
      requestRef.current = requestAnimationFrame(step);
    };

    requestRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(requestRef.current);
  }, [
    isPaused,
    activePreset.bg,
    inkColor,
    activeSymbols,
    chaos,
    velocity,
    trail,
    cursorMode,
  ]);

  const handleSelectPreset = (preset) => {
    setPresetId(preset.id);
    setInkColor(preset.ink);
  };

  const handleQuickModeSwitch = (mode) => {
    const match = CANVAS_PRESETS.find((p) => p.mode === mode);
    if (match) handleSelectPreset(match);
  };

  const handleRandomize = useCallback(() => {
    const nextPreset =
      CANVAS_PRESETS[Math.floor(Math.random() * CANVAS_PRESETS.length)];
    const standardSets = SYMBOL_SETS.filter((s) => s.id !== 'custom');
    const nextSet =
      standardSets[Math.floor(Math.random() * standardSets.length)];

    setPresetId(nextPreset.id);
    setInkColor(nextPreset.ink);
    setSymbolSetId(nextSet.id);
    setDensity(Math.floor(35 + Math.random() * 90));
    setChaos(Number((0.0008 + Math.random() * 0.0055).toFixed(4)));
    setVelocity(Number((1.0 + Math.random() * 4.5).toFixed(1)));
    setTrail(Number((0.05 + Math.random() * 0.25).toFixed(2)));
    setIsPaused(false);
  }, []);

  const handleReset = () => {
    setPresetId('paper');
    setInkColor('#3F7A5C');
    setSymbolSetId('geometric');
    setDensity(55);
    setChaos(0.0022);
    setVelocity(2.2);
    setTrail(0.14);
    setCursorMode('repel');
    setIsPaused(false);
    fillCanvasBackground('#FAF9F6');
    initParticles(sizeRef.current.width, sizeRef.current.height);
  };

  const handleMouseMove = (e) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    mouseRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `symbol-flow-${presetId}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
    addToast({
      title: 'Frame exported',
      message: 'Current flow field saved as a crisp PNG.',
      duration: 2200,
    });
  }, [presetId, addToast]);

  const handleCopyPng = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!navigator.clipboard || typeof window.ClipboardItem === 'undefined') {
      addToast({
        title: 'Clipboard image unavailable',
        message: 'Use Export PNG to save this frame.',
        type: 'error',
      });
      return;
    }
    try {
      const blob = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png'),
      );
      if (!blob) throw new Error('Encode failed');
      await navigator.clipboard.write([
        new window.ClipboardItem({ 'image/png': blob }),
      ]);
      setCopiedPng(true);
      setTimeout(() => setCopiedPng(false), 1800);
      addToast({
        title: 'PNG copied',
        message: 'Flow field snapshot copied to clipboard.',
        duration: 2000,
      });
    } catch {
      addToast({
        title: 'Copy blocked',
        message: 'Clipboard permission was denied. Try Export PNG instead.',
        type: 'error',
      });
    }
  }, [addToast]);

  // Keyboard shortcuts: Space pauses/resumes, R randomizes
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
        setIsPaused((p) => !p);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRandomize();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleRandomize]);

  return (
    <StudioSurface>
      <Seo
        title="Symbol Flow | Fezcodex"
        description="Interactive generative flow field visualizer with Daylight and Dark canvas presets, custom glyph sets, and PNG export."
        keywords={[
          'Fezcodex',
          'generative art',
          'canvas animation',
          'flow field',
          'symbol flow',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">GENERATIVE · FLOW FIELD</p>
            <h1 className="std-title">Symbol flow</h1>
            <p className="std-intro">
              Drift glyph streams across a live procedural vector field. Switch
              between Studio Daylight paper and deep dark canvases, stir the
              current with your cursor, or capture any frame as a PNG.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleRandomize}
            >
              <ShuffleIcon weight="bold" size={16} aria-hidden="true" />
              Randomize
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={handleDownload}
            >
              <DownloadSimpleIcon weight="bold" size={17} aria-hidden="true" />
              Export PNG
            </button>
          </div>
        </header>

        <div className="sapp-grid-sidebar">
          {/* Controls Sidebar */}
          <aside className="sapp-stack" aria-label="Flow field controls">
            <section className="sapp-card" aria-labelledby="sf-canvas-title">
              <div className="sapp-card-head">
                <h2 id="sf-canvas-title">Canvas & palette</h2>
                <div className="sapp-tabs" role="group" aria-label="Surface mode">
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={activePreset.mode === 'daylight'}
                    onClick={() => handleQuickModeSwitch('daylight')}
                  >
                    <SunIcon weight="bold" size={14} aria-hidden="true" />
                    Daylight
                  </button>
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={activePreset.mode === 'dark'}
                    onClick={() => handleQuickModeSwitch('dark')}
                  >
                    <MoonIcon weight="bold" size={14} aria-hidden="true" />
                    Dark
                  </button>
                </div>
              </div>

              <div className="sf-presets">
                {CANVAS_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="sf-preset-btn"
                    aria-pressed={presetId === preset.id}
                    onClick={() => handleSelectPreset(preset)}
                  >
                    <span
                      className="sf-preset-swatch"
                      style={{
                        background: preset.bg,
                        color: preset.ink,
                      }}
                      aria-hidden="true"
                    >
                      {preset.sample}
                    </span>
                    <span className="sf-preset-meta">
                      <span className="sf-preset-name">{preset.name}</span>
                      <span className="sf-preset-mode">
                        {preset.mode === 'daylight' ? 'Daylight' : 'Dark'}
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              <div>
                <span className="sapp-label">Ink color</span>
                <div className="sf-ink-row">
                  <input
                    type="color"
                    value={inkColor}
                    onChange={(e) => setInkColor(e.target.value)}
                    className="sf-color-input"
                    aria-label="Pick custom ink color"
                  />
                  {INK_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      className="sf-ink-swatch"
                      style={{ background: sw.hex }}
                      title={sw.name}
                      aria-label={`Ink ${sw.name}`}
                      aria-pressed={
                        inkColor.toUpperCase() === sw.hex.toUpperCase()
                      }
                      onClick={() => setInkColor(sw.hex)}
                    />
                  ))}
                </div>
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="sf-symbols-title">
              <h2 id="sf-symbols-title">Symbol set</h2>
              <div className="sf-symbol-list">
                {SYMBOL_SETS.map((set) => (
                  <button
                    key={set.id}
                    type="button"
                    className="sf-symbol-btn"
                    aria-pressed={symbolSetId === set.id}
                    onClick={() => setSymbolSetId(set.id)}
                  >
                    <span>{set.label}</span>
                    <span className="sf-symbol-preview">
                      {set.id === 'custom'
                        ? customText.slice(0, 8) || '·'
                        : set.symbols.slice(0, 4).join(' ')}
                    </span>
                  </button>
                ))}
              </div>

              {symbolSetId === 'custom' && (
                <div>
                  <label htmlFor="sf-custom-glyphs" className="sapp-label">
                    Custom characters (space-separated or continuous)
                  </label>
                  <input
                    id="sf-custom-glyphs"
                    type="text"
                    value={customText}
                    onChange={(e) => setCustomText(e.target.value)}
                    className="sapp-input is-mono"
                    placeholder="e.g. ✦ · ○ + ×"
                  />
                </div>
              )}
            </section>

            <section className="sapp-card" aria-labelledby="sf-field-title">
              <div className="sapp-card-head">
                <h2 id="sf-field-title">Field tuning</h2>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleReset}
                >
                  <ArrowCounterClockwiseIcon
                    weight="bold"
                    size={13}
                    aria-hidden="true"
                  />
                  Reset
                </button>
              </div>

              <div className="sf-slider-block">
                <div className="sf-slider-head">
                  <label htmlFor="sf-density">Stream density</label>
                  <span className="sf-slider-val">{density}%</span>
                </div>
                <input
                  id="sf-density"
                  type="range"
                  min={15}
                  max={180}
                  value={density}
                  onChange={(e) => setDensity(Number(e.target.value))}
                  className="sapp-range"
                />
              </div>

              <div className="sf-slider-block">
                <div className="sf-slider-head">
                  <label htmlFor="sf-chaos">Turbulence</label>
                  <span className="sf-slider-val">
                    {Math.round(chaos * 10000)}
                  </span>
                </div>
                <input
                  id="sf-chaos"
                  type="range"
                  min={0.0002}
                  max={0.009}
                  step={0.0002}
                  value={chaos}
                  onChange={(e) => setChaos(Number(e.target.value))}
                  className="sapp-range"
                />
              </div>

              <div className="sf-slider-block">
                <div className="sf-slider-head">
                  <label htmlFor="sf-velocity">Flow speed</label>
                  <span className="sf-slider-val">{velocity.toFixed(1)}×</span>
                </div>
                <input
                  id="sf-velocity"
                  type="range"
                  min={0.2}
                  max={8}
                  step={0.1}
                  value={velocity}
                  onChange={(e) => setVelocity(Number(e.target.value))}
                  className="sapp-range"
                />
              </div>

              <div className="sf-slider-block">
                <div className="sf-slider-head">
                  <label htmlFor="sf-trail">Trail persistence</label>
                  <span className="sf-slider-val">
                    {Math.round((1 - trail) * 100)}%
                  </span>
                </div>
                <input
                  id="sf-trail"
                  type="range"
                  min={0.02}
                  max={0.45}
                  step={0.01}
                  value={trail}
                  onChange={(e) => setTrail(Number(e.target.value))}
                  className="sapp-range"
                />
              </div>

              <div>
                <span className="sapp-label">Cursor interaction</span>
                <div className="sf-pill-row" role="group" aria-label="Cursor interaction">
                  {CURSOR_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className="sapp-pill"
                      aria-pressed={cursorMode === m.id}
                      onClick={() => setCursorMode(m.id)}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </aside>

          {/* Interactive Canvas Stage */}
          <div className="sapp-stack sf-stage-col">
            <section
              className="sapp-stage std-flow"
              aria-labelledby="sf-stage-title"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="sf-stage-title" className="sapp-sr">
                Live flow field canvas
              </h2>

              <div className="sf-stage-bar">
                <span
                  className={`sapp-chip ${isPaused ? 'sapp-chip-brass' : 'sapp-chip-sage'}`}
                >
                  {isPaused ? 'Paused' : 'Flowing'} · {particleCount} glyphs
                </span>
                <span className="sapp-chip sapp-chip-neutral">
                  {activePreset.name}
                </span>
              </div>

              <div className="sf-canvas-shell">
                <div
                  ref={containerRef}
                  className="sf-canvas-wrap"
                  style={{ background: activePreset.bg }}
                  onMouseMove={handleMouseMove}
                  onMouseLeave={() => {
                    mouseRef.current = { x: -1000, y: -1000 };
                  }}
                >
                  <canvas
                    ref={canvasRef}
                    className="sf-canvas"
                    aria-label="Interactive symbol flow field canvas"
                  />
                  <span
                    className={`sf-canvas-badge ${activePreset.mode === 'daylight' ? 'is-light' : 'is-dark'}`}
                  >
                    {cursorMode === 'off'
                      ? 'Cursor force off'
                      : `Move cursor to ${cursorMode}`}
                  </span>
                </div>
              </div>

              <div className="sf-stage-foot">
                <span className="sf-hints">
                  <span>
                    <kbd className="sapp-kbd">Space</kbd>{' '}
                    {isPaused ? 'Resume' : 'Pause'}
                  </span>
                  <span>·</span>
                  <span>
                    <kbd className="sapp-kbd">R</kbd> Randomize
                  </span>
                </span>

                <div className="sf-actions">
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={() => setIsPaused((p) => !p)}
                  >
                    {isPaused ? (
                      <>
                        <PlayIcon weight="fill" size={15} aria-hidden="true" />
                        Resume
                      </>
                    ) : (
                      <>
                        <PauseIcon weight="fill" size={15} aria-hidden="true" />
                        Pause
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={handleRandomize}
                  >
                    <ShuffleIcon weight="bold" size={15} aria-hidden="true" />
                    Randomize
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={handleCopyPng}
                  >
                    {copiedPng ? (
                      <>
                        <CheckIcon weight="bold" size={15} aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <CopySimpleIcon
                          weight="bold"
                          size={15}
                          aria-hidden="true"
                        />
                        Copy PNG
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-main"
                    onClick={handleDownload}
                  >
                    <DownloadSimpleIcon
                      weight="bold"
                      size={16}
                      aria-hidden="true"
                    />
                    Export PNG
                  </button>
                </div>
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="sf-notes-title">
              <h2 id="sf-notes-title">How the field works</h2>
              <p
                className="std-muted"
                style={{ margin: 0, fontSize: '0.9375rem' }}
              >
                Each glyph samples a smooth layered sine-and-cosine angle field
                that drifts slowly over time. Higher turbulence tightens the
                swirls, while higher trail persistence lets previous frames fade
                out more gently into the canvas paper or ink backdrop.
              </p>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default SymbolFlowPage;

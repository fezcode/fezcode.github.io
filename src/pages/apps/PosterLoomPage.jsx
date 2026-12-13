import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowCounterClockwiseIcon,
  ArrowsClockwiseIcon,
  ArrowsLeftRightIcon,
  TextAaIcon,
  SelectionIcon,
  DownloadSimpleIcon,
  PaintBrushIcon,
  ShuffleIcon,
  CopySimpleIcon,
  CheckIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './PosterLoom.css';

const LAYOUTS = [
  { id: 'bauhaus', label: 'Bauhaus Grid' },
  { id: 'technical', label: 'Tech Spec' },
  { id: 'minimal', label: 'Crosshair' },
  { id: 'column', label: 'The Column' },
  { id: 'diagonal', label: 'Diagonal Scan' },
];

const COLORS = [
  { name: 'Warm Paper', hex: '#faf9f6' },
  { name: 'Espresso Ink', hex: '#16130f' },
  { name: 'Studio Sage', hex: '#3f7a5c' },
  { name: 'Terracotta', hex: '#c96442' },
  { name: 'Warm Brass', hex: '#e3b65b' },
  { name: 'Sandstone', hex: '#e8e1d5' },
  { name: 'Midnight', hex: '#141926' },
  { name: 'Slate Blue', hex: '#365c97' },
  { name: 'Salmon Signal', hex: '#fa8072' },
  { name: 'Violet', hex: '#77518b' },
  { name: 'Pure White', hex: '#ffffff' },
];

// Curated high-contrast pairs for one-click Randomize Layout & Palette
const PALETTE_PAIRS = [
  { primary: '#faf9f6', accent: '#16130f', label: 'Daylight Ink' },
  { primary: '#faf9f6', accent: '#c96442', label: 'Paper & Terracotta' },
  { primary: '#faf9f6', accent: '#3f7a5c', label: 'Paper & Sage' },
  { primary: '#e8e1d5', accent: '#16130f', label: 'Sandstone & Ink' },
  { primary: '#16130f', accent: '#e3b65b', label: 'Espresso & Brass' },
  { primary: '#16130f', accent: '#dcebe1', label: 'Ink & Mist' },
  { primary: '#3f7a5c', accent: '#faf9f6', label: 'Sage & Paper' },
  { primary: '#c96442', accent: '#faf9f6', label: 'Terracotta & Paper' },
  { primary: '#141926', accent: '#fa8072', label: 'Midnight & Coral' },
  { primary: '#365c97', accent: '#faf9f6', label: 'Cobalt & Paper' },
];

const DEFAULT_STATE = {
  layout: 'bauhaus',
  primaryHex: '#faf9f6',
  accentHex: '#16130f',
  headerText: 'FEZCODEX',
  subHeaderText: 'STUDIO EDITION',
  sidebarText: 'NO. 049 · DAYLIGHT',
  footerText: 'GRAPHIC POSTER LOOM · 2026',
  headerSize: 120,
  subHeaderSize: 24,
  sidebarSize: 18,
  footerSize: 14,
  noiseOpacity: 0.08,
  gridOpacity: 0.16,
};

const PosterLoomPage = () => {
  const { addToast } = useToast();
  const canvasRef = useRef(null);
  const copyTimerRef = useRef(null);

  // Poster State
  const [layout, setLayout] = useState(DEFAULT_STATE.layout);
  const [primaryHex, setPrimaryHex] = useState(DEFAULT_STATE.primaryHex);
  const [accentHex, setAccentHex] = useState(DEFAULT_STATE.accentHex);
  const [headerText, setHeaderText] = useState(DEFAULT_STATE.headerText);
  const [subHeaderText, setSubHeaderText] = useState(
    DEFAULT_STATE.subHeaderText,
  );
  const [sidebarText, setSidebarText] = useState(DEFAULT_STATE.sidebarText);
  const [footerText, setFooterText] = useState(DEFAULT_STATE.footerText);
  const [headerSize, setHeaderSize] = useState(DEFAULT_STATE.headerSize);
  const [subHeaderSize, setSubHeaderSize] = useState(
    DEFAULT_STATE.subHeaderSize,
  );
  const [sidebarSize, setSidebarSize] = useState(DEFAULT_STATE.sidebarSize);
  const [footerSize, setFooterSize] = useState(DEFAULT_STATE.footerSize);
  const [noiseOpacity, setNoiseOpacity] = useState(DEFAULT_STATE.noiseOpacity);
  const [gridOpacity, setGridOpacity] = useState(DEFAULT_STATE.gridOpacity);
  const [seed, setSeed] = useState(() => Math.random());
  const [copiedPng, setCopiedPng] = useState(false);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const drawPoster = useCallback(
    (ctx, width, height) => {
      const scale = width / 1000;
      const padding = 60 * scale;

      // 1. Background
      ctx.fillStyle = primaryHex;
      ctx.fillRect(0, 0, width, height);

      // 2. Grid Layer
      if (gridOpacity > 0) {
        ctx.strokeStyle = accentHex;
        ctx.globalAlpha = gridOpacity;
        ctx.lineWidth = 1 * scale;
        const gridSize = 50 * scale;

        ctx.beginPath();
        for (let x = 0; x <= width; x += gridSize) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
        }
        for (let y = 0; y <= height; y += gridSize) {
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
        }
        ctx.stroke();
        ctx.globalAlpha = 1.0;
      }

      // 3. Generative Shapes (based on seed)
      const rng = (s) => {
        let v = s * 12345.678;
        return () => {
          v = (v * 987.654) % 1;
          return v;
        };
      };
      const getRand = rng(seed);

      ctx.save();
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 2 * scale;

      if (layout === 'bauhaus') {
        for (let i = 0; i < 5; i++) {
          ctx.strokeRect(
            getRand() * width,
            getRand() * height,
            200 * scale * getRand(),
            200 * scale * getRand(),
          );
          ctx.beginPath();
          ctx.arc(
            getRand() * width,
            getRand() * height,
            100 * scale * getRand(),
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }
      } else if (layout === 'technical') {
        ctx.beginPath();
        ctx.moveTo(width / 2, padding);
        ctx.lineTo(width / 2, height - padding);
        ctx.stroke();
        for (let i = 0; i < 10; i++) {
          const y = padding + getRand() * (height - padding * 2);
          ctx.strokeRect(width / 2 - 20 * scale, y, 40 * scale, 2 * scale);
        }
      } else if (layout === 'minimal') {
        const cx = width / 2;
        const cy = height / 2;
        const size = 100 * scale;
        ctx.beginPath();
        ctx.moveTo(cx - size, cy);
        ctx.lineTo(cx + size, cy);
        ctx.moveTo(cx, cy - size);
        ctx.lineTo(cx, cy + size);
        ctx.stroke();
        ctx.strokeRect(cx - size / 4, cy - size / 4, size / 2, size / 2);
      } else if (layout === 'column') {
        const colX = padding * 3;
        ctx.beginPath();
        ctx.moveTo(colX, padding);
        ctx.lineTo(colX, height - padding);
        ctx.stroke();

        for (let i = 0; i < 20; i++) {
          const y = padding + (i * (height - padding * 2)) / 20;
          ctx.strokeRect(colX - 10 * scale, y, 20 * scale, 1 * scale);
        }
      } else if (layout === 'diagonal') {
        ctx.save();
        ctx.globalAlpha = Math.max(0.15, gridOpacity);
        ctx.lineWidth = 2 * scale;
        const step = 40 * scale;
        for (let i = -height; i < width + height; i += step) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i + height, height);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();

      // 4. Typography
      ctx.fillStyle = accentHex;
      ctx.textBaseline = 'top';

      // Header
      ctx.font = `bold ${headerSize * scale}px "JetBrains Mono", "IBM Plex Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(headerText.toUpperCase(), padding, padding);

      // Subheader
      ctx.font = `bold ${subHeaderSize * scale}px "JetBrains Mono", "IBM Plex Mono", monospace`;
      ctx.fillText(
        subHeaderText.toUpperCase(),
        padding,
        padding + (headerSize + 20) * scale,
      );

      // Sidebar (Vertical)
      ctx.save();
      ctx.translate(width - padding, height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.font = `bold ${sidebarSize * scale}px "JetBrains Mono", "IBM Plex Mono", monospace`;
      ctx.fillText(sidebarText.toUpperCase(), 0, 0);
      ctx.restore();

      // Footer
      ctx.font = `bold ${footerSize * scale}px "JetBrains Mono", "IBM Plex Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(
        footerText.toUpperCase(),
        padding,
        height - padding - footerSize * scale,
      );

      // 5. Border
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 10 * scale;
      ctx.strokeRect(
        padding / 2,
        padding / 2,
        width - padding,
        height - padding,
      );

      // 6. Noise Layer
      if (noiseOpacity > 0) {
        const noiseSize = 256;
        const noiseCanvas = document.createElement('canvas');
        noiseCanvas.width = noiseSize;
        noiseCanvas.height = noiseSize;
        const nCtx = noiseCanvas.getContext('2d');
        const nData = nCtx.createImageData(noiseSize, noiseSize);
        for (let i = 0; i < nData.data.length; i += 4) {
          const val = Math.random() * 255;
          nData.data[i] = nData.data[i + 1] = nData.data[i + 2] = val;
          nData.data[i + 3] = 255;
        }
        nCtx.putImageData(nData, 0, 0);

        ctx.save();
        ctx.globalAlpha = noiseOpacity;
        ctx.globalCompositeOperation = 'overlay';
        const pattern = ctx.createPattern(noiseCanvas, 'repeat');
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    },
    [
      layout,
      primaryHex,
      accentHex,
      headerText,
      subHeaderText,
      sidebarText,
      footerText,
      headerSize,
      subHeaderSize,
      sidebarSize,
      footerSize,
      noiseOpacity,
      gridOpacity,
      seed,
    ],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const render = () => {
      const ctx = canvas.getContext('2d');
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawPoster(ctx, rect.width, rect.height);
    };

    let active = true;
    document.fonts.ready.then(() => {
      if (active) render();
    });

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => render())
        : null;
    observer?.observe(canvas);

    return () => {
      active = false;
      observer?.disconnect();
    };
  }, [drawPoster]);

  const handleRandomizeAll = () => {
    const otherLayouts = LAYOUTS.filter((l) => l.id !== layout);
    const nextLayout =
      otherLayouts[Math.floor(Math.random() * otherLayouts.length)] ||
      LAYOUTS[0];
    const otherPairs = PALETTE_PAIRS.filter(
      (p) => p.primary !== primaryHex || p.accent !== accentHex,
    );
    const nextPair =
      otherPairs[Math.floor(Math.random() * otherPairs.length)] ||
      PALETTE_PAIRS[0];

    setLayout(nextLayout.id);
    setPrimaryHex(nextPair.primary);
    setAccentHex(nextPair.accent);
    setSeed(Math.random());
    addToast({
      title: 'Poster randomized',
      message: `${nextLayout.label} · ${nextPair.label}`,
    });
  };

  const handleSwapColors = () => {
    setPrimaryHex(accentHex);
    setAccentHex(primaryHex);
  };

  const handleReset = () => {
    setLayout(DEFAULT_STATE.layout);
    setPrimaryHex(DEFAULT_STATE.primaryHex);
    setAccentHex(DEFAULT_STATE.accentHex);
    setHeaderText(DEFAULT_STATE.headerText);
    setSubHeaderText(DEFAULT_STATE.subHeaderText);
    setSidebarText(DEFAULT_STATE.sidebarText);
    setFooterText(DEFAULT_STATE.footerText);
    setHeaderSize(DEFAULT_STATE.headerSize);
    setSubHeaderSize(DEFAULT_STATE.subHeaderSize);
    setSidebarSize(DEFAULT_STATE.sidebarSize);
    setFooterSize(DEFAULT_STATE.footerSize);
    setNoiseOpacity(DEFAULT_STATE.noiseOpacity);
    setGridOpacity(DEFAULT_STATE.gridOpacity);
    setSeed(Math.random());
  };

  const buildMasterCanvas = () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const W = 2160;
    const H = 3240;
    canvas.width = W;
    canvas.height = H;
    drawPoster(ctx, W, H);
    return canvas;
  };

  const handleDownload = () => {
    const canvas = buildMasterCanvas();
    const link = document.createElement('a');
    link.download = `poster-loom-${layout}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
    addToast({
      title: 'Poster exported',
      message: 'Saved 2160×3240 print-ready PNG.',
    });
  };

  const handleCopyPng = () => {
    if (
      typeof ClipboardItem === 'undefined' ||
      !navigator.clipboard ||
      !navigator.clipboard.write
    ) {
      addToast({
        title: 'Clipboard image unsupported',
        message: 'Use Download PNG in this browser.',
      });
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      navigator.clipboard
        .write([new ClipboardItem({ 'image/png': blob })])
        .then(() => {
          setCopiedPng(true);
          clearTimeout(copyTimerRef.current);
          copyTimerRef.current = setTimeout(() => setCopiedPng(false), 1800);
          addToast({
            title: 'Poster copied',
            message: 'Preview PNG copied to clipboard.',
          });
        })
        .catch(() => {
          addToast({
            title: 'Copy blocked',
            message: 'Browser prevented clipboard write. Try Download PNG.',
          });
        });
    }, 'image/png');
  };

  const currentLayoutLabel =
    LAYOUTS.find((l) => l.id === layout)?.label || 'Bauhaus Grid';

  return (
    <StudioSurface>
      <Seo
        title="Poster Loom | Fezcodex"
        description="Construct graphic posters with generative shapes, balanced grids, and technical typography."
        keywords={[
          'Fezcodex',
          'poster generator',
          'graphic design',
          'generative art',
          'typography tool',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">CREATIVE · GRAPHIC POSTER MAKER</p>
            <h1 className="std-title">Poster loom</h1>
            <p className="std-intro">
              Compose Swiss-inspired posters with generative geometry, grid
              scaffolding, and crisp monospace type. Export at 2160×3240 for
              print or digital display.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleRandomizeAll}
            >
              <ShuffleIcon weight="bold" size={16} aria-hidden="true" />
              Randomize
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={handleDownload}
            >
              <DownloadSimpleIcon weight="bold" size={18} aria-hidden="true" />
              Download PNG
            </button>
          </div>
        </header>

        <div className="sapp-grid-sidebar">
          {/* LEFT: Editor Sidebar */}
          <div className="sapp-stack">
            {/* Layout & Palette Card */}
            <section className="sapp-card" aria-labelledby="ploom-layout-title">
              <div className="sapp-card-head">
                <h2 id="ploom-layout-title">Layout & palette</h2>
                <SelectionIcon
                  size={18}
                  weight="bold"
                  color="var(--std-muted)"
                  aria-hidden="true"
                />
              </div>

              <div className="ploom-field">
                <span className="sapp-label">Structure</span>
                <div className="ploom-layouts">
                  {LAYOUTS.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      className={`ploom-layout-btn${layout === l.id ? ' is-active' : ''}`}
                      onClick={() => setLayout(l.id)}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ploom-field">
                <div className="ploom-field-head">
                  <span className="sapp-label" style={{ marginBottom: 0 }}>
                    Paper / background
                  </span>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={handleSwapColors}
                    title="Swap background and ink colors"
                  >
                    <ArrowsLeftRightIcon
                      weight="bold"
                      size={13}
                      aria-hidden="true"
                    />
                    Swap
                  </button>
                </div>
                <div className="ploom-swatch-row">
                  {COLORS.map((c) => (
                    <button
                      key={`base-${c.name}`}
                      type="button"
                      onClick={() => setPrimaryHex(c.hex)}
                      className={`ploom-swatch${primaryHex.toLowerCase() === c.hex.toLowerCase() ? ' is-active' : ''}`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                      aria-label={`Background color: ${c.name}`}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Custom background color"
                    value={primaryHex}
                    onChange={(e) => setPrimaryHex(e.target.value)}
                    className="ploom-color-custom"
                    title="Pick custom background color"
                  />
                </div>
              </div>

              <div className="ploom-field">
                <span className="sapp-label">Ink / accent</span>
                <div className="ploom-swatch-row">
                  {COLORS.map((c) => (
                    <button
                      key={`accent-${c.name}`}
                      type="button"
                      onClick={() => setAccentHex(c.hex)}
                      className={`ploom-swatch${accentHex.toLowerCase() === c.hex.toLowerCase() ? ' is-active' : ''}`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                      aria-label={`Ink color: ${c.name}`}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Custom ink color"
                    value={accentHex}
                    onChange={(e) => setAccentHex(e.target.value)}
                    className="ploom-color-custom"
                    title="Pick custom ink color"
                  />
                </div>
              </div>
            </section>

            {/* Typography Card */}
            <section className="sapp-card" aria-labelledby="ploom-type-title">
              <div className="sapp-card-head">
                <h2 id="ploom-type-title">Typography</h2>
                <TextAaIcon
                  size={18}
                  weight="bold"
                  color="var(--std-muted)"
                  aria-hidden="true"
                />
              </div>

              {/* Primary Header */}
              <div className="ploom-field">
                <div className="ploom-field-head">
                  <label
                    className="sapp-label"
                    htmlFor="ploom-header"
                    style={{ marginBottom: 0 }}
                  >
                    Headline
                  </label>
                  <div className="ploom-size-inline">
                    <span className="ploom-val">{headerSize}px</span>
                    <input
                      type="range"
                      aria-label="Headline size"
                      min="20"
                      max="250"
                      value={headerSize}
                      onChange={(e) =>
                        setHeaderSize(parseInt(e.target.value, 10))
                      }
                      className="sapp-range"
                    />
                  </div>
                </div>
                <input
                  id="ploom-header"
                  type="text"
                  value={headerText}
                  onChange={(e) => setHeaderText(e.target.value)}
                  className="sapp-input is-mono"
                />
              </div>

              {/* Subheader */}
              <div className="ploom-field">
                <div className="ploom-field-head">
                  <label
                    className="sapp-label"
                    htmlFor="ploom-subheader"
                    style={{ marginBottom: 0 }}
                  >
                    Subheadline
                  </label>
                  <div className="ploom-size-inline">
                    <span className="ploom-val">{subHeaderSize}px</span>
                    <input
                      type="range"
                      aria-label="Subheadline size"
                      min="8"
                      max="80"
                      value={subHeaderSize}
                      onChange={(e) =>
                        setSubHeaderSize(parseInt(e.target.value, 10))
                      }
                      className="sapp-range"
                    />
                  </div>
                </div>
                <input
                  id="ploom-subheader"
                  type="text"
                  value={subHeaderText}
                  onChange={(e) => setSubHeaderText(e.target.value)}
                  className="sapp-input is-mono"
                />
              </div>

              {/* Sidebar */}
              <div className="ploom-field">
                <div className="ploom-field-head">
                  <label
                    className="sapp-label"
                    htmlFor="ploom-sidebar"
                    style={{ marginBottom: 0 }}
                  >
                    Side margin label
                  </label>
                  <div className="ploom-size-inline">
                    <span className="ploom-val">{sidebarSize}px</span>
                    <input
                      type="range"
                      aria-label="Side margin label size"
                      min="8"
                      max="60"
                      value={sidebarSize}
                      onChange={(e) =>
                        setSidebarSize(parseInt(e.target.value, 10))
                      }
                      className="sapp-range"
                    />
                  </div>
                </div>
                <input
                  id="ploom-sidebar"
                  type="text"
                  value={sidebarText}
                  onChange={(e) => setSidebarText(e.target.value)}
                  className="sapp-input is-mono"
                />
              </div>

              {/* Footer */}
              <div className="ploom-field">
                <div className="ploom-field-head">
                  <label
                    className="sapp-label"
                    htmlFor="ploom-footer"
                    style={{ marginBottom: 0 }}
                  >
                    Footer line
                  </label>
                  <div className="ploom-size-inline">
                    <span className="ploom-val">{footerSize}px</span>
                    <input
                      type="range"
                      aria-label="Footer line size"
                      min="8"
                      max="60"
                      value={footerSize}
                      onChange={(e) =>
                        setFooterSize(parseInt(e.target.value, 10))
                      }
                      className="sapp-range"
                    />
                  </div>
                </div>
                <input
                  id="ploom-footer"
                  type="text"
                  value={footerText}
                  onChange={(e) => setFooterText(e.target.value)}
                  className="sapp-input is-mono"
                />
              </div>
            </section>

            {/* Texture & Grid Card */}
            <section
              className="sapp-card"
              aria-labelledby="ploom-texture-title"
            >
              <div className="sapp-card-head">
                <h2 id="ploom-texture-title">Texture & grid</h2>
                <PaintBrushIcon
                  size={18}
                  weight="bold"
                  color="var(--std-muted)"
                  aria-hidden="true"
                />
              </div>

              <div className="ploom-field">
                <div className="ploom-field-head">
                  <span className="sapp-label" style={{ marginBottom: 0 }}>
                    Paper grain
                  </span>
                  <span className="ploom-val">
                    {Math.round(noiseOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.5"
                  step="0.01"
                  value={noiseOpacity}
                  onChange={(e) => setNoiseOpacity(parseFloat(e.target.value))}
                  className="sapp-range"
                />
              </div>

              <div className="ploom-field">
                <div className="ploom-field-head">
                  <span className="sapp-label" style={{ marginBottom: 0 }}>
                    Grid opacity
                  </span>
                  <span className="ploom-val">
                    {Math.round(gridOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.8"
                  step="0.01"
                  value={gridOpacity}
                  onChange={(e) => setGridOpacity(parseFloat(e.target.value))}
                  className="sapp-range"
                />
              </div>

              <button
                type="button"
                className="sapp-btn-soft"
                onClick={() => setSeed(Math.random())}
              >
                <ArrowsClockwiseIcon
                  weight="bold"
                  size={16}
                  aria-hidden="true"
                />
                Regenerate shapes
              </button>
            </section>
          </div>

          {/* RIGHT: Daylight Toolbar & Poster Stage */}
          <div className="sapp-stack">
            <section
              className="sapp-stage std-flow"
              aria-labelledby="ploom-stage-title"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="ploom-stage-title" className="sapp-sr">
                Poster preview
              </h2>

              <div className="ploom-stage-wrap">
                <div className="ploom-toolbar">
                  <div className="ploom-toolbar-group">
                    <span className="sapp-chip sapp-chip-sage">
                      <SparkleIcon weight="fill" size={13} aria-hidden="true" />
                      {currentLayoutLabel}
                    </span>
                    <button
                      type="button"
                      className="sapp-btn-glass"
                      onClick={handleRandomizeAll}
                    >
                      <ShuffleIcon weight="bold" size={15} aria-hidden="true" />
                      Randomize layout & palette
                    </button>
                    <button
                      type="button"
                      className="sapp-btn-glass"
                      onClick={() => setSeed(Math.random())}
                    >
                      <ArrowsClockwiseIcon
                        weight="bold"
                        size={15}
                        aria-hidden="true"
                      />
                      New shapes
                    </button>
                  </div>

                  <div className="ploom-toolbar-group">
                    <button
                      type="button"
                      className="sapp-btn-glass"
                      onClick={handleCopyPng}
                    >
                      {copiedPng ? (
                        <>
                          <CheckIcon
                            weight="bold"
                            size={15}
                            aria-hidden="true"
                          />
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
                      className="sapp-btn-glass"
                      onClick={handleReset}
                    >
                      <ArrowCounterClockwiseIcon
                        weight="bold"
                        size={15}
                        aria-hidden="true"
                      />
                      Reset
                    </button>
                  </div>
                </div>

                <div className="ploom-canvas-wrap">
                  <canvas ref={canvasRef} className="ploom-canvas" />
                </div>

                <div className="ploom-meta">
                  <span>Export resolution: 2160 × 3240 px (2:3 ratio)</span>
                  <span>
                    Base {primaryHex.toUpperCase()} · Ink{' '}
                    {accentHex.toUpperCase()}
                  </span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default PosterLoomPage;

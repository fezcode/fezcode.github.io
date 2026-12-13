import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeftIcon,
  PaletteIcon,
  PlusIcon,
  TrashIcon,
  ArrowsClockwiseIcon,
  TextAaIcon,
  SlidersHorizontalIcon,
  DownloadSimpleIcon,
  CopySimpleIcon,
  CheckIcon,
  ShuffleIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './BlendLab.css';

const DEFAULT_COLORS = [
  '#3f7a5c',
  '#c96442',
  '#e3b65b',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#10b981',
  '#ef4444',
];

const PRESETS = [
  {
    id: 'daylight',
    name: 'Studio Daylight',
    baseColor: '#faf9f6',
    blendMode: 'normal',
    blurAmount: 78,
    noiseOpacity: 0.08,
    topFontColor: '#16130f',
    bottomFontColor: '#3f7a5c',
    swatch: 'linear-gradient(135deg, #dcebe1, #f7dfd3, #f6e9cc)',
    blobs: [
      { id: 101, color: '#a8d5bc', x: 18, y: 24, size: 46 },
      { id: 102, color: '#f3b79f', x: 78, y: 28, size: 44 },
      { id: 103, color: '#efd08a', x: 52, y: 80, size: 48 },
    ],
  },
  {
    id: 'terracotta',
    name: 'Warm Terracotta',
    baseColor: '#f7eee6',
    blendMode: 'normal',
    blurAmount: 72,
    noiseOpacity: 0.1,
    topFontColor: '#16130f',
    bottomFontColor: '#a4462a',
    swatch: 'linear-gradient(135deg, #c96442, #e3b65b, #f7dfd3)',
    blobs: [
      { id: 201, color: '#d97a58', x: 24, y: 30, size: 45 },
      { id: 202, color: '#e6be6c', x: 76, y: 68, size: 52 },
      { id: 203, color: '#e8a28c', x: 64, y: 18, size: 36 },
    ],
  },
  {
    id: 'sage-mist',
    name: 'Sage Mist',
    baseColor: '#f1f5f1',
    blendMode: 'normal',
    blurAmount: 85,
    noiseOpacity: 0.07,
    topFontColor: '#1a2e23',
    bottomFontColor: '#3f7a5c',
    swatch: 'linear-gradient(135deg, #3f7a5c, #9ec9b0, #e3b65b)',
    blobs: [
      { id: 301, color: '#5b9a78', x: 20, y: 70, size: 48 },
      { id: 302, color: '#b4dbc3', x: 72, y: 26, size: 54 },
      { id: 303, color: '#e8d08e', x: 52, y: 50, size: 34 },
    ],
  },
  {
    id: 'chromatic',
    name: 'Chromatic Glow',
    baseColor: '#0c0c10',
    blendMode: 'screen',
    blurAmount: 60,
    noiseOpacity: 0.15,
    topFontColor: '#ffffff',
    bottomFontColor: '#ffffff',
    swatch: 'linear-gradient(135deg, #ef4444, #10b981, #3b82f6)',
    blobs: [
      { id: 401, color: '#ef4444', x: 20, y: 20, size: 40 },
      { id: 402, color: '#10b981', x: 70, y: 30, size: 50 },
      { id: 403, color: '#3b82f6', x: 40, y: 70, size: 45 },
    ],
  },
  {
    id: 'sunset-bloom',
    name: 'Sunset Bloom',
    baseColor: '#1b1024',
    blendMode: 'screen',
    blurAmount: 70,
    noiseOpacity: 0.14,
    topFontColor: '#fff8f1',
    bottomFontColor: '#fde0c5',
    swatch: 'linear-gradient(135deg, #fb923c, #ec4899, #8b5cf6)',
    blobs: [
      { id: 501, color: '#fb923c', x: 22, y: 72, size: 46 },
      { id: 502, color: '#ec4899', x: 56, y: 36, size: 50 },
      { id: 503, color: '#8b5cf6', x: 84, y: 24, size: 42 },
    ],
  },
  {
    id: 'northern-lights',
    name: 'Northern Lights',
    baseColor: '#0a141d',
    blendMode: 'screen',
    blurAmount: 76,
    noiseOpacity: 0.12,
    topFontColor: '#f2fff9',
    bottomFontColor: '#a7f3d0',
    swatch: 'linear-gradient(135deg, #06b6d4, #10b981, #6366f1)',
    blobs: [
      { id: 601, color: '#06b6d4', x: 26, y: 32, size: 44 },
      { id: 602, color: '#10b981', x: 64, y: 60, size: 52 },
      { id: 603, color: '#6366f1', x: 80, y: 22, size: 40 },
    ],
  },
];

const BLEND_MODES = [
  { label: 'Soft Overlay (Daylight)', value: 'normal' },
  { label: 'Screen (Vibrant / Dark)', value: 'screen' },
  { label: 'Multiply (Ink Wash)', value: 'multiply' },
];

const ASPECT_OPTIONS = [
  { id: 'wide', label: '16:9 · 4K', width: 3840, height: 2160 },
  { id: 'square', label: '1:1 · Square', width: 2400, height: 2400 },
];

const isLightHex = (hex) => {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 155;
};

const BlendLabPage = () => {
  const { addToast } = useToast();
  const canvasRef = useRef(null);
  const copyTimerRef = useRef(null);

  const initialPreset = PRESETS[0];

  const [activePreset, setActivePreset] = useState(initialPreset.id);
  const [baseColor, setBaseColor] = useState(initialPreset.baseColor);
  const [blendMode, setBlendMode] = useState(initialPreset.blendMode);
  const [aspectId, setAspectId] = useState('wide');
  const [blobs, setBlobs] = useState(initialPreset.blobs);
  const [blurAmount, setBlurAmount] = useState(initialPreset.blurAmount);
  const [noiseOpacity, setNoiseOpacity] = useState(initialPreset.noiseOpacity);

  // Text Layer 1
  const [topText, setTopText] = useState('DESIGN');
  const [topFontSize, setTopFontSize] = useState(12);
  const [topFontColor, setTopFontColor] = useState(initialPreset.topFontColor);
  const [topFontWeight, setTopFontWeight] = useState(900);
  const [topX, setTopX] = useState(50);
  const [topY, setTopY] = useState(44);

  // Text Layer 2
  const [bottomText, setBottomText] = useState('STUDIO');
  const [bottomFontSize, setBottomFontSize] = useState(8);
  const [bottomFontColor, setBottomFontColor] = useState(
    initialPreset.bottomFontColor,
  );
  const [bottomFontWeight, setBottomFontWeight] = useState(400);
  const [bottomX, setBottomX] = useState(50);
  const [bottomY, setBottomY] = useState(57);

  const [copiedCss, setCopiedCss] = useState(false);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const cssGradientCode = useMemo(() => {
    const layers = blobs.map((blob) => {
      const spread = Math.min(90, Math.round(blob.size * 1.15));
      return `radial-gradient(circle at ${Math.round(blob.x)}% ${Math.round(blob.y)}%, ${blob.color}cc 0%, transparent ${spread}%)`;
    });
    const bgLines = [
      `background-color: ${baseColor};`,
      layers.length > 0
        ? `background-image:\n  ${layers.join(',\n  ')};`
        : '/* Add color blobs to generate radial layers */',
    ];
    if (blendMode !== 'normal' && layers.length > 0) {
      bgLines.push(`background-blend-mode: ${blendMode};`);
    }
    return bgLines.join('\n');
  }, [blobs, baseColor, blendMode]);

  const drawComposition = useCallback(
    (ctx, width, height) => {
      const scale = width / 1000;
      const lightBase = isLightHex(baseColor);

      // 1. Base Background
      ctx.fillStyle = baseColor;
      ctx.fillRect(0, 0, width, height);

      // 2. Draw Blobs
      ctx.save();
      ctx.filter = `blur(${blurAmount * scale}px)`;
      blobs.forEach((blob) => {
        ctx.save();
        ctx.globalAlpha = blendMode === 'screen' ? 0.8 : 0.72;
        ctx.globalCompositeOperation =
          blendMode === 'normal' ? 'source-over' : blendMode;
        ctx.fillStyle = blob.color;
        ctx.beginPath();
        const radius = (blob.size / 100) * width;
        ctx.arc(
          (blob.x / 100) * width,
          (blob.y / 100) * height,
          radius,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.restore();
      });
      ctx.restore();

      // 3. Tiled Noise Grain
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

      // 4. Typography
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const shadowColor = lightBase
        ? 'rgba(22, 19, 15, 0.12)'
        : 'rgba(0, 0, 0, 0.5)';

      // Top Text
      if (topText) {
        ctx.save();
        ctx.fillStyle = topFontColor;
        const scaledTopSize = topFontSize * 16 * scale;
        ctx.font = `${topFontWeight} ${scaledTopSize}px "Playfair Display", Georgia, serif`;
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = 24 * scale;
        ctx.fillText(topText, (topX / 100) * width, (topY / 100) * height);
        ctx.restore();
      }

      // Bottom Text
      if (bottomText) {
        ctx.save();
        ctx.fillStyle = bottomFontColor;
        const scaledBottomSize = bottomFontSize * 16 * scale;
        ctx.font = `${bottomFontWeight} ${scaledBottomSize}px "Playfair Display", Georgia, serif`;
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = 24 * scale;
        ctx.fillText(
          bottomText,
          (bottomX / 100) * width,
          (bottomY / 100) * height,
        );
        ctx.restore();
      }
    },
    [
      baseColor,
      blendMode,
      blobs,
      blurAmount,
      noiseOpacity,
      topText,
      topFontSize,
      topFontColor,
      topFontWeight,
      topX,
      topY,
      bottomText,
      bottomFontSize,
      bottomFontColor,
      bottomFontWeight,
      bottomX,
      bottomY,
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
      drawComposition(ctx, rect.width, rect.height);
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
  }, [drawComposition, aspectId]);

  const applyPreset = (preset) => {
    setActivePreset(preset.id);
    setBaseColor(preset.baseColor);
    setBlendMode(preset.blendMode);
    setBlurAmount(preset.blurAmount);
    setNoiseOpacity(preset.noiseOpacity);
    setTopFontColor(preset.topFontColor);
    setBottomFontColor(preset.bottomFontColor);
    setBlobs(preset.blobs.map((b, i) => ({ ...b, id: Date.now() + i })));
  };

  const handleRandomize = () => {
    setActivePreset('');
    const count = Math.max(3, blobs.length || 3);
    const nextBlobs = Array.from({ length: count }, (_, idx) => ({
      id: Date.now() + idx,
      color: DEFAULT_COLORS[Math.floor(Math.random() * DEFAULT_COLORS.length)],
      x: Math.round(Math.random() * 84 + 8),
      y: Math.round(Math.random() * 84 + 8),
      size: Math.round(Math.random() * 34 + 28),
    }));
    setBlobs(nextBlobs);
  };

  const handleDownload = () => {
    const aspect =
      ASPECT_OPTIONS.find((a) => a.id === aspectId) || ASPECT_OPTIONS[0];
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = aspect.width;
    canvas.height = aspect.height;

    drawComposition(ctx, aspect.width, aspect.height);

    const link = document.createElement('a');
    link.download = `blend-lab-${aspect.id}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
    addToast({
      title: 'PNG exported',
      message: `Saved ${aspect.width}×${aspect.height} image.`,
    });
  };

  const handleCopyCss = () => {
    navigator.clipboard.writeText(cssGradientCode).then(() => {
      setCopiedCss(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedCss(false), 1800);
      addToast({
        title: 'CSS copied',
        message: 'Gradient background copied to clipboard.',
      });
    });
  };

  const addBlob = () => {
    if (blobs.length >= 12) {
      addToast({
        title: 'Layer limit reached',
        message: 'Up to 12 color blobs can be active at once.',
      });
      return;
    }
    setActivePreset('');
    const newBlob = {
      id: Date.now(),
      color: DEFAULT_COLORS[Math.floor(Math.random() * DEFAULT_COLORS.length)],
      x: Math.round(Math.random() * 80 + 10),
      y: Math.round(Math.random() * 80 + 10),
      size: Math.round(Math.random() * 30 + 30),
    };
    setBlobs([...blobs, newBlob]);
  };

  const updateBlob = (id, field, value) => {
    setActivePreset('');
    setBlobs(blobs.map((b) => (b.id === id ? { ...b, [field]: value } : b)));
  };

  const removeBlob = (id) => {
    setActivePreset('');
    setBlobs(blobs.filter((b) => b.id !== id));
  };

  const activeAspect =
    ASPECT_OPTIONS.find((a) => a.id === aspectId) || ASPECT_OPTIONS[0];

  return (
    <StudioSurface>
      <Seo
        title="Blend Lab | Fezcodex"
        description="Create high-impact color fields with noise, blur, and custom typography."
        keywords={[
          'Fezcodex',
          'gradient generator',
          'noise texture',
          'mesh gradient',
          'typography',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">CREATIVE · GRADIENT STUDIO</p>
            <h1 className="std-title">Blend lab</h1>
            <p className="std-intro">
              Layer soft color fields, dial in grain and blur, add editorial
              type, and export crisp PNGs or ready-to-paste CSS gradients.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleCopyCss}
            >
              {copiedCss ? (
                <>
                  <CheckIcon weight="bold" size={16} aria-hidden="true" />
                  CSS copied
                </>
              ) : (
                <>
                  <CopySimpleIcon weight="bold" size={16} aria-hidden="true" />
                  Copy CSS
                </>
              )}
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={handleDownload}
            >
              <DownloadSimpleIcon weight="bold" size={18} aria-hidden="true" />
              Download PNG ({activeAspect.width}×{activeAspect.height})
            </button>
          </div>
        </header>

        <div className="sapp-grid-sidebar">
          {/* LEFT: Presets, Blobs & Atmosphere */}
          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="blab-presets-title">
              <div className="sapp-card-head">
                <h2 id="blab-presets-title">Presets</h2>
                <span className="sapp-chip sapp-chip-sage">
                  <SparkleIcon weight="fill" size={13} aria-hidden="true" />
                  Curated
                </span>
              </div>
              <div className="blab-presets">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`blab-preset-btn${activePreset === preset.id ? ' is-active' : ''}`}
                    onClick={() => applyPreset(preset)}
                  >
                    <span
                      className="blab-preset-swatch"
                      style={{ background: preset.swatch }}
                      aria-hidden="true"
                    />
                    {preset.name}
                  </button>
                ))}
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="blab-blobs-title">
              <div className="sapp-card-head">
                <h2 id="blab-blobs-title">Color blobs</h2>
                <div className="blab-stage-actions">
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={handleRandomize}
                    title="Shuffle blob colors and positions"
                  >
                    <ShuffleIcon weight="bold" size={14} aria-hidden="true" />
                    Shuffle
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={addBlob}
                    title="Add a new color blob"
                  >
                    <PlusIcon weight="bold" size={14} aria-hidden="true" />
                    Add
                  </button>
                </div>
              </div>

              {blobs.length === 0 ? (
                <div className="blab-empty">
                  No color blobs yet. Pick a preset or add a blob to start
                  blending.
                </div>
              ) : (
                <div className="blab-blob-list">
                  <AnimatePresence initial={false}>
                    {blobs.map((blob, index) => (
                      <motion.div
                        key={blob.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        className="blab-blob-item"
                      >
                        <div className="blab-blob-head">
                          <div className="blab-color-pair">
                            <input
                              type="color"
                              aria-label={`Blob ${index + 1} color`}
                              value={blob.color}
                              onChange={(e) =>
                                updateBlob(blob.id, 'color', e.target.value)
                              }
                              className="blab-color-input"
                            />
                            <span className="blab-hex">{blob.color}</span>
                          </div>
                          <button
                            type="button"
                            className="blab-icon-btn"
                            onClick={() => removeBlob(blob.id)}
                            aria-label={`Remove blob ${index + 1}`}
                          >
                            <TrashIcon weight="bold" size={15} />
                          </button>
                        </div>

                        <div className="blab-slider-row">
                          <div className="blab-slider-meta">
                            <span>Size</span>
                            <span className="blab-slider-val">
                              {Math.round(blob.size)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min="5"
                            max="150"
                            value={blob.size}
                            onChange={(e) =>
                              updateBlob(
                                blob.id,
                                'size',
                                parseInt(e.target.value, 10),
                              )
                            }
                            className="sapp-range"
                          />
                        </div>

                        <div className="blab-two-col">
                          <div className="blab-slider-row">
                            <div className="blab-slider-meta">
                              <span>X</span>
                              <span className="blab-slider-val">
                                {Math.round(blob.x)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="-20"
                              max="120"
                              value={blob.x}
                              onChange={(e) =>
                                updateBlob(
                                  blob.id,
                                  'x',
                                  parseInt(e.target.value, 10),
                                )
                              }
                              className="sapp-range"
                            />
                          </div>
                          <div className="blab-slider-row">
                            <div className="blab-slider-meta">
                              <span>Y</span>
                              <span className="blab-slider-val">
                                {Math.round(blob.y)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="-20"
                              max="120"
                              value={blob.y}
                              onChange={(e) =>
                                updateBlob(
                                  blob.id,
                                  'y',
                                  parseInt(e.target.value, 10),
                                )
                              }
                              className="sapp-range"
                            />
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </section>

            <section
              className="sapp-card"
              aria-labelledby="blab-atmosphere-title"
            >
              <div className="sapp-card-head">
                <h2 id="blab-atmosphere-title">Atmosphere</h2>
                <SlidersHorizontalIcon
                  size={18}
                  weight="bold"
                  color="var(--std-muted)"
                  aria-hidden="true"
                />
              </div>

              <div className="blab-two-col">
                <div>
                  <label className="sapp-label" htmlFor="blab-base-color">
                    Base surface
                  </label>
                  <div className="sapp-sunken blab-blob-head">
                    <input
                      id="blab-base-color"
                      type="color"
                      value={baseColor}
                      onChange={(e) => {
                        setActivePreset('');
                        setBaseColor(e.target.value);
                      }}
                      className="blab-color-input"
                    />
                    <span className="blab-hex">{baseColor}</span>
                  </div>
                </div>
                <div>
                  <label className="sapp-label" htmlFor="blab-blend-mode">
                    Blend mode
                  </label>
                  <select
                    id="blab-blend-mode"
                    className="sapp-select"
                    value={blendMode}
                    onChange={(e) => {
                      setActivePreset('');
                      setBlendMode(e.target.value);
                    }}
                  >
                    {BLEND_MODES.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="blab-slider-row">
                <div className="blab-slider-meta">
                  <span>Blur diffusion</span>
                  <span className="blab-slider-val">{blurAmount} px</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="200"
                  value={blurAmount}
                  onChange={(e) => setBlurAmount(parseInt(e.target.value, 10))}
                  className="sapp-range"
                />
              </div>

              <div className="blab-slider-row">
                <div className="blab-slider-meta">
                  <span>Film grain</span>
                  <span className="blab-slider-val">
                    {Math.round(noiseOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.8"
                  step="0.01"
                  value={noiseOpacity}
                  onChange={(e) => setNoiseOpacity(parseFloat(e.target.value))}
                  className="sapp-range"
                />
              </div>
            </section>
          </div>

          {/* RIGHT: Live Preview Stage, Typography & CSS Export */}
          <div className="sapp-stack">
            <section
              className="sapp-stage std-flow"
              aria-labelledby="blab-stage-title"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="blab-stage-title" className="sapp-sr">
                Live canvas preview
              </h2>

              <div className="blab-stage-wrap">
                <div className="blab-stage-bar">
                  <div className="sapp-tabs" role="group" aria-label="Canvas aspect ratio">
                    {ASPECT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className="sapp-tab"
                        aria-pressed={aspectId === opt.id}
                        onClick={() => setAspectId(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="blab-stage-actions">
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
                      onClick={() => {
                        setActivePreset('');
                        setBlobs([]);
                        setTopText('');
                        setBottomText('');
                      }}
                    >
                      <ArrowsClockwiseIcon
                        weight="bold"
                        size={15}
                        aria-hidden="true"
                      />
                      Clear
                    </button>
                  </div>
                </div>

                <div
                  className={`blab-canvas-shell ${aspectId === 'square' ? 'is-square' : 'is-wide'}`}
                >
                  <canvas ref={canvasRef} className="blab-canvas" />
                </div>
              </div>
            </section>

            {/* Typography Cards */}
            <div className="sapp-grid-even">
              <section className="sapp-card" aria-labelledby="blab-text1-title">
                <div className="sapp-card-head">
                  <h2 id="blab-text1-title">Headline text</h2>
                  <TextAaIcon
                    size={18}
                    weight="bold"
                    color="var(--std-muted)"
                    aria-hidden="true"
                  />
                </div>

                <div>
                  <label className="sapp-label" htmlFor="blab-top-text">
                    Text
                  </label>
                  <input
                    id="blab-top-text"
                    type="text"
                    value={topText}
                    onChange={(e) => setTopText(e.target.value)}
                    placeholder="Headline..."
                    className="sapp-input"
                  />
                </div>

                <div className="blab-two-col">
                  <div className="blab-slider-row">
                    <div className="blab-slider-meta">
                      <span>Scale</span>
                      <span className="blab-slider-val">{topFontSize}</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="25"
                      step="0.5"
                      value={topFontSize}
                      onChange={(e) =>
                        setTopFontSize(parseFloat(e.target.value))
                      }
                      className="sapp-range"
                    />
                  </div>

                  <div>
                    <span className="sapp-label">Color</span>
                    <div className="blab-color-pair">
                      <input
                        type="color"
                        aria-label="Headline text color"
                        value={topFontColor}
                        onChange={(e) => setTopFontColor(e.target.value)}
                        className="blab-color-input"
                      />
                      <span className="blab-hex">{topFontColor}</span>
                    </div>
                  </div>
                </div>

                <div className="blab-slider-row">
                  <div className="blab-slider-meta">
                    <span>Weight</span>
                    <span className="blab-slider-val">{topFontWeight}</span>
                  </div>
                  <input
                    type="range"
                    min="400"
                    max="900"
                    step="100"
                    value={topFontWeight}
                    onChange={(e) =>
                      setTopFontWeight(parseInt(e.target.value, 10))
                    }
                    className="sapp-range"
                  />
                </div>

                <div className="blab-two-col">
                  <div className="blab-slider-row">
                    <div className="blab-slider-meta">
                      <span>Position X</span>
                      <span className="blab-slider-val">{topX}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={topX}
                      onChange={(e) => setTopX(parseInt(e.target.value, 10))}
                      className="sapp-range"
                    />
                  </div>
                  <div className="blab-slider-row">
                    <div className="blab-slider-meta">
                      <span>Position Y</span>
                      <span className="blab-slider-val">{topY}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={topY}
                      onChange={(e) => setTopY(parseInt(e.target.value, 10))}
                      className="sapp-range"
                    />
                  </div>
                </div>
              </section>

              <section className="sapp-card" aria-labelledby="blab-text2-title">
                <div className="sapp-card-head">
                  <h2 id="blab-text2-title">Subheading text</h2>
                  <TextAaIcon
                    size={18}
                    weight="bold"
                    color="var(--std-muted)"
                    aria-hidden="true"
                  />
                </div>

                <div>
                  <label className="sapp-label" htmlFor="blab-bottom-text">
                    Text
                  </label>
                  <input
                    id="blab-bottom-text"
                    type="text"
                    value={bottomText}
                    onChange={(e) => setBottomText(e.target.value)}
                    placeholder="Optional subheading..."
                    className="sapp-input"
                  />
                </div>

                <div className="blab-two-col">
                  <div className="blab-slider-row">
                    <div className="blab-slider-meta">
                      <span>Scale</span>
                      <span className="blab-slider-val">{bottomFontSize}</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="25"
                      step="0.5"
                      value={bottomFontSize}
                      onChange={(e) =>
                        setBottomFontSize(parseFloat(e.target.value))
                      }
                      className="sapp-range"
                    />
                  </div>

                  <div>
                    <span className="sapp-label">Color</span>
                    <div className="blab-color-pair">
                      <input
                        type="color"
                        aria-label="Subheading text color"
                        value={bottomFontColor}
                        onChange={(e) => setBottomFontColor(e.target.value)}
                        className="blab-color-input"
                      />
                      <span className="blab-hex">{bottomFontColor}</span>
                    </div>
                  </div>
                </div>

                <div className="blab-slider-row">
                  <div className="blab-slider-meta">
                    <span>Weight</span>
                    <span className="blab-slider-val">{bottomFontWeight}</span>
                  </div>
                  <input
                    type="range"
                    min="400"
                    max="900"
                    step="100"
                    value={bottomFontWeight}
                    onChange={(e) =>
                      setBottomFontWeight(parseInt(e.target.value, 10))
                    }
                    className="sapp-range"
                  />
                </div>

                <div className="blab-two-col">
                  <div className="blab-slider-row">
                    <div className="blab-slider-meta">
                      <span>Position X</span>
                      <span className="blab-slider-val">{bottomX}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={bottomX}
                      onChange={(e) => setBottomX(parseInt(e.target.value, 10))}
                      className="sapp-range"
                    />
                  </div>
                  <div className="blab-slider-row">
                    <div className="blab-slider-meta">
                      <span>Position Y</span>
                      <span className="blab-slider-val">{bottomY}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={bottomY}
                      onChange={(e) => setBottomY(parseInt(e.target.value, 10))}
                      className="sapp-range"
                    />
                  </div>
                </div>
              </section>
            </div>

            {/* CSS Output Card */}
            <section className="sapp-card" aria-labelledby="blab-css-title">
              <div className="sapp-card-head">
                <h2 id="blab-css-title">CSS gradient snippet</h2>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleCopyCss}
                >
                  {copiedCss ? (
                    <>
                      <CheckIcon weight="bold" size={14} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <CopySimpleIcon
                        weight="bold"
                        size={14}
                        aria-hidden="true"
                      />
                      Copy CSS
                    </>
                  )}
                </button>
              </div>
              <pre className="sapp-code blab-css-preview">{cssGradientCode}</pre>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.84rem',
                  color: 'var(--std-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <PaletteIcon weight="bold" size={15} aria-hidden="true" />
                Live preview and PNG download share the same canvas renderer for
                exact visual parity.
              </p>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default BlendLabPage;

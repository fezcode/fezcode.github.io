import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  DownloadSimpleIcon,
  ArrowsClockwiseIcon,
  CopySimpleIcon,
  CheckIcon,
  CodeIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './OgImageGenerator.css';

// ---------------------------------------------------------------------------
// OG Image Generator, Studio (Daylight) style: renders crisp 1200x630 social
// cards directly to an HTML5 canvas with seeded geometric artwork, Studio
// Daylight and editorial dark presets, instant clipboard PNG copy, and
// PNG/WebP download.
// ---------------------------------------------------------------------------

const CARD_W = 1200;
const CARD_H = 630;

const THEME_PRESETS = [
  {
    id: 'daylight',
    name: 'Studio Daylight',
    sub: 'Warm paper',
    bg: '#FAF9F6',
    washA: '#F7DFD3',
    washB: '#DCEBE1',
    washC: '#F3ECD9',
    ink: '#16130F',
    muted: '#5A534B',
    accent: '#C96442',
    accentAlt: '#3F7A5C',
    accentBrass: '#E3B65B',
    gridDot: 'rgba(22, 19, 15, 0.08)',
    border: 'rgba(22, 19, 15, 0.1)',
    cardFill: 'rgba(255, 255, 255, 0.72)',
    isDark: false,
  },
  {
    id: 'sage',
    name: 'Sage Mist',
    sub: 'Botanical',
    bg: '#DCEBE1',
    washA: '#FAF9F6',
    washB: '#B8D8C3',
    washC: '#F6E9CC',
    ink: '#16130F',
    muted: '#2F4A3B',
    accent: '#3F7A5C',
    accentAlt: '#28543D',
    accentBrass: '#C96442',
    gridDot: 'rgba(40, 84, 61, 0.12)',
    border: 'rgba(22, 19, 15, 0.12)',
    cardFill: 'rgba(255, 255, 255, 0.65)',
    isDark: false,
  },
  {
    id: 'terracotta',
    name: 'Warm Clay',
    sub: 'Editorial',
    bg: '#F7DFD3',
    washA: '#FAF9F6',
    washB: '#F3C9A4',
    washC: '#DCEBE1',
    ink: '#16130F',
    muted: '#663B2A',
    accent: '#A4462A',
    accentAlt: '#3F7A5C',
    accentBrass: '#E3B65B',
    gridDot: 'rgba(164, 70, 42, 0.11)',
    border: 'rgba(22, 19, 15, 0.12)',
    cardFill: 'rgba(255, 255, 255, 0.62)',
    isDark: false,
  },
  {
    id: 'midnight',
    name: 'Midnight Ink',
    sub: 'Classic dark',
    bg: '#12100E',
    washA: '#26201B',
    washB: '#1E2D24',
    washC: '#2D1E18',
    ink: '#FAF9F6',
    muted: '#B5ADA3',
    accent: '#E3B65B',
    accentAlt: '#6DB38E',
    accentBrass: '#C96442',
    gridDot: 'rgba(250, 249, 246, 0.08)',
    border: 'rgba(250, 249, 246, 0.12)',
    cardFill: 'rgba(255, 255, 255, 0.06)',
    isDark: true,
  },
  {
    id: 'slate',
    name: 'Deep Slate',
    sub: 'High contrast',
    bg: '#0E1520',
    washA: '#1B2A42',
    washB: '#16302B',
    washC: '#29223B',
    ink: '#F8FAFC',
    muted: '#A8B5C8',
    accent: '#5EEAD4',
    accentAlt: '#FBBF24',
    accentBrass: '#F472B6',
    gridDot: 'rgba(248, 250, 252, 0.08)',
    border: 'rgba(248, 250, 252, 0.12)',
    cardFill: 'rgba(255, 255, 255, 0.05)',
    isDark: true,
  },
];

const ART_STYLES = [
  { id: 'auto', label: 'Auto' },
  { id: 'bauhaus', label: 'Bauhaus grid' },
  { id: 'orbs', label: 'Colour fields' },
  { id: 'rings', label: 'Orbital lines' },
];

const LAYOUTS = [
  { id: 'editorial', label: 'Bottom left' },
  { id: 'centered', label: 'Centered' },
  { id: 'split', label: 'Split card' },
];

const SEED_IDEAS = ['fezcodex', 'daylight', 'atelier', 'solstice', 'blueprint'];

function createSeededRng(seedStr) {
  let h = 0xdeadbeef;
  const safe = seedStr || 'fezcodex';
  for (let i = 0; i < safe.length; i++) {
    h = Math.imul(h ^ safe.charCodeAt(i), 2654435761);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth, maxLines) {
  const trimmed = (text || '').trim();
  if (!trimmed) return [];
  const words = trimmed.split(/\s+/);
  const lines = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(word);
        current = '';
      }
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    let last = lines[maxLines - 1];
    while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[maxLines - 1] = `${last.trimEnd()}…`;
  }
  return lines;
}

function drawOgCard(canvas, options) {
  const {
    title,
    description,
    brand,
    eyebrow,
    footerText,
    showDate,
    seed,
    theme,
    artStyle,
    layout,
  } = options;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, CARD_W, CARD_H);

  // 1. Base background + ambient washes
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const drawWash = (cx, cy, r, color, alpha) => {
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    ctx.restore();
  };

  drawWash(CARD_W * 0.16, CARD_H * 0.14, 580, theme.washA, theme.isDark ? 0.85 : 0.9);
  drawWash(CARD_W * 0.88, CARD_H * 0.25, 560, theme.washB, theme.isDark ? 0.85 : 0.95);
  drawWash(CARD_W * 0.58, CARD_H * 0.95, 520, theme.washC, theme.isDark ? 0.75 : 0.8);

  // Subtle architectural dot grid
  ctx.save();
  ctx.fillStyle = theme.gridDot;
  for (let x = 36; x < CARD_W; x += 36) {
    for (let y = 36; y < CARD_H; y += 36) {
      ctx.beginPath();
      ctx.arc(x, y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 2. Seeded geometric artwork
  const rng = createSeededRng(seed);
  const resolvedArt =
    artStyle === 'auto'
      ? ['bauhaus', 'orbs', 'rings'][Math.floor(rng() * 3)]
      : artStyle;

  const palette = [theme.accent, theme.accentAlt, theme.accentBrass];

  ctx.save();
  if (resolvedArt === 'bauhaus') {
    const cell = 110;
    const cols = 5;
    const rows = 5;
    const startX = layout === 'centered' ? 60 : CARD_W - cols * cell - 40;
    const startY = 40;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (rng() > 0.52) continue;
        const x = startX + c * cell;
        const y = startY + r * cell;
        const shape = Math.floor(rng() * 4);
        const color = palette[Math.floor(rng() * palette.length)];
        const outline = rng() > 0.55;
        ctx.save();
        ctx.globalAlpha = theme.isDark ? 0.26 : 0.24;
        ctx.translate(x + cell / 2, y + cell / 2);
        ctx.rotate((Math.floor(rng() * 4) * Math.PI) / 2);
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;

        const pad = 12;
        const s = cell - pad * 2;
        if (shape === 0) {
          drawRoundedRect(ctx, -s / 2, -s / 2, s, s, 16);
          if (outline) ctx.stroke();
          else ctx.fill();
        } else if (shape === 1) {
          ctx.beginPath();
          ctx.arc(0, 0, s / 2, 0, Math.PI * 2);
          if (outline) ctx.stroke();
          else ctx.fill();
        } else if (shape === 2) {
          ctx.beginPath();
          ctx.moveTo(-s / 2, -s / 2);
          ctx.lineTo(s / 2, -s / 2);
          ctx.arc(-s / 2, -s / 2, s, 0, Math.PI / 2);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -s / 2);
          ctx.lineTo(s / 2, s / 2);
          ctx.lineTo(-s / 2, s / 2);
          ctx.closePath();
          if (outline) ctx.stroke();
          else ctx.fill();
        }
        ctx.restore();
      }
    }
  } else if (resolvedArt === 'orbs') {
    for (let i = 0; i < 7; i++) {
      const cx = (layout === 'centered' ? 0.1 : 0.45) * CARD_W + rng() * (CARD_W * 0.65);
      const cy = rng() * CARD_H;
      const rad = 70 + rng() * 190;
      const color = palette[i % palette.length];
      ctx.save();
      ctx.globalAlpha = theme.isDark ? 0.2 : 0.22;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Orbital Studio lines
    const cx = layout === 'centered' ? CARD_W * 0.5 : CARD_W * 0.82;
    const cy = CARD_H * 0.45;
    for (let i = 0; i < 5; i++) {
      const rx = 140 + i * 75 + rng() * 30;
      const ry = 90 + i * 52 + rng() * 25;
      const rot = rng() * Math.PI;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.strokeStyle = i % 2 === 0 ? theme.ink : palette[i % palette.length];
      ctx.globalAlpha = theme.isDark ? 0.18 : 0.14;
      ctx.lineWidth = i === 0 ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Orbital accent dot
      const dotAngle = rng() * Math.PI * 2;
      ctx.fillStyle = palette[i % palette.length];
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(Math.cos(dotAngle) * rx, Math.sin(dotAngle) * ry, 7 + rng() * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();

  // 3. Outer subtle editorial frame
  ctx.save();
  drawRoundedRect(ctx, 28, 28, CARD_W - 56, CARD_H - 56, 28);
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // 4. Layout-specific content placement
  const displayFont = '"Studio Display", "Inter", system-ui, sans-serif';
  const bodyFont = '"Studio Inter", "Inter", system-ui, sans-serif';
  const monoFont = '"IBM Plex Mono", ui-monospace, monospace';

  if (layout === 'split') {
    // Frosted Studio panel on left 68%
    ctx.save();
    drawRoundedRect(ctx, 56, 56, 760, CARD_H - 112, 26);
    ctx.fillStyle = theme.cardFill;
    ctx.fill();
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  const isCentered = layout === 'centered';
  const padX = layout === 'split' ? 102 : 88;
  const maxTextW = layout === 'split' ? 664 : isCentered ? 940 : 880;
  const anchorX = isCentered ? CARD_W / 2 : padX;

  ctx.textAlign = isCentered ? 'center' : 'left';
  ctx.textBaseline = 'top';

  // Brand mark + Eyebrow top bar
  const brandLabel = (brand || '').trim();
  const eyebrowLabel = (eyebrow || '').trim();

  if (isCentered) {
    if (brandLabel || eyebrowLabel) {
      const pillText = [brandLabel, eyebrowLabel].filter(Boolean).join('  ·  ');
      ctx.font = `600 20px ${bodyFont}`;
      const tw = ctx.measureText(pillText).width;
      const pw = tw + 46;
      const px = CARD_W / 2 - pw / 2;
      ctx.save();
      drawRoundedRect(ctx, px, 84, pw, 44, 22);
      ctx.fillStyle = theme.cardFill;
      ctx.fill();
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = theme.accent;
      ctx.beginPath();
      ctx.arc(px + 20, 106, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.ink;
      ctx.textAlign = 'left';
      ctx.fillText(pillText, px + 34, 95);
      ctx.restore();
    }
  } else {
    // Brand square + label at top left
    let curX = padX;
    const topY = layout === 'split' ? 98 : 82;
    if (brandLabel) {
      drawRoundedRect(ctx, curX, topY, 32, 32, 9);
      ctx.fillStyle = theme.accent;
      ctx.fill();
      curX += 46;
      ctx.font = `700 26px ${displayFont}`;
      ctx.fillStyle = theme.ink;
      ctx.fillText(brandLabel, curX, topY + 2);
    }

    if (eyebrowLabel) {
      ctx.font = `600 18px ${bodyFont}`;
      ctx.fillStyle = theme.muted;
      const ew = ctx.measureText(eyebrowLabel).width;
      const pillX =
        layout === 'split'
          ? 56 + 760 - ew - 72
          : CARD_W - padX - ew - 28;
      drawRoundedRect(ctx, pillX, topY - 2, ew + 28, 36, 18);
      ctx.fillStyle = theme.cardFill;
      ctx.fill();
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = theme.muted;
      ctx.fillText(eyebrowLabel, pillX + 14, topY + 7);
    }
  }

  // Headline
  const safeTitle = (title || 'Untitled card').trim();
  const titleSize = safeTitle.length > 48 ? 58 : safeTitle.length > 30 ? 68 : 78;
  ctx.font = `700 ${titleSize}px ${displayFont}`;
  ctx.fillStyle = theme.ink;
  const titleLines = wrapLines(ctx, safeTitle, maxTextW, 3);
  const titleLineH = titleSize * 1.1;

  // Description
  const safeDesc = (description || '').trim();
  ctx.font = `400 28px ${bodyFont}`;
  const descLines = wrapLines(ctx, safeDesc, maxTextW - (isCentered ? 80 : 40), 3);
  const descLineH = 40;

  const totalTextBlock =
    titleLines.length * titleLineH +
    (descLines.length ? 22 + descLines.length * descLineH : 0);

  let startTextY;
  if (isCentered) {
    startTextY = Math.max(168, (CARD_H - totalTextBlock) / 2 + 10);
  } else {
    startTextY = Math.max(176, CARD_H - 122 - totalTextBlock);
  }

  ctx.font = `700 ${titleSize}px ${displayFont}`;
  ctx.fillStyle = theme.ink;
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, anchorX, startTextY + idx * titleLineH);
  });

  if (descLines.length > 0) {
    const descStartY = startTextY + titleLines.length * titleLineH + 22;
    ctx.font = `400 28px ${bodyFont}`;
    ctx.fillStyle = theme.muted;
    descLines.forEach((line, idx) => {
      ctx.fillText(line, anchorX, descStartY + idx * descLineH);
    });
  }

  // Footer strip (date / domain / accent dots)
  const footerY = layout === 'split' ? CARD_H - 104 : CARD_H - 84;
  ctx.save();
  ctx.font = `500 18px ${monoFont}`;
  ctx.fillStyle = theme.muted;

  const dateLabel = showDate
    ? new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '';
  const rightMeta = [footerText?.trim(), dateLabel].filter(Boolean).join(' · ');

  if (isCentered) {
    if (rightMeta) {
      ctx.textAlign = 'center';
      ctx.fillText(rightMeta, CARD_W / 2, footerY);
    }
  } else {
    // Three signature Studio dots on left
    const dots = [theme.accent, theme.accentAlt, theme.accentBrass];
    dots.forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(padX + idx * 18 + 5, footerY + 10, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    if (rightMeta) {
      ctx.fillStyle = theme.muted;
      ctx.textAlign = 'right';
      const rightX = layout === 'split' ? 56 + 760 - 44 : CARD_W - padX;
      ctx.fillText(rightMeta, rightX, footerY);
    }
  }
  ctx.restore();
}

const OgImageGeneratorPage = () => {
  const { addToast } = useToast();
  const canvasRef = useRef(null);

  const [title, setTitle] = useState('Designing calm tools for the open web');
  const [description, setDescription] = useState(
    'A practical guide to warm typography, tactile controls, and fast browser-native utilities.',
  );
  const [brand, setBrand] = useState('Fezcodex');
  const [eyebrow, setEyebrow] = useState('Studio Notes');
  const [footerText, setFooterText] = useState('fezcode.com');
  const [showDate, setShowDate] = useState(true);
  const [seed, setSeed] = useState('fezcodex');
  const [themeId, setThemeId] = useState('daylight');
  const [artStyle, setArtStyle] = useState('auto');
  const [layout, setLayout] = useState('editorial');
  const [format, setFormat] = useState('png');
  const [copiedPng, setCopiedPng] = useState(false);
  const [copiedMeta, setCopiedMeta] = useState(false);
  const [fontsTick, setFontsTick] = useState(0);

  const activeTheme =
    THEME_PRESETS.find((t) => t.id === themeId) || THEME_PRESETS[0];

  // Re-render once self-hosted Studio fonts finish loading
  useEffect(() => {
    let mounted = true;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (mounted) setFontsTick((n) => n + 1);
      });
    }
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;
    drawOgCard(canvasRef.current, {
      title,
      description,
      brand,
      eyebrow,
      footerText,
      showDate,
      seed,
      theme: activeTheme,
      artStyle,
      layout,
    });
  }, [
    title,
    description,
    brand,
    eyebrow,
    footerText,
    showDate,
    seed,
    activeTheme,
    artStyle,
    layout,
    fontsTick,
  ]);

  const randomizeSeed = useCallback(() => {
    const next = Math.random().toString(36).slice(2, 9);
    setSeed(next);
  }, []);

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mimeType = format === 'webp' ? 'image/webp' : 'image/png';
    const dataUrl = canvas.toDataURL(mimeType, 0.94);
    const safeSeed = (seed || 'card').replace(/[^a-z0-9-_]/gi, '').slice(0, 24);
    const link = document.createElement('a');
    link.download = `og-${themeId}-${safeSeed || 'card'}.${format}`;
    link.href = dataUrl;
    link.click();

    addToast({
      title: 'Image downloaded',
      message: `Saved 1200×630 ${format.toUpperCase()} social card.`,
      duration: 2400,
    });
  }, [format, seed, themeId, addToast]);

  const handleCopyPng = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!navigator.clipboard || typeof window.ClipboardItem === 'undefined') {
      addToast({
        title: 'Clipboard image unavailable',
        message: 'Your browser does not allow copying PNGs directly. Use Download instead.',
        type: 'error',
      });
      return;
    }

    try {
      const blob = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png'),
      );
      if (!blob) throw new Error('Could not encode PNG');
      await navigator.clipboard.write([
        new window.ClipboardItem({ 'image/png': blob }),
      ]);
      setCopiedPng(true);
      setTimeout(() => setCopiedPng(false), 1800);
      addToast({
        title: 'PNG copied',
        message: '1200×630 card copied to your clipboard.',
        duration: 2200,
      });
    } catch {
      addToast({
        title: 'Copy blocked',
        message: 'Clipboard permission was denied. Try downloading the PNG instead.',
        type: 'error',
      });
    }
  }, [addToast]);

  const metaSnippet = `<meta property="og:title" content="${title.replace(/"/g, '&quot;')}" />
<meta property="og:description" content="${description.replace(/"/g, '&quot;')}" />
<meta property="og:image" content="/og-${themeId}.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />`;

  const handleCopyMeta = () => {
    navigator.clipboard.writeText(metaSnippet).then(() => {
      setCopiedMeta(true);
      setTimeout(() => setCopiedMeta(false), 1800);
      addToast({
        title: 'Meta tags copied',
        message: 'Open Graph HTML snippet copied to clipboard.',
        duration: 2000,
      });
    });
  };

  // Keyboard shortcuts when not typing in an input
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

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        randomizeSeed();
      } else if (e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        handleDownload();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [randomizeSeed, handleDownload]);

  return (
    <StudioSurface>
      <Seo
        title="OG Image Generator | Fezcodex"
        description="Generate crisp 1200x630 Open Graph social cards with Studio Daylight and dark editorial themes."
        keywords={[
          'og image',
          'open graph',
          'generator',
          'social media',
          'preview',
          'fezcodex',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DESIGN · SOCIAL CARDS</p>
            <h1 className="std-title">OG image generator</h1>
            <p className="std-intro">
              Compose crisp 1200×630 Open Graph cards with seeded geometric
              backgrounds, Studio Daylight or dark themes, and instant PNG
              export.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleCopyPng}
            >
              {copiedPng ? (
                <>
                  <CheckIcon weight="bold" size={16} aria-hidden="true" />
                  Copied PNG
                </>
              ) : (
                <>
                  <CopySimpleIcon weight="bold" size={16} aria-hidden="true" />
                  Copy PNG
                </>
              )}
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={handleDownload}
            >
              <DownloadSimpleIcon weight="bold" size={17} aria-hidden="true" />
              Download {format.toUpperCase()}
            </button>
          </div>
        </header>

        {/* Live 1200x630 Canvas Preview Stage */}
        <section
          className="sapp-stage std-flow og-stage"
          aria-labelledby="og-preview-heading"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="og-preview-heading" className="sapp-sr">
            Live Open Graph card preview
          </h2>

          <div className="og-stage-bar">
            <div className="sapp-tabs" role="group" aria-label="Theme presets">
              {THEME_PRESETS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="sapp-tab"
                  aria-pressed={themeId === t.id}
                  onClick={() => setThemeId(t.id)}
                >
                  {t.name}
                </button>
              ))}
            </div>
            <span className="sapp-chip sapp-chip-neutral">1200 × 630 px</span>
          </div>

          <div className="og-canvas-wrap">
            <div className="og-canvas-frame">
              <canvas
                ref={canvasRef}
                width={CARD_W}
                height={CARD_H}
                className="og-canvas"
                aria-label={`Live preview of Open Graph image titled ${title}`}
              />
            </div>
          </div>

          <div className="og-stage-foot">
            <span className="og-hints">
              <span>
                <kbd className="sapp-kbd">R</kbd> Randomize artwork
              </span>
              <span>·</span>
              <span>
                <kbd className="sapp-kbd">D</kbd> Download {format.toUpperCase()}
              </span>
            </span>

            <div className="og-actions">
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={randomizeSeed}
              >
                <ArrowsClockwiseIcon
                  weight="bold"
                  size={16}
                  aria-hidden="true"
                />
                New pattern
              </button>
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={handleCopyPng}
              >
                {copiedPng ? (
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
                Download {format.toUpperCase()}
              </button>
            </div>
          </div>
        </section>

        {/* Controls Grid */}
        <div className="sapp-grid">
          <section className="sapp-card" aria-labelledby="og-content-title">
            <div className="sapp-card-head">
              <h2 id="og-content-title">Card copy</h2>
              <div className="og-pill-row" role="group" aria-label="Layout">
                {LAYOUTS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    className="sapp-pill"
                    aria-pressed={layout === l.id}
                    onClick={() => setLayout(l.id)}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="og-field">
              <div className="og-field-head">
                <label htmlFor="og-title" className="sapp-label">
                  Headline
                </label>
                <span
                  className={`og-count${title.length > 65 ? ' is-warn' : ''}`}
                >
                  {title.length} / 70
                </span>
              </div>
              <input
                id="og-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="sapp-input"
                placeholder="Enter a clear headline..."
              />
            </div>

            <div className="og-field">
              <div className="og-field-head">
                <label htmlFor="og-desc" className="sapp-label">
                  Description
                </label>
                <span
                  className={`og-count${description.length > 140 ? ' is-warn' : ''}`}
                >
                  {description.length} / 150
                </span>
              </div>
              <textarea
                id="og-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="sapp-textarea og-textarea"
                placeholder="Write a concise summary for link previews..."
              />
            </div>

            <div className="og-field-row">
              <div className="og-field">
                <label htmlFor="og-brand" className="sapp-label">
                  Site or brand
                </label>
                <input
                  id="og-brand"
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="sapp-input"
                  placeholder="Fezcodex"
                />
              </div>

              <div className="og-field">
                <label htmlFor="og-eyebrow" className="sapp-label">
                  Category badge
                </label>
                <input
                  id="og-eyebrow"
                  type="text"
                  value={eyebrow}
                  onChange={(e) => setEyebrow(e.target.value)}
                  className="sapp-input"
                  placeholder="Optional tag"
                />
              </div>
            </div>

            <div className="og-field-row">
              <div className="og-field">
                <label htmlFor="og-footer" className="sapp-label">
                  Footer note
                </label>
                <input
                  id="og-footer"
                  type="text"
                  value={footerText}
                  onChange={(e) => setFooterText(e.target.value)}
                  className="sapp-input"
                  placeholder="domain.com or @handle"
                />
              </div>

              <div className="og-field">
                <span className="sapp-label">Date stamp</span>
                <button
                  type="button"
                  className="sapp-toggle"
                  aria-pressed={showDate}
                  onClick={() => setShowDate((v) => !v)}
                >
                  <span>Include today’s date</span>
                  <span className="sapp-switch" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>

          <section className="sapp-card" aria-labelledby="og-style-title">
            <div className="sapp-card-head">
              <h2 id="og-style-title">Theme & artwork</h2>
              <span className="sapp-chip sapp-chip-sage">
                <SparkleIcon weight="fill" size={14} aria-hidden="true" />
                {activeTheme.name}
              </span>
            </div>

            <div className="og-field">
              <span className="sapp-label">Color preset</span>
              <div className="og-themes">
                {THEME_PRESETS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="og-theme-btn"
                    aria-pressed={themeId === t.id}
                    onClick={() => setThemeId(t.id)}
                  >
                    <span
                      className="og-swatch"
                      style={{ background: t.bg }}
                      aria-hidden="true"
                    >
                      <span
                        className="og-swatch-dot"
                        style={{ background: t.accent }}
                      />
                    </span>
                    <span className="og-theme-meta">
                      <span className="og-theme-name">{t.name}</span>
                      <span className="og-theme-sub">{t.sub}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="og-field">
              <span className="sapp-label">Artwork pattern</span>
              <div className="og-pill-row">
                {ART_STYLES.map((styleOpt) => (
                  <button
                    key={styleOpt.id}
                    type="button"
                    className="sapp-pill"
                    aria-pressed={artStyle === styleOpt.id}
                    onClick={() => setArtStyle(styleOpt.id)}
                  >
                    {styleOpt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="og-field">
              <label htmlFor="og-seed" className="sapp-label">
                Artwork seed
              </label>
              <div className="og-seed-row">
                <input
                  id="og-seed"
                  type="text"
                  value={seed}
                  onChange={(e) => setSeed(e.target.value)}
                  className="sapp-input is-mono"
                  placeholder="Enter any seed word..."
                />
                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={randomizeSeed}
                  aria-label="Randomize artwork seed"
                >
                  <ArrowsClockwiseIcon
                    weight="bold"
                    size={16}
                    aria-hidden="true"
                  />
                  Shuffle
                </button>
              </div>
              <div className="og-pill-row">
                {SEED_IDEAS.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => setSeed(idea)}
                  >
                    {idea}
                  </button>
                ))}
              </div>
            </div>

            <div className="og-field">
              <span className="sapp-label">Export format</span>
              <div className="sapp-tabs" role="group" aria-label="Export format">
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={format === 'png'}
                  onClick={() => setFormat('png')}
                >
                  PNG (lossless)
                </button>
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={format === 'webp'}
                  onClick={() => setFormat('webp')}
                >
                  WebP (compact)
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Ready-to-paste Open Graph meta snippet */}
        <section
          className="sapp-card og-meta-card"
          aria-labelledby="og-meta-title"
        >
          <div className="sapp-card-head">
            <h2 id="og-meta-title">Open Graph HTML tags</h2>
            <button
              type="button"
              className="sapp-btn-sm"
              onClick={handleCopyMeta}
            >
              {copiedMeta ? (
                <>
                  <CheckIcon weight="bold" size={14} aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <CodeIcon weight="bold" size={14} aria-hidden="true" />
                  Copy meta tags
                </>
              )}
            </button>
          </div>
          <pre className="sapp-code">{metaSnippet}</pre>
        </section>
      </div>
    </StudioSurface>
  );
};

export default OgImageGeneratorPage;

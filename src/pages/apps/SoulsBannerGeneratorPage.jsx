import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowCounterClockwiseIcon,
  CaretDownIcon,
  CheckIcon,
  CopySimpleIcon,
  DownloadSimpleIcon,
  FlameIcon,
  ImageSquareIcon,
  PlayIcon,
  ShuffleIcon,
  SparkleIcon,
  TextTIcon,
  TrashIcon,
  UploadSimpleIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './SoulsBannerGenerator.css';

// ---------------------------------------------------------------------------
// Souls Banner Generator, Studio (Daylight) style: warm daylight chrome and
// tabbed controls framing an authentic dark cinematic Souls banner viewport,
// with 14 iconic phrase presets, built-in atmospheric backdrops, drag/paste
// image upload, cinematic reveal replay, randomize style, Copy PNG, and
// 1x/2x high-res PNG export.
// ---------------------------------------------------------------------------

const DEFAULT_CANVAS_W = 1920;
const DEFAULT_CANVAS_H = 1080;
const MAX_EXPORT_EDGE = 4096;

const PRESETS = {
  YOU_DIED: {
    label: 'You Died',
    tone: 'crimson',
    text: 'YOU DIED',
    textColor: '#7a0000',
    glowColor: '#ff1a1a',
    fontSize: 140,
    fontFamily: 'Cinzel',
    fontWeight: 700,
    letterSpacing: 14,
    overlayOpacity: 0.65,
    italic: true,
    streakIntensity: 0.55,
    glowIntensity: 0.45,
    vignette: 0.5,
  },
  VICTORY_ACHIEVED: {
    label: 'Victory Achieved',
    tone: 'gold',
    text: 'VICTORY ACHIEVED',
    textColor: '#e6c66b',
    glowColor: '#ffcb4a',
    fontSize: 100,
    fontFamily: 'Cinzel',
    fontWeight: 700,
    letterSpacing: 8,
    overlayOpacity: 0.55,
    italic: true,
    streakIntensity: 0.7,
    glowIntensity: 0.5,
    vignette: 0.45,
  },
  ENEMY_FELLED: {
    label: 'Enemy Felled',
    tone: 'gold',
    text: 'ENEMY FELLED',
    textColor: '#e6c66b',
    glowColor: '#ffcb4a',
    fontSize: 110,
    fontFamily: 'Cinzel',
    fontWeight: 700,
    letterSpacing: 6,
    overlayOpacity: 0.5,
    italic: true,
    streakIntensity: 0.65,
    glowIntensity: 0.45,
    vignette: 0.4,
  },
  GREAT_ENEMY_FELLED: {
    label: 'Great Enemy Felled',
    tone: 'gold',
    text: 'GREAT ENEMY FELLED',
    textColor: '#f0d68c',
    glowColor: '#ffd866',
    fontSize: 96,
    fontFamily: 'Cinzel',
    fontWeight: 700,
    letterSpacing: 6,
    overlayOpacity: 0.6,
    italic: true,
    streakIntensity: 0.85,
    glowIntensity: 0.6,
    vignette: 0.5,
  },
  HEIR_OF_FIRE_DESTROYED: {
    label: 'Heir of Fire Destroyed',
    tone: 'gold',
    text: 'HEIR OF FIRE DESTROYED',
    textColor: '#f3dc8f',
    glowColor: '#ffd866',
    fontSize: 84,
    fontFamily: 'Cinzel',
    fontWeight: 700,
    letterSpacing: 6,
    overlayOpacity: 0.65,
    italic: true,
    streakIntensity: 0.95,
    glowIntensity: 0.65,
    vignette: 0.55,
  },
  GREAT_SOUL_EMBRACED: {
    label: 'Great Soul Embraced',
    tone: 'gold',
    text: 'GREAT SOUL EMBRACED',
    textColor: '#f3dc8f',
    glowColor: '#ffd866',
    fontSize: 86,
    fontFamily: 'Cinzel',
    fontWeight: 700,
    letterSpacing: 6,
    overlayOpacity: 0.6,
    italic: true,
    streakIntensity: 0.9,
    glowIntensity: 0.6,
    vignette: 0.5,
  },
  LEGEND_FELLED: {
    label: 'Legend Felled',
    tone: 'gold',
    text: 'LEGEND FELLED',
    textColor: '#e8cb74',
    glowColor: '#ffd257',
    fontSize: 108,
    fontFamily: 'Cinzel',
    fontWeight: 700,
    letterSpacing: 9,
    overlayOpacity: 0.58,
    italic: false,
    streakIntensity: 0.78,
    glowIntensity: 0.55,
    vignette: 0.48,
  },
  GOD_SLAIN: {
    label: 'God Slain',
    tone: 'gold',
    text: 'GOD SLAIN',
    textColor: '#f5e1a4',
    glowColor: '#ffda6b',
    fontSize: 132,
    fontFamily: 'Cinzel',
    fontWeight: 700,
    letterSpacing: 14,
    overlayOpacity: 0.68,
    italic: false,
    streakIntensity: 0.95,
    glowIntensity: 0.7,
    vignette: 0.58,
  },
  HUMANITY_RESTORED: {
    label: 'Humanity Restored',
    tone: 'pale',
    text: 'HUMANITY RESTORED',
    textColor: '#f5f1e0',
    glowColor: '#fff5cc',
    fontSize: 96,
    fontFamily: 'Cinzel',
    fontWeight: 400,
    letterSpacing: 8,
    overlayOpacity: 0.55,
    italic: true,
    streakIntensity: 0.6,
    glowIntensity: 0.5,
    vignette: 0.4,
  },
  BONFIRE_LIT: {
    label: 'Bonfire Lit',
    tone: 'ember',
    text: 'BONFIRE LIT',
    textColor: '#ffb347',
    glowColor: '#ff8c00',
    fontSize: 110,
    fontFamily: 'Cinzel',
    fontWeight: 400,
    letterSpacing: 6,
    overlayOpacity: 0.5,
    italic: true,
    streakIntensity: 0.55,
    glowIntensity: 0.5,
    vignette: 0.45,
  },
  LOST_GRACE_DISCOVERED: {
    label: 'Lost Grace Discovered',
    tone: 'ember',
    text: 'LOST GRACE DISCOVERED',
    textColor: '#f3d280',
    glowColor: '#ffa938',
    fontSize: 82,
    fontFamily: 'Cinzel',
    fontWeight: 400,
    letterSpacing: 8,
    overlayOpacity: 0.52,
    italic: false,
    streakIntensity: 0.72,
    glowIntensity: 0.58,
    vignette: 0.45,
  },
  PREY_SLAUGHTERED: {
    label: 'Prey Slaughtered',
    tone: 'pale',
    text: 'PREY SLAUGHTERED',
    textColor: '#e6dfd0',
    glowColor: '#b59a7a',
    fontSize: 96,
    fontFamily: 'Cormorant Garamond',
    fontWeight: 500,
    letterSpacing: 10,
    overlayOpacity: 0.62,
    italic: false,
    streakIntensity: 0.48,
    glowIntensity: 0.42,
    vignette: 0.55,
  },
  NIGHTMARE_SLAIN: {
    label: 'Nightmare Slain',
    tone: 'crimson',
    text: 'NIGHTMARE SLAIN',
    textColor: '#b83232',
    glowColor: '#ff4242',
    fontSize: 98,
    fontFamily: 'IM Fell English SC',
    fontWeight: 400,
    letterSpacing: 10,
    overlayOpacity: 0.66,
    italic: false,
    streakIntensity: 0.6,
    glowIntensity: 0.55,
    vignette: 0.6,
  },
  AREA_NAME: {
    label: 'Anor Londo (Area)',
    tone: 'pale',
    text: 'ANOR LONDO',
    textColor: '#f0e6c8',
    glowColor: '#fff2b8',
    fontSize: 72,
    fontFamily: 'Cinzel',
    fontWeight: 400,
    letterSpacing: 14,
    overlayOpacity: 0.35,
    italic: false,
    streakIntensity: 0.35,
    glowIntensity: 0.3,
    vignette: 0.35,
  },
};

const FONT_OPTIONS = [
  { value: 'Cinzel', label: 'Cinzel (Souls)' },
  { value: 'Cormorant Garamond', label: 'Cormorant Garamond' },
  { value: 'IM Fell English SC', label: 'IM Fell (Archaic)' },
  { value: 'Playfair Display', label: 'Playfair Display' },
  { value: 'Arvo', label: 'Arvo' },
  { value: 'Instrument Serif', label: 'Instrument Serif' },
  { value: 'Space Mono', label: 'Space Mono' },
  { value: 'JetBrains Mono', label: 'JetBrains Mono' },
  { value: 'VT323', label: 'VT323 (Retro)' },
];

const COLOR_PALETTE = [
  '#7a0000',
  '#9d0a0a',
  '#c44a4a',
  '#ff1a1a',
  '#c8841e',
  '#ff8c00',
  '#ffb347',
  '#ffcb4a',
  '#b08c4f',
  '#d4af37',
  '#e6c66b',
  '#f3dc8f',
  '#ffd866',
  '#fff5cc',
  '#d8c89a',
  '#f0e6c8',
  '#f5f1e0',
  '#3a2a1a',
];

const BACKDROPS = [
  { id: 'bonfire', label: 'Bonfire Ember' },
  { id: 'void', label: 'Ashen Void' },
  { id: 'fog', label: 'Fog Gate' },
  { id: 'abyss', label: 'Crimson Abyss' },
];

const STYLE_HARMONIES = [
  {
    name: 'Tarnished Gold',
    textColor: '#e6c66b',
    glowColor: '#ffcb4a',
    backdrop: 'bonfire',
  },
  {
    name: 'Crimson Ruin',
    textColor: '#8c0d0d',
    glowColor: '#ff2424',
    backdrop: 'abyss',
  },
  {
    name: 'Kindled Ember',
    textColor: '#ffb347',
    glowColor: '#ff7b00',
    backdrop: 'bonfire',
  },
  {
    name: 'Pale Moonlight',
    textColor: '#f5f1e0',
    glowColor: '#fff5cc',
    backdrop: 'fog',
  },
  {
    name: 'Sovereign Brass',
    textColor: '#f3dc8f',
    glowColor: '#ffd866',
    backdrop: 'void',
  },
  {
    name: 'Bloodborne Ash',
    textColor: '#d8c89a',
    glowColor: '#c44a4a',
    backdrop: 'abyss',
  },
];

const hexToRgba = (hex, alpha) => {
  const safe = /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(hex) ? hex : '#e6c66b';
  const h = safe.replace('#', '');
  const full =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h;
  const r = parseInt(full.substring(0, 2), 16);
  const g = parseInt(full.substring(2, 4), 16);
  const b = parseInt(full.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

function paintProceduralBackdrop(ctx, width, height, backdropId) {
  const cx = width / 2;
  const cy = height / 2;

  if (backdropId === 'bonfire') {
    const bg = ctx.createRadialGradient(
      cx,
      height * 0.72,
      width * 0.02,
      cx,
      cy,
      width * 0.78,
    );
    bg.addColorStop(0, '#2a180b');
    bg.addColorStop(0.35, '#130c07');
    bg.addColorStop(1, '#040302');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const hearth = ctx.createRadialGradient(
      cx,
      height * 0.78,
      0,
      cx,
      height * 0.78,
      width * 0.36,
    );
    hearth.addColorStop(0, 'rgba(255, 160, 64, 0.28)');
    hearth.addColorStop(0.45, 'rgba(200, 96, 24, 0.10)');
    hearth.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = hearth;
    ctx.fillRect(0, 0, width, height);

    // Deterministic distant sparks
    for (let i = 0; i < 34; i += 1) {
      const sx = ((i * 197 + 83) % 1000) / 1000;
      const sy = ((i * 313 + 47) % 1000) / 1000;
      const r = (1.2 + (i % 3) * 0.9) * (width / 1920);
      ctx.fillStyle = `rgba(255, 190, 96, ${0.14 + (i % 5) * 0.06})`;
      ctx.beginPath();
      ctx.arc(sx * width, sy * height, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (backdropId === 'fog') {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#0a0a0b');
    bg.addColorStop(0.5, '#171719');
    bg.addColorStop(1, '#070708');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const mist = ctx.createRadialGradient(
      cx,
      cy * 0.95,
      width * 0.04,
      cx,
      cy,
      width * 0.6,
    );
    mist.addColorStop(0, 'rgba(225, 222, 210, 0.22)');
    mist.addColorStop(0.48, 'rgba(155, 152, 144, 0.09)');
    mist.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  if (backdropId === 'abyss') {
    const bg = ctx.createRadialGradient(
      cx,
      cy,
      width * 0.04,
      cx,
      cy,
      width * 0.72,
    );
    bg.addColorStop(0, '#21090b');
    bg.addColorStop(0.48, '#0e0506');
    bg.addColorStop(1, '#030202');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const bloodMist = ctx.createRadialGradient(
      cx * 0.85,
      cy * 1.15,
      0,
      cx,
      cy,
      width * 0.5,
    );
    bloodMist.addColorStop(0, 'rgba(165, 22, 26, 0.22)');
    bloodMist.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bloodMist;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  // Default: Ashen Void
  const bg = ctx.createRadialGradient(
    cx,
    cy,
    width * 0.05,
    cx,
    cy,
    width * 0.75,
  );
  bg.addColorStop(0, '#141210');
  bg.addColorStop(0.6, '#0a0908');
  bg.addColorStop(1, '#030303');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
}

function renderBanner(canvas, opts) {
  const {
    loadedImg,
    backdropId,
    text,
    fontSize,
    textColor,
    glowColor,
    overlayOpacity,
    yOffset,
    showOverlay,
    letterSpacing,
    fontFamily,
    fontWeight,
    italic,
    streakIntensity,
    glowIntensity,
    vignette,
    scale = 1,
  } = opts;

  const baseW = loadedImg ? loadedImg.naturalWidth || loadedImg.width : DEFAULT_CANVAS_W;
  const baseH = loadedImg ? loadedImg.naturalHeight || loadedImg.height : DEFAULT_CANVAS_H;

  const maxEdge = Math.max(baseW, baseH);
  const effectiveScale =
    scale === 1 ? 1 : maxEdge >= MAX_EXPORT_EDGE ? 1 : Math.min(scale, MAX_EXPORT_EDGE / maxEdge);

  const width = Math.round(baseW * effectiveScale);
  const height = Math.round(baseH * effectiveScale);

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return { width, height };

  ctx.clearRect(0, 0, width, height);

  if (loadedImg) {
    ctx.drawImage(loadedImg, 0, 0, width, height);
  } else {
    paintProceduralBackdrop(ctx, width, height, backdropId);
  }

  const sFontSize = fontSize * effectiveScale;
  const sLetterSpacing = letterSpacing * effectiveScale;
  const textX = width / 2;
  const textY = (height * yOffset) / 100;

  if (vignette > 0) {
    const vignetteRadius = Math.max(width, height) * 0.75;
    const vGrad = ctx.createRadialGradient(
      textX,
      textY,
      vignetteRadius * 0.35,
      textX,
      textY,
      vignetteRadius,
    );
    vGrad.addColorStop(0, 'rgba(0,0,0,0)');
    vGrad.addColorStop(1, `rgba(0,0,0,${vignette})`);
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, width, height);
  }

  if (showOverlay) {
    const bandHeight = sFontSize * 3;
    const top = textY - bandHeight / 2;
    const grad = ctx.createLinearGradient(0, top, 0, top + bandHeight);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.18, `rgba(0,0,0,${overlayOpacity * 0.85})`);
    grad.addColorStop(0.5, `rgba(0,0,0,${overlayOpacity})`);
    grad.addColorStop(0.82, `rgba(0,0,0,${overlayOpacity * 0.85})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, top, width, bandHeight);
  }

  if (glowIntensity > 0) {
    const haloRadius = sFontSize * 6;
    const halo = ctx.createRadialGradient(
      textX,
      textY,
      0,
      textX,
      textY,
      haloRadius,
    );
    halo.addColorStop(0, hexToRgba(glowColor, glowIntensity * 0.85));
    halo.addColorStop(0.35, hexToRgba(glowColor, glowIntensity * 0.35));
    halo.addColorStop(1, hexToRgba(glowColor, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(0, textY - haloRadius, width, haloRadius * 2);
  }

  if (streakIntensity > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const coreGrad = ctx.createLinearGradient(0, 0, width, 0);
    coreGrad.addColorStop(0, 'rgba(0,0,0,0)');
    coreGrad.addColorStop(0.18, hexToRgba(glowColor, 0));
    coreGrad.addColorStop(0.42, hexToRgba(glowColor, streakIntensity * 0.6));
    coreGrad.addColorStop(0.5, hexToRgba(glowColor, streakIntensity));
    coreGrad.addColorStop(0.58, hexToRgba(glowColor, streakIntensity * 0.6));
    coreGrad.addColorStop(0.82, hexToRgba(glowColor, 0));
    coreGrad.addColorStop(1, 'rgba(0,0,0,0)');

    const coreH = Math.max(2 * effectiveScale, sFontSize * 0.04);
    ctx.fillStyle = coreGrad;
    ctx.fillRect(0, textY - coreH / 2, width, coreH);

    const bloomGrad = ctx.createLinearGradient(0, 0, width, 0);
    bloomGrad.addColorStop(0, 'rgba(0,0,0,0)');
    bloomGrad.addColorStop(0.5, hexToRgba(glowColor, streakIntensity * 0.35));
    bloomGrad.addColorStop(1, 'rgba(0,0,0,0)');

    const bloomH = sFontSize * 0.6;
    ctx.fillStyle = bloomGrad;
    ctx.fillRect(0, textY - bloomH / 2, width, bloomH);

    const sideOffset = sFontSize * 0.45;
    const sideGrad = ctx.createLinearGradient(0, 0, width, 0);
    sideGrad.addColorStop(0, 'rgba(0,0,0,0)');
    sideGrad.addColorStop(0.5, hexToRgba(glowColor, streakIntensity * 0.25));
    sideGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sideGrad;
    const hairline = Math.max(1, Math.round(effectiveScale));
    ctx.fillRect(0, textY - sideOffset, width, hairline);
    ctx.fillRect(0, textY + sideOffset, width, hairline);

    ctx.restore();
  }

  ctx.save();
  const fontStyle = italic ? 'italic' : 'normal';
  ctx.font = `${fontStyle} ${fontWeight} ${sFontSize}px "${fontFamily}", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const drawSpaced = (mode) => {
    if (sLetterSpacing > 0 && text.length > 0) {
      const totalWidth =
        ctx.measureText(text).width + (text.length - 1) * sLetterSpacing;
      let currentX = textX - totalWidth / 2;
      for (let i = 0; i < text.length; i += 1) {
        const ch = text[i];
        const w = ctx.measureText(ch).width;
        if (mode === 'stroke') {
          ctx.strokeText(ch, currentX + w / 2, textY);
        } else {
          ctx.fillText(ch, currentX + w / 2, textY);
        }
        currentX += w + sLetterSpacing;
      }
    } else if (mode === 'stroke') {
      ctx.strokeText(text, textX, textY);
    } else {
      ctx.fillText(text, textX, textY);
    }
  };

  ctx.fillStyle = hexToRgba(glowColor, 0.9);
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = Math.max(30 * effectiveScale, sFontSize * 0.6);
  drawSpaced('fill');

  ctx.shadowBlur = Math.max(14 * effectiveScale, sFontSize * 0.25);
  drawSpaced('fill');

  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(1 * effectiveScale, sFontSize * 0.012);
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  drawSpaced('stroke');

  ctx.fillStyle = textColor;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = Math.max(6 * effectiveScale, sFontSize * 0.1);
  drawSpaced('fill');

  ctx.restore();

  return { width, height };
}

function StudioColorPicker({ id, label, value, onChange }) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const handleHexChange = (e) => {
    const next = e.target.value;
    setDraft(next);
    const normalized = next.startsWith('#') ? next : `#${next}`;
    if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
      onChange(normalized.toLowerCase());
    }
  };

  const handleHexBlur = () => {
    const normalized = draft.startsWith('#') ? draft : `#${draft}`;
    if (!/^#[0-9a-fA-F]{6}$/.test(normalized)) {
      setDraft(value);
    }
  };

  return (
    <div className="sbg-color-block">
      <div className="sbg-color-head">
        <label htmlFor={`${id}-hex`}>{label}</label>
        <input
          id={`${id}-hex`}
          type="text"
          value={draft}
          onChange={handleHexChange}
          onBlur={handleHexBlur}
          maxLength={7}
          className="sbg-hex-input"
          aria-label={`${label} hex code`}
        />
      </div>
      <div className="sbg-color-body">
        <label
          className="sbg-color-well"
          style={{ background: value }}
          title={`Pick custom ${label.toLowerCase()}`}
        >
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-label={`${label} color picker`}
          />
        </label>
        <div className="sbg-swatches">
          {COLOR_PALETTE.map((c) => {
            const active = c.toLowerCase() === value.toLowerCase();
            return (
              <button
                key={c}
                type="button"
                onClick={() => onChange(c)}
                className={`sbg-swatch${active ? ' is-active' : ''}`}
                style={{ background: c }}
                aria-label={`Choose ${c}`}
                aria-pressed={active}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StudioSlider({ id, label, value, min, max, step = 1, unit = '', onChange }) {
  const display =
    unit === '%'
      ? `${Math.round(value * 100)}%`
      : step < 1
        ? Number(value).toFixed(2)
        : `${Math.round(value)}${unit}`;

  return (
    <div className="sbg-slider-row">
      <div className="sbg-slider-head">
        <label htmlFor={id}>{label}</label>
        <span className="sbg-slider-val">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="sapp-range"
      />
    </div>
  );
}

function StudioFontDropdown({ id, label, options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const current = options.find((o) => o.value === value);

  return (
    <div className="sbg-dropdown" ref={ref}>
      <label htmlFor={id} className="sapp-label">
        {label}
      </label>
      <button
        id={id}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="sbg-dropdown-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span style={{ fontFamily: `"${value}", serif` }}>
          {current?.label || value}
        </span>
        <span
          className={`sbg-dropdown-chevron${open ? ' is-open' : ''}`}
          aria-hidden="true"
        >
          <CaretDownIcon weight="bold" size={14} />
        </span>
      </button>
      {open && (
        <div className="sbg-dropdown-menu" role="listbox">
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`sbg-dropdown-option${active ? ' is-active' : ''}`}
              >
                <span style={{ fontFamily: `"${opt.value}", serif` }}>
                  {opt.label}
                </span>
                {active && <CheckIcon weight="bold" size={14} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SoulsBannerGeneratorPage() {
  const { addToast } = useToast();
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const initial = PRESETS.ENEMY_FELLED;

  const [loadedImg, setLoadedImg] = useState(null);
  const [imageName, setImageName] = useState('');
  const [backdropId, setBackdropId] = useState('bonfire');
  const [isDragging, setIsDragging] = useState(false);

  const [text, setText] = useState(initial.text);
  const [autoUppercase, setAutoUppercase] = useState(true);
  const [fontSize, setFontSize] = useState(initial.fontSize);
  const [textColor, setTextColor] = useState(initial.textColor);
  const [glowColor, setGlowColor] = useState(initial.glowColor);
  const [overlayOpacity, setOverlayOpacity] = useState(initial.overlayOpacity);
  const [letterSpacing, setLetterSpacing] = useState(initial.letterSpacing);
  const [yOffset, setYOffset] = useState(50);
  const [showOverlay, setShowOverlay] = useState(true);
  const [fontFamily, setFontFamily] = useState(initial.fontFamily);
  const [fontWeight, setFontWeight] = useState(initial.fontWeight);
  const [italic, setItalic] = useState(initial.italic);
  const [streakIntensity, setStreakIntensity] = useState(initial.streakIntensity);
  const [glowIntensity, setGlowIntensity] = useState(initial.glowIntensity);
  const [vignette, setVignette] = useState(initial.vignette);
  const [activePreset, setActivePreset] = useState('ENEMY_FELLED');

  const [activeTab, setActiveTab] = useState('typography');
  const [keepStyleOnPreset, setKeepStyleOnPreset] = useState(false);
  const [showEmbers, setShowEmbers] = useState(true);
  const [revealKey, setRevealKey] = useState(0);
  const [exportScale, setExportScale] = useState(2);
  const [copiedPng, setCopiedPng] = useState(false);

  useEffect(() => {
    const link = document.createElement('link');
    link.href =
      'https://fonts.googleapis.com/css2?family=Cinzel:ital,wght@0,400;0,700;0,900;1,400;1,700;1,900&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400;1,500&family=IM+Fell+English+SC&family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Arvo:wght@400;700&family=Instrument+Serif:ital@0;1&family=Space+Mono:wght@400;700&family=JetBrains+Mono:wght@300;400;700&family=VT323&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
    return () => {
      if (link.parentNode) link.parentNode.removeChild(link);
    };
  }, []);

  const embers = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        left: `${(i * 17.3 + 5) % 94}%`,
        size: 1.5 + (i % 3) * 0.9,
        delay: -((i * 1.7) % 14),
        duration: 9 + (i % 5) * 2.4,
        drift: (i % 2 === 0 ? 1 : -1) * (12 + (i % 4) * 7),
        opacity: 0.35 + ((i * 13) % 5) * 0.1,
      })),
    [],
  );

  const loadImageFile = useCallback(
    (file) => {
      if (!file || !file.type.startsWith('image/')) {
        addToast({
          title: 'Unsupported file',
          message: 'Please choose a PNG, JPG, or WebP image.',
          type: 'error',
        });
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          setLoadedImg(img);
          setImageName(file.name || 'Pasted image');
          setRevealKey((k) => k + 1);
          addToast({
            title: 'Image loaded',
            message: `${img.naturalWidth} × ${img.naturalHeight} px ready.`,
            type: 'success',
          });
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    },
    [addToast],
  );

  // Allow pasting an image straight from the clipboard anywhere on the page
  useEffect(() => {
    const onPaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            loadImageFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [loadImageFile]);

  const bannerConfig = useMemo(
    () => ({
      loadedImg,
      backdropId,
      text,
      fontSize,
      textColor,
      glowColor,
      overlayOpacity,
      yOffset,
      showOverlay,
      letterSpacing,
      fontFamily,
      fontWeight,
      italic,
      streakIntensity,
      glowIntensity,
      vignette,
    }),
    [
      loadedImg,
      backdropId,
      text,
      fontSize,
      textColor,
      glowColor,
      overlayOpacity,
      yOffset,
      showOverlay,
      letterSpacing,
      fontFamily,
      fontWeight,
      italic,
      streakIntensity,
      glowIntensity,
      vignette,
    ],
  );

  const drawCanvas = useCallback(() => {
    if (!canvasRef.current) return;
    renderBanner(canvasRef.current, { ...bannerConfig, scale: 1 });
  }, [bannerConfig]);

  useEffect(() => {
    drawCanvas();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(drawCanvas);
    }
  }, [drawCanvas]);

  const exportDimensions = useMemo(() => {
    const baseW = loadedImg ? loadedImg.naturalWidth : DEFAULT_CANVAS_W;
    const baseH = loadedImg ? loadedImg.naturalHeight : DEFAULT_CANVAS_H;
    const maxEdge = Math.max(baseW, baseH);
    const eff =
      exportScale === 1
        ? 1
        : maxEdge >= MAX_EXPORT_EDGE
          ? 1
          : Math.min(exportScale, MAX_EXPORT_EDGE / maxEdge);
    return {
      width: Math.round(baseW * eff),
      height: Math.round(baseH * eff),
    };
  }, [loadedImg, exportScale]);

  const buildExportBlob = useCallback(
    () =>
      new Promise((resolve) => {
        const offscreen = document.createElement('canvas');
        renderBanner(offscreen, { ...bannerConfig, scale: exportScale });
        offscreen.toBlob((blob) => resolve(blob), 'image/png');
      }),
    [bannerConfig, exportScale],
  );

  const handleDownload = async () => {
    const blob = await buildExportBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = (text || 'souls-banner')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);
    link.download = `${slug || 'souls-banner'}-${exportDimensions.width}x${exportDimensions.height}.png`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    addToast({
      title: 'PNG exported',
      message: `Saved ${exportDimensions.width} × ${exportDimensions.height} px banner.`,
      type: 'success',
    });
  };

  const handleCopyPng = async () => {
    if (!navigator.clipboard || typeof window.ClipboardItem === 'undefined') {
      addToast({
        title: 'Clipboard unavailable',
        message: 'Your browser does not support copying PNG images. Use Download PNG instead.',
        type: 'error',
      });
      return;
    }

    try {
      const blob = await buildExportBlob();
      if (!blob) return;
      await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
      setCopiedPng(true);
      setTimeout(() => setCopiedPng(false), 2000);
      addToast({
        title: 'Copied PNG',
        message: `${exportDimensions.width} × ${exportDimensions.height} px image copied to clipboard.`,
        type: 'success',
      });
    } catch {
      addToast({
        title: 'Copy failed',
        message: 'Could not write image to clipboard. Try Download PNG instead.',
        type: 'error',
      });
    }
  };

  const applyPreset = (key) => {
    const p = PRESETS[key];
    if (!p) return;
    setText(p.text);
    setActivePreset(key);
    if (!keepStyleOnPreset) {
      setTextColor(p.textColor);
      setGlowColor(p.glowColor);
      setFontSize(p.fontSize);
      setFontFamily(p.fontFamily);
      setFontWeight(p.fontWeight);
      setLetterSpacing(p.letterSpacing);
      setOverlayOpacity(p.overlayOpacity);
      setItalic(p.italic);
      setStreakIntensity(p.streakIntensity);
      setGlowIntensity(p.glowIntensity);
      setVignette(p.vignette);
      setYOffset(50);
      setShowOverlay(true);
    }
    setRevealKey((k) => k + 1);
  };

  const randomizeStyle = () => {
    const harmony =
      STYLE_HARMONIES[Math.floor(Math.random() * STYLE_HARMONIES.length)];
    const serifFonts = FONT_OPTIONS.slice(0, 6);
    const chosenFont = serifFonts[Math.floor(Math.random() * serifFonts.length)];
    const weights = [400, 700];

    setTextColor(harmony.textColor);
    setGlowColor(harmony.glowColor);
    if (!loadedImg) setBackdropId(harmony.backdrop);
    setFontFamily(chosenFont.value);
    setFontWeight(weights[Math.floor(Math.random() * weights.length)]);
    setItalic(Math.random() > 0.35);
    setLetterSpacing(Math.round(4 + Math.random() * 14));
    setOverlayOpacity(Number((0.4 + Math.random() * 0.35).toFixed(2)));
    setStreakIntensity(Number((0.35 + Math.random() * 0.6).toFixed(2)));
    setGlowIntensity(Number((0.35 + Math.random() * 0.4).toFixed(2)));
    setVignette(Number((0.35 + Math.random() * 0.3).toFixed(2)));
    setShowOverlay(true);
    setRevealKey((k) => k + 1);

    addToast({
      title: 'Style randomized',
      message: `${harmony.name} · ${chosenFont.label}`,
      type: 'success',
    });
  };

  const resetActivePreset = () => {
    const key = PRESETS[activePreset] ? activePreset : 'ENEMY_FELLED';
    const p = PRESETS[key];
    setText(p.text);
    setTextColor(p.textColor);
    setGlowColor(p.glowColor);
    setFontSize(p.fontSize);
    setFontFamily(p.fontFamily);
    setFontWeight(p.fontWeight);
    setLetterSpacing(p.letterSpacing);
    setOverlayOpacity(p.overlayOpacity);
    setItalic(p.italic);
    setStreakIntensity(p.streakIntensity);
    setGlowIntensity(p.glowIntensity);
    setVignette(p.vignette);
    setYOffset(50);
    setShowOverlay(true);
    setRevealKey((k) => k + 1);
  };

  const handleFileInput = (e) => {
    const file = e.target.files?.[0];
    if (file) loadImageFile(file);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) loadImageFile(file);
  };

  const clearCustomImage = () => {
    setLoadedImg(null);
    setImageName('');
    setRevealKey((k) => k + 1);
  };

  const activeBackdropLabel =
    BACKDROPS.find((b) => b.id === backdropId)?.label || 'Ashen Void';

  return (
    <StudioSurface>
      <Seo
        title="Dark Souls Banner Generator | Fezcodex"
        description="Inscribe Dark Souls style banners — YOU DIED, VICTORY ACHIEVED, BONFIRE LIT, HEIR OF FIRE DESTROYED — with the signature horizontal light streaks and ornate glow."
        keywords={[
          'dark souls',
          'you died',
          'victory achieved',
          'bonfire lit',
          'banner generator',
          'meme',
          'image editor',
        ]}
      />

      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">IMAGE · CINEMATIC BANNER</p>
            <h1 className="std-title">Souls banner generator</h1>
            <p className="std-intro">
              Craft iconic Dark Souls and Elden Ring style banners over any
              screenshot or dark backdrop, complete with horizontal light
              streaks, radial glow, reveal preview, and high-res PNG export.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadSimpleIcon weight="bold" size={16} aria-hidden="true" />
              Upload image
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={randomizeStyle}
            >
              <ShuffleIcon weight="bold" size={16} aria-hidden="true" />
              Randomize style
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={handleDownload}
            >
              <DownloadSimpleIcon weight="bold" size={16} aria-hidden="true" />
              Export PNG
            </button>
            <input
              ref={fileInputRef}
              id="souls-image-upload"
              type="file"
              accept="image/*"
              onChange={handleFileInput}
              className="sbg-file-input"
            />
          </div>
        </header>

        <div className="sbg-layout">
          {/* Left focal stage column (sticky on desktop) */}
          <div className="sbg-stage-col">
            <section
              className="sapp-stage std-flow sbg-stage"
              aria-labelledby="sbg-preview-title"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="sbg-preview-title" className="sapp-sr">
                Banner preview
              </h2>

              <div className="sbg-stage-top">
                <div className="sbg-stage-meta">
                  <span className="sapp-chip sapp-chip-neutral">
                    <ImageSquareIcon weight="bold" size={14} aria-hidden="true" />
                    {loadedImg
                      ? `${imageName} (${loadedImg.naturalWidth}×${loadedImg.naturalHeight})`
                      : `Backdrop · ${activeBackdropLabel}`}
                  </span>
                </div>
                <div className="sbg-stage-actions">
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={() => setRevealKey((k) => k + 1)}
                    title="Replay the cinematic banner fade-in"
                  >
                    <PlayIcon weight="fill" size={13} aria-hidden="true" />
                    Replay reveal
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={() => setShowEmbers((v) => !v)}
                    aria-pressed={showEmbers}
                    title="Toggle floating ember preview"
                  >
                    <FlameIcon
                      weight={showEmbers ? 'fill' : 'regular'}
                      size={15}
                      aria-hidden="true"
                    />
                    Embers
                  </button>
                  {loadedImg && (
                    <button
                      type="button"
                      className="sapp-btn-glass"
                      onClick={clearCustomImage}
                      title="Remove uploaded image and return to dark backdrop"
                    >
                      <TrashIcon weight="bold" size={14} aria-hidden="true" />
                      Clear image
                    </button>
                  )}
                </div>
              </div>

              <div
                className={`sbg-viewport${isDragging ? ' is-dragging' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
              >
                <div className="sbg-canvas-wrap">
                  <canvas
                    key={revealKey}
                    ref={canvasRef}
                    className="sbg-canvas is-revealing"
                    aria-label={`Banner preview reading ${text || 'empty banner'}`}
                  />
                </div>

                {showEmbers && (
                  <div className="sbg-embers" aria-hidden="true">
                    {embers.map((e, i) => (
                      <span
                        key={i}
                        className="sbg-ember"
                        style={{
                          left: e.left,
                          width: `${e.size}px`,
                          height: `${e.size}px`,
                          animationDelay: `${e.delay}s`,
                          animationDuration: `${e.duration}s`,
                          opacity: e.opacity,
                          '--drift': `${e.drift}px`,
                        }}
                      />
                    ))}
                  </div>
                )}

                {isDragging && (
                  <div className="sbg-drop-overlay">
                    <UploadSimpleIcon weight="bold" size={28} aria-hidden="true" />
                    <span>Drop image to use as banner backdrop</span>
                  </div>
                )}
              </div>

              <div className="sapp-glass sbg-stage-foot">
                <div className="sbg-backdrop-row">
                  <div className="sbg-backdrop-pills">
                    <span className="sbg-backdrop-label">Backdrop</span>
                    {BACKDROPS.map((b) => {
                      const active = !loadedImg && backdropId === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          className="sapp-pill"
                          aria-pressed={active}
                          onClick={() => {
                            setLoadedImg(null);
                            setImageName('');
                            setBackdropId(b.id);
                          }}
                        >
                          {b.label}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <UploadSimpleIcon weight="bold" size={13} aria-hidden="true" />
                    {loadedImg ? 'Replace image' : 'Custom image'}
                  </button>
                </div>

                <div className="sbg-export-row">
                  <div className="sbg-scale-group">
                    <div
                      className="sapp-tabs"
                      role="group"
                      aria-label="Export resolution scale"
                    >
                      <button
                        type="button"
                        className="sapp-tab"
                        aria-pressed={exportScale === 1}
                        onClick={() => setExportScale(1)}
                      >
                        1× Standard
                      </button>
                      <button
                        type="button"
                        className="sapp-tab"
                        aria-pressed={exportScale === 2}
                        onClick={() => setExportScale(2)}
                      >
                        2× High-Res
                      </button>
                    </div>
                    <span className="sbg-dims">
                      {exportDimensions.width} × {exportDimensions.height} px
                    </span>
                  </div>

                  <div className="sbg-export-btns">
                    <button
                      type="button"
                      className="sapp-btn-glass"
                      onClick={handleCopyPng}
                    >
                      {copiedPng ? (
                        <CheckIcon weight="bold" size={15} aria-hidden="true" />
                      ) : (
                        <CopySimpleIcon
                          weight="bold"
                          size={15}
                          aria-hidden="true"
                        />
                      )}
                      {copiedPng ? 'Copied PNG' : 'Copy PNG'}
                    </button>
                    <button
                      type="button"
                      className="sapp-btn-main"
                      onClick={handleDownload}
                    >
                      <DownloadSimpleIcon
                        weight="bold"
                        size={15}
                        aria-hidden="true"
                      />
                      Download PNG
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <div className="sapp-sunken">
              <p className="sbg-tip">
                Tip: Drag and drop any screenshot directly onto the preview, or
                press <kbd className="sapp-kbd">Ctrl</kbd>+
                <kbd className="sapp-kbd">V</kbd> to paste from your clipboard.
              </p>
            </div>
          </div>

          {/* Right controls column */}
          <div className="sapp-stack">
            <section
              className="sapp-card"
              aria-labelledby="sbg-presets-title"
            >
              <div className="sapp-card-head">
                <h2 id="sbg-presets-title">Iconic presets</h2>
                <button
                  type="button"
                  className="sapp-pill"
                  aria-pressed={keepStyleOnPreset}
                  onClick={() => setKeepStyleOnPreset((v) => !v)}
                  title="When enabled, clicking a preset replaces only the phrase and keeps your current colors and font"
                >
                  {keepStyleOnPreset ? 'Phrase only' : 'Phrase + style'}
                </button>
              </div>

              <div className="sbg-preset-grid">
                {Object.entries(PRESETS).map(([key, preset]) => {
                  const active = activePreset === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      className="sbg-preset-btn"
                      aria-pressed={active}
                      onClick={() => applyPreset(key)}
                    >
                      <span
                        className={`sbg-tone-dot sbg-tone-${preset.tone}`}
                        aria-hidden="true"
                      />
                      <span className="sbg-preset-name">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section
              className="sapp-card"
              aria-labelledby="sbg-controls-title"
            >
              <div className="sapp-card-head">
                <h2 id="sbg-controls-title">Customize</h2>
                <div className="sapp-tabs" role="tablist" aria-label="Control sections">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'typography'}
                    className={`sapp-tab${activeTab === 'typography' ? ' is-active' : ''}`}
                    onClick={() => setActiveTab('typography')}
                  >
                    <TextTIcon weight="bold" size={14} aria-hidden="true" />
                    Typography
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'atmosphere'}
                    className={`sapp-tab${activeTab === 'atmosphere' ? ' is-active' : ''}`}
                    onClick={() => setActiveTab('atmosphere')}
                  >
                    <SparkleIcon weight="bold" size={14} aria-hidden="true" />
                    Glow &amp; Veil
                  </button>
                </div>
              </div>

              {activeTab === 'typography' ? (
                <div className="sapp-stack">
                  <div className="sbg-text-field">
                    <div className="sbg-field-head">
                      <label htmlFor="sbg-banner-text" className="sapp-label">
                        Banner inscription
                      </label>
                      <button
                        type="button"
                        className="sapp-btn-sm"
                        aria-pressed={autoUppercase}
                        onClick={() => {
                          const next = !autoUppercase;
                          setAutoUppercase(next);
                          if (next) setText((t) => t.toUpperCase());
                        }}
                      >
                        {autoUppercase ? 'ALL CAPS' : 'Mixed case'}
                      </button>
                    </div>
                    <input
                      id="sbg-banner-text"
                      type="text"
                      value={text}
                      onChange={(e) =>
                        setText(
                          autoUppercase
                            ? e.target.value.toUpperCase()
                            : e.target.value,
                        )
                      }
                      placeholder="YOU DIED"
                      className="sapp-input"
                    />
                  </div>

                  <StudioFontDropdown
                    id="sbg-font-family"
                    label="Typeface"
                    options={FONT_OPTIONS}
                    value={fontFamily}
                    onChange={setFontFamily}
                  />

                  <div className="sbg-sliders">
                    <StudioSlider
                      id="sbg-font-size"
                      label="Font size"
                      min={20}
                      max={400}
                      value={fontSize}
                      unit="px"
                      onChange={setFontSize}
                    />
                    <StudioSlider
                      id="sbg-font-weight"
                      label="Weight"
                      min={100}
                      max={900}
                      step={100}
                      value={fontWeight}
                      onChange={setFontWeight}
                    />
                    <StudioSlider
                      id="sbg-letter-spacing"
                      label="Letter spacing"
                      min={0}
                      max={50}
                      value={letterSpacing}
                      unit="px"
                      onChange={setLetterSpacing}
                    />
                    <StudioSlider
                      id="sbg-y-offset"
                      label="Vertical position"
                      min={0}
                      max={100}
                      value={yOffset}
                      unit="%"
                      onChange={setYOffset}
                    />
                  </div>

                  <button
                    type="button"
                    className="sapp-toggle"
                    aria-pressed={italic}
                    onClick={() => setItalic((v) => !v)}
                  >
                    <span>Italic slant</span>
                    <span className="sapp-switch" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="sapp-stack">
                  <StudioColorPicker
                    id="sbg-text-color"
                    label="Text hue"
                    value={textColor}
                    onChange={setTextColor}
                  />
                  <StudioColorPicker
                    id="sbg-glow-color"
                    label="Glow & streak hue"
                    value={glowColor}
                    onChange={setGlowColor}
                  />

                  <div className="sbg-sliders">
                    <StudioSlider
                      id="sbg-streak"
                      label="Horizontal light streak"
                      min={0}
                      max={1}
                      step={0.05}
                      value={streakIntensity}
                      unit="%"
                      onChange={setStreakIntensity}
                    />
                    <StudioSlider
                      id="sbg-glow"
                      label="Radial halo glow"
                      min={0}
                      max={1}
                      step={0.05}
                      value={glowIntensity}
                      unit="%"
                      onChange={setGlowIntensity}
                    />
                    <StudioSlider
                      id="sbg-overlay"
                      label="Dark veil opacity"
                      min={0}
                      max={1}
                      step={0.05}
                      value={overlayOpacity}
                      unit="%"
                      onChange={setOverlayOpacity}
                    />
                    <StudioSlider
                      id="sbg-vignette"
                      label="Edge vignette"
                      min={0}
                      max={1}
                      step={0.05}
                      value={vignette}
                      unit="%"
                      onChange={setVignette}
                    />
                  </div>

                  <button
                    type="button"
                    className="sapp-toggle"
                    aria-pressed={showOverlay}
                    onClick={() => setShowOverlay((v) => !v)}
                  >
                    <span>Show dark veil band</span>
                    <span className="sapp-switch" aria-hidden="true" />
                  </button>
                </div>
              )}

              <div className="sbg-card-foot">
                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={randomizeStyle}
                >
                  <ShuffleIcon weight="bold" size={14} aria-hidden="true" />
                  Randomize style
                </button>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={resetActivePreset}
                >
                  <ArrowCounterClockwiseIcon
                    weight="bold"
                    size={13}
                    aria-hidden="true"
                  />
                  Reset preset
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
}

export default SoulsBannerGeneratorPage;

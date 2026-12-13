import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  DownloadSimpleIcon,
  ArrowCounterClockwiseIcon,
  CopySimpleIcon,
  CheckIcon,
  FileSvgIcon,
  FilePngIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './AssetConstructor.css';

// ---------------------------------------------------------------------------
// Asset Constructor, Studio (Daylight) style: design reusable UI container
// assets (frosted glass, Studio cards, corner brackets, blueprint frames,
// layered ink panels, and chamfered plates) with live canvas preview,
// one-click templates, and crisp PNG & vector SVG export.
// ---------------------------------------------------------------------------

const CONTAINER_STYLES = [
  { value: 'frosty', label: 'Frosted glass' },
  { value: 'studio', label: 'Studio card' },
  { value: 'neural', label: 'Corner brackets' },
  { value: 'cyber', label: 'Blueprint frame' },
  { value: 'void', label: 'Layered ink' },
  { value: 'blade', label: 'Chamfered plate' },
];

const BG_STYLES = [
  { value: 'daylight', label: 'Daylight' },
  { value: 'transparent', label: 'Checker' },
  { value: 'gradient', label: 'Color wash' },
  { value: 'solid', label: 'Deep ink' },
];

const ACCENT_SWATCHES = [
  { name: 'Warm Ink', hex: '#16130F' },
  { name: 'Paper White', hex: '#FFFFFF' },
  { name: 'Studio Sage', hex: '#3F7A5C' },
  { name: 'Terracotta', hex: '#C96442' },
  { name: 'Brass Gold', hex: '#E3B65B' },
  { name: 'Slate Indigo', hex: '#6366F1' },
];

const BASE_SWATCHES = [
  { name: 'Indigo', hex: '#6366F1' },
  { name: 'Terracotta', hex: '#C96442' },
  { name: 'Sage', hex: '#3F7A5C' },
  { name: 'Amber', hex: '#E3B65B' },
  { name: 'Plum', hex: '#77518B' },
];

const EXPORT_SIZES = [1000, 2000, 3000];

const PRESET_TEMPLATES = [
  {
    id: 'glass-modal',
    name: 'Glass modal',
    sub: 'Frosted · 640×420',
    style: 'frosty',
    bgStyle: 'gradient',
    width: 640,
    height: 420,
    radius: 36,
    opacity: 0.22,
    borderWidth: 2,
    accentColor: '#FFFFFF',
    baseColor: '#C96442',
  },
  {
    id: 'studio-pill',
    name: 'Studio card',
    sub: 'Warm panel · 620×360',
    style: 'studio',
    bgStyle: 'daylight',
    width: 620,
    height: 360,
    radius: 32,
    opacity: 0.94,
    borderWidth: 2,
    accentColor: '#3F7A5C',
    baseColor: '#3F7A5C',
  },
  {
    id: 'corner-hud',
    name: 'Bracket frame',
    sub: 'Brackets · 600×400',
    style: 'neural',
    bgStyle: 'solid',
    width: 600,
    height: 400,
    radius: 16,
    opacity: 0.85,
    borderWidth: 2,
    accentColor: '#3F7A5C',
    baseColor: '#6366F1',
  },
  {
    id: 'blueprint',
    name: 'Blueprint box',
    sub: 'Dashed · 660×340',
    style: 'cyber',
    bgStyle: 'solid',
    width: 660,
    height: 340,
    radius: 24,
    opacity: 0.14,
    borderWidth: 3,
    accentColor: '#E3B65B',
    baseColor: '#6366F1',
  },
  {
    id: 'chamfer-plate',
    name: 'Chamfer plate',
    sub: 'Cut corners · 600×380',
    style: 'blade',
    bgStyle: 'solid',
    width: 600,
    height: 380,
    radius: 34,
    opacity: 0.82,
    borderWidth: 2,
    accentColor: '#C96442',
    baseColor: '#C96442',
  },
  {
    id: 'layered-tile',
    name: 'Layered tile',
    sub: 'Square · 460×460',
    style: 'void',
    bgStyle: 'daylight',
    width: 460,
    height: 460,
    radius: 28,
    opacity: 0.95,
    borderWidth: 2,
    accentColor: '#16130F',
    baseColor: '#3F7A5C',
  },
];

function hexToRgba(hex, alpha) {
  const clean = (hex || '#ffffff').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function buildSvgMarkup({
  style,
  width,
  height,
  radius,
  opacity,
  borderWidth,
  accentColor,
  bgStyle,
  baseColor,
  includeBackdrop,
}) {
  const S = 1000;
  const cw = Math.min(width, 940);
  const ch = Math.min(height, 940);
  const cx = (S - cw) / 2;
  const cy = (S - ch) / 2;
  const cr = Math.min(radius, cw / 2, ch / 2);
  const bw = borderWidth;

  let defs = '';
  let bgLayer = '';

  if (includeBackdrop && bgStyle !== 'transparent') {
    if (bgStyle === 'solid') {
      bgLayer = `<rect width="${S}" height="${S}" fill="#16130F" />`;
    } else if (bgStyle === 'daylight') {
      defs += `
        <linearGradient id="ac-bg-day" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F7DFD3" />
          <stop offset="55%" stop-color="#FAF9F6" />
          <stop offset="100%" stop-color="#DCEBE1" />
        </linearGradient>`;
      bgLayer = `<rect width="${S}" height="${S}" fill="url(#ac-bg-day)" />`;
    } else if (bgStyle === 'gradient') {
      defs += `
        <linearGradient id="ac-bg-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${baseColor}" />
          <stop offset="100%" stop-color="#E3B65B" />
        </linearGradient>`;
      bgLayer = `<rect width="${S}" height="${S}" fill="url(#ac-bg-grad)" />`;
    }
  }

  let body = '';

  if (style === 'frosty') {
    defs += `
      <filter id="ac-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="18" stdDeviation="20" flood-color="#16130F" flood-opacity="0.22" />
      </filter>`;
    body = `
      <rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="${cr}"
        fill="${hexToRgba(accentColor, opacity)}"
        stroke="${hexToRgba(accentColor, Math.min(1, opacity * 2.4 + 0.15))}"
        stroke-width="${bw}"
        filter="url(#ac-shadow)" />`;
  } else if (style === 'studio') {
    defs += `
      <filter id="ac-studio-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="20" stdDeviation="22" flood-color="#16130F" flood-opacity="0.12" />
      </filter>`;
    body = `
      <rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="${cr}"
        fill="rgba(255, 255, 255, ${opacity})"
        stroke="${hexToRgba(accentColor, 0.35)}"
        stroke-width="${bw}"
        filter="url(#ac-studio-shadow)" />
      <rect x="${cx + 14}" y="${cy + 14}" width="${Math.max(0, cw - 28)}" height="${Math.max(0, ch - 28)}" rx="${Math.max(0, cr - 10)}"
        fill="none"
        stroke="${hexToRgba(accentColor, 0.18)}"
        stroke-width="1" />`;
  } else if (style === 'neural') {
    const s = 34;
    defs += `
      <filter id="ac-glow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="0" stdDeviation="7" flood-color="${accentColor}" flood-opacity="0.6" />
      </filter>`;
    const corners = [
      `M ${cx} ${cy + s} L ${cx} ${cy} L ${cx + s} ${cy}`,
      `M ${cx + cw - s} ${cy} L ${cx + cw} ${cy} L ${cx + cw} ${cy + s}`,
      `M ${cx} ${cy + ch - s} L ${cx} ${cy + ch} L ${cx + s} ${cy + ch}`,
      `M ${cx + cw - s} ${cy + ch} L ${cx + cw} ${cy + ch} L ${cx + cw} ${cy + ch - s}`,
    ].join(' ');
    body = `
      <rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="${cr}"
        fill="rgba(22, 19, 15, ${Math.max(0.25, opacity)})"
        stroke="${hexToRgba(accentColor, 0.45)}"
        stroke-width="${Math.max(1, bw * 0.6)}" />
      <path d="${corners}" fill="none" stroke="${accentColor}" stroke-width="${bw + 1}" stroke-linecap="round" filter="url(#ac-glow)" />`;
  } else if (style === 'cyber') {
    body = `
      <rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="${cr}"
        fill="${hexToRgba(accentColor, opacity * 0.35)}"
        stroke="${accentColor}"
        stroke-width="${bw + 1}"
        stroke-dasharray="36 18" />
      <rect x="${cx - 12}" y="${cy - 12}" width="${cw + 24}" height="${ch + 24}" rx="${cr + 4}"
        fill="none"
        stroke="${hexToRgba(accentColor, 0.5)}"
        stroke-width="1" />`;
  } else if (style === 'void') {
    const rings = [0, 1, 2]
      .map(
        (i) =>
          `<rect x="${cx - i * 8}" y="${cy - i * 8}" width="${cw + i * 16}" height="${ch + i * 16}" rx="${cr + i * 4}" fill="none" stroke="${hexToRgba(accentColor, 0.36 - i * 0.08)}" stroke-width="${Math.max(1, bw * 0.6)}" />`,
      )
      .join('\n      ');
    body = `
      <rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="${cr}" fill="rgba(22, 19, 15, ${Math.max(0.2, opacity)})" />
      ${rings}`;
  } else {
    // Chamfered plate (blade)
    const cut = Math.min(radius, cw / 3, ch / 3);
    const pts = [
      `${cx + cut},${cy}`,
      `${cx + cw - cut},${cy}`,
      `${cx + cw},${cy + cut}`,
      `${cx + cw},${cy + ch - cut}`,
      `${cx + cw - cut},${cy + ch}`,
      `${cx + cut},${cy + ch}`,
      `${cx},${cy + ch - cut}`,
      `${cx},${cy + cut}`,
    ].join(' ');
    const count = Math.max(4, Math.floor((cw - cut * 2) / 14));
    const slashes = '/'.repeat(count);
    body = `
      <polygon points="${pts}"
        fill="rgba(22, 19, 15, ${opacity})"
        stroke="${accentColor}"
        stroke-width="${bw}" />
      <text x="${cx + cut + 6}" y="${cy + 16}" fill="${accentColor}" opacity="0.5" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="12">${slashes}</text>
      <text x="${cx + cut + 6}" y="${cy + ch - 8}" fill="${accentColor}" opacity="0.5" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="12">${slashes}</text>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}">
  ${defs ? `<defs>${defs}</defs>` : ''}
  ${bgLayer}
  ${body}
</svg>`;
}

const AssetConstructorPage = () => {
  const { addToast } = useToast();
  const canvasRef = useRef(null);
  const frameRef = useRef(null);

  const [activePreset, setActivePreset] = useState('studio-pill');
  const [style, setStyle] = useState('studio');
  const [bgStyle, setBgStyle] = useState('daylight');
  const [width, setWidth] = useState(620);
  const [height, setHeight] = useState(360);
  const [radius, setRadius] = useState(32);
  const [opacity, setOpacity] = useState(0.94);
  const [borderWidth, setBorderWidth] = useState(2);
  const [accentColor, setAccentColor] = useState('#3F7A5C');
  const [baseColor, setBaseColor] = useState('#C96442');
  const [exportSize, setExportSize] = useState(3000);
  const [includeBackdrop, setIncludeBackdrop] = useState(false);
  const [copiedSvg, setCopiedSvg] = useState(false);

  const applyTemplate = (tpl) => {
    setActivePreset(tpl.id);
    setStyle(tpl.style);
    setBgStyle(tpl.bgStyle);
    setWidth(tpl.width);
    setHeight(tpl.height);
    setRadius(tpl.radius);
    setOpacity(tpl.opacity);
    setBorderWidth(tpl.borderWidth);
    setAccentColor(tpl.accentColor);
    setBaseColor(tpl.baseColor);
  };

  const resetGeometry = () => {
    setWidth(600);
    setHeight(400);
    setRadius(32);
    setOpacity(0.9);
    setBorderWidth(2);
    setActivePreset('');
  };

  const drawAsset = useCallback(
    (ctx, canvasW, canvasH, exportMode = false) => {
      const unit = Math.min(canvasW, canvasH);
      const scale = unit / 1000;
      ctx.clearRect(0, 0, canvasW, canvasH);

      // 1. Scene backdrop
      const shouldDrawBackdrop =
        (!exportMode && bgStyle !== 'transparent') ||
        (exportMode && includeBackdrop && bgStyle !== 'transparent');

      if (shouldDrawBackdrop) {
        ctx.save();
        if (bgStyle === 'solid') {
          ctx.fillStyle = '#16130F';
          ctx.fillRect(0, 0, canvasW, canvasH);
        } else if (bgStyle === 'daylight') {
          ctx.fillStyle = '#FAF9F6';
          ctx.fillRect(0, 0, canvasW, canvasH);
          const wash = (x, y, r, color) => {
            const g = ctx.createRadialGradient(x, y, 0, x, y, r);
            g.addColorStop(0, color);
            g.addColorStop(1, 'rgba(250,249,246,0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, canvasW, canvasH);
          };
          wash(canvasW * 0.18, canvasH * 0.16, unit * 0.72, '#F7DFD3');
          wash(canvasW * 0.85, canvasH * 0.3, unit * 0.7, '#DCEBE1');
          wash(canvasW * 0.52, canvasH * 0.92, unit * 0.65, '#F3ECD9');
        } else {
          const grad = ctx.createLinearGradient(0, 0, canvasW, canvasH);
          grad.addColorStop(0, baseColor);
          grad.addColorStop(1, '#E3B65B');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, canvasW, canvasH);

          const drawBlob = (x, y, r, color) => {
            ctx.save();
            const g = ctx.createRadialGradient(x, y, 0, x, y, r);
            g.addColorStop(0, color);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.globalAlpha = 0.45;
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          };
          drawBlob(canvasW * 0.22, canvasH * 0.22, 340 * scale, '#F7DFD3');
          drawBlob(canvasW * 0.78, canvasH * 0.18, 300 * scale, '#DCEBE1');
        }
        ctx.restore();
      }

      // 2. Container geometry
      const cw = Math.min(width, 940) * scale;
      const ch = Math.min(height, 940) * scale;
      const cx = (canvasW - cw) / 2;
      const cy = (canvasH - ch) / 2;
      const cr = Math.min(radius * scale, cw / 2, ch / 2);
      const bw = borderWidth * scale;

      const defineRounded = (c, x = cx, y = cy, w = cw, h = ch, r = cr) => {
        c.beginPath();
        c.moveTo(x + r, y);
        c.lineTo(x + w - r, y);
        c.quadraticCurveTo(x + w, y, x + w, y + r);
        c.lineTo(x + w, y + h - r);
        c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        c.lineTo(x + r, y + h);
        c.quadraticCurveTo(x, y + h, x, y + h - r);
        c.lineTo(x, y + r);
        c.quadraticCurveTo(x, y, x + r, y);
        c.closePath();
      };

      // 3. Render active container style
      ctx.save();

      if (style === 'frosty') {
        ctx.shadowColor = 'rgba(22, 19, 15, 0.24)';
        ctx.shadowBlur = 42 * scale;
        ctx.shadowOffsetY = 20 * scale;

        defineRounded(ctx);
        ctx.fillStyle = hexToRgba(accentColor, opacity);
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = hexToRgba(
          accentColor,
          Math.min(1, opacity * 2.4 + 0.18),
        );
        ctx.lineWidth = bw;
        ctx.stroke();
      } else if (style === 'studio') {
        ctx.shadowColor = 'rgba(22, 19, 15, 0.14)';
        ctx.shadowBlur = 46 * scale;
        ctx.shadowOffsetY = 22 * scale;

        defineRounded(ctx);
        ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = hexToRgba(accentColor, 0.35);
        ctx.lineWidth = bw;
        ctx.stroke();

        // Inner hairline accent frame
        const inset = 14 * scale;
        if (cw > inset * 3 && ch > inset * 3) {
          defineRounded(
            ctx,
            cx + inset,
            cy + inset,
            cw - inset * 2,
            ch - inset * 2,
            Math.max(0, cr - 10 * scale),
          );
          ctx.strokeStyle = hexToRgba(accentColor, 0.18);
          ctx.lineWidth = 1 * scale;
          ctx.stroke();
        }
      } else if (style === 'neural') {
        defineRounded(ctx);
        ctx.fillStyle = `rgba(22, 19, 15, ${Math.max(0.25, opacity)})`;
        ctx.fill();

        ctx.strokeStyle = hexToRgba(accentColor, 0.45);
        ctx.lineWidth = Math.max(1, bw * 0.6);
        ctx.stroke();

        // Crisp glowing corner brackets
        ctx.shadowBlur = 14 * scale;
        ctx.shadowColor = accentColor;
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = bw + 1 * scale;
        ctx.lineCap = 'round';
        const s = 34 * scale;
        ctx.beginPath();
        ctx.moveTo(cx, cy + s);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + s, cy);

        ctx.moveTo(cx + cw - s, cy);
        ctx.lineTo(cx + cw, cy);
        ctx.lineTo(cx + cw, cy + s);

        ctx.moveTo(cx, cy + ch - s);
        ctx.lineTo(cx, cy + ch);
        ctx.lineTo(cx + s, cy + ch);

        ctx.moveTo(cx + cw - s, cy + ch);
        ctx.lineTo(cx + cw, cy + ch);
        ctx.lineTo(cx + cw, cy + ch - s);
        ctx.stroke();
      } else if (style === 'cyber') {
        ctx.fillStyle = hexToRgba(accentColor, opacity * 0.35);
        defineRounded(ctx);
        ctx.fill();

        ctx.strokeStyle = accentColor;
        ctx.lineWidth = bw + 1 * scale;
        ctx.setLineDash([36 * scale, 18 * scale]);
        ctx.stroke();

        ctx.lineWidth = 1 * scale;
        ctx.strokeStyle = hexToRgba(accentColor, 0.5);
        ctx.setLineDash([]);
        defineRounded(
          ctx,
          cx - 12 * scale,
          cy - 12 * scale,
          cw + 24 * scale,
          ch + 24 * scale,
          cr + 4 * scale,
        );
        ctx.stroke();
      } else if (style === 'void') {
        ctx.fillStyle = `rgba(22, 19, 15, ${Math.max(0.2, opacity)})`;
        defineRounded(ctx);
        ctx.fill();

        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = hexToRgba(accentColor, 0.36 - i * 0.08);
          ctx.lineWidth = Math.max(1, bw * 0.6);
          defineRounded(
            ctx,
            cx - i * 8 * scale,
            cy - i * 8 * scale,
            cw + i * 16 * scale,
            ch + i * 16 * scale,
            cr + i * 4 * scale,
          );
          ctx.stroke();
        }
      } else if (style === 'blade') {
        const cut = Math.min(radius * scale, cw / 3, ch / 3);
        ctx.beginPath();
        ctx.moveTo(cx + cut, cy);
        ctx.lineTo(cx + cw - cut, cy);
        ctx.lineTo(cx + cw, cy + cut);
        ctx.lineTo(cx + cw, cy + ch - cut);
        ctx.lineTo(cx + cw - cut, cy + ch);
        ctx.lineTo(cx + cut, cy + ch);
        ctx.lineTo(cx, cy + ch - cut);
        ctx.lineTo(cx, cy + cut);
        ctx.closePath();

        ctx.fillStyle = `rgba(22, 19, 15, ${opacity})`;
        ctx.fill();

        ctx.strokeStyle = accentColor;
        ctx.lineWidth = bw;
        ctx.stroke();

        // Diagonal hatch accents
        ctx.save();
        ctx.fillStyle = accentColor;
        ctx.font = `700 ${12 * scale}px "IBM Plex Mono", ui-monospace, monospace`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const slashCount = Math.max(4, Math.floor((cw - cut * 2) / (10 * scale)));
        const slashes = '/'.repeat(slashCount);

        ctx.globalAlpha = 0.5;
        ctx.fillText(slashes, cx + cut + 4 * scale, cy + 4 * scale);
        ctx.fillText(slashes, cx + cut + 4 * scale, cy + ch - 16 * scale);
        ctx.restore();
      }

      ctx.restore();
    },
    [
      style,
      bgStyle,
      width,
      height,
      radius,
      opacity,
      borderWidth,
      accentColor,
      baseColor,
      includeBackdrop,
    ],
  );

  useEffect(() => {
    const render = () => {
      const canvas = canvasRef.current;
      const frame = frameRef.current;
      if (!canvas || !frame) return;
      const rect = frame.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawAsset(ctx, rect.width, rect.height, false);
    };

    render();
    window.addEventListener('resize', render);
    return () => window.removeEventListener('resize', render);
  }, [drawAsset]);

  const svgMarkup = useMemo(
    () =>
      buildSvgMarkup({
        style,
        width,
        height,
        radius,
        opacity,
        borderWidth,
        accentColor,
        bgStyle,
        baseColor,
        includeBackdrop,
      }),
    [
      style,
      width,
      height,
      radius,
      opacity,
      borderWidth,
      accentColor,
      bgStyle,
      baseColor,
      includeBackdrop,
    ],
  );

  const handleDownloadPng = () => {
    const offscreen = document.createElement('canvas');
    const ctx = offscreen.getContext('2d');
    offscreen.width = exportSize;
    offscreen.height = exportSize;

    drawAsset(ctx, exportSize, exportSize, true);

    const link = document.createElement('a');
    link.download = `asset-${style}-${exportSize}px.png`;
    link.href = offscreen.toDataURL('image/png', 1.0);
    link.click();

    addToast({
      title: 'PNG exported',
      message: `Saved ${exportSize}×${exportSize}px ${includeBackdrop ? 'framed' : 'transparent'} PNG.`,
      duration: 2400,
    });
  };

  const handleDownloadSvg = () => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `asset-${style}.svg`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);

    addToast({
      title: 'SVG exported',
      message: 'Clean vector SVG file downloaded.',
      duration: 2400,
    });
  };

  const handleCopySvg = () => {
    navigator.clipboard.writeText(svgMarkup).then(() => {
      setCopiedSvg(true);
      setTimeout(() => setCopiedSvg(false), 1800);
      addToast({
        title: 'SVG copied',
        message: 'Vector markup copied to your clipboard.',
        duration: 2000,
      });
    });
  };

  const divisor = gcd(width, height);
  const ratioLabel = `${Math.round(width / divisor)}:${Math.round(height / divisor)}`;

  return (
    <StudioSurface>
      <Seo
        title="Asset Constructor | Fezcodex"
        description="Construct high-fidelity digital UI containers, glass cards, and graphic frames with PNG and SVG export."
        keywords={[
          'asset creator',
          'ui design',
          'glassmorphism',
          'container generator',
          'svg export',
          'fezcodex',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DESIGN · UI ASSETS</p>
            <h1 className="std-title">Asset constructor</h1>
            <p className="std-intro">
              Build reusable glass panels, Studio cards, and graphic container
              frames on a live stage. Export as high-resolution transparent PNGs
              or clean vector SVGs.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleDownloadSvg}
            >
              <FileSvgIcon weight="bold" size={17} aria-hidden="true" />
              Export SVG
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={handleDownloadPng}
            >
              <FilePngIcon weight="bold" size={17} aria-hidden="true" />
              Export PNG
            </button>
          </div>
        </header>

        <div className="sapp-grid-sidebar">
          {/* Clean Studio Sidebar */}
          <aside className="sapp-stack" aria-label="Asset controls">
            <section className="sapp-card" aria-labelledby="ac-templates-title">
              <h2 id="ac-templates-title">Templates</h2>
              <div className="ac-presets">
                {PRESET_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className="ac-preset-btn"
                    aria-pressed={activePreset === tpl.id}
                    onClick={() => applyTemplate(tpl)}
                  >
                    <span className="ac-preset-name">{tpl.name}</span>
                    <span className="ac-preset-sub">{tpl.sub}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="ac-style-title">
              <h2 id="ac-style-title">Style & colors</h2>

              <div className="ac-section">
                <span className="sapp-label">Container style</span>
                <div className="ac-style-pills">
                  {CONTAINER_STYLES.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className="sapp-pill"
                      aria-pressed={style === opt.value}
                      onClick={() => {
                        setStyle(opt.value);
                        setActivePreset('');
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ac-section">
                <span className="sapp-label">Accent color</span>
                <div className="ac-color-row">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => {
                      setAccentColor(e.target.value);
                      setActivePreset('');
                    }}
                    className="ac-color-input"
                    aria-label="Pick custom accent color"
                  />
                  {ACCENT_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      className="ac-swatch"
                      style={{ background: sw.hex }}
                      title={sw.name}
                      aria-label={`Accent ${sw.name}`}
                      aria-pressed={
                        accentColor.toUpperCase() === sw.hex.toUpperCase()
                      }
                      onClick={() => {
                        setAccentColor(sw.hex);
                        setActivePreset('');
                      }}
                    />
                  ))}
                </div>
              </div>

              {bgStyle === 'gradient' && (
                <div className="ac-section">
                  <span className="sapp-label">Color wash base</span>
                  <div className="ac-color-row">
                    <input
                      type="color"
                      value={baseColor}
                      onChange={(e) => setBaseColor(e.target.value)}
                      className="ac-color-input"
                      aria-label="Pick color wash base"
                    />
                    {BASE_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        className="ac-swatch"
                        style={{ background: sw.hex }}
                        title={sw.name}
                        aria-label={`Wash ${sw.name}`}
                        aria-pressed={
                          baseColor.toUpperCase() === sw.hex.toUpperCase()
                        }
                        onClick={() => setBaseColor(sw.hex)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </section>

            <section className="sapp-card" aria-labelledby="ac-geo-title">
              <div className="sapp-card-head">
                <h2 id="ac-geo-title">Geometry</h2>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={resetGeometry}
                >
                  <ArrowCounterClockwiseIcon
                    weight="bold"
                    size={13}
                    aria-hidden="true"
                  />
                  Reset
                </button>
              </div>

              <div className="ac-slider-block">
                <div className="ac-slider-head">
                  <label htmlFor="ac-width">Width</label>
                  <span className="ac-slider-val">{width} px</span>
                </div>
                <input
                  id="ac-width"
                  type="range"
                  min={120}
                  max={920}
                  step={10}
                  value={width}
                  onChange={(e) => {
                    setWidth(Number(e.target.value));
                    setActivePreset('');
                  }}
                  className="sapp-range"
                />
              </div>

              <div className="ac-slider-block">
                <div className="ac-slider-head">
                  <label htmlFor="ac-height">Height</label>
                  <span className="ac-slider-val">{height} px</span>
                </div>
                <input
                  id="ac-height"
                  type="range"
                  min={120}
                  max={920}
                  step={10}
                  value={height}
                  onChange={(e) => {
                    setHeight(Number(e.target.value));
                    setActivePreset('');
                  }}
                  className="sapp-range"
                />
              </div>

              <div className="ac-slider-block">
                <div className="ac-slider-head">
                  <label htmlFor="ac-radius">Corner radius</label>
                  <span className="ac-slider-val">{radius} px</span>
                </div>
                <input
                  id="ac-radius"
                  type="range"
                  min={0}
                  max={200}
                  step={2}
                  value={radius}
                  onChange={(e) => {
                    setRadius(Number(e.target.value));
                    setActivePreset('');
                  }}
                  className="sapp-range"
                />
              </div>

              <div className="ac-slider-block">
                <div className="ac-slider-head">
                  <label htmlFor="ac-opacity">Surface opacity</label>
                  <span className="ac-slider-val">
                    {Math.round(opacity * 100)}%
                  </span>
                </div>
                <input
                  id="ac-opacity"
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.01}
                  value={opacity}
                  onChange={(e) => {
                    setOpacity(Number(e.target.value));
                    setActivePreset('');
                  }}
                  className="sapp-range"
                />
              </div>

              <div className="ac-slider-block">
                <div className="ac-slider-head">
                  <label htmlFor="ac-border">Border stroke</label>
                  <span className="ac-slider-val">{borderWidth} px</span>
                </div>
                <input
                  id="ac-border"
                  type="range"
                  min={1}
                  max={8}
                  step={0.5}
                  value={borderWidth}
                  onChange={(e) => {
                    setBorderWidth(Number(e.target.value));
                    setActivePreset('');
                  }}
                  className="sapp-range"
                />
              </div>
            </section>
          </aside>

          {/* Live Preview Stage */}
          <div className="sapp-stack ac-stage-col">
            <section
              className="sapp-stage std-flow"
              aria-labelledby="ac-stage-title"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="ac-stage-title" className="sapp-sr">
                Live asset preview
              </h2>

              <div className="ac-stage-bar">
                <div
                  className="sapp-tabs"
                  role="group"
                  aria-label="Preview backdrop"
                >
                  {BG_STYLES.map((bg) => (
                    <button
                      key={bg.value}
                      type="button"
                      className="sapp-tab"
                      aria-pressed={bgStyle === bg.value}
                      onClick={() => setBgStyle(bg.value)}
                    >
                      {bg.label}
                    </button>
                  ))}
                </div>
                <span className="sapp-chip sapp-chip-neutral">
                  {width} × {height} · {ratioLabel}
                </span>
              </div>

              <div className="ac-canvas-shell">
                <div
                  ref={frameRef}
                  className={`ac-canvas-frame${bgStyle === 'transparent' ? ' is-checker' : ''}`}
                >
                  <canvas
                    ref={canvasRef}
                    className="ac-canvas"
                    aria-label={`Live preview of ${style} container asset`}
                  />
                </div>
              </div>

              <div className="ac-stage-foot">
                <div
                  className="sapp-tabs"
                  role="group"
                  aria-label="PNG resolution"
                >
                  {EXPORT_SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className="sapp-tab"
                      aria-pressed={exportSize === sz}
                      onClick={() => setExportSize(sz)}
                    >
                      {sz}px
                    </button>
                  ))}
                </div>

                <div className="ac-export-actions">
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={handleCopySvg}
                  >
                    {copiedSvg ? (
                      <>
                        <CheckIcon weight="bold" size={16} aria-hidden="true" />
                        Copied SVG
                      </>
                    ) : (
                      <>
                        <CopySimpleIcon
                          weight="bold"
                          size={16}
                          aria-hidden="true"
                        />
                        Copy SVG
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={handleDownloadSvg}
                  >
                    <DownloadSimpleIcon
                      weight="bold"
                      size={16}
                      aria-hidden="true"
                    />
                    SVG
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-main"
                    onClick={handleDownloadPng}
                  >
                    <DownloadSimpleIcon
                      weight="bold"
                      size={16}
                      aria-hidden="true"
                    />
                    PNG ({exportSize}px)
                  </button>
                </div>
              </div>
            </section>

            {/* Export Options & Specs */}
            <section className="sapp-card" aria-labelledby="ac-export-title">
              <div className="sapp-card-head">
                <h2 id="ac-export-title">Export specs</h2>
                <span className="sapp-chip sapp-chip-sage">
                  {includeBackdrop ? 'With backdrop' : 'Transparent background'}
                </span>
              </div>

              <dl className="sapp-stats">
                <div>
                  <dt>Canvas size</dt>
                  <dd>{exportSize}px</dd>
                </div>
                <div>
                  <dt>Container</dt>
                  <dd>
                    {width}×{height}
                  </dd>
                </div>
                <div>
                  <dt>Corner radius</dt>
                  <dd>{radius}px</dd>
                </div>
                <div>
                  <dt>Formats</dt>
                  <dd>PNG & SVG</dd>
                </div>
              </dl>

              <button
                type="button"
                className="sapp-toggle"
                aria-pressed={includeBackdrop}
                onClick={() => setIncludeBackdrop((v) => !v)}
              >
                <span>Include preview backdrop in exported PNG & SVG</span>
                <span className="sapp-switch" aria-hidden="true" />
              </button>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default AssetConstructorPage;

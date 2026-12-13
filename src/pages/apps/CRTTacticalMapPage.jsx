import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  PencilSimpleIcon,
  MinusIcon,
  TextTIcon,
  EraserIcon,
  TrashIcon,
  CameraIcon,
  CrosshairIcon,
  ShuffleIcon,
  ArrowUUpLeftIcon,
  ArrowUUpRightIcon,
  MonitorIcon,
  FlameIcon,
  SunIcon,
  XIcon,
  CheckIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import { useAnimation } from '../../context/AnimationContext';
import '../../styles/StudioApp.css';
import './CRTTacticalMap.css';

// ---------------------------------------------------------------------------
// CRT Tactical Map — Studio (Daylight) edition.
// Fixed 800×600 logical coordinate space keeps drawings, presets, waypoints,
// hit-testing, and 2× PNG snapshot exports crisp across every viewport size.
// ---------------------------------------------------------------------------

const LOGICAL_W = 800;
const LOGICAL_H = 600;
const MAX_HISTORY = 40;

const SCREEN_MODES = {
  phosphor: {
    id: 'phosphor',
    label: 'Phosphor',
    bg: '#040b06',
    grid: 'rgba(0, 255, 65, 0.13)',
    gridMajor: 'rgba(0, 255, 65, 0.24)',
    gridText: 'rgba(0, 255, 65, 0.48)',
    radarColor: 'rgba(0, 255, 65, 0.18)',
    radarRing: 'rgba(0, 255, 65, 0.12)',
    routeColor: 'rgba(0, 255, 65, 0.55)',
    vignette: 'rgba(0, 0, 0, 0.52)',
    isLight: false,
    palette: {
      primary: { name: 'P-Green', hex: '#00FF41' },
      secondary: { name: 'Amber', hex: '#FFB000' },
      accent: { name: 'Cyan', hex: '#00F3FF' },
      alert: { name: 'Alert', hex: '#FF4545' },
      neutral: { name: 'White', hex: '#E8FFF0' },
    },
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    bg: '#100902',
    grid: 'rgba(255, 176, 0, 0.14)',
    gridMajor: 'rgba(255, 176, 0, 0.26)',
    gridText: 'rgba(255, 190, 64, 0.52)',
    radarColor: 'rgba(255, 176, 0, 0.2)',
    radarRing: 'rgba(255, 176, 0, 0.14)',
    routeColor: 'rgba(255, 192, 68, 0.58)',
    vignette: 'rgba(8, 3, 0, 0.56)',
    isLight: false,
    palette: {
      primary: { name: 'Amber', hex: '#FFB000' },
      secondary: { name: 'Gold', hex: '#FFE08A' },
      accent: { name: 'Copper', hex: '#FF7033' },
      alert: { name: 'Crimson', hex: '#FF3B30' },
      neutral: { name: 'Ivory', hex: '#FFF4DA' },
    },
  },
  daylight: {
    id: 'daylight',
    label: 'Daylight',
    bg: '#f6f3ea',
    grid: 'rgba(43, 97, 71, 0.12)',
    gridMajor: 'rgba(43, 97, 71, 0.24)',
    gridText: 'rgba(22, 19, 15, 0.45)',
    radarColor: 'rgba(63, 122, 92, 0.14)',
    radarRing: 'rgba(63, 122, 92, 0.16)',
    routeColor: 'rgba(63, 122, 92, 0.65)',
    vignette: 'rgba(22, 19, 15, 0.08)',
    isLight: true,
    palette: {
      primary: { name: 'Sage', hex: '#2B6147' },
      secondary: { name: 'Terra', hex: '#B85A34' },
      accent: { name: 'Cobalt', hex: '#2A5B87' },
      alert: { name: 'Alert', hex: '#B83227' },
      neutral: { name: 'Ink', hex: '#16130F' },
    },
  },
};

const COLOR_KEYS = ['primary', 'secondary', 'accent', 'alert', 'neutral'];

const CALLSIGNS = [
  'ALPHA',
  'BRAVO',
  'DELTA',
  'ECHO',
  'SIERRA',
  'KILO',
  'ORION',
  'VECTOR',
  'NOVA',
  'APEX',
  'VANGUARD',
  'RELAY',
];

const QUICK_LABELS = [
  'LZ-ALPHA',
  'SECTOR 07',
  'RADAR NODE',
  'HOLD LINE',
  'EXTRACTION',
];

function makeRingPoints(cx, cy, rx, ry, segments = 32) {
  const pts = [];
  for (let i = 0; i <= segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    pts.push({
      x: Math.round(cx + Math.cos(a) * rx),
      y: Math.round(cy + Math.sin(a) * ry),
    });
  }
  return pts;
}

const SECTOR_PRESETS = [
  {
    id: 'outpost-delta',
    name: 'Outpost Delta',
    desc: 'Ridge perimeter & LZ beacons',
    sectorLabel: 'SECTOR 04 · OUTPOST DELTA',
    paths: [
      {
        colorKey: 'primary',
        lineWidth: 2,
        points: makeRingPoints(400, 300, 175, 130, 16),
      },
      {
        colorKey: 'primary',
        lineWidth: 1.5,
        points: makeRingPoints(400, 300, 92, 68, 12),
      },
      {
        colorKey: 'secondary',
        lineWidth: 2,
        points: [
          { x: 96, y: 470 },
          { x: 220, y: 390 },
          { x: 320, y: 345 },
        ],
      },
      {
        colorKey: 'accent',
        lineWidth: 1.5,
        points: [
          { x: 488, y: 265 },
          { x: 615, y: 185 },
          { x: 706, y: 138 },
        ],
      },
      {
        colorKey: 'alert',
        lineWidth: 1.5,
        points: [
          { x: 525, y: 400 },
          { x: 645, y: 445 },
          { x: 688, y: 495 },
        ],
      },
    ],
    waypoints: [
      { id: 'od-1', x: 164, y: 425, code: 'WP-01 · ENTRY', colorKey: 'secondary' },
      { id: 'od-2', x: 400, y: 300, code: 'WP-02 · LZ-ALPHA', colorKey: 'primary' },
      { id: 'od-3', x: 604, y: 192, code: 'WP-03 · RELAY', colorKey: 'accent' },
      { id: 'od-4', x: 638, y: 442, code: 'WP-04 · SENTRY', colorKey: 'alert' },
    ],
    texts: [
      {
        id: 'odt-1',
        x: 42,
        y: 54,
        text: 'OUTPOST DELTA // PERIMETER',
        colorKey: 'primary',
        size: 16,
      },
      {
        id: 'odt-2',
        x: 520,
        y: 534,
        text: 'CLEARANCE LEVEL 02',
        colorKey: 'neutral',
        size: 13,
      },
    ],
  },
  {
    id: 'harbor-strait',
    name: 'Harbor Strait',
    desc: 'Coastal contours & sea lanes',
    sectorLabel: 'SECTOR 11 · HARBOR STRAIT',
    paths: [
      {
        colorKey: 'primary',
        lineWidth: 2,
        points: [
          { x: 30, y: 155 },
          { x: 140, y: 145 },
          { x: 245, y: 190 },
          { x: 350, y: 175 },
          { x: 470, y: 215 },
          { x: 600, y: 165 },
          { x: 765, y: 190 },
        ],
      },
      {
        colorKey: 'primary',
        lineWidth: 2,
        points: [
          { x: 30, y: 455 },
          { x: 175, y: 410 },
          { x: 290, y: 430 },
          { x: 410, y: 380 },
          { x: 540, y: 420 },
          { x: 660, y: 375 },
          { x: 765, y: 415 },
        ],
      },
      {
        colorKey: 'accent',
        lineWidth: 2,
        points: [
          { x: 65, y: 310 },
          { x: 245, y: 295 },
          { x: 425, y: 300 },
          { x: 615, y: 275 },
          { x: 745, y: 295 },
        ],
      },
    ],
    waypoints: [
      { id: 'hs-1', x: 135, y: 304, code: 'WP-01 · BUOY-W', colorKey: 'accent' },
      { id: 'hs-2', x: 345, y: 296, code: 'WP-02 · NARROWS', colorKey: 'secondary' },
      { id: 'hs-3', x: 555, y: 282, code: 'WP-03 · PILOT', colorKey: 'primary' },
      { id: 'hs-4', x: 702, y: 292, code: 'WP-04 · DOCK-E', colorKey: 'primary' },
    ],
    texts: [
      {
        id: 'hst-1',
        x: 68,
        y: 88,
        text: 'NORTH HEADLAND',
        colorKey: 'primary',
        size: 15,
      },
      {
        id: 'hst-2',
        x: 470,
        y: 472,
        text: 'SOUTH BREAKWATER',
        colorKey: 'primary',
        size: 15,
      },
      {
        id: 'hst-3',
        x: 256,
        y: 244,
        text: 'DEEP SHIPPING CHANNEL',
        colorKey: 'accent',
        size: 13,
      },
    ],
  },
  {
    id: 'orbital-grid',
    name: 'Orbital Grid',
    desc: 'Concentric orbits & relay nodes',
    sectorLabel: 'SECTOR 09 · ORBITAL RELAY',
    paths: [
      {
        colorKey: 'primary',
        lineWidth: 1.5,
        points: makeRingPoints(400, 300, 72, 72, 24),
      },
      {
        colorKey: 'primary',
        lineWidth: 1.5,
        points: makeRingPoints(400, 300, 155, 155, 32),
      },
      {
        colorKey: 'accent',
        lineWidth: 2,
        points: makeRingPoints(400, 300, 245, 195, 36),
      },
      {
        colorKey: 'secondary',
        lineWidth: 1.5,
        points: [
          { x: 155, y: 300 },
          { x: 645, y: 300 },
        ],
      },
      {
        colorKey: 'secondary',
        lineWidth: 1.5,
        points: [
          { x: 400, y: 105 },
          { x: 400, y: 495 },
        ],
      },
    ],
    waypoints: [
      { id: 'og-1', x: 400, y: 145, code: 'WP-01 · SAT-NORTH', colorKey: 'accent' },
      { id: 'og-2', x: 555, y: 300, code: 'WP-02 · DOCK-HUB', colorKey: 'primary' },
      { id: 'og-3', x: 245, y: 300, code: 'WP-03 · APOAPSIS', colorKey: 'secondary' },
      { id: 'og-4', x: 400, y: 455, code: 'WP-04 · RELAY-K9', colorKey: 'accent' },
    ],
    texts: [
      {
        id: 'ogt-1',
        x: 42,
        y: 52,
        text: 'ORBITAL RELAY GRID // ALT 420 KM',
        colorKey: 'primary',
        size: 15,
      },
      {
        id: 'ogt-2',
        x: 566,
        y: 534,
        text: 'SYNC LOCK 99.4%',
        colorKey: 'secondary',
        size: 13,
      },
    ],
  },
  {
    id: 'blank',
    name: 'Blank Sector',
    desc: 'Fresh grid ready to chart',
    sectorLabel: 'SECTOR 00 · UNCHARTED',
    paths: [],
    waypoints: [],
    texts: [],
  },
];

function resolveColor(colorKey, modeConfig) {
  if (!colorKey) return modeConfig.palette.primary.hex;
  if (modeConfig.palette[colorKey]) return modeConfig.palette[colorKey].hex;
  return colorKey;
}

function formatCoord(x, y) {
  const lon = (x / 10).toFixed(1);
  const lat = (y / 10).toFixed(1);
  return `${lon}°E · ${lat}°N`;
}

function getDistanceToSegment(px, py, x1, y1, x2, y2) {
  const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
}

function clonePreset(preset) {
  return {
    paths: preset.paths.map((p) => ({
      ...p,
      points: p.points.map((pt) => ({ ...pt })),
    })),
    waypoints: preset.waypoints.map((w) => ({ ...w })),
    texts: preset.texts.map((t) => ({ ...t })),
    sectorName: preset.sectorLabel,
  };
}

function generateRandomWaypoints(count = 5) {
  const marginX = 92;
  const marginY = 82;
  const minDist = 115;
  const colorChoices = ['primary', 'secondary', 'accent', 'alert'];
  const shuffledCalls = [...CALLSIGNS].sort(() => Math.random() - 0.5);
  const generated = [];

  for (let i = 0; i < count; i += 1) {
    let x = marginX + Math.random() * (LOGICAL_W - marginX * 2);
    let y = marginY + Math.random() * (LOGICAL_H - marginY * 2);

    for (let attempt = 0; attempt < 28; attempt += 1) {
      const cx = marginX + Math.random() * (LOGICAL_W - marginX * 2);
      const cy = marginY + Math.random() * (LOGICAL_H - marginY * 2);
      const tooClose = generated.some(
        (existing) => Math.hypot(existing.x - cx, existing.y - cy) < minDist,
      );
      if (!tooClose) {
        x = cx;
        y = cy;
        break;
      }
    }

    const num = String(i + 1).padStart(2, '0');
    generated.push({
      id: `wp-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      x: Math.round(x),
      y: Math.round(y),
      code: `WP-${num} · ${shuffledCalls[i % shuffledCalls.length]}`,
      colorKey: colorChoices[i % colorChoices.length],
    });
  }

  // Order left-to-right so connected routes flow cleanly across the sector
  generated.sort((a, b) => a.x - b.x);
  return generated.map((wp, idx) => ({
    ...wp,
    code: `WP-${String(idx + 1).padStart(2, '0')} · ${wp.code.split(' · ')[1]}`,
  }));
}

function renderTacticalScene(ctx, options) {
  const {
    modeConfig,
    paths,
    currentPath,
    waypoints,
    texts,
    showGrid,
    showRadar,
    radarAngle,
    connectWaypoints,
    hoverPos,
    tool,
    activeColorKey,
    scanlineIntensity,
    bakeScanlines = false,
    bakeVignette = false,
    exportStamp = null,
  } = options;

  ctx.save();
  ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

  // 1. Background glass
  ctx.fillStyle = modeConfig.bg;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  // 2. Coordinate grid
  if (showGrid) {
    const gridSize = 50;
    for (let x = 0; x <= LOGICAL_W; x += gridSize) {
      ctx.beginPath();
      ctx.strokeStyle = x % 100 === 0 ? modeConfig.gridMajor : modeConfig.grid;
      ctx.lineWidth = x % 100 === 0 ? 1 : 0.75;
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, LOGICAL_H);
      ctx.stroke();
    }
    for (let y = 0; y <= LOGICAL_H; y += gridSize) {
      ctx.beginPath();
      ctx.strokeStyle = y % 100 === 0 ? modeConfig.gridMajor : modeConfig.grid;
      ctx.lineWidth = y % 100 === 0 ? 1 : 0.75;
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(LOGICAL_W, y + 0.5);
      ctx.stroke();
    }

    // Center crosshair ticks
    ctx.strokeStyle = modeConfig.gridMajor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(LOGICAL_W / 2 - 14, LOGICAL_H / 2);
    ctx.lineTo(LOGICAL_W / 2 + 14, LOGICAL_H / 2);
    ctx.moveTo(LOGICAL_W / 2, LOGICAL_H / 2 - 14);
    ctx.lineTo(LOGICAL_W / 2, LOGICAL_H / 2 + 14);
    ctx.stroke();

    // Coordinate labels
    ctx.fillStyle = modeConfig.gridText;
    ctx.font = '600 10px "IBM Plex Mono", "Courier New", monospace';
    ctx.textBaseline = 'top';
    for (let x = 100; x < LOGICAL_W; x += 100) {
      ctx.fillText(`${(x / 10).toFixed(0)}°E`, x + 5, 8);
    }
    for (let y = 100; y < LOGICAL_H; y += 100) {
      ctx.fillText(`${(y / 10).toFixed(0)}°N`, 8, y + 5);
    }
  }

  // 3. Radar sweep & range rings
  if (showRadar) {
    const cx = LOGICAL_W / 2;
    const cy = LOGICAL_H / 2;
    const maxR = 260;

    ctx.save();
    ctx.strokeStyle = modeConfig.radarRing;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    [95, 180, 260].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Rotating sweep wedge
    const sweepSpan = 0.42;
    const steps = 10;
    for (let s = 0; s < steps; s += 1) {
      const a0 = radarAngle - (sweepSpan * (s + 1)) / steps;
      const a1 = radarAngle - (sweepSpan * s) / steps;
      const alpha = (1 - s / steps) * 0.22;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, a0, a1);
      ctx.closePath();
      ctx.fillStyle = modeConfig.radarColor;
      ctx.globalAlpha = alpha * 3.2;
      ctx.fill();
    }

    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = resolveColor('primary', modeConfig);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(
      cx + Math.cos(radarAngle) * maxR,
      cy + Math.sin(radarAngle) * maxR,
    );
    ctx.stroke();
    ctx.restore();
  }

  // 4. Stepped vector paths
  const drawPath = (el) => {
    if (!el.points || el.points.length < 2) return;
    const strokeHex = resolveColor(el.colorKey || el.color, modeConfig);

    ctx.save();
    ctx.strokeStyle = strokeHex;
    ctx.lineWidth = el.lineWidth || 1.5;
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';

    const trace = () => {
      ctx.beginPath();
      el.points.forEach((p, i) => {
        const sx = Math.floor(p.x) + 0.5;
        const sy = Math.floor(p.y) + 0.5;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
    };

    if (modeConfig.isLight) {
      // Crisp architectural ink + soft tinted halo for Daylight mode
      ctx.shadowBlur = 4;
      ctx.shadowColor = strokeHex;
      ctx.globalAlpha = 0.22;
      trace();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 0.96;
      trace();
    } else {
      // Authentic 3-pass CRT phosphor bloom
      ctx.shadowBlur = 13;
      ctx.shadowColor = strokeHex;
      ctx.globalAlpha = 0.36;
      trace();

      ctx.shadowBlur = 5;
      ctx.globalAlpha = 0.72;
      trace();

      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      trace();
    }
    ctx.restore();
  };

  paths.forEach(drawPath);
  if (currentPath) drawPath(currentPath);

  // 5. Optional waypoint connecting route
  if (connectWaypoints && waypoints.length > 1) {
    ctx.save();
    ctx.strokeStyle = modeConfig.routeColor;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    waypoints.forEach((wp, idx) => {
      if (idx === 0) ctx.moveTo(wp.x, wp.y);
      else ctx.lineTo(wp.x, wp.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Leg distance readouts at midpoints
    ctx.font = '600 10px "IBM Plex Mono", "Courier New", monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    for (let i = 0; i < waypoints.length - 1; i += 1) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      const distKm = (Math.hypot(b.x - a.x, b.y - a.y) * 0.14).toFixed(1);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const tag = `${distKm} KM`;
      const tw = ctx.measureText(tag).width + 10;
      ctx.fillStyle = modeConfig.bg;
      ctx.globalAlpha = 0.88;
      ctx.fillRect(mx - tw / 2, my - 8, tw, 16);
      ctx.globalAlpha = 1;
      ctx.fillStyle = modeConfig.gridText;
      ctx.fillText(tag, mx, my);
    }
    ctx.restore();
  }

  // 6. Tactical waypoint markers
  waypoints.forEach((wp) => {
    const hex = resolveColor(wp.colorKey, modeConfig);
    ctx.save();
    ctx.strokeStyle = hex;
    ctx.fillStyle = hex;

    if (!modeConfig.isLight) {
      ctx.shadowBlur = 10;
      ctx.shadowColor = hex;
    }

    // Outer target diamond
    const r = 11;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(wp.x, wp.y - r);
    ctx.lineTo(wp.x + r, wp.y);
    ctx.lineTo(wp.x, wp.y + r);
    ctx.lineTo(wp.x - r, wp.y);
    ctx.closePath();
    ctx.stroke();

    // Crosshair ticks
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(wp.x - 16, wp.y);
    ctx.lineTo(wp.x - 7, wp.y);
    ctx.moveTo(wp.x + 7, wp.y);
    ctx.lineTo(wp.x + 16, wp.y);
    ctx.moveTo(wp.x, wp.y - 16);
    ctx.lineTo(wp.x, wp.y - 7);
    ctx.moveTo(wp.x, wp.y + 7);
    ctx.lineTo(wp.x, wp.y + 16);
    ctx.stroke();

    // Center beacon dot
    ctx.beginPath();
    ctx.arc(wp.x, wp.y, 3, 0, Math.PI * 2);
    ctx.fill();

    // Callsign + coordinate badge
    ctx.shadowBlur = 0;
    const labelX = wp.x > LOGICAL_W - 150 ? wp.x - 18 : wp.x + 18;
    const alignRight = wp.x > LOGICAL_W - 150;
    ctx.textAlign = alignRight ? 'right' : 'left';
    ctx.textBaseline = 'top';

    ctx.font = '700 11px "IBM Plex Mono", "Courier New", monospace';
    const titleW = ctx.measureText(wp.code).width;
    const coordStr = formatCoord(wp.x, wp.y);
    ctx.font = '500 9.5px "IBM Plex Mono", "Courier New", monospace';
    const coordW = ctx.measureText(coordStr).width;
    const boxW = Math.max(titleW, coordW) + 12;
    const boxX = alignRight ? labelX - boxW + 4 : labelX - 4;
    const boxY = wp.y - 15;

    ctx.fillStyle = modeConfig.bg;
    ctx.globalAlpha = modeConfig.isLight ? 0.9 : 0.82;
    ctx.fillRect(boxX, boxY, boxW, 29);

    ctx.globalAlpha = 1;
    ctx.strokeStyle = hex;
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, 28);

    ctx.fillStyle = hex;
    ctx.font = '700 11px "IBM Plex Mono", "Courier New", monospace';
    ctx.fillText(wp.code, labelX + (alignRight ? -2 : 2), boxY + 4);

    ctx.globalAlpha = 0.72;
    ctx.font = '500 9.5px "IBM Plex Mono", "Courier New", monospace';
    ctx.fillText(coordStr, labelX + (alignRight ? -2 : 2), boxY + 16);
    ctx.restore();
  });

  // 7. Telemetry text labels
  texts.forEach((el) => {
    const hex = resolveColor(el.colorKey || el.color, modeConfig);
    ctx.save();
    ctx.fillStyle = hex;
    ctx.font = `700 ${el.size || 16}px "IBM Plex Mono", "Courier New", monospace`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    if (!modeConfig.isLight) {
      ctx.shadowBlur = 9;
      ctx.shadowColor = hex;
      ctx.fillText(el.text, el.x, el.y);
      ctx.shadowBlur = 0;
    }
    ctx.fillText(el.text, el.x, el.y);
    ctx.restore();
  });

  // 8. Live hover reticle for Waypoint or Eraser tools
  if (hoverPos && !bakeScanlines) {
    ctx.save();
    if (tool === 'waypoint') {
      const hex = resolveColor(activeColorKey, modeConfig);
      ctx.strokeStyle = hex;
      ctx.globalAlpha = 0.55;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(hoverPos.x, hoverPos.y, 13, 0, Math.PI * 2);
      ctx.stroke();
    } else if (tool === 'eraser') {
      ctx.strokeStyle = resolveColor('alert', modeConfig);
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(hoverPos.x, hoverPos.y, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 9. Optional baked scanlines & vignette for PNG Snapshot export
  if (bakeScanlines && scanlineIntensity > 0) {
    ctx.save();
    const alpha = (scanlineIntensity / 100) * (modeConfig.isLight ? 0.14 : 0.34);
    ctx.fillStyle = modeConfig.isLight
      ? `rgba(22, 19, 15, ${alpha})`
      : `rgba(0, 0, 0, ${alpha})`;
    for (let y = 0; y < LOGICAL_H; y += 3) {
      ctx.fillRect(0, y, LOGICAL_W, 1.3);
    }
    ctx.restore();
  }

  if (bakeVignette) {
    ctx.save();
    const grad = ctx.createRadialGradient(
      LOGICAL_W / 2,
      LOGICAL_H / 2,
      LOGICAL_W * 0.28,
      LOGICAL_W / 2,
      LOGICAL_H / 2,
      LOGICAL_W * 0.65,
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, modeConfig.vignette);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    ctx.restore();
  }

  if (exportStamp) {
    ctx.save();
    ctx.font = '600 10px "IBM Plex Mono", "Courier New", monospace';
    ctx.fillStyle = modeConfig.gridText;
    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'right';
    ctx.fillText(exportStamp, LOGICAL_W - 14, LOGICAL_H - 10);
    ctx.restore();
  }

  ctx.restore();
}

const CRTTacticalMapPage = () => {
  const canvasRef = useRef(null);
  const { addToast } = useToast();
  const { reduceMotion } = useAnimation();

  const initialPreset = SECTOR_PRESETS[0];

  const [screenMode, setScreenMode] = useState('phosphor'); // 'phosphor' | 'amber' | 'daylight'
  const [activePresetId, setActivePresetId] = useState(initialPreset.id);
  const [sectorName, setSectorName] = useState(initialPreset.sectorLabel);

  const [tool, setTool] = useState('pen'); // 'pen' | 'line' | 'waypoint' | 'text' | 'eraser'
  const [colorKey, setColorKey] = useState('primary');
  const [lineWidth, setLineWidth] = useState(2);
  const [textSize, setTextSize] = useState(16);

  const [paths, setPaths] = useState(() => clonePreset(initialPreset).paths);
  const [waypoints, setWaypoints] = useState(
    () => clonePreset(initialPreset).waypoints,
  );
  const [texts, setTexts] = useState(() => clonePreset(initialPreset).texts);
  const [currentPath, setCurrentPath] = useState(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Display optics
  const [showGrid, setShowGrid] = useState(true);
  const [showRadar, setShowRadar] = useState(true);
  const [connectWaypoints, setConnectWaypoints] = useState(true);
  const [scanlineIntensity, setScanlineIntensity] = useState(35);
  const [noise, setNoise] = useState(true);

  // Cursor & inline label dialog
  const [cursorCoords, setCursorCoords] = useState(null);
  const [pendingTextPos, setPendingTextPos] = useState(null);
  const [inputText, setInputText] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  // Undo / Redo stacks
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);

  const radarAngleRef = useRef(0.45);
  const eraseSavedHistoryRef = useRef(false);
  const modeConfig = SCREEN_MODES[screenMode];

  const pushHistory = useCallback(
    (snapshot) => {
      setPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), snapshot]);
      setFuture([]);
    },
    [],
  );

  const captureSnapshot = useCallback(
    () => ({
      paths,
      waypoints,
      texts,
      sectorName,
      activePresetId,
    }),
    [paths, waypoints, texts, sectorName, activePresetId],
  );

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setFuture((prevFuture) => [captureSnapshot(), ...prevFuture.slice(0, MAX_HISTORY - 1)]);
      setPaths(previous.paths);
      setWaypoints(previous.waypoints);
      setTexts(previous.texts);
      setSectorName(previous.sectorName);
      setActivePresetId(previous.activePresetId);
      return prevPast.slice(0, -1);
    });
  }, [captureSnapshot]);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setPast((prevPast) => [...prevPast.slice(-(MAX_HISTORY - 1)), captureSnapshot()]);
      setPaths(next.paths);
      setWaypoints(next.waypoints);
      setTexts(next.texts);
      setSectorName(next.sectorName);
      setActivePresetId(next.activePresetId);
      return prevFuture.slice(1);
    });
  }, [captureSnapshot]);

  // Auto-reset two-step Clear confirmation after 3.5s
  useEffect(() => {
    if (!confirmClear) return undefined;
    const timer = window.setTimeout(() => setConfirmClear(false), 3500);
    return () => window.clearTimeout(timer);
  }, [confirmClear]);

  // Render scene helper bound to current state
  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(LOGICAL_W * dpr);
    const targetH = Math.round(LOGICAL_H * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    renderTacticalScene(ctx, {
      modeConfig,
      paths,
      currentPath,
      waypoints,
      texts,
      showGrid,
      showRadar,
      radarAngle: radarAngleRef.current,
      connectWaypoints,
      hoverPos: cursorCoords,
      tool,
      activeColorKey: colorKey,
      scanlineIntensity,
    });
  }, [
    modeConfig,
    paths,
    currentPath,
    waypoints,
    texts,
    showGrid,
    showRadar,
    connectWaypoints,
    cursorCoords,
    tool,
    colorKey,
    scanlineIntensity,
  ]);

  // Animate radar sweep when enabled and motion is allowed; otherwise draw on state updates
  useEffect(() => {
    if (!showRadar || reduceMotion) {
      drawFrame();
      return undefined;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      radarAngleRef.current = (radarAngleRef.current + dt * 0.72) % (Math.PI * 2);
      drawFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [drawFrame, showRadar, reduceMotion]);

  // Keyboard shortcuts (1-5 tools, Undo/Redo, Esc closes label dialog)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && pendingTextPos) {
        setPendingTextPos(null);
        setInputText('');
        return;
      }

      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.key === '1') setTool('pen');
        else if (e.key === '2') setTool('line');
        else if (e.key === '3') setTool('waypoint');
        else if (e.key === '4') setTool('text');
        else if (e.key === '5') setTool('eraser');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingTextPos, handleUndo, handleRedo]);

  const getLogicalCoords = (event) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(
        0,
        Math.min(
          LOGICAL_W,
          ((event.clientX - rect.left) / rect.width) * LOGICAL_W,
        ),
      ),
      y: Math.max(
        0,
        Math.min(
          LOGICAL_H,
          ((event.clientY - rect.top) / rect.height) * LOGICAL_H,
        ),
      ),
    };
  };

  const eraseAt = (x, y) => {
    const canvas = canvasRef.current;
    const ctx = canvas ? canvas.getContext('2d') : null;

    const nextPaths = paths.filter((p) => {
      for (let i = 0; i < p.points.length - 1; i += 1) {
        const dist = getDistanceToSegment(
          x,
          y,
          p.points[i].x,
          p.points[i].y,
          p.points[i + 1].x,
          p.points[i + 1].y,
        );
        if (dist < 12 + (p.lineWidth || 1.5)) return false;
      }
      return true;
    });

    const nextWaypoints = waypoints.filter(
      (wp) => Math.hypot(wp.x - x, wp.y - y) > 18,
    );

    const nextTexts = texts.filter((t) => {
      const size = t.size || 16;
      let w = t.text.length * size * 0.62;
      if (ctx) {
        ctx.save();
        ctx.font = `700 ${size}px "IBM Plex Mono", "Courier New", monospace`;
        w = ctx.measureText(t.text).width;
        ctx.restore();
      }
      const hit =
        x >= t.x - 4 &&
        x <= t.x + w + 6 &&
        y >= t.y - 4 &&
        y <= t.y + size + 6;
      return !hit;
    });

    const changed =
      nextPaths.length !== paths.length ||
      nextWaypoints.length !== waypoints.length ||
      nextTexts.length !== texts.length;

    if (changed) {
      if (!eraseSavedHistoryRef.current) {
        pushHistory(captureSnapshot());
        eraseSavedHistoryRef.current = true;
      }
      setPaths(nextPaths);
      setWaypoints(nextWaypoints);
      setTexts(nextTexts);
    }
  };

  const handlePointerDown = (e) => {
    if (pendingTextPos) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const pos = getLogicalCoords(e);
    setCursorCoords(pos);

    if (tool === 'pen' || tool === 'line') {
      setIsDrawing(true);
      setCurrentPath({
        points: [pos],
        colorKey,
        lineWidth,
        tool,
      });
    } else if (tool === 'waypoint') {
      pushHistory(captureSnapshot());
      const nextNum = waypoints.length + 1;
      const callsign = CALLSIGNS[(nextNum - 1) % CALLSIGNS.length];
      const nextWp = {
        id: `wp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        x: Math.round(pos.x),
        y: Math.round(pos.y),
        code: `WP-${String(nextNum).padStart(2, '0')} · ${callsign}`,
        colorKey,
      };
      setWaypoints((prev) => [...prev, nextWp]);
    } else if (tool === 'text') {
      setPendingTextPos(pos);
      setInputText('');
    } else if (tool === 'eraser') {
      eraseSavedHistoryRef.current = false;
      setIsDrawing(true);
      eraseAt(pos.x, pos.y);
    }
  };

  const handlePointerMove = (e) => {
    const pos = getLogicalCoords(e);
    setCursorCoords(pos);

    if (!isDrawing) return;

    if (tool === 'pen' && currentPath) {
      const last = currentPath.points[currentPath.points.length - 1];
      if (Math.hypot(pos.x - last.x, pos.y - last.y) > 4.5) {
        setCurrentPath((prev) => ({
          ...prev,
          points: [...prev.points, pos],
        }));
      }
    } else if (tool === 'line' && currentPath) {
      setCurrentPath((prev) => ({
        ...prev,
        points: [prev.points[0], pos],
      }));
    } else if (tool === 'eraser') {
      eraseAt(pos.x, pos.y);
    }
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    if (currentPath && currentPath.points.length > 1) {
      pushHistory(captureSnapshot());
      setPaths((prev) => [...prev, currentPath]);
    }
    eraseSavedHistoryRef.current = false;
    setCurrentPath(null);
    setIsDrawing(false);
  };

  const handleTextSubmit = (e) => {
    if (e) e.preventDefault();
    const cleaned = inputText.trim().toUpperCase();
    if (!cleaned || !pendingTextPos) return;
    pushHistory(captureSnapshot());
    setTexts((prev) => [
      ...prev,
      {
        id: `txt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        x: Math.round(pendingTextPos.x),
        y: Math.round(pendingTextPos.y),
        text: cleaned,
        colorKey,
        size: textSize,
      },
    ]);
    setInputText('');
    setPendingTextPos(null);
  };

  const applyPreset = (preset) => {
    pushHistory(captureSnapshot());
    const cloned = clonePreset(preset);
    setPaths(cloned.paths);
    setWaypoints(cloned.waypoints);
    setTexts(cloned.texts);
    setSectorName(cloned.sectorName);
    setActivePresetId(preset.id);
    setConfirmClear(false);
    addToast({
      title: preset.name,
      message:
        preset.id === 'blank'
          ? 'Loaded a clean tactical grid.'
          : `Loaded ${preset.name} sector telemetry.`,
    });
  };

  const handleRandomizeWaypoints = () => {
    pushHistory(captureSnapshot());
    const count = 5 + Math.floor(Math.random() * 2);
    const nextWps = generateRandomWaypoints(count);
    setWaypoints(nextWps);
    addToast({
      title: 'Waypoints randomized',
      message: `Plotted ${nextWps.length} tactical markers across the sector.`,
    });
  };

  const handleClearWaypoints = () => {
    if (waypoints.length === 0) return;
    pushHistory(captureSnapshot());
    setWaypoints([]);
    addToast({
      title: 'Waypoints cleared',
      message: 'Removed all tactical markers while keeping vectors.',
    });
  };

  const handleRemoveSingleWaypoint = (id) => {
    pushHistory(captureSnapshot());
    setWaypoints((prev) => prev.filter((wp) => wp.id !== id));
  };

  const handleClearAll = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    pushHistory(captureSnapshot());
    setPaths([]);
    setWaypoints([]);
    setTexts([]);
    setActivePresetId('blank');
    setSectorName('SECTOR 00 · UNCHARTED');
    setConfirmClear(false);
    addToast({
      title: 'Map cleared',
      message: 'All vectors, waypoints, and labels were removed.',
    });
  };

  const handleExportSnapshot = () => {
    const scale = 2;
    const offscreen = document.createElement('canvas');
    offscreen.width = LOGICAL_W * scale;
    offscreen.height = LOGICAL_H * scale;
    const ctx = offscreen.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    renderTacticalScene(ctx, {
      modeConfig,
      paths,
      currentPath: null,
      waypoints,
      texts,
      showGrid,
      showRadar,
      radarAngle: radarAngleRef.current,
      connectWaypoints,
      hoverPos: null,
      tool,
      activeColorKey: colorKey,
      scanlineIntensity,
      bakeScanlines: true,
      bakeVignette: true,
      exportStamp: `${sectorName} · ${modeConfig.label.toUpperCase()} MODE`,
    });

    const link = document.createElement('a');
    link.download = `crt-tactical-map-${screenMode}-${Date.now()}.png`;
    link.href = offscreen.toDataURL('image/png');
    link.click();
    addToast({
      title: 'PNG snapshot saved',
      message: `Exported 1600×1200 ${modeConfig.label} tactical snapshot.`,
    });
  };

  const hasContent = paths.length > 0 || waypoints.length > 0 || texts.length > 0;
  const scanlineOpacity =
    (scanlineIntensity / 100) * (modeConfig.isLight ? 0.5 : 0.72);

  return (
    <StudioSurface>
      <Seo
        title="CRT Tactical Map | Fezcodex"
        description="Draw glowing retro CRT tactical vectors, plot waypoints, switch Phosphor, Amber, or Daylight screen modes, and export crisp PNG snapshots."
        keywords={[
          'Fezcodex',
          'CRT',
          'tactical map',
          'vector plotter',
          'phosphor',
          'retro display',
          'drawing',
        ]}
      />

      <div className="std-page sapp crt">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">CREATIVE · VECTOR PLOTTER</p>
            <h1 className="std-title">CRT tactical map</h1>
            <p className="std-intro">
              Plot glowing stepped vectors, drop numbered waypoints, and
              annotate sectors on a framed cathode-ray monitor in Phosphor,
              Amber, or Daylight mode.
            </p>
          </div>

          <div className="sapp-head-actions">
            <div
              className="sapp-tabs"
              role="group"
              aria-label="Screen display mode"
            >
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={screenMode === 'phosphor'}
                onClick={() => setScreenMode('phosphor')}
              >
                <MonitorIcon size={15} weight="bold" aria-hidden="true" />
                Phosphor
              </button>
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={screenMode === 'amber'}
                onClick={() => setScreenMode('amber')}
              >
                <FlameIcon size={15} weight="bold" aria-hidden="true" />
                Amber
              </button>
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={screenMode === 'daylight'}
                onClick={() => setScreenMode('daylight')}
              >
                <SunIcon size={15} weight="bold" aria-hidden="true" />
                Daylight
              </button>
            </div>

            <button
              type="button"
              className="sapp-btn-main"
              onClick={handleExportSnapshot}
            >
              <CameraIcon size={16} weight="bold" aria-hidden="true" />
              Snapshot PNG
            </button>
          </div>
        </header>

        <div className="crt-layout">
          {/* — Focal Stage: Studio Colour Field + Framed CRT Instrument Console — */}
          <section
            className="sapp-stage std-flow crt-stage"
            aria-labelledby="crt-stage-heading"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="crt-stage-heading" className="sapp-sr">
              Tactical CRT viewport
            </h2>

            {/* Frosted tool bar */}
            <div className="sapp-glass crt-toolbar">
              <div
                className="sapp-tabs"
                role="group"
                aria-label="Drawing tools"
              >
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={tool === 'pen'}
                  onClick={() => setTool('pen')}
                  title="Vector pen (1)"
                >
                  <PencilSimpleIcon size={15} weight="bold" aria-hidden="true" />
                  Pen
                </button>
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={tool === 'line'}
                  onClick={() => setTool('line')}
                  title="Straight vector line (2)"
                >
                  <MinusIcon size={15} weight="bold" aria-hidden="true" />
                  Line
                </button>
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={tool === 'waypoint'}
                  onClick={() => setTool('waypoint')}
                  title="Drop waypoint marker (3)"
                >
                  <CrosshairIcon size={15} weight="bold" aria-hidden="true" />
                  Waypoint
                </button>
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={tool === 'text'}
                  onClick={() => setTool('text')}
                  title="Place telemetry label (4)"
                >
                  <TextTIcon size={15} weight="bold" aria-hidden="true" />
                  Label
                </button>
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={tool === 'eraser'}
                  onClick={() => setTool('eraser')}
                  title="Erase strokes, waypoints, or labels (5)"
                >
                  <EraserIcon size={15} weight="bold" aria-hidden="true" />
                  Eraser
                </button>
              </div>

              <div className="crt-toolbar-group">
                <button
                  type="button"
                  className="crt-icon-btn"
                  onClick={handleUndo}
                  disabled={past.length === 0}
                  title="Undo (Ctrl/Cmd+Z)"
                  aria-label="Undo"
                >
                  <ArrowUUpLeftIcon size={15} weight="bold" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="crt-icon-btn"
                  onClick={handleRedo}
                  disabled={future.length === 0}
                  title="Redo (Ctrl/Cmd+Shift+Z)"
                  aria-label="Redo"
                >
                  <ArrowUUpRightIcon size={15} weight="bold" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={`crt-icon-btn${confirmClear ? ' is-danger' : ''}`}
                  onClick={handleClearAll}
                  disabled={!hasContent}
                  title="Clear entire tactical map"
                >
                  <TrashIcon size={15} weight="bold" aria-hidden="true" />
                  {confirmClear ? 'Confirm clear?' : 'Clear'}
                </button>
              </div>
            </div>

            {/* Framed CRT Hardware Console */}
            <div className={`crt-console is-${screenMode}`}>
              <div className="crt-console-bar">
                <div className="crt-status-group">
                  <span
                    className={`crt-led is-${screenMode}`}
                    aria-hidden="true"
                  />
                  <span className="crt-sector-tag">{sectorName}</span>
                </div>
                <span className="crt-coords-readout">
                  {cursorCoords
                    ? formatCoord(cursorCoords.x, cursorCoords.y)
                    : '40.0°E · 30.0°N'}
                </span>
              </div>

              <div className={`crt-screen is-${screenMode}`}>
                <canvas
                  ref={canvasRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onPointerLeave={() => {
                    handlePointerUp();
                    setCursorCoords(null);
                  }}
                  className={`crt-canvas is-${tool}`}
                  aria-label="Interactive CRT tactical map canvas"
                />

                {scanlineIntensity > 0 && (
                  <div
                    className="crt-scanlines"
                    style={{ opacity: scanlineOpacity }}
                    aria-hidden="true"
                  />
                )}

                {noise && <div className="crt-noise" aria-hidden="true" />}

                <div className="crt-vignette" aria-hidden="true" />

                {/* Inline Studio Daylight Label Entry Popover */}
                {pendingTextPos && (
                  <div
                    className="crt-label-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="crt-label-title"
                  >
                    <form
                      className="crt-label-dialog"
                      onSubmit={handleTextSubmit}
                    >
                      <div className="crt-label-dialog-head">
                        <h3 id="crt-label-title">Place telemetry label</h3>
                        <span className="sapp-chip sapp-chip-neutral">
                          {formatCoord(pendingTextPos.x, pendingTextPos.y)}
                        </span>
                      </div>

                      <div>
                        <label htmlFor="crt-label-input" className="sapp-label">
                          Sector callout or designation
                        </label>
                        <input
                          id="crt-label-input"
                          type="text"
                          autoFocus
                          maxLength={34}
                          value={inputText}
                          onChange={(e) => setInputText(e.target.value)}
                          className="sapp-input is-mono"
                          placeholder="e.g. LZ-ALPHA"
                        />
                      </div>

                      <div className="crt-tag-row">
                        {QUICK_LABELS.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            className="sapp-pill"
                            onClick={() => setInputText(tag)}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>

                      <div className="crt-label-actions">
                        <button
                          type="button"
                          className="sapp-btn-soft"
                          onClick={() => {
                            setPendingTextPos(null);
                            setInputText('');
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="sapp-btn-main"
                          disabled={!inputText.trim()}
                        >
                          <CheckIcon size={15} weight="bold" aria-hidden="true" />
                          Place label
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>

              <div className="crt-console-foot">
                <div className="crt-foot-metrics">
                  <span>{paths.length} vectors</span>
                  <span>{waypoints.length} waypoints</span>
                  <span>{texts.length} labels</span>
                </div>
                <div className="crt-foot-hints">
                  <span>
                    <kbd className="sapp-kbd">1</kbd>–
                    <kbd className="sapp-kbd">5</kbd> tools
                  </span>
                  <span>
                    <kbd className="sapp-kbd">⌘Z</kbd> undo
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* — Right Instrument Sidebar — */}
          <aside className="sapp-stack" aria-label="Tactical map controls">
            {/* Quick Sector Presets */}
            <section className="sapp-card" aria-labelledby="crt-presets-title">
              <div className="sapp-card-head">
                <h2 id="crt-presets-title">Sector presets</h2>
                <span className="sapp-chip sapp-chip-sage">
                  {SECTOR_PRESETS.find((p) => p.id === activePresetId)?.name ||
                    'Custom'}
                </span>
              </div>

              <div className="crt-preset-grid">
                {SECTOR_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`crt-preset-btn${activePresetId === preset.id ? ' is-active' : ''}`}
                    onClick={() => applyPreset(preset)}
                  >
                    <span className="crt-preset-name">{preset.name}</span>
                    <span className="crt-preset-desc">{preset.desc}</span>
                  </button>
                ))}
              </div>
            </section>

            {/* Waypoints & Markers */}
            <section className="sapp-card" aria-labelledby="crt-wp-title">
              <div className="sapp-card-head">
                <h2 id="crt-wp-title">Waypoints</h2>
                <span
                  className={`sapp-chip ${waypoints.length > 0 ? 'sapp-chip-sage' : 'sapp-chip-neutral'}`}
                >
                  {waypoints.length} active
                </span>
              </div>

              <div className="crt-wp-actions">
                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={handleRandomizeWaypoints}
                >
                  <ShuffleIcon size={15} weight="bold" aria-hidden="true" />
                  Randomize
                </button>
                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={handleClearWaypoints}
                  disabled={waypoints.length === 0}
                >
                  <TrashIcon size={15} weight="bold" aria-hidden="true" />
                  Clear markers
                </button>
              </div>

              <button
                type="button"
                className="sapp-toggle"
                aria-pressed={connectWaypoints}
                onClick={() => setConnectWaypoints((v) => !v)}
              >
                <span>Connect waypoint route</span>
                <span className="sapp-switch" aria-hidden="true" />
              </button>

              {waypoints.length > 0 ? (
                <ul className="crt-wp-list" aria-label="Plotted waypoints">
                  {waypoints.map((wp) => (
                    <li key={wp.id} className="crt-wp-item">
                      <div className="crt-wp-meta">
                        <span
                          className="crt-wp-dot"
                          style={{
                            backgroundColor: resolveColor(
                              wp.colorKey,
                              modeConfig,
                            ),
                          }}
                          aria-hidden="true"
                        />
                        <span className="crt-wp-code">{wp.code}</span>
                      </div>
                      <div className="crt-wp-meta">
                        <span className="crt-wp-coords">
                          {(wp.x / 10).toFixed(0)}°E {(wp.y / 10).toFixed(0)}°N
                        </span>
                        <button
                          type="button"
                          className="crt-wp-del"
                          onClick={() => handleRemoveSingleWaypoint(wp.id)}
                          aria-label={`Remove ${wp.code}`}
                          title={`Remove ${wp.code}`}
                        >
                          <XIcon size={13} weight="bold" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="crt-empty-note">
                  Select <strong>Waypoint</strong> and click the screen to place
                  a marker, or click <strong>Randomize</strong> for an instant
                  recon constellation.
                </p>
              )}
            </section>

            {/* Ink & Vector Style */}
            <section className="sapp-card" aria-labelledby="crt-ink-title">
              <div className="sapp-card-head">
                <h2 id="crt-ink-title">Phosphor &amp; ink</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  {modeConfig.palette[colorKey]?.name}
                </span>
              </div>

              <div
                className="crt-swatch-row"
                role="group"
                aria-label="Vector ink color"
              >
                {COLOR_KEYS.map((key) => {
                  const swatch = modeConfig.palette[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`crt-swatch${colorKey === key ? ' is-active' : ''}`}
                      onClick={() => setColorKey(key)}
                      aria-pressed={colorKey === key}
                      title={swatch.name}
                    >
                      <span
                        className="crt-swatch-dot"
                        style={{ backgroundColor: swatch.hex }}
                        aria-hidden="true"
                      />
                      <span>{swatch.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="crt-slider-block">
                <div className="crt-slider-head">
                  <label htmlFor="crt-line-width">Vector weight</label>
                  <span className="crt-slider-val">{lineWidth.toFixed(1)} px</span>
                </div>
                <input
                  id="crt-line-width"
                  type="range"
                  className="sapp-range"
                  min={1}
                  max={8}
                  step={0.5}
                  value={lineWidth}
                  onChange={(e) => setLineWidth(parseFloat(e.target.value))}
                />
              </div>

              <div className="crt-slider-block">
                <div className="crt-slider-head">
                  <label htmlFor="crt-text-size">Label size</label>
                  <span className="crt-slider-val">{textSize} px</span>
                </div>
                <input
                  id="crt-text-size"
                  type="range"
                  className="sapp-range"
                  min={10}
                  max={36}
                  step={2}
                  value={textSize}
                  onChange={(e) => setTextSize(parseInt(e.target.value, 10))}
                />
              </div>
            </section>

            {/* CRT Display Optics */}
            <section className="sapp-card" aria-labelledby="crt-optics-title">
              <div className="sapp-card-head">
                <h2 id="crt-optics-title">CRT optics</h2>
                <span className="sapp-chip sapp-chip-brass">
                  {modeConfig.label}
                </span>
              </div>

              <div className="crt-slider-block">
                <div className="crt-slider-head">
                  <label htmlFor="crt-scanline-range">Scanline intensity</label>
                  <span className="crt-slider-val">{scanlineIntensity}%</span>
                </div>
                <input
                  id="crt-scanline-range"
                  type="range"
                  className="sapp-range"
                  min={0}
                  max={100}
                  step={5}
                  value={scanlineIntensity}
                  onChange={(e) =>
                    setScanlineIntensity(parseInt(e.target.value, 10))
                  }
                />
              </div>

              <div className="crt-toggles">
                <button
                  type="button"
                  className="sapp-toggle"
                  aria-pressed={showGrid}
                  onClick={() => setShowGrid((v) => !v)}
                >
                  <span>Coordinate grid</span>
                  <span className="sapp-switch" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="sapp-toggle"
                  aria-pressed={showRadar}
                  onClick={() => setShowRadar((v) => !v)}
                >
                  <span>Radar sweep</span>
                  <span className="sapp-switch" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="sapp-toggle"
                  aria-pressed={noise}
                  onClick={() => setNoise((v) => !v)}
                >
                  <span>Phosphor grain</span>
                  <span className="sapp-switch" aria-hidden="true" />
                </button>
              </div>

              <p className="crt-export-note">
                PNG snapshots export at <strong>1600 × 1200 px</strong> with
                your active screen mode, scanline intensity, and sector
                telemetry baked in.
              </p>
            </section>
          </aside>
        </div>
      </div>
    </StudioSurface>
  );
};

export default CRTTacticalMapPage;

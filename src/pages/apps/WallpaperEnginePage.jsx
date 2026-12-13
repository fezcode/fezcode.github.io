import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  DownloadSimpleIcon,
  ArrowsClockwiseIcon,
  ArrowLeftIcon,
  CheckIcon,
  CopySimpleIcon,
  SparkleIcon,
  CaretLeftIcon,
  CaretRightIcon,
  MonitorIcon,
  DeviceMobileIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './WallpaperEngine.css';

// ---------------------------------------------------------------------------
// Wallpaper Engine, Studio (Daylight) style: 23 procedural canvas wallpaper
// algorithms with a warm Studio Daylight palette preset alongside 12 classic
// themes + custom colours, quick 1080p/4K/8K/Mobile resolution presets,
// deterministic seeding, keyboard shortcuts, and full-res PNG export.
// ---------------------------------------------------------------------------

const COLOR_PRESETS = [
  {
    label: 'Studio Daylight',
    value: 'daylight',
    colors: ['#c96442', '#3f7a5c', '#e3b65b', '#faf9f6'],
  },
  {
    label: 'Default Dark',
    value: 'default',
    colors: ['#10b981', '#3b82f6', '#050505'],
  },
  {
    label: 'Classic Fez',
    value: 'classic',
    colors: ['#f87171', '#fb923c', '#34d399', '#16130f'],
  },
  {
    label: 'Cyberpunk',
    value: 'cyberpunk',
    colors: ['#fcee0a', '#00ff9f', '#050505', '#ffffff'],
  },
  {
    label: 'Vaporwave',
    value: 'vaporwave',
    colors: ['#ff71ce', '#01cdfe', '#05ffa1', '#b967ff', '#1a0b2e'],
  },
  {
    label: 'Matrix',
    value: 'matrix',
    colors: ['#00ff41', '#008f11', '#003b00', '#0d0208'],
  },
  {
    label: 'Deep Sea',
    value: 'ocean',
    colors: ['#0ea5e9', '#2dd4bf', '#1e1b4b', '#081226'],
  },
  {
    label: 'Monochrome',
    value: 'mono',
    colors: ['#ffffff', '#a3a3a3', '#404040', '#000000'],
  },
  {
    label: 'Forerunner Blue',
    value: 'forerunner',
    colors: ['#00f2ff', '#0066ff', '#001a33', '#050505'],
  },
  {
    label: 'UNSC Green',
    value: 'unsc',
    colors: ['#94ff44', '#3d5c1a', '#1a240d', '#050505'],
  },
  {
    label: 'Pip-Boy Amber',
    value: 'pipboy_amber',
    colors: ['#ffb642', '#8a5d00', '#211500', '#050505'],
  },
  {
    label: 'Pip-Boy Green',
    value: 'pipboy_green',
    colors: ['#18e73c', '#005c00', '#001a00', '#050505'],
  },
  {
    label: 'Cyberpunk Red',
    value: 'cyber_red',
    colors: ['#ff003c', '#00fff9', '#1a1a1a', '#050505'],
  },
  {
    label: 'Custom',
    value: 'custom',
    colors: [],
  },
];

const STYLES = [
  { label: 'Bauhaus Grid', value: 'bauhaus' },
  { label: 'Tech Circuit', value: 'circuit' },
  { label: 'Geometric Flow', value: 'flow' },
  { label: 'Digital Rain', value: 'rain' },
  { label: 'Brutalist Blocks', value: 'brutalist' },
  { label: 'Glitch Stream', value: 'glitch' },
  { label: 'Solar Burst', value: 'solar' },
  { label: 'Data Nodes', value: 'nodes' },
  { label: 'Cyber Mesh', value: 'mesh' },
  { label: 'Terminal Echo', value: 'echo' },
  { label: 'Isometric Grid', value: 'iso' },
  { label: 'Organic Noise', value: 'noise' },
  { label: 'Type Matrix', value: 'typematrix' },
  { label: 'Pip-Boy Interface', value: 'pipboy' },
  { label: 'Stellar Cartography', value: 'stellar' },
  { label: 'Geometric Circles', value: 'circles' },
  { label: 'Pixel Construct', value: 'pixel' },
  { label: 'Bio-Helix', value: 'biohelix' },
  { label: 'Fluent Mosaic', value: 'fluent' },
  { label: 'Document Stack', value: 'docs' },
  { label: 'Night City HUD', value: 'nightcity' },
  { label: 'Global Connectivity', value: 'global' },
  { label: 'Schematic Blueprint', value: 'schematic' },
];

const RESOLUTIONS = [
  {
    label: '1080p Full HD',
    short: '1080p',
    value: '1080',
    width: 1920,
    height: 1080,
    isPortrait: false,
  },
  {
    label: '4K Ultra HD',
    short: '4K',
    value: '4k',
    width: 3840,
    height: 2160,
    isPortrait: false,
  },
  {
    label: 'Mobile Vertical',
    short: 'Mobile',
    value: 'phone',
    width: 1170,
    height: 2532,
    isPortrait: true,
  },
  {
    label: '8K Master',
    short: '8K',
    value: '8k',
    width: 7680,
    height: 4320,
    isPortrait: false,
  },
];

function isLightHex(hex) {
  if (!hex || typeof hex !== 'string') return false;
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

function makeSeed() {
  return Math.random().toString(36).slice(2, 9);
}

function createRng(currentSeed) {
  let h = 0xdeadbeef;
  const safe = currentSeed || 'daylight';
  for (let i = 0; i < safe.length; i++) {
    h = Math.imul(h ^ safe.charCodeAt(i), 2654435761);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const WallpaperEnginePage = () => {
  const { addToast } = useToast();
  const canvasRef = useRef(null);
  const copyTimerRef = useRef(null);

  const [seed, setSeed] = useState(() => makeSeed());
  const [style, setStyle] = useState('bauhaus');
  const [complexity, setComplexity] = useState(50);
  const [noise, setNoise] = useState(12);
  const [preset, setPreset] = useState('daylight');
  const [customColors, setCustomColors] = useState([
    '#c96442',
    '#3f7a5c',
    '#faf9f6',
  ]);
  const [resolution, setResolution] = useState('4k');
  const [spinTick, setSpinTick] = useState(0);
  const [copiedPng, setCopiedPng] = useState(false);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const activeRes =
    RESOLUTIONS.find((r) => r.value === resolution) || RESOLUTIONS[1];
  const activeStyleObj =
    STYLES.find((s) => s.value === style) || STYLES[0];
  const activePresetObj =
    COLOR_PRESETS.find((p) => p.value === preset) || COLOR_PRESETS[0];

  const drawWallpaper = useCallback(
    (ctx, width, height) => {
      const nextRand = createRng(seed);
      const selectedPreset =
        COLOR_PRESETS.find((p) => p.value === preset) || COLOR_PRESETS[0];
      const colors =
        preset === 'custom' ? customColors : selectedPreset.colors;
      const bgColor = colors[colors.length - 1];
      const lightBg = isLightHex(bgColor);
      const contrastInk = lightBg ? '#16130f' : '#ffffff';
      const gridStroke = lightBg
        ? 'rgba(22, 19, 15, 0.055)'
        : 'rgba(255, 255, 255, 0.03)';

      ctx.save();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = gridStroke;
      ctx.lineWidth = 1;
      const gridSize = 50;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      const pickFg = () =>
        colors[Math.floor(nextRand() * Math.max(1, colors.length - 1))];

      if (style === 'bauhaus') {
        const cellCount = Math.floor(5 + complexity / 10);
        const cellW = width / cellCount;
        const rows = cellCount * (height / width);
        const cellH = height / rows;
        for (let x = 0; x < cellCount; x++) {
          for (let y = 0; y < rows; y++) {
            if (nextRand() > 0.4) {
              const posX = x * cellW;
              const posY = y * cellH;
              const color = pickFg();
              const shapeType = Math.floor(nextRand() * 4);
              ctx.save();
              ctx.translate(posX + cellW / 2, posY + cellH / 2);
              ctx.rotate((Math.floor(nextRand() * 4) * 90 * Math.PI) / 180);
              ctx.fillStyle = color;
              ctx.globalAlpha = lightBg ? 0.85 : 0.8;
              const size = cellW * 0.8;
              if (shapeType === 0)
                ctx.fillRect(-size / 2, -size / 2, size, size);
              else if (shapeType === 1) {
                ctx.beginPath();
                ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
                ctx.fill();
              } else if (shapeType === 2) {
                ctx.beginPath();
                ctx.moveTo(-size / 2, size / 2);
                ctx.lineTo(size / 2, size / 2);
                ctx.lineTo(0, -size / 2);
                ctx.closePath();
                ctx.fill();
              } else {
                ctx.beginPath();
                ctx.moveTo(-size / 2, -size / 2);
                ctx.arcTo(size / 2, -size / 2, size / 2, size / 2, size / 2);
                ctx.lineTo(-size / 2, size / 2);
                ctx.closePath();
                ctx.fill();
              }
              ctx.restore();
            }
          }
        }
      } else if (style === 'circuit') {
        const lines = 20 + complexity;
        for (let i = 0; i < lines; i++) {
          const x = Math.floor(nextRand() * 20) * (width / 20);
          const y = Math.floor(nextRand() * 20) * (height / 20);
          const length = (100 + nextRand() * 400) * (width / 1920);
          const horizontal = nextRand() > 0.5;
          const color = pickFg();
          ctx.strokeStyle = color;
          ctx.lineWidth = (2 + nextRand() * 4) * (width / 1920);
          ctx.beginPath();
          ctx.moveTo(x, y);
          if (horizontal) ctx.lineTo(x + length, y);
          else ctx.lineTo(x, y + length);
          ctx.stroke();
          if (nextRand() > 0.5) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(x, y, ctx.lineWidth * 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (style === 'flow') {
        const nodes = 10 + Math.floor(complexity / 2);
        ctx.globalCompositeOperation = lightBg ? 'multiply' : 'screen';
        ctx.globalAlpha = lightBg ? 0.45 : 1;
        for (let i = 0; i < nodes; i++) {
          const x = nextRand() * width;
          const y = nextRand() * height;
          const radius = (80 + nextRand() * 320) * (width / 1920);
          const color = pickFg();
          const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
          grad.addColorStop(0, color);
          grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      } else if (style === 'rain') {
        ctx.font = `${Math.floor(20 * (width / 1920))}px monospace`;
        const colStep = Math.max(16, Math.floor(25 * (width / 1920)));
        const columns = Math.floor(width / colStep);
        for (let i = 0; i < columns; i++) {
          const x = i * colStep;
          const y = nextRand() * height;
          const len = 5 + nextRand() * 20;
          for (let j = 0; j < len; j++) {
            const alpha = 1 - j / len;
            ctx.fillStyle = pickFg();
            ctx.globalAlpha = alpha;
            const char = String.fromCharCode(0x30a0 + Math.floor(nextRand() * 96));
            ctx.fillText(char, x, y + j * colStep);
          }
        }
        ctx.globalAlpha = 1.0;
      } else if (style === 'brutalist') {
        const count = Math.floor(5 + complexity / 5);
        for (let i = 0; i < count; i++) {
          const w = (nextRand() * 400 + 100) * (width / 1920);
          const h = (nextRand() * 400 + 100) * (height / 1080);
          const x = nextRand() * (width - w);
          const y = nextRand() * (height - h);
          const color = pickFg();
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.9;
          ctx.fillRect(x, y, w, h);
          ctx.fillStyle = isLightHex(color) ? '#16130f' : '#ffffff';
          ctx.font = `${Math.floor(12 * (width / 1920))}px monospace`;
          ctx.fillText(
            `BLOCK_${Math.floor(nextRand() * 10000)}`,
            x + 12 * (width / 1920),
            y + 22 * (width / 1920),
          );
        }
        ctx.globalAlpha = 1.0;
      } else if (style === 'glitch') {
        const count = Math.floor(20 + complexity);
        for (let i = 0; i < count; i++) {
          const x = nextRand() * width;
          const y = nextRand() * height;
          const w = nextRand() * width * 0.5;
          const h = (nextRand() * 20 + 2) * (height / 1080);
          const color = pickFg();
          ctx.fillStyle = color;
          ctx.globalAlpha = nextRand() * 0.8;
          ctx.fillRect(x - w / 2, y, w, h);
          if (nextRand() > 0.8) {
            ctx.strokeStyle = contrastInk;
            ctx.strokeRect(x - w / 2, y, w, h);
          }
        }
        ctx.globalAlpha = 1.0;
      } else if (style === 'solar') {
        const centerX = width / 2;
        const centerY = height / 2;
        const rays = Math.floor(20 + complexity);
        for (let i = 0; i < rays; i++) {
          const angle = (nextRand() * 360 * Math.PI) / 180;
          const length = nextRand() * width * 0.8;
          const color = pickFg();
          ctx.strokeStyle = color;
          ctx.lineWidth = (1 + nextRand() * 10) * (width / 1920);
          ctx.globalAlpha = 0.3 + nextRand() * 0.5;
          ctx.beginPath();
          ctx.moveTo(centerX, centerY);
          ctx.lineTo(
            centerX + Math.cos(angle) * length,
            centerY + Math.sin(angle) * length,
          );
          ctx.stroke();
        }
        ctx.globalAlpha = 1.0;
      } else if (style === 'nodes') {
        const count = Math.floor(10 + complexity / 2);
        const points = [];
        for (let i = 0; i < count; i++) {
          points.push({
            x: nextRand() * width,
            y: nextRand() * height,
            color: pickFg(),
          });
        }
        points.forEach((p, i) => {
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = 0.22;
          ctx.lineWidth = Math.max(1, width / 1920);
          points.slice(i + 1).forEach((p2) => {
            const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
            if (dist < width * 0.3) {
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }
          });
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4 * (width / 1920), 0, Math.PI * 2);
          ctx.fill();
          if (nextRand() > 0.7) {
            ctx.fillStyle = contrastInk;
            ctx.font = `${Math.floor(10 * (width / 1920))}px monospace`;
            ctx.fillText(
              `NODE_${i.toString(16).toUpperCase()}`,
              p.x + 10 * (width / 1920),
              p.y + 10 * (width / 1920),
            );
          }
        });
      } else if (style === 'mesh') {
        const size = (80 + (100 - complexity)) * (width / 1920);
        const rows = height / size + 1;
        const cols = width / size + 1;
        ctx.strokeStyle = colors[0];
        ctx.lineWidth = Math.max(1, width / 1920);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = c * size * 1.5;
            const y =
              r * size * Math.sqrt(3) +
              (c % 2 === 0 ? 0 : (size * Math.sqrt(3)) / 2);
            ctx.globalAlpha = 0.12 + nextRand() * 0.4;
            ctx.beginPath();
            for (let a = 0; a < 6; a++) {
              const angle = (a * 60 * Math.PI) / 180;
              const px = x + size * Math.cos(angle);
              const py = y + size * Math.sin(angle);
              if (a === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            if (nextRand() > 0.8) {
              ctx.fillStyle = pickFg();
              ctx.fill();
            }
            ctx.stroke();
          }
        }
      } else if (style === 'echo') {
        const streams = Math.floor(10 + complexity / 2);
        ctx.font = `bold ${Math.floor(14 * (width / 1920))}px monospace`;
        for (let i = 0; i < streams; i++) {
          const x = nextRand() * width;
          const y = nextRand() * height;
          const color = pickFg();
          const text = Array.from({ length: 20 }, () =>
            Math.floor(nextRand() * 256)
              .toString(16)
              .padStart(2, '0'),
          ).join(' ');
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.65;
          ctx.save();
          ctx.translate(x, y);
          if (nextRand() > 0.5) ctx.rotate(Math.PI / 2);
          ctx.fillText(`>> ${text}`, 0, 0);
          if (nextRand() > 0.8) {
            ctx.strokeStyle = contrastInk;
            ctx.lineWidth = 0.5;
            ctx.strokeRect(-5, -15, ctx.measureText(text).width + 40, 20);
          }
          ctx.restore();
        }
      } else if (style === 'iso') {
        const size = (60 + (100 - complexity)) * (width / 1920);
        const cols = width / size + 2;
        const rows = height / (size * 0.5) + 2;
        for (let i = 0; i < rows; i++) {
          for (let j = 0; j < cols; j++) {
            const x = (j - (i % 2 === 0 ? 0.5 : 0)) * size;
            const y = i * size * 0.25;
            if (nextRand() > 0.6) {
              const color = pickFg();
              ctx.globalAlpha = 0.4 + nextRand() * 0.4;
              ctx.beginPath();
              ctx.moveTo(x, y);
              ctx.lineTo(x + size * 0.5, y + size * 0.25);
              ctx.lineTo(x, y + size * 0.5);
              ctx.lineTo(x - size * 0.5, y + size * 0.25);
              ctx.closePath();
              ctx.fillStyle = color;
              ctx.fill();
              if (nextRand() > 0.8) {
                ctx.strokeStyle = contrastInk;
                ctx.stroke();
              }
            }
          }
        }
      } else if (style === 'noise') {
        const paths = Math.floor(5 + complexity / 10);
        for (let i = 0; i < paths; i++) {
          let x = nextRand() * width;
          let y = nextRand() * height;
          const color = pickFg();
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.strokeStyle = color;
          ctx.lineWidth = (1 + nextRand() * 5) * (width / 1920);
          ctx.globalAlpha = 0.35;
          for (let j = 0; j < 100; j++) {
            x += (nextRand() - 0.5) * 150 * (width / 1920);
            y += (nextRand() - 0.5) * 150 * (width / 1920);
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      } else if (style === 'typematrix') {
        const items = Math.floor(20 + complexity);
        for (let i = 0; i < items; i++) {
          const x = nextRand() * width;
          const y = nextRand() * height;
          const color = pickFg();
          const fontSize = Math.floor((10 + nextRand() * 40) * (width / 1920));
          ctx.font = `${nextRand() > 0.5 ? 'bold ' : ''}${fontSize}px monospace`;
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.5 + nextRand() * 0.5;
          const labels = [
            'SYS_CORE',
            'DATA_STREAM',
            'VOID_0',
            'NULL_PTR',
            'AUTH_OK',
            'FETCH_META',
            'DECRYPT',
          ];
          const text =
            nextRand() > 0.3
              ? labels[Math.floor(nextRand() * labels.length)]
              : Math.floor(nextRand() * 0xffffffff)
                  .toString(16)
                  .padStart(8, '0')
                  .toUpperCase();
          ctx.fillText(text, x, y);
          if (nextRand() > 0.7) {
            ctx.strokeStyle = color;
            ctx.lineWidth = 1;
            ctx.strokeRect(
              x - 5,
              y - fontSize,
              ctx.measureText(text).width + 10,
              fontSize + 5,
            );
          }
        }
      } else if (style === 'pipboy') {
        const mainColor = colors[0];
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = 0.5;
        ctx.globalAlpha = 0.1;
        for (let y = 0; y < height; y += 4) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1.0;
        ctx.fillStyle = mainColor;
        ctx.font = `bold ${Math.floor(24 * (width / 1920))}px monospace`;
        const tabs = ['STAT', 'INV', 'DATA', 'MAP', 'RADIO'];
        tabs.forEach((tab, i) => {
          const x = 100 + i * (width / 6);
          ctx.fillText(tab, x, 80);
          if (tab === 'DATA') {
            ctx.fillRect(x - 10, 90, ctx.measureText(tab).width + 20, 4);
          }
        });
        ctx.fillRect(50, 100, width - 100, 2);
        const centerX = width * 0.75;
        const centerY = height * 0.5;
        const radius = 200 * (width / 1920);
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.3;
        for (let r = 1; r < 4; r++) {
          ctx.beginPath();
          ctx.arc(centerX, centerY, (radius / 4) * r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 0.8;
        for (let i = 0; i < 5; i++) {
          const bx = centerX + (nextRand() - 0.5) * radius * 1.5;
          const by = centerY + (nextRand() - 0.5) * radius * 1.5;
          ctx.fillRect(bx, by, 8, 8);
        }
        ctx.font = `${Math.floor(18 * (width / 1920))}px monospace`;
        const entries = [
          'FEZ_CODEX_OS v4.0.2',
          'MEMORY_BANK: OK',
          'RAD_LEVEL: 0.02 mSv',
          'LOCATION: NEW_VEGAS_STRIP',
          'SIGNAL: INTERCEPTED',
          'ENCRYPTION: ACTIVE',
          'USER: COURIER_SIX',
        ];
        entries.forEach((text, i) => {
          ctx.globalAlpha = 0.9;
          ctx.fillText(`> ${text}`, 100, 250 + i * 50);
          ctx.globalAlpha = 0.2;
          ctx.fillRect(100, 260 + i * 50, 300, 10);
          ctx.globalAlpha = 0.7;
          ctx.fillRect(100, 260 + i * 50, nextRand() * 300, 10);
        });
        const scanY = (nextRand() * height) % height;
        const grad = ctx.createLinearGradient(0, scanY - 50, 0, scanY);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(1, mainColor);
        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.15;
        ctx.fillRect(0, scanY - 100, width, 100);
        ctx.globalAlpha = 1.0;
        ctx.lineWidth = 4;
        const cp = 40;
        ctx.beginPath();
        ctx.moveTo(cp, cp + 50);
        ctx.lineTo(cp, cp);
        ctx.lineTo(cp + 50, cp);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(width - cp, height - cp - 50);
        ctx.lineTo(width - cp, height - cp);
        ctx.lineTo(width - cp - 50, height - cp);
        ctx.stroke();
        const compassY = height - 150;
        ctx.globalAlpha = 0.6;
        ctx.fillRect(100, compassY, width - 200, 2);
        ctx.font = `${Math.floor(14 * (width / 1920))}px monospace`;
        for (let i = 0; i <= 20; i++) {
          const x = 100 + i * ((width - 200) / 20);
          const h = i % 5 === 0 ? 15 : 8;
          ctx.fillRect(x, compassY - h, 2, h);
          if (i % 5 === 0) {
            const dir = ['W', 'NW', 'N', 'NE', 'E'][i / 5];
            if (dir) ctx.fillText(dir, x - 5, compassY - 25);
          }
        }
        const vbX = 100;
        const vbY = 650;
        ctx.globalAlpha = 1.0;
        ctx.strokeRect(vbX, vbY, 200, 200);
        ctx.font = `bold ${Math.floor(12 * (width / 1920))}px monospace`;
        ctx.fillText('F.C.D.X. STATUS', vbX, vbY - 10);
        ctx.beginPath();
        ctx.arc(vbX + 100, vbY + 80, 40, 0, Math.PI * 2);
        ctx.moveTo(vbX + 100, vbY + 120);
        ctx.lineTo(vbX + 100, vbY + 180);
        ctx.moveTo(vbX + 100, vbY + 140);
        ctx.lineTo(vbX + 60, vbY + 110);
        ctx.moveTo(vbX + 100, vbY + 140);
        ctx.lineTo(vbX + 140, vbY + 110);
        ctx.stroke();
        ctx.fillText('DISCONN', vbX + 50, vbY + 195);
        ctx.font = `${Math.floor(10 * (width / 1920))}px monospace`;
        ctx.globalAlpha = 0.4;
        ctx.fillText('AP: 85/85', width - 200, height - 80);
        ctx.fillText('HP: 240/240', width - 200, height - 60);
        ctx.fillText('VOLTAGE: 1.2V', 100, height - 80);
        ctx.fillText('OS_BUILD: 0.8.7', 100, height - 60);
      } else if (style === 'stellar') {
        const mainColor = colors[0];
        const accentColor = colors[1] || colors[0];
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, width, height);
        const centerX = width / 2;
        const centerY = height / 2;
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = 0.5;
        ctx.globalAlpha = 0.14;
        for (let r = 1; r < 6; r++) {
          ctx.beginPath();
          ctx.arc(centerX, centerY, (width / 10) * r, 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let a = 0; a < 12; a++) {
          const angle = (a * 30 * Math.PI) / 180;
          ctx.beginPath();
          ctx.moveTo(centerX, centerY);
          ctx.lineTo(
            centerX + Math.cos(angle) * width,
            centerY + Math.sin(angle) * width,
          );
          ctx.stroke();
        }
        const starCount = Math.floor(50 + complexity);
        const stars = [];
        for (let i = 0; i < starCount; i++) {
          stars.push({
            x: nextRand() * width,
            y: nextRand() * height,
            size: (nextRand() * 3 + 1) * (width / 1920),
            color: nextRand() > 0.8 ? accentColor : contrastInk,
          });
        }
        ctx.globalAlpha = 0.15;
        ctx.lineWidth = 1;
        stars.forEach((s, i) => {
          stars.slice(i + 1).forEach((s2) => {
            const d = Math.hypot(s.x - s2.x, s.y - s2.y);
            if (d < width * 0.15) {
              ctx.beginPath();
              ctx.moveTo(s.x, s.y);
              ctx.lineTo(s2.x, s2.y);
              ctx.stroke();
            }
          });
        });
        stars.forEach((s, i) => {
          ctx.globalAlpha = 0.8;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
          if (nextRand() > 0.9) {
            ctx.globalAlpha = 0.45;
            ctx.font = `${Math.floor(10 * (width / 1920))}px monospace`;
            ctx.fillText(`STAR_${i.toString(16).toUpperCase()}`, s.x + 8, s.y + 8);
          }
        });
        ctx.globalAlpha = 0.25;
        ctx.strokeStyle = accentColor;
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.translate(centerX, centerY);
          ctx.rotate(nextRand() * Math.PI);
          ctx.beginPath();
          ctx.ellipse(
            0,
            0,
            (nextRand() * 400 + 200) * (width / 1920),
            (nextRand() * 200 + 100) * (width / 1920),
            0,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
          ctx.restore();
        }
        ctx.globalAlpha = 0.65;
        ctx.fillStyle = mainColor;
        ctx.font = `bold ${Math.floor(12 * (width / 1920))}px monospace`;
        for (let i = 0; i < 4; i++) {
          const x = nextRand() * width;
          const y = nextRand() * height;
          ctx.fillText(
            `[SECTOR_${Math.floor(nextRand() * 9999)
              .toString()
              .padStart(4, '0')}]`,
            x,
            y,
          );
          ctx.fillRect(x, y + 5, 100, 1);
        }
      } else if (style === 'circles') {
        const mainColor = colors[0];
        const accentColor = colors[1] || colors[0];
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, width, height);
        const centerX = width / 2;
        const centerY = height / 2;
        const baseSize = Math.min(width, height);
        const count = Math.floor(5 + complexity / 5);
        for (let i = 0; i < count; i++) {
          const x = nextRand() * width;
          const y = nextRand() * height;
          const radius = (nextRand() * 200 + 50) * (baseSize / 1000);
          const color = nextRand() > 0.5 ? mainColor : accentColor;
          ctx.save();
          ctx.translate(x, y);
          ctx.strokeStyle = color;
          ctx.lineWidth = (1 + nextRand() * 3) * (baseSize / 1080);
          ctx.globalAlpha = 0.24 + nextRand() * 0.4;
          ctx.beginPath();
          ctx.arc(0, 0, radius, 0, Math.PI * 2);
          ctx.stroke();
          if (nextRand() > 0.5) {
            ctx.globalAlpha = 0.12;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(0, 0, radius * 0.8, 0, Math.PI * 2);
            ctx.fill();
          }
          if (nextRand() > 0.7) {
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.arc(0, 0, radius + 10, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          if (nextRand() > 0.6) {
            ctx.globalAlpha = 0.65;
            ctx.fillStyle = color;
            ctx.font = `${Math.floor(10 * (baseSize / 1000))}px monospace`;
            ctx.fillText(`RAD: ${Math.floor(radius)}px`, radius + 5, 0);
            ctx.fillText(`PHI: ${Math.floor(nextRand() * 360)}°`, radius + 5, 12);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(radius, 0);
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.globalAlpha = 0.12;
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = 10 * (baseSize / 1080);
        ctx.beginPath();
        ctx.arc(centerX, centerY, baseSize * 0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.3;
        ctx.setLineDash([2, 10]);
        ctx.beginPath();
        ctx.arc(centerX, centerY, baseSize * 0.37, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (style === 'pixel') {
        const mainColor = colors[0];
        const accentColor = colors[1] || colors[0];
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, width, height);
        const pixelSize = Math.max(
          8,
          Math.floor((100 - complexity / 1.5 + 10) * (width / 1920)),
        );
        const cols = Math.ceil(width / pixelSize);
        const rows = Math.ceil(height / pixelSize);
        for (let x = 0; x < cols; x++) {
          for (let y = 0; y < rows; y++) {
            const r = nextRand();
            const px = x * pixelSize;
            const py = y * pixelSize;
            if (r > 0.7) {
              ctx.fillStyle = r > 0.9 ? accentColor : mainColor;
              ctx.globalAlpha = 0.2 + nextRand() * 0.5;
              ctx.fillRect(px, py, pixelSize, pixelSize);
            } else if (r > 0.5) {
              ctx.fillStyle = mainColor;
              ctx.globalAlpha = 0.12;
              const sub = pixelSize / 4;
              for (let i = 0; i < 4; i++) {
                for (let j = 0; j < 4; j++) {
                  if ((i + j) % 2 === 0) {
                    ctx.fillRect(px + i * sub, py + j * sub, sub, sub);
                  }
                }
              }
            } else if (r < 0.05) {
              ctx.fillStyle = contrastInk;
              ctx.globalAlpha = 0.75;
              const center = pixelSize / 2;
              const s = pixelSize * 0.2;
              ctx.fillRect(px + center - s / 2, py + 2, s, pixelSize - 4);
              ctx.fillRect(px + 2, py + center - s / 2, pixelSize - 4, s);
            }
          }
        }
        ctx.strokeStyle = contrastInk;
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
          if (nextRand() > 0.5) {
            const ly = nextRand() * height;
            ctx.globalAlpha = 0.12;
            ctx.beginPath();
            ctx.moveTo(0, ly);
            ctx.lineTo(width, ly);
            ctx.stroke();
            ctx.fillStyle = contrastInk;
            ctx.font = `${Math.floor(10 * (width / 1920))}px monospace`;
            ctx.fillText(
              `PX_SECTOR_${Math.floor(nextRand() * 1000)}`,
              10,
              ly - 5,
            );
          }
        }
      } else if (style === 'biohelix') {
        const mainColor = colors[0];
        const accentColor = colors[1] || colors[0];
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, width, height);

        const strands = Math.floor(3 + complexity / 15);
        const spacing = width / (strands + 1);

        for (let s = 0; s < strands; s++) {
          const centerX = spacing * (s + 1);
          const waveHeight = (40 + nextRand() * 60) * (width / 1920);
          const freq = 0.005 + nextRand() * 0.01;
          const color = nextRand() > 0.5 ? mainColor : accentColor;

          for (let y = 0; y < height; y += 30) {
            const x1 = centerX + Math.sin(y * freq) * waveHeight;
            const x2 = centerX + Math.sin(y * freq + Math.PI) * waveHeight;

            ctx.strokeStyle = color;
            ctx.globalAlpha = 0.35;
            ctx.lineWidth = Math.max(1, width / 1920);
            ctx.beginPath();
            ctx.moveTo(x1, y);
            ctx.lineTo(x2, y);
            ctx.stroke();

            if (nextRand() > 0.8) {
              ctx.fillStyle = contrastInk;
              ctx.font = `${Math.floor(8 * (width / 1920))}px monospace`;
              const bases = ['A', 'T', 'C', 'G'];
              ctx.fillText(bases[Math.floor(nextRand() * 4)], (x1 + x2) / 2, y);
            }
          }

          ctx.lineWidth = 3 * (width / 1920);
          ctx.globalAlpha = 0.85;
          ctx.strokeStyle = color;

          ctx.beginPath();
          for (let y = 0; y < height; y += 5) {
            const x = centerX + Math.sin(y * freq) * waveHeight;
            if (y === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          ctx.beginPath();
          for (let y = 0; y < height; y += 5) {
            const x = centerX + Math.sin(y * freq + Math.PI) * waveHeight;
            if (y === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          ctx.fillStyle = color;
          ctx.globalAlpha = 0.55;
          ctx.font = `bold ${Math.floor(12 * (width / 1920))}px monospace`;
          ctx.fillText(
            `GEN_STRAND_0x${s.toString(16).toUpperCase()}`,
            centerX + waveHeight + 20,
            100 + s * 100,
          );
          ctx.fillText(
            `SEQ_STABILITY: ${(90 + nextRand() * 10).toFixed(2)}%`,
            centerX + waveHeight + 20,
            115 + s * 100,
          );
        }
      } else if (style === 'fluent') {
        const mainColor = colors[0];
        const accentColor = colors[1] || colors[0];
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, width, height);

        const rows = Math.floor(3 + complexity / 20);
        const cols = Math.max(1, Math.floor(rows * (width / height)));
        const tileW = width / cols;
        const tileH = height / rows;

        for (let x = 0; x < cols; x++) {
          for (let y = 0; y < rows; y++) {
            if (nextRand() > 0.3) {
              const posX = x * tileW;
              const posY = y * tileH;
              const color = nextRand() > 0.7 ? accentColor : mainColor;

              ctx.save();
              ctx.translate(posX + 10, posY + 10);
              const w = tileW - 20;
              const h = tileH - 20;

              const grad = ctx.createLinearGradient(0, 0, w, h);
              grad.addColorStop(0, color);
              grad.addColorStop(1, 'transparent');

              ctx.fillStyle = grad;
              ctx.globalAlpha = 0.14 + nextRand() * 0.3;
              ctx.fillRect(0, 0, w, h);

              ctx.strokeStyle = contrastInk;
              ctx.globalAlpha = 0.08 + nextRand() * 0.1;
              ctx.lineWidth = 1;
              ctx.strokeRect(0, 0, w, h);

              if (nextRand() > 0.6) {
                ctx.globalAlpha = 0.45;
                ctx.fillStyle = contrastInk;
                ctx.font = `${Math.floor(10 * (width / 1920))}px monospace`;
                ctx.fillText(
                  `TILE_0x${(x * y).toString(16).toUpperCase()}`,
                  10,
                  20,
                );

                if (nextRand() > 0.5) {
                  ctx.fillRect(10, 30, w * 0.3, 2);
                }
              }
              ctx.restore();
            }
          }
        }
      } else if (style === 'docs') {
        const mainColor = colors[0];
        const accentColor = colors[1] || colors[0];
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, width, height);

        const count = Math.floor(5 + complexity / 10);
        const paperW = 400 * (width / 1920);
        const paperH = 550 * (width / 1920);

        const gridCols = Math.ceil(Math.sqrt(count * (width / height)));
        const gridRows = Math.ceil(count / gridCols);
        const cellW = width / gridCols;
        const cellH = height / gridRows;

        let drawnCount = 0;
        for (let r = 0; r < gridRows; r++) {
          for (let c = 0; c < gridCols; c++) {
            if (drawnCount >= count) break;

            const x = (c + 0.5) * cellW + (nextRand() - 0.5) * cellW * 0.4;
            const y = (r + 0.5) * cellH + (nextRand() - 0.5) * cellH * 0.4;
            const rot = ((nextRand() - 0.5) * 30 * Math.PI) / 180;
            const color = nextRand() > 0.5 ? mainColor : accentColor;

            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(rot);

            ctx.shadowColor = lightBg
              ? 'rgba(22, 19, 15, 0.16)'
              : 'rgba(0,0,0,0.5)';
            ctx.shadowBlur = 30;
            ctx.shadowOffsetX = 10;
            ctx.shadowOffsetY = 10;

            ctx.fillStyle = lightBg
              ? 'rgba(255, 255, 255, 0.92)'
              : 'rgba(255, 255, 255, 0.05)';
            ctx.fillRect(-paperW / 2, -paperH / 2, paperW, paperH);

            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 0;

            ctx.strokeStyle = lightBg
              ? 'rgba(22, 19, 15, 0.12)'
              : 'rgba(255, 255, 255, 0.1)';
            ctx.lineWidth = 1;
            ctx.strokeRect(-paperW / 2, -paperH / 2, paperW, paperH);

            ctx.fillStyle = color;
            ctx.globalAlpha = 0.85;
            ctx.font = `bold ${Math.floor(14 * (width / 1920))}px monospace`;
            ctx.fillText(
              `FILE_ID: 0x${nextRand().toString(16).slice(2, 6).toUpperCase()}`,
              -paperW / 2 + 20,
              -paperH / 2 + 30,
            );
            ctx.fillRect(-paperW / 2 + 20, -paperH / 2 + 40, paperW - 40, 2);

            ctx.globalAlpha = 0.3;
            for (let j = 0; j < 15; j++) {
              const lw = (paperW - 40) * (0.3 + nextRand() * 0.7);
              ctx.fillRect(
                -paperW / 2 + 20,
                -paperH / 2 + 70 + j * 25,
                lw,
                4,
              );
            }

            if (nextRand() > 0.6) {
              ctx.save();
              ctx.rotate((-15 * Math.PI) / 180);
              ctx.strokeStyle = '#c96442';
              ctx.lineWidth = 2;
              ctx.globalAlpha = 0.65;
              const stampText =
                nextRand() > 0.5 ? 'CONFIDENTIAL' : 'CLASSIFIED';
              ctx.font = `bold ${Math.floor(20 * (width / 1920))}px monospace`;
              const tw = ctx.measureText(stampText).width;
              ctx.strokeRect(-tw / 2 - 10, paperH / 4 - 25, tw + 20, 40);
              ctx.fillStyle = '#c96442';
              ctx.fillText(stampText, -tw / 2, paperH / 4 + 5);
              ctx.restore();
            }

            ctx.restore();
            drawnCount++;
          }
        }
      } else if (style === 'nightcity') {
        const mainColor = colors[0];
        const accentColor = colors[1] || colors[0];
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = mainColor;
        ctx.globalAlpha = 0.05;
        ctx.lineWidth = 1;
        for (let y = 0; y < height; y += 2) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }

        const panelCount = Math.floor(3 + complexity / 20);
        for (let i = 0; i < panelCount; i++) {
          const x = nextRand() * width;
          const y = nextRand() * height;
          const w = (300 + nextRand() * 600) * (width / 1920);
          const h = (200 + nextRand() * 400) * (width / 1920);

          ctx.save();
          ctx.translate(x, y);
          ctx.transform(1, 0, 0.2, 1, 0, 0);

          ctx.fillStyle = mainColor;
          ctx.globalAlpha = 0.04;
          ctx.fillRect(0, 0, w, h);

          ctx.strokeStyle = mainColor;
          ctx.globalAlpha = 0.14;
          ctx.strokeRect(0, 0, w, h);
          ctx.restore();
        }

        const glitches = Math.floor(10 + complexity / 2);
        for (let i = 0; i < glitches; i++) {
          const x = nextRand() * width;
          const y = nextRand() * height;
          const w = nextRand() * 400 * (width / 1920);
          const h = (2 + nextRand() * 10) * (width / 1920);

          ctx.fillStyle = nextRand() > 0.5 ? mainColor : accentColor;
          ctx.globalAlpha = 0.45;
          ctx.fillRect(x, y, w, h);

          ctx.fillStyle = contrastInk;
          ctx.globalAlpha = 0.2;
          ctx.fillRect(x + 5, y + 2, w, h);
        }

        ctx.fillStyle = mainColor;
        ctx.font = `bold ${Math.floor(40 * (width / 1920))}px monospace`;
        ctx.globalAlpha = 0.85;
        ctx.fillText('BREACH_STATUS: NOMINAL', 100, 150);

        ctx.font = `${Math.floor(12 * (width / 1920))}px monospace`;
        const readouts = [
          `NC_NET_NODE: 0x${nextRand().toString(16).slice(2, 8).toUpperCase()}`,
          'SYSTEM_AUTHORIZATION: OK',
          'BIOMONITOR_SYNC: ACTIVE',
          'RAM_USAGE: 42.8 GB',
          'CYBER_DECK: MILITECH_PARELINE',
        ];

        readouts.forEach((r, idx) => {
          ctx.globalAlpha = 0.65;
          ctx.fillText(`>> ${r}`, 100, 200 + idx * 25);
        });

        if (nextRand() > 0.7) {
          ctx.save();
          ctx.translate(width - 400, 100);
          ctx.fillStyle = '#ff003c';
          ctx.globalAlpha = 0.9;
          ctx.fillRect(0, 0, 300, 60);
          ctx.fillStyle = '#ffffff';
          ctx.font = `bold ${Math.floor(20 * (width / 1920))}px monospace`;
          ctx.fillText('SAMURAI_LINK: OK', 20, 40);
          ctx.restore();
        }

        const dotCount = Math.floor(complexity);
        for (let i = 0; i < dotCount; i++) {
          ctx.fillStyle = contrastInk;
          ctx.globalAlpha = 0.14;
          ctx.beginPath();
          ctx.arc(nextRand() * width, nextRand() * height, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (style === 'global') {
        const mainColor = colors[0];
        const accentColor = colors[1] || colors[0];
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, width, height);

        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) * 0.4;

        ctx.strokeStyle = mainColor;
        ctx.lineWidth = Math.max(1, width / 1920);

        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = 0.14;
        for (let i = 1; i < 6; i++) {
          const r = radius * Math.sin((i / 6) * Math.PI);
          const y = centerY + radius * Math.cos((i / 6) * Math.PI);
          ctx.beginPath();
          ctx.ellipse(
            centerX,
            y,
            radius * Math.sin((i / 6) * Math.PI),
            r * 0.2,
            0,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }

        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.ellipse(
            centerX,
            centerY,
            radius * Math.sin((i / 6) * Math.PI),
            radius,
            0,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }

        const nodeCount = Math.floor(20 + complexity / 2);
        const nodes = [];
        for (let i = 0; i < nodeCount; i++) {
          const angle = nextRand() * Math.PI * 2;
          const dist = Math.sqrt(nextRand()) * radius;
          nodes.push({
            x: centerX + Math.cos(angle) * dist,
            y: centerY + Math.sin(angle) * dist,
            color: nextRand() > 0.7 ? accentColor : mainColor,
          });
        }

        ctx.lineWidth = Math.max(1, width / 1920);
        nodes.forEach((n, i) => {
          ctx.fillStyle = n.color;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 3 * (width / 1920), 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = n.color;
          nodes.slice(i + 1).forEach((n2) => {
            const d = Math.hypot(n.x - n2.x, n.y - n2.y);
            if (d < radius * 0.8 && nextRand() > 0.8) {
              ctx.globalAlpha = 0.22;
              ctx.beginPath();
              ctx.moveTo(n.x, n.y);
              const midX = (n.x + n2.x) / 2 + (nextRand() - 0.5) * 50;
              const midY = (n.y + n2.y) / 2 + (nextRand() - 0.5) * 50;
              ctx.quadraticCurveTo(midX, midY, n2.x, n2.y);
              ctx.stroke();
            }
          });

          if (nextRand() > 0.9) {
            ctx.fillStyle = contrastInk;
            ctx.globalAlpha = 0.45;
            ctx.font = `${Math.floor(9 * (width / 1920))}px monospace`;
            ctx.fillText(
              `LOC_${Math.floor(n.x)},${Math.floor(n.y)}`,
              n.x + 8,
              n.y + 8,
            );
          }
        });

        ctx.globalAlpha = 0.65;
        ctx.fillStyle = mainColor;
        ctx.font = `bold ${Math.floor(12 * (width / 1920))}px monospace`;
        ctx.fillText('PLANETARY_NETWORK_SCAN: ACTIVE', 50, height - 55);
        ctx.fillText(`NODES_DETECTED: ${nodeCount}`, 50, height - 35);

        const corners = [
          { x: 50, y: 50 },
          { x: width - 150, y: 50 },
          { x: width - 150, y: height - 50 },
        ];

        corners.forEach((c) => {
          ctx.strokeRect(c.x, c.y, 100, 20);
          ctx.font = `${Math.floor(10 * (width / 1920))}px monospace`;
          ctx.fillText(`SEC_${Math.floor(nextRand() * 99)}`, c.x + 5, c.y + 14);
        });
      } else if (style === 'schematic') {
        const mainColor = colors[0];
        const accentColor = colors[1] || colors[0];
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = mainColor;
        ctx.lineWidth = 0.5;
        const step = 40 * (width / 1920);
        for (let i = 0; i < width; i += step) {
          ctx.globalAlpha = Math.round(i) % Math.round(step * 5) === 0 ? 0.16 : 0.06;
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, height);
          ctx.stroke();
        }
        for (let i = 0; i < height; i += step) {
          ctx.globalAlpha = Math.round(i) % Math.round(step * 5) === 0 ? 0.16 : 0.06;
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(width, i);
          ctx.stroke();
        }

        const centerX = width / 2;
        const centerY = height / 2;
        const components = Math.floor(2 + complexity / 25);

        for (let i = 0; i < components; i++) {
          const x = centerX + (nextRand() - 0.5) * width * 0.6;
          const y = centerY + (nextRand() - 0.5) * height * 0.6;
          const w = (200 + nextRand() * 400) * (width / 1920);
          const h = (150 + nextRand() * 300) * (width / 1920);
          const color = nextRand() > 0.5 ? mainColor : accentColor;

          ctx.save();
          ctx.translate(x, y);

          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.85;
          ctx.strokeRect(-w / 2, -h / 2, w, h);

          ctx.globalAlpha = 0.12;
          ctx.beginPath();
          for (let j = -w / 2; j < w / 2; j += 10) {
            ctx.moveTo(j, -h / 2);
            ctx.lineTo(j + 20, h / 2);
          }
          ctx.stroke();

          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-w / 2, -h / 2 - 20);
          ctx.lineTo(w / 2, -h / 2 - 20);
          ctx.moveTo(-w / 2, -h / 2 - 25);
          ctx.lineTo(-w / 2, -h / 2 - 15);
          ctx.moveTo(w / 2, -h / 2 - 25);
          ctx.lineTo(w / 2, -h / 2 - 15);
          ctx.moveTo(w / 2 + 20, -h / 2);
          ctx.lineTo(w / 2 + 20, h / 2);
          ctx.moveTo(w / 2 + 15, -h / 2);
          ctx.lineTo(w / 2 + 25, -h / 2);
          ctx.moveTo(w / 2 + 15, h / 2);
          ctx.lineTo(w / 2 + 25, h / 2);
          ctx.stroke();

          ctx.fillStyle = color;
          ctx.font = `${Math.floor(10 * (width / 1920))}px monospace`;
          ctx.fillText(`${Math.floor(w)}mm`, -15, -h / 2 - 30);
          ctx.save();
          ctx.translate(w / 2 + 35, 0);
          ctx.rotate(Math.PI / 2);
          ctx.fillText(`${Math.floor(h)}mm`, -15, 0);
          ctx.restore();

          ctx.globalAlpha = 0.7;
          ctx.fillText(
            `MOD_0x${nextRand().toString(16).slice(2, 6).toUpperCase()}`,
            -w / 2,
            h / 2 + 20,
          );

          ctx.restore();
        }

        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = 2;
        ctx.strokeRect(50, 50, 400, 100);
        ctx.font = `bold ${Math.floor(16 * (width / 1920))}px monospace`;
        ctx.fillStyle = mainColor;
        ctx.fillText('ENGINEERING_ARCHIVE // SCHEMATIC', 70, 85);
        ctx.font = `${Math.floor(10 * (width / 1920))}px monospace`;
        ctx.fillText(`DRAFT_VER: ${seed.slice(0, 4).toUpperCase()}`, 70, 110);
        ctx.fillText(`ARCH_SPEC: ${resolution.toUpperCase()}`, 70, 125);
      }

      // Fast, deterministic tiled film grain (works smoothly at 4K & 8K)
      if (noise > 0) {
        const tileSize = 192;
        const grainCanvas = document.createElement('canvas');
        grainCanvas.width = tileSize;
        grainCanvas.height = tileSize;
        const gCtx = grainCanvas.getContext('2d');
        const imgData = gCtx.createImageData(tileSize, tileSize);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
          const val = Math.floor(nextRand() * 255);
          data[i] = val;
          data[i + 1] = val;
          data[i + 2] = val;
          data[i + 3] = 255;
        }
        gCtx.putImageData(imgData, 0, 0);
        ctx.save();
        ctx.globalAlpha = (noise / 50) * 0.22;
        ctx.globalCompositeOperation = 'overlay';
        const grainPattern = ctx.createPattern(grainCanvas, 'repeat');
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      ctx.restore();
    },
    [seed, style, complexity, noise, preset, resolution, customColors],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Render preview at capped pixel dimensions while maintaining exact logical
    // coordinates so 4K and 8K stay instant and layout-identical to export.
    const maxPreviewDim = 1600;
    const scale = Math.min(
      1,
      maxPreviewDim / Math.max(activeRes.width, activeRes.height),
    );
    canvas.width = Math.round(activeRes.width * scale);
    canvas.height = Math.round(activeRes.height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawWallpaper(ctx, activeRes.width, activeRes.height);
  }, [drawWallpaper, activeRes]);

  const handleRegenerate = useCallback(() => {
    setSpinTick((n) => n + 1);
    setSeed(makeSeed());
  }, []);

  const handleSurprise = useCallback(() => {
    const nextStyle =
      STYLES[Math.floor(Math.random() * STYLES.length)].value;
    const presetPool = COLOR_PRESETS.filter((p) => p.value !== 'custom');
    const nextPreset =
      presetPool[Math.floor(Math.random() * presetPool.length)].value;
    setStyle(nextStyle);
    setPreset(nextPreset);
    setSpinTick((n) => n + 1);
    setSeed(makeSeed());
  }, []);

  const handleCycleStyle = (dir) => {
    const idx = STYLES.findIndex((s) => s.value === style);
    const next = (idx + dir + STYLES.length) % STYLES.length;
    setStyle(STYLES[next].value);
  };

  // Keyboard shortcut: press R to randomize seed when not typing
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
        handleRegenerate();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleRegenerate]);

  const handleDownload = () => {
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = activeRes.width;
    exportCanvas.height = activeRes.height;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;
    drawWallpaper(ctx, activeRes.width, activeRes.height);

    const link = document.createElement('a');
    link.download = `fezcodex-wallpaper-${style}-${seed}-${activeRes.width}x${activeRes.height}.png`;
    link.href = exportCanvas.toDataURL('image/png', 1.0);
    link.click();
    addToast({
      title: 'Wallpaper downloaded',
      message: `Saved crisp PNG at ${activeRes.width} × ${activeRes.height}.`,
      type: 'success',
    });
  };

  const handleCopyPng = async () => {
    try {
      const canvas = canvasRef.current;
      if (!canvas || !navigator.clipboard || !window.ClipboardItem) {
        throw new Error('Clipboard image copy unavailable');
      }
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, 'image/png'),
      );
      if (!blob) throw new Error('Failed to encode PNG');
      await navigator.clipboard.write([
        new window.ClipboardItem({ 'image/png': blob }),
      ]);
      setCopiedPng(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedPng(false), 1800);
      addToast({
        title: 'Preview copied',
        message: 'Wallpaper image copied to your clipboard.',
        duration: 2000,
      });
    } catch {
      addToast({
        title: 'Copy unavailable',
        message: 'Use Download PNG to save the full-resolution image.',
        type: 'info',
      });
    }
  };

  const handleCopySeed = () => {
    navigator.clipboard?.writeText(seed).then(() => {
      addToast({
        title: 'Seed copied',
        message: `Copied "${seed}" to clipboard.`,
        duration: 1800,
      });
    });
  };

  return (
    <StudioSurface>
      <Seo
        title="Procedural Wallpaper Engine | Fezcodex"
        description="Construct high-resolution procedural wallpapers with 23 generative algorithms, Studio Daylight palettes, and crisp PNG export."
        keywords={[
          'wallpaper',
          'generator',
          'procedural',
          'generative art',
          'fezcodex',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DESIGN · PROCEDURAL WALLPAPER</p>
            <h1 className="std-title">Wallpaper engine</h1>
            <p className="std-intro">
              Generate deterministic desktop and mobile wallpapers from 23
              canvas algorithms. Dial in complexity, pick a palette, and export
              clean PNGs up to 8K.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleRegenerate}
            >
              <ArrowsClockwiseIcon
                key={spinTick}
                weight="bold"
                size={16}
                className={spinTick > 0 ? 'wp-spin' : ''}
                aria-hidden="true"
              />
              Randomize seed
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={handleDownload}
            >
              <DownloadSimpleIcon weight="bold" size={17} aria-hidden="true" />
              Download {activeRes.short} PNG
            </button>
          </div>
        </header>

        <div className="wp-layout">
          <aside className="wp-sidebar" aria-label="Wallpaper settings">
            <section className="sapp-card" aria-labelledby="wp-gen-h">
              <div className="wp-section-head">
                <h2 id="wp-gen-h">Generator</h2>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleSurprise}
                >
                  <SparkleIcon weight="fill" size={14} aria-hidden="true" />
                  Surprise me
                </button>
              </div>

              <div>
                <label htmlFor="wp-seed-input" className="sapp-label">
                  Seed
                </label>
                <div className="wp-seed-row">
                  <input
                    id="wp-seed-input"
                    type="text"
                    className="sapp-input is-mono"
                    value={seed}
                    onChange={(e) => setSeed(e.target.value)}
                    placeholder="Enter any seed..."
                  />
                  <button
                    type="button"
                    className="wp-icon-pill"
                    onClick={handleCopySeed}
                    title="Copy seed"
                    aria-label="Copy seed"
                  >
                    <CopySimpleIcon weight="bold" size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="wp-icon-pill"
                    onClick={handleRegenerate}
                    title="Randomize seed"
                    aria-label="Randomize seed"
                  >
                    <ArrowsClockwiseIcon
                      weight="bold"
                      size={16}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="wp-style-select" className="sapp-label">
                  Algorithm ({STYLES.length} styles)
                </label>
                <div className="wp-style-row">
                  <button
                    type="button"
                    className="wp-icon-pill"
                    onClick={() => handleCycleStyle(-1)}
                    aria-label="Previous style"
                    title="Previous style"
                  >
                    <CaretLeftIcon weight="bold" size={16} aria-hidden="true" />
                  </button>
                  <select
                    id="wp-style-select"
                    className="sapp-select"
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                  >
                    {STYLES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="wp-icon-pill"
                    onClick={() => handleCycleStyle(1)}
                    aria-label="Next style"
                    title="Next style"
                  >
                    <CaretRightIcon weight="bold" size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="wp-slider-group">
                <div className="wp-slider-row">
                  <div className="wp-slider-head">
                    <label htmlFor="wp-complexity">Complexity</label>
                    <span className="wp-slider-val">{complexity}%</span>
                  </div>
                  <input
                    id="wp-complexity"
                    type="range"
                    className="sapp-range"
                    min={1}
                    max={100}
                    value={complexity}
                    onChange={(e) => setComplexity(Number(e.target.value))}
                  />
                </div>

                <div className="wp-slider-row">
                  <div className="wp-slider-head">
                    <label htmlFor="wp-noise">Film grain</label>
                    <span className="wp-slider-val">{noise}</span>
                  </div>
                  <input
                    id="wp-noise"
                    type="range"
                    className="sapp-range"
                    min={0}
                    max={50}
                    value={noise}
                    onChange={(e) => setNoise(Number(e.target.value))}
                  />
                </div>
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="wp-palette-h">
              <div className="wp-section-head">
                <h2 id="wp-palette-h">Colour palette</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  {activePresetObj.label}
                </span>
              </div>

              <div className="wp-palettes">
                {COLOR_PRESETS.map((p) => {
                  const swatchList =
                    p.value === 'custom' ? customColors : p.colors;
                  return (
                    <button
                      key={p.value}
                      type="button"
                      className="wp-palette-btn"
                      aria-pressed={preset === p.value}
                      onClick={() => setPreset(p.value)}
                    >
                      <span className="wp-swatch-strip" aria-hidden="true">
                        {swatchList.slice(0, 4).map((c, idx) => (
                          <span key={idx} style={{ backgroundColor: c }} />
                        ))}
                      </span>
                      <span className="wp-palette-name">{p.label}</span>
                    </button>
                  );
                })}
              </div>

              {preset === 'custom' && (
                <div className="wp-custom-colors">
                  <div className="wp-custom-grid">
                    {customColors.map((color, idx) => (
                      <div key={idx} className="wp-color-box">
                        <label htmlFor={`wp-custom-c-${idx}`}>
                          {idx === 2 ? 'Background' : `Accent ${idx + 1}`}
                        </label>
                        <input
                          id={`wp-custom-c-${idx}`}
                          type="color"
                          className="wp-color-input"
                          value={color}
                          onChange={(e) => {
                            const next = [...customColors];
                            next[idx] = e.target.value;
                            setCustomColors(next);
                          }}
                        />
                      </div>
                    ))}
                  </div>
                  <p className="wp-color-hint">
                    The third swatch sets the base canvas background.
                  </p>
                </div>
              )}
            </section>

            <section className="sapp-card" aria-labelledby="wp-res-h">
              <div className="wp-section-head">
                <h2 id="wp-res-h">Export resolution</h2>
              </div>
              <div className="wp-res-pills">
                {RESOLUTIONS.map((res) => (
                  <button
                    key={res.value}
                    type="button"
                    className="wp-res-btn"
                    aria-pressed={resolution === res.value}
                    onClick={() => setResolution(res.value)}
                  >
                    <span className="wp-res-name">{res.short}</span>
                    <span className="wp-res-dim">
                      {res.width} × {res.height}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </aside>

          <div className="wp-stage-col">
            <section
              className="sapp-stage std-flow"
              aria-labelledby="wp-stage-h"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="wp-stage-h" className="sapp-sr">
                Live wallpaper preview
              </h2>

              <div className="wp-stage-bar">
                <div className="wp-stage-chips">
                  <span className="sapp-chip sapp-chip-sage">
                    {activeRes.isPortrait ? (
                      <DeviceMobileIcon
                        weight="bold"
                        size={14}
                        aria-hidden="true"
                      />
                    ) : (
                      <MonitorIcon
                        weight="bold"
                        size={14}
                        aria-hidden="true"
                      />
                    )}
                    {activeRes.width} × {activeRes.height}
                  </span>
                  <span className="sapp-chip sapp-chip-neutral">
                    {activeStyleObj.label}
                  </span>
                  <span className="sapp-chip sapp-chip-brass">
                    Seed: {seed || '—'}
                  </span>
                </div>

                <div className="sapp-tabs" role="group" aria-label="Quick resolutions">
                  {RESOLUTIONS.map((res) => (
                    <button
                      key={res.value}
                      type="button"
                      className={`sapp-tab${resolution === res.value ? ' is-active' : ''}`}
                      aria-pressed={resolution === res.value}
                      onClick={() => setResolution(res.value)}
                    >
                      {res.short}
                    </button>
                  ))}
                </div>
              </div>

              <div className="wp-canvas-shell">
                <div
                  className={`wp-canvas-frame${activeRes.isPortrait ? ' is-portrait' : ''}`}
                  style={{
                    aspectRatio: `${activeRes.width} / ${activeRes.height}`,
                  }}
                >
                  <canvas ref={canvasRef} className="wp-canvas" />
                </div>
              </div>

              <div className="wp-stage-foot">
                <div className="wp-actions">
                  <button
                    type="button"
                    className="sapp-btn-main"
                    onClick={handleDownload}
                  >
                    <DownloadSimpleIcon
                      weight="bold"
                      size={17}
                      aria-hidden="true"
                    />
                    Download PNG ({activeRes.short})
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={handleRegenerate}
                  >
                    <ArrowsClockwiseIcon
                      weight="bold"
                      size={16}
                      aria-hidden="true"
                    />
                    Randomize seed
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
                        Copy preview
                      </>
                    )}
                  </button>
                </div>

                <span className="wp-hints">
                  Press <kbd className="sapp-kbd">R</kbd> for a new seed
                </span>
              </div>
            </section>

            <section className="sapp-card" aria-label="Wallpaper metrics">
              <dl className="sapp-stats">
                <div>
                  <dt>Algorithm</dt>
                  <dd>{activeStyleObj.label}</dd>
                </div>
                <div>
                  <dt>Palette</dt>
                  <dd>{activePresetObj.label}</dd>
                </div>
                <div>
                  <dt>Output</dt>
                  <dd>{activeRes.label}</dd>
                </div>
              </dl>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default WallpaperEnginePage;

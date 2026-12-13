import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  DownloadSimpleIcon,
  ArrowsClockwiseIcon,
  ShuffleIcon,
  PushPinIcon,
  FloppyDiskBackIcon,
  FolderOpenIcon,
  CameraIcon,
  TrashIcon,
  XIcon,
  PlusIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './AlbumCover.css';

const STYLES = [
  { value: 'studioEditorial', label: 'Studio editorial' },
  { value: 'elite', label: 'Minimal print' },
  { value: 'lofi', label: 'Lo-fi vinyl' },
  { value: 'cassette', label: 'Cassette deck' },
  { value: 'glassy', label: 'Glassy flux' },
  { value: 'detective', label: 'Archival noir' },
  { value: 'punkZine', label: 'Punk zine' },
  { value: 'vaporwave', label: 'Vaporwave dusk' },
  { value: 'brutalist', label: 'Technical grid' },
];

const BG_MODES = [
  { value: 'editorialArch', label: 'Editorial arch' },
  { value: 'color', label: 'Solid paper' },
  { value: 'waves', label: 'Abstract waves' },
  { value: 'topo', label: 'Topographic rings' },
  { value: 'vinyl', label: 'Vinyl grooves' },
  { value: 'halftone', label: 'Halftone dots' },
  { value: 'cassetteBg', label: 'Cassette window' },
  { value: 'glass', label: 'Iridescent blur' },
  { value: 'sunsetGrad', label: 'Sunset horizon' },
  { value: 'generative', label: 'Geometric blocks' },
];

const FONTS = [
  { value: 'Playfair Display', label: 'Playfair Display' },
  { value: 'Inter', label: 'Inter Sans' },
  { value: 'Arvo', label: 'Arvo Serif' },
  { value: 'Space Mono', label: 'Space Mono' },
  { value: 'JetBrains Mono', label: 'JetBrains Mono' },
];

const ALIGN_OPTIONS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
  { value: 'vertical', label: 'Vertical' },
];

const EXPORT_SIZES = [
  { value: 1500, label: '1500 px' },
  { value: 3000, label: '3000 px' },
  { value: 4000, label: '4000 px' },
];

const FIELD_META = [
  { key: 'albumTitle', label: 'Album title' },
  { key: 'artistName', label: 'Artist name' },
  { key: 'labelName', label: 'Label credit' },
  { key: 'catalogNo', label: 'Catalog no.' },
];

const ASSET_LABELS = {
  barcode: 'Barcode',
  polaroid: 'Polaroid frame',
  sticker: 'Vinyl sticker',
  frame: 'Corner frame',
};

const STYLE_DEFAULTS = {
  studioEditorial: {
    bgMode: 'editorialArch',
    primaryColor: '#faf7f0',
    accentColor: '#3f7a5c',
    titleFont: 'Playfair Display',
    titleSize: 74,
    artistFont: 'Inter',
    artistSize: 22,
    gridOpacity: 0.04,
  },
  elite: {
    bgMode: 'color',
    primaryColor: '#f5f2eb',
    accentColor: '#16130f',
    titleFont: 'Playfair Display',
    titleSize: 80,
    artistFont: 'Inter',
    artistSize: 20,
    gridOpacity: 0.04,
  },
  lofi: {
    bgMode: 'vinyl',
    primaryColor: '#1c1916',
    accentColor: '#e3b65b',
    titleFont: 'Playfair Display',
    titleSize: 66,
    artistFont: 'Inter',
    artistSize: 18,
    gridOpacity: 0.03,
  },
  cassette: {
    bgMode: 'cassetteBg',
    primaryColor: '#1a1816',
    accentColor: '#e8d5b7',
    titleFont: 'Space Mono',
    titleSize: 54,
    artistFont: 'Space Mono',
    artistSize: 18,
    gridOpacity: 0.05,
  },
  glassy: {
    bgMode: 'glass',
    primaryColor: '#4f46e5',
    accentColor: '#ffffff',
    titleFont: 'Playfair Display',
    titleSize: 72,
    artistFont: 'Arvo',
    artistSize: 22,
    gridOpacity: 0.06,
  },
  detective: {
    bgMode: 'topo',
    primaryColor: '#2b1d12',
    accentColor: '#d2a679',
    titleFont: 'Arvo',
    titleSize: 54,
    artistFont: 'Space Mono',
    artistSize: 20,
    gridOpacity: 0.08,
  },
  punkZine: {
    bgMode: 'halftone',
    primaryColor: '#f5f0e1',
    accentColor: '#c9362b',
    titleFont: 'Arvo',
    titleSize: 70,
    artistFont: 'JetBrains Mono',
    artistSize: 22,
    gridOpacity: 0.06,
  },
  vaporwave: {
    bgMode: 'sunsetGrad',
    primaryColor: '#1a0533',
    accentColor: '#ff71ce',
    titleFont: 'Playfair Display',
    titleSize: 74,
    artistFont: 'Inter',
    artistSize: 20,
    gridOpacity: 0.04,
  },
  brutalist: {
    bgMode: 'generative',
    primaryColor: '#16130f',
    accentColor: '#3f7a5c',
    titleFont: 'JetBrains Mono',
    titleSize: 58,
    artistFont: 'JetBrains Mono',
    artistSize: 22,
    gridOpacity: 0.1,
  },
};

const CURATED_PRESETS = [
  {
    id: 'daylight-press',
    name: 'Daylight press',
    style: 'studioEditorial',
    bgMode: 'editorialArch',
    primaryColor: '#faf7f0',
    accentColor: '#3f7a5c',
    noiseOpacity: 0.06,
    gridOpacity: 0.04,
    titleFont: 'Playfair Display',
    titleSize: 74,
    artistFont: 'Inter',
    artistSize: 22,
  },
  {
    id: 'terracotta-note',
    name: 'Terracotta note',
    style: 'studioEditorial',
    bgMode: 'waves',
    primaryColor: '#f6efe5',
    accentColor: '#c96442',
    noiseOpacity: 0.07,
    gridOpacity: 0.03,
    titleFont: 'Arvo',
    titleSize: 68,
    artistFont: 'Space Mono',
    artistSize: 20,
  },
  {
    id: 'botanical-sleeve',
    name: 'Botanical sleeve',
    style: 'lofi',
    bgMode: 'topo',
    primaryColor: '#1d3126',
    accentColor: '#e6dfd3',
    noiseOpacity: 0.06,
    gridOpacity: 0.03,
    titleFont: 'Playfair Display',
    titleSize: 72,
    artistFont: 'Inter',
    artistSize: 20,
  },
  {
    id: 'brass-evening',
    name: 'Brass evening',
    style: 'lofi',
    bgMode: 'vinyl',
    primaryColor: '#1c1916',
    accentColor: '#e3b65b',
    noiseOpacity: 0.05,
    gridOpacity: 0.02,
    titleFont: 'Playfair Display',
    titleSize: 66,
    artistFont: 'Inter',
    artistSize: 18,
  },
  {
    id: 'cassette-demo',
    name: 'Cassette demo',
    style: 'cassette',
    bgMode: 'cassetteBg',
    primaryColor: '#1a1816',
    accentColor: '#e8d5b7',
    noiseOpacity: 0.08,
    gridOpacity: 0.04,
    titleFont: 'Space Mono',
    titleSize: 54,
    artistFont: 'Space Mono',
    artistSize: 18,
  },
  {
    id: 'zine-issue',
    name: 'Zine issue',
    style: 'punkZine',
    bgMode: 'halftone',
    primaryColor: '#f5f0e1',
    accentColor: '#c9362b',
    noiseOpacity: 0.09,
    gridOpacity: 0.05,
    titleFont: 'Arvo',
    titleSize: 70,
    artistFont: 'JetBrains Mono',
    artistSize: 22,
  },
  {
    id: 'prism-dusk',
    name: 'Prism dusk',
    style: 'vaporwave',
    bgMode: 'sunsetGrad',
    primaryColor: '#1a0533',
    accentColor: '#ff71ce',
    noiseOpacity: 0.05,
    gridOpacity: 0.04,
    titleFont: 'Playfair Display',
    titleSize: 74,
    artistFont: 'Inter',
    artistSize: 20,
  },
  {
    id: 'glass-horizon',
    name: 'Glass horizon',
    style: 'glassy',
    bgMode: 'glass',
    primaryColor: '#4f46e5',
    accentColor: '#ffffff',
    noiseOpacity: 0.04,
    gridOpacity: 0.05,
    titleFont: 'Playfair Display',
    titleSize: 72,
    artistFont: 'Arvo',
    artistSize: 22,
  },
];

const RANDOM_PALETTES = [
  ['#faf7f0', '#3f7a5c'],
  ['#f6efe5', '#c96442'],
  ['#f5f2eb', '#16130f'],
  ['#1d3126', '#e6dfd3'],
  ['#1c1916', '#e3b65b'],
  ['#2b1d12', '#d2a679'],
  ['#f5f0e1', '#c9362b'],
  ['#1e293b', '#e2e8f0'],
  ['#231f20', '#c96442'],
  ['#ede9e0', '#365c97'],
];

const INITIAL_INPUTS = {
  albumTitle: {
    text: 'MORNING LIGHT',
    x: 50,
    y: 41,
    size: 74,
    font: 'Playfair Display',
    align: 'center',
  },
  artistName: {
    text: 'FEZCODE ENSEMBLE',
    x: 50,
    y: 51,
    size: 22,
    font: 'Inter',
    align: 'center',
  },
  labelName: {
    text: '© 2026 FEZCODEX STUDIO PRESS',
    x: 50,
    y: 91,
    size: 12,
    font: 'Space Mono',
    align: 'center',
  },
  catalogNo: {
    text: 'FCX-049-LP',
    x: 92,
    y: 50,
    size: 11,
    font: 'Space Mono',
    align: 'vertical',
  },
};

const AlbumCoverPage = () => {
  const { addToast } = useToast();
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const [activePreset, setActivePreset] = useState('daylight-press');
  const [activeTab, setActiveTab] = useState('style');
  const [activeField, setActiveField] = useState('albumTitle');

  const [style, setStyle] = useState('studioEditorial');
  const [bgMode, setBgMode] = useState('editorialArch');
  const [primaryColor, setPrimaryColor] = useState('#faf7f0');
  const [accentColor, setAccentColor] = useState('#3f7a5c');
  const [bgImage, setBgImage] = useState(null);
  const [seed, setSeed] = useState(0.42);
  const [noiseOpacity, setNoiseOpacity] = useState(0.06);
  const [gridOpacity, setGridOpacity] = useState(0.04);
  const [inputs, setInputs] = useState(INITIAL_INPUTS);
  const [assets, setAssets] = useState([]);
  const [exportSize, setExportSize] = useState(3000);
  const [stickyPreview, setStickyPreview] = useState(true);
  const [dialogMode, setDialogMode] = useState(null); // 'save' | 'load' | null

  useEffect(() => {
    if (!dialogMode) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setDialogMode(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialogMode]);

  const applyPreset = (preset) => {
    setActivePreset(preset.id);
    setStyle(preset.style);
    setBgMode(preset.bgMode);
    setPrimaryColor(preset.primaryColor);
    setAccentColor(preset.accentColor);
    setNoiseOpacity(preset.noiseOpacity);
    setGridOpacity(preset.gridOpacity);
    setInputs((prev) => ({
      ...prev,
      albumTitle: {
        ...prev.albumTitle,
        font: preset.titleFont,
        size: preset.titleSize,
      },
      artistName: {
        ...prev.artistName,
        font: preset.artistFont,
        size: preset.artistSize,
      },
    }));
  };

  const handleStyleChange = (nextStyle) => {
    setActivePreset(null);
    setStyle(nextStyle);
    const defaults = STYLE_DEFAULTS[nextStyle];
    if (!defaults) return;
    setBgMode(defaults.bgMode);
    setPrimaryColor(defaults.primaryColor);
    setAccentColor(defaults.accentColor);
    setGridOpacity(defaults.gridOpacity);
    setInputs((prev) => ({
      ...prev,
      albumTitle: {
        ...prev.albumTitle,
        font: defaults.titleFont,
        size: defaults.titleSize,
      },
      artistName: {
        ...prev.artistName,
        font: defaults.artistFont,
        size: defaults.artistSize,
      },
    }));
  };

  const handleRandomizeCover = () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const nextStyle = pick(STYLES).value;
    const nextBg = pick(BG_MODES).value;
    const [nextPrimary, nextAccent] = pick(RANDOM_PALETTES);
    const titleFont = pick(FONTS).value;
    const artistFont = pick(FONTS).value;

    setActivePreset(null);
    setStyle(nextStyle);
    setBgMode(nextBg);
    setPrimaryColor(nextPrimary);
    setAccentColor(nextBg === 'glass' ? '#ffffff' : nextAccent);
    setSeed(Math.random());
    setNoiseOpacity(Number((0.03 + Math.random() * 0.08).toFixed(2)));
    setGridOpacity(Number((Math.random() * 0.09).toFixed(2)));
    setInputs((prev) => ({
      ...prev,
      albumTitle: {
        ...prev.albumTitle,
        font: titleFont,
        size: 56 + Math.floor(Math.random() * 26),
      },
      artistName: {
        ...prev.artistName,
        font: artistFont,
        size: 16 + Math.floor(Math.random() * 10),
      },
    }));
  };

  const handleInputChange = (key, field, value) => {
    setInputs((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: value },
    }));
  };

  const addAsset = (type) => {
    const newAsset = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      type,
      x: type === 'barcode' ? 22 : type === 'sticker' ? 80 : 50,
      y: type === 'barcode' ? 84 : type === 'sticker' ? 20 : 50,
      width: type === 'barcode' ? 24 : type === 'frame' ? 76 : 22,
      height: type === 'barcode' ? 12 : type === 'frame' ? 76 : 22,
      rotation: type === 'polaroid' ? -4 : 0,
      opacity: 1,
    };
    setAssets((prev) => [...prev, newAsset]);
  };

  const updateAsset = (id, patch) => {
    setAssets((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const drawAlbum = useCallback(
    (ctx, width, height) => {
      const scale = width / 1000;
      const rng = (s) => {
        let v = (s + 0.137) * 12345.678;
        return () => {
          v = (v * 987.654) % 1;
          return Math.abs(v);
        };
      };
      const getRand = rng(seed);

      // 1. Background Layer
      ctx.fillStyle = primaryColor;
      ctx.fillRect(0, 0, width, height);

      if (bgMode === 'editorialArch') {
        // Warm Studio modernist arch & sunlit horizon motif
        ctx.save();
        const archW = width * 0.56;
        const archH = height * 0.62;
        const archX = (width - archW) / 2;
        const archY = height * 0.19;
        const radius = archW / 2;

        ctx.fillStyle = accentColor;
        ctx.globalAlpha = 0.12;
        ctx.beginPath();
        ctx.arc(width / 2, archY + radius, radius, Math.PI, 0, false);
        ctx.lineTo(archX + archW, archY + archH);
        ctx.lineTo(archX, archY + archH);
        ctx.closePath();
        ctx.fill();

        // Sun / brass disc
        ctx.globalAlpha = 0.2;
        const discX = width * (0.28 + getRand() * 0.44);
        const discY = height * (0.26 + getRand() * 0.18);
        ctx.beginPath();
        ctx.arc(discX, discY, 110 * scale, 0, Math.PI * 2);
        ctx.fill();

        // Subtle horizontal rule lines
        ctx.strokeStyle = accentColor;
        ctx.globalAlpha = 0.18;
        ctx.lineWidth = 1.5 * scale;
        ctx.beginPath();
        ctx.moveTo(width * 0.12, height * 0.81);
        ctx.lineTo(width * 0.88, height * 0.81);
        ctx.stroke();
        ctx.restore();
      } else if (bgMode === 'glass') {
        const bgGradient = ctx.createLinearGradient(0, 0, width, height);
        bgGradient.addColorStop(0, '#6366f1');
        bgGradient.addColorStop(0.5, '#a855f7');
        bgGradient.addColorStop(1, '#ec4899');
        ctx.fillStyle = bgGradient;
        ctx.fillRect(0, 0, width, height);
        const drawBlob = (x, y, r, color) => {
          ctx.save();
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.filter = `blur(${Math.round(80 * scale)}px)`;
          ctx.globalAlpha = 0.42;
          ctx.fill();
          ctx.restore();
        };
        drawBlob(width * 0.2, height * 0.2, 300 * scale, '#c084fc');
        drawBlob(width * 0.8, height * 0.12, 250 * scale, '#facc15');
      } else if (bgMode === 'waves') {
        ctx.save();
        ctx.strokeStyle = accentColor;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 1.4 * scale;
        for (let i = 0; i < 48; i++) {
          ctx.beginPath();
          ctx.moveTo(0, height * (i / 48));
          for (let x = 0; x <= width; x += 10 * scale) {
            const y =
              height * (i / 48) +
              Math.sin((x / scale) * 0.01 + i + seed * 8) * 44 * scale;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();
      } else if (bgMode === 'topo') {
        ctx.save();
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 1.5 * scale;
        ctx.globalAlpha = 0.26;
        for (let i = 0; i < 20; i++) {
          ctx.beginPath();
          ctx.arc(
            width / 2,
            height / 2,
            (i * 48 + seed * 90) * scale,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }
        ctx.restore();
      } else if (bgMode === 'generative') {
        ctx.save();
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 2 * scale;
        ctx.globalAlpha = 0.22;
        for (let i = 0; i < 12; i++) {
          const size = (120 + getRand() * 180) * scale;
          ctx.strokeRect(
            getRand() * (width - size),
            getRand() * (height - size),
            size,
            size,
          );
        }
        ctx.restore();
      } else if (bgMode === 'cassetteBg') {
        ctx.save();
        const cGrad = ctx.createLinearGradient(0, 0, 0, height);
        cGrad.addColorStop(0, '#2a2420');
        cGrad.addColorStop(1, '#0e0c0a');
        ctx.fillStyle = cGrad;
        ctx.fillRect(0, 0, width, height);

        const winY = height * 0.58;
        const winH = height * 0.28;
        const winX = width * 0.15;
        const winW = width * 0.7;
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.roundRect(winX, winY, winW, winH, 40 * scale);
        ctx.fill();
        ctx.strokeStyle = accentColor;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 2 * scale;
        ctx.beginPath();
        ctx.roundRect(winX, winY, winW, winH, 40 * scale);
        ctx.stroke();

        const reelR = 55 * scale;
        const reelCY = winY + winH / 2;
        const r1x = winX + winW * 0.28;
        const r2x = winX + winW * 0.72;
        [r1x, r2x].forEach((rx) => {
          ctx.globalAlpha = 0.22;
          ctx.strokeStyle = accentColor;
          ctx.lineWidth = 2 * scale;
          ctx.beginPath();
          ctx.arc(rx, reelCY, reelR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(rx, reelCY, 18 * scale, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 0.1;
          for (let s = 0; s < 3; s++) {
            const a = (s * Math.PI * 2) / 3;
            ctx.beginPath();
            ctx.moveTo(
              rx + Math.cos(a) * 18 * scale,
              reelCY + Math.sin(a) * 18 * scale,
            );
            ctx.lineTo(
              rx + Math.cos(a) * reelR,
              reelCY + Math.sin(a) * reelR,
            );
            ctx.stroke();
          }
        });
        ctx.globalAlpha = 0.08;
        ctx.lineWidth = 1 * scale;
        ctx.beginPath();
        ctx.moveTo(r1x + reelR, reelCY);
        ctx.lineTo(r2x - reelR, reelCY);
        ctx.stroke();

        ctx.globalAlpha = 0.2;
        ctx.fillStyle = accentColor;
        ctx.font = `500 ${12 * scale}px "Space Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(
          'SIDE A  ·  TYPE II  ·  CrO₂  ·  DOLBY NR',
          width / 2,
          winY + winH + 22 * scale,
        );
        ctx.globalAlpha = 0.1;
        ctx.fillRect(width * 0.1, height * 0.06, width * 0.8, 4 * scale);
        ctx.restore();
      } else if (bgMode === 'sunsetGrad') {
        const sGrad = ctx.createLinearGradient(0, 0, 0, height);
        sGrad.addColorStop(0, '#0d0221');
        sGrad.addColorStop(0.3, '#261447');
        sGrad.addColorStop(0.5, '#6b1d5e');
        sGrad.addColorStop(0.65, '#d4458b');
        sGrad.addColorStop(0.8, '#ff8c69');
        sGrad.addColorStop(1, '#f9dc5c');
        ctx.fillStyle = sGrad;
        ctx.fillRect(0, 0, width, height);

        ctx.save();
        const sunY = height * 0.52;
        const sunR = 140 * scale;
        const sunGrad = ctx.createRadialGradient(
          width / 2,
          sunY,
          0,
          width / 2,
          sunY,
          sunR,
        );
        sunGrad.addColorStop(0, '#ff6ec7');
        sunGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = sunGrad;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(width / 2, sunY, sunR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = 0.16;
        for (let i = 0; i < 8; i++) {
          const ly = sunY - sunR + (i * (sunR * 2)) / 8;
          ctx.fillStyle = '#0d0221';
          ctx.fillRect(0, ly, width, 3 * scale);
        }
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = '#ff71ce';
        ctx.globalAlpha = 0.18;
        ctx.lineWidth = 1 * scale;
        const horizon = height * 0.7;
        for (let i = 0; i < 15; i++) {
          const t = i / 15;
          const ly = horizon + t * t * (height - horizon);
          ctx.beginPath();
          ctx.moveTo(0, ly);
          ctx.lineTo(width, ly);
          ctx.stroke();
        }
        for (let i = -8; i <= 8; i++) {
          const bx = width / 2 + i * (width / 8);
          ctx.beginPath();
          ctx.moveTo(width / 2, horizon);
          ctx.lineTo(bx, height);
          ctx.stroke();
        }
        ctx.restore();
      } else if (bgMode === 'halftone') {
        ctx.save();
        const dotSpacing = 18 * scale;
        const maxDotR = 6 * scale;
        ctx.fillStyle = accentColor;
        ctx.globalAlpha = 0.14;
        for (let x = 0; x < width; x += dotSpacing) {
          for (let y = 0; y < height; y += dotSpacing) {
            const dist =
              Math.hypot(x - width / 2, y - height / 2) / (width * 0.7);
            const r = maxDotR * (1 - dist * 0.7);
            if (r > 0.5) {
              ctx.beginPath();
              ctx.arc(x, y, r, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = accentColor;
        ctx.globalAlpha = 0.06;
        ctx.lineWidth = 1 * scale;
        for (let i = -20; i < 40; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 60 * scale, 0);
          ctx.lineTo(i * 60 * scale - height, height);
          ctx.stroke();
        }
        ctx.restore();
      } else if (bgMode === 'vinyl') {
        ctx.save();
        ctx.strokeStyle = accentColor;
        const cx = width / 2;
        const cy = height / 2;
        const maxR = width * 0.48;
        for (let i = 0; i < 80; i++) {
          const r = 30 * scale + (i / 80) * maxR;
          ctx.globalAlpha = 0.04 + (i % 4 === 0 ? 0.05 : 0);
          ctx.lineWidth = (0.5 + (i % 3) * 0.3) * scale;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.arc(cx, cy, 60 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.24;
        ctx.fillStyle = primaryColor;
        ctx.beginPath();
        ctx.arc(cx, cy, 8 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.04;
        const refGrad = ctx.createLinearGradient(0, 0, width, height);
        refGrad.addColorStop(0, 'transparent');
        refGrad.addColorStop(0.45, '#ffffff');
        refGrad.addColorStop(0.55, '#ffffff');
        refGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = refGrad;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      if (bgImage) {
        ctx.save();
        ctx.globalAlpha = style === 'detective' ? 0.82 : 1;
        if (style === 'detective') {
          ctx.filter = 'grayscale(100%) sepia(50%) contrast(150%)';
        }
        const imgRatio = bgImage.width / bgImage.height;
        const canvasRatio = width / height;
        let dw;
        let dh;
        let dx;
        let dy;
        if (imgRatio > canvasRatio) {
          dh = height;
          dw = height * imgRatio;
          dx = (width - dw) / 2;
          dy = 0;
        } else {
          dw = width;
          dh = width / imgRatio;
          dx = 0;
          dy = (height - dh) / 2;
        }
        ctx.drawImage(bgImage, dx, dy, dw, dh);
        ctx.restore();
      }

      // 2. Grid Layer
      if (gridOpacity > 0) {
        ctx.save();
        ctx.strokeStyle = accentColor;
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
        ctx.restore();
      }

      // 3. Assets Layer
      assets.forEach((asset) => {
        ctx.save();
        const ax = (asset.x / 100) * width;
        const ay = (asset.y / 100) * height;
        const aw = (asset.width / 100) * width;
        const ah = (asset.height / 100) * height;
        ctx.translate(ax, ay);
        ctx.rotate(asset.rotation * (Math.PI / 180));
        ctx.globalAlpha = asset.opacity;
        ctx.fillStyle = accentColor;
        ctx.strokeStyle = accentColor;

        if (asset.type === 'barcode') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-aw / 2, -ah / 2, aw, ah);
          ctx.fillStyle = '#16130f';
          let bx = -aw / 2 + 5 * scale;
          while (bx < aw / 2 - 5 * scale) {
            const w = (1 + Math.floor(getRand() * 4)) * scale;
            if (getRand() > 0.3) {
              ctx.fillRect(bx, -ah / 2 + 5 * scale, w, ah - 18 * scale);
            }
            bx += w + (1 + getRand() * 2) * scale;
          }
          ctx.font = `${Math.max(8 * scale, ah / 8)}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText(
            String(Math.floor(100000000 + getRand() * 899999999)),
            0,
            ah / 2 - 3 * scale,
          );
        } else if (asset.type === 'polaroid') {
          ctx.fillStyle = '#fefefe';
          ctx.shadowBlur = 20 * scale;
          ctx.shadowColor = 'rgba(0,0,0,0.35)';
          ctx.fillRect(-aw / 2, -ah / 2, aw, ah);
          ctx.shadowBlur = 0;

          ctx.fillStyle = '#181512';
          const innerW = aw * 0.85;
          const innerH = ah * 0.74;
          ctx.fillRect(
            -innerW / 2,
            -ah / 2 + (aw - innerW) / 2,
            innerW,
            innerH,
          );

          ctx.strokeStyle = '#e5e2dc';
          ctx.lineWidth = 1.2 * scale;
          ctx.beginPath();
          ctx.moveTo(-innerW / 2, ah / 2 - 14 * scale);
          ctx.lineTo(innerW / 2, ah / 2 - 14 * scale);
          ctx.stroke();
        } else if (asset.type === 'sticker') {
          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, aw / 2);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.5, accentColor);
          grad.addColorStop(1, primaryColor);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, aw / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 2 * scale;
          ctx.stroke();
        } else if (asset.type === 'frame') {
          ctx.strokeStyle = accentColor;
          ctx.lineWidth = 2.5 * scale;
          const s = aw / 4;
          ctx.beginPath();
          ctx.moveTo(-aw / 2, -ah / 2 + s);
          ctx.lineTo(-aw / 2, -ah / 2);
          ctx.lineTo(-aw / 2 + s, -ah / 2);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(aw / 2 - s, -ah / 2);
          ctx.lineTo(aw / 2, -ah / 2);
          ctx.lineTo(aw / 2, -ah / 2 + s);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(-aw / 2, ah / 2 - s);
          ctx.lineTo(-aw / 2, ah / 2);
          ctx.lineTo(-aw / 2 + s, ah / 2);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(aw / 2 - s, ah / 2);
          ctx.lineTo(aw / 2, ah / 2);
          ctx.lineTo(aw / 2, ah / 2 - s);
          ctx.stroke();
        }
        ctx.restore();
      });

      // 4. Typography Layer
      Object.entries(inputs).forEach(([, config]) => {
        ctx.save();
        ctx.fillStyle = style === 'glassy' ? '#ffffff' : accentColor;
        const weight =
          style === 'brutalist' || style === 'studioEditorial' ? '700' : '500';
        ctx.font = `${weight} ${config.size * scale}px "${config.font}", serif`;
        const x = (config.x / 100) * width;
        const y = (config.y / 100) * height;

        if (config.align === 'vertical') {
          ctx.translate(x, y);
          ctx.rotate(Math.PI / 2);
          ctx.textAlign = 'center';
          ctx.fillText(config.text.toUpperCase(), 0, 0);
        } else {
          ctx.textAlign = config.align;
          ctx.fillText(config.text.toUpperCase(), x, y);
        }
        ctx.restore();
      });

      // 5. Film / Paper Grain Layer
      if (noiseOpacity > 0) {
        const noiseSize = 200;
        const noiseCanvas = document.createElement('canvas');
        noiseCanvas.width = noiseSize;
        noiseCanvas.height = noiseSize;
        const nCtx = noiseCanvas.getContext('2d');
        const nData = nCtx.createImageData(noiseSize, noiseSize);
        for (let i = 0; i < nData.data.length; i += 4) {
          const v = Math.floor(getRand() * 255);
          nData.data[i] = v;
          nData.data[i + 1] = v;
          nData.data[i + 2] = v;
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

      // 6. Frame Overlays
      ctx.save();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 8 * scale;
      const fPad = 42 * scale;
      const fw = width - fPad * 2;
      const fh = height - fPad * 2;

      if (style === 'studioEditorial') {
        ctx.lineWidth = 2.5 * scale;
        ctx.globalAlpha = 0.55;
        ctx.strokeRect(fPad, fPad, fw, fh);
        ctx.lineWidth = 1 * scale;
        ctx.globalAlpha = 0.25;
        ctx.strokeRect(
          fPad + 10 * scale,
          fPad + 10 * scale,
          fw - 20 * scale,
          fh - 20 * scale,
        );
      } else if (style === 'glassy') {
        const r = 60 * scale;
        ctx.beginPath();
        ctx.moveTo(fPad + r, fPad);
        ctx.lineTo(fPad + fw - r, fPad);
        ctx.quadraticCurveTo(fPad + fw, fPad, fPad + fw, fPad + r);
        ctx.lineTo(fPad + fw, fPad + fh - r);
        ctx.quadraticCurveTo(fPad + fw, fPad + fh, fPad + fw - r, fPad + fh);
        ctx.lineTo(fPad + r, fPad + fh);
        ctx.quadraticCurveTo(fPad, fPad + fh, fPad, fPad + fh - r);
        ctx.lineTo(fPad, fPad + r);
        ctx.quadraticCurveTo(fPad, fPad, fPad + r, fPad);
        ctx.stroke();
      } else if (style === 'brutalist') {
        ctx.strokeRect(fPad, fPad, fw, fh);
        ctx.lineWidth = 2 * scale;
        ctx.beginPath();
        ctx.moveTo(width / 2, 0);
        ctx.lineTo(width / 2, fPad);
        ctx.moveTo(width / 2, height);
        ctx.lineTo(width / 2, height - fPad);
        ctx.moveTo(0, height / 2);
        ctx.lineTo(fPad, height / 2);
        ctx.moveTo(width, height / 2);
        ctx.lineTo(width - fPad, height / 2);
        ctx.stroke();
      } else if (style === 'detective') {
        ctx.lineWidth = 4 * scale;
        ctx.setLineDash([20 * scale, 10 * scale]);
        ctx.strokeRect(fPad, fPad, fw, fh);
      } else if (style === 'cassette') {
        ctx.lineWidth = 3 * scale;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.roundRect(fPad, fPad, fw, fh, 12 * scale);
        ctx.stroke();
        const screwOff = 28 * scale;
        const screwR = 6 * scale;
        [
          [fPad + screwOff, fPad + screwOff],
          [fPad + fw - screwOff, fPad + screwOff],
          [fPad + screwOff, fPad + fh - screwOff],
          [fPad + fw - screwOff, fPad + fh - screwOff],
        ].forEach(([sx, sy]) => {
          ctx.beginPath();
          ctx.arc(sx, sy, screwR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(sx - screwR * 0.6, sy);
          ctx.lineTo(sx + screwR * 0.6, sy);
          ctx.stroke();
        });
      } else if (style === 'vaporwave') {
        ctx.save();
        ctx.shadowBlur = 20 * scale;
        ctx.shadowColor = accentColor;
        ctx.lineWidth = 3 * scale;
        ctx.strokeRect(fPad, fPad, fw, fh);
        ctx.restore();
        ctx.lineWidth = 1 * scale;
        ctx.globalAlpha = 0.4;
        ctx.strokeRect(
          fPad + 10 * scale,
          fPad + 10 * scale,
          fw - 20 * scale,
          fh - 20 * scale,
        );
      } else if (style === 'punkZine') {
        ctx.lineWidth = 4 * scale;
        ctx.globalAlpha = 0.82;
        const jag = 4 * scale;
        ctx.beginPath();
        ctx.moveTo(fPad, fPad);
        for (let x = fPad; x <= fPad + fw; x += 12 * scale) {
          ctx.lineTo(x, fPad + (getRand() - 0.5) * jag);
        }
        for (let y = fPad; y <= fPad + fh; y += 12 * scale) {
          ctx.lineTo(fPad + fw + (getRand() - 0.5) * jag, y);
        }
        for (let x = fPad + fw; x >= fPad; x -= 12 * scale) {
          ctx.lineTo(x, fPad + fh + (getRand() - 0.5) * jag);
        }
        for (let y = fPad + fh; y >= fPad; y -= 12 * scale) {
          ctx.lineTo(fPad + (getRand() - 0.5) * jag, y);
        }
        ctx.closePath();
        ctx.stroke();
      } else if (style === 'lofi') {
        ctx.lineWidth = 2 * scale;
        ctx.globalAlpha = 0.2;
        ctx.beginPath();
        ctx.arc(
          width / 2,
          height / 2,
          Math.min(fw, fh) / 2 + 5 * scale,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
        ctx.globalAlpha = 0.08;
        ctx.beginPath();
        ctx.arc(
          width / 2,
          height / 2,
          Math.min(fw, fh) / 2 - 10 * scale,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
      ctx.restore();
    },
    [
      style,
      bgMode,
      primaryColor,
      accentColor,
      bgImage,
      seed,
      noiseOpacity,
      gridOpacity,
      inputs,
      assets,
    ],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const previewSize = 1000;
    canvas.width = previewSize;
    canvas.height = previewSize;
    drawAlbum(ctx, previewSize, previewSize);
  }, [drawAlbum]);

  const handleDownload = () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = exportSize;
    canvas.height = exportSize;
    drawAlbum(ctx, exportSize, exportSize);

    const slug = (inputs.albumTitle.text || 'album-cover')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const link = document.createElement('a');
    link.download = `${slug || 'album-cover'}-${exportSize}px.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
    addToast({
      title: 'Cover exported',
      message: `Saved ${exportSize}×${exportSize} px PNG artwork.`,
      type: 'success',
    });
  };

  const handleConfirmSave = () => {
    try {
      localStorage.setItem(
        'album_preset',
        JSON.stringify({
          style,
          bgMode,
          primaryColor,
          accentColor,
          noiseOpacity,
          gridOpacity,
          seed,
          inputs,
          assets,
        }),
      );
      setDialogMode(null);
      addToast({
        title: 'Preset saved',
        message: 'Stored your current cover layout locally.',
        type: 'success',
      });
    } catch {
      setDialogMode(null);
      addToast({
        title: 'Save failed',
        message: 'Browser storage is unavailable.',
        type: 'error',
      });
    }
  };

  const handleConfirmLoad = () => {
    try {
      const raw = localStorage.getItem('album_preset');
      if (!raw) {
        setDialogMode(null);
        addToast({
          title: 'Nothing saved yet',
          message: 'Save a cover layout first before restoring.',
          type: 'info',
        });
        return;
      }
      const parsed = JSON.parse(raw);
      setActivePreset(null);
      if (parsed.style) setStyle(parsed.style);
      if (parsed.bgMode) setBgMode(parsed.bgMode);
      if (parsed.primaryColor) setPrimaryColor(parsed.primaryColor);
      if (parsed.accentColor) setAccentColor(parsed.accentColor);
      if (typeof parsed.noiseOpacity === 'number') {
        setNoiseOpacity(parsed.noiseOpacity);
      }
      if (typeof parsed.gridOpacity === 'number') {
        setGridOpacity(parsed.gridOpacity);
      }
      if (typeof parsed.seed === 'number') setSeed(parsed.seed);
      if (parsed.inputs) setInputs(parsed.inputs);
      if (Array.isArray(parsed.assets)) setAssets(parsed.assets);
      setDialogMode(null);
      addToast({
        title: 'Preset restored',
        message: 'Loaded your saved cover layout.',
        type: 'success',
      });
    } catch {
      setDialogMode(null);
      addToast({
        title: 'Load failed',
        message: 'Saved preset could not be read.',
        type: 'error',
      });
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => setBgImage(img);
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  const currentFieldConfig = inputs[activeField] || inputs.albumTitle;
  const activeStyleLabel =
    STYLES.find((s) => s.value === style)?.label || 'Custom';

  return (
    <StudioSurface>
      <Seo
        title="Album Cover Studio | Fezcodex"
        description="Design square-format album covers with curated editorial presets, layered textures, and high-resolution PNG export."
        keywords={[
          'album cover',
          'cover art',
          'design studio',
          'music art',
          'fezcodex',
        ]}
      />

      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DESIGN · COVER STUDIO</p>
            <h1 className="std-title">Album cover studio</h1>
            <p className="std-intro">
              Compose square-format sleeve artwork with curated Studio presets,
              layered textures, and streaming-ready high-resolution PNG export.
            </p>
          </div>

          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleRandomizeCover}
            >
              <ShuffleIcon weight="bold" size={16} aria-hidden="true" />
              Randomize
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => setDialogMode('load')}
            >
              <FolderOpenIcon weight="bold" size={16} aria-hidden="true" />
              Load
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => setDialogMode('save')}
            >
              <FloppyDiskBackIcon weight="bold" size={16} aria-hidden="true" />
              Save
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={handleDownload}
            >
              <DownloadSimpleIcon weight="bold" size={16} aria-hidden="true" />
              Export PNG
            </button>
          </div>
        </header>

        <div
          className="sapp-bar ac-presets-bar"
          role="group"
          aria-label="Curated cover presets"
        >
          <span className="ac-presets-label">Curated presets</span>
          {CURATED_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="ac-preset-pill"
              aria-pressed={activePreset === preset.id}
              onClick={() => applyPreset(preset)}
            >
              <span className="ac-swatch-pair" aria-hidden="true">
                <span
                  className="ac-swatch-half"
                  style={{ background: preset.primaryColor }}
                />
                <span
                  className="ac-swatch-half"
                  style={{ background: preset.accentColor }}
                />
              </span>
              {preset.name}
            </button>
          ))}
        </div>

        <div className="ac-layout">
          <aside className="ac-sidebar" aria-label="Cover controls">
            <section className="sapp-card">
              <div
                className="sapp-tabs ac-tabs-full"
                role="tablist"
                aria-label="Control sections"
              >
                <button
                  type="button"
                  role="tab"
                  className={`sapp-tab${activeTab === 'style' ? ' is-active' : ''}`}
                  aria-selected={activeTab === 'style'}
                  onClick={() => setActiveTab('style')}
                >
                  Style
                </button>
                <button
                  type="button"
                  role="tab"
                  className={`sapp-tab${activeTab === 'type' ? ' is-active' : ''}`}
                  aria-selected={activeTab === 'type'}
                  onClick={() => setActiveTab('type')}
                >
                  Type
                </button>
                <button
                  type="button"
                  role="tab"
                  className={`sapp-tab${activeTab === 'assets' ? ' is-active' : ''}`}
                  aria-selected={activeTab === 'assets'}
                  onClick={() => setActiveTab('assets')}
                >
                  Assets{assets.length > 0 ? ` (${assets.length})` : ''}
                </button>
              </div>

              {activeTab === 'style' && (
                <div className="ac-section">
                  <div>
                    <label htmlFor="ac-style" className="sapp-label">
                      Frame &amp; aesthetic
                    </label>
                    <select
                      id="ac-style"
                      className="sapp-select"
                      value={style}
                      onChange={(e) => handleStyleChange(e.target.value)}
                    >
                      {STYLES.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ac-bg-mode" className="sapp-label">
                      Background pattern
                    </label>
                    <select
                      id="ac-bg-mode"
                      className="sapp-select"
                      value={bgMode}
                      onChange={(e) => {
                        setActivePreset(null);
                        setBgMode(e.target.value);
                      }}
                    >
                      {BG_MODES.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="ac-color-grid">
                    <label className="ac-color-box">
                      <span className="ac-color-meta">
                        <span className="ac-color-name">Base</span>
                        <span className="ac-color-hex">{primaryColor}</span>
                      </span>
                      <input
                        type="color"
                        className="ac-color-input"
                        value={primaryColor}
                        onChange={(e) => {
                          setActivePreset(null);
                          setPrimaryColor(e.target.value);
                        }}
                      />
                    </label>
                    <label className="ac-color-box">
                      <span className="ac-color-meta">
                        <span className="ac-color-name">Ink / Accent</span>
                        <span className="ac-color-hex">{accentColor}</span>
                      </span>
                      <input
                        type="color"
                        className="ac-color-input"
                        value={accentColor}
                        onChange={(e) => {
                          setActivePreset(null);
                          setAccentColor(e.target.value);
                        }}
                      />
                    </label>
                  </div>

                  <hr className="ac-divider" />

                  <div className="ac-slider-field">
                    <div className="ac-slider-head">
                      <label htmlFor="ac-grain">Paper grain</label>
                      <span className="ac-slider-val">
                        {Math.round(noiseOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      id="ac-grain"
                      type="range"
                      className="sapp-range"
                      min={0}
                      max={0.25}
                      step={0.01}
                      value={noiseOpacity}
                      onChange={(e) => setNoiseOpacity(Number(e.target.value))}
                    />
                  </div>

                  <div className="ac-slider-field">
                    <div className="ac-slider-head">
                      <label htmlFor="ac-grid">Grid overlay</label>
                      <span className="ac-slider-val">
                        {Math.round(gridOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      id="ac-grid"
                      type="range"
                      className="sapp-range"
                      min={0}
                      max={0.3}
                      step={0.01}
                      value={gridOpacity}
                      onChange={(e) => setGridOpacity(Number(e.target.value))}
                    />
                  </div>

                  <hr className="ac-divider" />

                  <div className="ac-upload-row">
                    <button
                      type="button"
                      className="sapp-btn-soft"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <CameraIcon weight="bold" size={16} aria-hidden="true" />
                      {bgImage ? 'Replace photo' : 'Upload background photo'}
                    </button>
                    {bgImage && (
                      <button
                        type="button"
                        className="sapp-btn-soft"
                        aria-label="Remove background photo"
                        onClick={() => {
                          setBgImage(null);
                          if (fileInputRef.current) {
                            fileInputRef.current.value = '';
                          }
                        }}
                      >
                        <XIcon weight="bold" size={16} />
                      </button>
                    )}
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleImageUpload}
                      className="ac-hidden-input"
                      accept="image/*"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'type' && (
                <div className="ac-section">
                  <div
                    className="ac-field-tabs"
                    role="group"
                    aria-label="Text layer"
                  >
                    {FIELD_META.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        className="sapp-pill"
                        aria-pressed={activeField === item.key}
                        onClick={() => setActiveField(item.key)}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div className="ac-subcard">
                    <div>
                      <label htmlFor="ac-text-val" className="sapp-label">
                        Text content
                      </label>
                      <input
                        id="ac-text-val"
                        type="text"
                        className="sapp-input"
                        value={currentFieldConfig.text}
                        onChange={(e) =>
                          handleInputChange(activeField, 'text', e.target.value)
                        }
                      />
                    </div>

                    <div>
                      <label htmlFor="ac-text-font" className="sapp-label">
                        Typeface
                      </label>
                      <select
                        id="ac-text-font"
                        className="sapp-select"
                        value={currentFieldConfig.font}
                        onChange={(e) =>
                          handleInputChange(activeField, 'font', e.target.value)
                        }
                      >
                        {FONTS.map((f) => (
                          <option key={f.value} value={f.value}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <span className="sapp-label">Alignment</span>
                      <div className="ac-align-row">
                        {ALIGN_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            className="sapp-pill"
                            aria-pressed={currentFieldConfig.align === opt.value}
                            onClick={() =>
                              handleInputChange(activeField, 'align', opt.value)
                            }
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="ac-slider-field">
                      <div className="ac-slider-head">
                        <label htmlFor="ac-text-size">Type size</label>
                        <span className="ac-slider-val">
                          {currentFieldConfig.size}px
                        </span>
                      </div>
                      <input
                        id="ac-text-size"
                        type="range"
                        className="sapp-range"
                        min={8}
                        max={160}
                        value={currentFieldConfig.size}
                        onChange={(e) =>
                          handleInputChange(
                            activeField,
                            'size',
                            Number(e.target.value),
                          )
                        }
                      />
                    </div>

                    <div className="ac-slider-pair">
                      <div className="ac-slider-field">
                        <div className="ac-slider-head">
                          <label htmlFor="ac-text-x">X position</label>
                          <span className="ac-slider-val">
                            {currentFieldConfig.x}%
                          </span>
                        </div>
                        <input
                          id="ac-text-x"
                          type="range"
                          className="sapp-range"
                          min={0}
                          max={100}
                          value={currentFieldConfig.x}
                          onChange={(e) =>
                            handleInputChange(
                              activeField,
                              'x',
                              Number(e.target.value),
                            )
                          }
                        />
                      </div>
                      <div className="ac-slider-field">
                        <div className="ac-slider-head">
                          <label htmlFor="ac-text-y">Y position</label>
                          <span className="ac-slider-val">
                            {currentFieldConfig.y}%
                          </span>
                        </div>
                        <input
                          id="ac-text-y"
                          type="range"
                          className="sapp-range"
                          min={0}
                          max={100}
                          value={currentFieldConfig.y}
                          onChange={(e) =>
                            handleInputChange(
                              activeField,
                              'y',
                              Number(e.target.value),
                            )
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'assets' && (
                <div className="ac-section">
                  <div>
                    <span className="sapp-label">Add graphic element</span>
                    <div className="ac-asset-actions">
                      {Object.entries(ASSET_LABELS).map(([type, label]) => (
                        <button
                          key={type}
                          type="button"
                          className="sapp-btn-soft"
                          onClick={() => addAsset(type)}
                        >
                          <PlusIcon weight="bold" size={14} aria-hidden="true" />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {assets.length === 0 ? (
                    <div className="ac-empty">
                      No graphic stickers or frames added yet. Pick an element
                      above to layer it onto the sleeve.
                    </div>
                  ) : (
                    <div className="ac-list-scroll">
                      {assets.map((asset, index) => (
                        <div key={asset.id} className="ac-subcard">
                          <div className="ac-subcard-head">
                            <span className="ac-subcard-title">
                              {ASSET_LABELS[asset.type] || asset.type} #
                              {index + 1}
                            </span>
                            <button
                              type="button"
                              className="ac-remove-btn"
                              onClick={() =>
                                setAssets((prev) =>
                                  prev.filter((item) => item.id !== asset.id),
                                )
                              }
                            >
                              <TrashIcon size={13} weight="bold" />
                              Remove
                            </button>
                          </div>

                          <div className="ac-slider-pair">
                            <div className="ac-slider-field">
                              <div className="ac-slider-head">
                                <span>X</span>
                                <span className="ac-slider-val">{asset.x}%</span>
                              </div>
                              <input
                                type="range"
                                className="sapp-range"
                                min={0}
                                max={100}
                                value={asset.x}
                                onChange={(e) =>
                                  updateAsset(asset.id, {
                                    x: Number(e.target.value),
                                  })
                                }
                              />
                            </div>
                            <div className="ac-slider-field">
                              <div className="ac-slider-head">
                                <span>Y</span>
                                <span className="ac-slider-val">{asset.y}%</span>
                              </div>
                              <input
                                type="range"
                                className="sapp-range"
                                min={0}
                                max={100}
                                value={asset.y}
                                onChange={(e) =>
                                  updateAsset(asset.id, {
                                    y: Number(e.target.value),
                                  })
                                }
                              />
                            </div>
                          </div>

                          <div className="ac-slider-pair">
                            <div className="ac-slider-field">
                              <div className="ac-slider-head">
                                <span>Size</span>
                                <span className="ac-slider-val">
                                  {asset.width}%
                                </span>
                              </div>
                              <input
                                type="range"
                                className="sapp-range"
                                min={4}
                                max={96}
                                value={asset.width}
                                onChange={(e) => {
                                  const nextW = Number(e.target.value);
                                  updateAsset(asset.id, {
                                    width: nextW,
                                    height:
                                      asset.type === 'barcode'
                                        ? nextW * 0.5
                                        : nextW,
                                  });
                                }}
                              />
                            </div>
                            <div className="ac-slider-field">
                              <div className="ac-slider-head">
                                <span>Rotate</span>
                                <span className="ac-slider-val">
                                  {asset.rotation}°
                                </span>
                              </div>
                              <input
                                type="range"
                                className="sapp-range"
                                min={-180}
                                max={180}
                                value={asset.rotation}
                                onChange={(e) =>
                                  updateAsset(asset.id, {
                                    rotation: Number(e.target.value),
                                  })
                                }
                              />
                            </div>
                          </div>

                          <div className="ac-slider-field">
                            <div className="ac-slider-head">
                              <span>Opacity</span>
                              <span className="ac-slider-val">
                                {Math.round(asset.opacity * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              className="sapp-range"
                              min={0.05}
                              max={1}
                              step={0.05}
                              value={asset.opacity}
                              onChange={(e) =>
                                updateAsset(asset.id, {
                                  opacity: Number(e.target.value),
                                })
                              }
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          </aside>

          <div className={`ac-stage-wrap${stickyPreview ? ' is-sticky' : ''}`}>
            <section
              className="sapp-stage std-flow ac-stage"
              aria-label="Album cover preview"
            >
              <StudioFlow />
              <StudioShapes />

              <div className="ac-stage-bar">
                <span className="sapp-chip sapp-chip-sage">
                  {activeStyleLabel}
                </span>
                <div className="ac-stage-actions">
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
                    Shuffle pattern
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    aria-pressed={stickyPreview}
                    onClick={() => setStickyPreview((prev) => !prev)}
                  >
                    <PushPinIcon
                      weight={stickyPreview ? 'fill' : 'bold'}
                      size={15}
                      aria-hidden="true"
                    />
                    {stickyPreview ? 'Pinned' : 'Pin preview'}
                  </button>
                </div>
              </div>

              <div className="ac-canvas-mat">
                <canvas
                  ref={canvasRef}
                  className="ac-canvas"
                  aria-label={`Album cover preview for ${inputs.albumTitle.text}`}
                />
              </div>

              <div className="ac-export-bar">
                <div
                  className="ac-res-group"
                  role="group"
                  aria-label="Export resolution"
                >
                  <span className="ac-presets-label">PNG master</span>
                  {EXPORT_SIZES.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className="sapp-pill"
                      aria-pressed={exportSize === opt.value}
                      onClick={() => setExportSize(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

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
                  Download {exportSize}×{exportSize}
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>

      {dialogMode && (
        <div
          className="ac-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ac-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDialogMode(null);
          }}
        >
          <div className="ac-modal">
            <h2 id="ac-modal-title">
              {dialogMode === 'save'
                ? 'Save cover preset?'
                : 'Restore saved preset?'}
            </h2>
            <p>
              {dialogMode === 'save'
                ? 'This stores your current style, typography, and layered assets in browser storage, replacing any previously saved cover.'
                : 'This replaces your current artwork settings with the cover layout previously saved in browser storage.'}
            </p>
            <div className="ac-modal-actions">
              <button
                type="button"
                className="sapp-btn-soft"
                onClick={() => setDialogMode(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="sapp-btn-main"
                onClick={
                  dialogMode === 'save' ? handleConfirmSave : handleConfirmLoad
                }
              >
                {dialogMode === 'save' ? 'Save preset' : 'Restore preset'}
              </button>
            </div>
          </div>
        </div>
      )}
    </StudioSurface>
  );
};

export default AlbumCoverPage;

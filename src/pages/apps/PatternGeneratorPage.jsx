import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  ShuffleIcon,
  DownloadSimpleIcon,
  ImageSquareIcon,
  CopySimpleIcon,
  CheckIcon,
  CodeIcon,
  GridFourIcon,
  FrameCornersIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './PatternGenerator.css';

// ---------------------------------------------------------------------------
// Pattern Generator, Studio (Daylight) style: six geometric SVG generators
// with Studio Daylight + classic curated palettes, tile scale & stroke
// controls, seamless tile repeat preview, R keyboard randomize, Copy CSS
// background, and 4K SVG / PNG export.
// ---------------------------------------------------------------------------

const PALETTE_PRESETS = [
  {
    id: 'daylight',
    name: 'Studio Daylight',
    colors: ['#16130f', '#c96442', '#3f7a5c', '#e3b65b', '#faf9f6'],
  },
  {
    id: 'terracotta',
    name: 'Warm Clay',
    colors: ['#a4462a', '#c96442', '#e3b65b', '#f7dfd3', '#faf9f6'],
  },
  {
    id: 'botanical',
    name: 'Sage Garden',
    colors: ['#1f3d2e', '#3f7a5c', '#88b39a', '#dcebe1', '#f2f0eb'],
  },
  {
    id: 'coastal',
    name: 'Coastal Bauhaus',
    colors: ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51'],
  },
  {
    id: 'pastel',
    name: 'Soft Pastel',
    colors: ['#cdb4db', '#ffc8dd', '#ffafcc', '#bde0fe', '#a2d2ff'],
  },
  {
    id: 'primary',
    name: 'Primary Print',
    colors: ['#003049', '#d62828', '#f77f00', '#fcbf49', '#eae2b7'],
  },
  {
    id: 'olive',
    name: 'Forest Earth',
    colors: ['#606c38', '#283618', '#fefae0', '#dda15e', '#bc6c25'],
  },
  {
    id: 'slate',
    name: 'Crimson Slate',
    colors: ['#2b2d42', '#8d99ae', '#edf2f4', '#ef233c', '#d90429'],
  },
  {
    id: 'noir',
    name: 'Noir Amber',
    colors: ['#000000', '#14213d', '#fca311', '#e5e5e5', '#ffffff'],
  },
  {
    id: 'plum',
    name: 'Plum Ochre',
    colors: ['#5f0f40', '#9a031e', '#fb8b24', '#e36414', '#0f4c5c'],
  },
];

const STROKE_SWATCHES = [
  { label: 'Studio Ink', hex: '#16130f' },
  { label: 'Warm Paper', hex: '#faf9f6' },
  { label: 'Terracotta', hex: '#c96442' },
  { label: 'Studio Sage', hex: '#3f7a5c' },
];

const SHAPES = [
  'square',
  'circle',
  'triangle-tl',
  'triangle-tr',
  'triangle-bl',
  'triangle-br',
  'quarter-tl',
  'quarter-tr',
  'quarter-bl',
  'quarter-br',
  'half-t',
  'half-b',
  'half-l',
  'half-r',
];

const PATTERN_TYPES = [
  { value: 'bauhaus', label: 'Bauhaus Shapes', sub: 'Arcs & halves' },
  { value: 'mosaic', label: 'Mosaic Triangles', sub: 'Split diagonals' },
  { value: 'rings', label: 'Concentric Rings', sub: 'Nested circles' },
  { value: 'stripes', label: 'Directions', sub: '4-way bands' },
  { value: 'pyramids', label: 'Pyramids', sub: '4-facet tiles' },
  { value: 'cubist', label: 'Cubist Blocks', sub: 'Shifted cubes' },
];

const RESOLUTIONS = {
  square: { w: 3840, h: 3840 },
  landscape: { w: 3840, h: 2160 },
  portrait: { w: 2160, h: 3840 },
};

const ASPECT_OPTIONS = [
  { value: 'square', label: 'Square', sub: '1:1' },
  { value: 'landscape', label: 'Wide', sub: '16:9' },
  { value: 'portrait', label: 'Tall', sub: '9:16' },
];

const randomHex = () =>
  `#${Math.floor(Math.random() * 0xffffff)
    .toString(16)
    .padStart(6, '0')}`;

const encodeSvgForCss = (svgMarkup) => {
  const cleaned = svgMarkup
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .trim();
  const encoded = encodeURIComponent(cleaned)
    .replace(/'/g, '%27')
    .replace(/%20/g, ' ')
    .replace(/%3D/g, '=')
    .replace(/%3A/g, ':')
    .replace(/%2F/g, '/')
    .replace(/%22/g, "'");
  return `data:image/svg+xml,${encoded}`;
};

const ColorRow = ({ index, color, onChange, onRandomize }) => {
  const [draft, setDraft] = useState(color);

  useEffect(() => {
    setDraft(color);
  }, [color]);

  const handleHexChange = (e) => {
    const val = e.target.value;
    setDraft(val);
    const normalized = val.startsWith('#') ? val : `#${val}`;
    if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
      onChange(normalized.toLowerCase());
    }
  };

  return (
    <div className="pg-color-row">
      <input
        type="color"
        className="pg-color-input"
        value={color}
        aria-label={`Color ${index + 1} picker`}
        onChange={(e) => onChange(e.target.value)}
      />
      <input
        type="text"
        className="sapp-input is-mono pg-hex-input"
        value={draft.toUpperCase()}
        aria-label={`Color ${index + 1} hex code`}
        maxLength={7}
        onChange={handleHexChange}
        onBlur={() => setDraft(color)}
      />
      <button
        type="button"
        className="pg-icon-pill"
        onClick={onRandomize}
        title={`Randomize color ${index + 1}`}
        aria-label={`Randomize color ${index + 1}`}
      >
        <ShuffleIcon weight="bold" size={14} aria-hidden="true" />
      </button>
    </div>
  );
};

const PatternGeneratorPage = () => {
  const { addToast } = useToast();
  const svgRef = useRef(null);
  const copyTimerRef = useRef(null);

  const [palette, setPalette] = useState(PALETTE_PRESETS[0].colors);
  const [aspectRatio, setAspectRatio] = useState('square');
  const [patternType, setPatternType] = useState('bauhaus');
  const [density, setDensity] = useState(10);
  const [tileScale, setTileScale] = useState(240);
  const [strokeWidth, setStrokeWidth] = useState(0);
  const [strokeColor, setStrokeColor] = useState('#16130f');
  const [previewMode, setPreviewMode] = useState('artwork');
  const [patternData, setPatternData] = useState([]);
  const [seed, setSeed] = useState(0);
  const [svgDataUrl, setSvgDataUrl] = useState('');
  const [svgBytes, setSvgBytes] = useState(0);
  const [copiedState, setCopiedState] = useState(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const targetRes = RESOLUTIONS[aspectRatio];
  const gridCols = density;
  const cellSize = targetRes.w / gridCols;
  const gridRows = Math.ceil(targetRes.h / cellSize);

  const tileWidthPx =
    aspectRatio === 'portrait'
      ? Math.round(tileScale * (targetRes.w / targetRes.h))
      : tileScale;
  const tileHeightPx =
    aspectRatio === 'landscape'
      ? Math.round(tileScale * (targetRes.h / targetRes.w))
      : tileScale;

  const computedStroke =
    strokeWidth > 0 ? Math.max(1, (strokeWidth / 100) * cellSize) : 0;

  const activePatternObj =
    PATTERN_TYPES.find((p) => p.value === patternType) || PATTERN_TYPES[0];

  const activePreset = PALETTE_PRESETS.find(
    (preset) =>
      preset.colors.length === palette.length &&
      preset.colors.every(
        (c, i) => c.toLowerCase() === palette[i].toLowerCase(),
      ),
  );

  const generatePattern = useCallback(() => {
    const newPattern = [];
    const getIndices = (count = 2) => {
      const indices = [];
      while (indices.length < count) {
        const idx = Math.floor(Math.random() * 5);
        if (!indices.includes(idx)) indices.push(idx);
      }
      return indices;
    };

    for (let row = 0; row < gridRows; row++) {
      const rowData = [];
      for (let col = 0; col < gridCols; col++) {
        let cellData = {};
        if (patternType === 'bauhaus') {
          const [bgIndex, fgIndex] = getIndices(2);
          const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
          cellData = { bgIndex, fgIndex, shape };
        } else if (patternType === 'mosaic') {
          const [c1, c2] = getIndices(2);
          const type = Math.random() > 0.5 ? 'backslash' : 'slash';
          cellData = { c1, c2, type };
        } else if (patternType === 'rings') {
          const count = Math.floor(Math.random() * 3) + 2;
          const indices = getIndices(count);
          cellData = { indices };
        } else if (patternType === 'stripes') {
          const [c1, c2] = getIndices(2);
          const direction = Math.floor(Math.random() * 4);
          cellData = { c1, c2, direction };
        } else if (patternType === 'pyramids') {
          const indices = getIndices(4);
          cellData = { indices };
        } else if (patternType === 'cubist') {
          const indices = getIndices(4);
          const scale = 0.3 + Math.random() * 0.5;
          const shiftX = (Math.random() - 0.5) * 0.8;
          const shiftY = (Math.random() - 0.5) * 0.8;
          cellData = { indices, scale, shiftX, shiftY };
        }
        rowData.push(cellData);
      }
      newPattern.push(rowData);
    }
    setPatternData(newPattern);
  }, [gridCols, gridRows, patternType]);

  useEffect(() => {
    generatePattern();
  }, [generatePattern, seed]);

  const regenerate = useCallback(() => {
    setSeed((prev) => prev + 1);
  }, []);

  // Keyboard shortcut: press R anywhere outside inputs to randomize the pattern.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable
      ) {
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        regenerate();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [regenerate]);

  // Keep live SVG data URI in sync for seamless tile previews & CSS export.
  useEffect(() => {
    if (!svgRef.current || patternData.length === 0) return;
    const rawSvg = new XMLSerializer().serializeToString(svgRef.current);
    setSvgBytes(new Blob([rawSvg]).size);
    setSvgDataUrl(encodeSvgForCss(rawSvg));
  }, [patternData, palette, aspectRatio, strokeWidth, strokeColor]);

  const randomizePalette = () => {
    const others = PALETTE_PRESETS.filter((p) => p.id !== activePreset?.id);
    const pool = others.length ? others : PALETTE_PRESETS;
    const next = pool[Math.floor(Math.random() * pool.length)];
    setPalette([...next.colors]);
  };

  const shufflePaletteOrder = () => {
    setPalette((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
  };

  const updateColor = (index, newColor) => {
    setPalette((prev) => {
      const next = [...prev];
      next[index] = newColor;
      return next;
    });
  };

  const markCopied = (kind) => {
    setCopiedState(kind);
    clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedState(null), 1800);
  };

  const handleCopyCss = async () => {
    if (!svgDataUrl) return;
    const cssRule = [
      `background-image: url("${svgDataUrl}");`,
      'background-repeat: repeat;',
      `background-size: ${tileWidthPx}px ${tileHeightPx}px;`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(cssRule);
      markCopied('css');
      addToast({
        title: 'CSS copied',
        message: `Seamless ${tileWidthPx}×${tileHeightPx}px background rule copied.`,
        duration: 2800,
      });
    } catch {
      addToast({
        title: 'Copy failed',
        message: 'Could not access clipboard.',
        type: 'error',
      });
    }
  };

  const handleCopySvg = async () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    try {
      await navigator.clipboard.writeText(svgData);
      markCopied('svg');
      addToast({
        title: 'SVG copied',
        message: 'Inline vector markup copied to clipboard.',
        duration: 2800,
      });
    } catch {
      addToast({
        title: 'Copy failed',
        message: 'Could not access clipboard.',
        type: 'error',
      });
    }
  };

  const handleDownloadSvg = () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pattern-${patternType}-${aspectRatio}-${Date.now()}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    addToast({ title: 'Downloaded', message: 'SVG saved.', duration: 3000 });
  };

  const handleDownloadPng = (width, height, label = '4K') => {
    const svg = svgRef.current;
    if (!svg) return;
    const w = width || targetRes.w;
    const h = height || targetRes.h;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    canvas.width = w;
    canvas.height = h;
    const svgBlob = new Blob([svgData], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const pngUrl = canvas.toDataURL('image/png');
      const dl = document.createElement('a');
      dl.href = pngUrl;
      dl.download = `pattern-${patternType}-${aspectRatio}-${label}-${Date.now()}.png`;
      document.body.appendChild(dl);
      dl.click();
      document.body.removeChild(dl);
      URL.revokeObjectURL(url);
      addToast({
        title: 'Downloaded',
        message: `${label} PNG saved.`,
        duration: 3000,
      });
    };
    img.src = url;
  };

  const handleDownloadPng1080p = () =>
    handleDownloadPng(targetRes.w / 2, targetRes.h / 2, '1080p');

  // ── Shared stroke attributes for crisp geometric outlines ──
  const strokeProps =
    computedStroke > 0
      ? {
          stroke: strokeColor,
          strokeWidth: computedStroke,
          strokeLinejoin: 'round',
        }
      : {};

  // ── Renderers (all 6 geometric pattern generators preserved) ──
  const renderBauhaus = (cell, x, y, size) => {
    const { bgIndex, fgIndex, shape } = cell;
    if (bgIndex === undefined || fgIndex === undefined || !shape) return null;
    const bg = palette[bgIndex] || '#16130f';
    const fg = palette[fgIndex] || '#faf9f6';
    const bgRect = (
      <rect x={x} y={y} width={size} height={size} fill={bg} {...strokeProps} />
    );
    let fgShape = null;
    const cx = x + size / 2;
    const cy = y + size / 2;
    const r = size / 2;
    switch (shape) {
      case 'square':
        fgShape = (
          <rect
            x={x}
            y={y}
            width={size}
            height={size}
            fill={fg}
            {...strokeProps}
          />
        );
        break;
      case 'circle':
        fgShape = (
          <circle cx={cx} cy={cy} r={r} fill={fg} {...strokeProps} />
        );
        break;
      case 'triangle-tl':
        fgShape = (
          <path
            d={`M${x},${y} L${x + size},${y} L${x},${y + size} Z`}
            fill={fg}
            {...strokeProps}
          />
        );
        break;
      case 'triangle-tr':
        fgShape = (
          <path
            d={`M${x},${y} L${x + size},${y} L${x + size},${y + size} Z`}
            fill={fg}
            {...strokeProps}
          />
        );
        break;
      case 'triangle-bl':
        fgShape = (
          <path
            d={`M${x},${y} L${x},${y + size} L${x + size},${y + size} Z`}
            fill={fg}
            {...strokeProps}
          />
        );
        break;
      case 'triangle-br':
        fgShape = (
          <path
            d={`M${x + size},${y} L${x + size},${y + size} L${x},${y + size} Z`}
            fill={fg}
            {...strokeProps}
          />
        );
        break;
      case 'quarter-tl':
        fgShape = (
          <path
            d={`M${x},${y} L${x + size},${y} A${size},${size} 0 0 1 ${x},${y + size} Z`}
            fill={fg}
            {...strokeProps}
          />
        );
        break;
      case 'quarter-tr':
        fgShape = (
          <path
            d={`M${x + size},${y} L${x + size},${y + size} A${size},${size} 0 0 1 ${x},${y} Z`}
            fill={fg}
            {...strokeProps}
          />
        );
        break;
      case 'quarter-bl':
        fgShape = (
          <path
            d={`M${x},${y + size} L${x},${y} A${size},${size} 0 0 1 ${x + size},${y + size} Z`}
            fill={fg}
            {...strokeProps}
          />
        );
        break;
      case 'quarter-br':
        fgShape = (
          <path
            d={`M${x + size},${y + size} L${x},${y + size} A${size},${size} 0 0 1 ${x + size},${y} Z`}
            fill={fg}
            {...strokeProps}
          />
        );
        break;
      case 'half-t':
        fgShape = (
          <rect
            x={x}
            y={y}
            width={size}
            height={size / 2}
            fill={fg}
            {...strokeProps}
          />
        );
        break;
      case 'half-b':
        fgShape = (
          <rect
            x={x}
            y={y + size / 2}
            width={size}
            height={size / 2}
            fill={fg}
            {...strokeProps}
          />
        );
        break;
      case 'half-l':
        fgShape = (
          <rect
            x={x}
            y={y}
            width={size / 2}
            height={size}
            fill={fg}
            {...strokeProps}
          />
        );
        break;
      case 'half-r':
        fgShape = (
          <rect
            x={x + size / 2}
            y={y}
            width={size / 2}
            height={size}
            fill={fg}
            {...strokeProps}
          />
        );
        break;
      default:
        break;
    }
    return (
      <g key={`${x}-${y}`}>
        {bgRect}
        {fgShape}
      </g>
    );
  };

  const renderMosaic = (cell, x, y, size) => {
    const { c1, c2, type } = cell;
    if (c1 === undefined || c2 === undefined) return null;
    const col1 = palette[c1];
    const col2 = palette[c2];
    if (type === 'backslash') {
      return (
        <g key={`${x}-${y}`}>
          <path
            d={`M${x},${y} L${x + size},${y} L${x + size},${y + size} Z`}
            fill={col1}
            {...strokeProps}
          />
          <path
            d={`M${x},${y} L${x + size},${y + size} L${x},${y + size} Z`}
            fill={col2}
            {...strokeProps}
          />
        </g>
      );
    }
    return (
      <g key={`${x}-${y}`}>
        <path
          d={`M${x + size},${y} L${x + size},${y + size} L${x},${y + size} Z`}
          fill={col1}
          {...strokeProps}
        />
        <path
          d={`M${x},${y} L${x + size},${y} L${x},${y + size} Z`}
          fill={col2}
          {...strokeProps}
        />
      </g>
    );
  };

  const renderRings = (cell, x, y, size) => {
    const { indices } = cell;
    if (!indices) return null;
    const cx = x + size / 2;
    const cy = y + size / 2;
    return (
      <g key={`${x}-${y}`}>
        {indices.map((i, k) => {
          const r = (size / 2) * (1 - k / indices.length);
          return (
            <circle
              key={k}
              cx={cx}
              cy={cy}
              r={r}
              fill={palette[i]}
              {...strokeProps}
            />
          );
        })}
      </g>
    );
  };

  const renderStripes = (cell, x, y, size) => {
    const { c1, c2, direction } = cell;
    if (c1 === undefined || c2 === undefined) return null;
    const col1 = palette[c1];
    const col2 = palette[c2];
    let d1;
    let d2;
    if (direction === 0) {
      d1 = `M${x},${y} L${x + size},${y} L${x + size},${y + size / 2} L${x},${y + size / 2} Z`;
      d2 = `M${x},${y + size / 2} L${x + size},${y + size / 2} L${x + size},${y + size} L${x},${y + size} Z`;
    } else if (direction === 1) {
      d1 = `M${x},${y} L${x + size / 2},${y} L${x + size / 2},${y + size} L${x},${y + size} Z`;
      d2 = `M${x + size / 2},${y} L${x + size},${y} L${x + size},${y + size} L${x + size / 2},${y + size} Z`;
    } else if (direction === 2) {
      d1 = `M${x},${y} L${x + size},${y} L${x},${y + size} Z`;
      d2 = `M${x + size},${y} L${x + size},${y + size} L${x},${y + size} Z`;
    } else {
      d1 = `M${x},${y} L${x + size},${y} L${x + size},${y + size} Z`;
      d2 = `M${x},${y} L${x},${y + size} L${x + size},${y + size} Z`;
    }
    return (
      <g key={`${x}-${y}`}>
        <path d={d1} fill={col1} {...strokeProps} />
        <path d={d2} fill={col2} {...strokeProps} />
      </g>
    );
  };

  const renderPyramids = (cell, x, y, size) => {
    const { indices } = cell;
    if (!indices || indices.length < 4) return null;
    const cx = x + size / 2;
    const cy = y + size / 2;
    const [c1, c2, c3, c4] = indices.map((i) => palette[i]);
    return (
      <g key={`${x}-${y}`}>
        <path
          d={`M${x},${y} L${x + size},${y} L${cx},${cy} Z`}
          fill={c1}
          {...strokeProps}
        />
        <path
          d={`M${x + size},${y} L${x + size},${y + size} L${cx},${cy} Z`}
          fill={c2}
          {...strokeProps}
        />
        <path
          d={`M${x + size},${y + size} L${x},${y + size} L${cx},${cy} Z`}
          fill={c3}
          {...strokeProps}
        />
        <path
          d={`M${x},${y + size} L${x},${y} L${cx},${cy} Z`}
          fill={c4}
          {...strokeProps}
        />
      </g>
    );
  };

  const renderCubist = (cell, x, y, size) => {
    const { indices, scale, shiftX, shiftY } = cell;
    if (!indices || indices.length < 4) return null;
    const cBack = palette[indices[0]];
    const cSide1 = palette[indices[1]];
    const cSide2 = palette[indices[2]];
    const cFront = palette[indices[3]];
    const innerSize = size * scale;
    const space = size - innerSize;
    const fx = x + space * (0.5 + shiftX / 2);
    const fy = y + space * (0.5 + shiftY / 2);
    return (
      <g key={`${x}-${y}`}>
        <rect
          x={x}
          y={y}
          width={size}
          height={size}
          fill={cBack}
          {...strokeProps}
        />
        <path
          d={`M${x},${y} L${x + size},${y} L${fx + innerSize},${fy} L${fx},${fy} Z`}
          fill={cSide1}
          {...strokeProps}
        />
        <path
          d={`M${x},${y + size} L${x + size},${y + size} L${fx + innerSize},${fy + innerSize} L${fx},${fy + innerSize} Z`}
          fill={cSide1}
          {...strokeProps}
        />
        <path
          d={`M${x},${y} L${x},${y + size} L${fx},${fy + innerSize} L${fx},${fy} Z`}
          fill={cSide2}
          {...strokeProps}
        />
        <path
          d={`M${x + size},${y} L${x + size},${y + size} L${fx + innerSize},${fy + innerSize} L${fx + innerSize},${fy} Z`}
          fill={cSide2}
          {...strokeProps}
        />
        <rect
          x={fx}
          y={fy}
          width={innerSize}
          height={innerSize}
          fill={cFront}
          {...strokeProps}
        />
      </g>
    );
  };

  const renderCellDispatch = (cell, rIndex, cIndex) => {
    const x = cIndex * cellSize;
    const y = rIndex * cellSize;
    switch (patternType) {
      case 'bauhaus':
        return renderBauhaus(cell, x, y, cellSize);
      case 'mosaic':
        return renderMosaic(cell, x, y, cellSize);
      case 'rings':
        return renderRings(cell, x, y, cellSize);
      case 'stripes':
        return renderStripes(cell, x, y, cellSize);
      case 'pyramids':
        return renderPyramids(cell, x, y, cellSize);
      case 'cubist':
        return renderCubist(cell, x, y, cellSize);
      default:
        return null;
    }
  };

  const cssPreviewText = [
    `background-image: url("${svgDataUrl.slice(0, 62)}...");`,
    'background-repeat: repeat;',
    `background-size: ${tileWidthPx}px ${tileHeightPx}px;`,
  ].join('\n');

  const sizeKb = (svgBytes / 1024).toFixed(1);

  return (
    <StudioSurface>
      <Seo
        title="Pattern Generator | Fezcodex"
        description="Generate seamless geometric vector patterns in 4K resolution."
        keywords={[
          'pattern',
          'generator',
          'svg',
          'geometric',
          'design',
          '4k',
          'wallpaper',
        ]}
      />

      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DESIGN · GEOMETRIC PATTERNS</p>
            <h1 className="std-title">Pattern generator</h1>
            <p className="std-intro">
              Compose crisp geometric tiles across six generative styles. Tune
              grid density, tile scale, stroke outlines, and warm Studio
              palettes, then copy CSS backgrounds or export 4K SVG and PNG
              artwork.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-main"
              onClick={regenerate}
            >
              <ArrowsClockwiseIcon weight="bold" size={16} aria-hidden="true" />
              Randomize
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleCopyCss}
            >
              {copiedState === 'css' ? (
                <>
                  <CheckIcon weight="bold" size={16} aria-hidden="true" />
                  CSS copied
                </>
              ) : (
                <>
                  <CodeIcon weight="bold" size={16} aria-hidden="true" />
                  Copy CSS
                </>
              )}
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleDownloadSvg}
            >
              <DownloadSimpleIcon weight="bold" size={16} aria-hidden="true" />
              SVG
            </button>
          </div>
        </header>

        <div className="pg-layout">
          {/* ─── Left Controls Sidebar ─── */}
          <aside className="pg-sidebar" aria-label="Pattern controls">
            <section className="sapp-card" aria-labelledby="pg-geometry-h">
              <div className="pg-section-head">
                <h2 id="pg-geometry-h">Pattern &amp; geometry</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  {PATTERN_TYPES.length} styles
                </span>
              </div>

              <div>
                <span className="sapp-label">Generator style</span>
                <div
                  className="pg-style-grid"
                  role="group"
                  aria-label="Pattern styles"
                >
                  {PATTERN_TYPES.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className="pg-choice-btn"
                      aria-pressed={patternType === opt.value}
                      onClick={() => setPatternType(opt.value)}
                    >
                      <span>{opt.label}</span>
                      <span className="pg-choice-sub">{opt.sub}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="sapp-label">Aspect ratio</span>
                <div
                  className="pg-aspect-grid"
                  role="group"
                  aria-label="Canvas aspect ratio"
                >
                  {ASPECT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className="pg-choice-btn"
                      aria-pressed={aspectRatio === opt.value}
                      onClick={() => setAspectRatio(opt.value)}
                    >
                      <span>{opt.label}</span>
                      <span className="pg-choice-sub">{opt.sub}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pg-slider-group">
                <div className="pg-slider-row">
                  <div className="pg-slider-head">
                    <label htmlFor="pg-density">Grid density</label>
                    <span className="pg-slider-val">
                      {gridCols} × {gridRows}
                    </span>
                  </div>
                  <input
                    id="pg-density"
                    type="range"
                    className="sapp-range"
                    min={4}
                    max={40}
                    step={2}
                    value={density}
                    onChange={(e) => setDensity(Number(e.target.value))}
                  />
                </div>

                <div className="pg-slider-row">
                  <div className="pg-slider-head">
                    <label htmlFor="pg-tile-scale">Tile scale</label>
                    <span className="pg-slider-val">
                      {tileWidthPx} × {tileHeightPx} px
                    </span>
                  </div>
                  <input
                    id="pg-tile-scale"
                    type="range"
                    className="sapp-range"
                    min={80}
                    max={480}
                    step={16}
                    value={tileScale}
                    onChange={(e) => setTileScale(Number(e.target.value))}
                  />
                </div>

                <div className="pg-slider-row">
                  <div className="pg-slider-head">
                    <label htmlFor="pg-stroke-width">Stroke outline</label>
                    <span className="pg-slider-val">
                      {strokeWidth === 0 ? 'Off' : `${strokeWidth}%`}
                    </span>
                  </div>
                  <input
                    id="pg-stroke-width"
                    type="range"
                    className="sapp-range"
                    min={0}
                    max={12}
                    step={1}
                    value={strokeWidth}
                    onChange={(e) => setStrokeWidth(Number(e.target.value))}
                  />
                </div>
              </div>

              {strokeWidth > 0 && (
                <div className="pg-stroke-row">
                  <span className="pg-stroke-label">Stroke color</span>
                  <div className="pg-stroke-swatches">
                    {STROKE_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.hex}
                        type="button"
                        className="pg-dot-swatch"
                        style={{ backgroundColor: swatch.hex }}
                        title={swatch.label}
                        aria-label={`Set stroke color to ${swatch.label}`}
                        aria-pressed={
                          strokeColor.toLowerCase() === swatch.hex.toLowerCase()
                        }
                        onClick={() => setStrokeColor(swatch.hex)}
                      />
                    ))}
                    <input
                      type="color"
                      className="pg-color-mini"
                      value={strokeColor}
                      aria-label="Custom stroke color"
                      title="Custom stroke color"
                      onChange={(e) => setStrokeColor(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </section>

            <section className="sapp-card" aria-labelledby="pg-palette-h">
              <div className="pg-section-head">
                <h2 id="pg-palette-h">Color palette</h2>
                <div className="pg-head-btns">
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={shufflePaletteOrder}
                    title="Shuffle current color order"
                  >
                    <ArrowsClockwiseIcon
                      weight="bold"
                      size={13}
                      aria-hidden="true"
                    />
                    Swap
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={randomizePalette}
                    title="Pick a random palette preset"
                  >
                    <ShuffleIcon weight="bold" size={13} aria-hidden="true" />
                    Preset
                  </button>
                </div>
              </div>

              <div
                className="pg-palettes"
                role="group"
                aria-label="Color palette presets"
              >
                {PALETTE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="pg-palette-btn"
                    aria-pressed={activePreset?.id === preset.id}
                    onClick={() => setPalette([...preset.colors])}
                  >
                    <span className="pg-swatch-strip" aria-hidden="true">
                      {preset.colors.map((c, idx) => (
                        <span key={idx} style={{ backgroundColor: c }} />
                      ))}
                    </span>
                    <span className="pg-palette-name">{preset.name}</span>
                  </button>
                ))}
              </div>

              <div>
                <span className="sapp-label">Active swatches</span>
                <div className="pg-swatch-list">
                  {palette.map((color, i) => (
                    <ColorRow
                      key={i}
                      index={i}
                      color={color}
                      onChange={(newColor) => updateColor(i, newColor)}
                      onRandomize={() => updateColor(i, randomHex())}
                    />
                  ))}
                </div>
              </div>
            </section>
          </aside>

          {/* ─── Right Stage & Exports ─── */}
          <div className="pg-stage-col">
            <section
              className="sapp-stage std-flow"
              aria-labelledby="pg-stage-h"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="pg-stage-h" className="sapp-sr">
                Live pattern preview
              </h2>

              <div className="pg-stage-bar">
                <div className="pg-stage-chips">
                  <span className="sapp-chip sapp-chip-sage">
                    {activePatternObj.label}
                  </span>
                  <span className="sapp-chip sapp-chip-neutral">
                    {targetRes.w} × {targetRes.h}
                  </span>
                  <span className="sapp-chip sapp-chip-brass">
                    {gridCols} × {gridRows} cells
                  </span>
                </div>

                <div
                  className="sapp-tabs"
                  role="group"
                  aria-label="Preview mode"
                >
                  <button
                    type="button"
                    className={`sapp-tab${previewMode === 'artwork' ? ' is-active' : ''}`}
                    aria-pressed={previewMode === 'artwork'}
                    onClick={() => setPreviewMode('artwork')}
                  >
                    <FrameCornersIcon
                      weight="bold"
                      size={14}
                      aria-hidden="true"
                    />
                    Artwork
                  </button>
                  <button
                    type="button"
                    className={`sapp-tab${previewMode === 'tile' ? ' is-active' : ''}`}
                    aria-pressed={previewMode === 'tile'}
                    onClick={() => setPreviewMode('tile')}
                  >
                    <GridFourIcon weight="bold" size={14} aria-hidden="true" />
                    Tiled wall
                  </button>
                </div>
              </div>

              <div className="pg-canvas-shell">
                <div
                  className={
                    previewMode === 'artwork'
                      ? `pg-artwork-frame is-${aspectRatio}`
                      : 'pg-svg-hidden'
                  }
                  style={
                    previewMode === 'artwork'
                      ? { aspectRatio: `${targetRes.w} / ${targetRes.h}` }
                      : undefined
                  }
                >
                  <svg
                    ref={svgRef}
                    xmlns="http://www.w3.org/2000/svg"
                    width={targetRes.w}
                    height={targetRes.h}
                    viewBox={`0 0 ${targetRes.w} ${targetRes.h}`}
                    className="pg-artwork-svg"
                  >
                    {patternData.map((row, rIndex) =>
                      row.map((cell, cIndex) =>
                        renderCellDispatch(cell, rIndex, cIndex),
                      ),
                    )}
                  </svg>
                </div>

                {previewMode === 'tile' && (
                  <div
                    className="pg-tile-wall"
                    role="img"
                    aria-label={`Seamless repeating ${activePatternObj.label} pattern at ${tileWidthPx} by ${tileHeightPx} pixels`}
                    style={{
                      backgroundImage: svgDataUrl
                        ? `url("${svgDataUrl}")`
                        : undefined,
                      backgroundRepeat: 'repeat',
                      backgroundSize: `${tileWidthPx}px ${tileHeightPx}px`,
                    }}
                  />
                )}
              </div>

              <div className="pg-stage-foot">
                <div className="pg-actions">
                  <button
                    type="button"
                    className="sapp-btn-main"
                    onClick={regenerate}
                  >
                    <ArrowsClockwiseIcon
                      weight="bold"
                      size={16}
                      aria-hidden="true"
                    />
                    Randomize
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
                    SVG · 4K
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={() => handleDownloadPng(null, null, '4K')}
                  >
                    <ImageSquareIcon
                      weight="bold"
                      size={16}
                      aria-hidden="true"
                    />
                    PNG · 4K
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={handleDownloadPng1080p}
                  >
                    <ImageSquareIcon
                      weight="bold"
                      size={16}
                      aria-hidden="true"
                    />
                    PNG · 1080p
                  </button>
                </div>

                <span className="pg-hint">
                  Press <kbd className="sapp-kbd">R</kbd> to randomize
                </span>
              </div>
            </section>

            {/* ─── Seamless Tile Strip & CSS Background Snippet ─── */}
            <section className="sapp-card" aria-labelledby="pg-css-h">
              <div className="sapp-card-head">
                <div>
                  <h2 id="pg-css-h">Seamless tile &amp; CSS</h2>
                </div>
                <div className="pg-head-btns">
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={handleCopySvg}
                  >
                    {copiedState === 'svg' ? (
                      <>
                        <CheckIcon weight="bold" size={14} aria-hidden="true" />
                        SVG copied
                      </>
                    ) : (
                      <>
                        <CopySimpleIcon
                          weight="bold"
                          size={14}
                          aria-hidden="true"
                        />
                        Copy SVG
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={handleCopyCss}
                  >
                    {copiedState === 'css' ? (
                      <>
                        <CheckIcon weight="bold" size={14} aria-hidden="true" />
                        CSS copied
                      </>
                    ) : (
                      <>
                        <CodeIcon weight="bold" size={14} aria-hidden="true" />
                        Copy CSS
                      </>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="pg-mini-tile"
                onClick={() =>
                  setPreviewMode((m) => (m === 'tile' ? 'artwork' : 'tile'))
                }
                title="Toggle full-stage tiled preview"
                aria-label="Toggle full-stage tiled preview"
                style={{
                  backgroundImage: svgDataUrl
                    ? `url("${svgDataUrl}")`
                    : undefined,
                  backgroundRepeat: 'repeat',
                  backgroundSize: `${tileWidthPx}px ${tileHeightPx}px`,
                }}
              >
                <span className="pg-mini-tile-badge">
                  {previewMode === 'tile'
                    ? 'Back to artwork'
                    : `Expand tile (${tileWidthPx}×${tileHeightPx}px)`}
                </span>
              </button>

              <pre className="sapp-code">{cssPreviewText}</pre>

              <div className="pg-css-meta">
                <span>
                  Inline vector tile · {sizeKb} KB · scales sharply at any zoom
                </span>
                <span>Palette: {activePreset ? activePreset.name : 'Custom'}</span>
              </div>
            </section>

            {/* ─── Quick Metrics ─── */}
            <section className="sapp-card" aria-label="Pattern summary">
              <dl className="sapp-stats">
                <div>
                  <dt>Generator</dt>
                  <dd>{activePatternObj.label}</dd>
                </div>
                <div>
                  <dt>Cells</dt>
                  <dd>{gridCols * gridRows}</dd>
                </div>
                <div>
                  <dt>Tile repeat</dt>
                  <dd>{tileWidthPx}px</dd>
                </div>
                <div>
                  <dt>Stroke</dt>
                  <dd>{strokeWidth === 0 ? 'Off' : `${strokeWidth}%`}</dd>
                </div>
              </dl>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default PatternGeneratorPage;

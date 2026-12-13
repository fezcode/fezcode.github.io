import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CopySimpleIcon,
  CheckIcon,
  DownloadSimpleIcon,
  FileSvgIcon,
  EraserIcon,
  SparkleIcon,
  TranslateIcon,
  BookOpenTextIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './FezGlyph.css';

const SHORTHAND_MAP = {
  a: 'ᐱ',
  b: 'ᗷ',
  c: 'ᑕ',
  d: 'ᗪ',
  e: 'ᐦ',
  f: 'ᖴ',
  g: 'ᘏ',
  h: 'ᕼ',
  i: 'ᐃ',
  j: 'ᒧ',
  k: 'ᔘ',
  l: 'ᐳ',
  m: 'ᒄ',
  n: 'ᓀ',
  o: 'ᐤ',
  p: 'ᐯ',
  q: 'ᕟ',
  r: 'ᕃ',
  s: 'ᔆ',
  t: 'ᑎ',
  u: 'ᑌ',
  v: 'ᐪ',
  w: 'ᐎ',
  x: 'ᕁ',
  y: 'ᔅ',
  z: 'ᙆ',
  A: 'ᐱ',
  B: 'ᗷ',
  C: 'ᑕ',
  D: 'ᗪ',
  E: 'ᐦ',
  F: 'ᖴ',
  G: 'ᘏ',
  H: 'ᕼ',
  I: 'ᐃ',
  J: 'ᒧ',
  K: 'ᔘ',
  L: 'ᐳ',
  M: 'ᒄ',
  N: 'ᓀ',
  O: 'ᐤ',
  P: 'ᐯ',
  Q: 'ᕟ',
  R: 'ᕃ',
  S: 'ᔆ',
  T: 'ᑎ',
  U: 'ᑌ',
  V: 'ᐪ',
  W: 'ᐎ',
  X: 'ᕁ',
  Y: 'ᔅ',
  Z: 'ᙆ',
  1: 'ᐘ',
  2: 'ᐙ',
  3: 'ᐚ',
  4: 'ᐛ',
  5: 'ᐜ',
  6: 'ᐝ',
  7: 'ᐞ',
  8: 'ᐟ',
  9: 'ᐠ',
  0: 'ᐡ',
  ' ': ' ',
  '.': '᙮',
  ',': 'ᙵ',
  '?': 'ᙶ',
  '!': 'ᙷ',
};

const REVERSE_SHORTHAND_MAP = Object.fromEntries(
  Object.entries(SHORTHAND_MAP).map(([key, value]) => [
    value,
    key.toLowerCase(),
  ]),
);

const INK_SWATCHES = [
  { id: 'ink', label: 'Ink', value: '#16130f' },
  { id: 'sage', label: 'Sage', value: '#3f7a5c' },
  { id: 'terra', label: 'Terracotta', value: '#c96442' },
  { id: 'copper', label: 'Copper', value: '#a4462a' },
  { id: 'ochre', label: 'Ochre', value: '#8a6214' },
];

const SURFACE_SWATCHES = [
  { id: 'paper', label: 'Paper', value: '#ffffff' },
  { id: 'parchment', label: 'Daylight', value: '#faf9f6' },
  { id: 'sage-soft', label: 'Sage tint', value: '#dcebe1' },
  { id: 'terra-tint', label: 'Terracotta tint', value: '#f7dfd3' },
  { id: 'transparent', label: 'Transparent', value: 'transparent' },
];

const SPACING_OPTIONS = [
  { id: 'tight', label: 'Tight', em: 0.02 },
  { id: 'normal', label: 'Balanced', em: 0.08 },
  { id: 'wide', label: 'Airy', em: 0.18 },
];

const SAMPLE_PHRASES = [
  'hello fezcodex',
  'the quick brown fox',
  'meet at midnight 09',
  'stay curious!',
  'daylight studio, 2026.',
];

const CHART_GROUPS = [
  { id: 'all', label: 'All' },
  { id: 'letters', label: 'Letters' },
  { id: 'numbers', label: 'Numbers' },
  { id: 'punctuation', label: 'Punctuation' },
];

const CHART_ENTRIES = [
  ...'abcdefghijklmnopqrstuvwxyz'.split('').map((char) => ({
    char,
    symbol: SHORTHAND_MAP[char],
    group: 'letters',
  })),
  ...'1234567890'.split('').map((char) => ({
    char,
    symbol: SHORTHAND_MAP[char],
    group: 'numbers',
  })),
  ...['.', ',', '?', '!'].map((char) => ({
    char,
    symbol: SHORTHAND_MAP[char],
    group: 'punctuation',
  })),
];

const GLYPH_FONT_STACK =
  '"Noto Sans Canadian Aboriginal", "Euphemia UCAS", "Segoe UI Symbol", "Studio Inter", system-ui, sans-serif';

const toShorthand = (plain) =>
  plain
    .split('')
    .map((char) => SHORTHAND_MAP[char] || char)
    .join('');

const toPlaintext = (glyphs) =>
  glyphs
    .split('')
    .map((char) => REVERSE_SHORTHAND_MAP[char] || char)
    .join('');

const escapeXml = (str) =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

function wrapGlyphLines(content, maxCharsPerLine) {
  const paragraphs = content.split('\n');
  const lines = [];
  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    const words = para.split(' ');
    let current = '';
    for (const word of words) {
      if (!current) {
        if (word.length <= maxCharsPerLine) {
          current = word;
        } else {
          for (let i = 0; i < word.length; i += maxCharsPerLine) {
            lines.push(word.slice(i, i + maxCharsPerLine));
          }
        }
      } else if (current.length + 1 + word.length <= maxCharsPerLine) {
        current = `${current} ${word}`;
      } else {
        lines.push(current);
        if (word.length <= maxCharsPerLine) {
          current = word;
        } else {
          for (let i = 0; i < word.length; i += maxCharsPerLine) {
            lines.push(word.slice(i, i + maxCharsPerLine));
          }
          current = '';
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines.length ? lines : [''];
}

const FezGlyphPage = () => {
  const { addToast } = useToast();
  const [text, setText] = useState('hello fezcodex');
  const [shorthand, setShorthand] = useState(() =>
    toShorthand('hello fezcodex'),
  );
  const [glyphSize, setGlyphSize] = useState(52);
  const [inkColor, setInkColor] = useState('#16130f');
  const [surfaceColor, setSurfaceColor] = useState('#ffffff');
  const [spacingId, setSpacingId] = useState('normal');
  const [showCaption, setShowCaption] = useState(true);
  const [chartGroup, setChartGroup] = useState('all');
  const [copiedTarget, setCopiedTarget] = useState(null); // 'glyphs' | 'plain' | null

  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const spacing = useMemo(
    () => SPACING_OPTIONS.find((s) => s.id === spacingId) || SPACING_OPTIONS[1],
    [spacingId],
  );

  const visibleChartEntries = useMemo(() => {
    if (chartGroup === 'all') return CHART_ENTRIES;
    return CHART_ENTRIES.filter((entry) => entry.group === chartGroup);
  }, [chartGroup]);

  const mappingStats = useMemo(() => {
    const chars = Array.from(text);
    const nonSpace = chars.filter((c) => c !== ' ' && c !== '\n');
    const mapped = nonSpace.filter((c) => Boolean(SHORTHAND_MAP[c]));
    return {
      total: nonSpace.length,
      mapped: mapped.length,
    };
  }, [text]);

  const handleTextChange = (e) => {
    const newText = e.target.value;
    setText(newText);
    setShorthand(toShorthand(newText));
  };

  const handleShorthandChange = (e) => {
    const newShorthand = e.target.value;
    setShorthand(newShorthand);
    setText(toPlaintext(newShorthand));
  };

  const handleApplySample = (phrase) => {
    setText(phrase);
    setShorthand(toShorthand(phrase));
  };

  const handleSymbolClick = (char, symbol) => {
    const newShorthand = shorthand + symbol;
    setShorthand(newShorthand);
    const mappedChar = REVERSE_SHORTHAND_MAP[symbol] || char;
    setText(text + mappedChar);
  };

  const handleClear = () => {
    setText('');
    setShorthand('');
  };

  const handleCopy = async (value, target) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedTarget(target);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedTarget(null), 1800);
      addToast({
        title: target === 'glyphs' ? 'Glyphs copied' : 'Plaintext copied',
        message:
          target === 'glyphs'
            ? 'FezGlyph text copied to your clipboard.'
            : 'Plaintext copied to your clipboard.',
      });
    } catch (err) {
      addToast({
        title: 'Copy failed',
        message: 'Could not access clipboard.',
        type: 'error',
      });
    }
  };

  const handleDownloadPng = () => {
    if (!shorthand.trim()) return;
    const scale = 2;
    const padX = 64;
    const padY = 56;
    const width = 1080;
    const lineHeight = Math.round(glyphSize * 1.42);
    const letterSpacingPx = glyphSize * spacing.em;
    const approxCharWidth = glyphSize * 0.72 + letterSpacingPx;
    const maxChars = Math.max(
      8,
      Math.floor((width - padX * 2) / approxCharWidth),
    );
    const lines = wrapGlyphLines(shorthand, maxChars);
    const captionBlock = showCaption && text.trim() ? 44 : 0;
    const height = Math.max(
      260,
      padY * 2 + lines.length * lineHeight + captionBlock,
    );

    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    if (surfaceColor !== 'transparent') {
      ctx.fillStyle = surfaceColor;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.fillStyle = inkColor;
    ctx.font = `500 ${glyphSize}px ${GLYPH_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const drawSpacedLine = (line, cx, cy) => {
      const chars = Array.from(line);
      if (chars.length === 0) return;
      const widths = chars.map((ch) => ctx.measureText(ch).width);
      const totalWidth =
        widths.reduce((a, b) => a + b, 0) +
        letterSpacingPx * Math.max(0, chars.length - 1);
      let cursor = cx - totalWidth / 2;
      ctx.textAlign = 'left';
      for (let i = 0; i < chars.length; i++) {
        ctx.fillText(chars[i], cursor, cy);
        cursor += widths[i] + letterSpacingPx;
      }
    };

    const blockHeight = lines.length * lineHeight;
    const startY =
      (height - captionBlock - blockHeight) / 2 + lineHeight / 2;

    lines.forEach((line, idx) => {
      drawSpacedLine(line, width / 2, startY + idx * lineHeight);
    });

    if (showCaption && text.trim()) {
      ctx.fillStyle = '#6c655d';
      ctx.font = '500 18px "Studio Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        text.trim().slice(0, 90),
        width / 2,
        height - padY / 2 - 6,
      );
    }

    const link = document.createElement('a');
    link.download = `fezglyph-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    addToast({
      title: 'PNG downloaded',
      message: 'Saved high-resolution glyph artwork.',
    });
  };

  const handleDownloadSvg = () => {
    if (!shorthand.trim()) return;
    const width = 1080;
    const padX = 64;
    const padY = 56;
    const lineHeight = Math.round(glyphSize * 1.42);
    const letterSpacingPx = Number((glyphSize * spacing.em).toFixed(2));
    const approxCharWidth = glyphSize * 0.72 + letterSpacingPx;
    const maxChars = Math.max(
      8,
      Math.floor((width - padX * 2) / approxCharWidth),
    );
    const lines = wrapGlyphLines(shorthand, maxChars);
    const captionBlock = showCaption && text.trim() ? 44 : 0;
    const height = Math.max(
      260,
      padY * 2 + lines.length * lineHeight + captionBlock,
    );
    const blockHeight = lines.length * lineHeight;
    const startY =
      (height - captionBlock - blockHeight) / 2 + lineHeight * 0.62;

    const bgRect =
      surfaceColor !== 'transparent'
        ? `  <rect width="${width}" height="${height}" rx="28" fill="${surfaceColor}" />\n`
        : '';

    const tspans = lines
      .map(
        (line, idx) =>
          `    <tspan x="${width / 2}" y="${Math.round(startY + idx * lineHeight)}">${escapeXml(line)}</tspan>`,
      )
      .join('\n');

    const captionNode =
      showCaption && text.trim()
        ? `  <text x="${width / 2}" y="${height - Math.round(padY / 2) - 4}" text-anchor="middle" fill="#6c655d" font-family="Inter, system-ui, sans-serif" font-size="18">${escapeXml(text.trim().slice(0, 90))}</text>\n`
        : '';

    const svgSource = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
${bgRect}  <text text-anchor="middle" fill="${inkColor}" font-family="${escapeXml(GLYPH_FONT_STACK)}" font-size="${glyphSize}" letter-spacing="${letterSpacingPx}px">
${tspans}
  </text>
${captionNode}</svg>
`;

    const blob = new Blob([svgSource], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fezglyph-${Date.now()}.svg`;
    link.click();
    URL.revokeObjectURL(url);
    addToast({
      title: 'SVG downloaded',
      message: 'Saved scalable vector glyph file.',
    });
  };

  return (
    <StudioSurface>
      <Seo
        title="FezGlyph | Fezcodex"
        description="Transform text into FezGlyph symbolic script, customize size and color, and export as PNG or SVG."
        keywords={[
          'Fezcodex',
          'fezglyph',
          'symbols',
          'cipher',
          'converter',
          'runes',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">LANGUAGE · SYMBOLIC SCRIPT</p>
            <h1 className="std-title">FezGlyph</h1>
            <p className="std-intro">
              Translate plain English into geometric FezGlyph symbols — or paste
              glyphs to read them back. Style your specimen and download it as
              PNG or SVG.
            </p>
          </div>
          <div className="sapp-head-actions">
            <span className="sapp-chip sapp-chip-sage">
              {mappingStats.mapped}/{mappingStats.total} mapped
            </span>
          </div>
        </header>

        {/* Studio Glyph Specimen Stage */}
        <section
          className="sapp-stage std-flow fg-stage"
          aria-labelledby="fg-stage-title"
        >
          <StudioFlow />
          <StudioShapes />

          <div className="fg-stage-top">
            <h2
              id="fg-stage-title"
              className="std-rulehead"
              style={{ margin: 0 }}
            >
              Glyph stage
            </h2>

            <div className="fg-btn-group">
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={() => handleCopy(shorthand, 'glyphs')}
                disabled={!shorthand}
              >
                {copiedTarget === 'glyphs' ? (
                  <>
                    <CheckIcon weight="bold" size={16} aria-hidden="true" />
                    Copied glyphs
                  </>
                ) : (
                  <>
                    <CopySimpleIcon
                      weight="bold"
                      size={16}
                      aria-hidden="true"
                    />
                    Copy glyphs
                  </>
                )}
              </button>
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={handleDownloadSvg}
                disabled={!shorthand.trim()}
              >
                <FileSvgIcon weight="bold" size={16} aria-hidden="true" />
                SVG
              </button>
              <button
                type="button"
                className="sapp-btn-main"
                onClick={handleDownloadPng}
                disabled={!shorthand.trim()}
              >
                <DownloadSimpleIcon
                  weight="bold"
                  size={16}
                  aria-hidden="true"
                />
                Download PNG
              </button>
            </div>
          </div>

          <div
            className={`fg-specimen${surfaceColor === 'transparent' ? ' is-transparent' : ''}`}
            style={{
              backgroundColor:
                surfaceColor === 'transparent' ? undefined : surfaceColor,
            }}
            aria-live="polite"
          >
            {shorthand ? (
              <>
                <p
                  className="fg-glyph-display"
                  style={{
                    fontSize: `${glyphSize}px`,
                    color: inkColor,
                    letterSpacing: `${spacing.em}em`,
                  }}
                >
                  {shorthand}
                </p>
                {showCaption && text.trim() && (
                  <p className="fg-specimen-caption">{text}</p>
                )}
              </>
            ) : (
              <p className="fg-glyph-placeholder">
                Type below or pick a sample phrase to render glyphs here.
              </p>
            )}
          </div>

          {/* Style Controls */}
          <div className="fg-stage-controls">
            <div className="fg-control-group">
              <div className="fg-control-head">
                <label htmlFor="fg-size-range">Glyph size</label>
                <span className="fg-control-val">{glyphSize}px</span>
              </div>
              <input
                id="fg-size-range"
                type="range"
                min={24}
                max={88}
                step={2}
                value={glyphSize}
                onChange={(e) => setGlyphSize(Number(e.target.value))}
                className="sapp-range"
              />
              <div className="fg-btn-group">
                {SPACING_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="sapp-pill"
                    aria-pressed={spacingId === opt.id}
                    onClick={() => setSpacingId(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="fg-control-group">
              <div className="fg-control-head">
                <span>Ink color</span>
                <span className="fg-control-val">{inkColor}</span>
              </div>
              <div className="fg-swatches" role="group" aria-label="Ink color">
                {INK_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.id}
                    type="button"
                    className="fg-swatch"
                    style={{ background: swatch.value }}
                    aria-label={swatch.label}
                    aria-pressed={
                      inkColor.toLowerCase() === swatch.value.toLowerCase()
                    }
                    title={swatch.label}
                    onClick={() => setInkColor(swatch.value)}
                  />
                ))}
                <input
                  type="color"
                  value={inkColor}
                  onChange={(e) => setInkColor(e.target.value)}
                  className="fg-color-picker"
                  aria-label="Custom ink color"
                  title="Pick custom ink color"
                />
              </div>
            </div>

            <div className="fg-control-group">
              <div className="fg-control-head">
                <span>Backdrop & caption</span>
                <span className="fg-control-val">
                  {surfaceColor === 'transparent' ? 'None' : surfaceColor}
                </span>
              </div>
              <div
                className="fg-swatches"
                role="group"
                aria-label="Backdrop surface"
              >
                {SURFACE_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.id}
                    type="button"
                    className={`fg-swatch${swatch.value === 'transparent' ? ' is-transparent-chip' : ''}`}
                    style={
                      swatch.value === 'transparent'
                        ? undefined
                        : { background: swatch.value }
                    }
                    aria-label={swatch.label}
                    aria-pressed={surfaceColor === swatch.value}
                    title={swatch.label}
                    onClick={() => setSurfaceColor(swatch.value)}
                  />
                ))}
                <button
                  type="button"
                  className="sapp-pill"
                  aria-pressed={showCaption}
                  onClick={() => setShowCaption((prev) => !prev)}
                >
                  Caption
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Sample Phrases Bar */}
        <div className="sapp-bar fg-samples-bar">
          <div className="fg-samples-list">
            <span className="fg-samples-label">
              <SparkleIcon
                size={14}
                weight="bold"
                style={{ verticalAlign: '-2px', marginRight: 5 }}
                aria-hidden="true"
              />
              Sample phrases:
            </span>
            {SAMPLE_PHRASES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                className="sapp-pill"
                aria-pressed={text === phrase}
                onClick={() => handleApplySample(phrase)}
              >
                {phrase}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="sapp-btn-sm"
            onClick={handleClear}
            disabled={!text && !shorthand}
          >
            <EraserIcon size={14} weight="bold" aria-hidden="true" />
            Clear
          </button>
        </div>

        {/* Bidirectional Translator */}
        <div className="sapp-grid-even fg-translator">
          <section className="sapp-card" aria-labelledby="fg-plain-title">
            <div className="sapp-card-head">
              <h2 id="fg-plain-title">Plaintext</h2>
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={() => handleCopy(text, 'plain')}
                disabled={!text}
              >
                {copiedTarget === 'plain' ? (
                  <>
                    <CheckIcon size={14} weight="bold" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <CopySimpleIcon
                      size={14}
                      weight="bold"
                      aria-hidden="true"
                    />
                    Copy
                  </>
                )}
              </button>
            </div>
            <label htmlFor="fg-plain-input" className="sapp-sr">
              Plaintext input
            </label>
            <textarea
              id="fg-plain-input"
              value={text}
              onChange={handleTextChange}
              placeholder="Type English text, numbers, or punctuation…"
              className="sapp-textarea"
            />
          </section>

          <section className="sapp-card" aria-labelledby="fg-glyph-title">
            <div className="sapp-card-head">
              <h2 id="fg-glyph-title">FezGlyph</h2>
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={() => handleCopy(shorthand, 'glyphs')}
                disabled={!shorthand}
              >
                {copiedTarget === 'glyphs' ? (
                  <>
                    <CheckIcon size={14} weight="bold" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <CopySimpleIcon
                      size={14}
                      weight="bold"
                      aria-hidden="true"
                    />
                    Copy
                  </>
                )}
              </button>
            </div>
            <label htmlFor="fg-glyph-input" className="sapp-sr">
              FezGlyph input and output
            </label>
            <textarea
              id="fg-glyph-input"
              value={shorthand}
              onChange={handleShorthandChange}
              placeholder="Paste FezGlyph symbols here to decode back to plaintext…"
              className="sapp-textarea fg-textarea-glyphs"
            />
          </section>
        </div>

        {/* Interactive Reference Chart */}
        <section
          className="sapp-card fg-card-section"
          aria-labelledby="fg-chart-title"
        >
          <div className="sapp-card-head">
            <div>
              <h2
                id="fg-chart-title"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                <TranslateIcon
                  size={22}
                  weight="duotone"
                  style={{ color: 'var(--std-accent)' }}
                  aria-hidden="true"
                />
                Reference chart
              </h2>
              <p
                style={{
                  margin: '4px 0 0',
                  fontSize: '0.875rem',
                  color: 'var(--std-muted)',
                }}
              >
                Click any glyph to append it to your message.
              </p>
            </div>

            <div className="sapp-tabs" role="group" aria-label="Filter symbols">
              {CHART_GROUPS.map((group) => (
                <button
                  key={group.id}
                  type="button"
                  className="sapp-tab"
                  aria-pressed={chartGroup === group.id}
                  onClick={() => setChartGroup(group.id)}
                >
                  {group.label}
                </button>
              ))}
            </div>
          </div>

          <div className="fg-chart-grid">
            {visibleChartEntries.map(({ char, symbol }) => (
              <button
                key={char}
                type="button"
                className="fg-chart-tile"
                onClick={() => handleSymbolClick(char, symbol)}
                aria-label={`Append ${char} (${symbol})`}
              >
                <span className="fg-chart-symbol" aria-hidden="true">
                  {symbol}
                </span>
                <span className="fg-chart-key">{char}</span>
              </button>
            ))}
          </div>
        </section>

        {/* About & Attribution */}
        <section
          className="sapp-card fg-card-section"
          aria-labelledby="fg-about-title"
        >
          <h2
            id="fg-about-title"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            <BookOpenTextIcon
              size={22}
              weight="duotone"
              style={{ color: 'var(--std-terra)' }}
              aria-hidden="true"
            />
            About FezGlyph
          </h2>
          <div className="fg-about-body">
            <p>
              The symbols used in <strong>FezGlyph</strong> belong to{' '}
              <strong>Canadian Aboriginal Syllabics</strong>. Their inclusion
              here is purely for visual and aesthetic exploration within this
              digital art project, with full respect for the Indigenous
              communities, histories, and living traditions behind these
              scripts.
            </p>
            <ul className="fg-about-list">
              <li>
                <strong>Origin:</strong> Developed in the 1840s by James Evans
                in collaboration with Indigenous speakers.
              </li>
              <li>
                <strong>Usage:</strong> A family of writing systems used by
                several Indigenous peoples in Canada, including the Cree,
                Ojibwe, and Inuit.
              </li>
              <li>
                <strong>Context:</strong> While used here as a simple
                substitution cipher for their geometric forms, in real use they
                form a syllabary where each character represents a sound
                combination (such as &ldquo;ma&rdquo;, &ldquo;ni&rdquo;, or
                &ldquo;po&rdquo;).
              </li>
            </ul>
          </div>
        </section>
      </div>
    </StudioSurface>
  );
};

export default FezGlyphPage;

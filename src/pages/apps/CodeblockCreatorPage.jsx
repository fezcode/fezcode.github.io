import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  DownloadSimpleIcon,
  CodeIcon,
  PaletteIcon,
  SlidersHorizontalIcon,
  CopySimpleIcon,
  CheckIcon,
  SparkleIcon,
  SunIcon,
  MoonIcon,
} from '@phosphor-icons/react';
import Prism from 'prismjs';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-csharp';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-rust';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-markup'; // HTML

import {
  atomDark,
  dracula,
  vscDarkPlus,
  materialDark,
  nord,
  oneDark,
  synthwave84,
} from 'react-syntax-highlighter/dist/esm/styles/prism';

import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './CodeblockCreator.css';

// Custom Studio (Daylight) syntax theme tuned to the warm Studio palette
const studioDaylightTheme = {
  'pre[class*="language-"]': { background: '#faf9f6', color: '#16130f' },
  'code[class*="language-"]': { background: '#faf9f6', color: '#16130f' },
  comment: { color: '#7a7269' },
  prolog: { color: '#7a7269' },
  doctype: { color: '#7a7269' },
  cdata: { color: '#7a7269' },
  punctuation: { color: '#6c655d' },
  property: { color: '#365c97' },
  tag: { color: '#c96442' },
  boolean: { color: '#a4462a' },
  number: { color: '#a4462a' },
  constant: { color: '#a4462a' },
  symbol: { color: '#a4462a' },
  selector: { color: '#3f7a5c' },
  'attr-name': { color: '#83601c' },
  string: { color: '#2f6d4f' },
  char: { color: '#2f6d4f' },
  builtin: { color: '#365c97' },
  operator: { color: '#6c655d' },
  entity: { color: '#83601c' },
  url: { color: '#365c97' },
  atrule: { color: '#c96442' },
  'attr-value': { color: '#2f6d4f' },
  keyword: { color: '#b8502e' },
  function: { color: '#365c97' },
  'class-name': { color: '#77518b' },
  regex: { color: '#9d4660' },
  important: { color: '#b8502e' },
  variable: { color: '#16130f' },
};

const themes = {
  'Studio Daylight': studioDaylightTheme,
  'Atom Dark': atomDark,
  Dracula: dracula,
  'VS Code Dark': vscDarkPlus,
  'Material Dark': materialDark,
  Nord: nord,
  'One Dark': oneDark,
  'Synthwave 84': synthwave84,
};

const LIGHT_THEMES = new Set(['Studio Daylight']);

const languages = [
  'javascript',
  'typescript',
  'jsx',
  'tsx',
  'python',
  'html',
  'css',
  'rust',
  'go',
  'json',
  'bash',
  'sql',
  'java',
  'csharp',
  'cpp',
];

const backgrounds = [
  { name: 'Studio Daylight', value: ['#dcebe1', '#f7dfd3', '#f6e9cc'] },
  { name: 'Warm Sand', value: ['#f2f0eb', '#e8dfd1', '#f7dfd3'] },
  { name: 'Sage Field', value: ['#dcebe1', '#b8d7c5', '#e7efe9'] },
  { name: 'Midnight', value: ['#312e81', '#111827', '#000000'] },
  { name: 'Emerald', value: ['#064e3b', '#134e4a', '#000000'] },
  { name: 'Rose', value: ['#881337', '#831843', '#000000'] },
  { name: 'Cyber', value: ['#06b6d4', '#3b82f6', '#6366f1'] },
  { name: 'Sunset', value: ['#fb923c', '#ec4899', '#9333ea'] },
  { name: 'Solid Black', value: ['#050505', '#050505', '#050505'] },
];

const fonts = [
  'IBM Plex Mono',
  'JetBrains Mono',
  'Fira Code',
  'Source Code Pro',
  'Consolas',
  'Monaco',
  'Ubuntu Mono',
  'Courier New',
];

const SAMPLE_SNIPPETS = [
  {
    id: 'welcome',
    label: 'JavaScript',
    language: 'javascript',
    fileName: 'script.js',
    code: `const greeting = "Hello, Fezcodex!";\n\nfunction welcome() {\n  console.log(greeting);\n  return true;\n}`,
  },
  {
    id: 'react',
    label: 'React Hook',
    language: 'jsx',
    fileName: 'useDebounce.jsx',
    code: `import { useEffect, useState } from 'react';\n\nexport function useDebounce(value, delay = 250) {\n  const [debounced, setDebounced] = useState(value);\n\n  useEffect(() => {\n    const id = setTimeout(() => setDebounced(value), delay);\n    return () => clearTimeout(id);\n  }, [value, delay]);\n\n  return debounced;\n}`,
  },
  {
    id: 'python',
    label: 'Python',
    language: 'python',
    fileName: 'palette.py',
    code: `from dataclasses import dataclass\n\n@dataclass(frozen=True)\nclass Swatch:\n    name: str\n    hex_code: str\n\ndef daylight_palette() -> list[Swatch]:\n    return [\n        Swatch("Paper", "#faf9f6"),\n        Swatch("Sage", "#3f7a5c"),\n        Swatch("Terracotta", "#c96442"),\n    ]`,
  },
  {
    id: 'rust',
    label: 'Rust',
    language: 'rust',
    fileName: 'tempo.rs',
    code: `pub fn classify_bpm(bpm: u16) -> &'static str {\n    match bpm {\n        0..=59 => "Largo",\n        60..=75 => "Adagio",\n        76..=107 => "Andante",\n        108..=119 => "Moderato",\n        _ => "Allegro",\n    }\n}`,
  },
  {
    id: 'sql',
    label: 'SQL',
    language: 'sql',
    fileName: 'analytics.sql',
    code: `SELECT\n  category,\n  COUNT(*) AS total_apps,\n  MAX(updated_at) AS latest_release\nFROM studio_apps\nWHERE published = true\nGROUP BY category\nORDER BY total_apps DESC;`,
  },
  {
    id: 'css',
    label: 'CSS Tokens',
    language: 'css',
    fileName: 'daylight.css',
    code: `:root {\n  --paper: #faf9f6;\n  --ink: #16130f;\n  --sage: #3f7a5c;\n  --terracotta: #c96442;\n}\n\n.card {\n  background: #ffffff;\n  border-radius: 24px;\n}`,
  },
];

const CodeblockCreatorPage = () => {
  const { addToast } = useToast();
  const canvasRef = useRef(null);
  const copyTimerRef = useRef(null);

  // State — starts with the signature Studio Daylight window preset
  const [code, setCode] = useState(SAMPLE_SNIPPETS[0].code);
  const [language, setLanguage] = useState(SAMPLE_SNIPPETS[0].language);
  const [themeName, setThemeName] = useState('Studio Daylight');
  const [fontFamily, setFontFamily] = useState('IBM Plex Mono');
  const [fileName, setFileName] = useState(SAMPLE_SNIPPETS[0].fileName);
  const [background, setBackground] = useState(backgrounds[0]);
  const [paddingX, setPaddingX] = useState(56);
  const [paddingY, setPaddingY] = useState(48);
  const [borderRadius, setBorderRadius] = useState(16);
  const [showWindowControls, setShowWindowControls] = useState(true);
  const [showBackground, setShowBackground] = useState(true);
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const [copiedPng, setCopiedPng] = useState(false);

  // Constants
  const fontScale = 2; // Internal scaling for sharpness
  const baseFontSize = 14;
  const lineHeight = 1.55;

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const getThemeBackground = useCallback((name) => {
    const theme = themes[name];
    const bg =
      theme['pre[class*="language-"]']?.background ||
      theme['code[class*="language-"]']?.background;
    if (bg && bg !== 'inherit') return bg;

    switch (name) {
      case 'Studio Daylight':
        return '#faf9f6';
      case 'Dracula':
        return '#282a36';
      case 'Nord':
        return '#2e3440';
      case 'Synthwave 84':
        return '#262335';
      case 'Atom Dark':
        return '#1d1f21';
      case 'One Dark':
        return '#282c34';
      case 'Material Dark':
        return '#2f2f2f';
      default:
        return '#1e1e1e';
    }
  }, []);

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const isLight = LIGHT_THEMES.has(themeName);

    // 1. Calculate Content Dimensions
    const activeTheme = themes[themeName];
    let grammar = Prism.languages[language] || Prism.languages.javascript;
    if (language === 'html') grammar = Prism.languages.markup;

    const tokens = Prism.tokenize(code, grammar);

    // Set font for measurement
    const currentFont = `"${fontFamily}", monospace`;
    ctx.font = `${baseFontSize * fontScale}px ${currentFont}`;

    // Line Numbers Logic
    const lines = code.split('\n');
    const lineCount = lines.length;
    const gutterWidth = showLineNumbers
      ? ctx.measureText(lineCount.toString()).width + 40 * fontScale
      : 0;

    const metrics = measureTokens(
      ctx,
      tokens,
      baseFontSize * fontScale,
      lineHeight,
    );

    const contentWidth = Math.max(
      600 * fontScale,
      metrics.width + gutterWidth + paddingX * fontScale * 2,
    );
    const contentHeight =
      metrics.height + paddingY * fontScale * 2 + 44 * fontScale;

    // Canvas Size
    const outerPaddingX = showBackground ? paddingX * fontScale : 0;
    const outerPaddingY = showBackground ? paddingY * fontScale : 0;
    const totalWidth = contentWidth + outerPaddingX * 2;
    const totalHeight = contentHeight + outerPaddingY * 2;

    canvas.width = totalWidth;
    canvas.height = totalHeight;

    ctx.clearRect(0, 0, totalWidth, totalHeight);

    // 2. Draw Background
    if (showBackground) {
      const bgGrad = ctx.createLinearGradient(0, 0, totalWidth, totalHeight);
      bgGrad.addColorStop(0, background.value[0]);
      bgGrad.addColorStop(0.5, background.value[1]);
      bgGrad.addColorStop(1, background.value[2]);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, totalWidth, totalHeight);
    }

    // 3. Draw Window
    const windowX = outerPaddingX;
    const windowY = outerPaddingY;
    const windowW = contentWidth;
    const windowH = contentHeight;
    const radius = borderRadius * fontScale;

    ctx.shadowColor = isLight
      ? 'rgba(22, 19, 15, 0.16)'
      : 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 40 * fontScale;
    ctx.shadowOffsetY = 20 * fontScale;

    ctx.fillStyle = getThemeBackground(themeName);
    roundRect(ctx, windowX, windowY, windowW, windowH, radius);
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Subtle window outline for crisp edge on light themes
    ctx.strokeStyle = isLight
      ? 'rgba(22, 19, 15, 0.1)'
      : 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1 * fontScale;
    roundRect(ctx, windowX, windowY, windowW, windowH, radius);
    ctx.stroke();

    // Clip
    ctx.save();
    roundRect(ctx, windowX, windowY, windowW, windowH, radius);
    ctx.clip();

    // 4. Draw Header
    const headerH = 44 * fontScale;
    ctx.fillStyle = isLight
      ? 'rgba(22, 19, 15, 0.035)'
      : 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(windowX, windowY, windowW, headerH);

    // Border bottom
    ctx.strokeStyle = isLight
      ? 'rgba(22, 19, 15, 0.08)'
      : 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1 * fontScale;
    ctx.beginPath();
    ctx.moveTo(windowX, windowY + headerH);
    ctx.lineTo(windowX + windowW, windowY + headerH);
    ctx.stroke();

    // Window Controls
    if (showWindowControls) {
      const dotY = windowY + headerH / 2;
      const dotStart = windowX + 22 * fontScale;
      const dotGap = 20 * fontScale;
      const dotRadius = 6 * fontScale;

      if (isLight) {
        // Warm Studio Daylight window dots
        drawCircle(ctx, dotStart, dotY, dotRadius, '#c96442');
        drawCircle(ctx, dotStart + dotGap, dotY, dotRadius, '#e3b65b');
        drawCircle(ctx, dotStart + dotGap * 2, dotY, dotRadius, '#3f7a5c');
      } else {
        drawCircle(ctx, dotStart, dotY, dotRadius, '#ff5f56');
        drawCircle(ctx, dotStart + dotGap, dotY, dotRadius, '#ffbd2e');
        drawCircle(ctx, dotStart + dotGap * 2, dotY, dotRadius, '#27c93f');
      }
    }

    // Filename
    if (fileName) {
      ctx.fillStyle = isLight
        ? 'rgba(22, 19, 15, 0.58)'
        : 'rgba(255, 255, 255, 0.55)';
      ctx.font = `500 ${12 * fontScale}px ${currentFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fileName, windowX + windowW / 2, windowY + headerH / 2);
    }

    // 5. Draw Content (Line Numbers + Code)
    const startY = windowY + headerH + paddingY * fontScale;

    if (showLineNumbers) {
      ctx.fillStyle = isLight
        ? 'rgba(22, 19, 15, 0.34)'
        : 'rgba(255, 255, 255, 0.3)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.font = `${baseFontSize * fontScale}px ${currentFont}`;

      let numY = startY;
      const numX =
        windowX + paddingX * fontScale + gutterWidth - 20 * fontScale;

      for (let i = 1; i <= lineCount; i++) {
        ctx.fillText(i.toString(), numX, numY);
        numY += baseFontSize * fontScale * lineHeight;
      }
    }

    // Draw Code
    ctx.translate(windowX + paddingX * fontScale + gutterWidth, startY);

    ctx.font = `${baseFontSize * fontScale}px ${currentFont}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    drawTokens(ctx, tokens, activeTheme, baseFontSize * fontScale, lineHeight);

    ctx.restore();
  }, [
    code,
    language,
    themeName,
    fileName,
    background,
    paddingX,
    paddingY,
    showWindowControls,
    showBackground,
    showLineNumbers,
    fontFamily,
    borderRadius,
    getThemeBackground,
  ]);

  useEffect(() => {
    document.fonts.ready.then(() => {
      renderCanvas();
    });
  }, [renderCanvas]);

  const applyStudioDaylightPreset = () => {
    setThemeName('Studio Daylight');
    setBackground(backgrounds[0]);
    setShowBackground(true);
    setShowWindowControls(true);
    setBorderRadius(16);
    setPaddingX(56);
    setPaddingY(48);
  };

  const applyDarkStudioPreset = () => {
    setThemeName('Atom Dark');
    setBackground(backgrounds[3]); // Midnight
    setShowBackground(true);
    setShowWindowControls(true);
    setBorderRadius(14);
    setPaddingX(64);
    setPaddingY(56);
  };

  const loadSnippet = (snippet) => {
    setCode(snippet.code);
    setLanguage(snippet.language);
    setFileName(snippet.fileName);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    const cleanName = (fileName || 'codeblock').replace(/[^a-z0-9.-]/gi, '_');
    link.download = `${cleanName}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
    addToast({
      title: 'PNG downloaded',
      message: 'High-resolution code snapshot saved.',
    });
  };

  const handleCopyPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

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

    canvas.toBlob((blob) => {
      if (!blob) return;
      navigator.clipboard
        .write([new ClipboardItem({ 'image/png': blob })])
        .then(() => {
          setCopiedPng(true);
          clearTimeout(copyTimerRef.current);
          copyTimerRef.current = setTimeout(() => setCopiedPng(false), 1800);
          addToast({
            title: 'Image copied',
            message: 'PNG snapshot copied to clipboard.',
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

  const isDaylightActive =
    themeName === 'Studio Daylight' && background.name === 'Studio Daylight';

  return (
    <StudioSurface>
      <Seo
        title="Codeblock Creator | Fezcodex"
        description="Create aesthetic code snapshots for social media and documentation."
        keywords={[
          'codeblock',
          'snapshot',
          'code image',
          'developer tools',
          'fezcodex',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DEVELOPER · CODE SNAPSHOTS</p>
            <h1 className="std-title">Codeblock creator</h1>
            <p className="std-intro">
              Turn code snippets into crisp, shareable PNGs with syntax
              highlighting, warm Daylight or dark editor themes, and custom
              window framing.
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
                  PNG copied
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
              <DownloadSimpleIcon weight="bold" size={18} aria-hidden="true" />
              Download PNG
            </button>
          </div>
        </header>

        <div className="sapp-grid-sidebar">
          {/* LEFT: Controls Sidebar */}
          <div className="sapp-stack">
            {/* Code Input Card */}
            <section className="sapp-card" aria-labelledby="cbc-input-title">
              <div className="sapp-card-head">
                <h2 id="cbc-input-title">Source code</h2>
                <CodeIcon
                  size={18}
                  weight="bold"
                  color="var(--std-muted)"
                  aria-hidden="true"
                />
              </div>

              <div className="cbc-field">
                <span className="sapp-label">Quick sample snippets</span>
                <div className="cbc-snippet-bar">
                  {SAMPLE_SNIPPETS.map((snippet) => (
                    <button
                      key={snippet.id}
                      type="button"
                      className={`sapp-pill${code === snippet.code && language === snippet.language ? ' is-active' : ''}`}
                      onClick={() => loadSnippet(snippet)}
                    >
                      {snippet.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="cbc-field">
                <label className="sapp-label" htmlFor="cbc-code-input">
                  Code
                </label>
                <textarea
                  id="cbc-code-input"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  rows={8}
                  className="sapp-textarea is-mono cbc-textarea"
                  placeholder="// Paste your code here..."
                  spellCheck={false}
                />
              </div>

              <div className="cbc-two-col">
                <div className="cbc-field">
                  <label className="sapp-label" htmlFor="cbc-language">
                    Language
                  </label>
                  <select
                    id="cbc-language"
                    className="sapp-select"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  >
                    {languages.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="cbc-field">
                  <label className="sapp-label" htmlFor="cbc-filename">
                    Filename
                  </label>
                  <input
                    id="cbc-filename"
                    type="text"
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    className="sapp-input is-mono"
                    placeholder="index.js"
                  />
                </div>
              </div>
            </section>

            {/* Theme & Backdrop Card */}
            <section className="sapp-card" aria-labelledby="cbc-style-title">
              <div className="sapp-card-head">
                <h2 id="cbc-style-title">Style & backdrop</h2>
                <PaletteIcon
                  size={18}
                  weight="bold"
                  color="var(--std-muted)"
                  aria-hidden="true"
                />
              </div>

              <div className="cbc-two-col">
                <div className="cbc-field">
                  <label className="sapp-label" htmlFor="cbc-theme">
                    Syntax theme
                  </label>
                  <select
                    id="cbc-theme"
                    className="sapp-select"
                    value={themeName}
                    onChange={(e) => setThemeName(e.target.value)}
                  >
                    {Object.keys(themes).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="cbc-field">
                  <label className="sapp-label" htmlFor="cbc-font">
                    Font family
                  </label>
                  <select
                    id="cbc-font"
                    className="sapp-select"
                    value={fontFamily}
                    onChange={(e) => setFontFamily(e.target.value)}
                  >
                    {fonts.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="cbc-field">
                <span className="sapp-label">Canvas backdrop</span>
                <div className="cbc-swatches">
                  {backgrounds.map((bg) => (
                    <button
                      key={bg.name}
                      type="button"
                      className={`cbc-swatch-btn${background.name === bg.name ? ' is-active' : ''}`}
                      onClick={() => setBackground(bg)}
                    >
                      <span
                        className="cbc-swatch-dot"
                        style={{
                          background: `linear-gradient(135deg, ${bg.value[0]}, ${bg.value[1]}, ${bg.value[2]})`,
                        }}
                        aria-hidden="true"
                      />
                      <span>{bg.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                className="sapp-toggle"
                aria-pressed={showBackground}
                onClick={() => setShowBackground(!showBackground)}
              >
                <span>Show backdrop gradient</span>
                <span className="sapp-switch" aria-hidden="true" />
              </button>
            </section>

            {/* Window Properties Card */}
            <section className="sapp-card" aria-labelledby="cbc-window-title">
              <div className="sapp-card-head">
                <h2 id="cbc-window-title">Window frame</h2>
                <SlidersHorizontalIcon
                  size={18}
                  weight="bold"
                  color="var(--std-muted)"
                  aria-hidden="true"
                />
              </div>

              <div className="cbc-field">
                <div className="cbc-slider-meta">
                  <span>Corner radius</span>
                  <span className="cbc-slider-val">{borderRadius} px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={32}
                  value={borderRadius}
                  onChange={(e) => setBorderRadius(parseInt(e.target.value, 10))}
                  className="sapp-range"
                />
              </div>

              <div className="cbc-two-col">
                <div className="cbc-field">
                  <div className="cbc-slider-meta">
                    <span>Padding X</span>
                    <span className="cbc-slider-val">{paddingX} px</span>
                  </div>
                  <input
                    type="range"
                    min={32}
                    max={128}
                    step={8}
                    value={paddingX}
                    onChange={(e) => setPaddingX(parseInt(e.target.value, 10))}
                    className="sapp-range"
                  />
                </div>
                <div className="cbc-field">
                  <div className="cbc-slider-meta">
                    <span>Padding Y</span>
                    <span className="cbc-slider-val">{paddingY} px</span>
                  </div>
                  <input
                    type="range"
                    min={32}
                    max={128}
                    step={8}
                    value={paddingY}
                    onChange={(e) => setPaddingY(parseInt(e.target.value, 10))}
                    className="sapp-range"
                  />
                </div>
              </div>

              <button
                type="button"
                className="sapp-toggle"
                aria-pressed={showLineNumbers}
                onClick={() => setShowLineNumbers(!showLineNumbers)}
              >
                <span>Line numbers</span>
                <span className="sapp-switch" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="sapp-toggle"
                aria-pressed={showWindowControls}
                onClick={() => setShowWindowControls(!showWindowControls)}
              >
                <span>Window controls</span>
                <span className="sapp-switch" aria-hidden="true" />
              </button>
            </section>
          </div>

          {/* RIGHT: Live Preview Stage */}
          <div className="sapp-stack">
            <section
              className="sapp-stage std-flow"
              aria-labelledby="cbc-stage-title"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="cbc-stage-title" className="sapp-sr">
                Code snapshot preview
              </h2>

              <div className="cbc-stage-wrap">
                <div className="cbc-stage-bar">
                  <div
                    className="sapp-tabs"
                    role="group"
                    aria-label="Quick window presets"
                  >
                    <button
                      type="button"
                      className="sapp-tab"
                      aria-pressed={isDaylightActive}
                      onClick={applyStudioDaylightPreset}
                    >
                      <SunIcon weight="bold" size={15} aria-hidden="true" />
                      Studio Daylight
                    </button>
                    <button
                      type="button"
                      className="sapp-tab"
                      aria-pressed={
                        themeName === 'Atom Dark' &&
                        background.name === 'Midnight'
                      }
                      onClick={applyDarkStudioPreset}
                    >
                      <MoonIcon weight="bold" size={15} aria-hidden="true" />
                      Midnight Dark
                    </button>
                  </div>

                  <div className="cbc-stage-actions">
                    <span className="sapp-chip sapp-chip-sage">
                      <SparkleIcon weight="fill" size={13} aria-hidden="true" />
                      2× Retina PNG
                    </span>
                  </div>
                </div>

                <div className="cbc-canvas-box">
                  <canvas ref={canvasRef} className="cbc-canvas" />
                </div>

                <div className="cbc-meta-row">
                  <span>
                    {code.split('\n').length}{' '}
                    {code.split('\n').length === 1 ? 'line' : 'lines'} ·{' '}
                    {language.toUpperCase()} · {themeName}
                  </span>
                  <span>Rendered natively on HTML5 Canvas</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

// --- Helpers ---

const roundRect = (ctx, x, y, w, h, r) => {
  if (w < 2 * r) r = w / 2;
  if (h < 2 * r) r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const drawCircle = (ctx, x, y, r, color) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
};

const measureTokens = (ctx, tokens, fontSize, lineHeight) => {
  let width = 0;
  let height = fontSize * lineHeight;
  let currentLineW = 0;

  const traverse = (toks) => {
    toks.forEach((token) => {
      if (typeof token === 'string') {
        const lines = token.split('\n');
        lines.forEach((line, i) => {
          if (i > 0) {
            width = Math.max(width, currentLineW);
            currentLineW = 0;
            height += fontSize * lineHeight;
          }
          currentLineW += ctx.measureText(line).width;
        });
      } else if (Array.isArray(token.content)) {
        traverse(token.content);
      } else {
        const lines = token.content.toString().split('\n');
        lines.forEach((line, i) => {
          if (i > 0) {
            width = Math.max(width, currentLineW);
            currentLineW = 0;
            height += fontSize * lineHeight;
          }
          currentLineW += ctx.measureText(line).width;
        });
      }
    });
  };

  if (Array.isArray(tokens)) {
    traverse(tokens);
  } else {
    traverse([tokens]);
  }

  width = Math.max(width, currentLineW);
  return { width, height };
};

const drawTokens = (ctx, tokens, theme, fontSize, lineHeight) => {
  let x = 0;
  let y = 0;

  const getColor = (type) => {
    if (!type) return theme['code[class*="language-"]']?.color || '#abb2bf';
    if (theme[type]) return theme[type].color;
    return (
      theme[type]?.color ||
      theme['code[class*="language-"]']?.color ||
      '#abb2bf'
    );
  };

  const drawText = (text, color) => {
    const lines = text.split('\n');
    lines.forEach((line, i) => {
      if (i > 0) {
        x = 0;
        y += fontSize * lineHeight;
      }
      if (line) {
        ctx.fillStyle = color;
        ctx.fillText(line, x, y);
        x += ctx.measureText(line).width;
      }
    });
  };

  const traverse = (toks, parentType) => {
    toks.forEach((token) => {
      if (typeof token === 'string') {
        drawText(token, getColor(parentType));
      } else {
        const type = token.type;
        if (Array.isArray(token.content)) {
          traverse(token.content, type);
        } else {
          drawText(token.content.toString(), getColor(type));
        }
      }
    });
  };

  if (Array.isArray(tokens)) {
    traverse(tokens);
  } else {
    traverse([tokens]);
  }
};

export default CodeblockCreatorPage;

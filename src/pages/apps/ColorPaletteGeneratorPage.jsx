import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CopySimpleIcon,
  ArrowsClockwiseIcon,
  LockIcon,
  LockOpenIcon,
  ArrowUUpLeftIcon,
  DownloadSimpleIcon,
  SlidersHorizontalIcon,
  CheckIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import './ColorPalette.css';

// ---------------------------------------------------------------------------
// Color Palette Generator, Studio (Daylight) style: HSL harmony modes,
// per-swatch locking & direct hex editing, WCAG contrast readout, undo
// history, live UI specimen preview, and CSS/Tailwind/JSON/PNG export.
// ---------------------------------------------------------------------------

const HARMONIES = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'analogous', label: 'Analogous' },
  { id: 'complementary', label: 'Complementary' },
  { id: 'triadic', label: 'Triadic' },
  { id: 'monochrome', label: 'Monochrome' },
];

const COUNTS = [3, 4, 5, 6];
const EXPORT_MODES = [
  { id: 'css', label: 'CSS' },
  { id: 'tailwind', label: 'Tailwind' },
  { id: 'json', label: 'JSON' },
];

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 100) / 100;
  const lig = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (n) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, '0');
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return [h, Math.round(s * 100), Math.round(l * 100)];
}

function relativeLuminance(r, g, b) {
  const norm = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * norm[0] + 0.7152 * norm[1] + 0.0722 * norm[2];
}

function contrastRatio(hex1, hex2) {
  const l1 = relativeLuminance(...hexToRgb(hex1));
  const l2 = relativeLuminance(...hexToRgb(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function bestInkFor(hex) {
  const onDark = contrastRatio(hex, '#16130f');
  const onLight = contrastRatio(hex, '#faf9f6');
  if (onDark >= onLight) {
    return { ink: '#16130f', ratio: onDark };
  }
  return { ink: '#faf9f6', ratio: onLight };
}

function buildHarmonyHexes(harmony, count, anchorHex = null) {
  const [baseH, baseS, baseL] = anchorHex
    ? rgbToHsl(...hexToRgb(anchorHex))
    : [
        Math.floor(Math.random() * 360),
        42 + Math.floor(Math.random() * 34),
        46 + Math.floor(Math.random() * 18),
      ];

  const hexes = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    let h = baseH;
    let s = baseS;
    let l = baseL;

    if (harmony === 'analogous') {
      h = baseH + (t - 0.5) * 70;
      s = clamp(baseS + (i % 2 === 0 ? 6 : -8), 22, 82);
      l = clamp(24 + t * 58, 18, 88);
    } else if (harmony === 'complementary') {
      const half = Math.ceil(count / 2);
      const isComp = i >= half;
      h = isComp ? baseH + 180 + (i - half) * 12 : baseH + i * 10;
      s = clamp(baseS + (isComp ? 4 : -4), 24, 82);
      l = isComp ? clamp(32 + (i - half) * 20, 22, 82) : clamp(24 + i * 22, 20, 86);
    } else if (harmony === 'triadic') {
      const triad = [0, 120, 240];
      h = baseH + triad[i % 3] + Math.floor(i / 3) * 14;
      s = clamp(baseS + (i % 2 === 0 ? 4 : -10), 26, 78);
      l = clamp(26 + t * 56, 20, 86);
    } else if (harmony === 'monochrome') {
      h = baseH + (t - 0.5) * 10;
      s = clamp(baseS - Math.abs(t - 0.5) * 24, 14, 78);
      l = clamp(18 + t * 70, 16, 90);
    } else {
      // Balanced curated daylight feel: anchor, soft light, muted mid, rich accent, deep ink
      const offsets = [0, 28, -32, 165, 205, 90];
      const lightnessCurve = [90, 74, 56, 40, 22, 64];
      h = baseH + offsets[i % offsets.length] + (Math.random() * 14 - 7);
      s = clamp(baseS + (i === 0 ? -18 : i === 4 ? -12 : 6), 16, 78);
      l = clamp(lightnessCurve[i % lightnessCurve.length] + (Math.random() * 8 - 4), 16, 93);
    }
    hexes.push(hslToHex(h, s, l));
  }
  return hexes;
}

function ColorPaletteGeneratorPage() {
  const { addToast } = useToast();
  const [harmony, setHarmony] = useState('balanced');
  const [count, setCount] = useState(5);
  const [swatches, setSwatches] = useState(() =>
    buildHarmonyHexes('balanced', 5).map((hex) => ({ hex, locked: false })),
  );
  const [history, setHistory] = useState([]);
  const [exportMode, setExportMode] = useState('css');
  const [copiedExport, setCopiedExport] = useState(false);

  const regenerate = useCallback(
    (nextHarmony = harmony, nextCount = count) => {
      setSwatches((current) => {
        setHistory((h) => [current, ...h].slice(0, 15));
        const lockedAnchor = current.find((s) => s.locked)?.hex || null;
        const fresh = buildHarmonyHexes(nextHarmony, nextCount, lockedAnchor);
        return Array.from({ length: nextCount }, (_, i) => {
          if (current[i]?.locked) return current[i];
          return { hex: fresh[i], locked: false };
        });
      });
    },
    [harmony, count],
  );

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const [prev, ...rest] = h;
      setSwatches(prev);
      setCount(prev.length);
      return rest;
    });
  }, []);

  const toggleLock = (index) => {
    setSwatches((prev) =>
      prev.map((s, i) => (i === index ? { ...s, locked: !s.locked } : s)),
    );
  };

  const updateHex = (index, hex) => {
    setSwatches((prev) =>
      prev.map((s, i) => (i === index ? { ...s, hex } : s)),
    );
  };

  const handleHarmonyChange = (nextHarmony) => {
    setHarmony(nextHarmony);
    regenerate(nextHarmony, count);
  };

  const handleCountChange = (nextCount) => {
    setCount(nextCount);
    regenerate(harmony, nextCount);
  };

  // Keyboard shortcuts: Space regenerates, Z undoes.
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

      if (e.code === 'Space' || e.key === ' ') {
        if (tag === 'button' || tag === 'a') return;
        e.preventDefault();
        regenerate();
      } else if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [regenerate, undo]);

  const copyText = (text, label) => {
    navigator.clipboard.writeText(text).then(() => {
      addToast({
        title: 'Copied',
        message: `${label} copied to clipboard.`,
        duration: 2000,
      });
    });
  };

  const exportSnippet = useMemo(() => {
    if (exportMode === 'css') {
      return `:root {\n${swatches
        .map((s, i) => `  --palette-${i + 1}: ${s.hex.toUpperCase()};`)
        .join('\n')}\n}`;
    }
    if (exportMode === 'tailwind') {
      return `colors: {\n  palette: {\n${swatches
        .map((s, i) => `    ${(i + 1) * 100}: '${s.hex.toUpperCase()}',`)
        .join('\n')}\n  },\n}`;
    }
    return JSON.stringify(
      swatches.map((s, i) => ({
        name: `color-${i + 1}`,
        hex: s.hex.toUpperCase(),
        rgb: `rgb(${hexToRgb(s.hex).join(', ')})`,
      })),
      null,
      2,
    );
  }, [swatches, exportMode]);

  const copyExport = () => {
    navigator.clipboard.writeText(exportSnippet).then(() => {
      setCopiedExport(true);
      setTimeout(() => setCopiedExport(false), 1800);
      addToast({
        title: 'Tokens copied',
        message: `${exportMode.toUpperCase()} palette copied.`,
        duration: 2000,
      });
    });
  };

  const downloadPng = () => {
    const width = 1200;
    const height = 640;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const colW = width / swatches.length;

    swatches.forEach((s, i) => {
      ctx.fillStyle = s.hex;
      ctx.fillRect(Math.floor(i * colW), 0, Math.ceil(colW), height);
      const { ink } = bestInkFor(s.hex);
      ctx.fillStyle = ink;
      ctx.font = '700 26px system-ui, sans-serif';
      ctx.fillText(s.hex.toUpperCase(), Math.floor(i * colW) + 24, height - 56);
      ctx.font = '500 15px system-ui, sans-serif';
      ctx.globalAlpha = 0.78;
      ctx.fillText(
        `rgb(${hexToRgb(s.hex).join(', ')})`,
        Math.floor(i * colW) + 24,
        height - 30,
      );
      ctx.globalAlpha = 1;
    });

    const link = document.createElement('a');
    link.download = `palette-${harmony}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // Sort by luminance for a sensible UI specimen preview
  const specimenColors = useMemo(() => {
    const sorted = [...swatches].sort(
      (a, b) =>
        relativeLuminance(...hexToRgb(b.hex)) -
        relativeLuminance(...hexToRgb(a.hex)),
    );
    const bg = sorted[0]?.hex || '#faf9f6';
    const dark = sorted[sorted.length - 1]?.hex || '#16130f';
    const accent = sorted[Math.floor(sorted.length / 2)]?.hex || '#3f7a5c';
    const { ink } = bestInkFor(bg);
    const { ink: accentInk } = bestInkFor(accent);
    const { ink: darkInk } = bestInkFor(dark);
    return { bg, dark, accent, ink, accentInk, darkInk };
  }, [swatches]);

  return (
    <StudioSurface>
      <Seo
        title="Color Palette | Fezcodex"
        description="Generate harmonious color palettes, lock favorite swatches, check contrast, and export CSS or PNG."
        keywords={[
          'Fezcodex',
          'color palette',
          'color generator',
          'design tools',
        ]}
      />
      <div className="std-page cpg">
        <Link to="/apps" className="cpg-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="cpg-head">
          <div>
            <p className="std-eyebrow">GENERATORS · COLOR HARMONY</p>
            <h1 className="std-title">Color palette</h1>
            <p className="std-intro">
              Compose harmonious color sets, lock the swatches you want to keep,
              and export ready-to-use tokens.
            </p>
          </div>
          <div className="cpg-head-actions">
            <button
              type="button"
              className="cpg-btn-soft"
              onClick={undo}
              disabled={history.length === 0}
              title="Undo (Z)"
            >
              <ArrowUUpLeftIcon weight="bold" size={17} aria-hidden="true" />
              Undo
            </button>
            <button
              type="button"
              className="cpg-btn-generate"
              onClick={() => regenerate()}
            >
              <ArrowsClockwiseIcon weight="bold" size={18} aria-hidden="true" />
              New palette
            </button>
          </div>
        </header>

        <div className="cpg-bar">
          <div className="cpg-group" role="group" aria-label="Color harmony">
            <span className="cpg-group-label">Harmony</span>
            {HARMONIES.map((h) => (
              <button
                key={h.id}
                type="button"
                className="cpg-pill"
                aria-pressed={harmony === h.id}
                onClick={() => handleHarmonyChange(h.id)}
              >
                {h.label}
              </button>
            ))}
          </div>

          <div className="cpg-group" role="group" aria-label="Swatch count">
            <span className="cpg-group-label">Swatches</span>
            {COUNTS.map((c) => (
              <button
                key={c}
                type="button"
                className="cpg-pill"
                aria-pressed={count === c}
                onClick={() => handleCountChange(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <section className="cpg-stage" aria-label="Generated color swatches">
          {swatches.map((swatch, index) => {
            const { ink, ratio } = bestInkFor(swatch.hex);
            const rgb = hexToRgb(swatch.hex);
            const hsl = rgbToHsl(...rgb);
            const rgbStr = `rgb(${rgb.join(', ')})`;
            const hslStr = `hsl(${hsl[0]}°, ${hsl[1]}%, ${hsl[2]}%)`;
            const wcag = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'AA Large';

            return (
              <div
                key={index}
                className="cpg-swatch"
                style={{ backgroundColor: swatch.hex, color: ink }}
              >
                <div className="cpg-swatch-top">
                  <span
                    className="cpg-contrast-badge"
                    title={`Contrast ratio ${ratio.toFixed(1)}:1`}
                  >
                    {wcag} · {ratio.toFixed(1)}
                  </span>

                  <div className="cpg-swatch-actions">
                    <label
                      className="cpg-swatch-btn"
                      title="Pick custom color"
                      aria-label={`Adjust color ${index + 1}`}
                    >
                      <SlidersHorizontalIcon weight="bold" size={16} />
                      <input
                        type="color"
                        className="cpg-color-input"
                        value={swatch.hex}
                        onChange={(e) => updateHex(index, e.target.value)}
                      />
                    </label>
                    <button
                      type="button"
                      className={`cpg-swatch-btn${swatch.locked ? ' is-locked' : ''}`}
                      onClick={() => toggleLock(index)}
                      aria-pressed={swatch.locked}
                      aria-label={
                        swatch.locked
                          ? `Unlock color ${index + 1}`
                          : `Lock color ${index + 1}`
                      }
                      title={swatch.locked ? 'Unlock swatch' : 'Lock swatch'}
                    >
                      {swatch.locked ? (
                        <LockIcon weight="fill" size={16} />
                      ) : (
                        <LockOpenIcon weight="bold" size={16} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="cpg-swatch-body">
                  <button
                    type="button"
                    className="cpg-hex-btn"
                    onClick={() =>
                      copyText(swatch.hex.toUpperCase(), swatch.hex.toUpperCase())
                    }
                    title="Copy HEX"
                  >
                    {swatch.hex}
                    <CopySimpleIcon weight="bold" size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="cpg-meta-btn"
                    onClick={() => copyText(rgbStr, rgbStr)}
                    title="Copy RGB"
                  >
                    {rgbStr}
                  </button>
                  <button
                    type="button"
                    className="cpg-meta-btn"
                    onClick={() => copyText(hslStr, hslStr)}
                    title="Copy HSL"
                  >
                    {hslStr}
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        <div className="cpg-hint-row">
          <span>
            <kbd>Space</kbd> Generate unlocked · <kbd>Z</kbd> Undo · Click any
            value to copy
          </span>
          <span>
            {swatches.filter((s) => s.locked).length} of {swatches.length}{' '}
            locked
          </span>
        </div>

        <div className="cpg-bottom">
          <section className="cpg-card" aria-labelledby="cpg-preview-title">
            <h2 id="cpg-preview-title">In context</h2>
            <div
              className="cpg-specimen"
              style={{
                backgroundColor: specimenColors.bg,
                color: specimenColors.ink,
              }}
            >
              <div className="cpg-specimen-top">
                <span
                  className="cpg-specimen-pill"
                  style={{
                    backgroundColor: specimenColors.accent,
                    color: specimenColors.accentInk,
                  }}
                >
                  {HARMONIES.find((h) => h.id === harmony)?.label}
                </span>
                <div className="cpg-specimen-dots" aria-hidden="true">
                  {swatches.map((s, i) => (
                    <span key={i} style={{ backgroundColor: s.hex }} />
                  ))}
                </div>
              </div>

              <div>
                <h3>Editorial color test</h3>
                <p>
                  Preview how your lightest surface, accent tone, and deepest
                  ink sit together on a real card.
                </p>
              </div>

              <div className="cpg-specimen-bar">
                <span
                  className="cpg-specimen-cta"
                  style={{
                    backgroundColor: specimenColors.dark,
                    color: specimenColors.darkInk,
                  }}
                >
                  Primary action
                </span>
                <span
                  className="cpg-specimen-cta"
                  style={{
                    backgroundColor: specimenColors.accent,
                    color: specimenColors.accentInk,
                  }}
                >
                  Highlight
                </span>
              </div>
            </div>
          </section>

          <section className="cpg-card" aria-labelledby="cpg-export-title">
            <div className="cpg-card-head">
              <h2 id="cpg-export-title">Export tokens</h2>
              <div className="cpg-group" role="group" aria-label="Export format">
                {EXPORT_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="cpg-pill"
                    aria-pressed={exportMode === m.id}
                    onClick={() => setExportMode(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <pre className="cpg-code">
              <code>{exportSnippet}</code>
            </pre>

            <div className="cpg-export-actions">
              <button
                type="button"
                className="std-btn"
                onClick={copyExport}
              >
                {copiedExport ? (
                  <>
                    <CheckIcon weight="bold" size={16} aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <CopySimpleIcon weight="bold" size={16} aria-hidden="true" />
                    Copy {exportMode.toUpperCase()}
                  </>
                )}
              </button>
              <button
                type="button"
                className="std-btn"
                onClick={downloadPng}
              >
                <DownloadSimpleIcon weight="bold" size={16} aria-hidden="true" />
                Download PNG
              </button>
            </div>
          </section>
        </div>
      </div>
    </StudioSurface>
  );
}

export default ColorPaletteGeneratorPage;

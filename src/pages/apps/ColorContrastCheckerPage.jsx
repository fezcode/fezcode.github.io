import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowsLeftRightIcon,
  CheckCircleIcon,
  CheckIcon,
  CopySimpleIcon,
  MagicWandIcon,
  XCircleIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './ColorContrastChecker.css';

const CURATED_PAIRS = [
  { name: 'Daylight ink', fg: '#16130F', bg: '#FAF9F6' },
  { name: 'Sage on mist', fg: '#28543D', bg: '#DCEBE1' },
  { name: 'Terracotta note', fg: '#8A3D22', bg: '#F7DFD3' },
  { name: 'Brass ledger', fg: '#6E4F12', bg: '#F6E9CC' },
  { name: 'Forest button', fg: '#FFFFFF', bg: '#3F7A5C' },
  { name: 'Nocturne strip', fg: '#FAF9F6', bg: '#16130F' },
  { name: 'Copper editorial', fg: '#A4462A', bg: '#FFFFFF' },
  { name: 'Muted warm ink', fg: '#6C655D', bg: '#FAF9F6' },
];

function normalizeHex(raw) {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((c) => c + c)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return null;
}

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return [r, g, b];
}

function rgbToHex(r, g, b) {
  const toHex = (n) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h /= 6;
  }

  return [h * 360, s * 100, l * 100];
}

function hslToRgb(h, s, l) {
  const hn = ((h % 360) + 360) % 360 / 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;

  if (sn === 0) {
    const v = Math.round(ln * 255);
    return [v, v, v];
  }

  const hue2rgb = (p, q, t) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return [
    Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, hn) * 255),
    Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  ];
}

function getLuminance(r, g, b) {
  const [rl, gl, bl] = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return rl * 0.2126 + gl * 0.7152 + bl * 0.0722;
}

function getContrastRatio(rgb1, rgb2) {
  const lum1 = getLuminance(rgb1[0], rgb1[1], rgb1[2]);
  const lum2 = getLuminance(rgb2[0], rgb2[1], rgb2[2]);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
}

// Find the nearest accessible foreground (preserving hue/saturation when possible).
// If no foreground lightness alone can reach targetRatio against a mid-tone background,
// gently nudge the background lightness too so the one-click fix always succeeds.
function suggestAccessiblePair(fgHex, bgHex, targetRatio) {
  const fgRgb = hexToRgb(fgHex);
  const bgRgb = hexToRgb(bgHex);
  const [h, s, origL] = rgbToHsl(...fgRgb);

  let bestFg = null;
  let bestDist = Infinity;

  for (let step = 0; step <= 200; step += 1) {
    const candL = step * 0.5;
    const candRgb = hslToRgb(h, s, candL);
    const ratio = getContrastRatio(candRgb, bgRgb);
    if (ratio >= targetRatio) {
      const dist = Math.abs(candL - origL);
      if (dist < bestDist) {
        bestDist = dist;
        bestFg = {
          fg: rgbToHex(...candRgb),
          bg: bgHex,
          ratio,
          adjustedBg: false,
        };
      }
    }
  }

  if (bestFg) return bestFg;

  // Fallback for mid-tone backgrounds when aiming for AAA (7:1): nudge bg lightness.
  const [bh, bs, bOrigL] = rgbToHsl(...bgRgb);
  const fgChoices = [
    { hex: '#16130F', rgb: hexToRgb('#16130F') },
    { hex: '#FFFFFF', rgb: hexToRgb('#FFFFFF') },
  ];

  let bestBoth = null;
  let bestBgDist = Infinity;
  for (const choice of fgChoices) {
    for (let step = 0; step <= 200; step += 1) {
      const candL = step * 0.5;
      const candBgRgb = hslToRgb(bh, bs, candL);
      const ratio = getContrastRatio(choice.rgb, candBgRgb);
      if (ratio >= targetRatio) {
        const dist = Math.abs(candL - bOrigL);
        if (dist < bestBgDist) {
          bestBgDist = dist;
          bestBoth = {
            fg: choice.hex,
            bg: rgbToHex(...candBgRgb),
            ratio,
            adjustedBg: true,
          };
        }
      }
    }
  }

  return bestBoth;
}

const ColorContrastCheckerPage = () => {
  const [foregroundColor, setForegroundColor] = useState('#16130F');
  const [backgroundColor, setBackgroundColor] = useState('#FAF9F6');
  const [fgDraft, setFgDraft] = useState('#16130F');
  const [bgDraft, setBgDraft] = useState('#FAF9F6');
  const [headlineText, setHeadlineText] = useState(
    'Clear type in warm daylight',
  );
  const [bodyText, setBodyText] = useState(
    'The quick brown fox jumps over the lazy dog. Good contrast keeps body copy effortless to read across screens, lighting conditions, and eyesight.',
  );
  const [copied, setCopied] = useState(false);

  const { addToast } = useToast();
  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const analysis = useMemo(() => {
    const fgRgb = hexToRgb(foregroundColor);
    const bgRgb = hexToRgb(backgroundColor);
    const ratio = getContrastRatio(fgRgb, bgRgb);

    const checks = [
      { id: 'aa-normal', label: 'Normal AA', req: '≥ 4.5:1', pass: ratio >= 4.5 },
      { id: 'aaa-normal', label: 'Normal AAA', req: '≥ 7.0:1', pass: ratio >= 7.0 },
      { id: 'aa-large', label: 'Large AA', req: '≥ 3.0:1', pass: ratio >= 3.0 },
      { id: 'aaa-large', label: 'Large AAA', req: '≥ 4.5:1', pass: ratio >= 4.5 },
      { id: 'ui-aa', label: 'UI & icons', req: '≥ 3.0:1', pass: ratio >= 3.0 },
    ];

    let summary = { label: 'Fails WCAG', tone: 'terra' };
    if (ratio >= 7.0) summary = { label: 'AAA · Excellent', tone: 'sage' };
    else if (ratio >= 4.5) summary = { label: 'AA · Accessible', tone: 'sage' };
    else if (ratio >= 3.0) summary = { label: 'Large & UI only', tone: 'brass' };

    let suggestion = null;
    if (ratio < 4.5) {
      suggestion = {
        targetLabel: 'AA (4.5:1)',
        ...suggestAccessiblePair(foregroundColor, backgroundColor, 4.5),
      };
    } else if (ratio < 7.0) {
      suggestion = {
        targetLabel: 'AAA (7:1)',
        ...suggestAccessiblePair(foregroundColor, backgroundColor, 7.0),
      };
    }

    const meterPct = Math.min(100, Math.max(4, ((ratio - 1) / 20) * 100));

    return {
      fgRgb,
      bgRgb,
      ratio,
      ratioText: ratio.toFixed(2),
      checks,
      summary,
      suggestion,
      meterPct,
    };
  }, [foregroundColor, backgroundColor]);

  const applyColors = (fg, bg) => {
    setForegroundColor(fg);
    setBackgroundColor(bg);
    setFgDraft(fg);
    setBgDraft(bg);
  };

  const handleFgInput = (val) => {
    setFgDraft(val.toUpperCase());
    const valid = normalizeHex(val);
    if (valid) setForegroundColor(valid);
  };

  const handleBgInput = (val) => {
    setBgDraft(val.toUpperCase());
    const valid = normalizeHex(val);
    if (valid) setBackgroundColor(valid);
  };

  const handleSwap = () => {
    applyColors(backgroundColor, foregroundColor);
  };

  const handleApplySuggestion = () => {
    if (!analysis.suggestion) return;
    const { fg, bg, targetLabel, adjustedBg } = analysis.suggestion;
    applyColors(fg, bg);
    addToast({
      title: `Nudged to ${targetLabel}`,
      message: adjustedBg
        ? `Updated foreground to ${fg} and background to ${bg}.`
        : `Adjusted foreground to ${fg} while preserving your hue.`,
      duration: 2600,
    });
  };

  const handleCopyCss = () => {
    const snippet = `color: ${foregroundColor};\nbackground-color: ${backgroundColor}; /* Contrast ${analysis.ratioText}:1 */`;
    navigator.clipboard.writeText(snippet).then(() => {
      setCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
      addToast({
        title: 'CSS copied',
        message: `${foregroundColor} on ${backgroundColor} (${analysis.ratioText}:1) copied.`,
        duration: 2200,
      });
    });
  };

  return (
    <StudioSurface>
      <Seo
        title="Contrast Checker | Fezcodex"
        description="Check WCAG 2.1 AA and AAA color contrast for normal text, large text, and UI components."
        keywords={[
          'Fezcodex',
          'color contrast',
          'accessibility',
          'WCAG',
          'color checker',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DESIGN · ACCESSIBILITY</p>
            <h1 className="std-title">Contrast checker</h1>
            <p className="std-intro">
              Test foreground and background color pairs against WCAG 2.1 AA and
              AAA thresholds, preview live typography and UI controls, or nudge
              a pair into compliance in one click.
            </p>
          </div>

          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleSwap}
            >
              <ArrowsLeftRightIcon weight="bold" size={16} aria-hidden="true" />
              Swap fg / bg
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={handleCopyCss}
            >
              {copied ? (
                <>
                  <CheckIcon weight="bold" size={16} aria-hidden="true" />
                  Copied CSS
                </>
              ) : (
                <>
                  <CopySimpleIcon weight="bold" size={16} aria-hidden="true" />
                  Copy CSS
                </>
              )}
            </button>
          </div>
        </header>

        {/* Ratio & WCAG stage */}
        <section
          className="sapp-stage std-flow ccc-stage ccc-top-grid"
          aria-labelledby="ccc-ratio-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="ccc-ratio-title" className="sapp-sr">
            Contrast score
          </h2>

          <div className="ccc-ratio-row">
            <p className="ccc-ratio-num" aria-live="polite" aria-atomic="true">
              <span>{analysis.ratioText}</span>
              <span className="ccc-ratio-unit">: 1</span>
            </p>

            <span className={`sapp-chip sapp-chip-${analysis.summary.tone}`}>
              {analysis.summary.label}
            </span>
          </div>

          <div className="ccc-meter-wrap" aria-hidden="true">
            <div className="ccc-meter">
              <div
                className={`ccc-meter-fill${
                  analysis.ratio < 3
                    ? ' is-fail'
                    : analysis.ratio < 4.5
                      ? ' is-warn'
                      : ''
                }`}
                style={{ width: `${analysis.meterPct}%` }}
              />
            </div>
            <div className="ccc-meter-marks">
              <span>1:1</span>
              <span>3:1 Large / UI</span>
              <span>4.5:1 AA</span>
              <span>7:1 AAA</span>
              <span>21:1</span>
            </div>
          </div>

          <div className="ccc-wcag-grid">
            {analysis.checks.map((c) => (
              <div key={c.id} className="ccc-wcag-tile">
                <div className="ccc-wcag-head">
                  <span className="ccc-wcag-name">{c.label}</span>
                  <span className="ccc-wcag-req">{c.req}</span>
                </div>
                <span
                  className={`sapp-chip ${c.pass ? 'sapp-chip-sage' : 'sapp-chip-terra'}`}
                >
                  {c.pass ? (
                    <CheckCircleIcon weight="fill" size={15} aria-hidden="true" />
                  ) : (
                    <XCircleIcon weight="fill" size={15} aria-hidden="true" />
                  )}
                  {c.pass ? 'Pass' : 'Fail'}
                </span>
              </div>
            ))}
          </div>

          {analysis.suggestion && (
            <div className="ccc-nudge-bar">
              <div className="ccc-nudge-info">
                <span
                  className="ccc-nudge-preview"
                  style={{
                    color: analysis.suggestion.fg,
                    backgroundColor: analysis.suggestion.bg,
                  }}
                  aria-hidden="true"
                >
                  Aa
                </span>
                <span>
                  Closest {analysis.suggestion.targetLabel} match:{' '}
                  <strong>{analysis.suggestion.fg}</strong>
                  {analysis.suggestion.adjustedBg
                    ? ` on ${analysis.suggestion.bg}`
                    : ''}{' '}
                  ({analysis.suggestion.ratio.toFixed(2)}:1)
                </span>
              </div>
              <button
                type="button"
                className="sapp-btn-sage"
                onClick={handleApplySuggestion}
              >
                <MagicWandIcon weight="bold" size={16} aria-hidden="true" />
                Suggest accessible
              </button>
            </div>
          )}
        </section>

        {/* Controls + Live Specimen */}
        <div className="sapp-grid-sidebar ccc-top-grid">
          <section className="sapp-card" aria-labelledby="ccc-colors-title">
            <div className="sapp-card-head">
              <h2 id="ccc-colors-title">Colors</h2>
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={handleSwap}
              >
                <ArrowsLeftRightIcon weight="bold" size={14} aria-hidden="true" />
                Swap
              </button>
            </div>

            <div className="ccc-color-group">
              <div className="ccc-color-field">
                <label htmlFor="ccc-fg-hex" className="sapp-label">
                  Foreground (text & icons)
                </label>
                <div className="ccc-color-row">
                  <input
                    type="color"
                    aria-label="Foreground color picker"
                    value={foregroundColor}
                    onChange={(e) => {
                      const next = e.target.value.toUpperCase();
                      setForegroundColor(next);
                      setFgDraft(next);
                    }}
                    className="ccc-swatch-input"
                  />
                  <input
                    id="ccc-fg-hex"
                    type="text"
                    value={fgDraft}
                    onChange={(e) => handleFgInput(e.target.value)}
                    onBlur={() => setFgDraft(foregroundColor)}
                    maxLength={7}
                    className="sapp-input ccc-hex-input"
                    spellCheck={false}
                  />
                </div>
                <span className="ccc-rgb-meta">
                  rgb({analysis.fgRgb.join(', ')})
                </span>
              </div>

              <div className="ccc-color-field">
                <label htmlFor="ccc-bg-hex" className="sapp-label">
                  Background (surface)
                </label>
                <div className="ccc-color-row">
                  <input
                    type="color"
                    aria-label="Background color picker"
                    value={backgroundColor}
                    onChange={(e) => {
                      const next = e.target.value.toUpperCase();
                      setBackgroundColor(next);
                      setBgDraft(next);
                    }}
                    className="ccc-swatch-input"
                  />
                  <input
                    id="ccc-bg-hex"
                    type="text"
                    value={bgDraft}
                    onChange={(e) => handleBgInput(e.target.value)}
                    onBlur={() => setBgDraft(backgroundColor)}
                    maxLength={7}
                    className="sapp-input ccc-hex-input"
                    spellCheck={false}
                  />
                </div>
                <span className="ccc-rgb-meta">
                  rgb({analysis.bgRgb.join(', ')})
                </span>
              </div>
            </div>

            <div className="sapp-sunken">
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--std-muted)', lineHeight: 1.55 }}>
                WCAG 2.1 requires <strong>4.5:1</strong> for normal body text
                and <strong>3:1</strong> for large text (24px+ or 18.6px+ bold)
                as well as UI borders, focus rings, and icons.
              </p>
            </div>
          </section>

          <section className="sapp-card" aria-labelledby="ccc-specimen-title">
            <div className="sapp-card-head">
              <h2 id="ccc-specimen-title">Live typography specimen</h2>
              <span className="sapp-chip sapp-chip-neutral">
                Click text to edit
              </span>
            </div>

            <div
              className="ccc-specimen-shell"
              style={{
                backgroundColor,
                color: foregroundColor,
              }}
            >
              <span className="ccc-specimen-tag">
                Large text · 36px bold &amp; Body · 16px regular
              </span>

              <input
                type="text"
                aria-label="Specimen headline"
                className="ccc-specimen-headline"
                value={headlineText}
                onChange={(e) => setHeadlineText(e.target.value)}
              />

              <textarea
                aria-label="Specimen paragraph"
                className="ccc-specimen-body"
                rows={3}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
              />

              <p className="ccc-specimen-small">
                Caption (13px) — Fine print, metadata, timestamps, and helper
                text require at least 4.5:1 for AA compliance.
              </p>

              <div className="ccc-specimen-ui">
                <span
                  className="ccc-ui-btn-solid"
                  style={{
                    backgroundColor: foregroundColor,
                    color: backgroundColor,
                  }}
                >
                  Primary button
                </span>
                <span className="ccc-ui-btn-outline">Outline action</span>
                <span className="ccc-ui-input-mock">UI field border</span>
              </div>
            </div>
          </section>
        </div>

        {/* Curated Studio / Daylight pairs */}
        <section className="sapp-card" aria-labelledby="ccc-pairs-title">
          <div className="sapp-card-head">
            <h2 id="ccc-pairs-title">Curated Studio pairs</h2>
            <span className="sapp-chip sapp-chip-neutral">
              Daylight palette presets
            </span>
          </div>

          <div className="ccc-pairs-grid">
            {CURATED_PAIRS.map((pair) => {
              const pairRatio = getContrastRatio(
                hexToRgb(pair.fg),
                hexToRgb(pair.bg),
              ).toFixed(1);
              const isActive =
                foregroundColor === pair.fg && backgroundColor === pair.bg;
              return (
                <button
                  key={pair.name}
                  type="button"
                  className="ccc-pair-btn"
                  aria-pressed={isActive}
                  onClick={() => applyColors(pair.fg, pair.bg)}
                >
                  <div
                    className="ccc-pair-swatch"
                    style={{ backgroundColor: pair.bg, color: pair.fg }}
                  >
                    <span className="ccc-pair-aa">Aa</span>
                    <span className="ccc-pair-ratio">{pairRatio}:1</span>
                  </div>
                  <div className="ccc-pair-meta">
                    <span className="ccc-pair-name">{pair.name}</span>
                    <span className="ccc-pair-hex">
                      {pair.fg} / {pair.bg}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </StudioSurface>
  );
};

export default ColorContrastCheckerPage;

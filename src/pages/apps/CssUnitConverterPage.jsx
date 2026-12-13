import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CopySimpleIcon,
  CheckIcon,
  RulerIcon,
  MonitorIcon,
  ArrowCounterClockwiseIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './CssUnitConverter.css';

const PX_PER_MM = 96 / 25.4;
const PX_PER_PT = 96 / 72;

const UNITS = [
  { id: 'px', suffix: 'px', label: 'Pixels', desc: 'CSS reference pixels' },
  { id: 'rem', suffix: 'rem', label: 'Root em', desc: 'Relative to root font-size' },
  { id: 'em', suffix: 'em', label: 'Element em', desc: 'Relative to base font-size' },
  { id: 'vw', suffix: 'vw', label: 'Viewport width', desc: '1% of viewport width' },
  { id: 'vh', suffix: 'vh', label: 'Viewport height', desc: '1% of viewport height' },
  { id: 'pt', suffix: 'pt', label: 'Points', desc: 'Print typography (1pt = 1.333px)' },
  { id: 'percent', suffix: '%', label: 'Percentage', desc: 'Percent of base font-size' },
  { id: 'mm', suffix: 'mm', label: 'Millimeters', desc: 'Physical length (96 dpi)' },
];

const ROOT_PRESETS = [12, 14, 16, 18, 20];
const QUICK_PX = [4, 8, 12, 16, 20, 24, 32, 48, 64];
const SCALE_STOPS = [4, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64, 80, 96];

const VIEWPORT_PRESETS = [
  { label: 'Mobile', w: 390, h: 844 },
  { label: 'Tablet', w: 768, h: 1024 },
  { label: 'Laptop', w: 1440, h: 900 },
  { label: 'Desktop', w: 1920, h: 1080 },
];

function formatNumber(num, decimals) {
  if (!Number.isFinite(num)) return '';
  const rounded = Number(num.toFixed(decimals));
  if (Object.is(rounded, -0)) return '0';
  return String(rounded);
}

function toPx(value, unit, ctx) {
  const n = parseFloat(value);
  if (!Number.isFinite(n)) return null;
  switch (unit) {
    case 'px':
      return n;
    case 'rem':
    case 'em':
      return n * ctx.rootPx;
    case 'vw':
      return (n / 100) * ctx.viewportW;
    case 'vh':
      return (n / 100) * ctx.viewportH;
    case 'pt':
      return n * PX_PER_PT;
    case 'percent':
      return (n / 100) * ctx.rootPx;
    case 'mm':
      return n * PX_PER_MM;
    default:
      return n;
  }
}

function fromPx(px, unit, ctx) {
  switch (unit) {
    case 'px':
      return px;
    case 'rem':
    case 'em':
      return px / ctx.rootPx;
    case 'vw':
      return (px / ctx.viewportW) * 100;
    case 'vh':
      return (px / ctx.viewportH) * 100;
    case 'pt':
      return px / PX_PER_PT;
    case 'percent':
      return (px / ctx.rootPx) * 100;
    case 'mm':
      return px / PX_PER_MM;
    default:
      return px;
  }
}

const CssUnitConverterPage = () => {
  const [activeUnit, setActiveUnit] = useState('px');
  const [activeRaw, setActiveRaw] = useState('16');
  const [rootPx, setRootPx] = useState(16);
  const [viewportW, setViewportW] = useState(1440);
  const [viewportH, setViewportH] = useState(900);
  const [decimals, setDecimals] = useState(3);
  const [copiedKey, setCopiedKey] = useState('');

  const { addToast } = useToast();
  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const safeCtx = useMemo(
    () => ({
      rootPx: Math.max(1, Number(rootPx) || 16),
      viewportW: Math.max(1, Number(viewportW) || 1440),
      viewportH: Math.max(1, Number(viewportH) || 900),
    }),
    [rootPx, viewportW, viewportH],
  );

  const pxValue = useMemo(
    () => toPx(activeRaw, activeUnit, safeCtx),
    [activeRaw, activeUnit, safeCtx],
  );

  const unitValues = useMemo(() => {
    const out = {};
    for (const u of UNITS) {
      if (u.id === activeUnit) {
        out[u.id] = activeRaw;
      } else if (pxValue === null) {
        out[u.id] = '';
      } else {
        out[u.id] = formatNumber(fromPx(pxValue, u.id, safeCtx), decimals);
      }
    }
    return out;
  }, [activeUnit, activeRaw, pxValue, safeCtx, decimals]);

  const activeUnitMeta =
    UNITS.find((u) => u.id === activeUnit) || UNITS[0];

  const handleUnitEdit = (unitId, nextRaw) => {
    setActiveUnit(unitId);
    setActiveRaw(nextRaw);
  };

  const handleSwitchHeroUnit = (nextUnit) => {
    if (nextUnit === activeUnit) return;
    if (pxValue !== null) {
      setActiveRaw(formatNumber(fromPx(pxValue, nextUnit, safeCtx), decimals));
    }
    setActiveUnit(nextUnit);
  };

  const handleCopy = (cssText, key) => {
    if (!cssText) return;
    navigator.clipboard.writeText(cssText).then(() => {
      setCopiedKey(key);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedKey(''), 1800);
      addToast({
        title: 'Copied',
        message: `${cssText} copied to clipboard.`,
        duration: 1800,
      });
    });
  };

  const handleUseCurrentWindow = () => {
    if (typeof window === 'undefined') return;
    setViewportW(window.innerWidth);
    setViewportH(window.innerHeight);
    addToast({
      title: 'Viewport synced',
      message: `Using ${window.innerWidth} × ${window.innerHeight} px.`,
      duration: 2000,
    });
  };

  const handleReset = () => {
    setActiveUnit('px');
    setActiveRaw('16');
    setRootPx(16);
    setViewportW(1440);
    setViewportH(900);
    setDecimals(3);
  };

  const visualPx = pxValue !== null ? Math.max(0, pxValue) : 0;
  const maxRulerPx = 400;
  const rulerPct = Math.min(100, (visualPx / maxRulerPx) * 100);
  const isClamped = visualPx > maxRulerPx;

  const activeCssString =
    pxValue !== null
      ? `${formatNumber(fromPx(pxValue, activeUnit, safeCtx), decimals)}${activeUnitMeta.suffix}`
      : '';

  return (
    <StudioSurface>
      <Seo
        title="Unit Converter | Fezcodex"
        description="Convert bidirectionally between CSS px, rem, em, vw, vh, pt, %, and mm with custom root font-size and viewport dimensions."
        keywords={[
          'Fezcodex',
          'CSS unit converter',
          'px to rem',
          'em to px',
          'vw to px',
          'pt to px',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">CSS · LENGTHS &amp; TYPOGRAPHY</p>
            <h1 className="std-title">CSS unit converter</h1>
            <p className="std-intro">
              Edit any unit to convert across pixels, rem, em, viewport units,
              points, and percentages—calibrated to your own root font-size and
              screen size.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleReset}
            >
              <ArrowCounterClockwiseIcon
                weight="bold"
                size={16}
                aria-hidden="true"
              />
              Reset defaults
            </button>
          </div>
        </header>

        <section
          className="sapp-stage std-flow"
          aria-labelledby="cuc-stage-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="cuc-stage-title" className="sapp-sr">
            Primary CSS length converter
          </h2>

          <div className="cuc-stage-top">
            <div className="sapp-tabs" role="tablist" aria-label="Source unit">
              {UNITS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  role="tab"
                  aria-selected={activeUnit === u.id}
                  className={`sapp-tab${activeUnit === u.id ? ' is-active' : ''}`}
                  onClick={() => handleSwitchHeroUnit(u.id)}
                >
                  {u.suffix}
                </button>
              ))}
            </div>

            <div className="cuc-quick-chips" aria-label="Decimal precision">
              {[2, 3, 4].map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`sapp-pill${decimals === d ? ' is-active' : ''}`}
                  aria-pressed={decimals === d}
                  onClick={() => setDecimals(d)}
                >
                  {d} dec
                </button>
              ))}
            </div>
          </div>

          <div className="cuc-hero-row">
            <div className="cuc-hero-input-wrap">
              <label htmlFor="cuc-hero-value" className="sapp-sr">
                Value in {activeUnitMeta.label}
              </label>
              <input
                id="cuc-hero-value"
                type="number"
                step="any"
                value={activeRaw}
                onChange={(e) => handleUnitEdit(activeUnit, e.target.value)}
                className="cuc-hero-input"
                placeholder="0"
              />
              <span className="cuc-hero-unit">{activeUnitMeta.suffix}</span>
            </div>

            <div className="cuc-hero-actions">
              <button
                type="button"
                className="sapp-btn-main"
                onClick={() => handleCopy(activeCssString, 'hero')}
                disabled={!activeCssString}
              >
                {copiedKey === 'hero' ? (
                  <>
                    <CheckIcon weight="bold" size={17} aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <CopySimpleIcon
                      weight="bold"
                      size={17}
                      aria-hidden="true"
                    />
                    Copy {activeCssString || activeUnitMeta.suffix}
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="cuc-quick-row">
            <div className="cuc-quick-chips">
              {QUICK_PX.map((px) => (
                <button
                  key={px}
                  type="button"
                  className="sapp-btn-glass"
                  style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                  onClick={() => {
                    setActiveUnit('px');
                    setActiveRaw(String(px));
                  }}
                >
                  {px}px
                </button>
              ))}
            </div>
            <span className="sapp-chip sapp-chip-neutral">
              Root {safeCtx.rootPx}px · {safeCtx.viewportW}×{safeCtx.viewportH}
            </span>
          </div>

          <div className="cuc-ruler-box">
            <div className="cuc-ruler-head">
              <span>
                <RulerIcon
                  weight="bold"
                  size={15}
                  aria-hidden="true"
                  style={{ verticalAlign: '-2px', marginRight: 6 }}
                />
                Visual bar (0–{maxRulerPx}px scale)
              </span>
              <strong>
                {pxValue !== null
                  ? `${formatNumber(pxValue, 2)}px${isClamped ? ' (exceeds 400px bar)' : ''}`
                  : 'Enter a value'}
              </strong>
            </div>
            <div className="cuc-ruler-track" aria-hidden="true">
              <div
                className={`cuc-ruler-bar${isClamped ? ' is-clamped' : ''}`}
                style={{ width: `${rulerPct}%` }}
              />
            </div>
          </div>
        </section>

        <div className="sapp-grid-sidebar cuc-section-gap">
          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="cuc-context-title">
              <div className="sapp-card-head">
                <h2 id="cuc-context-title">Base &amp; viewport</h2>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleUseCurrentWindow}
                >
                  <MonitorIcon weight="bold" size={14} aria-hidden="true" />
                  This screen
                </button>
              </div>

              <div>
                <label htmlFor="cuc-root-px" className="sapp-label">
                  Root font-size (px) — drives rem, em &amp; %
                </label>
                <input
                  id="cuc-root-px"
                  type="number"
                  min="1"
                  max="200"
                  step="1"
                  value={rootPx}
                  onChange={(e) => setRootPx(e.target.value)}
                  className="sapp-input is-mono"
                />
                <div
                  className="cuc-preset-list"
                  style={{ marginTop: 8 }}
                  aria-label="Root font-size presets"
                >
                  {ROOT_PRESETS.map((size) => (
                    <button
                      key={size}
                      type="button"
                      className={`sapp-pill${Number(rootPx) === size ? ' is-active' : ''}`}
                      aria-pressed={Number(rootPx) === size}
                      onClick={() => setRootPx(size)}
                    >
                      {size}px
                    </button>
                  ))}
                </div>
              </div>

              <div className="cuc-param-grid">
                <div>
                  <label htmlFor="cuc-vw" className="sapp-label">
                    Viewport width (px)
                  </label>
                  <input
                    id="cuc-vw"
                    type="number"
                    min="1"
                    max="10000"
                    value={viewportW}
                    onChange={(e) => setViewportW(e.target.value)}
                    className="sapp-input is-mono"
                  />
                </div>
                <div>
                  <label htmlFor="cuc-vh" className="sapp-label">
                    Viewport height (px)
                  </label>
                  <input
                    id="cuc-vh"
                    type="number"
                    min="1"
                    max="10000"
                    value={viewportH}
                    onChange={(e) => setViewportH(e.target.value)}
                    className="sapp-input is-mono"
                  />
                </div>
              </div>

              <div
                className="cuc-preset-list"
                aria-label="Viewport size presets"
              >
                {VIEWPORT_PRESETS.map((vp) => {
                  const isMatch =
                    Number(viewportW) === vp.w && Number(viewportH) === vp.h;
                  return (
                    <button
                      key={vp.label}
                      type="button"
                      className={`sapp-pill${isMatch ? ' is-active' : ''}`}
                      aria-pressed={isMatch}
                      onClick={() => {
                        setViewportW(vp.w);
                        setViewportH(vp.h);
                      }}
                    >
                      {vp.label} ({vp.w}×{vp.h})
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="cuc-notes-title">
              <h3 id="cuc-notes-title">Quick reference</h3>
              <dl className="sapp-stats">
                <div>
                  <dt>1 rem</dt>
                  <dd>{safeCtx.rootPx}px</dd>
                </div>
                <div>
                  <dt>1 vw</dt>
                  <dd>{formatNumber(safeCtx.viewportW / 100, 2)}px</dd>
                </div>
                <div>
                  <dt>1 vh</dt>
                  <dd>{formatNumber(safeCtx.viewportH / 100, 2)}px</dd>
                </div>
                <div>
                  <dt>1 pt</dt>
                  <dd>1.33px</dd>
                </div>
              </dl>
            </section>
          </div>

          <section
            className="sapp-stack"
            aria-labelledby="cuc-conversions-title"
          >
            <div className="sapp-card">
              <div className="sapp-card-head">
                <h2 id="cuc-conversions-title">All units</h2>
                <span className="sapp-chip sapp-chip-sage">
                  Edit any box directly
                </span>
              </div>

              <div className="cuc-units-grid">
                {UNITS.map((u) => {
                  const val = unitValues[u.id];
                  const cssCopy =
                    pxValue !== null
                      ? `${formatNumber(fromPx(pxValue, u.id, safeCtx), decimals)}${u.suffix}`
                      : '';
                  const isSource = u.id === activeUnit;
                  const copyId = `unit-${u.id}`;
                  return (
                    <div
                      key={u.id}
                      className={`cuc-unit-tile${isSource ? ' is-source' : ''}`}
                    >
                      <div className="cuc-unit-head">
                        <div>
                          <label
                            htmlFor={`cuc-field-${u.id}`}
                            className="cuc-unit-name"
                          >
                            {u.suffix}
                          </label>
                          <span className="cuc-unit-desc">{u.desc}</span>
                        </div>
                        <button
                          type="button"
                          className="sapp-btn-sm"
                          onClick={() => handleCopy(cssCopy, copyId)}
                          disabled={!cssCopy}
                        >
                          {copiedKey === copyId ? (
                            <>
                              <CheckIcon
                                weight="bold"
                                size={13}
                                aria-hidden="true"
                              />
                              Copied
                            </>
                          ) : (
                            <>
                              <CopySimpleIcon
                                weight="bold"
                                size={13}
                                aria-hidden="true"
                              />
                              Copy
                            </>
                          )}
                        </button>
                      </div>

                      <div className="cuc-unit-field">
                        <input
                          id={`cuc-field-${u.id}`}
                          type="number"
                          step="any"
                          value={val}
                          onChange={(e) => handleUnitEdit(u.id, e.target.value)}
                          className="cuc-unit-input"
                          placeholder="0"
                        />
                        <span className="cuc-unit-suffix">{u.suffix}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <section className="sapp-card" aria-labelledby="cuc-scale-title">
              <div className="sapp-card-head">
                <h2 id="cuc-scale-title">Quick scale reference</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  Click any row to load
                </span>
              </div>

              <div className="cuc-table-wrap">
                <table className="cuc-table">
                  <thead>
                    <tr>
                      <th>px</th>
                      <th>rem</th>
                      <th>pt</th>
                      <th>%</th>
                      <th>vw</th>
                      <th>Copy rem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SCALE_STOPS.map((px) => {
                      const remStr = `${formatNumber(px / safeCtx.rootPx, 3)}rem`;
                      const ptStr = `${formatNumber(px / PX_PER_PT, 2)}pt`;
                      const pctStr = `${formatNumber((px / safeCtx.rootPx) * 100, 1)}%`;
                      const vwStr = `${formatNumber((px / safeCtx.viewportW) * 100, 2)}vw`;
                      const isMatch =
                        pxValue !== null && Math.abs(pxValue - px) < 0.05;
                      const copyId = `scale-${px}`;

                      return (
                        <tr
                          key={px}
                          className={isMatch ? 'is-match' : undefined}
                          onClick={() => {
                            setActiveUnit('px');
                            setActiveRaw(String(px));
                          }}
                        >
                          <td>{px}px</td>
                          <td>{remStr}</td>
                          <td>{ptStr}</td>
                          <td>{pctStr}</td>
                          <td>{vwStr}</td>
                          <td>
                            <button
                              type="button"
                              className="sapp-btn-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopy(remStr, copyId);
                              }}
                            >
                              {copiedKey === copyId ? (
                                <>
                                  <CheckIcon
                                    weight="bold"
                                    size={12}
                                    aria-hidden="true"
                                  />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <CopySimpleIcon
                                    weight="bold"
                                    size={12}
                                    aria-hidden="true"
                                  />
                                  {remStr}
                                </>
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </section>
        </div>
      </div>
    </StudioSurface>
  );
};

export default CssUnitConverterPage;

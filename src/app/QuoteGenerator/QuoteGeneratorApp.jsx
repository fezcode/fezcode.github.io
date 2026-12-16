import React, { useState, useEffect, useRef } from 'react';
import {
  DownloadSimpleIcon,
  CopyIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import CanvasPreview from './components/CanvasPreview';
import ControlPanel from './components/ControlPanel';
import { SIZE_PRESETS, THEME_PRESETS, SAMPLE_QUOTES } from './presets';

const FORMATS = [
  { id: 'png', mime: 'image/png' },
  { id: 'jpeg', mime: 'image/jpeg' },
  { id: 'webp', mime: 'image/webp' },
];

// Google Fonts for the typefaces that are not on every system.
const FONT_FAMILIES = [
  'Inter:wght@400;700;900',
  'Playfair+Display:ital,wght@0,400;0,700;1,400',
  'Cinzel:wght@400;700',
  'Caveat:wght@400;700',
  'Oswald:wght@400;700',
  'Lora:ital,wght@0,400;0,700;1,400',
  'Montserrat:wght@400;700;900',
  'Space+Mono:ital,wght@0,400;0,700;1,400',
  'UnifrakturMaguntia',
  'Instrument+Serif:ital@0;1',
  'Fraunces:ital,wght@0,400;0,700;1,400',
  'DM+Serif+Display:ital@0;1',
  'Space+Grotesk:wght@400;700',
  'Syne:wght@400;700;800',
];

const QuoteGeneratorApp = () => {
  const { addToast } = useToast();
  const canvasRef = useRef(null);
  const [format, setFormat] = useState('png');
  const [activePreset, setActivePreset] = useState(THEME_PRESETS[0].name);

  const [state, setState] = useState({
    ...SAMPLE_QUOTES[0],
    width: 1080,
    height: 1080,
    gradientColor1: '#ff0000',
    gradientColor2: '#0000ff',
    gradientAngle: 135,
    fontSize: 48,
    padding: 80,
    lineHeight: 1.2,
    backgroundImage: null,
    overlayColor: '#000000',
    seed: 7,
    ...THEME_PRESETS[0].config,
  });

  const updateState = (patch) => setState((prev) => ({ ...prev, ...patch }));

  const applyPreset = (preset) => {
    setActivePreset(preset.name);
    // Classic looks don't carry a size, so give them the classic defaults
    // back after a modern look has made the type bigger.
    updateState({
      fontSize: 48,
      lineHeight: 1.2,
      padding: 80,
      ...preset.config,
    });
  };

  const surprise = () => {
    const pool = THEME_PRESETS.filter((p) => p.name !== activePreset);
    applyPreset(pool[Math.floor(Math.random() * pool.length)]);
  };

  useEffect(() => {
    const link = document.createElement('link');
    link.href = `https://fonts.googleapis.com/css2?family=${FONT_FAMILIES.join('&family=')}&display=swap`;
    link.rel = 'stylesheet';
    document.head.appendChild(link);
    return () => link.remove();
  }, []);

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { mime } = FORMATS.find((f) => f.id === format);
    const a = document.createElement('a');
    a.download = `quote-${Date.now()}.${format}`;
    a.href = canvas.toDataURL(mime, 0.92);
    a.click();
    addToast({
      title: 'Quote downloaded',
      message: `Saved as ${format.toUpperCase()}, ${state.width} × ${state.height}.`,
      type: 'success',
    });
  };

  const copy = () => {
    const canvas = canvasRef.current;
    if (
      !canvas ||
      !navigator.clipboard?.write ||
      typeof ClipboardItem === 'undefined'
    ) {
      addToast({
        title: 'Copy not supported',
        message: 'This browser cannot copy images. Download it instead.',
        type: 'error',
      });
      return;
    }
    // Hand the clipboard a promise, so Safari keeps the user gesture.
    const blob = new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    navigator.clipboard
      .write([new ClipboardItem({ 'image/png': blob })])
      .then(() =>
        addToast({
          title: 'Copied',
          message: 'The image is on your clipboard.',
          type: 'success',
        }),
      )
      .catch(() =>
        addToast({
          title: 'Copy failed',
          message: 'The browser refused the clipboard. Try downloading.',
          type: 'error',
        }),
      );
  };

  const size = SIZE_PRESETS.find(
    (s) => s.width === state.width && s.height === state.height,
  );
  const words = state.text.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="sapp-grid qg-grid">
      <div className="qg-stage-wrap">
        <section className="sapp-stage std-flow qg-stage" aria-label="Preview">
          <StudioFlow />
          <StudioShapes />

          <div className="qg-stage-bar">
            <div className="sapp-tabs" role="group" aria-label="Canvas size">
              {SIZE_PRESETS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`sapp-tab${size?.id === s.id ? ' is-active' : ''}`}
                  aria-pressed={size?.id === s.id}
                  onClick={() =>
                    updateState({ width: s.width, height: s.height })
                  }
                  title={`${s.width} × ${s.height}`}
                >
                  <span
                    className="qg-ratio"
                    style={{ aspectRatio: `${s.width} / ${s.height}` }}
                    aria-hidden="true"
                  />
                  {s.label}
                </button>
              ))}
            </div>
            <span className="qg-dims">
              {state.width} × {state.height}
              {!size && ' · custom'}
            </span>
          </div>

          <div className="qg-mat">
            <CanvasPreview
              {...state}
              canvasRef={canvasRef}
              className="qg-canvas"
            />
          </div>

          <div className="qg-export">
            <div className="qg-export-meta">
              <span className="qg-look-now">{activePreset}</span>
              <span>
                {words} {words === 1 ? 'word' : 'words'} · {state.text.length}{' '}
                characters
              </span>
            </div>
            <div className="qg-export-actions">
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={surprise}
              >
                <SparkleIcon weight="bold" aria-hidden="true" /> Surprise me
              </button>
              <button type="button" className="sapp-btn-glass" onClick={copy}>
                <CopyIcon weight="bold" aria-hidden="true" /> Copy
              </button>
              <div className="qg-download">
                <select
                  className="qg-format"
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  aria-label="File format"
                >
                  {FORMATS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.id.toUpperCase()}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={download}
                >
                  <DownloadSimpleIcon weight="bold" aria-hidden="true" />{' '}
                  Download
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      <ControlPanel
        state={state}
        updateState={updateState}
        activePreset={activePreset}
        onPreset={applyPreset}
        onVariation={() => updateState({ seed: (state.seed % 99) + 1 })}
      />
    </div>
  );
};

export default QuoteGeneratorApp;

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowsLeftRightIcon,
  CopySimpleIcon,
  CheckIcon,
  DownloadSimpleIcon,
  TrashIcon,
  WarningCircleIcon,
  CheckCircleIcon,
  InfoIcon,
} from '@phosphor-icons/react';
import piml from 'piml';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './JsonPimlConverter.css';

const PRESETS = [
  {
    id: 'profile',
    label: 'Profile',
    data: {
      name: 'Ada Lovelace',
      role: 'Mathematician',
      active: true,
      year: 1843,
      interests: ['analytics', 'music', 'computing'],
    },
  },
  {
    id: 'project',
    label: 'Project',
    data: {
      project: {
        name: 'Fezcodex Studio',
        version: '2.4.0',
        theme: 'Daylight',
        public: true,
        stack: ['React', 'Vite', 'PIML'],
      },
    },
  },
  {
    id: 'catalog',
    label: 'Reading list',
    data: {
      books: [
        {
          title: 'The Design of Everyday Things',
          author: 'Don Norman',
          rating: 5,
        },
        {
          title: 'The Elements of Typographic Style',
          author: 'Robert Bringhurst',
          rating: 5,
        },
      ],
    },
  },
  {
    id: 'config',
    label: 'App config',
    data: {
      server: {
        host: 'localhost',
        port: 8080,
        tls: false,
      },
      features: {
        liveReload: true,
        telemetry: null,
        cacheTtlSeconds: 300,
      },
    },
  },
];

function formatBytes(str) {
  if (!str) return '0 B';
  const bytes = new Blob([str]).size;
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function countLines(str) {
  if (!str) return 0;
  return str.split(/\r?\n/).length;
}

function serializePreset(data, mode, jsonIndent) {
  if (mode === 'json-to-piml') {
    return JSON.stringify(data, null, 2);
  }
  try {
    return piml.stringify(data).trimEnd();
  } catch {
    return JSON.stringify(data, null, jsonIndent);
  }
}

function JsonPimlConverterPage() {
  const { addToast } = useToast();
  const [mode, setMode] = useState('json-to-piml'); // 'json-to-piml' | 'piml-to-json'
  const [jsonIndent, setJsonIndent] = useState(2); // 2 | 4 | 0
  const [input, setInput] = useState(() =>
    JSON.stringify(PRESETS[0].data, null, 2),
  );
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const conversion = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: null, line: null, status: 'empty' };
    }

    if (mode === 'json-to-piml') {
      try {
        const parsed = JSON.parse(input);
        const pimlText = piml.stringify(parsed).trimEnd();
        return { output: pimlText, error: null, line: null, status: 'valid' };
      } catch (err) {
        return {
          output: '',
          error: err?.message || 'Invalid JSON input.',
          line: null,
          status: 'error',
        };
      }
    }

    try {
      const parsed = piml.parse(input);
      const formatted =
        jsonIndent === 0
          ? JSON.stringify(parsed)
          : JSON.stringify(parsed, null, jsonIndent);
      return { output: formatted, error: null, line: null, status: 'valid' };
    } catch (err) {
      return {
        output: '',
        error: err?.message || 'Invalid PIML input.',
        line: typeof err?.line === 'number' ? err.line : null,
        status: 'error',
      };
    }
  }, [input, mode, jsonIndent]);

  const stats = useMemo(() => {
    const inBytes = input ? new Blob([input]).size : 0;
    const outBytes = conversion.output
      ? new Blob([conversion.output]).size
      : 0;
    const deltaPct =
      inBytes > 0 && outBytes > 0
        ? Math.round(((outBytes - inBytes) / inBytes) * 100)
        : null;
    return {
      inBytes,
      outBytes,
      inLines: countLines(input),
      outLines: countLines(conversion.output),
      deltaPct,
    };
  }, [input, conversion.output]);

  const handleModeChange = (nextMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
  };

  const handleSwap = useCallback(() => {
    const nextMode = mode === 'json-to-piml' ? 'piml-to-json' : 'json-to-piml';
    if (conversion.status === 'valid' && conversion.output) {
      setInput(conversion.output);
      setMode(nextMode);
      addToast({
        title: 'Swapped',
        message: `Moved converted ${nextMode === 'piml-to-json' ? 'PIML' : 'JSON'} into the editor.`,
        duration: 2000,
      });
    } else {
      setMode(nextMode);
    }
  }, [mode, conversion.status, conversion.output, addToast]);

  const handleLoadPreset = (preset) => {
    setInput(serializePreset(preset.data, mode, jsonIndent));
    addToast({
      title: 'Sample loaded',
      message: `Loaded the "${preset.label}" example.`,
      duration: 1800,
    });
  };

  const handleClear = () => {
    setInput('');
  };

  const handleCopy = () => {
    if (!conversion.output) return;
    navigator.clipboard.writeText(conversion.output).then(() => {
      setCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
      addToast({
        title: 'Copied',
        message: `${mode === 'json-to-piml' ? 'PIML' : 'JSON'} output copied to clipboard.`,
        duration: 2000,
      });
    });
  };

  const handleDownload = () => {
    if (!conversion.output) return;
    const isPiml = mode === 'json-to-piml';
    const mime = isPiml ? 'text/plain;charset=utf-8' : 'application/json;charset=utf-8';
    const ext = isPiml ? 'piml' : 'json';
    const blob = new Blob([conversion.output], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `converted.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast({
      title: 'Downloaded',
      message: `Saved converted.${ext}.`,
      duration: 2000,
    });
  };

  const sourceLabel = mode === 'json-to-piml' ? 'JSON' : 'PIML';
  const targetLabel = mode === 'json-to-piml' ? 'PIML' : 'JSON';

  return (
    <StudioSurface>
      <Seo
        title="JSON - PIML | Fezcodex"
        description="Convert back and forth between JSON and PIML right in your browser with live validation, sample presets, and file export."
        keywords={['Fezcodex', 'JSON', 'PIML', 'converter', 'data format']}
      />

      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DATA · MARKUP CONVERTER</p>
            <h1 className="std-title">JSON &amp; PIML converter</h1>
            <p className="std-intro">
              Translate between JSON and PIML live as you edit. Load a sample,
              swap directions to check round-tripping, or download the result.
            </p>
          </div>

          <div className="sapp-head-actions">
            {conversion.status === 'valid' && (
              <span className="sapp-chip sapp-chip-sage">
                <CheckCircleIcon weight="fill" size={15} aria-hidden="true" />
                Valid {sourceLabel}
              </span>
            )}
            {conversion.status === 'error' && (
              <span className="sapp-chip sapp-chip-terra">
                <WarningCircleIcon weight="fill" size={15} aria-hidden="true" />
                Syntax error
              </span>
            )}
            {conversion.status === 'empty' && (
              <span className="sapp-chip sapp-chip-neutral">
                Waiting for input
              </span>
            )}
          </div>
        </header>

        <section
          className="sapp-stage std-flow"
          aria-label="Conversion controls and stats"
        >
          <StudioFlow />
          <StudioShapes />

          <div className="jpc-stage-top">
            <div className="jpc-stage-controls">
              <div className="sapp-tabs" role="group" aria-label="Direction">
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={mode === 'json-to-piml'}
                  onClick={() => handleModeChange('json-to-piml')}
                >
                  JSON to PIML
                </button>
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={mode === 'piml-to-json'}
                  onClick={() => handleModeChange('piml-to-json')}
                >
                  PIML to JSON
                </button>
              </div>

              <button
                type="button"
                className="sapp-btn-glass"
                onClick={handleSwap}
                title="Swap direction and feed valid output back into the editor"
              >
                <ArrowsLeftRightIcon
                  weight="bold"
                  size={16}
                  aria-hidden="true"
                />
                Swap
              </button>
            </div>

            <div className="jpc-presets" aria-label="Sample presets">
              <span className="jpc-presets-label">Samples</span>
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="sapp-btn-glass"
                  onClick={() => handleLoadPreset(preset)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <dl className="jpc-stage-stats">
            <div>
              <dt>{sourceLabel} size</dt>
              <dd>{formatBytes(input)}</dd>
            </div>
            <div>
              <dt>{targetLabel} size</dt>
              <dd>{formatBytes(conversion.output)}</dd>
            </div>
            <div>
              <dt>Size change</dt>
              <dd
                className={
                  stats.deltaPct === null
                    ? ''
                    : stats.deltaPct < 0
                      ? 'is-saved'
                      : stats.deltaPct > 0
                        ? 'is-larger'
                        : ''
                }
              >
                {stats.deltaPct === null
                  ? '—'
                  : stats.deltaPct === 0
                    ? '0%'
                    : `${stats.deltaPct > 0 ? '+' : ''}${stats.deltaPct}%`}
              </dd>
            </div>
            <div>
              <dt>Lines (in / out)</dt>
              <dd>
                {stats.inLines} / {stats.outLines}
              </dd>
            </div>
          </dl>
        </section>

        {conversion.error && (
          <div className="jpc-error-banner" role="alert">
            <WarningCircleIcon weight="fill" size={20} aria-hidden="true" />
            <div>
              <p className="jpc-error-title">
                Could not parse {sourceLabel}
                {conversion.line ? ` (line ${conversion.line})` : ''}
              </p>
              <p className="jpc-error-detail">{conversion.error}</p>
            </div>
          </div>
        )}

        <div className="sapp-grid-even jpc-workspace">
          <section className="sapp-card jpc-editor-card">
            <div className="sapp-card-head">
              <h2>{sourceLabel} input</h2>
              <div className="jpc-card-actions">
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleClear}
                  disabled={!input}
                >
                  <TrashIcon weight="bold" size={14} aria-hidden="true" />
                  Clear
                </button>
              </div>
            </div>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="sapp-textarea is-mono jpc-textarea"
              spellCheck={false}
              aria-label={`${sourceLabel} input`}
              placeholder={
                mode === 'json-to-piml'
                  ? 'Paste or type valid JSON here...'
                  : 'Paste or type PIML markup here...'
              }
            />

            <div className="jpc-card-foot">
              <span>
                {stats.inLines} {stats.inLines === 1 ? 'line' : 'lines'} ·{' '}
                {input.length} chars
              </span>
              <span>Updates live as you type</span>
            </div>
          </section>

          <section className="sapp-card jpc-editor-card">
            <div className="sapp-card-head">
              <h2>{targetLabel} output</h2>
              <div className="jpc-card-actions">
                {mode === 'piml-to-json' && (
                  <div className="sapp-tabs" role="group" aria-label="JSON indentation">
                    {[
                      { label: '2 sp', value: 2 },
                      { label: '4 sp', value: 4 },
                      { label: 'Min', value: 0 },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className="sapp-tab"
                        aria-pressed={jsonIndent === opt.value}
                        onClick={() => setJsonIndent(opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleCopy}
                  disabled={!conversion.output}
                >
                  {copied ? (
                    <>
                      <CheckIcon weight="bold" size={14} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <CopySimpleIcon
                        weight="bold"
                        size={14}
                        aria-hidden="true"
                      />
                      Copy
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleDownload}
                  disabled={!conversion.output}
                >
                  <DownloadSimpleIcon
                    weight="bold"
                    size={14}
                    aria-hidden="true"
                  />
                  Download
                </button>
              </div>
            </div>

            <pre
              className={`jpc-output${conversion.output ? '' : ' is-empty'}`}
              aria-live="polite"
            >
              {conversion.output ||
                (conversion.error
                  ? 'Fix the syntax error on the left to see the converted output.'
                  : 'Converted output will appear here automatically.')}
            </pre>

            <div className="jpc-card-foot">
              <span>
                {stats.outLines} {stats.outLines === 1 ? 'line' : 'lines'} ·{' '}
                {conversion.output.length} chars
              </span>
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={handleSwap}
                disabled={!conversion.output}
              >
                <ArrowsLeftRightIcon
                  weight="bold"
                  size={13}
                  aria-hidden="true"
                />
                Use as input
              </button>
            </div>
          </section>
        </div>

        <div className="sapp-bar jpc-note-bar">
          <p className="jpc-note-text">
            <InfoIcon
              weight="bold"
              size={16}
              aria-hidden="true"
              style={{ verticalAlign: '-3px', marginRight: '8px' }}
            />
            PIML (Parenthesis Indented Markup Language) is actively evolving.
            Everything converts locally in your browser—nothing leaves your
            device.
          </p>
          <span className="sapp-chip sapp-chip-neutral">PIML v1.2 · Local</span>
        </div>
      </div>
    </StudioSurface>
  );
}

export default JsonPimlConverterPage;

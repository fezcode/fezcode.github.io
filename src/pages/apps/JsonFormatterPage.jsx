import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CopySimpleIcon,
  CheckIcon,
  DownloadSimpleIcon,
  TrashIcon,
  CheckCircleIcon,
  WarningCircleIcon,
  SortAscendingIcon,
  ArrowBendUpLeftIcon,
  InfoIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './JsonFormatter.css';

const FORMAT_MODES = [
  { id: '2', label: '2 spaces', indent: 2 },
  { id: '4', label: '4 spaces', indent: 4 },
  { id: 'tab', label: 'Tab', indent: '\t' },
  { id: 'minify', label: 'Minify', indent: null },
];

const SAMPLES = [
  {
    id: 'api',
    label: 'API response',
    raw: '{"status":"ok","timestamp":"2025-12-21T14:30:00Z","meta":{"page":1,"total":2,"cached":false},"users":[{"id":102,"name":"Clara","roles":["editor","reviewer"],"active":true},{"id":101,"name":"Soren","roles":["admin"],"active":true}]}',
  },
  {
    id: 'manifest',
    label: 'Package',
    raw: JSON.stringify(
      {
        name: 'fezcodex-studio',
        version: '2.4.0',
        private: true,
        scripts: {
          dev: 'vite',
          build: 'vite build',
          lint: 'eslint src',
        },
        keywords: ['studio', 'daylight', 'json', 'tools'],
      },
      null,
      2,
    ),
  },
  {
    id: 'nested',
    label: 'Nested config',
    raw: JSON.stringify(
      {
        theme: {
          name: 'Daylight',
          palette: {
            paper: '#faf9f6',
            ink: '#16130f',
            sage: '#3f7a5c',
            terracotta: '#c96442',
          },
          typography: {
            display: 'Studio Display',
            body: 'Studio Inter',
            scale: [14, 16, 20, 28, 44],
          },
        },
        flags: {
          reduceMotion: false,
          shortcuts: true,
          beta: null,
        },
      },
      null,
      2,
    ),
  },
];

function sortKeysDeep(value) {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value !== null && typeof value === 'object') {
    return Object.keys(value)
      .sort((a, b) => a.localeCompare(b))
      .reduce((acc, key) => {
        acc[key] = sortKeysDeep(value[key]);
        return acc;
      }, {});
  }
  return value;
}

function inspectJson(value) {
  let keys = 0;
  let maxDepth = 0;

  const walk = (node, depth) => {
    if (depth > maxDepth) maxDepth = depth;
    if (Array.isArray(node)) {
      for (const item of node) {
        walk(item, depth + 1);
      }
    } else if (node !== null && typeof node === 'object') {
      const entries = Object.entries(node);
      keys += entries.length;
      for (const [, v] of entries) {
        walk(v, depth + 1);
      }
    }
  };

  walk(value, 1);

  const rootType = Array.isArray(value)
    ? `Array (${value.length})`
    : value === null
      ? 'Null'
      : typeof value === 'object'
        ? `Object (${Object.keys(value).length})`
        : typeof value;

  return { keys, depth: maxDepth, rootType };
}

function getErrorLocation(raw, message) {
  const posMatch = /position\s+(\d+)/i.exec(message || '');
  if (!posMatch) return null;
  const pos = Number(posMatch[1]);
  if (!Number.isFinite(pos) || pos < 0 || pos > raw.length) return null;
  const slice = raw.slice(0, pos);
  const lines = slice.split('\n');
  return {
    line: lines.length,
    column: lines[lines.length - 1].length + 1,
  };
}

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

const JsonFormatterPage = () => {
  const { addToast } = useToast();
  const [jsonInput, setJsonInput] = useState(SAMPLES[0].raw);
  const [formatMode, setFormatMode] = useState('2');
  const [sortKeys, setSortKeys] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const analysis = useMemo(() => {
    const trimmed = jsonInput.trim();
    if (!trimmed) {
      return {
        status: 'empty',
        output: '',
        error: null,
        location: null,
        stats: { keys: 0, depth: 0, rootType: '—' },
      };
    }

    try {
      const parsed = JSON.parse(jsonInput);
      const prepared = sortKeys ? sortKeysDeep(parsed) : parsed;
      const modeObj =
        FORMAT_MODES.find((m) => m.id === formatMode) || FORMAT_MODES[0];
      const output =
        modeObj.indent === null
          ? JSON.stringify(prepared)
          : JSON.stringify(prepared, null, modeObj.indent);

      return {
        status: 'valid',
        output,
        error: null,
        location: null,
        stats: inspectJson(prepared),
      };
    } catch (err) {
      const msg = err?.message || 'Invalid JSON syntax.';
      return {
        status: 'error',
        output: '',
        error: msg,
        location: getErrorLocation(jsonInput, msg),
        stats: { keys: 0, depth: 0, rootType: '—' },
      };
    }
  }, [jsonInput, formatMode, sortKeys]);

  const handleLoadSample = (sample) => {
    setJsonInput(sample.raw);
    addToast({
      title: 'Sample loaded',
      message: `Loaded "${sample.label}" JSON.`,
      duration: 1800,
    });
  };

  const handleApplyToInput = useCallback(() => {
    if (!analysis.output) return;
    setJsonInput(analysis.output);
    addToast({
      title: 'Editor updated',
      message: 'Replaced input with the formatted JSON.',
      duration: 1800,
    });
  }, [analysis.output, addToast]);

  const handleClear = () => {
    setJsonInput('');
  };

  const handleCopy = useCallback(() => {
    const text = analysis.output || jsonInput;
    if (!text.trim()) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
      addToast({
        title: 'Copied',
        message: 'Formatted JSON copied to clipboard.',
        duration: 2000,
      });
    });
  }, [analysis.output, jsonInput, addToast]);

  const handleDownload = useCallback(() => {
    if (!analysis.output) return;
    const blob = new Blob([analysis.output], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = formatMode === 'minify' ? 'data.min.json' : 'formatted.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast({
      title: 'Downloaded',
      message: `Saved ${formatMode === 'minify' ? 'data.min.json' : 'formatted.json'}.`,
      duration: 2000,
    });
  }, [analysis.output, formatMode, addToast]);

  const inLines = countLines(jsonInput);
  const outLines = countLines(analysis.output);
  const outBytesLabel = formatBytes(analysis.output || jsonInput);

  return (
    <StudioSurface>
      <Seo
        title="JSON Formatter | Fezcodex"
        description="Format, minify, sort keys, and validate JSON right in your browser with live depth and size stats."
        keywords={[
          'Fezcodex',
          'JSON formatter',
          'JSON validator',
          'JSON beautifier',
          'JSON tool',
        ]}
      />

      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DATA · FORMATTING &amp; VALIDATION</p>
            <h1 className="std-title">JSON formatter</h1>
            <p className="std-intro">
              Beautify, minify, sort object keys, and catch syntax issues
              instantly. Everything stays local in your browser.
            </p>
          </div>

          <div className="sapp-head-actions">
            {analysis.status === 'valid' && (
              <span className="sapp-chip sapp-chip-sage" role="status">
                <CheckCircleIcon weight="fill" size={15} aria-hidden="true" />
                Valid JSON · {analysis.stats.rootType}
              </span>
            )}
            {analysis.status === 'error' && (
              <span className="sapp-chip sapp-chip-terra" role="status">
                <WarningCircleIcon weight="fill" size={15} aria-hidden="true" />
                Invalid JSON
              </span>
            )}
            {analysis.status === 'empty' && (
              <span className="sapp-chip sapp-chip-neutral" role="status">
                Waiting for JSON
              </span>
            )}
          </div>
        </header>

        <section
          className="sapp-stage std-flow"
          aria-label="Formatting options and JSON statistics"
        >
          <StudioFlow />
          <StudioShapes />

          <div className="jf-stage-top">
            <div className="jf-stage-controls">
              <div className="sapp-tabs" role="group" aria-label="Indent style">
                {FORMAT_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="sapp-tab"
                    aria-pressed={formatMode === m.id}
                    onClick={() => setFormatMode(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="jf-sort-pill"
                aria-pressed={sortKeys}
                onClick={() => setSortKeys((v) => !v)}
              >
                <SortAscendingIcon weight="bold" size={16} aria-hidden="true" />
                Sort keys {sortKeys ? 'on' : 'off'}
              </button>
            </div>

            <div className="jf-presets" aria-label="Sample JSON presets">
              <span className="jf-presets-label">Samples</span>
              {SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  className="sapp-btn-glass"
                  onClick={() => handleLoadSample(sample)}
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <dl className="jf-stage-stats">
            <div>
              <dt>Keys</dt>
              <dd>{analysis.status === 'valid' ? analysis.stats.keys : '—'}</dd>
            </div>
            <div>
              <dt>Max depth</dt>
              <dd>
                {analysis.status === 'valid' ? analysis.stats.depth : '—'}
              </dd>
            </div>
            <div>
              <dt>Output size</dt>
              <dd>{analysis.status === 'valid' ? outBytesLabel : '—'}</dd>
            </div>
            <div>
              <dt>Lines</dt>
              <dd>{analysis.status === 'valid' ? outLines : '—'}</dd>
            </div>
          </dl>
        </section>

        {analysis.error && (
          <div className="jf-error-banner" role="alert">
            <WarningCircleIcon weight="fill" size={20} aria-hidden="true" />
            <div>
              <p className="jf-error-title">
                JSON syntax error
                {analysis.location
                  ? ` near line ${analysis.location.line}, column ${analysis.location.column}`
                  : ''}
              </p>
              <p className="jf-error-detail">{analysis.error}</p>
            </div>
          </div>
        )}

        <div className="sapp-grid-even jf-workspace">
          <section className="sapp-card jf-editor-card">
            <div className="sapp-card-head">
              <h2>Raw input</h2>
              <div className="jf-card-actions">
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleApplyToInput}
                  disabled={!analysis.output}
                  title="Replace the input with the formatted output"
                >
                  <ArrowBendUpLeftIcon
                    weight="bold"
                    size={14}
                    aria-hidden="true"
                  />
                  Apply formatted
                </button>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleClear}
                  disabled={!jsonInput}
                >
                  <TrashIcon weight="bold" size={14} aria-hidden="true" />
                  Clear
                </button>
              </div>
            </div>

            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              className="sapp-textarea is-mono jf-textarea"
              spellCheck={false}
              aria-label="Raw JSON input"
              placeholder='Paste JSON here, e.g. {"hello": "world"}'
            />

            <div className="jf-card-foot">
              <span>
                {inLines} {inLines === 1 ? 'line' : 'lines'} ·{' '}
                {formatBytes(jsonInput)}
              </span>
              <span>Validates automatically</span>
            </div>
          </section>

          <section className="sapp-card jf-editor-card">
            <div className="sapp-card-head">
              <h2>Formatted output</h2>
              <div className="jf-card-actions">
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleCopy}
                  disabled={!analysis.output}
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
                  disabled={!analysis.output}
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
              className={`jf-output${analysis.output ? '' : ' is-empty'}${formatMode === 'minify' ? ' is-minified' : ''}`}
              aria-live="polite"
            >
              {analysis.output ||
                (analysis.error
                  ? 'Fix the syntax error on the left to preview the formatted JSON.'
                  : 'Your formatted JSON will appear here.')}
            </pre>

            <div className="jf-card-foot">
              <span>
                {outLines} {outLines === 1 ? 'line' : 'lines'} ·{' '}
                {formatBytes(analysis.output)}
              </span>
              <span>
                {FORMAT_MODES.find((m) => m.id === formatMode)?.label}
                {sortKeys ? ' · keys sorted' : ''}
              </span>
            </div>
          </section>
        </div>

        <div className="sapp-bar jf-note-bar">
          <p className="jf-note-text">
            <InfoIcon
              weight="bold"
              size={16}
              aria-hidden="true"
              style={{ verticalAlign: '-3px', marginRight: '8px' }}
            />
            All parsing, sorting, and formatting runs directly inside your
            browser using native JSON APIs. No payload is uploaded anywhere.
          </p>
          <span className="sapp-chip sapp-chip-neutral">Client-side only</span>
        </div>
      </div>
    </StudioSurface>
  );
};

export default JsonFormatterPage;

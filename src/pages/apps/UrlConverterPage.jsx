import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowsLeftRightIcon,
  CopySimpleIcon,
  CheckIcon,
  TrashIcon,
  SparkleIcon,
  PlusIcon,
  XIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './UrlConverter.css';

const SAMPLES = [
  'https://fezcode.studio/search?q=studio daylight & coffee&lang=en-US&tag=web+tools&page=2#results',
  'https://api.example.com/v2/notes?author=Ada Lovelace&filter=category:math/logic&draft=false',
  'hello world & café?redirect=https://fezcode.studio/apps?ref=nav',
];

function parseUrlAndParams(source) {
  const trimmed = source.trim();
  if (!trimmed) {
    return { kind: 'empty', parts: null, params: [] };
  }

  // Try parsing as a full URL with scheme first
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      const params = [];
      let index = 0;
      url.searchParams.forEach((value, key) => {
        params.push({ id: index, key, value });
        index += 1;
      });
      return {
        kind: 'url',
        parts: {
          protocol: url.protocol.replace(':', ''),
          host: url.host,
          pathname: url.pathname,
          hash: url.hash,
          base: `${url.origin}${url.pathname}`,
        },
        params,
      };
    } catch {
      // Fall through to query string check
    }
  }

  // Check if it looks like a query string (starts with ? or contains key=value pairs)
  const qIndex = trimmed.indexOf('?');
  const hasQueryLike =
    qIndex !== -1 ||
    (trimmed.includes('=') && !trimmed.includes('\n') && !trimmed.includes('://'));

  if (hasQueryLike) {
    const hashIndex = trimmed.indexOf('#');
    const hash = hashIndex !== -1 ? trimmed.slice(hashIndex) : '';
    const withoutHash =
      hashIndex !== -1 ? trimmed.slice(0, hashIndex) : trimmed;
    const prefix = qIndex !== -1 ? withoutHash.slice(0, qIndex) : '';
    const queryRaw =
      qIndex !== -1 ? withoutHash.slice(qIndex + 1) : withoutHash;

    if (queryRaw) {
      const searchParams = new URLSearchParams(queryRaw);
      const params = [];
      let index = 0;
      searchParams.forEach((value, key) => {
        params.push({ id: index, key, value });
        index += 1;
      });
      return {
        kind: 'query',
        parts: {
          prefix,
          hasLeadingQuestion: qIndex !== -1,
          hash,
        },
        params,
      };
    }
  }

  return { kind: 'plain', parts: null, params: [] };
}

function rebuildWithParams(parsed, nextParams, spaceAsPlus) {
  const encodeVal = (str) => {
    const base = encodeURIComponent(str);
    return spaceAsPlus ? base.replace(/%20/g, '+') : base;
  };
  const queryStr = nextParams
    .filter((p) => p.key !== '' || p.value !== '')
    .map((p) => `${encodeVal(p.key)}=${encodeVal(p.value)}`)
    .join('&');

  if (parsed.kind === 'url' && parsed.parts) {
    return `${parsed.parts.base}${queryStr ? `?${queryStr}` : ''}${parsed.parts.hash || ''}`;
  }
  if (parsed.kind === 'query' && parsed.parts) {
    const qPrefix = parsed.parts.prefix
      ? `${parsed.parts.prefix}${queryStr ? '?' : ''}`
      : parsed.parts.hasLeadingQuestion && queryStr
        ? '?'
        : '';
    return `${qPrefix}${queryStr}${parsed.parts.hash || ''}`;
  }
  return queryStr ? `?${queryStr}` : '';
}

function UrlConverterPage() {
  const [direction, setDirection] = useState('encode'); // 'encode' | 'decode'
  const [scope, setScope] = useState('component'); // 'component' | 'uri'
  const [spaceAsPlus, setSpaceAsPlus] = useState(false);
  const [inputText, setInputText] = useState('');
  const [sampleIdx, setSampleIdx] = useState(0);
  const [copiedKey, setCopiedKey] = useState(null);
  const [newParamKey, setNewParamKey] = useState('');
  const [newParamVal, setNewParamVal] = useState('');

  const copyTimerRef = useRef(null);
  const { addToast } = useToast();

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const result = useMemo(() => {
    if (!inputText) {
      return { output: '', error: null, escapeCount: 0 };
    }

    try {
      let out = '';
      if (direction === 'encode') {
        out =
          scope === 'component'
            ? encodeURIComponent(inputText)
            : encodeURI(inputText);
        if (spaceAsPlus) {
          out = out.replace(/%20/g, '+');
        }
      } else {
        const prepared = spaceAsPlus
          ? inputText.replace(/\+/g, '%20')
          : inputText;
        out =
          scope === 'component'
            ? decodeURIComponent(prepared)
            : decodeURI(prepared);
      }

      const escapeMatches = (direction === 'encode' ? out : inputText).match(
        /%[0-9A-Fa-f]{2}/g,
      );
      return {
        output: out,
        error: null,
        escapeCount: escapeMatches ? escapeMatches.length : 0,
      };
    } catch {
      return {
        output: '',
        error:
          direction === 'decode'
            ? 'Malformed percent-encoding sequence (check stray "%" characters).'
            : 'Input contains an unpaired surrogate character that cannot be URI-encoded.',
        escapeCount: 0,
      };
    }
  }, [inputText, direction, scope, spaceAsPlus]);

  // Parse query parameters from input (or decoded output if input was fully percent-encoded)
  const parsedInfo = useMemo(() => {
    const primary = parseUrlAndParams(inputText);
    if (primary.kind === 'url' || primary.params.length > 0) {
      return { ...primary, source: 'input' };
    }
    if (direction === 'decode' && result.output && !result.error) {
      const secondary = parseUrlAndParams(result.output);
      if (secondary.kind === 'url' || secondary.params.length > 0) {
        return { ...secondary, source: 'output' };
      }
    }
    return { ...primary, source: 'input' };
  }, [inputText, direction, result.output, result.error]);

  const copyText = (text, key, label) => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedKey(null), 1800);
      addToast({
        title: 'Copied',
        message: `${label} copied to clipboard.`,
        duration: 2000,
      });
    });
  };

  const handleSwap = () => {
    if (!result.output) return;
    setInputText(result.output);
    setDirection((prev) => (prev === 'encode' ? 'decode' : 'encode'));
  };

  const handleSample = () => {
    const sample = SAMPLES[sampleIdx % SAMPLES.length];
    setSampleIdx((i) => i + 1);
    if (direction === 'encode') {
      setInputText(sample);
    } else {
      setInputText(
        scope === 'component' ? encodeURIComponent(sample) : encodeURI(sample),
      );
    }
  };

  const handleClear = () => {
    setInputText('');
    setNewParamKey('');
    setNewParamVal('');
  };

  const applyParamChange = (nextParams) => {
    const rebuilt = rebuildWithParams(parsedInfo, nextParams, spaceAsPlus);
    if (parsedInfo.source === 'output' && direction === 'decode') {
      setInputText(
        scope === 'component'
          ? encodeURIComponent(rebuilt)
          : encodeURI(rebuilt),
      );
    } else {
      setInputText(rebuilt);
    }
  };

  const handleUpdateParam = (index, field, value) => {
    const next = parsedInfo.params.map((item, i) =>
      i === index ? { ...item, [field]: value } : item,
    );
    applyParamChange(next);
  };

  const handleRemoveParam = (index) => {
    const next = parsedInfo.params.filter((_, i) => i !== index);
    applyParamChange(next);
  };

  const handleAddParam = (e) => {
    e.preventDefault();
    if (!newParamKey.trim() && !newParamVal.trim()) return;
    const next = [
      ...parsedInfo.params,
      { id: parsedInfo.params.length, key: newParamKey, value: newParamVal },
    ];
    applyParamChange(next);
    setNewParamKey('');
    setNewParamVal('');
  };

  const activeModeLabel =
    direction === 'encode'
      ? scope === 'component'
        ? 'encodeURIComponent'
        : 'encodeURI'
      : scope === 'component'
        ? 'decodeURIComponent'
        : 'decodeURI';

  return (
    <StudioSurface>
      <Seo
        title="URL Encoder | Fezcodex"
        description="Encode and decode URLs with encodeURIComponent or encodeURI modes and inspect query-string parameters live."
        keywords={[
          'Fezcodex',
          'URL encoder',
          'URL decoder',
          'URL converter',
          'query string parser',
          'web tools',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">WEB · PERCENT ENCODING</p>
            <h1 className="std-title">URL encoder</h1>
            <p className="std-intro">
              Encode and decode full links or individual query values using{' '}
              <code>encodeURIComponent</code> or <code>encodeURI</code>, and
              inspect query-string parameters in a live table.
            </p>
          </div>
        </header>

        <section
          className="sapp-stage std-flow"
          aria-labelledby="urlc-workbench-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="urlc-workbench-title" className="sapp-sr">
            URL encoding workbench
          </h2>

          <div className="urlc-toolbar">
            <div className="urlc-toolbar-group">
              <div className="sapp-tabs" role="group" aria-label="Direction">
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={direction === 'encode'}
                  onClick={() => setDirection('encode')}
                >
                  Encode
                </button>
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={direction === 'decode'}
                  onClick={() => setDirection('decode')}
                >
                  Decode
                </button>
              </div>

              <div className="sapp-tabs" role="group" aria-label="Encoding mode">
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={scope === 'component'}
                  onClick={() => setScope('component')}
                >
                  encodeURIComponent
                </button>
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={scope === 'uri'}
                  onClick={() => setScope('uri')}
                >
                  encodeURI
                </button>
              </div>

              <button
                type="button"
                className="urlc-pill-glass"
                aria-pressed={spaceAsPlus}
                onClick={() => setSpaceAsPlus((v) => !v)}
                title="Use + instead of %20 for spaces (form-urlencoded style)"
              >
                + for spaces
              </button>
            </div>

            <div className="urlc-toolbar-group">
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={handleSample}
              >
                <SparkleIcon weight="bold" size={16} aria-hidden="true" />
                Sample
              </button>
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={handleSwap}
                disabled={!result.output}
                title="Swap output into input and flip Encode / Decode"
              >
                <ArrowsLeftRightIcon
                  weight="bold"
                  size={16}
                  aria-hidden="true"
                />
                Swap
              </button>
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={handleClear}
                disabled={!inputText}
              >
                <TrashIcon weight="bold" size={16} aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>

          <div className="urlc-stage-grid">
            <div className="sapp-glass urlc-pane">
              <div className="urlc-pane-head">
                <label htmlFor="urlc-input" className="urlc-pane-title">
                  {direction === 'encode'
                    ? 'Plain URL or value'
                    : 'Percent-encoded input'}
                </label>
                <span className="urlc-pane-meta">
                  {inputText.length.toLocaleString()} chars
                </span>
              </div>
              <textarea
                id="urlc-input"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="sapp-textarea is-mono urlc-textarea"
                placeholder={
                  direction === 'encode'
                    ? 'Paste a full URL or query parameter value...'
                    : 'Paste a percent-encoded URL or string...'
                }
                spellCheck={false}
              />
            </div>

            <div className="sapp-glass urlc-pane">
              <div className="urlc-pane-head">
                <label htmlFor="urlc-output" className="urlc-pane-title">
                  {direction === 'encode' ? 'Encoded output' : 'Decoded output'}
                </label>
                <span className="urlc-pane-meta">
                  {result.error
                    ? 'Invalid sequence'
                    : `${result.output.length.toLocaleString()} chars`}
                </span>
              </div>

              {result.error && (
                <div className="sapp-error" role="alert">
                  <WarningCircleIcon
                    weight="bold"
                    size={16}
                    aria-hidden="true"
                    style={{ verticalAlign: '-3px', marginRight: '6px' }}
                  />
                  {result.error}
                </div>
              )}

              <textarea
                id="urlc-output"
                value={result.output}
                readOnly
                className="sapp-textarea is-mono urlc-textarea urlc-textarea-out"
                placeholder="Converted URL appears live as you type..."
                spellCheck={false}
              />

              <div className="urlc-pane-foot">
                <span className="urlc-pane-meta">
                  Using <code>{activeModeLabel}</code>
                  {spaceAsPlus ? ' · form (+)' : ''}
                </span>
                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={() =>
                    copyText(
                      result.output,
                      'main',
                      direction === 'encode' ? 'Encoded URL' : 'Decoded URL',
                    )
                  }
                  disabled={!result.output}
                >
                  {copiedKey === 'main' ? (
                    <>
                      <CheckIcon weight="bold" size={16} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <CopySimpleIcon
                        weight="bold"
                        size={16}
                        aria-hidden="true"
                      />
                      Copy output
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        <div className="sapp-grid urlc-below">
          <section className="sapp-card" aria-labelledby="urlc-params-title">
            <div className="sapp-card-head">
              <h2 id="urlc-params-title">Query parameters</h2>
              <span
                className={`sapp-chip ${parsedInfo.params.length > 0 ? 'sapp-chip-sage' : 'sapp-chip-neutral'}`}
              >
                {parsedInfo.params.length}{' '}
                {parsedInfo.params.length === 1 ? 'param' : 'params'}
              </span>
            </div>

            {parsedInfo.kind === 'url' && parsedInfo.parts && (
              <div className="urlc-anatomy">
                <span className="urlc-anatomy-item">
                  <span className="urlc-anatomy-label">Scheme</span>
                  <span className="urlc-anatomy-val">
                    {parsedInfo.parts.protocol}
                  </span>
                </span>
                <span className="urlc-anatomy-item">
                  <span className="urlc-anatomy-label">Host</span>
                  <span className="urlc-anatomy-val">
                    {parsedInfo.parts.host}
                  </span>
                </span>
                <span className="urlc-anatomy-item">
                  <span className="urlc-anatomy-label">Path</span>
                  <span className="urlc-anatomy-val">
                    {parsedInfo.parts.pathname}
                  </span>
                </span>
                {parsedInfo.parts.hash && (
                  <span className="urlc-anatomy-item">
                    <span className="urlc-anatomy-label">Hash</span>
                    <span className="urlc-anatomy-val">
                      {parsedInfo.parts.hash}
                    </span>
                  </span>
                )}
              </div>
            )}

            {parsedInfo.params.length > 0 ? (
              <div className="urlc-table-wrap">
                <table className="urlc-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Key</th>
                      <th>Decoded value</th>
                      <th>Encoded pair</th>
                      <th aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {parsedInfo.params.map((param, idx) => {
                      const encodedPair = `${encodeURIComponent(param.key)}=${
                        spaceAsPlus
                          ? encodeURIComponent(param.value).replace(/%20/g, '+')
                          : encodeURIComponent(param.value)
                      }`;
                      const rowCopyKey = `param-${idx}`;
                      return (
                        <tr key={idx}>
                          <td className="urlc-table-idx">{idx + 1}</td>
                          <td>
                            <input
                              type="text"
                              value={param.key}
                              aria-label={`Parameter ${idx + 1} key`}
                              className="urlc-table-input"
                              onChange={(e) =>
                                handleUpdateParam(idx, 'key', e.target.value)
                              }
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              value={param.value}
                              aria-label={`Parameter ${idx + 1} value`}
                              className="urlc-table-input"
                              onChange={(e) =>
                                handleUpdateParam(idx, 'value', e.target.value)
                              }
                            />
                          </td>
                          <td>
                            <span
                              className="urlc-table-encoded"
                              title={encodedPair}
                            >
                              {encodedPair}
                            </span>
                          </td>
                          <td>
                            <div className="urlc-table-actions">
                              <button
                                type="button"
                                className="sapp-btn-sm"
                                onClick={() =>
                                  copyText(
                                    param.value,
                                    rowCopyKey,
                                    `Value for "${param.key || `param ${idx + 1}`}"`,
                                  )
                                }
                                title="Copy decoded value"
                              >
                                {copiedKey === rowCopyKey ? (
                                  <CheckIcon
                                    weight="bold"
                                    size={13}
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <CopySimpleIcon
                                    weight="bold"
                                    size={13}
                                    aria-hidden="true"
                                  />
                                )}
                                {copiedKey === rowCopyKey ? 'Copied' : 'Copy'}
                              </button>
                              <button
                                type="button"
                                className="sapp-btn-sm"
                                onClick={() => handleRemoveParam(idx)}
                                aria-label={`Remove ${param.key || `parameter ${idx + 1}`}`}
                                title="Remove parameter"
                              >
                                <XIcon
                                  weight="bold"
                                  size={13}
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="urlc-empty">
                Paste a URL with query parameters (like{' '}
                <code>?q=coffee&amp;page=2</code>) or click{' '}
                <strong>Sample</strong> to inspect and edit parameters live.
              </div>
            )}

            <form className="urlc-add-row" onSubmit={handleAddParam}>
              <input
                type="text"
                value={newParamKey}
                onChange={(e) => setNewParamKey(e.target.value)}
                placeholder="New key (e.g. utm_source)"
                className="sapp-input is-mono"
                aria-label="New parameter key"
              />
              <input
                type="text"
                value={newParamVal}
                onChange={(e) => setNewParamVal(e.target.value)}
                placeholder="Value (e.g. studio)"
                className="sapp-input is-mono"
                aria-label="New parameter value"
              />
              <button
                type="submit"
                className="sapp-btn-soft"
                disabled={!newParamKey.trim() && !newParamVal.trim()}
              >
                <PlusIcon weight="bold" size={15} aria-hidden="true" />
                Add
              </button>
            </form>
          </section>

          <section className="sapp-card" aria-labelledby="urlc-guide-title">
            <div className="sapp-card-head">
              <h2 id="urlc-guide-title">Stats & mode guide</h2>
              <span
                className={`sapp-chip ${result.error ? 'sapp-chip-terra' : inputText ? 'sapp-chip-sage' : 'sapp-chip-neutral'}`}
              >
                {result.error ? 'Error' : inputText ? 'Live' : 'Idle'}
              </span>
            </div>

            <dl className="sapp-stats">
              <div>
                <dt>Input length</dt>
                <dd>{inputText.length}</dd>
              </div>
              <div>
                <dt>Output length</dt>
                <dd>{result.error ? '—' : result.output.length}</dd>
              </div>
              <div>
                <dt>% escapes</dt>
                <dd>{result.escapeCount}</dd>
              </div>
            </dl>

            <div className="urlc-mode-cards">
              <div
                className={`urlc-mode-note${scope === 'component' ? ' is-active' : ''}`}
              >
                <div className="urlc-mode-note-head">
                  <span className="urlc-mode-code">encodeURIComponent</span>
                  {scope === 'component' && (
                    <span className="sapp-chip sapp-chip-sage">Active</span>
                  )}
                </div>
                <p>
                  Best for individual query values or path segments. Escapes{' '}
                  <code>: / ? # &amp; = +</code> so values cannot break a URL.
                </p>
              </div>

              <div
                className={`urlc-mode-note${scope === 'uri' ? ' is-active' : ''}`}
              >
                <div className="urlc-mode-note-head">
                  <span className="urlc-mode-code">encodeURI</span>
                  {scope === 'uri' && (
                    <span className="sapp-chip sapp-chip-sage">Active</span>
                  )}
                </div>
                <p>
                  Best for a complete URL. Keeps structural punctuation like{' '}
                  <code>https://</code>, <code>/</code>, <code>?</code>,{' '}
                  <code>&amp;</code>, and <code>#</code> intact while escaping
                  spaces and Unicode.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </StudioSurface>
  );
}

export default UrlConverterPage;

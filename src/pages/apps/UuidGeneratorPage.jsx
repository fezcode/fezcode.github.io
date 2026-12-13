import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  CopySimpleIcon,
  CheckIcon,
  DownloadSimpleIcon,
  FingerprintIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './UuidGenerator.css';

const BATCH_PRESETS = [1, 5, 10, 25];

function createRawUuidV4() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function formatUuid(raw, { uppercase, noHyphens, braces }) {
  let out = noHyphens ? raw.replace(/-/g, '') : raw;
  if (uppercase) out = out.toUpperCase();
  if (braces) out = `{${out}}`;
  return out;
}

function UuidGeneratorPage() {
  const { addToast } = useToast();

  const [batchCount, setBatchCount] = useState(1);
  const [uppercase, setUppercase] = useState(false);
  const [noHyphens, setNoHyphens] = useState(false);
  const [braces, setBraces] = useState(false);

  const [rawUuids, setRawUuids] = useState(() => [createRawUuidV4()]);
  const [history, setHistory] = useState([]);
  const [copiedTarget, setCopiedTarget] = useState(null);

  const formatOptions = useMemo(
    () => ({ uppercase, noHyphens, braces }),
    [uppercase, noHyphens, braces],
  );

  const formattedUuids = useMemo(
    () => rawUuids.map((id) => formatUuid(id, formatOptions)),
    [rawUuids, formatOptions],
  );

  const markCopied = useCallback((target) => {
    setCopiedTarget(target);
    window.setTimeout(() => {
      setCopiedTarget((current) => (current === target ? null : current));
    }, 1800);
  }, []);

  const generateBatch = useCallback(
    (count = batchCount) => {
      try {
        const next = Array.from({ length: count }, () => createRawUuidV4());
        setRawUuids((prev) => {
          if (prev.length > 0) {
            const firstPrev = prev[0];
            setHistory((h) =>
              [firstPrev, ...h.filter((item) => item !== firstPrev)].slice(0, 8),
            );
          }
          return next;
        });
        setCopiedTarget(null);
      } catch (error) {
        addToast({
          title: 'Error',
          message: 'Could not generate a new UUID.',
          type: 'error',
        });
      }
    },
    [batchCount, addToast],
  );

  const handleBatchCountChange = (nextCount) => {
    const clamped = Math.min(25, Math.max(1, Number(nextCount) || 1));
    setBatchCount(clamped);
    setRawUuids((prev) => {
      if (prev.length === clamped) return prev;
      if (prev.length > clamped) return prev.slice(0, clamped);
      const extra = Array.from({ length: clamped - prev.length }, () =>
        createRawUuidV4(),
      );
      return [...prev, ...extra];
    });
  };

  const copyText = useCallback(
    (text, targetKey, label = 'UUID') => {
      if (!text) return;
      navigator.clipboard.writeText(text).then(() => {
        markCopied(targetKey);
        addToast({
          title: 'Copied',
          message: `${label} copied to clipboard.`,
          duration: 1800,
        });
      });
    },
    [addToast, markCopied],
  );

  const copyAll = useCallback(() => {
    if (formattedUuids.length === 0) return;
    const payload = formattedUuids.join('\n');
    const label =
      formattedUuids.length === 1
        ? 'UUID'
        : `${formattedUuids.length} UUIDs`;
    copyText(payload, 'all', label);
  }, [formattedUuids, copyText]);

  const downloadBatch = () => {
    if (formattedUuids.length === 0) return;
    const blob = new Blob([`${formattedUuids.join('\n')}\n`], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `uuids-v4-${formattedUuids.length}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast({
      title: 'Downloaded',
      message: `Saved ${formattedUuids.length} UUID${formattedUuids.length === 1 ? '' : 's'} as text.`,
      duration: 1800,
    });
  };

  // Space regenerates, C copies all.
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable
      ) {
        return;
      }

      if (e.code === 'Space' || e.key === ' ') {
        if (tag === 'button' || tag === 'a') return;
        e.preventDefault();
        generateBatch();
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        copyAll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [generateBatch, copyAll]);

  const charLength = formattedUuids[0]?.length ?? 36;
  const isSingle = formattedUuids.length === 1;
  const primaryFormatted = formattedUuids[0] || '';

  return (
    <StudioSurface>
      <Seo
        title="UUID Generator | Fezcodex"
        description="Generate universally unique identifiers (UUIDs) version 4 for digital identification."
        keywords={[
          'Fezcodex',
          'UUID generator',
          'GUID generator',
          'unique ID',
          'UUID v4',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">GENERATORS · IDENTIFIERS</p>
            <h1 className="std-title">UUID generator</h1>
            <p className="std-intro">
              Create RFC 4122 version 4 identifiers locally using your browser’s
              cryptographic random generator. Format, batch up to 25 at once,
              and copy in a single click.
            </p>
          </div>
        </header>

        <section
          className="sapp-stage std-flow uuid-stage"
          aria-labelledby="uuid-stage-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="uuid-stage-title" className="sapp-sr">
            Generated UUIDs
          </h2>

          <div className="uuid-stage-top">
            <div className="uuid-stage-badges">
              <span className="sapp-chip sapp-chip-sage">
                <FingerprintIcon weight="fill" size={15} aria-hidden="true" />
                RFC 4122 · v4
              </span>
              <span className="sapp-chip sapp-chip-neutral">
                {formattedUuids.length}{' '}
                {formattedUuids.length === 1 ? 'identifier' : 'identifiers'}
              </span>
            </div>
            <span className="sapp-chip sapp-chip-brass">
              {charLength} chars · 122 bits entropy
            </span>
          </div>

          {isSingle ? (
            <div className="uuid-hero-box" aria-live="polite" aria-atomic="true">
              <p className="uuid-hero-value">
                {primaryFormatted.split('').map((ch, idx) => (
                  <span
                    key={idx}
                    className={
                      ch === '-'
                        ? 'uuid-hero-hyphen'
                        : ch === '{' || ch === '}'
                          ? 'uuid-hero-brace'
                          : undefined
                    }
                  >
                    {ch}
                  </span>
                ))}
              </p>
              <button
                type="button"
                className={`uuid-row-copy${copiedTarget === 'row-0' ? ' is-copied' : ''}`}
                onClick={() => copyText(primaryFormatted, 'row-0', 'UUID')}
              >
                {copiedTarget === 'row-0' ? (
                  <>
                    <CheckIcon weight="bold" size={15} aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <CopySimpleIcon
                      weight="bold"
                      size={15}
                      aria-hidden="true"
                    />
                    Copy
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="uuid-batch-panel" aria-live="polite">
              <ol className="uuid-batch-list">
                {formattedUuids.map((id, idx) => {
                  const rowKey = `row-${idx}`;
                  const isRowCopied = copiedTarget === rowKey;
                  return (
                    <li key={`${rawUuids[idx]}-${idx}`} className="uuid-batch-row">
                      <div className="uuid-row-left">
                        <span className="uuid-row-idx">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="uuid-row-val">{id}</span>
                      </div>
                      <button
                        type="button"
                        className={`uuid-row-copy${isRowCopied ? ' is-copied' : ''}`}
                        onClick={() =>
                          copyText(id, rowKey, `UUID #${idx + 1}`)
                        }
                      >
                        {isRowCopied ? (
                          <>
                            <CheckIcon
                              weight="bold"
                              size={14}
                              aria-hidden="true"
                            />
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
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          <div className="uuid-stage-footer">
            <div className="uuid-stage-actions">
              <button
                type="button"
                className="sapp-btn-main"
                onClick={() => generateBatch()}
              >
                <ArrowsClockwiseIcon
                  weight="bold"
                  size={18}
                  aria-hidden="true"
                />
                {isSingle ? 'Generate new' : `Generate ${batchCount} new`}
              </button>

              <button
                type="button"
                className="sapp-btn-glass"
                onClick={copyAll}
              >
                {copiedTarget === 'all' ? (
                  <>
                    <CheckIcon weight="bold" size={18} aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <CopySimpleIcon
                      weight="bold"
                      size={18}
                      aria-hidden="true"
                    />
                    {isSingle ? 'Copy UUID' : `Copy all (${formattedUuids.length})`}
                  </>
                )}
              </button>

              <button
                type="button"
                className="sapp-btn-glass"
                onClick={downloadBatch}
              >
                <DownloadSimpleIcon
                  weight="bold"
                  size={18}
                  aria-hidden="true"
                />
                Download .txt
              </button>
            </div>

            <p className="uuid-hints">
              <span>
                <kbd className="sapp-kbd">Space</kbd> Generate
              </span>
              <span>·</span>
              <span>
                <kbd className="sapp-kbd">C</kbd>{' '}
                {isSingle ? 'Copy' : 'Copy all'}
              </span>
            </p>
          </div>
        </section>

        <div className="sapp-grid">
          <section className="sapp-card" aria-labelledby="uuid-options-title">
            <h2 id="uuid-options-title">Batch &amp; formatting</h2>

            <div className="uuid-slider-block">
              <div className="uuid-slider-head">
                <label htmlFor="uuid-batch-count">Batch size</label>
                <span className="uuid-slider-num">{batchCount}</span>
              </div>
              <input
                id="uuid-batch-count"
                type="range"
                min="1"
                max="25"
                value={batchCount}
                onChange={(e) => handleBatchCountChange(e.target.value)}
                className="sapp-range"
              />
              <div className="uuid-presets" role="group" aria-label="Quick batch sizes">
                {BATCH_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className="sapp-pill"
                    aria-pressed={batchCount === n}
                    onClick={() => handleBatchCountChange(n)}
                  >
                    {n === 1 ? 'Single (1)' : `${n} UUIDs`}
                  </button>
                ))}
              </div>
            </div>

            <div className="uuid-toggles">
              <button
                type="button"
                className="sapp-toggle"
                aria-pressed={uppercase}
                onClick={() => setUppercase((v) => !v)}
              >
                <span className="uuid-toggle-text">
                  <span className="uuid-toggle-title">Uppercase</span>
                  <span className="uuid-toggle-sub">
                    Render hex letters in A–F instead of a–f
                  </span>
                </span>
                <span className="sapp-switch" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="sapp-toggle"
                aria-pressed={noHyphens}
                onClick={() => setNoHyphens((v) => !v)}
              >
                <span className="uuid-toggle-text">
                  <span className="uuid-toggle-title">Remove hyphens</span>
                  <span className="uuid-toggle-sub">
                    Compact 32-character hexadecimal string
                  </span>
                </span>
                <span className="sapp-switch" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="sapp-toggle"
                aria-pressed={braces}
                onClick={() => setBraces((v) => !v)}
              >
                <span className="uuid-toggle-text">
                  <span className="uuid-toggle-title">Wrap in braces</span>
                  <span className="uuid-toggle-sub">
                    Surround each value with {'{...}'} for Microsoft/GUID style
                  </span>
                </span>
                <span className="sapp-switch" aria-hidden="true" />
              </button>
            </div>
          </section>

          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="uuid-history-title">
              <div className="sapp-card-head">
                <h2 id="uuid-history-title">Recent identifiers</h2>
                {history.length > 0 && (
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => setHistory([])}
                  >
                    <TrashIcon weight="bold" size={14} aria-hidden="true" />
                    Clear
                  </button>
                )}
              </div>

              {history.length > 0 ? (
                <ul className="uuid-history">
                  {history.map((raw, i) => {
                    const display = formatUuid(raw, formatOptions);
                    const histKey = `hist-${i}`;
                    return (
                      <li key={`${raw}-${i}`}>
                        <span className="uuid-history-val">{display}</span>
                        <button
                          type="button"
                          className={`uuid-row-copy${copiedTarget === histKey ? ' is-copied' : ''}`}
                          onClick={() =>
                            copyText(display, histKey, 'Previous UUID')
                          }
                        >
                          {copiedTarget === histKey ? 'Copied' : 'Copy'}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p
                  className="std-muted"
                  style={{ margin: 0, fontSize: '0.9375rem' }}
                >
                  Previous UUIDs from this session appear here when you generate
                  a new batch, styled with your active format options.
                </p>
              )}
            </section>

            <section className="sapp-card" aria-labelledby="uuid-specs-title">
              <h2 id="uuid-specs-title">Specifications</h2>
              <dl className="sapp-stats">
                <div>
                  <dt>Standard</dt>
                  <dd>RFC 4122 v4</dd>
                </div>
                <div>
                  <dt>Random bits</dt>
                  <dd>122</dd>
                </div>
                <div>
                  <dt>Output length</dt>
                  <dd>{charLength}</dd>
                </div>
              </dl>
              <div className="uuid-note">
                <FingerprintIcon weight="fill" size={18} aria-hidden="true" />
                <span>
                  Generated directly in your browser using the Web Crypto API.
                  Version 4 UUIDs carry 122 random bits, making accidental
                  collisions astronomically unlikely.
                </span>
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
}

export default UuidGeneratorPage;

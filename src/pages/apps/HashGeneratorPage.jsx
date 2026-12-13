import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CopySimpleIcon,
  CheckIcon,
  ShieldCheckIcon,
  UploadSimpleIcon,
  FileIcon,
  TrashIcon,
  CheckCircleIcon,
  WarningCircleIcon,
  TextTIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './HashGenerator.css';

const ALGORITHMS = [
  { key: 'sha1', algo: 'SHA-1', bits: 160, hexLength: 40, legacy: true },
  { key: 'sha256', algo: 'SHA-256', bits: 256, hexLength: 64, legacy: false },
  { key: 'sha384', algo: 'SHA-384', bits: 384, hexLength: 96, legacy: false },
  { key: 'sha512', algo: 'SHA-512', bits: 512, hexLength: 128, legacy: false },
];

const EMPTY_HASHES = {
  sha1: '',
  sha256: '',
  sha384: '',
  sha512: '',
};

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024)),
  );
  const val = bytes / 1024 ** idx;
  return `${val >= 100 || idx === 0 ? Math.round(val) : val.toFixed(1)} ${units[idx]}`;
}

function bufferToHex(buffer) {
  const bytes = new Uint8Array(buffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

async function computeAllDigests(arrayBuffer) {
  const results = await Promise.all(
    ALGORITHMS.map(async ({ key, algo }) => {
      const digest = await crypto.subtle.digest(algo, arrayBuffer);
      return [key, bufferToHex(digest)];
    }),
  );
  return Object.fromEntries(results);
}

function HashGeneratorPage() {
  const { addToast } = useToast();

  const [mode, setMode] = useState('text'); // 'text' | 'file'
  const [inputText, setInputText] = useState('');
  const [fileInfo, setFileInfo] = useState(null); // { name, size, type }
  const [hashes, setHashes] = useState(EMPTY_HASHES);
  const [isHashing, setIsHashing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [uppercase, setUppercase] = useState(false);
  const [expectedHash, setExpectedHash] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);

  const fileInputRef = useRef(null);
  const requestIdRef = useRef(0);

  const textByteLength = useMemo(
    () => new TextEncoder().encode(inputText).length,
    [inputText],
  );

  // Live hash computation for text mode
  useEffect(() => {
    if (mode !== 'text') return;

    const reqId = requestIdRef.current + 1;
    requestIdRef.current = reqId;

    if (!inputText) {
      setHashes(EMPTY_HASHES);
      setErrorMessage('');
      setIsHashing(false);
      return;
    }

    if (typeof crypto === 'undefined' || !crypto.subtle) {
      setErrorMessage(
        'Web Crypto Subtle API is unavailable in this browser context.',
      );
      return;
    }

    setIsHashing(true);
    setErrorMessage('');
    const data = new TextEncoder().encode(inputText);

    computeAllDigests(data)
      .then((next) => {
        if (requestIdRef.current === reqId) {
          setHashes(next);
          setIsHashing(false);
        }
      })
      .catch(() => {
        if (requestIdRef.current === reqId) {
          setErrorMessage('Failed to compute digests for the entered text.');
          setIsHashing(false);
        }
      });
  }, [inputText, mode]);

  const hashFile = useCallback(
    async (file) => {
      if (!file) return;
      if (typeof crypto === 'undefined' || !crypto.subtle) {
        setErrorMessage(
          'Web Crypto Subtle API is unavailable in this browser context.',
        );
        return;
      }

      const reqId = requestIdRef.current + 1;
      requestIdRef.current = reqId;

      setMode('file');
      setFileInfo({
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
      });
      setIsHashing(true);
      setErrorMessage('');

      try {
        const buffer = await file.arrayBuffer();
        const next = await computeAllDigests(buffer);
        if (requestIdRef.current === reqId) {
          setHashes(next);
          setIsHashing(false);
          addToast({
            title: 'File hashed',
            message: `Computed 4 digests for ${file.name}.`,
            duration: 2000,
          });
        }
      } catch (err) {
        if (requestIdRef.current === reqId) {
          setHashes(EMPTY_HASHES);
          setErrorMessage('Could not read or hash the selected file.');
          setIsHashing(false);
        }
      }
    },
    [addToast],
  );

  const handleModeSwitch = (nextMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setErrorMessage('');
    if (nextMode === 'file' && !fileInfo) {
      setHashes(EMPTY_HASHES);
    }
  };

  const clearFile = () => {
    requestIdRef.current += 1;
    setFileInfo(null);
    setHashes(EMPTY_HASHES);
    setErrorMessage('');
    setIsHashing(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      hashFile(droppedFile);
    }
  };

  const displayHashes = useMemo(() => {
    const out = {};
    ALGORITHMS.forEach(({ key }) => {
      const val = hashes[key];
      out[key] = val ? (uppercase ? val.toUpperCase() : val) : '';
    });
    return out;
  }, [hashes, uppercase]);

  const hasDigests = Boolean(displayHashes.sha256);

  const verification = useMemo(() => {
    const cleaned = expectedHash.trim().replace(/\s+/g, '').toLowerCase();
    if (!cleaned) {
      return { state: 'idle', matchedKey: null, matchedAlgo: null };
    }
    if (!hasDigests) {
      return { state: 'waiting', matchedKey: null, matchedAlgo: null };
    }

    const matched = ALGORITHMS.find(
      ({ key }) => hashes[key] && hashes[key] === cleaned,
    );
    if (matched) {
      return {
        state: 'match',
        matchedKey: matched.key,
        matchedAlgo: matched.algo,
      };
    }

    const guessedByLen = ALGORITHMS.find(
      ({ hexLength }) => hexLength === cleaned.length,
    );
    const isValidHex = /^[0-9a-f]+$/.test(cleaned);

    return {
      state: 'mismatch',
      matchedKey: null,
      matchedAlgo: null,
      hint: !isValidHex
        ? 'Input contains non-hex characters.'
        : guessedByLen
          ? `Length matches ${guessedByLen.algo} (${cleaned.length} hex chars), but the checksum differs.`
          : `Entered ${cleaned.length} hex chars (expected 40, 64, 96, or 128).`,
    };
  }, [expectedHash, hashes, hasDigests]);

  const markCopied = useCallback((key) => {
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((current) => (current === key ? null : current));
    }, 1800);
  }, []);

  const copyDigest = (text, key, label) => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      markCopied(key);
      addToast({
        title: 'Copied',
        message: `${label} copied to clipboard.`,
        duration: 1800,
      });
    });
  };

  const copyAllDigests = () => {
    if (!hasDigests) return;
    const summary = ALGORITHMS.map(
      ({ key, algo }) => `${algo}: ${displayHashes[key]}`,
    ).join('\n');
    copyDigest(summary, 'all', 'All 4 digests');
  };

  const activeBytes = mode === 'file' ? fileInfo?.size || 0 : textByteLength;

  return (
    <StudioSurface>
      <Seo
        title="Hash Engine | Fezcodex"
        description="Generate SHA-1, SHA-256, SHA-384, and SHA-512 cryptographic digests locally from text or files and verify checksums."
        keywords={[
          'Fezcodex',
          'hash generator',
          'SHA-1',
          'SHA-256',
          'SHA-384',
          'SHA-512',
          'checksum verifier',
          'cryptography',
          'hashing',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">SECURITY · CRYPTOGRAPHY</p>
            <h1 className="std-title">Hash generator</h1>
            <p className="std-intro">
              Compute SHA-1, SHA-256, SHA-384, and SHA-512 digests
              simultaneously from text or local files. Paste an expected
              checksum below to verify integrity without uploading anything.
            </p>
          </div>
        </header>

        <section
          className="sapp-stage std-flow hash-stage"
          aria-labelledby="hash-input-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="hash-input-title" className="sapp-sr">
            Input source
          </h2>

          <div className="hash-stage-top">
            <div className="sapp-tabs" role="group" aria-label="Input mode">
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={mode === 'text'}
                onClick={() => handleModeSwitch('text')}
              >
                <TextTIcon weight="bold" size={16} aria-hidden="true" />
                Text input
              </button>
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={mode === 'file'}
                onClick={() => handleModeSwitch('file')}
              >
                <UploadSimpleIcon weight="bold" size={16} aria-hidden="true" />
                File drop
              </button>
            </div>

            <div className="hash-stage-meta">
              <span className="sapp-chip sapp-chip-neutral">
                {formatBytes(activeBytes)}
              </span>
              <button
                type="button"
                className="sapp-pill"
                aria-pressed={uppercase}
                onClick={() => setUppercase((v) => !v)}
              >
                {uppercase ? 'UPPERCASE' : 'lowercase'}
              </button>
            </div>
          </div>

          <div
            className={`hash-input-shell${isDragging ? ' is-dragging' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {mode === 'text' ? (
              <>
                <label htmlFor="hash-source-text" className="sapp-sr">
                  Text to hash
                </label>
                <textarea
                  id="hash-source-text"
                  className="hash-textarea"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type or paste text to hash live — or drag and drop any file here..."
                />
                <div className="hash-input-bar">
                  <span>
                    {inputText.length} chars · UTF-8 ({formatBytes(textByteLength)})
                    {isHashing ? ' · Computing…' : ''}
                  </span>
                  <div className="hash-input-actions">
                    {!inputText && (
                      <button
                        type="button"
                        className="sapp-btn-sm"
                        onClick={() => setInputText('Hello, Fezcodex!')}
                      >
                        Try sample
                      </button>
                    )}
                    {inputText && (
                      <button
                        type="button"
                        className="sapp-btn-sm"
                        onClick={() => setInputText('')}
                      >
                        <TrashIcon weight="bold" size={14} aria-hidden="true" />
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="sapp-sr"
                  onChange={(e) => {
                    const selected = e.target.files?.[0];
                    if (selected) hashFile(selected);
                  }}
                />
                {fileInfo ? (
                  <div className="hash-file-row">
                    <div className="hash-file-info">
                      <span className="hash-file-icon" aria-hidden="true">
                        <FileIcon weight="fill" size={22} />
                      </span>
                      <div>
                        <p className="hash-file-name">{fileInfo.name}</p>
                        <p className="hash-file-meta">
                          {formatBytes(fileInfo.size)} ·{' '}
                          {isHashing ? 'Computing digests…' : 'Hashed locally'}
                        </p>
                      </div>
                    </div>
                    <div className="hash-input-actions">
                      <button
                        type="button"
                        className="sapp-btn-soft"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <UploadSimpleIcon
                          weight="bold"
                          size={15}
                          aria-hidden="true"
                        />
                        Choose another
                      </button>
                      <button
                        type="button"
                        className="sapp-btn-sm"
                        onClick={clearFile}
                      >
                        <TrashIcon weight="bold" size={14} aria-hidden="true" />
                        Clear
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    className={`hash-dropzone${isDragging ? ' is-dragging' : ''}`}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                  >
                    <span className="hash-drop-icon" aria-hidden="true">
                      <UploadSimpleIcon weight="bold" size={22} />
                    </span>
                    <p className="hash-drop-title">
                      Drop a file here, or click to browse
                    </p>
                    <p className="hash-drop-sub">
                      Files are read in memory using Web Crypto and never leave
                      your device.
                    </p>
                  </div>
                )}
              </>
            )}

            {errorMessage && (
              <div className="sapp-error" role="alert">
                {errorMessage}
              </div>
            )}
          </div>
        </section>

        <div className="sapp-grid">
          <section className="sapp-card" aria-labelledby="hash-digests-title">
            <div className="sapp-card-head">
              <h2 id="hash-digests-title">Digests</h2>
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={copyAllDigests}
                disabled={!hasDigests}
              >
                {copiedKey === 'all' ? (
                  <>
                    <CheckIcon weight="bold" size={14} aria-hidden="true" />
                    Copied all
                  </>
                ) : (
                  <>
                    <CopySimpleIcon
                      weight="bold"
                      size={14}
                      aria-hidden="true"
                    />
                    Copy all
                  </>
                )}
              </button>
            </div>

            <div className="hash-digest-list" aria-live="polite">
              {ALGORITHMS.map(({ key, algo, bits, legacy }) => {
                const value = displayHashes[key];
                const isMatch = verification.matchedKey === key;
                const isCopied = copiedKey === key;
                return (
                  <div
                    key={key}
                    className={`hash-digest-item${isMatch ? ' is-match' : ''}`}
                  >
                    <div className="hash-digest-head">
                      <div className="hash-digest-title">
                        <span>{algo}</span>
                        <span className="hash-digest-bits">{bits}-bit</span>
                        {legacy && (
                          <span className="sapp-chip sapp-chip-brass">
                            Legacy
                          </span>
                        )}
                        {isMatch && (
                          <span className="sapp-chip sapp-chip-sage">
                            <CheckCircleIcon
                              weight="fill"
                              size={14}
                              aria-hidden="true"
                            />
                            Verified match
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        className="sapp-btn-sm"
                        disabled={!value}
                        onClick={() => copyDigest(value, key, `${algo} digest`)}
                      >
                        {isCopied ? (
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
                    </div>

                    <p
                      className={`hash-digest-val${value ? '' : ' is-empty'}`}
                    >
                      {value || 'Waiting for text or file input…'}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="hash-verify-title">
              <div className="sapp-card-head">
                <h2 id="hash-verify-title">Verify checksum</h2>
                {expectedHash && (
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => setExpectedHash('')}
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="hash-verify-box">
                <label htmlFor="hash-verify-input" className="sapp-label">
                  Expected digest (case-insensitive)
                </label>
                <input
                  id="hash-verify-input"
                  type="text"
                  className="sapp-input is-mono"
                  value={expectedHash}
                  onChange={(e) => setExpectedHash(e.target.value)}
                  placeholder="Paste SHA-1, SHA-256, SHA-384, or SHA-512 hash…"
                  spellCheck={false}
                />

                {verification.state === 'match' && (
                  <div
                    className="hash-verify-status is-match"
                    role="status"
                    aria-live="polite"
                  >
                    <CheckCircleIcon
                      weight="fill"
                      size={18}
                      aria-hidden="true"
                    />
                    <span>
                      Exact match with <strong>{verification.matchedAlgo}</strong>
                      . The payload matches the expected checksum.
                    </span>
                  </div>
                )}

                {verification.state === 'mismatch' && (
                  <div
                    className="hash-verify-status is-mismatch"
                    role="status"
                    aria-live="polite"
                  >
                    <WarningCircleIcon
                      weight="fill"
                      size={18}
                      aria-hidden="true"
                    />
                    <span>
                      Does not match any computed digest. {verification.hint}
                    </span>
                  </div>
                )}

                {verification.state === 'waiting' && (
                  <div className="hash-verify-status is-idle">
                    <ShieldCheckIcon
                      weight="bold"
                      size={18}
                      aria-hidden="true"
                    />
                    <span>
                      Enter text or drop a file above to verify against this
                      checksum.
                    </span>
                  </div>
                )}

                {verification.state === 'idle' && (
                  <div className="hash-verify-status is-idle">
                    <ShieldCheckIcon
                      weight="bold"
                      size={18}
                      aria-hidden="true"
                    />
                    <span>
                      Paste a published checksum here to check it automatically
                      against all four algorithms.
                    </span>
                  </div>
                )}
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="hash-info-title">
              <h2 id="hash-info-title">Integrity notes</h2>
              <dl className="sapp-stats">
                <div>
                  <dt>Payload size</dt>
                  <dd>{formatBytes(activeBytes)}</dd>
                </div>
                <div>
                  <dt>Algorithms</dt>
                  <dd>4</dd>
                </div>
                <div>
                  <dt>Hex case</dt>
                  <dd>{uppercase ? 'UPPER' : 'lower'}</dd>
                </div>
              </dl>

              <button
                type="button"
                className="sapp-toggle"
                aria-pressed={uppercase}
                onClick={() => setUppercase((v) => !v)}
              >
                <span>Uppercase hexadecimal output</span>
                <span className="sapp-switch" aria-hidden="true" />
              </button>

              <div className="hash-note">
                <ShieldCheckIcon weight="fill" size={18} aria-hidden="true" />
                <span>
                  Computed locally via the browser’s{' '}
                  <code>crypto.subtle.digest</code> API. Prefer SHA-256 or
                  SHA-512 for security verification; SHA-1 is included for
                  legacy checksum compatibility.
                </span>
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
}

export default HashGeneratorPage;

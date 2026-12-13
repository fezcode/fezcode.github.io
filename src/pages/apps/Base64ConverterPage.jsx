import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowsLeftRightIcon,
  CopySimpleIcon,
  CheckIcon,
  TrashIcon,
  SparkleIcon,
  UploadSimpleIcon,
  DownloadSimpleIcon,
  FileIcon,
  ImageIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './Base64Converter.css';

const SAMPLE_TEXT =
  'Hello from Fezcodex! ✨ UTF-8 safe: café, naïve, 日本語, and symbols {a: 1+2/3}.';

function bytesToBase64(bytes, { urlSafe = false, stripPadding = false } = {}) {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, slice);
  }
  let encoded = btoa(binary);
  if (urlSafe) {
    encoded = encoded.replace(/\+/g, '-').replace(/\//g, '_');
  }
  if (stripPadding) {
    encoded = encoded.replace(/=+$/, '');
  }
  return encoded;
}

function encodeUtf8(text, options) {
  const bytes = new TextEncoder().encode(text);
  return {
    output: bytesToBase64(bytes, options),
    inputBytes: bytes.length,
  };
}

function decodeBase64(raw) {
  let cleaned = raw.trim();
  let mime = null;
  const dataUriMatch = cleaned.match(/^data:([^;]+);base64,(.*)$/is);
  if (dataUriMatch) {
    mime = dataUriMatch[1];
    cleaned = dataUriMatch[2];
  }
  cleaned = cleaned.replace(/\s+/g, '');
  if (!cleaned) {
    return { output: '', bytes: new Uint8Array(0), mime, isBinary: false };
  }
  cleaned = cleaned.replace(/-/g, '+').replace(/_/g, '/');
  const rem = cleaned.length % 4;
  if (rem === 1) {
    throw new Error(
      'Invalid Base64 length — encoded strings cannot have 1 trailing character.',
    );
  }
  if (rem > 0) {
    cleaned += '='.repeat(4 - rem);
  }
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) {
    throw new Error(
      'Input contains characters outside the standard or URL-safe Base64 alphabet.',
    );
  }
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { output: text, bytes, mime, isBinary: false };
  } catch {
    return {
      output: '',
      bytes,
      mime,
      isBinary: true,
    };
  }
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function Base64ConverterPage() {
  const [mode, setMode] = useState('encode'); // 'encode' | 'decode'
  const [inputText, setInputText] = useState('');
  const [urlSafe, setUrlSafe] = useState(false);
  const [stripPadding, setStripPadding] = useState(false);
  const [copiedTarget, setCopiedTarget] = useState(null);

  // File drop-to-Base64 state
  const [isDragging, setIsDragging] = useState(false);
  const [includeDataUri, setIncludeDataUri] = useState(true);
  const [fileState, setFileState] = useState(null);
  const fileInputRef = useRef(null);
  const copyTimerRef = useRef(null);

  const { addToast } = useToast();

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  useEffect(() => {
    const url = fileState?.previewUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [fileState?.previewUrl]);

  const result = useMemo(() => {
    if (!inputText) {
      return {
        output: '',
        error: null,
        inputBytes: 0,
        outputBytes: 0,
        isBinary: false,
        mime: null,
        decodedBytes: null,
      };
    }

    if (mode === 'encode') {
      try {
        const { output, inputBytes } = encodeUtf8(inputText, {
          urlSafe,
          stripPadding,
        });
        return {
          output,
          error: null,
          inputBytes,
          outputBytes: output.length,
          isBinary: false,
          mime: null,
          decodedBytes: null,
        };
      } catch (err) {
        return {
          output: '',
          error: err.message || 'Could not encode input text.',
          inputBytes: new TextEncoder().encode(inputText).length,
          outputBytes: 0,
          isBinary: false,
          mime: null,
          decodedBytes: null,
        };
      }
    }

    try {
      const { output, bytes, mime, isBinary } = decodeBase64(inputText);
      return {
        output,
        error: null,
        inputBytes: new TextEncoder().encode(inputText).length,
        outputBytes: bytes.length,
        isBinary,
        mime,
        decodedBytes: bytes,
      };
    } catch (err) {
      return {
        output: '',
        error: err.message || 'Input is not a valid Base64 string.',
        inputBytes: new TextEncoder().encode(inputText).length,
        outputBytes: 0,
        isBinary: false,
        mime: null,
        decodedBytes: null,
      };
    }
  }, [inputText, mode, urlSafe, stripPadding]);

  const decodedImageUrl = useMemo(() => {
    if (
      mode !== 'decode' ||
      !result.decodedBytes ||
      !result.mime ||
      !result.mime.startsWith('image/')
    ) {
      return null;
    }
    const blob = new Blob([result.decodedBytes], { type: result.mime });
    return URL.createObjectURL(blob);
  }, [mode, result.decodedBytes, result.mime]);

  useEffect(() => {
    return () => {
      if (decodedImageUrl) URL.revokeObjectURL(decodedImageUrl);
    };
  }, [decodedImageUrl]);

  const fileEncoded = useMemo(() => {
    if (!fileState) return '';
    const raw = bytesToBase64(fileState.bytes, {
      urlSafe: includeDataUri ? false : urlSafe,
      stripPadding: includeDataUri ? false : stripPadding,
    });
    if (includeDataUri) {
      return `data:${fileState.type};base64,${raw}`;
    }
    return raw;
  }, [fileState, includeDataUri, urlSafe, stripPadding]);

  const copyText = (text, targetKey, label) => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedTarget(targetKey);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedTarget(null), 1800);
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
    setMode((prev) => (prev === 'encode' ? 'decode' : 'encode'));
  };

  const handleSample = () => {
    if (mode === 'encode') {
      setInputText(SAMPLE_TEXT);
    } else {
      const { output } = encodeUtf8(SAMPLE_TEXT, { urlSafe, stripPadding });
      setInputText(output);
    }
  };

  const handleClear = () => {
    setInputText('');
  };

  const handleDownloadOutput = () => {
    if (!result.output && !result.decodedBytes) return;
    const blob =
      mode === 'decode' && result.isBinary && result.decodedBytes
        ? new Blob([result.decodedBytes], {
            type: result.mime || 'application/octet-stream',
          })
        : new Blob([result.output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download =
      mode === 'encode'
        ? 'encoded-base64.txt'
        : result.isBinary
          ? 'decoded-file.bin'
          : 'decoded-text.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileRead = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const bytes = new Uint8Array(reader.result);
      const isImage = file.type.startsWith('image/');
      const previewUrl = isImage ? URL.createObjectURL(file) : null;
      setFileState((prev) => {
        if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
        return {
          name: file.name,
          type: file.type || 'application/octet-stream',
          size: file.size,
          isImage,
          previewUrl,
          bytes,
        };
      });
      addToast({
        title: 'File encoded',
        message: `${file.name} (${formatBytes(file.size)}) converted to Base64.`,
        type: 'success',
        duration: 2400,
      });
    };
    reader.onerror = () => {
      addToast({
        title: 'Read failed',
        message: 'Could not read the selected file.',
        type: 'error',
      });
    };
    reader.readAsArrayBuffer(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) handleFileRead(dropped);
  };

  const handleClearFile = () => {
    if (fileState?.previewUrl) URL.revokeObjectURL(fileState.previewUrl);
    setFileState(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDownloadFileBase64 = () => {
    if (!fileEncoded || !fileState) return;
    const blob = new Blob([fileEncoded], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileState.name}.base64.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const sizeDeltaPct =
    result.inputBytes > 0 && !result.error
      ? Math.round(
          ((result.outputBytes - result.inputBytes) / result.inputBytes) * 100,
        )
      : null;

  const fileOverheadPct =
    fileState && fileState.size > 0
      ? Math.round(
          ((fileEncoded.length - fileState.size) / fileState.size) * 100,
        )
      : 0;

  return (
    <StudioSurface>
      <Seo
        title="Base64 | Fezcodex"
        description="Encode plain text or files into Base64 and decode strings back with full UTF-8 and URL-safe support."
        keywords={[
          'Fezcodex',
          'Base64 converter',
          'encode Base64',
          'decode Base64',
          'UTF-8 Base64',
          'URL-safe Base64',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">ENCODING · BINARY TO TEXT</p>
            <h1 className="std-title">Base64 converter</h1>
            <p className="std-intro">
              Encode and decode text with full UTF-8 support, switch to URL-safe
              output for tokens and links, or drop any file to convert it on the
              spot.
            </p>
          </div>
        </header>

        <section
          className="sapp-stage std-flow"
          aria-labelledby="b64-workbench-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="b64-workbench-title" className="sapp-sr">
            Base64 text workbench
          </h2>

          <div className="b64-toolbar">
            <div className="b64-toolbar-group">
              <div className="sapp-tabs" role="group" aria-label="Direction">
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={mode === 'encode'}
                  onClick={() => setMode('encode')}
                >
                  Encode
                </button>
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={mode === 'decode'}
                  onClick={() => setMode('decode')}
                >
                  Decode
                </button>
              </div>

              {mode === 'encode' && (
                <div className="b64-options-row">
                  <button
                    type="button"
                    className="b64-pill-glass"
                    aria-pressed={urlSafe}
                    onClick={() => setUrlSafe((v) => !v)}
                  >
                    URL-safe (- _)
                  </button>
                  <button
                    type="button"
                    className="b64-pill-glass"
                    aria-pressed={stripPadding}
                    onClick={() => setStripPadding((v) => !v)}
                  >
                    No padding (=)
                  </button>
                </div>
              )}
            </div>

            <div className="b64-toolbar-group">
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
                title="Swap output into input and flip direction"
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

          <div className="b64-stage-grid">
            <div className="sapp-glass b64-pane">
              <div className="b64-pane-head">
                <label htmlFor="b64-input" className="b64-pane-title">
                  {mode === 'encode' ? 'Plain text (UTF-8)' : 'Base64 input'}
                </label>
                <span className="b64-pane-meta">
                  {inputText.length.toLocaleString()} chars ·{' '}
                  {formatBytes(result.inputBytes)}
                </span>
              </div>
              <textarea
                id="b64-input"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="sapp-textarea is-mono b64-textarea"
                placeholder={
                  mode === 'encode'
                    ? 'Type or paste any text, JSON, emoji, or accented characters...'
                    : 'Paste standard, URL-safe, or data: URI Base64...'
                }
                spellCheck={false}
              />
            </div>

            <div className="sapp-glass b64-pane">
              <div className="b64-pane-head">
                <label htmlFor="b64-output" className="b64-pane-title">
                  {mode === 'encode' ? 'Base64 output' : 'Decoded text'}
                </label>
                <span className="b64-pane-meta">
                  {result.error
                    ? 'Invalid input'
                    : result.isBinary
                      ? `Binary · ${formatBytes(result.outputBytes)}`
                      : `${result.output.length.toLocaleString()} chars · ${formatBytes(result.outputBytes)}`}
                </span>
              </div>

              {result.error ? (
                <div className="sapp-error" role="alert">
                  <WarningCircleIcon
                    weight="bold"
                    size={16}
                    aria-hidden="true"
                    style={{
                      verticalAlign: '-3px',
                      marginRight: '6px',
                    }}
                  />
                  {result.error}
                </div>
              ) : null}

              {decodedImageUrl && (
                <div className="b64-decoded-img">
                  <img src={decodedImageUrl} alt="Decoded preview" />
                  <div>
                    <p className="b64-file-name">Decoded image preview</p>
                    <p className="b64-file-details">
                      <span>{result.mime}</span>
                      <span>·</span>
                      <span>{formatBytes(result.outputBytes)}</span>
                    </p>
                  </div>
                </div>
              )}

              <textarea
                id="b64-output"
                value={
                  result.isBinary
                    ? `Binary payload (${formatBytes(result.outputBytes)}${result.mime ? `, ${result.mime}` : ''}). Download the decoded bytes below.`
                    : result.output
                }
                readOnly
                className="sapp-textarea is-mono b64-textarea b64-textarea-out"
                placeholder="Converted output appears live as you type..."
                spellCheck={false}
              />

              <div className="b64-pane-foot">
                <span className="b64-pane-meta">
                  {mode === 'encode'
                    ? urlSafe
                      ? 'RFC 4648 URL-safe'
                      : 'RFC 4648 standard'
                    : result.mime
                      ? `Detected ${result.mime}`
                      : 'Accepts standard & URL-safe'}
                </span>
                <div className="b64-toolbar-group">
                  <button
                    type="button"
                    className="sapp-btn-soft"
                    onClick={handleDownloadOutput}
                    disabled={!result.output && !result.isBinary}
                  >
                    <DownloadSimpleIcon
                      weight="bold"
                      size={15}
                      aria-hidden="true"
                    />
                    Download
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-main"
                    onClick={() =>
                      copyText(
                        result.output,
                        'main',
                        mode === 'encode' ? 'Base64 output' : 'Decoded text',
                      )
                    }
                    disabled={!result.output || result.isBinary}
                  >
                    {copiedTarget === 'main' ? (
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
          </div>
        </section>

        <div className="sapp-grid b64-below">
          <section className="sapp-card" aria-labelledby="b64-file-title">
            <div className="sapp-card-head">
              <div>
                <h2 id="b64-file-title">File or image to Base64</h2>
              </div>
              {fileState && (
                <span className="sapp-chip sapp-chip-sage">
                  {formatBytes(fileState.size)} →{' '}
                  {formatBytes(fileEncoded.length)}
                </span>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              className="sapp-sr"
              aria-label="Choose a file to encode to Base64"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                if (picked) handleFileRead(picked);
              }}
            />

            <div
              role="button"
              tabIndex={0}
              className={`b64-dropzone${isDragging ? ' is-dragging' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <span className="b64-dropzone-icon" aria-hidden="true">
                <UploadSimpleIcon weight="bold" size={22} />
              </span>
              <p className="b64-dropzone-title">
                Drop any file or image here, or click to browse
              </p>
              <p className="b64-dropzone-sub">
                Converted locally in your browser — nothing is uploaded.
              </p>
            </div>

            {fileState && (
              <div className="b64-file-box">
                <div className="b64-file-summary">
                  {fileState.isImage && fileState.previewUrl ? (
                    <img
                      src={fileState.previewUrl}
                      alt={fileState.name}
                      className="b64-file-thumb"
                    />
                  ) : (
                    <span className="b64-file-icon-box" aria-hidden="true">
                      {fileState.isImage ? (
                        <ImageIcon weight="duotone" size={26} />
                      ) : (
                        <FileIcon weight="duotone" size={26} />
                      )}
                    </span>
                  )}

                  <div className="b64-file-meta">
                    <p className="b64-file-name" title={fileState.name}>
                      {fileState.name}
                    </p>
                    <p className="b64-file-details">
                      <span>{fileState.type}</span>
                      <span>·</span>
                      <span>Original {formatBytes(fileState.size)}</span>
                      <span>·</span>
                      <span>
                        Base64 {formatBytes(fileEncoded.length)} (
                        {fileOverheadPct >= 0
                          ? `+${fileOverheadPct}%`
                          : `${fileOverheadPct}%`}
                        )
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={handleClearFile}
                  >
                    <TrashIcon weight="bold" size={14} aria-hidden="true" />
                    Remove
                  </button>
                </div>

                <button
                  type="button"
                  className="sapp-toggle"
                  aria-pressed={includeDataUri}
                  onClick={() => setIncludeDataUri((v) => !v)}
                >
                  <span>Include data URI prefix (data:{fileState.type};base64,)</span>
                  <span className="sapp-switch" aria-hidden="true" />
                </button>

                <pre className="sapp-code b64-file-preview-code">
                  {fileEncoded.length > 600
                    ? `${fileEncoded.slice(0, 600)}…`
                    : fileEncoded}
                </pre>

                <div className="b64-toolbar-group">
                  <button
                    type="button"
                    className="sapp-btn-sage"
                    onClick={() =>
                      copyText(
                        fileEncoded,
                        'file',
                        includeDataUri ? 'Data URI' : 'File Base64',
                      )
                    }
                  >
                    {copiedTarget === 'file' ? (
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
                        {includeDataUri ? 'Copy data URI' : 'Copy Base64'}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="sapp-btn-soft"
                    onClick={handleDownloadFileBase64}
                  >
                    <DownloadSimpleIcon
                      weight="bold"
                      size={15}
                      aria-hidden="true"
                    />
                    Save .txt
                  </button>

                  <button
                    type="button"
                    className="sapp-btn-soft"
                    onClick={() => {
                      setMode('decode');
                      setInputText(fileEncoded);
                    }}
                  >
                    Inspect in decoder
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="sapp-card" aria-labelledby="b64-stats-title">
            <div className="sapp-card-head">
              <h2 id="b64-stats-title">Size & format</h2>
              <span
                className={`sapp-chip ${result.error ? 'sapp-chip-terra' : inputText ? 'sapp-chip-sage' : 'sapp-chip-neutral'}`}
              >
                {result.error ? 'Error' : inputText ? 'Ready' : 'Idle'}
              </span>
            </div>

            <dl className="sapp-stats">
              <div>
                <dt>Input size</dt>
                <dd>{formatBytes(result.inputBytes)}</dd>
              </div>
              <div>
                <dt>Output size</dt>
                <dd>{result.error ? '—' : formatBytes(result.outputBytes)}</dd>
              </div>
              <div>
                <dt>Size delta</dt>
                <dd>
                  {sizeDeltaPct === null
                    ? '—'
                    : `${sizeDeltaPct > 0 ? '+' : ''}${sizeDeltaPct}%`}
                </dd>
              </div>
            </dl>

            <ul className="b64-ref-list">
              <li>
                <span className="b64-ref-key">Character set</span>
                <span className="b64-ref-val">UTF-8 via TextEncoder</span>
              </li>
              <li>
                <span className="b64-ref-key">Standard alphabet</span>
                <span className="b64-ref-val">A–Z, a–z, 0–9, +, /</span>
              </li>
              <li>
                <span className="b64-ref-key">URL-safe alphabet</span>
                <span className="b64-ref-val">A–Z, a–z, 0–9, -, _</span>
              </li>
              <li>
                <span className="b64-ref-key">Expansion ratio</span>
                <span className="b64-ref-val">~4/3 (+33.3%)</span>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </StudioSurface>
  );
}

export default Base64ConverterPage;

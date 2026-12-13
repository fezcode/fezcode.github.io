import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CopySimpleIcon,
  CheckIcon,
  TrashIcon,
  ArrowsLeftRightIcon,
  SparkleIcon,
  CodeIcon,
  TextTIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './AsciiConverter.css';

const FORMATS = [
  {
    id: 'decimal',
    label: 'Decimal',
    short: 'Dec',
    base: 10,
    placeholder: '72 101 108 108 111',
  },
  {
    id: 'hex',
    label: 'Hexadecimal',
    short: 'Hex',
    base: 16,
    placeholder: '48 65 6C 6C 6F',
  },
  {
    id: 'binary',
    label: 'Binary',
    short: 'Bin',
    base: 2,
    placeholder: '01001000 01100101 01101100 01101100 01101111',
  },
  {
    id: 'octal',
    label: 'Octal',
    short: 'Oct',
    base: 8,
    placeholder: '110 145 154 154 157',
  },
];

const SEPARATORS = [
  { id: 'space', label: 'Space', value: ' ' },
  { id: 'comma', label: 'Comma', value: ', ' },
  { id: 'none', label: 'Compact', value: '' },
];

const SAMPLES = [
  { label: 'Hello, World!', value: 'Hello, World!' },
  { label: 'Fezcodex', value: 'Fezcodex' },
  { label: 'Symbols', value: 'A1! @#$ %^&' },
];

const CONTROL_NAMES = {
  0: ['NUL', 'Null'],
  7: ['BEL', 'Bell'],
  8: ['BS', 'Backspace'],
  9: ['TAB', 'Horizontal tab'],
  10: ['LF', 'Line feed'],
  11: ['VT', 'Vertical tab'],
  12: ['FF', 'Form feed'],
  13: ['CR', 'Carriage return'],
  27: ['ESC', 'Escape'],
  32: ['SPC', 'Space'],
  127: ['DEL', 'Delete'],
};

const MAX_PILLS_DEFAULT = 140;

function formatCode(code, formatId, hexPrefix = false) {
  switch (formatId) {
    case 'hex': {
      const width = code > 0xff ? 4 : 2;
      const hex = code.toString(16).toUpperCase().padStart(width, '0');
      return hexPrefix ? `0x${hex}` : hex;
    }
    case 'binary': {
      const bits = code > 0xff ? 16 : 8;
      return code.toString(2).padStart(bits, '0');
    }
    case 'octal':
      return code.toString(8).padStart(3, '0');
    case 'decimal':
    default:
      return String(code);
  }
}

function encodeText(text, formatId, sepValue, hexPrefix = false) {
  if (!text) return '';
  return [...text]
    .map((ch) => formatCode(ch.codePointAt(0), formatId, hexPrefix))
    .join(sepValue);
}

function decodeSequence(raw, formatId) {
  const trimmed = raw.trim();
  if (!trimmed) return { text: '', error: '' };

  let tokens;
  if (/[\s,;]+/.test(trimmed)) {
    tokens = trimmed.split(/[\s,;]+/).filter(Boolean);
  } else if (formatId === 'hex') {
    const clean = trimmed.replace(/^0x/i, '');
    if (clean.length % 2 !== 0 && clean.length > 2) {
      return {
        text: '',
        error: 'Compact hex needs pairs of digits (or separate with spaces).',
      };
    }
    tokens = clean.match(/.{1,2}/g) || [];
  } else if (formatId === 'binary') {
    if (trimmed.length > 8 && trimmed.length % 8 !== 0) {
      return {
        text: '',
        error: 'Compact binary needs 8-bit groups (or separate with spaces).',
      };
    }
    tokens = trimmed.match(/.{1,8}/g) || [];
  } else if (formatId === 'octal') {
    if (trimmed.length > 3 && trimmed.length % 3 !== 0) {
      return {
        text: '',
        error: 'Compact octal needs 3-digit groups (or separate with spaces).',
      };
    }
    tokens = trimmed.match(/.{1,3}/g) || [];
  } else {
    tokens = [trimmed];
  }

  const validators = {
    decimal: { re: /^\d+$/, base: 10, name: 'decimal' },
    hex: { re: /^(?:0x)?[0-9a-fA-F]+$/, base: 16, name: 'hexadecimal' },
    binary: { re: /^[01]+$/, base: 2, name: 'binary' },
    octal: { re: /^[0-7]+$/, base: 8, name: 'octal' },
  };
  const { re, base, name } = validators[formatId] || validators.decimal;

  const chars = [];
  for (const token of tokens) {
    if (!re.test(token)) {
      return {
        text: '',
        error: `"${token}" is not a valid ${name} code.`,
      };
    }
    const normalized = formatId === 'hex' ? token.replace(/^0x/i, '') : token;
    const code = parseInt(normalized, base);
    if (Number.isNaN(code) || code < 0 || code > 0x10ffff) {
      return {
        text: '',
        error: `"${token}" is outside the valid Unicode code point range.`,
      };
    }
    chars.push(String.fromCodePoint(code));
  }

  return { text: chars.join(''), error: '' };
}

function describeChar(ch, code) {
  if (CONTROL_NAMES[code]) {
    return {
      glyph: CONTROL_NAMES[code][0],
      label: CONTROL_NAMES[code][1],
      kind: 'control',
    };
  }
  if (code < 32) {
    return {
      glyph: `^${String.fromCharCode(code + 64)}`,
      label: `Control character (${code})`,
      kind: 'control',
    };
  }
  if (code > 127) {
    return {
      glyph: ch,
      label: `Unicode U+${code.toString(16).toUpperCase().padStart(4, '0')}`,
      kind: 'unicode',
    };
  }
  if (code >= 65 && code <= 90) {
    return { glyph: ch, label: `Uppercase letter "${ch}"`, kind: 'printable' };
  }
  if (code >= 97 && code <= 122) {
    return { glyph: ch, label: `Lowercase letter "${ch}"`, kind: 'printable' };
  }
  if (code >= 48 && code <= 57) {
    return { glyph: ch, label: `Digit "${ch}"`, kind: 'printable' };
  }
  return { glyph: ch, label: `Punctuation / symbol "${ch}"`, kind: 'printable' };
}

function AsciiConverterPage() {
  const [plainText, setPlainText] = useState('Hello, World!');
  const [activeFormat, setActiveFormat] = useState('decimal');
  const [separator, setSeparator] = useState('space');
  const [hexPrefix, setHexPrefix] = useState(false);
  const [encodedDraft, setEncodedDraft] = useState(null);
  const [decodeError, setDecodeError] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showAllPills, setShowAllPills] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  const { addToast } = useToast();
  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const sepObj =
    SEPARATORS.find((s) => s.id === separator) || SEPARATORS[0];
  const formatObj =
    FORMATS.find((f) => f.id === activeFormat) || FORMATS[0];

  const encodedValues = useMemo(
    () => ({
      decimal: encodeText(plainText, 'decimal', sepObj.value, false),
      hex: encodeText(plainText, 'hex', sepObj.value, hexPrefix),
      binary: encodeText(plainText, 'binary', sepObj.value, false),
      octal: encodeText(plainText, 'octal', sepObj.value, false),
    }),
    [plainText, sepObj.value, hexPrefix],
  );

  const displayedEncoded =
    encodedDraft !== null ? encodedDraft : encodedValues[activeFormat];

  const charItems = useMemo(() => {
    return [...plainText].map((ch, idx) => {
      const code = ch.codePointAt(0);
      const info = describeChar(ch, code);
      return {
        index: idx,
        char: ch,
        code,
        ...info,
        decimal: formatCode(code, 'decimal'),
        hex: formatCode(code, 'hex', hexPrefix),
        hexPlain: formatCode(code, 'hex', false),
        binary: formatCode(code, 'binary'),
        octal: formatCode(code, 'octal'),
        html: `&#${code};`,
      };
    });
  }, [plainText, hexPrefix]);

  const utf8Bytes = useMemo(
    () => new TextEncoder().encode(plainText).length,
    [plainText],
  );
  const nonAsciiCount = useMemo(
    () => charItems.filter((item) => item.code > 127).length,
    [charItems],
  );

  const activeChar =
    charItems.length > 0
      ? charItems[Math.min(selectedIndex, charItems.length - 1)]
      : null;

  const visiblePills = showAllPills
    ? charItems
    : charItems.slice(0, MAX_PILLS_DEFAULT);

  const handlePlainChange = (value) => {
    setPlainText(value);
    setEncodedDraft(null);
    setDecodeError('');
    setSelectedIndex(0);
  };

  const handleEncodedChange = (value) => {
    setEncodedDraft(value);
    const { text, error } = decodeSequence(value, activeFormat);
    if (error) {
      setDecodeError(error);
    } else {
      setDecodeError('');
      setPlainText(text);
      setSelectedIndex(0);
    }
  };

  const handleFormatChange = (nextFormat) => {
    setActiveFormat(nextFormat);
    setEncodedDraft(null);
    setDecodeError('');
  };

  const handleSeparatorChange = (nextSep) => {
    setSeparator(nextSep);
    setEncodedDraft(null);
    setDecodeError('');
  };

  const handleClear = () => {
    setPlainText('');
    setEncodedDraft(null);
    setDecodeError('');
    setSelectedIndex(0);
    setShowAllPills(false);
  };

  const handleCopy = (text, key, label) => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedKey(''), 1800);
      addToast({
        title: 'Copied',
        message: `${label} copied to clipboard.`,
        duration: 2000,
      });
    });
  };

  return (
    <StudioSurface>
      <Seo
        title="Binary / ASCII | Fezcodex"
        description="Convert text to decimal ASCII, hexadecimal, binary, or octal—and decode character sequences back into plain text."
        keywords={[
          'Fezcodex',
          'ASCII converter',
          'text to ASCII',
          'binary converter',
          'text to binary',
          'hex converter',
          'octal converter',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">CONVERTERS · CHARACTER ENCODING</p>
            <h1 className="std-title">ASCII &amp; binary converter</h1>
            <p className="std-intro">
              Translate plain text into decimal, hexadecimal, binary, or
              octal—or paste any encoded sequence to decode it back in real
              time.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => handlePlainChange('Hello, World!')}
            >
              <SparkleIcon weight="bold" size={16} aria-hidden="true" />
              Sample
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleClear}
              disabled={!plainText && !encodedDraft}
            >
              <TrashIcon weight="bold" size={16} aria-hidden="true" />
              Clear
            </button>
          </div>
        </header>

        <section
          className="sapp-stage std-flow"
          aria-labelledby="asc-stage-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="asc-stage-title" className="sapp-sr">
            Bidirectional ASCII encoder and decoder
          </h2>

          <div className="asc-toolbar">
            <div
              className="sapp-tabs"
              role="tablist"
              aria-label="Encoding format"
            >
              {FORMATS.map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  role="tab"
                  aria-selected={activeFormat === fmt.id}
                  className={`sapp-tab${activeFormat === fmt.id ? ' is-active' : ''}`}
                  onClick={() => handleFormatChange(fmt.id)}
                >
                  {fmt.label}
                </button>
              ))}
            </div>

            <div className="asc-options">
              {SEPARATORS.map((sep) => (
                <button
                  key={sep.id}
                  type="button"
                  className={`sapp-pill${separator === sep.id ? ' is-active' : ''}`}
                  aria-pressed={separator === sep.id}
                  onClick={() => handleSeparatorChange(sep.id)}
                >
                  {sep.label}
                </button>
              ))}
              {activeFormat === 'hex' && (
                <button
                  type="button"
                  className={`sapp-pill${hexPrefix ? ' is-active' : ''}`}
                  aria-pressed={hexPrefix}
                  onClick={() => {
                    setHexPrefix((v) => !v);
                    setEncodedDraft(null);
                  }}
                >
                  0x prefix
                </button>
              )}
            </div>
          </div>

          <div className="sapp-grid-even">
            <div className="sapp-glass asc-pane">
              <div className="asc-pane-head">
                <label htmlFor="asc-plain-input" className="asc-pane-title">
                  <TextTIcon weight="bold" size={16} aria-hidden="true" />
                  Plain text
                  <span className="asc-pane-sub">
                    · {charItems.length}{' '}
                    {charItems.length === 1 ? 'char' : 'chars'}
                  </span>
                </label>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={() => handleCopy(plainText, 'plain', 'Plain text')}
                  disabled={!plainText}
                >
                  {copiedKey === 'plain' ? (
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
              </div>
              <textarea
                id="asc-plain-input"
                value={plainText}
                onChange={(e) => handlePlainChange(e.target.value)}
                className="sapp-textarea is-mono asc-textarea"
                placeholder="Type or paste plain text here..."
                spellCheck={false}
              />
            </div>

            <div className="sapp-glass asc-pane">
              <div className="asc-pane-head">
                <label htmlFor="asc-encoded-input" className="asc-pane-title">
                  <CodeIcon weight="bold" size={16} aria-hidden="true" />
                  {formatObj.label}
                  <span className="asc-pane-sub">· Base {formatObj.base}</span>
                </label>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={() =>
                    handleCopy(
                      displayedEncoded,
                      'active-encoded',
                      `${formatObj.label} sequence`,
                    )
                  }
                  disabled={!displayedEncoded}
                >
                  {copiedKey === 'active-encoded' ? (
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
              </div>
              <textarea
                id="asc-encoded-input"
                value={displayedEncoded}
                onChange={(e) => handleEncodedChange(e.target.value)}
                className="sapp-textarea is-mono asc-textarea"
                placeholder={`Paste ${formatObj.label.toLowerCase()} codes, e.g. ${formatObj.placeholder}`}
                spellCheck={false}
              />
            </div>
          </div>

          {decodeError && (
            <div className="sapp-error" role="alert">
              <WarningCircleIcon
                weight="bold"
                size={16}
                aria-hidden="true"
                style={{ verticalAlign: '-2px', marginRight: 6 }}
              />
              {decodeError}
            </div>
          )}

          <div className="asc-direction-note">
            <span>
              <ArrowsLeftRightIcon
                weight="bold"
                size={14}
                aria-hidden="true"
                style={{ verticalAlign: '-2px', marginRight: 6 }}
              />
              Edit either box—typing plain text encodes immediately, and pasting
              codes decodes right back.
            </span>
            <div className="asc-presets">
              {SAMPLES.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  className="sapp-btn-glass"
                  style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                  onClick={() => handlePlainChange(sample.value)}
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="sapp-grid asc-section-gap">
          <section
            className="sapp-card"
            aria-labelledby="asc-breakdown-title"
          >
            <div className="sapp-card-head">
              <div>
                <h2 id="asc-breakdown-title">Character breakdown</h2>
              </div>
              <div className="asc-options">
                <span className="sapp-chip sapp-chip-neutral">
                  {charItems.length}{' '}
                  {charItems.length === 1 ? 'character' : 'characters'}
                </span>
                <span className="sapp-chip sapp-chip-sage">
                  {utf8Bytes} {utf8Bytes === 1 ? 'byte' : 'bytes'}
                </span>
                {nonAsciiCount > 0 && (
                  <span className="sapp-chip sapp-chip-brass">
                    {nonAsciiCount} non-ASCII
                  </span>
                )}
              </div>
            </div>

            {activeChar && (
              <div className="asc-inspector" aria-live="polite">
                <div className="asc-inspector-glyph" aria-hidden="true">
                  {activeChar.glyph}
                </div>
                <div className="asc-inspector-meta">
                  <span className="asc-inspector-name">{activeChar.label}</span>
                  <span className="asc-inspector-pos">
                    Position {activeChar.index + 1} ·{' '}
                    {activeChar.code <= 127 ? 'Standard ASCII' : 'Extended / Unicode'}
                  </span>
                </div>
                <div className="asc-inspector-codes">
                  {[
                    { k: 'Dec', v: activeChar.decimal },
                    { k: 'Hex', v: `0x${activeChar.hexPlain}` },
                    { k: 'Bin', v: activeChar.binary },
                    { k: 'Oct', v: activeChar.octal },
                    { k: 'HTML', v: activeChar.html },
                  ].map((entry) => (
                    <button
                      key={entry.k}
                      type="button"
                      className="asc-code-chip"
                      title={`Copy ${entry.k}: ${entry.v}`}
                      onClick={() =>
                        handleCopy(entry.v, `chip-${entry.k}`, `${entry.k} value`)
                      }
                    >
                      <span className="asc-code-chip-k">{entry.k}</span>
                      <span>{entry.v}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {charItems.length > 0 ? (
              <>
                <div
                  className="asc-pills-wrap"
                  role="listbox"
                  aria-label="Characters in text"
                >
                  {visiblePills.map((item) => {
                    const isSelected = activeChar?.index === item.index;
                    const kindClass =
                      item.kind === 'control'
                        ? ' is-control'
                        : item.kind === 'unicode'
                          ? ' is-unicode'
                          : '';
                    return (
                      <button
                        key={item.index}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`asc-char-pill${kindClass}${isSelected ? ' is-selected' : ''}`}
                        onClick={() => setSelectedIndex(item.index)}
                        title={`${item.label} — Dec ${item.decimal} / Hex 0x${item.hexPlain}`}
                      >
                        <span className="asc-char-glyph">{item.glyph}</span>
                        <span className="asc-char-code">
                          {item[activeFormat]}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {charItems.length > MAX_PILLS_DEFAULT && (
                  <div>
                    <button
                      type="button"
                      className="sapp-btn-soft"
                      onClick={() => setShowAllPills((v) => !v)}
                    >
                      {showAllPills
                        ? `Show first ${MAX_PILLS_DEFAULT} characters`
                        : `Show all ${charItems.length} characters`}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="asc-empty">
                Start typing or paste an encoded sequence above to inspect each
                character&apos;s ASCII code.
              </div>
            )}
          </section>

          <section className="sapp-card" aria-labelledby="asc-all-title">
            <div className="sapp-card-head">
              <h2 id="asc-all-title">All formats</h2>
              <span className="sapp-chip sapp-chip-neutral">Live sync</span>
            </div>

            <div className="asc-all-grid">
              {FORMATS.map((fmt) => {
                const value = encodedValues[fmt.id];
                const isCurrent = fmt.id === activeFormat;
                const copyId = `all-${fmt.id}`;
                return (
                  <div
                    key={fmt.id}
                    className={`asc-all-item${isCurrent ? ' is-active' : ''}`}
                  >
                    <div className="asc-all-head">
                      <div>
                        <span className="asc-all-label">{fmt.label}</span>
                        <span className="asc-all-base">Base {fmt.base}</span>
                      </div>
                      <button
                        type="button"
                        className="sapp-btn-sm"
                        onClick={() =>
                          handleCopy(value, copyId, `${fmt.label} output`)
                        }
                        disabled={!value}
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
                    <pre className="asc-all-code">
                      {value || (
                        <span className="asc-all-placeholder">
                          Waiting for input…
                        </span>
                      )}
                    </pre>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </StudioSurface>
  );
}

export default AsciiConverterPage;

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CopySimpleIcon,
  ArrowsClockwiseIcon,
  ShieldCheckIcon,
  CheckIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import './PasswordGenerator.css';

// ---------------------------------------------------------------------------
// Password Generator, Studio (Daylight) style: supports both unbiased CSPRNG
// random character keys (with ambiguous-character exclusion and guaranteed
// class inclusion) and Diceware-style memorable passphrases, paired with a
// live Shannon entropy meter and local session history.
// ---------------------------------------------------------------------------

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const NUMBERS = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{}|;:,.<>?';
const AMBIGUOUS = /[0O1lI]/g;

// 128 crisp, unambiguous, easy-to-type English words (7 bits per word)
const WORD_LIST = [
  'amber', 'anchor', 'apple', 'apron', 'arch', 'atlas', 'autumn', 'badge',
  'baker', 'bamboo', 'banner', 'basin', 'beacon', 'birch', 'bistro', 'bloom',
  'boulder', 'brass', 'breeze', 'bridge', 'brook', 'brush', 'cabin', 'cactus',
  'canvas', 'canyon', 'cedar', 'cello', 'chalk', 'cider', 'citrus', 'cliff',
  'clock', 'clover', 'cobalt', 'coffee', 'comet', 'compass', 'copper', 'coral',
  'cotton', 'crane', 'creek', 'crest', 'crown', 'crystal', 'cypress', 'daisy',
  'delta', 'drift', 'dune', 'echo', 'ember', 'fable', 'falcon', 'fern',
  'fiddle', 'field', 'finch', 'fjord', 'flint', 'flora', 'flute', 'forest',
  'fossil', 'fountain', 'frost', 'garden', 'garnet', 'glacier', 'glade', 'grain',
  'granite', 'grove', 'harbor', 'harvest', 'hazel', 'hearth', 'heron', 'hollow',
  'honey', 'horizon', 'indigo', 'island', 'ivory', 'jasper', 'juniper', 'kayak',
  'kelp', 'kettle', 'kestrel', 'lantern', 'larch', 'laurel', 'lemon', 'lichen',
  'linen', 'linden', 'locket', 'lotus', 'maple', 'marble', 'meadow', 'melon',
  'mesa', 'mint', 'mirror', 'moss', 'nectar', 'nickel', 'north', 'nutmeg',
  'oak', 'oasis', 'ochre', 'olive', 'opal', 'orchard', 'osprey', 'otter',
  'paper', 'pebble', 'pepper', 'petal', 'pine', 'plover', 'plume', 'prism',
];

const LENGTH_PRESETS = [12, 16, 24, 32];
const SEPARATORS = [
  { id: '-', label: 'Hyphen -' },
  { id: '.', label: 'Dot .' },
  { id: '_', label: 'Underscore _' },
  { id: ' ', label: 'Space' },
];

// Unbiased random integer in [0, max) using Web Crypto rejection sampling.
function secureRandomInt(max) {
  if (max <= 1) return 0;
  const range = 0xffffffff;
  const limit = range - (range % max);
  const buf = new Uint32Array(1);
  let val;
  do {
    window.crypto.getRandomValues(buf);
    val = buf[0];
  } while (val >= limit);
  return val % max;
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function strengthForBits(bits) {
  if (bits < 45) return { label: 'Weak', tone: 'terra', crack: 'Minutes to hours' };
  if (bits < 65) return { label: 'Fair', tone: 'brass', crack: 'Days to months' };
  if (bits < 95) return { label: 'Strong', tone: 'sage', crack: 'Centuries' };
  return { label: 'Very strong', tone: 'sage', crack: 'Millennia+' };
}

const PasswordGeneratorPage = () => {
  const { addToast } = useToast();

  const [mode, setMode] = useState('random'); // 'random' | 'passphrase'
  const [length, setLength] = useState(18);
  const [includeUppercase, setIncludeUppercase] = useState(true);
  const [includeLowercase, setIncludeLowercase] = useState(true);
  const [includeNumbers, setIncludeNumbers] = useState(true);
  const [includeSymbols, setIncludeSymbols] = useState(true);
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(false);

  // Passphrase options
  const [wordCount, setWordCount] = useState(4);
  const [separator, setSeparator] = useState('-');
  const [capitalizeWords, setCapitalizeWords] = useState(true);
  const [appendNumber, setAppendNumber] = useState(true);

  const [password, setPassword] = useState('');
  const [history, setHistory] = useState([]);
  const [copied, setCopied] = useState(false);

  const buildKey = useCallback(() => {
    if (mode === 'passphrase') {
      const words = Array.from({ length: wordCount }, () => {
        const w = WORD_LIST[secureRandomInt(WORD_LIST.length)];
        return capitalizeWords ? w.charAt(0).toUpperCase() + w.slice(1) : w;
      });
      if (appendNumber) {
        const idx = secureRandomInt(words.length);
        words[idx] = `${words[idx]}${secureRandomInt(90) + 10}`;
      }
      return words.join(separator);
    }

    const clean = (s) => (excludeAmbiguous ? s.replace(AMBIGUOUS, '') : s);
    const pools = [];
    if (includeUppercase) pools.push(clean(UPPER));
    if (includeLowercase) pools.push(clean(LOWER));
    if (includeNumbers) pools.push(clean(NUMBERS));
    if (includeSymbols) pools.push(clean(SYMBOLS));

    const validPools = pools.filter((p) => p.length > 0);
    if (validPools.length === 0) return '';

    const combined = validPools.join('');
    // Guarantee at least one character from every selected pool
    const chars = validPools
      .slice(0, length)
      .map((pool) => pool[secureRandomInt(pool.length)]);

    while (chars.length < length) {
      chars.push(combined[secureRandomInt(combined.length)]);
    }
    return shuffleArray(chars).join('');
  }, [
    mode,
    length,
    includeUppercase,
    includeLowercase,
    includeNumbers,
    includeSymbols,
    excludeAmbiguous,
    wordCount,
    separator,
    capitalizeWords,
    appendNumber,
  ]);

  const regenerate = useCallback(() => {
    const next = buildKey();
    setPassword((prev) => {
      if (prev && prev !== next) {
        setHistory((h) => [prev, ...h.filter((item) => item !== prev)].slice(0, 6));
      }
      return next;
    });
  }, [buildKey]);

  useEffect(() => {
    const next = buildKey();
    setPassword(next);
  }, [buildKey]);

  const copyValue = useCallback(
    (value, label = 'Key') => {
      if (!value) return;
      navigator.clipboard.writeText(value).then(() => {
        if (value === password) {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }
        addToast({
          title: 'Copied',
          message: `${label} copied to clipboard.`,
          duration: 2000,
        });
      });
    },
    [password, addToast],
  );

  // Keyboard shortcuts: Space regenerates, C copies.
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable
      )
        return;

      if (e.code === 'Space' || e.key === ' ') {
        if (tag === 'button' || tag === 'a') return;
        e.preventDefault();
        regenerate();
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        copyValue(password);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [regenerate, copyValue, password]);

  const entropyBits = useMemo(() => {
    if (!password) return 0;
    if (mode === 'passphrase') {
      const base = wordCount * Math.log2(WORD_LIST.length);
      return Math.round(base + (appendNumber ? Math.log2(90) : 0));
    }
    const clean = (s) => (excludeAmbiguous ? s.replace(AMBIGUOUS, '') : s);
    let poolSize = 0;
    if (includeUppercase) poolSize += clean(UPPER).length;
    if (includeLowercase) poolSize += clean(LOWER).length;
    if (includeNumbers) poolSize += clean(NUMBERS).length;
    if (includeSymbols) poolSize += clean(SYMBOLS).length;
    if (poolSize === 0) return 0;
    return Math.round(length * Math.log2(poolSize));
  }, [
    password,
    mode,
    wordCount,
    appendNumber,
    excludeAmbiguous,
    includeUppercase,
    includeLowercase,
    includeNumbers,
    includeSymbols,
    length,
  ]);

  const strength = strengthForBits(entropyBits);
  const meterPct = Math.min(100, Math.round((entropyBits / 128) * 100));

  const toggleClass = (current, setter) => {
    // Prevent turning off the last active character set
    const activeCount = [
      includeUppercase,
      includeLowercase,
      includeNumbers,
      includeSymbols,
    ].filter(Boolean).length;
    if (current && activeCount <= 1) return;
    setter(!current);
  };

  return (
    <StudioSurface>
      <Seo
        title="Password Generator | Fezcodex"
        description="Generate strong cryptographic passwords or memorable passphrases locally in your browser with live entropy analysis."
        keywords={[
          'Fezcodex',
          'password generator',
          'passphrase generator',
          'strong password',
          'security',
        ]}
      />
      <div className="std-page pw">
        <Link to="/apps" className="pw-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="pw-head">
          <p className="std-eyebrow">GENERATORS · SECURITY</p>
          <h1 className="std-title">Password generator</h1>
          <p className="std-intro">
            Build high-entropy passwords or easy-to-type passphrases using your
            browser’s cryptographic random generator. Nothing ever leaves this
            device.
          </p>
        </header>

        <section className="pw-stage std-flow" aria-labelledby="pw-stage-title">
          <StudioFlow />
          <StudioShapes />
          <h2 id="pw-stage-title" className="pw-sr">
            Generated password
          </h2>

          <div className="pw-stage-top">
            <div className="pw-tabs" role="group" aria-label="Generator mode">
              <button
                type="button"
                className="pw-tab"
                aria-pressed={mode === 'random'}
                onClick={() => setMode('random')}
              >
                Random key
              </button>
              <button
                type="button"
                className="pw-tab"
                aria-pressed={mode === 'passphrase'}
                onClick={() => setMode('passphrase')}
              >
                Passphrase
              </button>
            </div>

            <span className={`pw-chip pw-chip-${strength.tone}`}>
              <ShieldCheckIcon weight="fill" size={15} aria-hidden="true" />
              {strength.label} · {entropyBits} bits
            </span>
          </div>

          <div className="pw-display" aria-live="polite" aria-atomic="true">
            {password ? (
              <span>
                {password.split('').map((ch, i) => {
                  const isNum = /[0-9]/.test(ch);
                  const isSym = /[^A-Za-z0-9 ]/.test(ch);
                  return (
                    <span
                      key={i}
                      className={
                        isNum
                          ? 'pw-char-num'
                          : isSym
                            ? 'pw-char-sym'
                            : undefined
                      }
                    >
                      {ch}
                    </span>
                  );
                })}
              </span>
            ) : (
              'Select at least one character set'
            )}
          </div>

          <div className="pw-meter-row">
            <div className="pw-meter-wrap">
              <div className="pw-meter-track" aria-hidden="true">
                <div
                  className={`pw-meter-fill is-${strength.tone}`}
                  style={{ width: `${meterPct}%` }}
                />
              </div>
              <div className="pw-meter-meta">
                <span>Entropy: {entropyBits} bits</span>
                <span>Estimated resistance: {strength.crack}</span>
              </div>
            </div>

            <div className="pw-stage-actions">
              <button
                type="button"
                className="pw-btn-glass"
                onClick={regenerate}
              >
                <ArrowsClockwiseIcon
                  weight="bold"
                  size={18}
                  aria-hidden="true"
                />
                Regenerate
              </button>
              <button
                type="button"
                className="pw-btn-primary"
                onClick={() => copyValue(password)}
                disabled={!password}
              >
                {copied ? (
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
                    Copy key
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="pw-hints">
            <span>
              <kbd>Space</kbd> Regenerate · <kbd>C</kbd> Copy
            </span>
            <span className="pw-legend" aria-hidden="true">
              <span>
                <span
                  className="pw-legend-dot"
                  style={{ background: 'var(--std-fg)' }}
                />
                Letters
              </span>
              <span>
                <span
                  className="pw-legend-dot"
                  style={{ background: '#28543d' }}
                />
                Digits
              </span>
              <span>
                <span
                  className="pw-legend-dot"
                  style={{ background: 'var(--std-copper)' }}
                />
                Symbols
              </span>
            </span>
          </div>
        </section>

        <div className="pw-grid">
          <section className="pw-card" aria-labelledby="pw-options-title">
            <h2 id="pw-options-title">
              {mode === 'random' ? 'Character options' : 'Passphrase options'}
            </h2>

            {mode === 'random' ? (
              <>
                <div className="pw-slider-block">
                  <div className="pw-slider-head">
                    <label htmlFor="pw-length">Length</label>
                    <span className="pw-slider-num">{length}</span>
                  </div>
                  <input
                    id="pw-length"
                    type="range"
                    min="8"
                    max="64"
                    value={length}
                    onChange={(e) => setLength(Number(e.target.value))}
                    className="pw-range"
                  />
                  <div className="pw-presets">
                    {LENGTH_PRESETS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        className="pw-pill"
                        aria-pressed={length === n}
                        onClick={() => setLength(n)}
                      >
                        {n} chars
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pw-toggles-grid">
                  {[
                    {
                      id: 'upper',
                      title: 'Uppercase',
                      sub: 'A – Z',
                      checked: includeUppercase,
                      onToggle: () =>
                        toggleClass(includeUppercase, setIncludeUppercase),
                    },
                    {
                      id: 'lower',
                      title: 'Lowercase',
                      sub: 'a – z',
                      checked: includeLowercase,
                      onToggle: () =>
                        toggleClass(includeLowercase, setIncludeLowercase),
                    },
                    {
                      id: 'nums',
                      title: 'Numbers',
                      sub: '0 – 9',
                      checked: includeNumbers,
                      onToggle: () =>
                        toggleClass(includeNumbers, setIncludeNumbers),
                    },
                    {
                      id: 'syms',
                      title: 'Symbols',
                      sub: '! @ # $ % & *',
                      checked: includeSymbols,
                      onToggle: () =>
                        toggleClass(includeSymbols, setIncludeSymbols),
                    },
                    {
                      id: 'ambig',
                      title: 'Exclude look-alikes',
                      sub: 'Skip 0, O, l, 1, and I for easier reading',
                      checked: excludeAmbiguous,
                      full: true,
                      onToggle: () => setExcludeAmbiguous((v) => !v),
                    },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`pw-toggle${opt.full ? ' is-full' : ''}`}
                      aria-pressed={opt.checked}
                      onClick={opt.onToggle}
                    >
                      <span className="pw-toggle-text">
                        <span className="pw-toggle-title">{opt.title}</span>
                        <span className="pw-toggle-sub">{opt.sub}</span>
                      </span>
                      <span className="pw-switch" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="pw-slider-block">
                  <div className="pw-slider-head">
                    <label htmlFor="pw-words">Words</label>
                    <span className="pw-slider-num">{wordCount}</span>
                  </div>
                  <input
                    id="pw-words"
                    type="range"
                    min="3"
                    max="8"
                    value={wordCount}
                    onChange={(e) => setWordCount(Number(e.target.value))}
                    className="pw-range"
                  />
                </div>

                <div className="pw-slider-block">
                  <div className="pw-slider-head">
                    <label>Separator</label>
                  </div>
                  <div className="pw-presets">
                    {SEPARATORS.map((sep) => (
                      <button
                        key={sep.id}
                        type="button"
                        className="pw-pill"
                        aria-pressed={separator === sep.id}
                        onClick={() => setSeparator(sep.id)}
                      >
                        {sep.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pw-toggles-grid">
                  <button
                    type="button"
                    className="pw-toggle"
                    aria-pressed={capitalizeWords}
                    onClick={() => setCapitalizeWords((v) => !v)}
                  >
                    <span className="pw-toggle-text">
                      <span className="pw-toggle-title">Capitalize</span>
                      <span className="pw-toggle-sub">Title-case words</span>
                    </span>
                    <span className="pw-switch" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="pw-toggle"
                    aria-pressed={appendNumber}
                    onClick={() => setAppendNumber((v) => !v)}
                  >
                    <span className="pw-toggle-text">
                      <span className="pw-toggle-title">Add number</span>
                      <span className="pw-toggle-sub">Extra 2-digit salt</span>
                    </span>
                    <span className="pw-switch" aria-hidden="true" />
                  </button>
                </div>
              </>
            )}
          </section>

          <section className="pw-card" aria-labelledby="pw-history-title">
            <div className="pw-card-head">
              <h2 id="pw-history-title">Recent keys</h2>
              {history.length > 0 && (
                <button
                  type="button"
                  className="pw-pill"
                  onClick={() => setHistory([])}
                >
                  <TrashIcon weight="bold" size={13} aria-hidden="true" /> Clear
                </button>
              )}
            </div>

            {history.length > 0 ? (
              <ul className="pw-history">
                {history.map((item, i) => (
                  <li key={`${item}-${i}`}>
                    <span className="pw-history-val">{item}</span>
                    <button
                      type="button"
                      className="pw-history-copy"
                      onClick={() => copyValue(item, 'Previous key')}
                    >
                      Copy
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="std-muted" style={{ margin: 0, fontSize: '0.9375rem' }}>
                Regenerated keys from this session appear here in case you click
                past one you liked.
              </p>
            )}

            <div className="pw-note">
              <ShieldCheckIcon weight="fill" size={18} aria-hidden="true" />
              <span>
                Generated locally via <code>window.crypto.getRandomValues</code>{' '}
                with unbiased rejection sampling. Nothing is stored or sent over
                the network.
              </span>
            </div>
          </section>
        </div>
      </div>
    </StudioSurface>
  );
};

export default PasswordGeneratorPage;

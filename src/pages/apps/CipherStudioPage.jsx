import React, { useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CopySimpleIcon,
  CheckIcon,
  ArrowsLeftRightIcon,
  TrashIcon,
  LockKeyIcon,
  LockKeyOpenIcon,
  ChartBarIcon,
  KeyIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './CipherStudio.css';

// ---------------------------------------------------------------------------
// Cipher Studio, Studio (Daylight) style: Atbash, Caesar, and Vigenère
// substitution ciphers with live alphabet / shift preview, character
// frequency analysis, one-click input/output swap, and Caesar shift sweep.
// ---------------------------------------------------------------------------

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const CIPHERS = [
  {
    id: 'atbash',
    label: 'Atbash',
    summary: 'Mirrors the alphabet (A↔Z). Encoding and decoding are identical.',
  },
  {
    id: 'caesar',
    label: 'Caesar',
    summary: 'Shifts every letter forward or backward by a fixed offset.',
  },
  {
    id: 'vigenere',
    label: 'Vigenère',
    summary: 'Uses a repeating keyword to shift each letter by a different offset.',
  },
];

const SHIFT_PRESETS = [
  { label: 'Classic +3', value: 3 },
  { label: 'ROT13', value: 13 },
  { label: '+7', value: 7 },
  { label: '+19', value: 19 },
];

const SAMPLE_MESSAGES = [
  { label: 'Julius Caesar', text: 'Meet me at dawn by the river gate.' },
  { label: 'Pangram', text: 'The quick brown fox jumps over a lazy dog.' },
  { label: 'Field note', text: 'Signal received — switch frequency at noon.' },
];

function applyAtbash(text) {
  return text.replace(/[a-z]/gi, (char) => {
    const charCode = char.charCodeAt(0);
    const start = charCode <= 90 ? 65 : 97;
    return String.fromCharCode(start + (25 - (charCode - start)));
  });
}

function applyCaesar(text, s, decode = false) {
  const actualShift = decode ? (26 - (s % 26)) % 26 : s % 26;
  return text.replace(/[a-z]/gi, (char) => {
    const charCode = char.charCodeAt(0);
    const start = charCode <= 90 ? 65 : 97;
    return String.fromCharCode(
      start + ((charCode - start + actualShift) % 26),
    );
  });
}

function applyVigenere(text, k, decode = false) {
  let result = '';
  let j = 0;
  const cleanKey = k.toUpperCase().replace(/[^A-Z]/g, '');
  if (!cleanKey) return text;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (/[a-z]/i.test(char)) {
      const charCode = char.charCodeAt(0);
      const start = charCode <= 90 ? 65 : 97;
      const shiftVal = cleanKey.charCodeAt(j % cleanKey.length) - 65;
      const actualShift = decode ? (26 - shiftVal) % 26 : shiftVal;
      result += String.fromCharCode(
        start + ((charCode - start + actualShift) % 26),
      );
      j++;
    } else {
      result += char;
    }
  }
  return result;
}

function computeFrequencies(text) {
  const counts = {};
  let totalLetters = 0;
  for (const ch of text.toUpperCase()) {
    if (ch >= 'A' && ch <= 'Z') {
      counts[ch] = (counts[ch] || 0) + 1;
      totalLetters += 1;
    }
  }
  const entries = Object.entries(counts)
    .map(([letter, count]) => ({
      letter,
      count,
      pct: totalLetters ? (count / totalLetters) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count || a.letter.localeCompare(b.letter));

  return { entries, totalLetters };
}

const CipherStudioPage = () => {
  const { addToast } = useToast();

  const [inputText, setInputText] = useState(
    'Meet me at dawn by the river gate.',
  );
  const [activeCipher, setActiveCipher] = useState('caesar');
  const [shift, setShift] = useState(3);
  const [key, setKey] = useState('KEY');
  const [isEncoding, setIsEncoding] = useState(true);
  const [copied, setCopied] = useState(false);
  const [freqSource, setFreqSource] = useState('output'); // 'output' | 'input'
  const [showAllShifts, setShowAllShifts] = useState(false);

  const cleanKey = useMemo(
    () => key.toUpperCase().replace(/[^A-Z]/g, ''),
    [key],
  );

  const outputText = useMemo(() => {
    if (!inputText) return '';
    switch (activeCipher) {
      case 'caesar':
        return applyCaesar(inputText, shift, !isEncoding);
      case 'vigenere':
        return applyVigenere(inputText, key, !isEncoding);
      case 'atbash':
      default:
        return applyAtbash(inputText);
    }
  }, [inputText, activeCipher, shift, key, isEncoding]);

  const usedLetters = useMemo(() => {
    const set = new Set();
    for (const ch of inputText.toUpperCase()) {
      if (ch >= 'A' && ch <= 'Z') set.add(ch);
    }
    return set;
  }, [inputText]);

  const alphabetMap = useMemo(() => {
    return ALPHABET.map((letter) => {
      let mapped = letter;
      if (activeCipher === 'atbash') {
        mapped = applyAtbash(letter);
      } else if (activeCipher === 'caesar') {
        mapped = applyCaesar(letter, shift, !isEncoding);
      }
      return {
        inChar: letter,
        outChar: mapped,
        used: usedLetters.has(letter),
      };
    });
  }, [activeCipher, shift, isEncoding, usedLetters]);

  const vigenereTrace = useMemo(() => {
    if (activeCipher !== 'vigenere' || !cleanKey) return [];
    const steps = [];
    let j = 0;
    for (let i = 0; i < inputText.length && steps.length < 16; i++) {
      const ch = inputText[i];
      if (/[a-z]/i.test(ch)) {
        const keyChar = cleanKey[j % cleanKey.length];
        const outChar = applyVigenere(ch, keyChar, !isEncoding);
        steps.push({
          inChar: ch.toUpperCase(),
          keyChar,
          outChar: outChar.toUpperCase(),
        });
        j++;
      }
    }
    return steps;
  }, [activeCipher, cleanKey, inputText, isEncoding]);

  const allCaesarShifts = useMemo(() => {
    if (activeCipher !== 'caesar' || !showAllShifts || !inputText) return [];
    const sample = inputText.slice(0, 64);
    return Array.from({ length: 25 }, (_, idx) => {
      const s = idx + 1;
      return {
        shift: s,
        preview: applyCaesar(sample, s, !isEncoding),
      };
    });
  }, [activeCipher, showAllShifts, inputText, isEncoding]);

  const freqData = useMemo(
    () => computeFrequencies(freqSource === 'output' ? outputText : inputText),
    [freqSource, outputText, inputText],
  );

  const stats = useMemo(() => {
    const trimmed = inputText.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const letters = (inputText.match(/[a-z]/gi) || []).length;
    return {
      chars: inputText.length,
      letters,
      words,
    };
  }, [inputText]);

  const copyToClipboard = useCallback(() => {
    if (!outputText) return;
    navigator.clipboard.writeText(outputText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      addToast({
        title: 'Copied',
        message: 'Transformed message copied to clipboard.',
        duration: 2000,
      });
    });
  }, [outputText, addToast]);

  const handleSwap = useCallback(() => {
    if (!outputText) return;
    setInputText(outputText);
    if (activeCipher !== 'atbash') {
      setIsEncoding((prev) => !prev);
    }
    addToast({
      title: 'Swapped',
      message:
        activeCipher === 'atbash'
          ? 'Moved output into input.'
          : `Moved output into input and switched to ${isEncoding ? 'Decode' : 'Encode'}.`,
      duration: 2000,
    });
  }, [outputText, activeCipher, isEncoding, addToast]);

  const activeCipherMeta =
    CIPHERS.find((c) => c.id === activeCipher) || CIPHERS[0];

  const maxFreqCount = freqData.entries[0]?.count || 1;

  return (
    <StudioSurface>
      <Seo
        title="Cipher Studio | Fezcodex"
        description="Encode and decode messages using classic cryptographic algorithms like Atbash, Caesar, and Vigenère."
        keywords={[
          'Fezcodex',
          'cryptography',
          'cipher',
          'encryption',
          'decryption',
          'caesar cipher',
          'vigenere cipher',
          'atbash',
        ]}
      />
      <div className="std-page sapp cs">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">TEXT · CRYPTOGRAPHY</p>
            <h1 className="std-title">Cipher studio</h1>
            <p className="std-intro">
              Encode and decode messages with classic substitution ciphers,
              inspect live alphabet shifts, and study letter frequencies — all
              locally in your browser.
            </p>
          </div>
        </header>

        <section
          className="sapp-stage std-flow"
          aria-labelledby="cs-stage-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="cs-stage-title" className="sapp-sr">
            Cipher workspace
          </h2>

          <div className="cs-stage-top">
            <div className="sapp-tabs" role="group" aria-label="Cipher algorithm">
              {CIPHERS.map((cipher) => (
                <button
                  key={cipher.id}
                  type="button"
                  className="sapp-tab"
                  aria-pressed={activeCipher === cipher.id}
                  onClick={() => setActiveCipher(cipher.id)}
                >
                  {cipher.label}
                </button>
              ))}
            </div>

            <div className="sapp-tabs" role="group" aria-label="Direction">
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={isEncoding}
                onClick={() => setIsEncoding(true)}
              >
                <LockKeyIcon weight="bold" size={15} aria-hidden="true" />
                Encode
              </button>
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={!isEncoding}
                onClick={() => setIsEncoding(false)}
              >
                <LockKeyOpenIcon weight="bold" size={15} aria-hidden="true" />
                Decode
              </button>
            </div>
          </div>

          <div className="cs-controls-row">
            {activeCipher === 'caesar' && (
              <>
                <div className="cs-shift-control">
                  <div className="cs-shift-head">
                    <label htmlFor="cs-shift" className="cs-shift-label">
                      Shift
                    </label>
                    <span className="cs-shift-num">
                      {isEncoding ? `+${shift}` : `-${shift}`}
                    </span>
                  </div>
                  <div className="cs-shift-slider">
                    <input
                      id="cs-shift"
                      type="range"
                      min="1"
                      max="25"
                      value={shift}
                      onChange={(e) => setShift(Number(e.target.value))}
                      className="sapp-range"
                    />
                  </div>
                </div>
                <div className="cs-presets" role="group" aria-label="Shift presets">
                  {SHIFT_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      className="sapp-pill"
                      aria-pressed={shift === preset.value}
                      onClick={() => setShift(preset.value)}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            {activeCipher === 'vigenere' && (
              <div className="cs-key-control">
                <label htmlFor="cs-vig-key" className="cs-shift-label">
                  Keyword
                </label>
                <div className="cs-key-input-wrap">
                  <input
                    id="cs-vig-key"
                    type="text"
                    value={key}
                    onChange={(e) => setKey(e.target.value.toUpperCase())}
                    placeholder="Enter keyword..."
                    className="sapp-input is-mono cs-key-input"
                  />
                </div>
                {cleanKey ? (
                  <span className="sapp-chip sapp-chip-sage">
                    <KeyIcon weight="bold" size={14} aria-hidden="true" />
                    {cleanKey.length} active{' '}
                    {cleanKey.length === 1 ? 'letter' : 'letters'}
                  </span>
                ) : (
                  <span className="sapp-chip sapp-chip-terra">
                    Add A–Z letters to shift text
                  </span>
                )}
              </div>
            )}

            {activeCipher === 'atbash' && (
              <div className="cs-key-control">
                <span className="sapp-chip sapp-chip-sage">Reciprocal</span>
                <span className="cs-note" style={{ color: '#4a433c' }}>
                  {activeCipherMeta.summary}
                </span>
              </div>
            )}
          </div>

          <div className="cs-io-grid">
            <div className="cs-pane">
              <div className="cs-pane-head">
                <label htmlFor="cs-input" className="cs-pane-title">
                  {isEncoding ? 'Plaintext input' : 'Ciphertext input'}
                </label>
                <span className="sapp-chip sapp-chip-neutral">
                  {stats.chars} chars
                </span>
              </div>
              <textarea
                id="cs-input"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type or paste a message to transform..."
                className="sapp-textarea is-mono cs-textarea"
              />
            </div>

            <div className="cs-swap-col">
              <button
                type="button"
                className="cs-swap-btn"
                onClick={handleSwap}
                disabled={!outputText}
                title="Swap output into input and flip Encode/Decode"
                aria-label="Swap input and output"
              >
                <ArrowsLeftRightIcon weight="bold" size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="cs-pane cs-pane-output">
              <div className="cs-pane-head">
                <span className="cs-pane-title">
                  {isEncoding ? 'Encoded result' : 'Decoded result'}
                </span>
                <span className="sapp-chip sapp-chip-sage">
                  {activeCipherMeta.label}
                  {activeCipher === 'caesar'
                    ? ` · ${isEncoding ? '+' : '-'}${shift}`
                    : activeCipher === 'vigenere' && cleanKey
                      ? ` · ${cleanKey}`
                      : ''}
                </span>
              </div>
              <div
                className={`cs-output-box${outputText ? '' : ' is-empty'}`}
                aria-live="polite"
              >
                {outputText || 'Your transformed text will appear here.'}
              </div>
            </div>
          </div>

          <div className="cs-stage-foot">
            <div className="cs-samples">
              <span>Try a sample:</span>
              {SAMPLE_MESSAGES.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  className="sapp-btn-sm"
                  onClick={() => setInputText(sample.text)}
                >
                  <SparkleIcon weight="bold" size={12} aria-hidden="true" />
                  {sample.label}
                </button>
              ))}
            </div>

            <div className="cs-stage-actions">
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={() => setInputText('')}
                disabled={!inputText}
              >
                <TrashIcon weight="bold" size={16} aria-hidden="true" />
                Clear
              </button>
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={handleSwap}
                disabled={!outputText}
              >
                <ArrowsLeftRightIcon weight="bold" size={16} aria-hidden="true" />
                Swap
              </button>
              <button
                type="button"
                className="sapp-btn-main"
                onClick={copyToClipboard}
                disabled={!outputText}
              >
                {copied ? (
                  <>
                    <CheckIcon weight="bold" size={17} aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <CopySimpleIcon weight="bold" size={17} aria-hidden="true" />
                    Copy result
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        <div className="sapp-grid cs-lower">
          <section className="sapp-card" aria-labelledby="cs-preview-title">
            <div className="sapp-card-head">
              <h2 id="cs-preview-title">
                {activeCipher === 'vigenere'
                  ? 'Keyword shift preview'
                  : 'Alphabet shift preview'}
              </h2>
              {activeCipher === 'caesar' && (
                <button
                  type="button"
                  className="sapp-pill"
                  aria-pressed={showAllShifts}
                  onClick={() => setShowAllShifts((v) => !v)}
                >
                  {showAllShifts ? 'Hide all 25 shifts' : 'Test all 25 shifts'}
                </button>
              )}
            </div>

            {activeCipher !== 'vigenere' ? (
              <>
                <p className="cs-note">
                  Each input letter maps directly to the letter below it.
                  Highlighted tiles appear in your current message.
                </p>
                <div className="cs-alpha-grid" aria-label="Alphabet mapping">
                  {alphabetMap.map((item) => (
                    <div
                      key={item.inChar}
                      className={`cs-alpha-cell${item.used ? ' is-used' : ''}`}
                    >
                      <span className="cs-alpha-in">{item.inChar}</span>
                      <span className="cs-alpha-arrow" aria-hidden="true">
                        ↓
                      </span>
                      <span className="cs-alpha-out">{item.outChar}</span>
                    </div>
                  ))}
                </div>

                {activeCipher === 'caesar' && showAllShifts && (
                  <div className="sapp-stack" style={{ gap: '10px' }}>
                    <span className="sapp-label" style={{ marginBottom: 0 }}>
                      All 25 shifts (click any row to apply)
                    </span>
                    {allCaesarShifts.length > 0 ? (
                      <div className="cs-brute-list">
                        {allCaesarShifts.map((row) => (
                          <button
                            key={row.shift}
                            type="button"
                            className={`cs-brute-row${shift === row.shift ? ' is-active' : ''}`}
                            onClick={() => setShift(row.shift)}
                          >
                            <span className="cs-brute-shift">
                              {isEncoding ? `+${row.shift}` : `-${row.shift}`}
                            </span>
                            <span className="cs-brute-text">{row.preview}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="cs-note">
                        Enter a message above to preview every shift.
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <>
                <p className="cs-note">
                  The keyword repeats across every alphabetic character. Non-letter
                  characters are preserved untouched.
                </p>

                {cleanKey ? (
                  <>
                    <div className="cs-vig-pills">
                      {cleanKey.split('').map((ch, idx) => {
                        const offset = ch.charCodeAt(0) - 65;
                        return (
                          <span key={`${ch}-${idx}`} className="cs-vig-pill">
                            <strong>{ch}</strong>
                            <span>
                              {isEncoding ? `+${offset}` : `-${offset}`}
                            </span>
                          </span>
                        );
                      })}
                    </div>

                    {vigenereTrace.length > 0 && (
                      <div className="sapp-stack" style={{ gap: '8px' }}>
                        <span className="sapp-label" style={{ marginBottom: 0 }}>
                          First {vigenereTrace.length} letters aligned
                        </span>
                        <div className="cs-vig-trace">
                          {vigenereTrace.map((step, i) => (
                            <div key={i} className="cs-vig-step">
                              <span>{step.inChar}</span>
                              <span className="cs-vig-step-key">
                                {step.keyChar}
                              </span>
                              <span className="cs-vig-step-out">
                                {step.outChar}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="cs-note">
                    Enter at least one A–Z letter in the keyword field above to
                    inspect per-letter shifts.
                  </p>
                )}
              </>
            )}

            <p className="cs-note">
              Classic substitution ciphers are great for puzzles, learning, and
              playful notes, though they are not meant for real security.
            </p>
          </section>

          <section className="sapp-card" aria-labelledby="cs-freq-title">
            <div className="sapp-card-head">
              <h2 id="cs-freq-title">Letter frequency</h2>
              <div className="sapp-tabs" role="group" aria-label="Frequency source">
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={freqSource === 'output'}
                  onClick={() => setFreqSource('output')}
                >
                  Output
                </button>
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={freqSource === 'input'}
                  onClick={() => setFreqSource('input')}
                >
                  Input
                </button>
              </div>
            </div>

            <dl className="sapp-stats">
              <div>
                <dt>Characters</dt>
                <dd>{stats.chars}</dd>
              </div>
              <div>
                <dt>Letters</dt>
                <dd>{stats.letters}</dd>
              </div>
              <div>
                <dt>Words</dt>
                <dd>{stats.words}</dd>
              </div>
            </dl>

            {freqData.entries.length > 0 ? (
              <div className="cs-freq-list">
                {freqData.entries.slice(0, 10).map((item) => (
                  <div key={item.letter} className="cs-freq-row">
                    <span className="cs-freq-letter">{item.letter}</span>
                    <div className="cs-freq-track" aria-hidden="true">
                      <div
                        className="cs-freq-fill"
                        style={{
                          width: `${Math.max(6, (item.count / maxFreqCount) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="cs-freq-meta">
                      {item.count} · {item.pct.toFixed(0)}%
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="sapp-sunken" style={{ textAlign: 'center' }}>
                <ChartBarIcon
                  size={24}
                  style={{ color: 'var(--std-muted)', marginBottom: '6px' }}
                  aria-hidden="true"
                />
                <p className="cs-note">
                  Enter a message with letters A–Z to see live character
                  frequency bars.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </StudioSurface>
  );
};

export default CipherStudioPage;

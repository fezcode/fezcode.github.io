import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowsLeftRightIcon,
  CopySimpleIcon,
  CheckIcon,
  TrashIcon,
  TextAaIcon,
  TranslateIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './GokturkishConverter.css';

// Core Latin ↔ Old Turkic (Orkhon / Göktürk) transliteration map.
const latinToGokturkMap = {
  A: '𐰀',
  E: '𐰀',
  I: '𐰃',
  İ: '𐰃',
  O: '𐰆',
  U: '𐰆',
  Ö: '𐰇',
  Ü: '𐰇',
  B: '𐰉',
  C: '𐰲',
  Ç: '𐰲',
  D: '𐰑',
  F: '𐰯',
  G: '𐰍',
  Ğ: '𐰍',
  H: '𐰴',
  J: '𐰲',
  K: '𐰴',
  L: '𐰞',
  M: '𐰢',
  N: '𐰣',
  P: '𐰯',
  R: '𐰺',
  S: '𐰽',
  Ş: '𐱁',
  T: '𐱃',
  V: '𐰉',
  Y: '𐰖',
  Z: '𐰕',
  ' ': ':',
  '.': '',
  ',': '',
};

const gokturkToLatinMap = Object.entries(latinToGokturkMap).reduce(
  (acc, [key, value]) => {
    if (value && !acc[value] && key !== '.' && key !== ',') {
      acc[value] = key;
    }
    return acc;
  },
  {},
);
gokturkToLatinMap[':'] = ' ';

// Grouped rune chart entries for the interactive clickable picker.
const RUNE_CHART = [
  { rune: '𐰀', label: 'A / E', insertLatin: 'A', group: 'vowel' },
  { rune: '𐰃', label: 'I / İ', insertLatin: 'I', group: 'vowel' },
  { rune: '𐰆', label: 'O / U', insertLatin: 'O', group: 'vowel' },
  { rune: '𐰇', label: 'Ö / Ü', insertLatin: 'Ö', group: 'vowel' },
  { rune: '𐰉', label: 'B / V', insertLatin: 'B', group: 'consonant' },
  { rune: '𐰲', label: 'C / Ç / J', insertLatin: 'Ç', group: 'consonant' },
  { rune: '𐰑', label: 'D', insertLatin: 'D', group: 'consonant' },
  { rune: '𐰍', label: 'G / Ğ', insertLatin: 'G', group: 'consonant' },
  { rune: '𐰴', label: 'K / H', insertLatin: 'K', group: 'consonant' },
  { rune: '𐰞', label: 'L', insertLatin: 'L', group: 'consonant' },
  { rune: '𐰢', label: 'M', insertLatin: 'M', group: 'consonant' },
  { rune: '𐰣', label: 'N', insertLatin: 'N', group: 'consonant' },
  { rune: '𐰯', label: 'P / F', insertLatin: 'P', group: 'consonant' },
  { rune: '𐰺', label: 'R', insertLatin: 'R', group: 'consonant' },
  { rune: '𐰽', label: 'S', insertLatin: 'S', group: 'consonant' },
  { rune: '𐱁', label: 'Ş', insertLatin: 'Ş', group: 'consonant' },
  { rune: '𐱃', label: 'T', insertLatin: 'T', group: 'consonant' },
  { rune: '𐰖', label: 'Y', insertLatin: 'Y', group: 'consonant' },
  { rune: '𐰕', label: 'Z', insertLatin: 'Z', group: 'consonant' },
  { rune: ':', label: 'Divider', insertLatin: ' ', group: 'punctuation' },
];

const HISTORICAL_PHRASES = [
  {
    phrase: 'TENGRİ',
    gloss: 'Sky / Eternal Heaven',
  },
  {
    phrase: 'TÜRK BUDUN',
    gloss: 'The Turkic people',
  },
  {
    phrase: 'BİLGE KAĞAN',
    gloss: 'Bilge Khagan (8th c.)',
  },
  {
    phrase: 'KÜL TİGİN',
    gloss: 'Prince Kul Tigin',
  },
  {
    phrase: 'ÖTÜKEN YIŞ',
    gloss: 'Sacred Ötüken forest',
  },
  {
    phrase: 'ÜZE KÖK TENGRİ ASRA YAGIZ YER',
    gloss: 'Above, the blue sky; below, the dark earth',
  },
];

const FONT_SIZES = [
  { id: 'sm', label: 'S', size: '1.45rem' },
  { id: 'md', label: 'M', size: '2.15rem' },
  { id: 'lg', label: 'L', size: '3rem' },
  { id: 'xl', label: 'XL', size: '4rem' },
];

function convertLatinToGokturk(text, useWordDivider) {
  if (!text) return '';
  const upper = text.toLocaleUpperCase('tr-TR');
  return Array.from(upper)
    .map((char) => {
      if (char === ' ') return useWordDivider ? ':' : ' ';
      if (Object.prototype.hasOwnProperty.call(latinToGokturkMap, char)) {
        return latinToGokturkMap[char];
      }
      return char;
    })
    .join('');
}

function convertGokturkToLatin(text) {
  if (!text) return '';
  return Array.from(text)
    .map((char) => gokturkToLatinMap[char] ?? char)
    .join('');
}

function GokturkishConverterPage() {
  const [inputText, setInputText] = useState('TENGRİ');
  const [mode, setMode] = useState('toGokturk'); // 'toGokturk' | 'toLatin'
  const [fontSizeId, setFontSizeId] = useState('lg');
  const [rtlInscription, setRtlInscription] = useState(true);
  const [useWordDivider, setUseWordDivider] = useState(true);
  const [chartFilter, setChartFilter] = useState('all'); // 'all' | 'vowel' | 'consonant'
  const [copied, setCopied] = useState(false);

  const { addToast } = useToast();
  const textareaRef = useRef(null);
  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const outputText = useMemo(() => {
    if (mode === 'toGokturk') {
      return convertLatinToGokturk(inputText, useWordDivider);
    }
    return convertGokturkToLatin(inputText);
  }, [inputText, mode, useWordDivider]);

  const stats = useMemo(() => {
    const trimmed = inputText.trim();
    const words = trimmed ? trimmed.split(/[\s:]+/).filter(Boolean).length : 0;
    const inputChars = Array.from(inputText).length;
    const outputRunes = Array.from(outputText).filter(
      (ch) => ch !== ' ' && ch !== '\n',
    ).length;
    return { words, inputChars, outputRunes };
  }, [inputText, outputText]);

  const filteredRunes = useMemo(() => {
    if (chartFilter === 'all') return RUNE_CHART;
    return RUNE_CHART.filter((item) => item.group === chartFilter);
  }, [chartFilter]);

  const activeFontSize =
    FONT_SIZES.find((s) => s.id === fontSizeId)?.size || '3rem';

  const handleCopy = () => {
    if (!outputText) return;
    navigator.clipboard.writeText(outputText).then(() => {
      setCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
      addToast({
        title: 'Copied',
        message:
          mode === 'toGokturk'
            ? 'Göktürk inscription copied to clipboard.'
            : 'Latin transliteration copied to clipboard.',
        duration: 2000,
      });
    });
  };

  const handleSwap = () => {
    const nextMode = mode === 'toGokturk' ? 'toLatin' : 'toGokturk';
    setMode(nextMode);
    if (outputText) {
      setInputText(outputText);
    }
  };

  const handleClear = () => {
    setInputText('');
    textareaRef.current?.focus();
  };

  const handleSampleClick = (phrase) => {
    setMode('toGokturk');
    setInputText(phrase);
  };

  const handleInsertRune = (entry) => {
    const token = mode === 'toLatin' ? entry.rune : entry.insertLatin;
    const el = textareaRef.current;

    if (!el) {
      setInputText((prev) => prev + token);
      return;
    }

    const start = el.selectionStart ?? inputText.length;
    const end = el.selectionEnd ?? inputText.length;
    const nextValue = inputText.slice(0, start) + token + inputText.slice(end);
    setInputText(nextValue);

    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + token.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  return (
    <StudioSurface>
      <Seo
        title="Göktürk Converter | Fezcodex"
        description="Convert text between Latin and Göktürk (Orkhon) script with live runic preview, historical phrases, and an interactive rune chart."
        keywords={[
          'Fezcodex',
          'Göktürk converter',
          'Orkhon script',
          'Old Turkic',
          'Turkish converter',
        ]}
      />
      <div className="std-page sapp gok">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">LANGUAGE · OLD TURKIC SCRIPT</p>
            <h1 className="std-title">Göktürk converter</h1>
            <p className="std-intro">
              Transliterate between Latin text and the 8th-century Old Turkic
              (Orkhon) runic script. Type live, try classic monument phrases, or
              tap runes directly into your inscription.
            </p>
          </div>
          <div className="sapp-head-actions">
            <div className="sapp-tabs" role="group" aria-label="Conversion mode">
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={mode === 'toGokturk'}
                onClick={() => setMode('toGokturk')}
              >
                Latin → Göktürk
              </button>
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={mode === 'toLatin'}
                onClick={() => setMode('toLatin')}
              >
                Göktürk → Latin
              </button>
            </div>
          </div>
        </header>

        {/* Live Runic Output Stage */}
        <section
          className="sapp-stage std-flow gok-stage"
          aria-labelledby="gok-stage-title"
        >
          <StudioFlow />
          <StudioShapes />

          <div className="gok-stage-top">
            <div>
              <h2 id="gok-stage-title" className="sapp-sr">
                Live transliteration output
              </h2>
              <span className="sapp-chip sapp-chip-sage">
                <TranslateIcon weight="bold" size={14} aria-hidden="true" />
                {mode === 'toGokturk'
                  ? 'Live Orkhon script'
                  : 'Live Latin reading'}
              </span>
            </div>

            <div className="gok-stage-controls">
              <div className="gok-size-group" role="group" aria-label="Output font size">
                <span className="gok-size-label">
                  <TextAaIcon weight="bold" size={14} aria-hidden="true" />
                  Size
                </span>
                {FONT_SIZES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`gok-size-btn${fontSizeId === s.id ? ' is-active' : ''}`}
                    aria-pressed={fontSizeId === s.id}
                    onClick={() => setFontSizeId(s.id)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="gok-output-box" aria-live="polite">
            <p
              className={`gok-output-text${
                mode === 'toGokturk' && rtlInscription ? ' is-rtl' : ''
              }${!outputText ? ' is-empty' : ''}`}
              style={{ fontSize: activeFontSize }}
            >
              {outputText ||
                'Start typing below or pick a historical phrase to see the runes appear.'}
            </p>
          </div>

          <div className="gok-stage-foot">
            <span className="sapp-chip sapp-chip-neutral">
              {mode === 'toGokturk' && rtlInscription
                ? 'Reading right to left (traditional)'
                : 'Reading left to right'}
            </span>

            <div className="gok-actions">
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={handleSwap}
                disabled={!inputText && !outputText}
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
              <button
                type="button"
                className="sapp-btn-main"
                onClick={handleCopy}
                disabled={!outputText}
              >
                {copied ? (
                  <>
                    <CheckIcon weight="bold" size={16} aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <CopySimpleIcon weight="bold" size={16} aria-hidden="true" />
                    Copy output
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        <div className="sapp-grid">
          {/* Left column: Input, Options & Historical Samples */}
          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="gok-input-title">
              <div className="sapp-card-head">
                <h2 id="gok-input-title">
                  {mode === 'toGokturk' ? 'Latin text' : 'Göktürk runes'}
                </h2>
                <span className="sapp-chip sapp-chip-neutral">
                  {stats.inputChars}{' '}
                  {stats.inputChars === 1 ? 'character' : 'characters'}
                </span>
              </div>

              <div>
                <label htmlFor="gok-input" className="sapp-label">
                  {mode === 'toGokturk'
                    ? 'Enter Turkish or English text'
                    : 'Paste or tap Old Turkic runes'}
                </label>
                <textarea
                  id="gok-input"
                  ref={textareaRef}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="sapp-textarea gok-textarea"
                  placeholder={
                    mode === 'toGokturk'
                      ? 'Type a phrase, name, or inscription…'
                      : 'Paste 𐱃𐰀𐰣𐰍𐰺𐰃 or click runes from the chart…'
                  }
                />
              </div>

              <div className="gok-toggles">
                <button
                  type="button"
                  className="sapp-toggle"
                  aria-pressed={rtlInscription}
                  onClick={() => setRtlInscription((v) => !v)}
                >
                  <span>Right-to-left display</span>
                  <span className="sapp-switch" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  className="sapp-toggle"
                  aria-pressed={useWordDivider}
                  onClick={() => setUseWordDivider((v) => !v)}
                >
                  <span>Orkhon word divider (:)</span>
                  <span className="sapp-switch" aria-hidden="true" />
                </button>
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="gok-samples-title">
              <div className="sapp-card-head">
                <h2 id="gok-samples-title">Historical phrases</h2>
                <span className="sapp-chip sapp-chip-brass">
                  <SparkleIcon weight="fill" size={13} aria-hidden="true" />
                  Orkhon valley
                </span>
              </div>
              <p className="gok-note">
                Tap any inscription from the 8th-century Orkhon monuments to
                load it into the converter.
              </p>
              <div className="gok-samples">
                {HISTORICAL_PHRASES.map((item) => {
                  const isActive =
                    mode === 'toGokturk' &&
                    inputText.trim().toLocaleUpperCase('tr-TR') === item.phrase;
                  return (
                    <button
                      key={item.phrase}
                      type="button"
                      className={`gok-sample-btn${isActive ? ' is-active' : ''}`}
                      onClick={() => handleSampleClick(item.phrase)}
                    >
                      <span className="gok-sample-phrase">{item.phrase}</span>
                      <span className="gok-sample-gloss">{item.gloss}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right column: Interactive Rune Chart & Stats */}
          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="gok-chart-title">
              <div className="sapp-card-head">
                <h2 id="gok-chart-title">Rune chart</h2>
                <div className="sapp-tabs" role="group" aria-label="Filter runes">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'vowel', label: 'Vowels' },
                    { id: 'consonant', label: 'Consonants' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      className="sapp-tab"
                      aria-pressed={chartFilter === tab.id}
                      onClick={() => setChartFilter(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="gok-note">
                Click any tile to insert its{' '}
                {mode === 'toLatin' ? 'Old Turkic rune' : 'Latin letter'} at
                your cursor.
              </p>

              <div className="gok-rune-grid">
                {filteredRunes.map((entry) => (
                  <button
                    key={`${entry.rune}-${entry.label}`}
                    type="button"
                    className={`gok-rune-tile${entry.group === 'vowel' ? ' is-vowel' : ''}`}
                    onClick={() => handleInsertRune(entry)}
                    title={`Insert ${mode === 'toLatin' ? entry.rune : entry.insertLatin} (${entry.label})`}
                  >
                    <span className="gok-rune-glyph">{entry.rune}</span>
                    <span className="gok-rune-latin">{entry.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="gok-stats-title">
              <h2 id="gok-stats-title">Inscription summary</h2>
              <dl className="sapp-stats">
                <div>
                  <dt>Words</dt>
                  <dd>{stats.words}</dd>
                </div>
                <div>
                  <dt>Output glyphs</dt>
                  <dd>{stats.outputRunes}</dd>
                </div>
                <div>
                  <dt>Runes in chart</dt>
                  <dd>{RUNE_CHART.length - 1}</dd>
                </div>
              </dl>
              <p className="gok-note">
                Old Turkic was traditionally carved into stone from right to
                left, using a colon-like mark (:) to separate words. Several
                vowel pairs share a single rune based on front/back harmony.
              </p>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
}

export default GokturkishConverterPage;

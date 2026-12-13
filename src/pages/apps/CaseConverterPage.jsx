import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CopySimpleIcon,
  CheckIcon,
  TrashIcon,
  SparkleIcon,
  BroomIcon,
  ArrowUpLeftIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './CaseConverter.css';

const SAMPLES = [
  'Studio Daylight makes every small utility feel calm and clear.',
  'parseUserProfileResponse_v2',
  'primary button label\nsecondary card title\nmax retry count',
];

function splitIdentifierWords(line) {
  return line
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[^a-zA-Z0-9\u00C0-\u024F]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function mapLines(text, fn) {
  if (!text) return '';
  return text
    .split('\n')
    .map((line) => (line.trim() ? fn(line) : line))
    .join('\n');
}

function capitalize(word) {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

const CASE_FORMATS = [
  {
    id: 'camel',
    title: 'camelCase',
    pattern: 'lowerFirstThenCapitalized',
    group: 'code',
    transform: (text) =>
      mapLines(text, (line) => {
        const words = splitIdentifierWords(line);
        if (!words.length) return '';
        return (
          words[0].toLowerCase() +
          words
            .slice(1)
            .map(capitalize)
            .join('')
        );
      }),
  },
  {
    id: 'pascal',
    title: 'PascalCase',
    pattern: 'EveryWordCapitalized',
    group: 'code',
    transform: (text) =>
      mapLines(text, (line) =>
        splitIdentifierWords(line).map(capitalize).join(''),
      ),
  },
  {
    id: 'snake',
    title: 'snake_case',
    pattern: 'lowercase_with_underscores',
    group: 'code',
    transform: (text) =>
      mapLines(text, (line) =>
        splitIdentifierWords(line)
          .map((w) => w.toLowerCase())
          .join('_'),
      ),
  },
  {
    id: 'kebab',
    title: 'kebab-case',
    pattern: 'lowercase-with-hyphens',
    group: 'code',
    transform: (text) =>
      mapLines(text, (line) =>
        splitIdentifierWords(line)
          .map((w) => w.toLowerCase())
          .join('-'),
      ),
  },
  {
    id: 'constant',
    title: 'CONSTANT_CASE',
    pattern: 'UPPERCASE_WITH_UNDERSCORES',
    group: 'code',
    transform: (text) =>
      mapLines(text, (line) =>
        splitIdentifierWords(line)
          .map((w) => w.toUpperCase())
          .join('_'),
      ),
  },
  {
    id: 'dot',
    title: 'dot.case',
    pattern: 'lowercase.with.dots',
    group: 'code',
    transform: (text) =>
      mapLines(text, (line) =>
        splitIdentifierWords(line)
          .map((w) => w.toLowerCase())
          .join('.'),
      ),
  },
  {
    id: 'title',
    title: 'Title Case',
    pattern: 'Capitalize Every Word',
    group: 'prose',
    transform: (text) =>
      text
        .toLowerCase()
        .replace(
          /(^|[\s\-/(["'“‘])([a-z\u00C0-\u024F])/g,
          (_, sep, ch) => sep + ch.toUpperCase(),
        ),
  },
  {
    id: 'sentence',
    title: 'Sentence case',
    pattern: 'Capitalize the first word.',
    group: 'prose',
    transform: (text) =>
      text
        .toLowerCase()
        .replace(
          /(^\s*|[.!?]\s+|\n\s*)([a-z\u00C0-\u024F])/g,
          (_, prefix, ch) => prefix + ch.toUpperCase(),
        ),
  },
  {
    id: 'upper',
    title: 'UPPERCASE',
    pattern: 'ALL CHARACTERS CAPITALIZED',
    group: 'prose',
    transform: (text) => text.toUpperCase(),
  },
  {
    id: 'lower',
    title: 'lowercase',
    pattern: 'all characters lowercase',
    group: 'prose',
    transform: (text) => text.toLowerCase(),
  },
  {
    id: 'alternating',
    title: 'aLtErNaTiNg cAsE',
    pattern: 'aLtErNaTiNg lEtTeR CaSe',
    group: 'prose',
    transform: (text) => {
      let idx = 0;
      return Array.from(text, (ch) => {
        if (/[a-zA-Z\u00C0-\u024F]/.test(ch)) {
          const next = idx % 2 === 0 ? ch.toLowerCase() : ch.toUpperCase();
          idx += 1;
          return next;
        }
        return ch;
      }).join('');
    },
  },
  {
    id: 'train',
    title: 'Train-Case',
    pattern: 'Capitalized-With-Hyphens',
    group: 'prose',
    transform: (text) =>
      mapLines(text, (line) =>
        splitIdentifierWords(line).map(capitalize).join('-'),
      ),
  },
];

function CaseConverterPage() {
  const [inputText, setInputText] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'code' | 'prose'
  const [sampleIdx, setSampleIdx] = useState(0);
  const [copiedId, setCopiedId] = useState(null);

  const copyTimerRef = useRef(null);
  const { addToast } = useToast();

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const stats = useMemo(() => {
    const trimmed = inputText.trim();
    const chars = inputText.length;
    const charsNoSpaces = inputText.replace(/\s/g, '').length;
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const lines = inputText ? inputText.split('\n').length : 0;
    return { chars, charsNoSpaces, words, lines };
  }, [inputText]);

  const conversions = useMemo(() => {
    return CASE_FORMATS.map((fmt) => ({
      ...fmt,
      value: inputText ? fmt.transform(inputText) : '',
    }));
  }, [inputText]);

  const visibleConversions = useMemo(() => {
    if (filter === 'all') return conversions;
    return conversions.filter((item) => item.group === filter);
  }, [conversions, filter]);

  const copyValue = (text, id, label) => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedId(null), 1600);
      addToast({
        title: 'Copied',
        message: `${label} copied to clipboard.`,
        duration: 1800,
      });
    });
  };

  const handleSample = () => {
    setInputText(SAMPLES[sampleIdx % SAMPLES.length]);
    setSampleIdx((i) => i + 1);
  };

  const handleTrim = () => {
    if (!inputText) return;
    const cleaned = inputText
      .split('\n')
      .map((line) => line.trim().replace(/\s+/g, ' '))
      .join('\n')
      .trim();
    setInputText(cleaned);
  };

  const handleCopyAll = () => {
    if (!inputText) return;
    const bundle = visibleConversions
      .map((c) => `${c.title}: ${c.value}`)
      .join('\n');
    copyValue(bundle, 'all', 'All case formats');
  };

  return (
    <StudioSurface>
      <Seo
        title="Case Converter | Fezcodex"
        description="Convert text into camelCase, snake_case, kebab-case, PascalCase, Title Case, CONSTANT_CASE, Sentence case, and more."
        keywords={[
          'Fezcodex',
          'case converter',
          'uppercase',
          'lowercase',
          'camelcase',
          'snake_case',
          'kebab-case',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">TEXT · CASE TRANSFORMS</p>
            <h1 className="std-title">Case converter</h1>
            <p className="std-intro">
              Type or paste any phrase, heading, or code identifier to see
              twelve case formats update live, with one-click copy on every
              card.
            </p>
          </div>
        </header>

        <section
          className="sapp-stage std-flow"
          aria-labelledby="cc-input-title"
        >
          <StudioFlow />
          <StudioShapes />

          <div className="cc-stage-head">
            <label
              id="cc-input-title"
              htmlFor="cc-input"
              className="std-rulehead"
            >
              Source text
            </label>
            <div className="cc-actions">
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
                onClick={handleTrim}
                disabled={!inputText}
                title="Collapse extra spaces and trim lines"
              >
                <BroomIcon weight="bold" size={16} aria-hidden="true" />
                Clean spaces
              </button>
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={() => setInputText('')}
                disabled={!inputText}
              >
                <TrashIcon weight="bold" size={16} aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>

          <div className="sapp-glass cc-input-wrap">
            <textarea
              id="cc-input"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="sapp-textarea cc-textarea"
              placeholder="Type a sentence, paste camelCase or snake_case, or enter multiple lines..."
            />

            <div className="cc-metrics" aria-live="polite">
              <span className="cc-metric-pill">
                <strong>{stats.words.toLocaleString()}</strong>{' '}
                {stats.words === 1 ? 'word' : 'words'}
              </span>
              <span className="cc-metric-pill">
                <strong>{stats.chars.toLocaleString()}</strong>{' '}
                {stats.chars === 1 ? 'character' : 'characters'}
              </span>
              <span className="cc-metric-pill">
                <strong>{stats.charsNoSpaces.toLocaleString()}</strong> without
                spaces
              </span>
              <span className="cc-metric-pill">
                <strong>{stats.lines.toLocaleString()}</strong>{' '}
                {stats.lines === 1 ? 'line' : 'lines'}
              </span>
            </div>
          </div>
        </section>

        <div className="sapp-bar cc-filter-bar">
          <div className="sapp-tabs" role="group" aria-label="Case category">
            <button
              type="button"
              className="sapp-tab"
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
            >
              All ({CASE_FORMATS.length})
            </button>
            <button
              type="button"
              className="sapp-tab"
              aria-pressed={filter === 'code'}
              onClick={() => setFilter('code')}
            >
              Code (6)
            </button>
            <button
              type="button"
              className="sapp-tab"
              aria-pressed={filter === 'prose'}
              onClick={() => setFilter('prose')}
            >
              Prose (6)
            </button>
          </div>

          <button
            type="button"
            className="sapp-btn-soft"
            onClick={handleCopyAll}
            disabled={!inputText}
          >
            {copiedId === 'all' ? (
              <>
                <CheckIcon weight="bold" size={15} aria-hidden="true" />
                Copied all
              </>
            ) : (
              <>
                <CopySimpleIcon weight="bold" size={15} aria-hidden="true" />
                Copy all visible
              </>
            )}
          </button>
        </div>

        <section className="cc-grid" aria-label="Converted case formats">
          {visibleConversions.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <article
                key={item.id}
                className={`sapp-card cc-card${isCopied ? ' is-copied' : ''}`}
              >
                <div className="cc-card-top">
                  <div>
                    <h2 className="cc-card-title">{item.title}</h2>
                    <p className="cc-card-desc">{item.pattern}</p>
                  </div>
                  <span className="cc-card-tag">
                    {item.group === 'code' ? 'Code' : 'Prose'}
                  </span>
                </div>

                <pre className={`cc-preview${item.value ? '' : ' is-empty'}`}>
                  {item.value || 'Waiting for text…'}
                </pre>

                <div className="cc-card-foot">
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    disabled={!item.value}
                    onClick={() => setInputText(item.value)}
                    title={`Use ${item.title} result as new input`}
                  >
                    <ArrowUpLeftIcon
                      weight="bold"
                      size={13}
                      aria-hidden="true"
                    />
                    Use as input
                  </button>

                  <button
                    type="button"
                    className={`cc-copy-btn${isCopied ? ' is-copied' : ''}`}
                    disabled={!item.value}
                    onClick={() => copyValue(item.value, item.id, item.title)}
                  >
                    {isCopied ? (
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
              </article>
            );
          })}
        </section>
      </div>
    </StudioSurface>
  );
}

export default CaseConverterPage;

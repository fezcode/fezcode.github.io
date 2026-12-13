import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  CopySimpleIcon,
  CheckIcon,
  CodeIcon,
  TextAlignLeftIcon,
  ListBulletsIcon,
  QuotesIcon,
  TextAaIcon,
  DownloadSimpleIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import { useToast } from '../../hooks/useToast';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './LoremIpsumGenerator.css';

const LOREM_WORDS = [
  'lorem',
  'ipsum',
  'dolor',
  'sit',
  'amet',
  'consectetur',
  'adipiscing',
  'elit',
  'sed',
  'do',
  'eiusmod',
  'tempor',
  'incididunt',
  'ut',
  'labore',
  'et',
  'dolore',
  'magna',
  'aliqua',
  'ut',
  'enim',
  'ad',
  'minim',
  'veniam',
  'quis',
  'nostrud',
  'exercitation',
  'ullamco',
  'laboris',
  'nisi',
  'ut',
  'aliquip',
  'ex',
  'ea',
  'commodo',
  'consequat',
  'duis',
  'aute',
  'irure',
  'dolor',
  'in',
  'reprehenderit',
  'in',
  'voluptate',
  'velit',
  'esse',
  'cillum',
  'dolore',
  'eu',
  'fugiat',
  'nulla',
  'pariatur',
  'excepteur',
  'sint',
  'occaecat',
  'cupidatat',
  'non',
  'proident',
  'sunt',
  'in',
  'culpa',
  'qui',
  'officia',
  'deserunt',
  'mollit',
  'anim',
  'id',
  'est',
  'laborum',
];

const CLASSIC_OPENING =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';

const MODES = [
  {
    id: 'paragraphs',
    label: 'Paragraphs',
    unit: 'paragraphs',
    min: 1,
    max: 20,
    defaultCount: 3,
    presets: [1, 3, 5, 10],
    icon: TextAlignLeftIcon,
  },
  {
    id: 'sentences',
    label: 'Sentences',
    unit: 'sentences',
    min: 1,
    max: 30,
    defaultCount: 5,
    presets: [3, 5, 10, 15],
    icon: QuotesIcon,
  },
  {
    id: 'words',
    label: 'Words',
    unit: 'words',
    min: 5,
    max: 300,
    defaultCount: 60,
    presets: [25, 60, 120, 200],
    icon: TextAaIcon,
  },
  {
    id: 'list',
    label: 'List',
    unit: 'items',
    min: 1,
    max: 20,
    defaultCount: 5,
    presets: [3, 5, 8, 12],
    icon: ListBulletsIcon,
  },
];

const CADENCE_OPTIONS = [
  { id: 'short', label: 'Short', wordsRange: [5, 9], sentencesRange: [2, 4] },
  { id: 'medium', label: 'Medium', wordsRange: [8, 15], sentencesRange: [3, 6] },
  { id: 'long', label: 'Long', wordsRange: [13, 22], sentencesRange: [5, 8] },
];

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomWord() {
  return LOREM_WORDS[Math.floor(Math.random() * LOREM_WORDS.length)];
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function buildSentence(minWords, maxWords) {
  const count = randInt(minWords, maxWords);
  const words = [];
  for (let i = 0; i < count; i++) {
    words.push(randomWord());
  }
  // Occasionally add a natural mid-sentence comma for longer sentences
  if (count >= 10 && Math.random() > 0.45) {
    const commaIdx = randInt(3, count - 4);
    words[commaIdx] = `${words[commaIdx]},`;
  }
  return `${capitalize(words.join(' '))}.`;
}

const LoremIpsumGeneratorPage = () => {
  const { addToast } = useToast();

  const [mode, setMode] = useState('paragraphs');
  const [count, setCount] = useState(3);
  const [cadence, setCadence] = useState('medium');
  const [startWithLorem, setStartWithLorem] = useState(true);
  const [viewFormat, setViewFormat] = useState('plain'); // 'plain' | 'html'
  const [blocks, setBlocks] = useState([]);
  const [copiedKey, setCopiedKey] = useState(null);

  const activeMode = useMemo(
    () => MODES.find((m) => m.id === mode) || MODES[0],
    [mode],
  );

  const handleModeChange = (nextModeId) => {
    const nextMode = MODES.find((m) => m.id === nextModeId);
    if (!nextMode) return;
    setMode(nextModeId);
    setCount(nextMode.defaultCount);
  };

  const generate = useCallback(() => {
    const cadenceCfg =
      CADENCE_OPTIONS.find((c) => c.id === cadence) || CADENCE_OPTIONS[1];
    const [wMin, wMax] = cadenceCfg.wordsRange;
    const [sMin, sMax] = cadenceCfg.sentencesRange;

    if (mode === 'paragraphs') {
      const next = [];
      for (let i = 0; i < count; i++) {
        const numSentences = randInt(sMin, sMax);
        const sentences = [];
        for (let j = 0; j < numSentences; j++) {
          if (i === 0 && j === 0 && startWithLorem) {
            sentences.push(CLASSIC_OPENING);
          } else {
            sentences.push(buildSentence(wMin, wMax));
          }
        }
        next.push(sentences.join(' '));
      }
      setBlocks(next);
      return;
    }

    if (mode === 'sentences') {
      const sentences = [];
      for (let i = 0; i < count; i++) {
        if (i === 0 && startWithLorem) {
          sentences.push(CLASSIC_OPENING);
        } else {
          sentences.push(buildSentence(wMin, wMax));
        }
      }
      setBlocks([sentences.join(' ')]);
      return;
    }

    if (mode === 'words') {
      const words = [];
      const openingWords = CLASSIC_OPENING.replace(/[.,]/g, '')
        .toLowerCase()
        .split(' ');
      if (startWithLorem) {
        for (let i = 0; i < Math.min(count, openingWords.length); i++) {
          words.push(openingWords[i]);
        }
      }
      while (words.length < count) {
        words.push(randomWord());
      }
      // Break into readable sentences
      const assembled = [];
      let cursor = 0;
      while (cursor < words.length) {
        const remaining = words.length - cursor;
        const len =
          remaining <= wMax + 2 ? remaining : randInt(wMin, Math.min(wMax, remaining));
        const slice = words.slice(cursor, cursor + len);
        assembled.push(`${capitalize(slice.join(' '))}.`);
        cursor += len;
      }
      setBlocks([assembled.join(' ')]);
      return;
    }

    // List mode
    const items = [];
    for (let i = 0; i < count; i++) {
      if (i === 0 && startWithLorem) {
        items.push(CLASSIC_OPENING);
      } else {
        items.push(buildSentence(Math.max(4, wMin - 2), Math.max(8, wMax - 3)));
      }
    }
    setBlocks(items);
  }, [mode, count, cadence, startWithLorem]);

  useEffect(() => {
    generate();
  }, [generate]);

  const plainOutput = useMemo(() => {
    if (mode === 'list') {
      return blocks.map((item) => `- ${item}`).join('\n');
    }
    return blocks.join('\n\n');
  }, [blocks, mode]);

  const htmlOutput = useMemo(() => {
    if (blocks.length === 0) return '';
    if (mode === 'list') {
      const items = blocks.map((item) => `  <li>${item}</li>`).join('\n');
      return `<ul>\n${items}\n</ul>`;
    }
    return blocks.map((block) => `<p>${block}</p>`).join('\n');
  }, [blocks, mode]);

  const stats = useMemo(() => {
    const cleanText = blocks.join(' ').trim();
    const words = cleanText ? cleanText.split(/\s+/).length : 0;
    const chars = plainOutput.length;
    const charsNoSpaces = plainOutput.replace(/\s/g, '').length;
    const sentences = cleanText
      ? (cleanText.match(/[.!?]+/g) || []).length || 1
      : 0;
    const readMinutes = Math.max(1, Math.ceil(words / 200));
    return {
      words,
      chars,
      charsNoSpaces,
      sentences,
      readLabel: words < 100 ? '< 1 min' : `~${readMinutes} min`,
    };
  }, [blocks, plainOutput]);

  const copyContent = useCallback(
    (format) => {
      const text = format === 'html' ? htmlOutput : plainOutput;
      if (!text) return;
      navigator.clipboard.writeText(text).then(() => {
        setCopiedKey(format);
        setTimeout(() => setCopiedKey(null), 1800);
        addToast({
          title: 'Copied',
          message:
            format === 'html'
              ? 'HTML markup copied to clipboard.'
              : 'Plain text copied to clipboard.',
          duration: 2000,
        });
      });
    },
    [htmlOutput, plainOutput, addToast],
  );

  const downloadOutput = useCallback(() => {
    const isHtml = viewFormat === 'html';
    const content = isHtml ? htmlOutput : plainOutput;
    if (!content) return;
    const blob = new Blob([content], {
      type: isHtml ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lorem-ipsum.${isHtml ? 'html' : 'txt'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast({
      title: 'Downloaded',
      message: `Saved lorem-ipsum.${isHtml ? 'html' : 'txt'}.`,
      type: 'success',
    });
  }, [viewFormat, htmlOutput, plainOutput, addToast]);

  // Keyboard shortcuts: R regenerates, C copies active format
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

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        generate();
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        copyContent(viewFormat);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [generate, copyContent, viewFormat]);

  return (
    <StudioSurface>
      <Seo
        title="Lorem Ipsum Generator | Fezcodex"
        description="Generate classic placeholder copy as paragraphs, sentences, words, or lists, and copy as plain text or clean HTML."
        keywords={[
          'Fezcodex',
          'lorem ipsum',
          'text generator',
          'placeholder text',
          'dummy text',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">GENERATORS · TYPOGRAPHY</p>
            <h1 className="std-title">Lorem ipsum generator</h1>
            <p className="std-intro">
              Create balanced placeholder copy for layouts, wireframes, and
              templates. Switch between paragraphs, sentences, exact word
              counts, or bullet lists, then copy plain text or clean HTML.
            </p>
          </div>
        </header>

        <section
          className="sapp-stage std-flow"
          aria-labelledby="lorem-output-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="lorem-output-title" className="sapp-sr">
            Generated placeholder text
          </h2>

          <div className="lorem-stage-top">
            <div className="sapp-tabs" role="group" aria-label="Generation mode">
              {MODES.map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className="sapp-tab"
                    aria-pressed={mode === m.id}
                    onClick={() => handleModeChange(m.id)}
                  >
                    <Icon weight="bold" size={15} aria-hidden="true" />
                    {m.label}
                  </button>
                );
              })}
            </div>

            <div className="sapp-tabs" role="group" aria-label="Preview format">
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={viewFormat === 'plain'}
                onClick={() => setViewFormat('plain')}
              >
                Plain text
              </button>
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={viewFormat === 'html'}
                onClick={() => setViewFormat('html')}
              >
                <CodeIcon weight="bold" size={15} aria-hidden="true" />
                HTML
              </button>
            </div>
          </div>

          <div className="lorem-paper" aria-live="polite">
            {viewFormat === 'html' ? (
              <pre className="lorem-html">{htmlOutput}</pre>
            ) : (
              <div className="lorem-prose">
                {mode === 'list' ? (
                  <ul>
                    {blocks.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  blocks.map((block, idx) => <p key={idx}>{block}</p>)
                )}
              </div>
            )}
          </div>

          <div className="lorem-stage-foot">
            <div className="lorem-actions">
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={generate}
              >
                <ArrowsClockwiseIcon
                  weight="bold"
                  size={17}
                  aria-hidden="true"
                />
                Regenerate
              </button>
              <button
                type="button"
                className="sapp-btn-main"
                onClick={() => copyContent('plain')}
              >
                {copiedKey === 'plain' ? (
                  <>
                    <CheckIcon weight="bold" size={17} aria-hidden="true" />
                    Copied text
                  </>
                ) : (
                  <>
                    <CopySimpleIcon
                      weight="bold"
                      size={17}
                      aria-hidden="true"
                    />
                    Copy plain text
                  </>
                )}
              </button>
              <button
                type="button"
                className="sapp-btn-sage"
                onClick={() => copyContent('html')}
              >
                {copiedKey === 'html' ? (
                  <>
                    <CheckIcon weight="bold" size={17} aria-hidden="true" />
                    Copied HTML
                  </>
                ) : (
                  <>
                    <CodeIcon weight="bold" size={17} aria-hidden="true" />
                    Copy HTML
                  </>
                )}
              </button>
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={downloadOutput}
              >
                <DownloadSimpleIcon
                  weight="bold"
                  size={17}
                  aria-hidden="true"
                />
                Download .{viewFormat === 'html' ? 'html' : 'txt'}
              </button>
            </div>

            <span className="lorem-hints">
              <kbd className="sapp-kbd">R</kbd> Regenerate ·{' '}
              <kbd className="sapp-kbd">C</kbd> Copy
            </span>
          </div>
        </section>

        <div className="sapp-grid lorem-lower">
          <section className="sapp-card" aria-labelledby="lorem-options-title">
            <h2 id="lorem-options-title">Options</h2>

            <div>
              <div className="lorem-slider-head">
                <label htmlFor="lorem-count" className="sapp-label">
                  Number of {activeMode.unit}
                </label>
                <span className="lorem-slider-val">{count}</span>
              </div>
              <input
                id="lorem-count"
                type="range"
                min={activeMode.min}
                max={activeMode.max}
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="sapp-range"
              />
              <div className="lorem-pill-row">
                {activeMode.presets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="sapp-pill"
                    aria-pressed={count === preset}
                    onClick={() => setCount(preset)}
                  >
                    {preset} {activeMode.unit}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="sapp-label">Sentence cadence</span>
              <div className="lorem-pill-row" style={{ marginTop: 0 }}>
                {CADENCE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="sapp-pill"
                    aria-pressed={cadence === opt.id}
                    onClick={() => setCadence(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="sapp-toggle"
              aria-pressed={startWithLorem}
              onClick={() => setStartWithLorem((v) => !v)}
            >
              <span>Start with “Lorem ipsum dolor sit amet…”</span>
              <span className="sapp-switch" aria-hidden="true" />
            </button>
          </section>

          <section className="sapp-card" aria-labelledby="lorem-stats-title">
            <h2 id="lorem-stats-title">Text statistics</h2>

            <dl className="sapp-stats">
              <div>
                <dt>Words</dt>
                <dd>{stats.words.toLocaleString()}</dd>
              </div>
              <div>
                <dt>Characters</dt>
                <dd>{stats.chars.toLocaleString()}</dd>
              </div>
              <div>
                <dt>No spaces</dt>
                <dd>{stats.charsNoSpaces.toLocaleString()}</dd>
              </div>
              <div>
                <dt>Reading time</dt>
                <dd>{stats.readLabel}</dd>
              </div>
            </dl>

            <p className="lorem-note">
              Drawn from a classic {LOREM_WORDS.length}-word Cicero vocabulary
              so visual hierarchy, line length, and spacing stand out without
              real copy distracting reviewers.
            </p>
          </section>
        </div>
      </div>
    </StudioSurface>
  );
};

export default LoremIpsumGeneratorPage;

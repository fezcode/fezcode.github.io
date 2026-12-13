import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CheckIcon,
  ClockIcon,
  CopySimpleIcon,
  MicrophoneIcon,
  SparkleIcon,
  TrashIcon,
  UploadSimpleIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './WordCounter.css';

const READING_WPM = 225;
const SPEAKING_WPM = 135;

const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
  'any', 'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below',
  'between', 'both', 'but', 'by', 'can', 'could', 'did', 'do', 'does', 'doing',
  'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has',
  'have', 'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself',
  'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'just',
  'me', 'more', 'most', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of', 'off',
  'on', 'once', 'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out',
  'over', 'own', 'same', 'she', 'should', 'so', 'some', 'such', 'than', 'that',
  'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these',
  'they', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up',
  'very', 'was', 'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who',
  'whom', 'why', 'will', 'with', 'would', 'you', 'your', 'yours', 'yourself',
  'yourselves',
]);

const SAMPLE_TEXT = `Good writing earns attention by respecting rhythm. Short sentences land a point cleanly. Longer sentences let an idea breathe, gather nuance, and carry the reader naturally from one paragraph to the next.

When you edit in daylight, extra words stand out right away. Repetition becomes obvious, pacing reveals itself, and every heading pulls its weight. Reading a draft aloud is still the fastest way to notice where a phrase trips or slows down.

Use this workspace to check length, balance sentence cadence, and spot words you lean on too often. Paste an article, import a plain text or Markdown file, or start typing right here.`;

function formatDuration(words, wpm) {
  if (words === 0) return '0 sec';
  const totalSec = Math.max(1, Math.round((words / wpm) * 60));
  if (totalSec < 60) return `${totalSec} sec`;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return secs === 0 ? `${mins} min` : `${mins}m ${secs}s`;
}

function WordCounterPage() {
  const [text, setText] = useState('');
  const [hideStopWords, setHideStopWords] = useState(true);
  const [copied, setCopied] = useState(false);

  const { addToast } = useToast();
  const copyTimerRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const wordsList = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
    const words = wordsList.length;
    const characters = text.length;
    const charactersNoSpace = text.replace(/\s/g, '').length;
    const lines = text.length === 0 ? 0 : text.split('\n').length;
    const paragraphs = trimmed
      ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length
      : 0;
    const sentences = trimmed
      ? (trimmed.match(/[^.!?\n]+[.!?]+|[^.!?\n]+$/gm) || [])
          .map((s) => s.trim())
          .filter(Boolean).length
      : 0;

    // Normalize tokens for keyword density and vocabulary metrics
    const tokens =
      text.toLowerCase().match(/[a-z0-9]+(?:['’-][a-z0-9]+)*/g) || [];
    const uniqueWords = new Set(tokens).size;
    const totalTokenChars = tokens.reduce((sum, w) => sum + w.length, 0);
    const avgWordLength =
      tokens.length > 0 ? (totalTokenChars / tokens.length).toFixed(1) : '0.0';
    const avgWordsPerSentence =
      sentences > 0 ? Math.round(words / sentences) : 0;

    const freq = new Map();
    for (const token of tokens) {
      if (hideStopWords && (STOP_WORDS.has(token) || token.length < 2)) {
        continue;
      }
      freq.set(token, (freq.get(token) || 0) + 1);
    }

    const keywords = [...freq.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([word, count]) => ({
        word,
        count,
        share: words > 0 ? Math.round((count / words) * 100) : 0,
      }));

    const maxKeywordCount = keywords.length > 0 ? keywords[0].count : 1;

    return {
      words,
      characters,
      charactersNoSpace,
      sentences,
      paragraphs,
      lines,
      uniqueWords,
      avgWordLength,
      avgWordsPerSentence,
      readingTime: formatDuration(words, READING_WPM),
      speakingTime: formatDuration(words, SPEAKING_WPM),
      keywords,
      maxKeywordCount,
    };
  }, [text, hideStopWords]);

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setText(String(e.target.result || ''));
      addToast({
        title: 'File imported',
        message: `Loaded "${file.name}" into the editor.`,
        duration: 3000,
      });
    };
    reader.onerror = () => {
      addToast({
        title: 'Import failed',
        message: 'Could not read the selected file.',
        type: 'error',
        duration: 3000,
      });
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCopy = () => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
      addToast({
        title: 'Text copied',
        message: `${stats.words.toLocaleString()} ${stats.words === 1 ? 'word' : 'words'} copied to your clipboard.`,
        duration: 2200,
      });
    });
  };

  const handleLoadSample = () => {
    setText(SAMPLE_TEXT);
  };

  const handleClear = () => {
    setText('');
  };

  return (
    <StudioSurface>
      <Seo
        title="Word Counter | Fezcodex"
        description="Count words, characters, sentences, and paragraphs with reading time, speaking time, and keyword frequency."
        keywords={[
          'Fezcodex',
          'word counter',
          'character counter',
          'line counter',
          'text analysis',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">WRITING · TEXT ANALYSIS</p>
            <h1 className="std-title">Word counter</h1>
            <p className="std-intro">
              Count words, characters, sentences, and paragraphs in real time,
              estimate reading and speaking pace, and spot your most repeated
              terms.
            </p>
          </div>

          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleLoadSample}
            >
              <SparkleIcon weight="bold" size={16} aria-hidden="true" />
              Sample text
            </button>
            <label className="sapp-btn-main wc-file-label">
              <UploadSimpleIcon weight="bold" size={17} aria-hidden="true" />
              Import file
              <input
                ref={fileInputRef}
                type="file"
                className="sapp-sr"
                onChange={handleFileChange}
                accept=".txt,.md,.html,.js,.css"
              />
            </label>
          </div>
        </header>

        {/* Summary stage */}
        <section
          className="sapp-stage std-flow wc-stage"
          aria-labelledby="wc-summary-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="wc-summary-title" className="sapp-sr">
            Live counts
          </h2>

          <div className="wc-stage-top">
            <div className="wc-headline" aria-live="polite" aria-atomic="true">
              <p className="wc-big-num">{stats.words.toLocaleString()}</p>
              <span className="wc-big-label">
                {stats.words === 1 ? 'word' : 'words'}
              </span>
            </div>

            <div className="wc-pace-pills">
              <span className="wc-pace-pill">
                <ClockIcon weight="bold" size={16} aria-hidden="true" />
                Reading <strong>{stats.readingTime}</strong>
              </span>
              <span className="wc-pace-pill">
                <MicrophoneIcon weight="bold" size={16} aria-hidden="true" />
                Speaking <strong>{stats.speakingTime}</strong>
              </span>
            </div>
          </div>

          <dl className="wc-metrics-grid">
            <div className="wc-metric-tile">
              <dt>Characters</dt>
              <dd>{stats.characters.toLocaleString()}</dd>
            </div>
            <div className="wc-metric-tile">
              <dt>No spaces</dt>
              <dd>{stats.charactersNoSpace.toLocaleString()}</dd>
            </div>
            <div className="wc-metric-tile">
              <dt>Sentences</dt>
              <dd>{stats.sentences.toLocaleString()}</dd>
            </div>
            <div className="wc-metric-tile">
              <dt>Paragraphs</dt>
              <dd>{stats.paragraphs.toLocaleString()}</dd>
            </div>
            <div className="wc-metric-tile">
              <dt>Lines</dt>
              <dd>{stats.lines.toLocaleString()}</dd>
            </div>
            <div className="wc-metric-tile">
              <dt>Unique words</dt>
              <dd>{stats.uniqueWords.toLocaleString()}</dd>
            </div>
          </dl>
        </section>

        {/* Main workspace */}
        <div className="sapp-grid">
          <section className="sapp-card" aria-labelledby="wc-editor-title">
            <div className="sapp-card-head">
              <h2 id="wc-editor-title">Your text</h2>
              <div className="wc-editor-actions">
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleCopy}
                  disabled={!text}
                >
                  {copied ? (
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
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleClear}
                  disabled={!text}
                >
                  <TrashIcon weight="bold" size={14} aria-hidden="true" />
                  Clear
                </button>
              </div>
            </div>

            <textarea
              className="sapp-textarea wc-editor"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Start typing, paste a draft, or import a .txt, .md, .html, .js, or .css file..."
              aria-label="Text to analyze"
            />

            <div className="wc-editor-foot">
              <span>
                Average word length: <strong>{stats.avgWordLength}</strong>{' '}
                chars
              </span>
              <span>
                Average sentence:{' '}
                <strong>{stats.avgWordsPerSentence}</strong>{' '}
                {stats.avgWordsPerSentence === 1 ? 'word' : 'words'}
              </span>
            </div>
          </section>

          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="wc-keywords-title">
              <div className="sapp-card-head">
                <h2 id="wc-keywords-title">Top keywords</h2>
                <button
                  type="button"
                  className="sapp-pill"
                  aria-pressed={hideStopWords}
                  onClick={() => setHideStopWords((v) => !v)}
                >
                  Hide common words
                </button>
              </div>

              {stats.keywords.length > 0 ? (
                <ul className="wc-kw-list">
                  {stats.keywords.map((item) => (
                    <li key={item.word} className="wc-kw-item">
                      <div className="wc-kw-row">
                        <span className="wc-kw-word">{item.word}</span>
                        <span className="wc-kw-count">
                          {item.count}× · {item.share}%
                        </span>
                      </div>
                      <div className="wc-kw-track" aria-hidden="true">
                        <div
                          className="wc-kw-bar"
                          style={{
                            width: `${Math.max(6, (item.count / stats.maxKeywordCount) * 100)}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="wc-kw-empty">
                  Add a few words to see your most frequent terms and how often
                  they appear.
                </div>
              )}

              <p className="wc-sub-note">
                Reading time is estimated at {READING_WPM} words per minute and
                speaking time at {SPEAKING_WPM} words per minute.
              </p>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
}

export default WordCounterPage;

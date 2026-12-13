import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowsLeftRightIcon,
  CheckIcon,
  ColumnsIcon,
  CopySimpleIcon,
  RowsIcon,
  SparkleIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import { diff_match_patch } from 'diff-match-patch';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './TextDiffChecker.css';

const dmp = new diff_match_patch();

const DIFF_DELETE = -1;
const DIFF_EQUAL = 0;
const DIFF_INSERT = 1;

const SAMPLE_ORIGINAL = `Daylight Release Notes — Draft
------------------------------
Updated the workspace palette to warm paper and deep ink.
Added quick keyboard shortcuts for the stopwatch and tap tempo tools.

Performance:
  - Reduced initial font payload by 18%
  - Cached static assets for offline use
  - Legacy dark theme kept as default

Next steps:
  Review contrast ratios across all secondary badges.`;

const SAMPLE_MODIFIED = `Daylight Release Notes — v2.1
------------------------------
Updated the workspace palette to warm paper, sage, and deep ink.
Added keyboard shortcuts for the stopwatch, word counter, and tap tempo tools.

Performance:
  - Reduced initial font payload by 24%
  - Cached static assets for instant offline loads
  - Studio Daylight promoted to default theme

Next steps:
  Verify WCAG 2.1 AA/AAA contrast ratios across all secondary badges.
  Publish changelog to the studio journal.`;

// Encode arbitrary token arrays onto safe BMP code points (skipping surrogates)
// so diff-match-patch runs fast Myers diffs on lines or words.
function encodeToken(index) {
  const code = index >= 0xd800 ? index + 0x0800 : index;
  return String.fromCharCode(code);
}

function diffByTokens(tokensA, tokensB) {
  const tokenToChar = new Map();
  const charToToken = [];

  const encodeList = (list) => {
    let encoded = '';
    for (const token of list) {
      let ch = tokenToChar.get(token);
      if (ch === undefined) {
        ch = encodeToken(charToToken.length);
        tokenToChar.set(token, ch);
        charToToken.push(token);
      }
      encoded += ch;
    }
    return encoded;
  };

  const charsA = encodeList(tokensA);
  const charsB = encodeList(tokensB);
  const rawDiffs = dmp.diff_main(charsA, charsB, false);

  return rawDiffs.map(([op, text]) => {
    const restored = [];
    for (let i = 0; i < text.length; i += 1) {
      const code = text.charCodeAt(i);
      const idx = code >= 0xe000 ? code - 0x0800 : code;
      restored.push(charToToken[idx]);
    }
    return [op, restored];
  });
}

function normalizeWhitespace(text, mode) {
  const normalized = text.replace(/\r\n/g, '\n');
  if (mode === 'line') {
    return normalized
      .split('\n')
      .map((line) => line.trim().replace(/[ \t]+/g, ' '))
      .join('\n');
  }
  return normalized
    .replace(/[ \t]+/g, ' ')
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .trim();
}

function tokenizeWords(text) {
  return text.match(/(\r?\n|[ \t]+|[^\s\w]+|\w+)/g) || [];
}

function tokenizeLines(text) {
  if (!text) return [];
  return text.replace(/\r\n/g, '\n').split('\n');
}

function buildLineRows(tokenDiffs) {
  const unified = [];
  const split = [];
  let leftLine = 1;
  let rightLine = 1;

  let i = 0;
  while (i < tokenDiffs.length) {
    const [op, lines] = tokenDiffs[i];

    if (op === DIFF_EQUAL) {
      for (const line of lines) {
        unified.push({
          type: DIFF_EQUAL,
          leftNum: leftLine,
          rightNum: rightLine,
          text: line,
        });
        split.push({
          leftNum: leftLine,
          leftText: line,
          leftType: 'eq',
          rightNum: rightLine,
          rightText: line,
          rightType: 'eq',
        });
        leftLine += 1;
        rightLine += 1;
      }
      i += 1;
      continue;
    }

    // Group adjacent delete + insert blocks so side-by-side pairs edits across from each other.
    let dels = [];
    let ins = [];
    if (op === DIFF_DELETE) {
      dels = lines;
      if (i + 1 < tokenDiffs.length && tokenDiffs[i + 1][0] === DIFF_INSERT) {
        ins = tokenDiffs[i + 1][1];
        i += 2;
      } else {
        i += 1;
      }
    } else {
      ins = lines;
      i += 1;
    }

    for (const line of dels) {
      unified.push({
        type: DIFF_DELETE,
        leftNum: leftLine,
        rightNum: null,
        text: line,
      });
      leftLine += 1;
    }
    for (const line of ins) {
      unified.push({
        type: DIFF_INSERT,
        leftNum: null,
        rightNum: rightLine,
        text: line,
      });
      rightLine += 1;
    }

    const startLeft = leftLine - dels.length;
    const startRight = rightLine - ins.length;
    const maxLen = Math.max(dels.length, ins.length);
    for (let k = 0; k < maxLen; k += 1) {
      const hasDel = k < dels.length;
      const hasIns = k < ins.length;
      split.push({
        leftNum: hasDel ? startLeft + k : null,
        leftText: hasDel ? dels[k] : '',
        leftType: hasDel ? 'del' : 'pad',
        rightNum: hasIns ? startRight + k : null,
        rightText: hasIns ? ins[k] : '',
        rightType: hasIns ? 'ins' : 'pad',
      });
    }
  }

  return { unified, split };
}

function countMeta(text) {
  if (!text) return '0 lines · 0 chars';
  const lines = text.split('\n').length;
  return `${lines} ${lines === 1 ? 'line' : 'lines'} · ${text.length} chars`;
}

function TextDiffCheckerPage() {
  const [textA, setTextA] = useState('');
  const [textB, setTextB] = useState('');
  const [diffMode, setDiffMode] = useState('word'); // 'line' | 'word' | 'char'
  const [viewMode, setViewMode] = useState('inline'); // 'inline' | 'split'
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [copied, setCopied] = useState(false);

  const { addToast } = useToast();
  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const computed = useMemo(() => {
    if (!textA && !textB) {
      return {
        empty: true,
        parts: [],
        lineRows: { unified: [], split: [] },
        added: 0,
        removed: 0,
        similarity: 100,
        identical: true,
        unit: diffMode === 'line' ? 'line' : diffMode === 'word' ? 'word' : 'char',
      };
    }

    const sourceA = ignoreWhitespace
      ? normalizeWhitespace(textA, diffMode)
      : textA.replace(/\r\n/g, '\n');
    const sourceB = ignoreWhitespace
      ? normalizeWhitespace(textB, diffMode)
      : textB.replace(/\r\n/g, '\n');

    let added = 0;
    let removed = 0;
    let unchanged = 0;
    let parts = [];
    let lineRows = { unified: [], split: [] };

    if (diffMode === 'line') {
      const tokenDiffs = diffByTokens(
        tokenizeLines(sourceA),
        tokenizeLines(sourceB),
      );
      lineRows = buildLineRows(tokenDiffs);
      for (const [op, lines] of tokenDiffs) {
        if (op === DIFF_INSERT) added += lines.length;
        else if (op === DIFF_DELETE) removed += lines.length;
        else unchanged += lines.length;
      }
      parts = tokenDiffs.map(([op, lines]) => [op, lines.join('\n')]);
    } else if (diffMode === 'word') {
      const tokenDiffs = diffByTokens(
        tokenizeWords(sourceA),
        tokenizeWords(sourceB),
      );
      for (const [op, tokens] of tokenDiffs) {
        const meaningful = tokens.filter((t) => /\S/.test(t)).length;
        if (op === DIFF_INSERT) added += meaningful;
        else if (op === DIFF_DELETE) removed += meaningful;
        else unchanged += meaningful;
      }
      parts = tokenDiffs.map(([op, tokens]) => [op, tokens.join('')]);
    } else {
      const raw = dmp.diff_main(sourceA, sourceB);
      dmp.diff_cleanupSemantic(raw);
      parts = raw;
      for (const [op, segment] of raw) {
        if (op === DIFF_INSERT) added += segment.length;
        else if (op === DIFF_DELETE) removed += segment.length;
        else unchanged += segment.length;
      }
    }

    const denom = 2 * unchanged + added + removed;
    const similarity = denom === 0 ? 100 : Math.round((2 * unchanged * 100) / denom);
    const identical = added === 0 && removed === 0 && sourceA === sourceB;

    return {
      empty: false,
      parts,
      lineRows,
      added,
      removed,
      similarity,
      identical,
      unit: diffMode === 'line' ? 'line' : diffMode === 'word' ? 'word' : 'char',
    };
  }, [textA, textB, diffMode, ignoreWhitespace]);

  const handleSwap = () => {
    setTextA(textB);
    setTextB(textA);
  };

  const handleLoadSample = () => {
    setTextA(SAMPLE_ORIGINAL);
    setTextB(SAMPLE_MODIFIED);
  };

  const handleClear = () => {
    setTextA('');
    setTextB('');
  };

  const handleCopyDiff = () => {
    if (computed.empty) return;
    let output = '';
    if (diffMode === 'line') {
      output = computed.lineRows.unified
        .map((row) => {
          const sign =
            row.type === DIFF_INSERT ? '+' : row.type === DIFF_DELETE ? '-' : ' ';
          return `${sign} ${row.text}`;
        })
        .join('\n');
    } else {
      output = computed.parts
        .map(([op, seg]) => {
          if (op === DIFF_INSERT) return `[+${seg}+]`;
          if (op === DIFF_DELETE) return `[-${seg}-]`;
          return seg;
        })
        .join('');
    }

    navigator.clipboard.writeText(output).then(() => {
      setCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
      addToast({
        title: 'Diff copied',
        message: 'Comparison output copied to your clipboard.',
        duration: 2200,
      });
    });
  };

  const pluralUnit = (n) =>
    `${n} ${computed.unit}${n === 1 ? '' : 's'}`;

  return (
    <StudioSurface>
      <Seo
        title="Diff Checker | Fezcodex"
        description="Compare two pieces of text by line, word, or character, inline or side by side."
        keywords={[
          'Fezcodex',
          'text diff',
          'diff checker',
          'text comparison',
          'code diff',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">TEXT · COMPARISON</p>
            <h1 className="std-title">Diff checker</h1>
            <p className="std-intro">
              Compare two drafts line by line, word by word, or down to the
              character. Switch between inline and side-by-side views anytime.
            </p>
          </div>

          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleLoadSample}
            >
              <SparkleIcon weight="bold" size={16} aria-hidden="true" />
              Load sample
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleSwap}
              disabled={!textA && !textB}
            >
              <ArrowsLeftRightIcon weight="bold" size={16} aria-hidden="true" />
              Swap
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleClear}
              disabled={!textA && !textB}
            >
              <TrashIcon weight="bold" size={16} aria-hidden="true" />
              Clear
            </button>
          </div>
        </header>

        {/* Controls bar */}
        <div className="sapp-bar tdc-controls" role="region" aria-label="Diff options">
          <div className="tdc-controls-group">
            <div className="sapp-tabs" role="group" aria-label="Diff granularity">
              {[
                { id: 'line', label: 'Line' },
                { id: 'word', label: 'Word' },
                { id: 'char', label: 'Character' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="sapp-tab"
                  aria-pressed={diffMode === m.id}
                  onClick={() => setDiffMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="sapp-tabs" role="group" aria-label="Layout view">
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={viewMode === 'inline'}
                onClick={() => setViewMode('inline')}
              >
                <RowsIcon weight="bold" size={15} aria-hidden="true" />
                Inline
              </button>
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={viewMode === 'split'}
                onClick={() => setViewMode('split')}
              >
                <ColumnsIcon weight="bold" size={15} aria-hidden="true" />
                Side by side
              </button>
            </div>

            <button
              type="button"
              className="sapp-pill"
              aria-pressed={ignoreWhitespace}
              onClick={() => setIgnoreWhitespace((v) => !v)}
            >
              Ignore whitespace
            </button>
          </div>

          <div className="tdc-stage-pills" aria-live="polite">
            <span className="sapp-chip sapp-chip-sage">
              +{pluralUnit(computed.added)}
            </span>
            <span className="sapp-chip sapp-chip-terra">
              −{pluralUnit(computed.removed)}
            </span>
            {!computed.empty && (
              <span
                className={`sapp-chip ${computed.identical ? 'sapp-chip-sage' : 'sapp-chip-brass'}`}
              >
                {computed.identical
                  ? 'Identical'
                  : `${computed.similarity}% match`}
              </span>
            )}
          </div>
        </div>

        {/* Source inputs */}
        <div className="sapp-grid-even tdc-inputs">
          <section className="sapp-card" aria-labelledby="tdc-orig-label">
            <div className="sapp-card-head">
              <label id="tdc-orig-label" htmlFor="tdc-orig-input" className="sapp-label" style={{ marginBottom: 0 }}>
                Original text
              </label>
              <span className="tdc-input-meta">{countMeta(textA)}</span>
            </div>
            <textarea
              id="tdc-orig-input"
              className="sapp-textarea tdc-textarea"
              value={textA}
              onChange={(e) => setTextA(e.target.value)}
              placeholder="Paste or type the original version here..."
              spellCheck={false}
            />
          </section>

          <section className="sapp-card" aria-labelledby="tdc-mod-label">
            <div className="sapp-card-head">
              <label id="tdc-mod-label" htmlFor="tdc-mod-input" className="sapp-label" style={{ marginBottom: 0 }}>
                Modified text
              </label>
              <span className="tdc-input-meta">{countMeta(textB)}</span>
            </div>
            <textarea
              id="tdc-mod-input"
              className="sapp-textarea tdc-textarea"
              value={textB}
              onChange={(e) => setTextB(e.target.value)}
              placeholder="Paste or type the updated version here..."
              spellCheck={false}
            />
          </section>
        </div>

        {/* Comparison stage */}
        <section
          className="sapp-stage std-flow tdc-stage"
          aria-labelledby="tdc-output-title"
        >
          <StudioFlow />
          <StudioShapes />

          <div className="tdc-stage-head">
            <div className="tdc-stage-title">
              <h2 id="tdc-output-title">Comparison</h2>
              {ignoreWhitespace && (
                <span className="sapp-chip sapp-chip-neutral">
                  Whitespace normalized
                </span>
              )}
            </div>

            <button
              type="button"
              className="sapp-btn-glass"
              onClick={handleCopyDiff}
              disabled={computed.empty}
            >
              {copied ? (
                <>
                  <CheckIcon weight="bold" size={15} aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <CopySimpleIcon weight="bold" size={15} aria-hidden="true" />
                  Copy diff
                </>
              )}
            </button>
          </div>

          <div className="tdc-surface">
            {computed.empty ? (
              <div className="tdc-empty">
                <p>
                  Enter text in both boxes above to compare them, or load the
                  built-in sample to see line, word, and character diffs in
                  action.
                </p>
                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={handleLoadSample}
                >
                  <SparkleIcon weight="bold" size={16} aria-hidden="true" />
                  Try with sample text
                </button>
              </div>
            ) : diffMode === 'line' && viewMode === 'inline' ? (
              <ol className="tdc-line-list">
                {computed.lineRows.unified.map((row, idx) => (
                  <li
                    key={idx}
                    className={`tdc-line-row${
                      row.type === DIFF_INSERT
                        ? ' is-ins'
                        : row.type === DIFF_DELETE
                          ? ' is-del'
                          : ''
                    }`}
                  >
                    <span className="tdc-line-num">{row.leftNum ?? ''}</span>
                    <span className="tdc-line-num">{row.rightNum ?? ''}</span>
                    <span className="tdc-line-sign" aria-hidden="true">
                      {row.type === DIFF_INSERT
                        ? '+'
                        : row.type === DIFF_DELETE
                          ? '−'
                          : ' '}
                    </span>
                    <span className="tdc-line-text">
                      {row.text === '' ? '\u00A0' : row.text}
                    </span>
                  </li>
                ))}
              </ol>
            ) : diffMode === 'line' && viewMode === 'split' ? (
              <div className="tdc-split-wrap">
                <div className="tdc-split-head">
                  <span>Original</span>
                  <span>Modified</span>
                </div>
                <div className="tdc-split-rows">
                  {computed.lineRows.split.map((row, idx) => (
                    <div key={idx} className="tdc-split-row">
                      <div className={`tdc-split-cell is-${row.leftType}`}>
                        <span className="tdc-line-num">
                          {row.leftNum ?? ''}
                        </span>
                        <span className="tdc-line-sign" aria-hidden="true">
                          {row.leftType === 'del' ? '−' : ''}
                        </span>
                        <span className="tdc-line-text">
                          {row.leftText === '' ? '\u00A0' : row.leftText}
                        </span>
                      </div>
                      <div className={`tdc-split-cell is-${row.rightType}`}>
                        <span className="tdc-line-num">
                          {row.rightNum ?? ''}
                        </span>
                        <span className="tdc-line-sign" aria-hidden="true">
                          {row.rightType === 'ins' ? '+' : ''}
                        </span>
                        <span className="tdc-line-text">
                          {row.rightText === '' ? '\u00A0' : row.rightText}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : viewMode === 'split' ? (
              <div className="tdc-split-wrap">
                <div className="tdc-split-head">
                  <span>Original (removals highlighted)</span>
                  <span>Modified (additions highlighted)</span>
                </div>
                <div className="tdc-split-flow">
                  <div className="tdc-split-pane">
                    {computed.parts.map(([op, seg], idx) => {
                      if (op === DIFF_INSERT) return null;
                      if (op === DIFF_DELETE) {
                        return (
                          <del key={idx} className="tdc-del">
                            {seg}
                          </del>
                        );
                      }
                      return (
                        <span key={idx} className="tdc-eq">
                          {seg}
                        </span>
                      );
                    })}
                  </div>
                  <div className="tdc-split-pane">
                    {computed.parts.map(([op, seg], idx) => {
                      if (op === DIFF_DELETE) return null;
                      if (op === DIFF_INSERT) {
                        return (
                          <ins key={idx} className="tdc-ins">
                            {seg}
                          </ins>
                        );
                      }
                      return (
                        <span key={idx} className="tdc-eq">
                          {seg}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="tdc-inline-flow">
                {computed.parts.map(([op, seg], idx) => {
                  if (op === DIFF_INSERT) {
                    return (
                      <ins key={idx} className="tdc-ins">
                        {seg}
                      </ins>
                    );
                  }
                  if (op === DIFF_DELETE) {
                    return (
                      <del key={idx} className="tdc-del">
                        {seg}
                      </del>
                    );
                  }
                  return (
                    <span key={idx} className="tdc-eq">
                      {seg}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <div className="tdc-legend">
            <div className="tdc-legend-keys">
              <span>
                <span className="tdc-swatch-dot is-ins" aria-hidden="true" />
                Added
              </span>
              <span>
                <span className="tdc-swatch-dot is-del" aria-hidden="true" />
                Removed
              </span>
            </div>
            <span>Powered by Google Diff-Match-Patch</span>
          </div>
        </section>
      </div>
    </StudioSurface>
  );
}

export default TextDiffCheckerPage;

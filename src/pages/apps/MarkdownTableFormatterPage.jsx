import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CopySimpleIcon,
  CheckIcon,
  TrashIcon,
  SparkleIcon,
  TableIcon,
  EyeIcon,
  FileCsvIcon,
  DownloadSimpleIcon,
  TextAlignLeftIcon,
  TextAlignCenterIcon,
  TextAlignRightIcon,
  TaxiIcon,
  CodeIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './MarkdownTableFormatter.css';

const SAMPLE_MARKDOWN = `| Film | Director | Year | Rating |
|---|---|:---:|---:|
| **Taxi Driver** | Martin Scorsese | 1976 | \`9.2\` |
| Blade Runner | Ridley Scott | 1982 | \`9.0\` |
| In the Mood for Love | Wong Kar-wai | 2000 | \`9.4\` |
| Parasite | Bong Joon-ho | 2019 | \`9.1\` |`;

const SAMPLE_CSV = `Component,Category,Status,Bundle (kB)
StudioSurface,Layout,Ready,1.4
StudioFlow,Shader,Ready,3.2
"Table, Preview",Utility,Ready,2.8
"CSV ""Smart"" Parser",Import,Ready,1.9`;

const INPUT_MODES = [
  { id: 'auto', label: 'Auto-detect' },
  { id: 'markdown', label: 'Markdown' },
  { id: 'csv', label: 'CSV' },
  { id: 'tsv', label: 'TSV' },
];

function splitMarkdownRow(line) {
  let content = line.trim();
  if (content.startsWith('|')) content = content.slice(1);
  if (content.endsWith('|') && !content.endsWith('\\|')) {
    content = content.slice(0, -1);
  }
  const cells = [];
  let current = '';
  for (let i = 0; i < content.length; i += 1) {
    if (content[i] === '\\' && content[i + 1] === '|') {
      current += '\\|';
      i += 1;
    } else if (content[i] === '|') {
      cells.push(current.trim());
      current = '';
    } else {
      current += content[i];
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseDelimited(text, delimiter) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"' && field === '') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

function isSeparatorCells(cells) {
  return (
    cells.length > 0 &&
    cells.every((cell) => /^:?-+:?$/.test(cell.replace(/\s+/g, '')))
  );
}

function parseAlignment(sepCell) {
  const clean = (sepCell || '').replace(/\s+/g, '');
  const left = clean.startsWith(':');
  const right = clean.endsWith(':');
  if (left && right) return 'center';
  if (right) return 'right';
  return 'left';
}

function detectFormat(raw) {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return 'markdown';
  if (lines.some((l) => l.includes('|'))) return 'markdown';
  if (lines.some((l) => l.includes('\t'))) return 'tsv';
  if (lines.some((l) => l.includes(','))) return 'csv';
  return 'markdown';
}

function parseTableInput(raw, mode) {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const detected = mode === 'auto' ? detectFormat(trimmed) : mode;

  let rawRows = [];
  let alignments = [];

  if (detected === 'csv' || detected === 'tsv') {
    const delimiter = detected === 'tsv' ? '\t' : ',';
    rawRows = parseDelimited(trimmed, delimiter).map((r) =>
      r.map((cell) => cell.replace(/\|/g, '\\|')),
    );
  } else {
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed = lines.map(splitMarkdownRow);
    if (parsed.length >= 2 && isSeparatorCells(parsed[1])) {
      alignments = parsed[1].map(parseAlignment);
      rawRows = [parsed[0], ...parsed.slice(2)];
    } else {
      rawRows = parsed;
    }
  }

  if (rawRows.length === 0) return null;

  const colCount = Math.max(...rawRows.map((r) => r.length), 1);
  const normalizeRow = (r) =>
    Array.from({ length: colCount }, (_, i) => (r[i] ?? '').trim());

  const headers = normalizeRow(rawRows[0]);
  const rows = rawRows.slice(1).map(normalizeRow);
  const resolvedAlignments = Array.from(
    { length: colCount },
    (_, i) => alignments[i] || 'left',
  );

  return {
    headers,
    rows,
    alignments: resolvedAlignments,
    detected,
    colCount,
  };
}

function padCell(text, width, align) {
  const extra = Math.max(0, width - text.length);
  if (align === 'right') return `${' '.repeat(extra)}${text}`;
  if (align === 'center') {
    const left = Math.floor(extra / 2);
    const right = extra - left;
    return `${' '.repeat(left)}${text}${' '.repeat(right)}`;
  }
  return `${text}${' '.repeat(extra)}`;
}

function buildSeparator(width, align, compact) {
  if (compact) {
    if (align === 'center') return ':---:';
    if (align === 'right') return '---:';
    return '---';
  }
  const innerWidth = Math.max(3, width);
  if (align === 'center') {
    return `:${'-'.repeat(Math.max(1, innerWidth - 2))}:`;
  }
  if (align === 'right') {
    return `${'-'.repeat(Math.max(2, innerWidth - 1))}:`;
  }
  return `:${'-'.repeat(Math.max(2, innerWidth - 1))}`;
}

function formatTableToMarkdown(parsed, alignments, compact) {
  if (!parsed) return '';
  const { headers, rows, colCount } = parsed;
  const allRows = [headers, ...rows];

  const colWidths = Array.from({ length: colCount }, (_, colIdx) =>
    Math.max(
      3,
      ...allRows.map((r) => (r[colIdx] || '').length),
    ),
  );

  const renderRow = (row) => {
    const cells = row.map((cell, i) =>
      compact ? cell : padCell(cell, colWidths[i], alignments[i] || 'left'),
    );
    return `| ${cells.join(' | ')} |`;
  };

  const sepCells = colWidths.map((w, i) =>
    buildSeparator(w, alignments[i] || 'left', compact),
  );
  const sepLine = `| ${sepCells.join(' | ')} |`;

  return [renderRow(headers), sepLine, ...rows.map(renderRow)].join('\n');
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildHtmlString(parsed, alignments) {
  if (!parsed) return '';
  const { headers, rows } = parsed;
  const alignAttr = (i) => {
    const a = alignments[i] || 'left';
    return a === 'left' ? '' : ` style="text-align: ${a}"`;
  };
  const headHtml = headers
    .map((h, i) => `      <th${alignAttr(i)}>${escapeHtml(h.replace(/\\\|/g, '|'))}</th>`)
    .join('\n');
  const bodyHtml = rows
    .map(
      (r) =>
        `    <tr>\n${r
          .map(
            (c, i) =>
              `      <td${alignAttr(i)}>${escapeHtml(c.replace(/\\\|/g, '|'))}</td>`,
          )
          .join('\n')}\n    </tr>`,
    )
    .join('\n');

  return `<table>\n  <thead>\n    <tr>\n${headHtml}\n    </tr>\n  </thead>\n  <tbody>\n${bodyHtml}\n  </tbody>\n</table>`;
}

// Safe inline Markdown renderer for visual table preview (bold, italic, code, strike).
function renderInlineMarkdown(text) {
  const unescaped = text.replace(/\\\|/g, '|');
  const pattern = /(\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\*[^*]+\*)/g;
  const parts = unescaped.split(pattern);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
      return <del key={idx}>{part.slice(2, -2)}</del>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={idx} className="mtf-inline-code">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const MarkdownTableFormatterPage = () => {
  const [inputText, setInputText] = useState(SAMPLE_MARKDOWN);
  const [inputMode, setInputMode] = useState('auto');
  const [outputTab, setOutputTab] = useState('markdown');
  const [compact, setCompact] = useState(false);
  const [alignOverrides, setAlignOverrides] = useState({});
  const [copiedKey, setCopiedKey] = useState('');

  const { addToast } = useToast();
  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const parsed = useMemo(
    () => parseTableInput(inputText, inputMode),
    [inputText, inputMode],
  );

  const effectiveAlignments = useMemo(() => {
    if (!parsed) return [];
    return parsed.alignments.map((base, idx) => alignOverrides[idx] || base);
  }, [parsed, alignOverrides]);

  const formattedMarkdown = useMemo(
    () => formatTableToMarkdown(parsed, effectiveAlignments, compact),
    [parsed, effectiveAlignments, compact],
  );

  const htmlOutput = useMemo(
    () => buildHtmlString(parsed, effectiveAlignments),
    [parsed, effectiveAlignments],
  );

  const handleInputChange = (value) => {
    setInputText(value);
  };

  const handleLoadSample = (sample, label) => {
    setInputText(sample);
    setInputMode('auto');
    setAlignOverrides({});
    addToast({
      title: 'Sample loaded',
      message: `Loaded ${label} sample table.`,
      duration: 1800,
    });
  };

  const handleClear = () => {
    setInputText('');
    setAlignOverrides({});
  };

  const handleSetColumnAlign = (colIdx, align) => {
    setAlignOverrides((prev) => ({ ...prev, [colIdx]: align }));
  };

  const handleSetAllAlign = (align) => {
    if (!parsed) return;
    const next = {};
    for (let i = 0; i < parsed.colCount; i += 1) {
      next[i] = align;
    }
    setAlignOverrides(next);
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
        duration: 1800,
      });
    });
  };

  const handleDownloadMd = () => {
    if (!formattedMarkdown) return;
    const blob = new Blob([`${formattedMarkdown}\n`], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'table.md';
    a.click();
    URL.revokeObjectURL(url);
    addToast({
      title: 'Downloaded',
      message: 'Saved table.md.',
      duration: 1800,
    });
  };

  const handleApplyToInput = () => {
    if (!formattedMarkdown) return;
    setInputText(formattedMarkdown);
    setInputMode('markdown');
    setAlignOverrides({});
    addToast({
      title: 'Formatted',
      message: 'Replaced input with the aligned Markdown table.',
      duration: 1800,
    });
  };

  const detectedLabel = parsed
    ? parsed.detected === 'csv'
      ? 'CSV detected'
      : parsed.detected === 'tsv'
        ? 'TSV detected'
        : 'Markdown table'
    : 'Empty';

  return (
    <StudioSurface>
      <Seo
        title="Markdown Table Formatter | Fezcodex"
        description="Auto-format Markdown tables, align columns left, center, or right, import CSV or TSV data, and preview rendered HTML tables."
        keywords={[
          'Fezcodex',
          'md',
          'markdown',
          'table',
          'formatter',
          'csv to markdown',
          'tsv to markdown',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">WRITING · MARKDOWN UTILITIES</p>
            <h1 className="std-title">Markdown table formatter</h1>
            <p className="std-intro">
              Tidy up messy pipe syntax, import spreadsheet data from CSV or
              TSV, tune every column&apos;s alignment, and inspect the rendered
              table side by side.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => handleLoadSample(SAMPLE_MARKDOWN, 'Markdown')}
            >
              <SparkleIcon weight="bold" size={16} aria-hidden="true" />
              Sample table
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => handleLoadSample(SAMPLE_CSV, 'CSV')}
            >
              <FileCsvIcon weight="bold" size={16} aria-hidden="true" />
              Sample CSV
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleClear}
              disabled={!inputText}
            >
              <TrashIcon weight="bold" size={16} aria-hidden="true" />
              Clear
            </button>
          </div>
        </header>

        <section
          className="sapp-stage std-flow"
          aria-labelledby="mtf-stage-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="mtf-stage-title" className="sapp-sr">
            Markdown table workspace
          </h2>

          <div className="mtf-toolbar">
            <div
              className="sapp-tabs"
              role="tablist"
              aria-label="Input format mode"
            >
              {INPUT_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={inputMode === m.id}
                  className={`sapp-tab${inputMode === m.id ? ' is-active' : ''}`}
                  onClick={() => setInputMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="mtf-inline-actions">
              <button
                type="button"
                className={`sapp-pill${!compact ? ' is-active' : ''}`}
                aria-pressed={!compact}
                onClick={() => setCompact(false)}
              >
                Aligned padding
              </button>
              <button
                type="button"
                className={`sapp-pill${compact ? ' is-active' : ''}`}
                aria-pressed={compact}
                onClick={() => setCompact(true)}
              >
                Compact
              </button>
              <span
                className={`sapp-chip ${parsed ? 'sapp-chip-sage' : 'sapp-chip-neutral'}`}
              >
                {detectedLabel}
              </span>
            </div>
          </div>

          <div className="sapp-grid-even">
            <div className="sapp-glass mtf-pane">
              <div className="mtf-pane-head">
                <label htmlFor="mtf-input" className="mtf-pane-title">
                  <TableIcon weight="bold" size={16} aria-hidden="true" />
                  Input (Markdown, CSV, or TSV)
                </label>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleApplyToInput}
                  disabled={!formattedMarkdown}
                  title="Replace input with the formatted Markdown output"
                >
                  Apply formatted
                </button>
              </div>
              <textarea
                id="mtf-input"
                value={inputText}
                onChange={(e) => handleInputChange(e.target.value)}
                className="sapp-textarea is-mono mtf-textarea"
                placeholder="Paste a Markdown table, CSV rows, or tab-separated spreadsheet cells..."
                spellCheck={false}
              />
            </div>

            <div className="sapp-glass mtf-pane">
              <div className="mtf-pane-head">
                <div
                  className="sapp-tabs"
                  role="tablist"
                  aria-label="Output view"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={outputTab === 'markdown'}
                    className={`sapp-tab${outputTab === 'markdown' ? ' is-active' : ''}`}
                    onClick={() => setOutputTab('markdown')}
                  >
                    <CodeIcon weight="bold" size={15} aria-hidden="true" />
                    Markdown
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={outputTab === 'preview'}
                    className={`sapp-tab${outputTab === 'preview' ? ' is-active' : ''}`}
                    onClick={() => setOutputTab('preview')}
                  >
                    <EyeIcon weight="bold" size={15} aria-hidden="true" />
                    Visual preview
                  </button>
                </div>

                <div className="mtf-inline-actions">
                  {outputTab === 'preview' ? (
                    <button
                      type="button"
                      className="sapp-btn-sm"
                      onClick={() =>
                        handleCopy(htmlOutput, 'html', 'HTML table')
                      }
                      disabled={!htmlOutput}
                    >
                      {copiedKey === 'html' ? (
                        <>
                          <CheckIcon
                            weight="bold"
                            size={14}
                            aria-hidden="true"
                          />
                          Copied HTML
                        </>
                      ) : (
                        <>
                          <CopySimpleIcon
                            weight="bold"
                            size={14}
                            aria-hidden="true"
                          />
                          Copy HTML
                        </>
                      )}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="sapp-btn-sm"
                        onClick={handleDownloadMd}
                        disabled={!formattedMarkdown}
                      >
                        <DownloadSimpleIcon
                          weight="bold"
                          size={14}
                          aria-hidden="true"
                        />
                        .md
                      </button>
                      <button
                        type="button"
                        className="sapp-btn-main"
                        style={{ padding: '7px 14px', fontSize: '0.8125rem' }}
                        onClick={() =>
                          handleCopy(
                            formattedMarkdown,
                            'markdown',
                            'Formatted Markdown',
                          )
                        }
                        disabled={!formattedMarkdown}
                      >
                        {copiedKey === 'markdown' ? (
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
                            Copy Markdown
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {!parsed ? (
                <div className="mtf-empty">
                  Paste a Markdown table, CSV, or TSV on the left—or load a
                  sample table to start.
                </div>
              ) : outputTab === 'markdown' ? (
                <pre className="mtf-output-pre">{formattedMarkdown}</pre>
              ) : (
                <div className="mtf-preview-wrap">
                  <table className="mtf-preview-table">
                    <thead>
                      <tr>
                        {parsed.headers.map((header, i) => (
                          <th
                            key={i}
                            style={{
                              textAlign: effectiveAlignments[i] || 'left',
                            }}
                          >
                            {renderInlineMarkdown(header)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {parsed.rows.map((row, rowIdx) => (
                        <tr key={rowIdx}>
                          {row.map((cell, colIdx) => (
                            <td
                              key={colIdx}
                              style={{
                                textAlign:
                                  effectiveAlignments[colIdx] || 'left',
                              }}
                            >
                              {renderInlineMarkdown(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="sapp-grid mtf-section-gap">
          <section className="sapp-card" aria-labelledby="mtf-align-title">
            <div className="sapp-card-head">
              <h2 id="mtf-align-title">Column alignment</h2>
              <div className="mtf-inline-actions">
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={() => handleSetAllAlign('left')}
                  disabled={!parsed}
                >
                  All left
                </button>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={() => handleSetAllAlign('center')}
                  disabled={!parsed}
                >
                  All center
                </button>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={() => handleSetAllAlign('right')}
                  disabled={!parsed}
                >
                  All right
                </button>
              </div>
            </div>

            {parsed ? (
              <div className="mtf-align-grid">
                {parsed.headers.map((header, i) => {
                  const current = effectiveAlignments[i] || 'left';
                  return (
                    <div key={i} className="mtf-col-card">
                      <span className="mtf-col-name" title={header}>
                        <span className="mtf-col-idx">#{i + 1}</span>
                        {header || `Column ${i + 1}`}
                      </span>
                      <div
                        className="mtf-align-btns"
                        role="group"
                        aria-label={`Alignment for ${header || `Column ${i + 1}`}`}
                      >
                        <button
                          type="button"
                          className={`mtf-align-btn${current === 'left' ? ' is-active' : ''}`}
                          aria-pressed={current === 'left'}
                          title="Align left"
                          onClick={() => handleSetColumnAlign(i, 'left')}
                        >
                          <TextAlignLeftIcon
                            weight="bold"
                            size={15}
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          className={`mtf-align-btn${current === 'center' ? ' is-active' : ''}`}
                          aria-pressed={current === 'center'}
                          title="Align center"
                          onClick={() => handleSetColumnAlign(i, 'center')}
                        >
                          <TextAlignCenterIcon
                            weight="bold"
                            size={15}
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          className={`mtf-align-btn${current === 'right' ? ' is-active' : ''}`}
                          aria-pressed={current === 'right'}
                          title="Align right"
                          onClick={() => handleSetColumnAlign(i, 'right')}
                        >
                          <TextAlignRightIcon
                            weight="bold"
                            size={15}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mtf-empty" style={{ minHeight: 110 }}>
                Column alignment controls appear here once a table is parsed.
              </div>
            )}
          </section>

          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="mtf-stats-title">
              <h2 id="mtf-stats-title">Table summary</h2>
              <dl className="sapp-stats">
                <div>
                  <dt>Columns</dt>
                  <dd>{parsed ? parsed.colCount : 0}</dd>
                </div>
                <div>
                  <dt>Data rows</dt>
                  <dd>{parsed ? parsed.rows.length : 0}</dd>
                </div>
                <div>
                  <dt>Characters</dt>
                  <dd>{formattedMarkdown.length}</dd>
                </div>
              </dl>
            </section>

            <section className="sapp-card" aria-labelledby="mtf-origin-title">
              <div className="mtf-origin-card">
                <div className="mtf-origin-icon" aria-hidden="true">
                  <TaxiIcon size={20} weight="fill" />
                </div>
                <div>
                  <h3 id="mtf-origin-title">Origin note · Taxi Driver</h3>
                  <p className="mtf-origin-text">
                    Built at 5:00 AM after watching <em>Taxi Driver</em> (1976)
                    and realizing while writing a review that aligning Markdown
                    pipes by hand is an exercise in futility.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default MarkdownTableFormatterPage;

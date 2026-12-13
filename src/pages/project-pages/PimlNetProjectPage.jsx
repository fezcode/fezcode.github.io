import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckIcon,
  CopyIcon,
  GithubLogoIcon,
  PackageIcon,
} from '@phosphor-icons/react';
import { useAnimation } from '../../context/AnimationContext';
import {
  useAppConfig,
  useThemeFonts,
  AppLoading,
  AppMissing,
  AppSeo,
} from './app-shell';
import '../../styles/project-showcases/PimlNetShowcase.css';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,200..800&family=Sometype+Mono:ital,wght@0,400..700;1,400..700&display=swap';

const LANG_NAMES = {
  csharp: 'C#',
  piml: 'PIML',
  shell: 'shell',
  xml: 'XML',
};

/* ------------------------------------------------------------
 * A small tokenizer for the two languages on this page.
 * Tokens are { t: text, k: kind }; kinds map to .pn-t-<kind>.
 * ------------------------------------------------------------ */

const PIML_INT = /^-?(0|[1-9][0-9]*)$/;
const PIML_FLOAT = /^-?(0|[1-9][0-9]*)\.[0-9]+$/;

function pimlValueKind(value) {
  if (value === 'nil' || value === 'true' || value === 'false') return 'const';
  if (PIML_INT.test(value) || PIML_FLOAT.test(value)) return 'number';
  if (value.length > 1 && value.startsWith('"') && value.endsWith('"'))
    return 'string';
  return 'value';
}

function tokenizePimlLine(line) {
  if (/^\s*#/.test(line)) return [{ t: line, k: 'comment' }];
  const match = /^(\s*)(>)?(\s*)(\([^()]*\))?([\s\S]*)$/.exec(line);
  const [, indent, marker, gap, key, tail] = match;
  const out = [];
  const push = (t, k) => {
    if (t) out.push({ t, k });
  };
  push(indent, 'plain');
  push(marker, 'marker');
  push(gap, 'plain');
  push(key, 'key');
  if (!tail) return out;

  // Inline comments only exist after a key or a list marker; the lines of
  // a multi-line string block are literal content.
  let value = tail;
  let comment = '';
  if (marker || key) {
    const cut = /^(.*?)(\s+#.*)$/.exec(tail);
    if (cut && !/^\s*"/.test(tail)) {
      [, value, comment] = cut;
    }
  }
  const lead = /^\s*/.exec(value)[0];
  const body = value.slice(lead.length).replace(/\s+$/, '');
  const trail = value.slice(lead.length + body.length);
  push(lead, 'plain');
  push(body, marker || key ? pimlValueKind(body) : 'value');
  push(trail, 'plain');
  push(comment, 'comment');
  return out;
}

function tokenizePiml(code) {
  const out = [];
  code.split('\n').forEach((line, index) => {
    if (index > 0) out.push({ t: '\n', k: 'plain' });
    tokenizePimlLine(line).forEach((token) => out.push(token));
  });
  return out;
}

const CS_KEYWORDS = new Set([
  'using',
  'var',
  'new',
  'public',
  'private',
  'sealed',
  'static',
  'class',
  'record',
  'enum',
  'const',
  'void',
  'return',
  'long',
  'int',
  'string',
  'bool',
  'double',
  'object',
  'get',
  'set',
  'true',
  'false',
  'null',
]);
const CS_DECLARERS = ['new', 'class', 'record', 'enum'];
const CS_PATTERN =
  /(\/\/[^\n]*)|("""[\s\S]*?"""|"(?:\\.|[^"\\\n])*")|([A-Za-z_][A-Za-z0-9_]*)|(\d+(?:\.\d+)?)|(\s+)|([\s\S])/g;

function tokenizeCSharp(code) {
  const out = [];
  let prevWord = '';
  let prevChar = '';
  for (const match of code.matchAll(CS_PATTERN)) {
    const text = match[0];
    const rest = code.slice(match.index + text.length);
    if (match[1]) {
      out.push({ t: text, k: 'comment' });
    } else if (match[2]) {
      if (text.startsWith('"""') && text.length >= 6) {
        // A raw string literal: colour what is inside it as PIML.
        out.push({ t: '"""', k: 'string' });
        tokenizePiml(text.slice(3, -3)).forEach((token) => out.push(token));
        out.push({ t: '"""', k: 'string' });
      } else {
        out.push({ t: text, k: 'string' });
      }
    } else if (match[3]) {
      let kind = 'plain';
      if (CS_KEYWORDS.has(text)) {
        kind = 'kw';
      } else if (/^[A-Z]/.test(text)) {
        const after = (/^[ \t]*([\s\S])/.exec(rest) || [])[1] || '';
        if (prevChar === '.') {
          kind = after === '(' || after === '<' ? 'fn' : 'prop';
        } else if (
          (after === '{' && !CS_DECLARERS.includes(prevWord)) ||
          /^[ \t]*=(?!=)/.test(rest)
        ) {
          kind = 'prop';
        } else {
          kind = 'type';
        }
      }
      out.push({ t: text, k: kind });
      prevWord = text;
    } else if (match[4]) {
      out.push({ t: text, k: 'number' });
    } else {
      out.push({ t: text, k: 'plain' });
    }
    if (!match[5]) prevChar = text[text.length - 1];
  }
  return out;
}

function tokenizeXml(code) {
  const out = [];
  const pattern = /("[^"]*")|(<\/?[A-Za-z]+|\/?>)|([A-Za-z]+)(?==)|([\s\S])/g;
  for (const match of code.matchAll(pattern)) {
    let kind = 'plain';
    if (match[1]) kind = 'string';
    else if (match[2]) kind = 'kw';
    else if (match[3]) kind = 'type';
    out.push({ t: match[0], k: kind });
  }
  return out;
}

function tokenizeShell(code) {
  const out = [];
  code.split(/(\s+)/).forEach((part, index) => {
    if (part) out.push({ t: part, k: index === 0 ? 'kw' : 'plain' });
  });
  return out;
}

function tokenize(lang, code) {
  if (lang === 'piml') return tokenizePiml(code);
  if (lang === 'csharp') return tokenizeCSharp(code);
  if (lang === 'xml') return tokenizeXml(code);
  if (lang === 'shell') return tokenizeShell(code);
  return [{ t: code, k: 'plain' }];
}

/** Split a flat token list into one token list per line. */
function toLines(tokens) {
  const lines = [[]];
  tokens.forEach((token) => {
    token.t.split('\n').forEach((part, index) => {
      if (index > 0) lines.push([]);
      if (part) lines[lines.length - 1].push({ t: part, k: token.k });
    });
  });
  return lines;
}

/** The tokens (or parts of tokens) that fall inside [start, end). */
function sliceTokens(tokens, start, end) {
  const out = [];
  let pos = 0;
  tokens.forEach((token) => {
    const from = Math.max(start, pos);
    const to = Math.min(end, pos + token.t.length);
    if (to > from) {
      out.push({ t: token.t.slice(from - pos, to - pos), k: token.k });
    }
    pos += token.t.length;
  });
  return out;
}

function Tokens({ tokens }) {
  return tokens.map((token, index) =>
    token.k === 'plain' ? (
      <React.Fragment key={index}>{token.t}</React.Fragment>
    ) : (
      <span key={index} className={`pn-t-${token.k}`}>
        {token.t}
      </span>
    ),
  );
}

/** Arrow keys, Home and End for a tablist with roving tabindex. */
function handleTabKeys(event, ids, current, select) {
  const index = ids.indexOf(current);
  let next = -1;
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown')
    next = (index + 1) % ids.length;
  else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
    next = (index - 1 + ids.length) % ids.length;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = ids.length - 1;
  if (next < 0) return;
  event.preventDefault();
  select(ids[next]);
  const selector = `[data-tab="${ids[next]}"]`;
  const target = event.currentTarget.querySelector(selector);
  if (target) target.focus();
}

async function writeClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  }
}

function CopyButton({ text, label, compact = false }) {
  const [state, setState] = useState('idle');
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    const ok = await writeClipboard(text);
    setState(ok ? 'copied' : 'failed');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 2000);
  };

  const words = { idle: 'Copy', copied: 'Copied', failed: 'Copy failed' };

  return (
    <button
      type="button"
      className={`pn-copy ${compact ? 'pn-copy-compact' : ''}`}
      data-state={state}
      onClick={copy}
      aria-label={label}
    >
      {state === 'copied' ? (
        <CheckIcon size={15} weight="bold" aria-hidden="true" />
      ) : (
        <CopyIcon size={15} weight="bold" aria-hidden="true" />
      )}
      <span aria-live="polite">{words[state]}</span>
    </button>
  );
}

function CodeBlock({ lang, text, label, marks, copy = false }) {
  const lines = useMemo(() => toLines(tokenize(lang, text)), [lang, text]);
  return (
    <figure className="pn-block">
      <figcaption className="pn-block-head">
        <span className="pn-block-label">{label}</span>
        <span className="pn-block-lang">{LANG_NAMES[lang] || lang}</span>
        {copy && <CopyButton compact text={text} label={`Copy ${label}`} />}
      </figcaption>
      <pre className="pn-code" tabIndex={0} aria-label={label}>
        <code>
          {lines.map((line, index) => {
            const mark = marks ? marks[String(index + 1)] : null;
            return (
              <span
                key={index}
                className={`pn-line ${mark ? `pn-mark-${mark}` : ''}`}
              >
                <Tokens tokens={line} />
                {'\n'}
              </span>
            );
          })}
        </code>
      </pre>
    </figure>
  );
}

function InstallStrip({ options }) {
  const [current, setCurrent] = useState(options[0].id);
  const ids = options.map((option) => option.id);
  const selected =
    options.find((option) => option.id === current) || options[0];

  return (
    <div className="pn-install">
      <div className="pn-install-top">
        <div
          className="pn-install-tabs"
          role="tablist"
          aria-label="Install method"
          onKeyDown={(event) => handleTabKeys(event, ids, current, setCurrent)}
        >
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              role="tab"
              id={`pn-install-tab-${option.id}`}
              data-tab={option.id}
              aria-selected={option.id === current}
              aria-controls="pn-install-panel"
              tabIndex={option.id === current ? 0 : -1}
              onClick={() => setCurrent(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <CopyButton text={selected.code} label={`Copy: ${selected.label}`} />
      </div>
      <div
        className="pn-install-panel"
        role="tabpanel"
        id="pn-install-panel"
        aria-labelledby={`pn-install-tab-${selected.id}`}
      >
        <pre
          className="pn-install-code"
          tabIndex={0}
          aria-label={selected.label}
        >
          <code>
            {selected.lang === 'shell' && (
              <span className="pn-prompt" aria-hidden="true">
                {'> '}
              </span>
            )}
            <Tokens tokens={tokenize(selected.lang, selected.code)} />
          </code>
        </pre>
      </div>
    </div>
  );
}

function RosettaPane({ lang, side, role, active, onActive }) {
  return (
    <figure
      className={`pn-pane pn-pane-${lang}`}
      aria-label={`${side.title}: ${side.file}`}
    >
      <figcaption className="pn-pane-head">
        <span className="pn-pane-title">{side.title}</span>
        <span className="pn-pane-file">{side.file}</span>
        <span className={`pn-pane-role pn-pane-role-${role}`}>{role}</span>
      </figcaption>
      <pre className="pn-code pn-pane-code">
        <code>
          {side.lines.map((segments, lineIndex) => {
            const text = segments.map((segment) => segment.t).join('');
            const tokens =
              lang === 'piml' ? tokenizePimlLine(text) : tokenizeCSharp(text);
            const lit = segments.some(
              (segment) => segment.id && segment.id === active,
            );
            let pos = 0;
            return (
              <span
                key={lineIndex}
                className={`pn-line ${lit ? 'pn-line-on' : ''}`}
              >
                {segments.map((segment, segmentIndex) => {
                  const start = pos;
                  pos += segment.t.length;
                  const part = sliceTokens(tokens, start, pos);
                  if (!segment.id) {
                    return <Tokens key={segmentIndex} tokens={part} />;
                  }
                  return (
                    <button
                      key={segmentIndex}
                      type="button"
                      className="pn-link"
                      aria-pressed={segment.id === active}
                      aria-describedby="pn-rosetta-note"
                      onMouseEnter={() => onActive(segment.id)}
                      onFocus={() => onActive(segment.id)}
                      onClick={() => onActive(segment.id)}
                    >
                      <Tokens tokens={part} />
                    </button>
                  );
                })}
                {'\n'}
              </span>
            );
          })}
        </code>
      </pre>
    </figure>
  );
}

function Rosetta({ data }) {
  const [active, setActive] = useState(null);
  const [direction, setDirection] = useState(data.directions[0].id);
  const flow =
    data.directions.find((item) => item.id === direction) || data.directions[0];
  const pair = data.pairs.find((item) => item.id === active);

  return (
    <section className="pn-rosetta" aria-labelledby="pn-rosetta-title">
      <div className="pn-wrap">
        <div className="pn-rosetta-head">
          <div>
            <p className="pn-key-label">({data.label})</p>
            <h2 id="pn-rosetta-title">{data.title}</h2>
          </div>
          <p className="pn-rosetta-intro">{data.intro}</p>
        </div>

        <div className="pn-flow">
          <div
            className="pn-flow-switch"
            role="group"
            aria-label="Round trip direction"
          >
            {data.directions.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={item.id === direction}
                onClick={() => setDirection(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <code className="pn-flow-call">
            <Tokens tokens={tokenizeCSharp(flow.call)} />
          </code>
          <p className="pn-flow-note" aria-live="polite">
            {flow.note}
          </p>
        </div>

        <div
          className={`pn-panes pn-panes-${flow.id}`}
          onMouseLeave={() => setActive(null)}
        >
          <RosettaPane
            lang="piml"
            side={data.piml}
            role={flow.from === 'piml' ? 'in' : 'out'}
            active={active}
            onActive={setActive}
          />
          <div className="pn-gutter" aria-hidden="true">
            <span className="pn-gutter-arrow">
              <ArrowRightIcon size={22} weight="bold" />
            </span>
          </div>
          <RosettaPane
            lang="csharp"
            side={data.csharp}
            role={flow.from === 'csharp' ? 'in' : 'out'}
            active={active}
            onActive={setActive}
          />
        </div>

        <div
          className={`pn-note ${pair ? 'pn-note-on' : ''}`}
          id="pn-rosetta-note"
          aria-live="polite"
        >
          {pair ? (
            <>
              <p className="pn-note-pair">
                <code>{pair.piml || 'no key'}</code>
                <ArrowRightIcon size={14} weight="bold" aria-hidden="true" />
                <code>{pair.csharp}</code>
              </p>
              <p className="pn-note-text">{pair.note}</p>
            </>
          ) : (
            <p className="pn-note-text">{data.hint}</p>
          )}
        </div>
        <p className="pn-rosetta-source">{data.source}</p>
      </div>
    </section>
  );
}

function Capabilities({ intro, items }) {
  const [current, setCurrent] = useState(items[0].id);
  const ids = items.map((item) => item.id);
  const tab = items.find((item) => item.id === current) || items[0];
  const panes = tab.panes || [];

  return (
    <section className="pn-caps pn-wrap" aria-labelledby="pn-caps-title">
      <div className="pn-section-head">
        <p className="pn-key-label">({intro.label})</p>
        <h2 id="pn-caps-title">{intro.title}</h2>
        <p>{intro.body}</p>
      </div>

      <div
        className="pn-tabs"
        role="tablist"
        aria-label="Library capabilities"
        onKeyDown={(event) => handleTabKeys(event, ids, current, setCurrent)}
      >
        {items.map((item, index) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`pn-cap-tab-${item.id}`}
            data-tab={item.id}
            aria-selected={item.id === current}
            aria-controls="pn-cap-panel"
            tabIndex={item.id === current ? 0 : -1}
            onClick={() => setCurrent(item.id)}
          >
            <span className="pn-tab-index" aria-hidden="true">
              {`> 0${index + 1}`}
            </span>
            <span className="pn-tab-name">{item.label}</span>
            {item.badge && <span className="pn-tab-badge">{item.badge}</span>}
          </button>
        ))}
      </div>

      <div
        className="pn-cap-panel"
        role="tabpanel"
        id="pn-cap-panel"
        aria-labelledby={`pn-cap-tab-${tab.id}`}
        key={tab.id}
      >
        <div className="pn-cap-copy">
          <h3>{tab.title}</h3>
          <p>{tab.body}</p>
          <ul className="pn-points">
            {tab.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          {tab.chips && (
            <div className="pn-chips">
              <p className="pn-mini-label">{tab.chipsLabel}</p>
              <ul>
                {tab.chips.map((chip) => (
                  <li key={chip}>{chip}</li>
                ))}
              </ul>
            </div>
          )}
          {tab.table && (
            <table className="pn-table">
              <caption>{tab.tableLabel}</caption>
              <thead>
                <tr>
                  <th scope="col">Unquoted text</th>
                  <th scope="col">Becomes</th>
                </tr>
              </thead>
              <tbody>
                {tab.table.map((row) => (
                  <tr key={row.from}>
                    <td>{row.from}</td>
                    <td>{row.to}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="pn-cap-code">
          <CodeBlock
            copy
            lang={tab.code.lang}
            text={tab.code.text}
            label={tab.code.label}
          />
          {panes.length > 0 && (
            <div className={`pn-results pn-results-${panes.length}`}>
              {panes.map((pane) => (
                <CodeBlock
                  key={pane.label}
                  lang={pane.lang}
                  text={pane.text}
                  label={pane.label}
                  marks={pane.marks}
                />
              ))}
            </div>
          )}
          {tab.legend && (
            <ul className="pn-legend">
              {tab.legend.map((entry) => (
                <li key={entry.mark}>
                  <span
                    className={`pn-legend-swatch pn-mark-${entry.mark}`}
                    aria-hidden="true"
                  />
                  {entry.label}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function ClosingLink({ link }) {
  const inner = (
    <>
      <span className="pn-close-icon" aria-hidden="true">
        {link.id === 'repo' && <GithubLogoIcon size={26} weight="fill" />}
        {link.id === 'nuget' && <PackageIcon size={26} weight="fill" />}
        {link.id === 'spec' && <span className="pn-close-glyph">( )</span>}
      </span>
      <span className="pn-close-label">{link.label}</span>
      <span className="pn-close-detail">{link.detail}</span>
      {link.to ? (
        <ArrowRightIcon size={24} weight="bold" aria-hidden="true" />
      ) : (
        <ArrowUpRightIcon size={24} weight="bold" aria-hidden="true" />
      )}
    </>
  );
  if (link.to) {
    return (
      <Link className="pn-close-link" to={link.to}>
        {inner}
      </Link>
    );
  }
  return (
    <a
      className="pn-close-link"
      href={link.href}
      target="_blank"
      rel="noreferrer"
    >
      {inner}
    </a>
  );
}

export default function PimlNetProjectPage() {
  const { cfg, project, loading, failed } = useAppConfig();
  useThemeFonts(FONTS, 'piml-net-showcase');
  const { reduceMotion } = useAnimation();

  if (loading) return <AppLoading />;
  if (failed || !cfg)
    return <AppMissing background="#F5F2E9" color="#15101F" />;

  const dot = cfg.name.indexOf('.');
  const head = dot > 0 ? cfg.name.slice(0, dot) : cfg.name;
  const tail = dot > 0 ? cfg.name.slice(dot) : '';

  return (
    <div className={`pn-root ${reduceMotion ? 'pn-motion-off' : ''}`}>
      <AppSeo cfg={cfg} project={project} />
      <a className="pn-skip" href="#pn-main">
        Skip to content
      </a>

      <header className="pn-nav pn-wrap">
        <Link to="/projects" className="pn-back">
          <ArrowLeftIcon size={16} weight="bold" aria-hidden="true" />
          All projects
        </Link>
        <span className="pn-nav-mark" aria-hidden="true">
          ({head}) {tail}
        </span>
        <a
          className="pn-nav-get"
          href={cfg.download}
          target="_blank"
          rel="noreferrer"
        >
          NuGet
          <ArrowUpRightIcon size={15} weight="bold" aria-hidden="true" />
        </a>
      </header>

      <main id="pn-main">
        <section className="pn-hero pn-wrap" aria-labelledby="pn-title">
          <p className="pn-hero-comment">{cfg.hero.comment}</p>
          <h1 className="pn-wordmark" id="pn-title" aria-label={cfg.name}>
            <span className="pn-wordmark-key" aria-hidden="true">
              ({head})
            </span>
            <span className="pn-wordmark-value" aria-hidden="true">
              {tail}
            </span>
            <span className="pn-caret" aria-hidden="true" />
          </h1>
          <div className="pn-hero-grid">
            <div className="pn-hero-copy">
              <p className="pn-tagline">{cfg.tagline}</p>
              <p className="pn-subtitle">{cfg.subtitle}</p>
              <ul className="pn-facts">
                {cfg.version && <li>v{cfg.version}</li>}
                {cfg.hero.facts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </div>
            <InstallStrip options={cfg.install} />
          </div>
        </section>

        <Rosetta data={cfg.rosetta} />

        <Capabilities intro={cfg.capabilitiesIntro} items={cfg.capabilities} />

        <section className="pn-conf pn-wrap" aria-labelledby="pn-conf-title">
          <div className="pn-section-head">
            <p className="pn-key-label">({cfg.conformance.label})</p>
            <h2 id="pn-conf-title">{cfg.conformance.title}</h2>
          </div>
          <dl className="pn-conf-grid">
            {cfg.conformance.items.map((item) => (
              <div className="pn-conf-cell" key={item.key}>
                <dt>({item.key})</dt>
                <dd>
                  {item.list ? (
                    <ul className="pn-conf-list">
                      {item.list.map((entry) => (
                        <li key={entry}>{entry}</li>
                      ))}
                    </ul>
                  ) : (
                    <span className="pn-conf-value">{item.value}</span>
                  )}
                  <span className="pn-conf-detail">{item.detail}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="pn-close pn-wrap" aria-label="Links">
          {cfg.links.map((link) => (
            <ClosingLink key={link.id} link={link} />
          ))}
        </section>
      </main>

      <footer className="pn-footer pn-wrap">
        <Link to="/projects" className="pn-back">
          <ArrowLeftIcon size={15} weight="bold" aria-hidden="true" />
          Back to projects
        </Link>
        <span>
          {cfg.name}
          {cfg.version ? ` v${cfg.version}` : ''} / {cfg.license}
        </span>
        <span>PIML spec v{cfg.specVersion}</span>
      </footer>
    </div>
  );
}

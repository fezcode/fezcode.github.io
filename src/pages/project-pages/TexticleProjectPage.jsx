import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  CaretDownIcon,
  CaretUpIcon,
  DownloadSimpleIcon,
  FileTextIcon,
  FolderOpenIcon,
  GithubLogoIcon,
  ListIcon,
  MagnifyingGlassIcon,
  SidebarSimpleIcon,
  XIcon,
} from '@phosphor-icons/react';
import { useAnimation } from '../../context/AnimationContext';
import {
  useAppConfig,
  useThemeFonts,
  AppLoading,
  AppMissing,
  AppSeo,
} from './app-shell';
import '../../styles/project-showcases/TexticleShowcase.css';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..900;1,9..144,400..900&family=Courier+Prime:ital,wght@0,400;0,700;1,400;1,700&display=swap';

/* Inline markup understood inside app.txt strings:
 * **strong**, `code`, [[key]] and [label](href). */
const INLINE = /(\*\*.+?\*\*|`[^`]+`|\[\[.+?\]\](?!\])|\[[^\]]+\]\([^)]+\))/g;
const LINK = /^\[([^\]]+)\]\(([^)]+)\)$/;

function parseInline(raw) {
  return String(raw ?? '')
    .split(INLINE)
    .filter(Boolean)
    .map((chunk) => {
      if (chunk.length > 4 && chunk.startsWith('**') && chunk.endsWith('**')) {
        return { kind: 'strong', text: chunk.slice(2, -2) };
      }
      if (chunk.length > 4 && chunk.startsWith('[[') && chunk.endsWith(']]')) {
        return { kind: 'kbd', text: chunk.slice(2, -2) };
      }
      if (chunk.length > 2 && chunk.startsWith('`') && chunk.endsWith('`')) {
        return { kind: 'code', text: chunk.slice(1, -1) };
      }
      const link = LINK.exec(chunk);
      if (link) return { kind: 'link', text: link[1], href: link[2] };
      return { kind: 'text', text: chunk };
    });
}

/* Turns one file from app.txt into numbered lines, with every find match
 * split out and given its position among the results. */
function prepareDoc(doc, needle, prefix) {
  let hit = 0;
  let ln = 0;
  let words = 0;
  let chars = 0;
  let headings = 0;

  const next = () => {
    ln += 1;
    return ln;
  };

  const split = (raw) => {
    const text = String(raw ?? '');
    words += (text.match(/\S+/g) || []).length;
    chars += text.length;
    if (!needle) return [{ text, hit: -1 }];
    const lower = text.toLowerCase();
    const parts = [];
    let from = 0;
    let at = lower.indexOf(needle);
    while (at !== -1) {
      if (at > from) parts.push({ text: text.slice(from, at), hit: -1 });
      parts.push({ text: text.slice(at, at + needle.length), hit });
      hit += 1;
      from = at + needle.length;
      at = lower.indexOf(needle, from);
    }
    if (from < text.length) parts.push({ text: text.slice(from), hit: -1 });
    return parts;
  };

  const rich = (text) =>
    parseInline(text).map((seg) => ({ ...seg, parts: split(seg.text) }));

  const blocks = (doc.blocks || []).map((block, index) => {
    const base = { key: index, gap: index > 0 ? next() : 0 };
    switch (block.type) {
      case 'h1':
      case 'h2':
      case 'h3': {
        const id = `${prefix}-${headings}`;
        headings += 1;
        return {
          ...base,
          type: 'heading',
          level: Number(block.type.slice(1)),
          id,
          ln: next(),
          segs: rich(block.text),
        };
      }
      case 'list':
        return {
          ...base,
          type: 'list',
          items: (block.items || []).map((item) => ({
            ln: next(),
            segs: rich(item),
          })),
        };
      case 'code': {
        const open = next();
        const lines = (block.lines || []).map((line) => ({
          ln: next(),
          parts: split(line),
        }));
        return {
          ...base,
          type: 'code',
          lang: block.lang || '',
          open,
          lines,
          close: next(),
        };
      }
      case 'table': {
        const head = { ln: next(), cells: (block.head || []).map(rich) };
        const rows = (block.rows || []).map((row) => ({
          ln: next(),
          cells: row.map(rich),
        }));
        return { ...base, type: 'table', head, rows };
      }
      case 'image':
        return {
          ...base,
          type: 'image',
          ln: next(),
          src: block.src,
          alt: block.alt || '',
          width: block.width,
          height: block.height,
          caption: rich(block.caption || ''),
        };
      case 'cta':
        return { ...base, type: 'cta', ln: next() };
      default:
        return { ...base, type: 'p', ln: next(), segs: rich(block.text) };
    }
  });

  return { blocks, total: hit, lines: ln, words, chars };
}

function readHash() {
  if (typeof window === 'undefined') return '';
  try {
    return decodeURIComponent(window.location.hash.replace(/^#/, ''));
  } catch {
    return '';
  }
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function Ln({ n }) {
  return (
    <span className="tx-ln" aria-hidden="true">
      {n}
    </span>
  );
}

function Parts({ parts, active }) {
  return parts.map((part, index) =>
    part.hit < 0 ? (
      <React.Fragment key={index}>{part.text}</React.Fragment>
    ) : (
      <mark
        key={index}
        className="tx-hit"
        data-active={part.hit === active ? 'true' : undefined}
      >
        {part.text}
      </mark>
    ),
  );
}

function Rich({ segs, active, links }) {
  return segs.map((seg, index) => {
    const inner = <Parts parts={seg.parts} active={active} />;
    if (seg.kind === 'strong') return <strong key={index}>{inner}</strong>;
    if (seg.kind === 'kbd') {
      return (
        <kbd key={index} className="tx-kbd">
          {inner}
        </kbd>
      );
    }
    if (seg.kind === 'code') {
      return (
        <code key={index} className="tx-code">
          {inner}
        </code>
      );
    }
    if (seg.kind === 'link') {
      const href = links[seg.href] || seg.href;
      if (href.startsWith('#')) {
        return (
          <a key={index} className="tx-link" href={href}>
            {inner}
          </a>
        );
      }
      return (
        <a
          key={index}
          className="tx-link"
          href={href}
          target="_blank"
          rel="noreferrer"
        >
          {inner}
        </a>
      );
    }
    return <React.Fragment key={index}>{inner}</React.Fragment>;
  });
}

function DocBlock({ block, active, links, cfg }) {
  const cta = cfg.cta || {};

  if (block.type === 'heading') {
    const Tag = `h${block.level}`;
    return (
      <div className={`tx-line tx-line-h${block.level}`}>
        <Ln n={block.ln} />
        <Tag
          id={block.id}
          className={`tx-cell tx-h tx-h${block.level}`}
          data-tx-heading=""
          tabIndex={-1}
        >
          <span className="tx-hash" aria-hidden="true">
            {'#'.repeat(block.level)}
          </span>
          <Rich segs={block.segs} active={active} links={links} />
        </Tag>
      </div>
    );
  }

  if (block.type === 'list') {
    return (
      <ul className="tx-list">
        {block.items.map((item) => (
          <li key={item.ln} className="tx-line">
            <Ln n={item.ln} />
            <span className="tx-cell tx-li">
              <Rich segs={item.segs} active={active} links={links} />
            </span>
          </li>
        ))}
      </ul>
    );
  }

  if (block.type === 'code') {
    return (
      <div className="tx-codeblock">
        <div className="tx-line" aria-hidden="true">
          <Ln n={block.open} />
          <span className="tx-cell tx-fence">```{block.lang}</span>
        </div>
        <pre className="tx-pre">
          {block.lines.map((line) => (
            <span key={line.ln} className="tx-line">
              <Ln n={line.ln} />
              <code className="tx-codeline">
                <Parts parts={line.parts} active={active} />
              </code>
            </span>
          ))}
        </pre>
        <div className="tx-line" aria-hidden="true">
          <Ln n={block.close} />
          <span className="tx-cell tx-fence">```</span>
        </div>
      </div>
    );
  }

  if (block.type === 'table') {
    return (
      <div className="tx-table-wrap">
        <table className="tx-table">
          <thead>
            <tr>
              <td className="tx-ln" aria-hidden="true">
                {block.head.ln}
              </td>
              {block.head.cells.map((cell, index) => (
                <th key={index} scope="col">
                  <Rich segs={cell} active={active} links={links} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row) => (
              <tr key={row.ln}>
                <td className="tx-ln" aria-hidden="true">
                  {row.ln}
                </td>
                {row.cells.map((cell, index) => (
                  <td key={index}>
                    <Rich segs={cell} active={active} links={links} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (block.type === 'image') {
    return (
      <div className="tx-line tx-line-top">
        <Ln n={block.ln} />
        <figure className="tx-cell tx-figure">
          <img
            src={block.src}
            width={block.width}
            height={block.height}
            alt={block.alt}
            loading="lazy"
          />
          <figcaption>
            <Rich segs={block.caption} active={active} links={links} />
          </figcaption>
        </figure>
      </div>
    );
  }

  if (block.type === 'cta') {
    return (
      <div className="tx-line tx-line-top">
        <Ln n={block.ln} />
        <div className="tx-cell tx-cta">
          <a
            className="tx-btn"
            href={cfg.download}
            target="_blank"
            rel="noreferrer"
          >
            <DownloadSimpleIcon size={18} weight="bold" aria-hidden="true" />
            {cta.download || 'Download'}
          </a>
          <a
            className="tx-btn tx-btn-ghost"
            href={cfg.repo}
            target="_blank"
            rel="noreferrer"
          >
            <GithubLogoIcon size={18} weight="bold" aria-hidden="true" />
            {cta.repo || 'Source'}
          </a>
          <p className="tx-cta-note">
            v{cfg.version}
            {cta.note ? ` · ${cta.note}` : ''}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="tx-line">
      <Ln n={block.ln} />
      <p className="tx-cell tx-p">
        <Rich segs={block.segs} active={active} links={links} />
      </p>
    </div>
  );
}

export default function TexticleProjectPage() {
  const { cfg, project, loading, failed } = useAppConfig();
  useThemeFonts(FONTS, 'texticle-showcase');
  const { reduceMotion } = useAnimation();

  const [hash, setHash] = useState(readHash);
  const [panel, setPanel] = useState('');
  const [findOpen, setFindOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [hitIndex, setHitIndex] = useState(0);
  const [spy, setSpy] = useState('');

  const rootRef = useRef(null);
  const bodyRef = useRef(null);
  const docRef = useRef(null);
  const inputRef = useRef(null);
  const findButtonRef = useRef(null);

  const files = cfg?.files;
  const doc = files?.find((file) => file.name === hash) || files?.[0] || null;
  const docName = doc?.name || '';
  const needle = findOpen && query.trim() ? query.toLowerCase() : '';

  const prepared = useMemo(
    () =>
      doc
        ? prepareDoc(doc, needle, `tx-${doc.name.replace(/[^a-z0-9]+/gi, '-')}`)
        : null,
    [doc, needle],
  );

  const total = prepared?.total || 0;
  const activeHit = total ? ((hitIndex % total) + total) % total : -1;

  const outline = useMemo(
    () =>
      (prepared?.blocks || [])
        .filter((block) => block.type === 'heading')
        .map((block) => ({
          id: block.id,
          level: block.level,
          text: block.segs.map((seg) => seg.text).join(''),
        })),
    [prepared],
  );
  const activeHeading = outline.some((item) => item.id === spy)
    ? spy
    : outline[0]?.id;

  const links = useMemo(
    () => ({ '@download': cfg?.download, '@repo': cfg?.repo }),
    [cfg],
  );

  const openFind = useCallback(() => {
    setFindOpen(true);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
  }, []);

  const closeFind = () => {
    setFindOpen(false);
    findButtonRef.current?.focus();
  };

  const step = (direction) => {
    if (!total) return;
    setHitIndex((current) => (((current + direction) % total) + total) % total);
  };

  // The open file lives in the URL hash, so a file can be linked to.
  useEffect(() => {
    const onHash = () => {
      setHash(readHash());
      setHitIndex(0);
      setPanel('');
      const root = rootRef.current;
      if (root && root.getBoundingClientRect().top < 0) root.scrollIntoView();
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // "/" opens the find bar; Ctrl+F stays with the browser.
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      const el = event.target;
      if (
        el instanceof HTMLElement &&
        (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
      ) {
        return;
      }
      event.preventDefault();
      openFind();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openFind]);

  // Outline scroll-spy: the last heading that has passed under the bar.
  useEffect(() => {
    if (!docName) return undefined;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const nodes = rootRef.current?.querySelectorAll('[data-tx-heading]');
      if (!nodes || !nodes.length) return;
      let current = nodes[0].id;
      nodes.forEach((node) => {
        if (node.getBoundingClientRect().top <= 190) current = node.id;
      });
      // The site scrolls on <body>, not the window; fall back to the root.
      const root = document.documentElement;
      const page =
        root.scrollHeight > root.clientHeight + 4 ? root : document.body;
      if (page.scrollTop + page.clientHeight >= page.scrollHeight - 4) {
        current = nodes[nodes.length - 1].id;
      }
      setSpy(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const scrollOpts = { passive: true, capture: true };
    window.addEventListener('scroll', onScroll, scrollOpts);
    window.addEventListener('resize', onScroll);
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll, scrollOpts);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [docName]);

  // Bring the active match into view, as the editor does.
  useEffect(() => {
    if (activeHit < 0) return;
    const mark = rootRef.current?.querySelector('mark[data-active="true"]');
    if (mark) {
      mark.scrollIntoView({
        block: 'nearest',
        behavior: reduceMotion || prefersReducedMotion() ? 'auto' : 'smooth',
      });
    }
  }, [activeHit, needle, docName, reduceMotion]);

  if (loading) return <AppLoading />;
  if (failed || !cfg || !doc || !prepared) {
    return <AppMissing background="#f6eedd" color="#1d1712" />;
  }

  const cta = cfg.cta || {};
  const workspace = cfg.workspace || cfg.name;
  const motionOff = Boolean(reduceMotion);

  const togglePanel = (name) => {
    const opening = panel !== name;
    setPanel(opening ? name : '');
    if (!opening) return;
    requestAnimationFrame(() => {
      const body = bodyRef.current;
      if (body && body.getBoundingClientRect().top < 0) body.scrollIntoView();
    });
  };

  const jumpTo = (id) => {
    setPanel('');
    setSpy(id);
    requestAnimationFrame(() => {
      const heading = document.getElementById(id);
      if (!heading) return;
      heading.scrollIntoView({
        block: 'start',
        behavior: motionOff || prefersReducedMotion() ? 'auto' : 'smooth',
      });
      heading.focus({ preventScroll: true });
    });
  };

  const onFindKey = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      step(event.shiftKey ? -1 : 1);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeFind();
    }
  };

  let countLabel = 'Type to search';
  if (query.trim()) {
    countLabel = total ? `Match ${activeHit + 1} of ${total}` : 'No matches';
  }

  return (
    <div
      ref={rootRef}
      className={`tx-root${findOpen ? ' tx-finding' : ''}${
        motionOff ? ' tx-motion-off' : ''
      }`}
    >
      <AppSeo cfg={cfg} project={project} />
      <button
        type="button"
        className="tx-skip"
        onClick={() => docRef.current?.focus()}
      >
        Skip to the document
      </button>

      <header className="tx-title">
        <Link to="/projects" className="tx-title-link">
          <ArrowLeftIcon size={15} weight="bold" aria-hidden="true" />
          Projects
        </Link>
        <p className="tx-brand">
          <img src={cfg.mark} width="256" height="256" alt="" />
          <span>{cfg.name}</span>
          <span className="tx-brand-ws">{workspace}</span>
        </p>
        <a
          className="tx-title-link tx-title-repo"
          href={cfg.repo}
          target="_blank"
          rel="noreferrer"
        >
          <GithubLogoIcon size={16} weight="bold" aria-hidden="true" />
          Source
        </a>
      </header>

      <div className="tx-bar">
        <div className="tx-bar-row">
          <div className="tx-bar-lead">
            <button
              type="button"
              className="tx-tool tx-tool-tree"
              aria-label="Files"
              aria-expanded={panel === 'tree'}
              aria-controls="tx-tree"
              onClick={() => togglePanel('tree')}
            >
              <SidebarSimpleIcon size={18} aria-hidden="true" />
              <span>Files</span>
            </button>
            <span className="tx-bar-ws">
              <FolderOpenIcon size={17} weight="fill" aria-hidden="true" />
              {workspace}
            </span>
          </div>
          <p className="tx-tab">
            <FileTextIcon size={16} aria-hidden="true" />
            <span>{doc.name}</span>
          </p>
          <div className="tx-bar-end">
            <button
              type="button"
              className="tx-tool tx-tool-outline"
              aria-label="Outline"
              aria-expanded={panel === 'outline'}
              aria-controls="tx-outline"
              onClick={() => togglePanel('outline')}
            >
              <ListIcon size={18} aria-hidden="true" />
              <span>Outline</span>
            </button>
            <button
              type="button"
              ref={findButtonRef}
              className="tx-tool tx-tool-find"
              aria-label="Find in this file"
              aria-expanded={findOpen}
              aria-keyshortcuts="/"
              onClick={() => (findOpen ? closeFind() : openFind())}
            >
              <MagnifyingGlassIcon size={18} weight="bold" aria-hidden="true" />
              <span>Find</span>
              <kbd className="tx-tool-key" aria-hidden="true">
                /
              </kbd>
            </button>
          </div>
        </div>

        {findOpen && (
          <div className="tx-find" role="search">
            <label className="tx-sr" htmlFor="tx-find-input">
              Find in {doc.name}
            </label>
            <input
              id="tx-find-input"
              ref={inputRef}
              className="tx-find-input"
              type="text"
              value={query}
              placeholder={`Find in ${doc.name}`}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => {
                setQuery(event.target.value);
                setHitIndex(0);
              }}
              onKeyDown={onFindKey}
            />
            <output
              className="tx-find-count"
              htmlFor="tx-find-input"
              aria-live="polite"
            >
              {countLabel}
            </output>
            <button
              type="button"
              className="tx-find-btn"
              aria-label="Previous match"
              disabled={!total}
              onClick={() => step(-1)}
            >
              <CaretUpIcon size={17} weight="bold" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="tx-find-btn"
              aria-label="Next match"
              disabled={!total}
              onClick={() => step(1)}
            >
              <CaretDownIcon size={17} weight="bold" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="tx-find-btn"
              aria-label="Close find"
              onClick={closeFind}
            >
              <XIcon size={17} weight="bold" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div className="tx-body" ref={bodyRef}>
        <aside
          id="tx-tree"
          className={`tx-tree${panel === 'tree' ? ' tx-open' : ''}`}
        >
          <div className="tx-panel-in">
            <p className="tx-panel-label">Explorer</p>
            <p className="tx-ws">
              <FolderOpenIcon size={18} weight="fill" aria-hidden="true" />
              {workspace}
            </p>
            <nav aria-label={`Files in ${workspace}`}>
              <ul className="tx-files">
                {files.map((file) => (
                  <li key={file.name}>
                    <a
                      className="tx-file"
                      href={`#${file.name}`}
                      aria-current={file.name === doc.name ? 'page' : undefined}
                      onClick={() => setPanel('')}
                    >
                      <FileTextIcon size={17} aria-hidden="true" />
                      {file.name}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="tx-colophon">
              <img
                src={cfg.mark}
                width="256"
                height="256"
                alt={`${cfg.name} app mark`}
                loading="lazy"
              />
              <p className="tx-colophon-name">
                {cfg.name} <span>v{cfg.version}</span>
              </p>
              <p>{cfg.subtitle}</p>
              <ul className="tx-chips">
                {[...(cfg.platforms || []), ...(cfg.stack || [])].map(
                  (item) => (
                    <li key={item}>{item}</li>
                  ),
                )}
              </ul>
            </div>
          </div>
        </aside>

        <aside
          id="tx-outline"
          className={`tx-outline${panel === 'outline' ? ' tx-open' : ''}`}
        >
          <div className="tx-panel-in">
            <p className="tx-panel-label">Outline</p>
            <nav aria-label={`Headings in ${doc.name}`}>
              <ul className="tx-outs">
                {outline.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`tx-out tx-out-${item.level}`}
                      aria-current={
                        item.id === activeHeading ? 'location' : undefined
                      }
                      onClick={() => jumpTo(item.id)}
                    >
                      {item.text}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
            <p className="tx-panel-hint">
              Press <kbd className="tx-kbd">/</kbd> to find in this file.
            </p>
          </div>
        </aside>

        <main className="tx-main">
          <article
            key={doc.name}
            ref={docRef}
            className="tx-doc"
            tabIndex={-1}
            aria-label={doc.name}
          >
            {prepared.blocks.map((block) => (
              <React.Fragment key={block.key}>
                {block.gap > 0 && (
                  <div className="tx-line tx-blank" aria-hidden="true">
                    <Ln n={block.gap} />
                  </div>
                )}
                <DocBlock
                  block={block}
                  active={activeHit}
                  links={links}
                  cfg={cfg}
                />
              </React.Fragment>
            ))}
          </article>
        </main>
      </div>

      <footer className="tx-status">
        <span className="tx-status-path">
          {workspace}/{doc.name}
        </span>
        <span className="tx-status-mid">{prepared.lines} lines</span>
        <span className="tx-status-mid">{prepared.words} words</span>
        <span className="tx-status-opt">{prepared.chars} characters</span>
        <span className="tx-status-opt">UTF-8</span>
        <span className="tx-status-opt">LF</span>
        <a
          className="tx-status-get"
          href={cfg.download}
          target="_blank"
          rel="noreferrer"
        >
          <DownloadSimpleIcon size={16} weight="bold" aria-hidden="true" />
          {cta.short || 'Download'}
          <span>v{cfg.version}</span>
          <ArrowUpRightIcon size={14} weight="bold" aria-hidden="true" />
        </a>
      </footer>
    </div>
  );
}

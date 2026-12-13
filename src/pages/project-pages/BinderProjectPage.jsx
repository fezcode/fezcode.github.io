import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  CaretLeftIcon,
  CaretRightIcon,
  DownloadSimpleIcon,
  GithubLogoIcon,
} from '@phosphor-icons/react';
import { useAnimation } from '../../context/AnimationContext';
import {
  useAppConfig,
  useThemeFonts,
  AppLoading,
  AppMissing,
  AppSeo,
} from './app-shell';
import '../../styles/project-showcases/BinderShowcase.css';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..700&family=Onest:wght@400;500;600;700&family=Spline+Sans+Mono:wght@400;500&display=swap';

const NARROW_QUERY = '(max-width: 760px)';

const isNarrow = () =>
  typeof window !== 'undefined' && window.matchMedia(NARROW_QUERY).matches;

/** Turns `backticked` runs into <code>, leaving the rest as plain text. */
function rich(text) {
  return String(text)
    .split('`')
    .map((part, index) =>
      index % 2 === 1 ? <code key={index}>{part}</code> : part,
    );
}

function Combo({ combo }) {
  return (
    <span className="bn-combo">
      {combo.split('+').map((key, index) => (
        <React.Fragment key={`${key}-${index}`}>
          {index > 0 && (
            <span className="bn-plus" aria-hidden="true">
              +
            </span>
          )}
          <kbd>{key}</kbd>
        </React.Fragment>
      ))}
    </span>
  );
}

function KeyRows({ keys }) {
  return (
    <dl className="bn-keys">
      {keys.map((row) => (
        <div className="bn-key-row" key={row.action}>
          <dt>{row.action}</dt>
          <dd>
            {row.combos.map((combo, index) => (
              <React.Fragment key={combo}>
                {index > 0 && <span className="bn-slash">/</span>}
                <Combo combo={combo} />
              </React.Fragment>
            ))}
            {row.note && <span className="bn-key-note">{row.note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Preview({ item, section, eager }) {
  const chipClass = item.monoChips ? 'bn-chips bn-chips-mono' : 'bn-chips';
  return (
    <div className="bn-preview-body" key={item.id}>
      {item.shot ? (
        <figure className="bn-shot">
          <img
            src={item.shot.src}
            alt={item.shot.alt}
            width={item.shot.width}
            height={item.shot.height}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
          />
          <figcaption>
            <a href={item.shot.src} target="_blank" rel="noreferrer">
              Open the screenshot full size <ArrowUpRightIcon size={14} />
            </a>
          </figcaption>
        </figure>
      ) : (
        <div className="bn-card">
          <span className="bn-card-mark" aria-hidden="true">
            {section.name}
          </span>
          <p className="bn-card-pull">{rich(item.pull || item.name)}</p>
          {item.chips && (
            <ul className={chipClass}>
              {item.chips.map((chip) => (
                <li key={chip}>{chip}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="bn-info">
        <p className="bn-kind">
          <span
            className="bn-dot"
            style={{ '--bn-tint': section.tint }}
            aria-hidden="true"
          />
          {item.kind}
        </p>
        <h3>{item.name}</h3>
        {item.shot && item.pull && (
          <p className="bn-info-pull">{rich(item.pull)}</p>
        )}
        {item.body && <p className="bn-body">{rich(item.body)}</p>}
        {item.shot && item.chips && (
          <ul className="bn-chips bn-chips-plain">
            {item.chips.map((chip) => (
              <li key={chip}>{chip}</li>
            ))}
          </ul>
        )}
        {item.keys && item.keys.length > 0 && <KeyRows keys={item.keys} />}
        {item.rows && item.rows.length > 0 && (
          <>
            {item.rowsTitle && <h4>{item.rowsTitle}</h4>}
            <dl className="bn-rows">
              {item.rows.map((row) => (
                <div className="bn-row-pair" key={row.label}>
                  <dt>{row.label}</dt>
                  <dd>{rich(row.value)}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </div>
    </div>
  );
}

function ColumnBrowser({ name, icon, sections }) {
  const [secIdx, setSecIdx] = useState(0);
  const [picks, setPicks] = useState({});
  const [depth, setDepth] = useState(0);
  const [activeCol, setActiveCol] = useState('items');
  const [focusReq, setFocusReq] = useState(null);
  const sectionRefs = useRef([]);
  const itemRefs = useRef([]);
  const previewRef = useRef(null);

  useEffect(() => {
    if (!focusReq) return;
    const el =
      focusReq.col === 'preview'
        ? previewRef.current
        : (focusReq.col === 'section' ? sectionRefs : itemRefs).current[
            focusReq.index
          ];
    if (el) el.focus();
  }, [focusReq]);

  const section = sections[secIdx];
  const items = section.items;
  const pickOf = (index) => {
    const target = sections[index];
    return Math.min(picks[target.id] || 0, target.items.length - 1);
  };
  const itemIdx = pickOf(secIdx);
  const item = items[itemIdx];

  const focusSection = (index) => setFocusReq({ col: 'section', index });
  const focusItem = (index) => setFocusReq({ col: 'item', index });
  const focusPreview = () => setFocusReq({ col: 'preview' });

  const selectItem = (index) =>
    setPicks((prev) => ({ ...prev, [section.id]: index }));

  const openSection = (index) => {
    setSecIdx(index);
    setDepth(1);
    focusItem(pickOf(index));
  };

  const openItem = (index) => {
    selectItem(index);
    setDepth(2);
    focusPreview();
  };

  const stepTo = (event, index, count) => {
    switch (event.key) {
      case 'ArrowDown':
        return Math.min(index + 1, count - 1);
      case 'ArrowUp':
        return Math.max(index - 1, 0);
      case 'Home':
        return 0;
      case 'End':
        return count - 1;
      default:
        return null;
    }
  };

  const onSectionKey = (event, index) => {
    const next = stepTo(event, index, sections.length);
    if (next !== null) {
      event.preventDefault();
      setSecIdx(next);
      focusSection(next);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      openSection(index);
    }
  };

  const onSectionClick = (index) => {
    if (isNarrow()) {
      openSection(index);
    } else {
      setSecIdx(index);
      focusSection(index);
    }
  };

  const onItemKey = (event, index) => {
    const next = stepTo(event, index, items.length);
    if (next !== null) {
      event.preventDefault();
      selectItem(next);
      focusItem(next);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setDepth(0);
      focusSection(secIdx);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      openItem(index);
    }
  };

  const onItemClick = (index) => {
    if (isNarrow()) {
      openItem(index);
    } else {
      selectItem(index);
      focusItem(index);
    }
  };

  const onPreviewKey = (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'Escape') {
      event.preventDefault();
      setDepth(1);
      focusItem(itemIdx);
    }
  };

  const goUp = () => {
    if (depth === 2) {
      setDepth(1);
      focusItem(itemIdx);
    } else {
      setDepth(0);
      focusSection(secIdx);
    }
  };

  const narrowTitle =
    depth === 0 ? name : depth === 1 ? section.name : item.name;
  const upLabel = depth === 2 ? section.name : name;

  return (
    <div className="bn-window" data-depth={depth} data-active={activeCol}>
      <div className="bn-titlebar">
        <span className="bn-lights" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <button
          type="button"
          className="bn-up"
          onClick={goUp}
          disabled={depth === 0}
        >
          <CaretLeftIcon size={16} weight="bold" />
          <span>{upLabel}</span>
        </button>
        <p className="bn-title">
          {icon && <img src={icon} width="20" height="20" alt="" />}
          <span className="bn-title-wide">
            {name} <span aria-hidden="true">/</span> {section.name}
          </span>
          <span className="bn-title-narrow">{narrowTitle}</span>
        </p>
        <p className="bn-hint" aria-hidden="true">
          <kbd>↑</kbd>
          <kbd>↓</kbd>
          <kbd>←</kbd>
          <kbd>→</kbd>
          <span>to browse</span>
        </p>
      </div>

      <div className="bn-cols">
        <div
          className="bn-col bn-col-sections"
          onFocus={() => setActiveCol('sections')}
        >
          <p className="bn-col-head" id="bn-sections-label">
            {name}
          </p>
          <div
            role="listbox"
            aria-labelledby="bn-sections-label"
            aria-orientation="vertical"
            className="bn-list"
          >
            {sections.map((entry, index) => (
              <button
                type="button"
                role="option"
                key={entry.id}
                aria-selected={index === secIdx}
                tabIndex={index === secIdx ? 0 : -1}
                className="bn-row"
                ref={(el) => {
                  sectionRefs.current[index] = el;
                }}
                onClick={() => onSectionClick(index)}
                onKeyDown={(event) => onSectionKey(event, index)}
              >
                <span
                  className="bn-dot"
                  style={{ '--bn-tint': entry.tint }}
                  aria-hidden="true"
                />
                <span className="bn-row-name">{entry.name}</span>
                <span className="bn-row-count" aria-hidden="true">
                  {entry.items.length}
                </span>
                <CaretRightIcon size={13} weight="bold" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        <div
          className="bn-col bn-col-items"
          onFocus={() => setActiveCol('items')}
        >
          <p className="bn-col-head" id="bn-items-label">
            {section.name}
          </p>
          <div
            role="listbox"
            aria-labelledby="bn-items-label"
            aria-orientation="vertical"
            className="bn-list"
          >
            {items.map((entry, index) => (
              <button
                type="button"
                role="option"
                key={entry.id}
                aria-selected={index === itemIdx}
                tabIndex={index === itemIdx ? 0 : -1}
                className="bn-row"
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                onClick={() => onItemClick(index)}
                onKeyDown={(event) => onItemKey(event, index)}
              >
                <span className="bn-row-name">{entry.name}</span>
                <CaretRightIcon size={13} weight="bold" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        <div
          className="bn-preview"
          role="region"
          aria-label={`${item.name}, preview`}
          tabIndex={0}
          ref={previewRef}
          onFocus={() => setActiveCol('items')}
          onKeyDown={onPreviewKey}
        >
          <Preview
            item={item}
            section={section}
            eager={secIdx === 0 && itemIdx === 0}
          />
        </div>
      </div>

      <div className="bn-pathbar">
        <nav aria-label="Selection path">
          <ol>
            <li>
              <button
                type="button"
                onClick={() => {
                  setDepth(0);
                  focusSection(secIdx);
                }}
              >
                {name}
              </button>
            </li>
            <li>
              <CaretRightIcon size={11} weight="bold" aria-hidden="true" />
              <button
                type="button"
                onClick={() => {
                  setDepth(1);
                  focusItem(itemIdx);
                }}
              >
                <span
                  className="bn-dot"
                  style={{ '--bn-tint': section.tint }}
                  aria-hidden="true"
                />
                {section.name}
              </button>
            </li>
            <li>
              <CaretRightIcon size={11} weight="bold" aria-hidden="true" />
              <span className="bn-path-here" aria-current="true">
                {item.name}
              </span>
            </li>
          </ol>
        </nav>
        <p className="bn-status">
          {itemIdx + 1} of {items.length} in {section.name}
        </p>
      </div>
    </div>
  );
}

export default function BinderProjectPage() {
  const { cfg, project, loading, failed } = useAppConfig();
  useThemeFonts(FONTS, 'binder-showcase');
  const { reduceMotion } = useAnimation();

  if (loading) return <AppLoading />;
  if (failed || !cfg)
    return <AppMissing background="#faf3e7" color="#2a1721" />;

  const sections = (cfg.sections || []).filter(
    (entry) => entry.items && entry.items.length > 0,
  );
  const install = cfg.install || {};
  const meta = [
    { label: 'Version', value: `v${cfg.version}` },
    { label: 'Runs on', value: (cfg.platforms || []).join(', ') },
    { label: 'Built with', value: (cfg.stack || []).join(', ') },
    { label: 'License', value: cfg.license },
  ].filter((entry) => entry.value);

  return (
    <div className={`bn-root ${reduceMotion ? 'bn-still' : ''}`}>
      <AppSeo cfg={cfg} project={project} />
      <a className="bn-skip" href="#bn-install">
        Skip to install
      </a>

      <header className="bn-nav bn-wrap">
        <Link to="/projects" className="bn-back">
          <ArrowLeftIcon size={16} /> All projects
        </Link>
        <a
          className="bn-nav-link"
          href={cfg.repo}
          target="_blank"
          rel="noreferrer"
        >
          <GithubLogoIcon size={17} /> Source
        </a>
      </header>

      <main>
        <section className="bn-hero bn-wrap" aria-labelledby="bn-name">
          <div className="bn-hero-main">
            {cfg.kicker && <p className="bn-kicker">{cfg.kicker}</p>}
            <h1 id="bn-name">
              {cfg.icon && (
                <img src={cfg.icon} width="512" height="512" alt="" />
              )}
              {cfg.name}
            </h1>
            <p className="bn-tagline">{cfg.tagline}</p>
            {cfg.subtitle && <p className="bn-subtitle">{cfg.subtitle}</p>}
            <div className="bn-actions">
              <a
                className="bn-btn bn-btn-primary"
                href={cfg.download}
                target="_blank"
                rel="noreferrer"
              >
                <DownloadSimpleIcon size={18} weight="bold" />
                Download for Windows
              </a>
              <a
                className="bn-btn bn-btn-quiet"
                href={cfg.repo}
                target="_blank"
                rel="noreferrer"
              >
                <GithubLogoIcon size={18} />
                View on GitHub
              </a>
            </div>
          </div>
          <dl className="bn-meta">
            {meta.map((entry) => (
              <div key={entry.label}>
                <dt>{entry.label}</dt>
                <dd>{entry.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {sections.length > 0 && (
          <section className="bn-browse bn-wrap" aria-labelledby="bn-browse">
            <div className="bn-browse-intro">
              <h2 id="bn-browse">
                {cfg.browser?.title || `Browse ${cfg.name}`}
              </h2>
              {cfg.browser?.lead && <p>{cfg.browser.lead}</p>}
            </div>
            <ColumnBrowser
              name={cfg.name}
              icon={cfg.icon}
              sections={sections}
            />
            {cfg.intro && <p className="bn-intro">{cfg.intro}</p>}
          </section>
        )}

        <section
          className="bn-install"
          id="bn-install"
          aria-labelledby="bn-install-title"
        >
          <div className="bn-wrap">
            <div className="bn-install-head">
              <h2 id="bn-install-title">
                {install.title || `Install ${cfg.name}`}
              </h2>
              <div className="bn-actions">
                <a
                  className="bn-btn bn-btn-light"
                  href={cfg.download}
                  target="_blank"
                  rel="noreferrer"
                >
                  <DownloadSimpleIcon size={18} weight="bold" />
                  Download v{cfg.version}
                </a>
                <a
                  className="bn-btn bn-btn-outline"
                  href={cfg.repo}
                  target="_blank"
                  rel="noreferrer"
                >
                  <GithubLogoIcon size={18} />
                  GitHub
                </a>
              </div>
            </div>
            {install.steps && (
              <ol className="bn-steps">
                {install.steps.map((step, index) => (
                  <li key={step.title}>
                    <span className="bn-step-num" aria-hidden="true">
                      {index + 1}
                    </span>
                    <h3>{step.title}</h3>
                    <p>{rich(step.body.replace('{version}', cfg.version))}</p>
                  </li>
                ))}
              </ol>
            )}
            {install.notes && (
              <ul className="bn-notes">
                {install.notes.map((note) => (
                  <li key={note}>{rich(note)}</li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>

      <footer className="bn-footer bn-wrap">
        <Link to="/projects">
          <ArrowLeftIcon size={15} /> Back to projects
        </Link>
        <span>
          {cfg.name} v{cfg.version}
          {cfg.license ? ` · ${cfg.license} license` : ''}
        </span>
      </footer>
    </div>
  );
}

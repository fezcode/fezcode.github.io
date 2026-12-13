import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  BookOpenIcon,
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
import '../../styles/project-showcases/SunroomShowcase.css';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Inter:wght@400..700&display=swap';

/** Arrow keys, Home and End move between the tabs of a tablist. */
function moveTab(event, ids, current, onSelect) {
  const index = ids.indexOf(current);
  let next = -1;
  if (event.key === 'ArrowRight') next = (index + 1) % ids.length;
  else if (event.key === 'ArrowLeft')
    next = (index - 1 + ids.length) % ids.length;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = ids.length - 1;
  if (next < 0) return;
  event.preventDefault();
  onSelect(ids[next]);
  const tabs = event.currentTarget.querySelectorAll('[role="tab"]');
  if (tabs[next]) tabs[next].focus();
}

async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the selection fallback below.
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const done = document.execCommand('copy');
    document.body.removeChild(area);
    return done;
  } catch {
    return false;
  }
}

function InstallCard({ install }) {
  const commands = install.commands;
  const ids = commands.map((item) => item.id);
  const [active, setActive] = useState(ids[0]);
  const [status, setStatus] = useState('');
  const current = commands.find((item) => item.id === active) || commands[0];

  useEffect(() => {
    if (!status) return undefined;
    const timer = window.setTimeout(() => setStatus(''), 2200);
    return () => window.clearTimeout(timer);
  }, [status]);

  const select = (id) => {
    setActive(id);
    setStatus('');
  };
  const copy = async () => {
    const done = await copyText(current.command);
    setStatus(done ? 'copied' : 'failed');
  };

  return (
    <div className="sr-term">
      <div className="sr-term-head">
        <span className="sr-term-title">{install.title}</span>
        <div
          className="sr-term-tabs"
          role="tablist"
          aria-label="Install commands"
          onKeyDown={(event) => moveTab(event, ids, active, select)}
        >
          {commands.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`sr-install-tab-${item.id}`}
              aria-selected={item.id === active}
              aria-controls="sr-install-panel"
              tabIndex={item.id === active ? 0 : -1}
              onClick={() => select(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div
        className="sr-term-panel"
        role="tabpanel"
        id="sr-install-panel"
        aria-labelledby={`sr-install-tab-${current.id}`}
      >
        <pre className="sr-term-line">
          <span className="sr-term-prompt" aria-hidden="true">
            $
          </span>
          <code>{current.command}</code>
        </pre>
        <p className="sr-term-note">
          <span aria-hidden="true"># </span>
          {current.note}
        </p>
      </div>
      <div className="sr-term-foot">
        <p className="sr-term-req">{install.requirement}</p>
        <button
          type="button"
          className={`sr-copy ${status === 'copied' ? 'sr-copy-done' : ''}`}
          onClick={copy}
        >
          {status === 'copied' ? (
            <CheckIcon size={16} weight="bold" aria-hidden="true" />
          ) : (
            <CopyIcon size={16} weight="bold" aria-hidden="true" />
          )}
          <span aria-hidden="true">
            {status === 'copied' && 'Copied'}
            {status === 'failed' && 'Not copied'}
            {!status && 'Copy'}
          </span>
          <span className="sr-vh">Copy the {current.label} command</span>
        </button>
        <span className="sr-vh" role="status" aria-live="polite">
          {status === 'copied' && 'Copied to the clipboard'}
          {status === 'failed' && 'Could not copy. Select the command instead.'}
        </span>
      </div>
    </div>
  );
}

function SectionHead({ index, label, title, lead, id }) {
  return (
    <header className="sr-head">
      <p className="sr-kicker">
        <span>{index}</span>
        {label}
      </p>
      <h2 id={id}>{title}</h2>
      {lead && <p className="sr-lead">{lead}</p>}
    </header>
  );
}

function Cell({ name, className = '', children }) {
  return (
    <div className={`sr-cell ${className}`}>
      <p className="sr-cell-name">
        <code>{name}</code>
      </p>
      {children}
    </div>
  );
}

function Switch({ id, checked, onChange, label, hint }) {
  return (
    <div className="sr-switch-row">
      <div>
        <span className="sr-switch-label" id={`${id}-label`}>
          {label}
        </span>
        <span className="sr-switch-hint" id={`${id}-hint`}>
          {hint}
        </span>
      </div>
      <button
        type="button"
        role="switch"
        className="sr-switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-hint`}
        onClick={() => onChange(!checked)}
      >
        <span className="sr-switch-thumb" />
      </button>
    </div>
  );
}

function SpecimenWall({ wall, accents, accent, onAccent }) {
  const viewIds = wall.views.map((item) => item.id);
  const [view, setView] = useState(viewIds[0]);
  const [motion, setMotion] = useState(true);
  const [tinted, setTinted] = useState(true);
  const [loop, setLoop] = useState(wall.slider.start);
  const [chips, setChips] = useState(() =>
    wall.chips.filter((item) => item.on).map((item) => item.id),
  );
  const [answer, setAnswer] = useState('');

  const currentView =
    wall.views.find((item) => item.id === view) || wall.views[0];
  const { min, max } = wall.slider;
  const fill = ((loop - min) / (max - min)) * 100;
  const nextAccent = () => {
    const index = accents.findIndex((item) => item.id === accent.id);
    onAccent(accents[(index + 1) % accents.length].id);
  };
  const toggleChip = (id) =>
    setChips((list) =>
      list.includes(id) ? list.filter((item) => item !== id) : [...list, id],
    );

  return (
    <div
      className={`sr-wall ${tinted ? 'sr-wall-tinted' : ''} ${
        motion ? '' : 'sr-wall-still'
      }`}
    >
      <div className="sr-picker" role="group" aria-label={wall.pickerLabel}>
        <span className="sr-picker-label" aria-hidden="true">
          {wall.pickerLabel}
        </span>
        <div className="sr-picker-row">
          {accents.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === accent.id}
              onClick={() => onAccent(item.id)}
            >
              <span
                className="sr-picker-dot"
                style={{ background: item.tone }}
                aria-hidden="true"
              />
              <span className="sr-picker-name">{item.name}</span>
              <code>{item.tone}</code>
            </button>
          ))}
        </div>
      </div>

      <div className="sr-wall-grid">
        <div className="sr-tile sr-cell-tile">
          <span className="sr-tile-pill">
            {accent.name} <code>{accent.tone}</code>
          </span>
          <h3>{wall.tile.title}</h3>
          <p>{wall.tile.body}</p>
          <div className="sr-tile-stack" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <code className="sr-tile-name">tile</code>
        </div>

        <Cell name="button" className="sr-cell-buttons">
          <div className="sr-button-row">
            <button
              type="button"
              className="sr-btn sr-btn-accent"
              onClick={nextAccent}
            >
              {wall.buttons.next}
              <ArrowRightIcon size={17} weight="bold" aria-hidden="true" />
            </button>
            {wall.buttons.variants.map((variant) => (
              <button
                key={variant}
                type="button"
                className={`sr-btn sr-btn-${variant.toLowerCase()}`}
              >
                {variant}
              </button>
            ))}
          </div>
          <p className="sr-cell-note">{wall.buttons.note}</p>
        </Cell>

        <Cell name="tabs" className="sr-cell-tabs">
          <div
            className="sr-tabs"
            role="tablist"
            aria-label="Preview width"
            onKeyDown={(event) => moveTab(event, viewIds, view, setView)}
          >
            {wall.views.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`sr-view-tab-${item.id}`}
                aria-selected={item.id === view}
                aria-controls="sr-view-panel"
                tabIndex={item.id === view ? 0 : -1}
                onClick={() => setView(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div
            className="sr-preview"
            role="tabpanel"
            id="sr-view-panel"
            aria-labelledby={`sr-view-tab-${currentView.id}`}
          >
            <div
              className="sr-preview-frame"
              style={{ '--sr-view': `${currentView.width}%` }}
              aria-hidden="true"
            >
              <i className="sr-preview-bar" />
              <i className="sr-preview-line" />
              <i className="sr-preview-line sr-preview-short" />
              <i className="sr-preview-block" />
            </div>
            <p className="sr-vh">{currentView.label} width preview</p>
          </div>
          <p className="sr-cell-note">{wall.viewNote}</p>
        </Cell>

        <Cell name="switch" className="sr-cell-switch">
          <Switch
            id="sr-switch-motion"
            checked={motion}
            onChange={setMotion}
            label={wall.switches.motion.label}
            hint={wall.switches.motion.hint}
          />
          <Switch
            id="sr-switch-tint"
            checked={tinted}
            onChange={setTinted}
            label={wall.switches.tint.label}
            hint={wall.switches.tint.hint}
          />
        </Cell>

        <Cell name="dialog" className="sr-cell-dialog">
          <div
            className="sr-dialog"
            role="group"
            aria-labelledby="sr-dialog-title"
          >
            <h3 id="sr-dialog-title">{wall.dialog.title}</h3>
            <p>{wall.dialog.body}</p>
            <div className="sr-dialog-actions">
              <button
                type="button"
                className="sr-btn sr-btn-quiet"
                onClick={() => setAnswer(wall.dialog.kept)}
              >
                {wall.dialog.keep}
              </button>
              <button
                type="button"
                className="sr-btn sr-btn-ink"
                onClick={() => setAnswer(wall.dialog.overwritten)}
              >
                {wall.dialog.overwrite}
              </button>
            </div>
            <p className="sr-dialog-answer" aria-live="polite">
              {answer}
            </p>
          </div>
        </Cell>

        <Cell name="slider + mark" className="sr-cell-slider">
          <div className="sr-slider-head">
            <label htmlFor="sr-loop">{wall.slider.label}</label>
            <output htmlFor="sr-loop">
              {loop} {wall.slider.unit}
            </output>
          </div>
          <input
            id="sr-loop"
            className="sr-slider"
            type="range"
            min={min}
            max={max}
            step="1"
            value={loop}
            aria-valuetext={`${loop} seconds`}
            style={{ '--sr-fill': `${fill}%` }}
            onChange={(event) => setLoop(Number(event.target.value))}
          />
          <div className="sr-mark-row">
            <span
              className="sr-mark"
              style={{ '--sr-loop': `${loop}s` }}
              aria-hidden="true"
            />
            <p className="sr-cell-note">{wall.slider.note}</p>
          </div>
        </Cell>

        <Cell name="chip" className="sr-cell-chips">
          <div className="sr-chips" role="group" aria-label="Component groups">
            {wall.chips.map((item) => (
              <button
                key={item.id}
                type="button"
                className="sr-chip"
                aria-pressed={chips.includes(item.id)}
                onClick={() => toggleChip(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="sr-cell-note">{wall.chipNote}</p>
        </Cell>
      </div>
    </div>
  );
}

function Shot({ shot, eager, openLabel }) {
  return (
    <figure className={`sr-shot ${shot.tall ? 'sr-shot-tall' : ''}`}>
      <a
        className="sr-shot-frame"
        href={shot.src}
        target="_blank"
        rel="noreferrer"
      >
        <img
          src={shot.src}
          alt={shot.alt}
          width={shot.width}
          height={shot.height}
          loading={eager ? undefined : 'lazy'}
          decoding="async"
        />
        <span className="sr-shot-open">
          {openLabel}
          <ArrowUpRightIcon size={14} weight="bold" aria-hidden="true" />
          <span className="sr-vh"> (opens in a new tab)</span>
        </span>
      </a>
      <figcaption>
        <strong>{shot.name}</strong>
        <code>sunroom add {shot.id}</code>
        <span>{shot.note}</span>
      </figcaption>
    </figure>
  );
}

export default function SunroomProjectPage() {
  const { cfg, project, loading, failed } = useAppConfig();
  useThemeFonts(FONTS, 'sunroom-showcase');
  const prefersReducedMotion = useReducedMotion();
  const { reduceMotion } = useAnimation();
  const [accentId, setAccentId] = useState(null);

  if (loading) return <AppLoading />;
  if (failed || !cfg)
    return <AppMissing background="#faf9f6" color="#16130f" />;

  const accents = cfg.accents;
  const accent =
    accents.find((item) => item.id === (accentId || cfg.defaultAccent)) ||
    accents[0];
  const motionOff = prefersReducedMotion || reduceMotion;
  const docs = cfg.docs || cfg.download;
  const { tokens, catalogue, blocks } = cfg;
  const total = catalogue.groups.reduce(
    (sum, group) => sum + group.items.length,
    0,
  );
  const tallShots = blocks.shots.filter((shot) => shot.tall);
  const wideShots = blocks.shots.filter((shot) => !shot.tall);

  return (
    <div
      className={`sr-root ${motionOff ? 'sr-motion-off' : ''}`}
      style={{
        '--sr-accent': accent.accent,
        '--sr-accent-tint': accent.tint,
        '--sr-accent-ink': accent.ink,
        '--sr-on-accent': accent.on,
      }}
    >
      <AppSeo cfg={cfg} project={project} />
      <a className="sr-skip" href="#sr-wall">
        Skip to the specimen wall
      </a>

      <header className="sr-wrap sr-nav">
        <Link to="/projects" className="sr-chip sr-nav-back">
          <ArrowLeftIcon size={16} weight="bold" aria-hidden="true" />
          All projects
        </Link>
        <nav className="sr-nav-links" aria-label="Sunroom links">
          <a className="sr-chip" href={docs} target="_blank" rel="noreferrer">
            <BookOpenIcon size={16} weight="bold" aria-hidden="true" />
            Docs
          </a>
          <a
            className="sr-chip"
            href={cfg.repo}
            target="_blank"
            rel="noreferrer"
          >
            <GithubLogoIcon size={16} weight="bold" aria-hidden="true" />
            GitHub
          </a>
        </nav>
      </header>

      <section className="sr-wrap sr-hero" aria-labelledby="sr-title">
        <div className="sr-sheet-rule">
          <span>{cfg.sheet.label}</span>
          <span>{cfg.sheet.origin}</span>
          <span>{cfg.platforms.join(' / ')}</span>
        </div>
        <h1 id="sr-title" className="sr-wordmark">
          {cfg.name}
        </h1>
        <div className="sr-hero-grid">
          <div className="sr-hero-copy">
            <p className="sr-tagline">{cfg.tagline}</p>
            <p className="sr-subtitle">{cfg.subtitle}</p>
            <ul className="sr-stack" aria-label="Built with">
              {[...cfg.platforms, ...cfg.stack].map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <InstallCard install={cfg.install} />
        </div>
        <ul className="sr-strip" aria-label="The four app colours">
          {accents.map((item) => (
            <li
              key={item.id}
              style={{ background: item.tone, color: item.onTone }}
            >
              <span>{item.name}</span>
              <code>{item.tone}</code>
            </li>
          ))}
        </ul>
        <dl className="sr-stats">
          {cfg.stats.map((stat) => (
            <div key={stat.label}>
              <dt>{stat.label}</dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        className="sr-wrap sr-section"
        id="sr-wall"
        aria-labelledby="sr-wall-title"
      >
        <SectionHead
          index="01"
          label="Live specimens"
          title={cfg.wall.title}
          lead={cfg.wall.lead}
          id="sr-wall-title"
        />
        <SpecimenWall
          wall={cfg.wall}
          accents={accents}
          accent={accent}
          onAccent={setAccentId}
        />
      </section>

      <section className="sr-wrap sr-section" aria-labelledby="sr-tokens-title">
        <SectionHead
          index="02"
          label="Tokens"
          title={tokens.title}
          lead={tokens.lead}
          id="sr-tokens-title"
        />
        <div className="sr-sheet">
          <div className="sr-sheet-row">
            <h3>Colour</h3>
            <div className="sr-colours">
              {accents.map((item) => (
                <div className="sr-colour" key={item.id}>
                  <p className="sr-colour-name">{item.name}</p>
                  <ul>
                    {item.swatches.map((swatch) => (
                      <li key={swatch.role}>
                        <span
                          className={`sr-swatch sr-swatch-${swatch.role}`}
                          style={{ background: swatch.hex, color: item.ink }}
                          aria-hidden="true"
                        >
                          {swatch.role === 'tint' && 'Aa'}
                        </span>
                        <span className="sr-swatch-role">{swatch.role}</span>
                        <code>{swatch.hex}</code>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="sr-sheet-row">
            <h3>Paper and ink</h3>
            <ul className="sr-surfaces">
              {tokens.surfaces.map((surface) => (
                <li key={surface.name}>
                  <span
                    className="sr-surface-chip"
                    style={{ background: surface.hex }}
                    aria-hidden="true"
                  />
                  <span className="sr-surface-name">{surface.name}</span>
                  <code>{surface.hex}</code>
                  <span className="sr-surface-use">{surface.use}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="sr-sheet-row">
            <h3>Shape</h3>
            <div>
              <ul className="sr-radii">
                {tokens.radii.map((radius) => (
                  <li key={radius.px}>
                    <span
                      className="sr-radius-shape"
                      style={{ borderRadius: `${radius.px}px` }}
                      aria-hidden="true"
                    />
                    <span className="sr-radius-px">{radius.px}px</span>
                    <span className="sr-radius-use">{radius.use}</span>
                  </li>
                ))}
                <li>
                  <span
                    className="sr-radius-shape sr-radius-pill"
                    aria-hidden="true"
                  />
                  <span className="sr-radius-px">Round</span>
                  <span className="sr-radius-use">{tokens.radiiNote}</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="sr-sheet-row">
            <h3>Type</h3>
            <div className="sr-type">
              <div>
                <p className="sr-type-family">{tokens.type.display.family}</p>
                <p className="sr-type-display">{tokens.type.display.sample}</p>
                <p className="sr-type-meta">{tokens.type.display.meta}</p>
              </div>
              <div>
                <p className="sr-type-family">{tokens.type.text.family}</p>
                <p className="sr-type-text">{tokens.type.text.sample}</p>
                <p className="sr-type-meta">{tokens.type.text.meta}</p>
              </div>
            </div>
          </div>

          <div className="sr-sheet-row">
            <h3>Motion</h3>
            <div className="sr-motion">
              <div className="sr-motion-track" aria-hidden="true">
                <span />
              </div>
              <p className="sr-motion-curve">
                <code>{tokens.motion.name}</code>
                <code>{tokens.motion.curve}</code>
              </p>
              <p className="sr-motion-note">{tokens.motion.note}</p>
            </div>
          </div>
        </div>
      </section>

      <section
        className="sr-wrap sr-section"
        aria-labelledby="sr-catalogue-title"
      >
        <SectionHead
          index="03"
          label={`${total} components`}
          title={catalogue.title}
          lead={catalogue.lead}
          id="sr-catalogue-title"
        />
        <div className="sr-catalogue">
          {catalogue.groups.map((group, index) => {
            const tone = accents[index % accents.length];
            return (
              <div className="sr-group" key={group.name}>
                <h3>
                  {group.name}
                  <span style={{ background: tone.tone, color: tone.onTone }}>
                    {group.items.length}
                  </span>
                </h3>
                <ul>
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section className="sr-wrap sr-section" aria-labelledby="sr-blocks-title">
        <SectionHead
          index="04"
          label="Blocks"
          title={blocks.title}
          lead={blocks.lead}
          id="sr-blocks-title"
        />
        <div className="sr-shots sr-shots-tall">
          {tallShots.map((shot, index) => (
            <Shot
              key={shot.id}
              shot={shot}
              eager={index === 0}
              openLabel={blocks.open}
            />
          ))}
        </div>
        <div className="sr-shots sr-shots-wide">
          {wideShots.map((shot) => (
            <Shot key={shot.id} shot={shot} openLabel={blocks.open} />
          ))}
        </div>
        <p className="sr-more">
          <span>{blocks.moreLabel}</span>
          {blocks.more.map((name) => (
            <code key={name}>{name}</code>
          ))}
        </p>
      </section>

      <section className="sr-wrap sr-cta" aria-labelledby="sr-cta-title">
        <h2 id="sr-cta-title">{cfg.cta.title}</h2>
        <p>{cfg.cta.body}</p>
        <div className="sr-cta-actions">
          <a
            className="sr-btn sr-btn-lg sr-btn-ink"
            href={docs}
            target="_blank"
            rel="noreferrer"
          >
            <BookOpenIcon size={19} weight="bold" aria-hidden="true" />
            {cfg.cta.docs}
          </a>
          <a
            className="sr-btn sr-btn-lg sr-btn-light"
            href={cfg.repo}
            target="_blank"
            rel="noreferrer"
          >
            <GithubLogoIcon size={19} weight="bold" aria-hidden="true" />
            {cfg.cta.repo}
          </a>
          {cfg.npm && (
            <a
              className="sr-btn sr-btn-lg sr-btn-light"
              href={cfg.npm}
              target="_blank"
              rel="noreferrer"
            >
              <PackageIcon size={19} weight="bold" aria-hidden="true" />
              {cfg.cta.npm}
            </a>
          )}
        </div>
      </section>

      <footer className="sr-wrap sr-footer">
        <Link to="/projects">
          <ArrowLeftIcon size={15} weight="bold" aria-hidden="true" />
          Back to all projects
        </Link>
        <span>
          {cfg.name}, by fezcode. {cfg.sheet.origin}.
        </span>
      </footer>
    </div>
  );
}

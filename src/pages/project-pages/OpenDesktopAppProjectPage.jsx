import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import {
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  ArrowUpRightIcon,
  CheckIcon,
  GithubLogoIcon,
  LockSimpleIcon,
  ShieldCheckIcon,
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
import '../../styles/project-showcases/OpenDesktopAppShowcase.css';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Unbounded:wght@500;600;700;800&family=Figtree:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap';

/* How long the simulated hand-off lingers in each state (ms). */
const LAUNCH_MS = 1700;
const DONE_MS = 1400;

const skinVars = (app) => ({
  '--odi-bg': app.bg,
  '--odi-bg2': app.bg2,
  '--odi-fg': app.fg,
  '--odi-accent': app.accent,
  '--odi-on-accent': app.onAccent,
});

/* The prompt itself: one element whose data-state drives every pose. */
function Island({ app, phase, copy, onOpen, onDismiss }) {
  const say = (text) => text.replace('{app}', app.name);
  const offering = phase === 'offer';

  return (
    <div
      className="od-island"
      data-state={phase}
      style={skinVars(app)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && offering) onDismiss();
      }}
    >
      <div className="od-view od-view-rest" aria-hidden="true">
        <span className="od-dot" />
      </div>

      <div
        className="od-view od-view-offer"
        inert={!offering}
        aria-hidden={!offering}
      >
        <span className="od-mono" aria-hidden="true">
          {app.name.charAt(0)}
        </span>
        <span className="od-text">
          <span className="od-title">{say(copy.offer)}</span>
          <span className="od-sub">{copy.offerSub}</span>
        </span>
        <button
          type="button"
          className="od-open"
          onClick={onOpen}
          aria-label={say(copy.offer)}
        >
          {copy.open}
          <ArrowUpRightIcon size={14} weight="bold" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="od-notnow"
          onClick={onDismiss}
          aria-label={copy.dismiss}
        >
          <span className="od-notnow-text" aria-hidden="true">
            {copy.dismiss}
          </span>
          <XIcon
            className="od-notnow-x"
            size={13}
            weight="bold"
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="od-view od-view-launching" aria-hidden="true">
        <span className="od-ring">
          <span className="od-ring-core">{app.name.charAt(0)}</span>
        </span>
        <span className="od-text">
          <span className="od-title">{say(copy.launching)}</span>
          <span className="od-sub">{copy.launchingSub}</span>
        </span>
        <span className="od-eq">
          <i />
          <i />
          <i />
          <i />
        </span>
      </div>

      <div className="od-view od-view-done" aria-hidden="true">
        <span className="od-check">
          <CheckIcon size={14} weight="bold" />
        </span>
        <span className="od-title">{say(copy.done)}</span>
      </div>
    </div>
  );
}

/* Small, static poses of the island used to illustrate the three beats. */
function BeatFigure({ kind }) {
  return (
    <div className={`od-fig od-fig-${kind}`} aria-hidden="true">
      {kind === 'offer' && <span className="od-fig-seed" />}
      <div className="od-fig-pill">
        {kind === 'launch' ? (
          <span className="od-fig-ring" />
        ) : (
          <span className="od-fig-disc" />
        )}
        <span className="od-fig-lines">
          <i />
          <i />
        </span>
        {kind === 'offer' && <span className="od-fig-btn" />}
        {kind === 'launch' && (
          <span className="od-fig-eq">
            <i />
            <i />
            <i />
            <i />
          </span>
        )}
        {kind === 'ignore' && (
          <>
            <span className="od-fig-x" />
            <span className="od-fig-timer" />
          </>
        )}
      </div>
    </div>
  );
}

export default function OpenDesktopAppProjectPage() {
  const { cfg, project, loading, failed } = useAppConfig();
  useThemeFonts(FONTS, 'open-desktop-app-showcase');
  const prefersReducedMotion = useReducedMotion();
  const { reduceMotion } = useAnimation();
  const [activeId, setActiveId] = useState(null);
  const [phase, setPhase] = useState('offer');
  const [run, setRun] = useState(0);
  const timers = useRef([]);
  const chipRefs = useRef([]);
  const replayRef = useRef(null);
  const stageRef = useRef(null);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  if (loading) return <AppLoading />;
  if (failed || !cfg)
    return <AppMissing background="#0a0a0d" color="#f4f3ee" />;

  const motionOff = Boolean(prefersReducedMotion || reduceMotion);
  const apps = cfg.apps;
  const app = apps.find((item) => item.id === activeId) || apps[0];
  const copy = cfg.island;
  const say = (text) => text.replace('{app}', app.name);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current.length = 0;
  };
  const later = (fn, ms) => {
    timers.current.push(setTimeout(fn, ms));
  };

  /* Bring the island back from the top edge in the given app's skin. */
  const play = (id) => {
    clearTimers();
    setActiveId(id);
    setPhase('offer');
    setRun((value) => value + 1);
  };

  const handleOpen = () => {
    if (phase !== 'offer') return;
    clearTimers();
    setPhase('launching');
    replayRef.current?.focus();
    later(() => setPhase('done'), LAUNCH_MS);
    later(() => setPhase('rest'), LAUNCH_MS + DONE_MS);
  };

  const handleDismiss = () => {
    if (phase !== 'offer') return;
    clearTimers();
    setPhase('gone');
    replayRef.current?.focus();
  };

  const handleChipKey = (event, index) => {
    const last = apps.length - 1;
    let next = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown')
      next = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
      next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next === null) return;
    event.preventDefault();
    play(apps[next].id);
    chipRefs.current[next]?.focus();
  };

  const tryOnStage = (id) => {
    play(id);
    stageRef.current?.scrollIntoView({
      behavior: motionOff ? 'auto' : 'smooth',
      block: 'center',
    });
  };

  const status = {
    offer: say(copy.offer),
    launching: say(copy.launching),
    done: say(copy.done),
    rest: say(copy.done),
    gone: say(copy.dismissed),
  }[phase];

  const external = { target: '_blank', rel: 'noreferrer' };
  const version = project?.version || cfg.version;

  return (
    <div
      className={`od-root ${motionOff ? 'od-still' : ''}`}
      style={{
        '--od-accent': app.accent,
        '--od-on-accent': app.onAccent,
        '--od-ink': app.ink,
        '--od-skin': app.bg,
        '--od-skin2': app.bg2,
      }}
    >
      <AppSeo cfg={cfg} project={project} />
      <div className="od-glow" aria-hidden="true" />

      <header className="od-bar od-wrap">
        <Link to="/projects" className="od-back">
          <ArrowLeftIcon size={16} weight="bold" aria-hidden="true" />
          All projects
        </Link>
        <div className="od-bar-side">
          <span className="od-version">v{version}</span>
          <a className="od-bar-link" href={cfg.repo} {...external}>
            <GithubLogoIcon size={17} weight="fill" aria-hidden="true" />
            <span>GitHub</span>
          </a>
        </div>
      </header>

      <main>
        <section className="od-hero od-wrap" aria-labelledby="od-title">
          <p className="od-eyebrow">
            {cfg.hero.eyebrow}
            {(cfg.platforms || []).map((item) => (
              <span key={item}>{item}</span>
            ))}
          </p>
          <h1 id="od-title" className="od-h1">
            Open <em>Desktop App</em>
          </h1>
          <div className="od-lede">
            <p className="od-tagline">{cfg.tagline}</p>
            <p className="od-subtitle">{cfg.subtitle}</p>
          </div>

          <div className="od-stage" ref={stageRef}>
            <div className="od-browser">
              <div className="od-chrome">
                <span className="od-lights" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <div className="od-address">
                  <LockSimpleIcon size={13} weight="fill" aria-hidden="true" />
                  <span className="od-sr">{cfg.hero.addressLabel}: </span>
                  <span key={app.id} className="od-address-text">
                    {app.url}
                  </span>
                </div>
              </div>

              <div className="od-page">
                <div className="od-skeleton" aria-hidden="true">
                  <span className="od-sk-art" />
                  <span className="od-sk-copy">
                    <i />
                    <i />
                    <i />
                    <b />
                  </span>
                  <span className="od-sk-rows">
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
                <div className="od-island-wrap">
                  <Island
                    key={run}
                    app={app}
                    phase={phase}
                    copy={copy}
                    onOpen={handleOpen}
                    onDismiss={handleDismiss}
                  />
                </div>
              </div>

              <div className="od-statusbar">
                <span className="od-statusbar-label">{cfg.hero.linkLabel}</span>
                <code key={app.id}>{app.link}</code>
              </div>
            </div>

            <p className="od-sr" role="status" aria-live="polite">
              {status}
            </p>

            <div className="od-controls">
              <button
                type="button"
                className="od-replay"
                ref={replayRef}
                onClick={() => play(app.id)}
              >
                <ArrowCounterClockwiseIcon
                  size={16}
                  weight="bold"
                  aria-hidden="true"
                />
                {copy.replay}
              </button>
              <p className="od-demo-note">{cfg.hero.demoNote}</p>
            </div>

            <div className="od-picker">
              <p className="od-picker-label" id="od-chips-label">
                {cfg.hero.chipsLabel}
                <span>{cfg.hero.chipsHint}</span>
              </p>
              <div
                className="od-chips"
                role="radiogroup"
                aria-labelledby="od-chips-label"
              >
                {apps.map((item, index) => {
                  const checked = item.id === app.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      tabIndex={checked ? 0 : -1}
                      className="od-chip"
                      style={{ '--c': item.accent, '--on': item.onAccent }}
                      ref={(node) => {
                        chipRefs.current[index] = node;
                      }}
                      onClick={() => play(item.id)}
                      onKeyDown={(event) => handleChipKey(event, index)}
                    >
                      <span className="od-chip-dot" aria-hidden="true" />
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="od-section od-wrap" aria-labelledby="od-how">
          <p className="od-eyebrow">{cfg.how.eyebrow}</p>
          <h2 id="od-how" className="od-h2">
            {cfg.how.title}
          </h2>
          <ol className="od-beats">
            {cfg.how.beats.map((beat, index) => (
              <li key={beat.id} className="od-beat">
                <BeatFigure kind={beat.id} />
                <span className="od-beat-num" aria-hidden="true">
                  {index + 1}
                </span>
                <h3>{beat.title}</h3>
                <p>{beat.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="od-section od-wrap" aria-labelledby="od-ways">
          <div className="od-split">
            <div>
              <p className="od-eyebrow">{cfg.triggers.eyebrow}</p>
              <h2 id="od-ways" className="od-h2">
                {cfg.triggers.title}
              </h2>
            </div>
            <ul className="od-ways">
              {cfg.triggers.items.map((item) => (
                <li key={item.title}>
                  <h3>
                    {item.title}
                    {item.keys && (
                      <span className="od-keys">
                        {item.keys.map((key) => (
                          <kbd key={key}>{key}</kbd>
                        ))}
                      </span>
                    )}
                  </h3>
                  <p>{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="od-section od-wrap" aria-labelledby="od-apps">
          <p className="od-eyebrow">{cfg.supported.eyebrow}</p>
          <h2 id="od-apps" className="od-h2">
            {cfg.supported.title}
          </h2>
          <p className="od-section-body">{cfg.supported.body}</p>
          <ul className="od-apps">
            {apps.map((item) => (
              <li
                key={item.id}
                className="od-app"
                style={{
                  '--c': item.accent,
                  '--on': item.onAccent,
                  '--i': item.ink,
                }}
              >
                <button
                  type="button"
                  className="od-app-pill"
                  onClick={() => tryOnStage(item.id)}
                  aria-label={`${item.name}: try this skin on the island`}
                >
                  {item.name}
                  <ArrowUpRightIcon
                    size={14}
                    weight="bold"
                    aria-hidden="true"
                  />
                </button>
                <dl>
                  <dt>{cfg.supported.sitesLabel}</dt>
                  <dd>
                    {item.sites.map((site) => (
                      <code key={site}>{site}</code>
                    ))}
                    {item.note && (
                      <span className="od-app-note">{item.note}</span>
                    )}
                  </dd>
                  <dt>{cfg.supported.linkLabel}</dt>
                  <dd>
                    <code className="od-app-scheme">{item.scheme}</code>
                  </dd>
                </dl>
              </li>
            ))}
          </ul>
        </section>

        <section className="od-section od-wrap" aria-labelledby="od-privacy">
          <div className="od-privacy">
            <div className="od-privacy-main">
              <p className="od-eyebrow">
                <ShieldCheckIcon size={15} weight="fill" aria-hidden="true" />
                {cfg.privacy.eyebrow}
              </p>
              <h2 id="od-privacy" className="od-h2">
                {cfg.privacy.title}
              </h2>
              <p>{cfg.privacy.body}</p>
              <p className="od-perm-label">{cfg.privacy.permissionsLabel}</p>
              <ul className="od-perms">
                {cfg.privacy.permissions.map((item) => (
                  <li key={item}>
                    <code>{item}</code>
                  </li>
                ))}
              </ul>
            </div>
            <aside className="od-caveat">
              <h3>{cfg.privacy.caveatTitle}</h3>
              <p>{cfg.privacy.caveat}</p>
            </aside>
          </div>
        </section>

        <section className="od-section od-wrap" aria-labelledby="od-shot">
          <p className="od-eyebrow">{cfg.shot.eyebrow}</p>
          <h2 id="od-shot" className="od-h2">
            {cfg.shot.title}
          </h2>
          <figure className="od-shot">
            <img
              src={cfg.shot.src}
              width={cfg.shot.width}
              height={cfg.shot.height}
              alt={cfg.shot.alt}
              loading="lazy"
            />
            <figcaption>{cfg.shot.caption}</figcaption>
          </figure>
        </section>

        <section className="od-section od-wrap" aria-labelledby="od-install">
          <div className="od-install">
            <div>
              <p className="od-eyebrow">{cfg.install.eyebrow}</p>
              <h2 id="od-install" className="od-h2">
                {cfg.install.title}
              </h2>
              <p className="od-install-body">{cfg.install.body}</p>
              <div className="od-install-actions">
                <a className="od-cta" href={cfg.repo} {...external}>
                  <GithubLogoIcon size={19} weight="fill" aria-hidden="true" />
                  {cfg.install.cta}
                </a>
                {cfg.download && cfg.download !== cfg.repo && (
                  <a className="od-cta-ghost" href={cfg.download} {...external}>
                    Firefox Add-ons
                    <ArrowUpRightIcon
                      size={15}
                      weight="bold"
                      aria-hidden="true"
                    />
                  </a>
                )}
              </div>
            </div>
            <ol className="od-steps">
              {cfg.install.steps.map((step, index) => (
                <li key={index}>
                  <span className="od-step-num" aria-hidden="true">
                    {index + 1}
                  </span>
                  <p>
                    {step.before}
                    {step.code && <code>{step.code}</code>}
                    {step.after}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="od-footer od-wrap">
        <Link to="/projects" className="od-back">
          <ArrowLeftIcon size={15} weight="bold" aria-hidden="true" />
          Back to projects
        </Link>
        <span className="od-footer-meta">
          {cfg.name} v{version} · {(cfg.stack || []).join(' · ')}
        </span>
        <p className="od-credits">{cfg.credits}</p>
      </footer>
    </div>
  );
}

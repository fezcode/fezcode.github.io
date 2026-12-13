import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import {
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  DownloadSimpleIcon,
  GithubLogoIcon,
  PauseIcon,
  PlayIcon,
} from '@phosphor-icons/react';
import { useAnimation } from '../../context/AnimationContext';
import {
  useAppConfig,
  useThemeFonts,
  AppLoading,
  AppMissing,
  AppSeo,
} from './app-shell';
import '../../styles/project-showcases/WhdmShowcase.css';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Saira+Stencil+One&family=Saira+Condensed:wght@500;600;700;800&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap';

const SECTIONS = '06';
const pad = (value) => String(value).padStart(2, '0');

/* ------------------------------------------------------------
 * Transfer simulation. Positions are fractions of the file (0..1).
 * Every step is a pure function of the previous state, including
 * the random seed, so it is safe inside a state updater.
 * ------------------------------------------------------------ */
const MIN_SPLIT = 0.012;
const lcg = (seed) => (Math.imul(seed, 1664525) + 1013904223) >>> 0;
const unit = (seed) => seed / 4294967296;
const totalRate = (count) => 0.03 + 0.0028 * count;

function makeSim(count, seedIn) {
  let seed = Math.max(1, Math.floor(seedIn));
  const parts = [];
  const links = [];
  for (let i = 0; i < count; i += 1) {
    seed = lcg(seed);
    parts.push({
      id: i,
      start: i / count,
      end: (i + 1) / count,
      pos: i / count,
      link: i,
    });
    links.push({ id: i, factor: 0.5 + unit(seed), part: i });
  }
  return {
    count,
    seed,
    parts,
    links,
    nextId: count,
    takeovers: 0,
    jitter: 0,
    done: false,
  };
}

function completeSim(sim) {
  return {
    ...sim,
    parts: sim.parts.map((part) => ({ ...part, pos: part.end, link: null })),
    links: sim.links.map((link) => ({ ...link, part: null })),
    done: true,
  };
}

function stepSim(prev, dt) {
  if (prev.done) return prev;
  let seed = prev.seed;
  let jitter = prev.jitter + dt;
  let nextId = prev.nextId;
  let takeovers = prev.takeovers;
  const links = prev.links.map((link) => ({ ...link }));
  const parts = prev.parts.map((part) => ({ ...part }));
  const byId = new Map(parts.map((part) => [part.id, part]));

  if (jitter >= 0.7) {
    jitter = 0;
    links.forEach((link) => {
      seed = lcg(seed);
      link.factor = link.factor * 0.45 + (0.45 + unit(seed) * 1.1) * 0.55;
    });
  }

  const base = totalRate(prev.count) / prev.count;
  links.forEach((link) => {
    if (link.part === null) return;
    const part = byId.get(link.part);
    part.pos = Math.min(part.end, part.pos + base * link.factor * dt);
    if (part.pos < part.end) return;

    // This connection finished its part: take over half of the largest
    // part still downloading.
    part.link = null;
    link.part = null;
    let biggest = null;
    parts.forEach((candidate) => {
      if (candidate.link === null) return;
      if (
        !biggest ||
        candidate.end - candidate.pos > biggest.end - biggest.pos
      ) {
        biggest = candidate;
      }
    });
    if (biggest && biggest.end - biggest.pos > MIN_SPLIT) {
      const mid = biggest.pos + (biggest.end - biggest.pos) / 2;
      const fresh = {
        id: nextId,
        start: mid,
        end: biggest.end,
        pos: mid,
        link: link.id,
      };
      nextId += 1;
      takeovers += 1;
      biggest.end = mid;
      parts.push(fresh);
      byId.set(fresh.id, fresh);
      link.part = fresh.id;
    }
  });

  return {
    ...prev,
    seed,
    jitter,
    nextId,
    takeovers,
    links,
    parts,
    done: links.every((link) => link.part === null),
  };
}

function TransferRig({ spec, motionOff }) {
  const rigRef = useRef(null);
  const [count, setCount] = useState(spec.default);
  const [run, setRun] = useState(() => makeSim(spec.default, 7));
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(
    () => typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    const node = rigRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const active = !motionOff && !paused && inView && !run.done;

  useEffect(() => {
    if (!active) return undefined;
    let frame = 0;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setRun((prev) => stepSim(prev, dt));
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [active]);

  const finished = useMemo(() => completeSim(makeSim(count, 7)), [count]);
  const view = motionOff ? finished : run;
  const held = !motionOff && paused && !view.done;

  const restart = () => {
    setRun((prev) => makeSim(count, prev.seed + 1));
    setPaused(false);
  };
  const pickCount = (value) => {
    setCount(value);
    setRun((prev) => makeSim(value, prev.seed + 1));
    setPaused(false);
  };

  const size = spec.sizeMb;
  const base = totalRate(view.count) / view.count;
  const got = view.done
    ? 1
    : view.parts.reduce((sum, part) => sum + (part.pos - part.start), 0);
  const pct = Math.min(100, got * 100);
  const busy = view.links.filter((link) => link.part !== null);
  const rate = active
    ? busy.reduce((sum, link) => sum + base * link.factor, 0)
    : 0;
  const partById = new Map(view.parts.map((part) => [part.id, part]));
  const ordered = [...view.parts].sort((a, b) => a.start - b.start);

  let status = 'Transferring';
  if (view.done) status = 'Complete';
  else if (held) status = 'Held';
  else if (!active) status = 'Standby';

  let eta = '--';
  if (view.done) eta = '0 s';
  else if (held) eta = 'Held';
  else if (rate > 0) eta = `${Math.ceil((1 - got) / rate)} s`;

  let message = spec.running;
  if (motionOff) message = spec.still;
  else if (view.done) message = spec.complete;
  else if (held) {
    const onDisk = (got * size).toFixed(2);
    message = `Held at ${pct.toFixed(1)}% with ${onDisk} MB on disk. ${spec.held}`;
  }

  const readouts = [
    { k: 'Progress', v: `${pct.toFixed(1)}%` },
    { k: 'On disk', v: `${(got * size).toFixed(2)} MB` },
    { k: 'Speed', v: `${(rate * size).toFixed(2)} MB/s` },
    { k: 'Time left', v: eta },
    { k: 'Busy', v: `${busy.length} of ${view.count}` },
    { k: 'Takeovers', v: pad(view.takeovers) },
  ];

  return (
    <div
      ref={rigRef}
      className={`wh-rig wh-rig-${status.toLowerCase()}`}
      aria-label="Simulated segmented download"
      role="group"
    >
      <div className="wh-rig-top">
        <span className="wh-rig-file">{spec.file}</span>
        <span className="wh-rig-size">{size} MB</span>
        <span className="wh-rig-status">
          <i aria-hidden="true" />
          {status}
        </span>
      </div>

      <div className="wh-rig-body">
        <div
          className="wh-bar"
          role="progressbar"
          aria-label={`${spec.file} transfer progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.floor(pct)}
        >
          {ordered.map((part) => {
            const span = part.end - part.start;
            const fill = span > 0 ? (part.pos - part.start) / span : 1;
            const state = part.pos >= part.end ? 'full' : 'live';
            return (
              <span
                key={part.id}
                className={`wh-part wh-part-${state}`}
                style={{
                  left: `${part.start * 100}%`,
                  width: `${span * 100}%`,
                }}
              >
                <i style={{ width: `${Math.min(1, fill) * 100}%` }} />
              </span>
            );
          })}
        </div>
        <div className="wh-ruler" aria-hidden="true">
          {[0, 0.25, 0.5, 0.75, 1].map((mark) => (
            <span key={mark}>{Math.round(size * mark)} MB</span>
          ))}
        </div>

        <dl className="wh-readouts">
          {readouts.map((item) => (
            <div key={item.k}>
              <dt>{item.k}</dt>
              <dd>{item.v}</dd>
            </div>
          ))}
        </dl>

        <div className="wh-controls">
          <div
            className="wh-count"
            role="group"
            aria-label="Number of connections"
          >
            <span className="wh-count-label">Connections</span>
            {spec.connections.map((value) => (
              <button
                type="button"
                key={value}
                aria-pressed={count === value}
                onClick={() => pickCount(value)}
              >
                {value}
              </button>
            ))}
          </div>
          {!motionOff && (
            <div className="wh-run">
              <button
                type="button"
                className="wh-btn wh-btn-primary"
                onClick={() => setPaused((value) => !value)}
                disabled={view.done}
              >
                {paused ? (
                  <PlayIcon size={18} weight="fill" />
                ) : (
                  <PauseIcon size={18} weight="fill" />
                )}
                {paused ? 'Resume' : 'Pause'}
              </button>
              <button type="button" className="wh-btn" onClick={restart}>
                <ArrowCounterClockwiseIcon size={18} weight="bold" />
                Restart
              </button>
            </div>
          )}
        </div>

        <p className="wh-rig-message" aria-live="polite">
          {message}
        </p>

        <ul className="wh-roster" aria-label="Connections">
          {view.links.map((link) => {
            const part = link.part === null ? null : partById.get(link.part);
            let state = 'busy';
            let text = `${(base * link.factor * size).toFixed(2)} MB/s`;
            if (view.done) {
              state = 'done';
              text = 'Done';
            } else if (!part) {
              state = 'free';
              text = 'Free';
            } else if (held) {
              state = 'held';
              text = 'Held';
            } else if (!active) {
              state = 'held';
              text = 'Ready';
            }
            const fill = part
              ? (part.pos - part.start) / (part.end - part.start)
              : 1;
            return (
              <li key={link.id} className={`wh-link wh-link-${state}`}>
                <span className="wh-link-id">C{pad(link.id + 1)}</span>
                <span className="wh-link-rate">{text}</span>
                <span className="wh-link-bar" aria-hidden="true">
                  <i style={{ width: `${Math.min(1, fill) * 100}%` }} />
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="wh-rig-foot">{spec.disclaimer}</p>
    </div>
  );
}

function SectionHead({ no, kicker, title, id, children }) {
  return (
    <div className="wh-head">
      <div className="wh-head-rule">
        <span className="wh-head-no">{no}</span>
        <span className="wh-head-kicker">{kicker}</span>
        <span className="wh-head-serial" aria-hidden="true">
          WHDM-DS / {no} OF {SECTIONS}
        </span>
      </div>
      <h2 id={id}>{title}</h2>
      {children && <p className="wh-head-body">{children}</p>}
    </div>
  );
}

export default function WhdmProjectPage() {
  const { cfg, project, loading, failed } = useAppConfig();
  useThemeFonts(FONTS, 'whdm-showcase');
  const prefersReducedMotion = useReducedMotion();
  const { reduceMotion } = useAnimation();

  if (loading) return <AppLoading />;
  if (failed || !cfg)
    return <AppMissing background="#11140b" color="#f1eed8" />;

  const motionOff = Boolean(prefersReducedMotion || reduceMotion);
  const version = cfg.version || project?.version;
  const { transfer, payloads, handoff, shots, kit, install } = cfg;
  const stepLinks = [
    { href: cfg.download, label: 'Latest release' },
    null,
    { href: cfg.firefox, label: 'WHDM for Firefox' },
  ];

  return (
    <div className={`wh-root ${motionOff ? 'wh-still' : ''}`}>
      <AppSeo cfg={cfg} project={project} />

      <nav className="wh-strip wh-wrap" aria-label="Page">
        <Link to="/projects" className="wh-strip-link">
          <ArrowLeftIcon size={16} weight="bold" /> Projects
        </Link>
        <span className="wh-strip-doc" aria-hidden="true">
          Datasheet {cfg.short}-DS / Rev {version}
        </span>
        <a
          className="wh-strip-link"
          href={cfg.repo}
          target="_blank"
          rel="noreferrer"
        >
          <GithubLogoIcon size={16} weight="bold" /> Source
        </a>
      </nav>

      <header className="wh-hero">
        <div className="wh-wrap wh-hero-grid">
          <div className="wh-plate">
            <div className="wh-plate-top">
              <img
                src={cfg.icon.src}
                alt={cfg.icon.alt}
                width="256"
                height="256"
              />
              <p>
                <span>Transfer manifest</span>
                <strong>
                  {cfg.short} / v{version}
                </strong>
              </p>
            </div>
            <h1 className="wh-title">
              <span className="wh-title-a">{cfg.titleLines[0]}</span>
              <span className="wh-title-b">{cfg.titleLines[1]}</span>
            </h1>
            <p className="wh-sub">{cfg.subtitle}</p>
            <div className="wh-actions">
              <a
                className="wh-btn wh-btn-primary wh-btn-lg"
                href={cfg.download}
                target="_blank"
                rel="noreferrer"
              >
                <DownloadSimpleIcon size={20} weight="bold" />
                Download for Windows
              </a>
              <a
                className="wh-btn wh-btn-lg wh-btn-onplate"
                href={cfg.firefox}
                target="_blank"
                rel="noreferrer"
              >
                WHDM for Firefox
                <ArrowUpRightIcon size={18} weight="bold" />
              </a>
            </div>
          </div>

          <aside className="wh-sheet" aria-labelledby="wh-sheet-title">
            <div className="wh-sheet-top">
              <h2 id="wh-sheet-title">Specification</h2>
              <span aria-hidden="true">Form 00</span>
            </div>
            <dl>
              <div>
                <dt>Revision</dt>
                <dd>v{version}</dd>
              </div>
              {cfg.spec.map((row) => (
                <div key={row.k}>
                  <dt>{row.k}</dt>
                  <dd>{row.v}</dd>
                </div>
              ))}
              <div>
                <dt>Platform</dt>
                <dd>{cfg.platforms.join(' / ')}</dd>
              </div>
            </dl>
          </aside>
        </div>
        <div className="wh-hazard" aria-hidden="true" />
      </header>

      <section className="wh-section wh-wrap" aria-labelledby="wh-transfer">
        <SectionHead
          no="01"
          kicker={transfer.kicker}
          title={transfer.title}
          id="wh-transfer"
        >
          {transfer.body}
        </SectionHead>
        <TransferRig spec={transfer} motionOff={motionOff} />
      </section>

      <section className="wh-section wh-wrap" aria-labelledby="wh-payloads">
        <SectionHead
          no="02"
          kicker={payloads.kicker}
          title={payloads.title}
          id="wh-payloads"
        >
          {payloads.body}
        </SectionHead>
        <div className="wh-payloads">
          {payloads.items.map((item) => (
            <article key={item.code} className="wh-payload">
              <div className="wh-payload-top">
                <span className="wh-payload-code" aria-hidden="true">
                  {item.code}
                </span>
                <p>
                  <span>Payload type {item.code}</span>
                  <strong>{item.name}</strong>
                </p>
              </div>
              <h3>{item.lead}</h3>
              <p className="wh-payload-body">{item.body}</p>
              <dl>
                {item.specs.map((row) => (
                  <div key={row.k}>
                    <dt>{row.k}</dt>
                    <dd>{row.v}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
        <div className="wh-extras">
          <p>{payloads.extrasLabel}</p>
          <ul>
            {payloads.extras.map((extra, index) => (
              <li key={extra}>
                <span aria-hidden="true">{pad(index + 1)}</span>
                {extra}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wh-band" aria-labelledby="wh-handoff">
        <div className="wh-wrap wh-section">
          <SectionHead
            no="03"
            kicker={handoff.kicker}
            title={handoff.title}
            id="wh-handoff"
          >
            {handoff.body}
          </SectionHead>
          <ol className="wh-route" aria-label="Route of a download">
            {handoff.route.map((node, index) => (
              <li key={node.name}>
                {index > 0 && (
                  <span className="wh-route-arrow" aria-hidden="true">
                    <ArrowRightIcon size={26} weight="bold" />
                  </span>
                )}
                <div className="wh-node">
                  <span>{node.label}</span>
                  <strong>{node.name}</strong>
                  <em>{node.note}</em>
                </div>
              </li>
            ))}
          </ol>
          <div className="wh-channels">
            {handoff.channels.map((channel, index) => (
              <article key={channel.name}>
                <span aria-hidden="true">H-{pad(index + 1)}</span>
                <h3>{channel.name}</h3>
                <p>{channel.body}</p>
              </article>
            ))}
          </div>
          <div className="wh-handoff-foot">
            <p>{handoff.privacy}</p>
            <a
              className="wh-btn wh-btn-dark"
              href={cfg.firefox}
              target="_blank"
              rel="noreferrer"
            >
              {handoff.cta}
              <ArrowUpRightIcon size={18} weight="bold" />
            </a>
          </div>
        </div>
      </section>

      <section className="wh-section wh-wrap" aria-labelledby="wh-shots">
        <SectionHead
          no="04"
          kicker={shots.kicker}
          title={shots.title}
          id="wh-shots"
        />
        <div className="wh-sheet-grid">
          {shots.items.map((shot, index) => (
            <figure key={shot.src} className="wh-frame">
              <div className="wh-frame-top">
                <span>Frame {pad(index + 1)}</span>
                <span>{shot.label}</span>
              </div>
              <img
                src={shot.src}
                alt={shot.alt}
                width={shot.width}
                height={shot.height}
                loading="lazy"
              />
              <figcaption>{shot.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="wh-section wh-wrap" aria-labelledby="wh-kit">
        <SectionHead
          no="05"
          kicker={kit.kicker}
          title={kit.title}
          id="wh-kit"
        />
        <div className="wh-kit">
          {kit.items.map((item, index) => (
            <article key={item.name}>
              <span aria-hidden="true">K-{pad(index + 1)}</span>
              <h3>{item.name}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="wh-section wh-wrap" aria-labelledby="wh-install">
        <SectionHead
          no="06"
          kicker={install.kicker}
          title={install.title}
          id="wh-install"
        />
        <div className="wh-install">
          <ol className="wh-steps">
            {install.steps.map((step, index) => (
              <li key={step.title}>
                <span className="wh-step-no" aria-hidden="true">
                  {pad(index + 1)}
                </span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                  {stepLinks[index] && (
                    <a
                      className="wh-inline-link"
                      href={stepLinks[index].href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {stepLinks[index].label}
                      <ArrowUpRightIcon size={15} weight="bold" />
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ol>
          <div className="wh-issue">
            <div className="wh-issue-top">
              <span>Issue</span>
              <strong>v{version}</strong>
            </div>
            <a
              className="wh-btn wh-btn-primary wh-btn-lg wh-btn-block"
              href={cfg.download}
              target="_blank"
              rel="noreferrer"
            >
              <DownloadSimpleIcon size={20} weight="bold" />
              {install.cta}
            </a>
            <p className="wh-issue-req">{install.requirements}</p>
            <h3>{install.buildLabel}</h3>
            <pre>
              <code>{install.build.join('\n')}</code>
            </pre>
            <p className="wh-issue-note">{install.buildNote}</p>
            <a
              className="wh-inline-link"
              href={cfg.repo}
              target="_blank"
              rel="noreferrer"
            >
              <GithubLogoIcon size={16} weight="bold" />
              {cfg.repo.replace('https://', '')}
            </a>
          </div>
        </div>
      </section>

      <footer className="wh-footer">
        <div className="wh-hazard" aria-hidden="true" />
        <div className="wh-wrap wh-footer-in">
          <p className="wh-legal">{cfg.legal}</p>
          <div className="wh-footer-row">
            <Link to="/projects" className="wh-strip-link">
              <ArrowLeftIcon size={16} weight="bold" /> Back to projects
            </Link>
            <span>
              {cfg.short} / v{version} / {cfg.license} license
            </span>
            <span>{cfg.stack.join(' · ')}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

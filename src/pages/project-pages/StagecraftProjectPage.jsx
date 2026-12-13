import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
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
import '../../styles/project-showcases/StagecraftShowcase.css';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700;800;900&family=Archivo:wght@400;500;600&family=JetBrains+Mono:wght@400;500;700&display=swap';

/* Cue kinds the runner executes; every other kind is drawn by the renderer. */
const LIVE_KINDS = ['move', 'scroll', 'click'];

/* A deliberately small .stage tokeniser: whitespace, strings, comments,
 * numbers (with their unit), words and punctuation. The first word of a
 * statement (line start, or after `{` or `;`) is the command. */
const TOKEN_RE =
  /(\s+)|(r?"(?:[^"\\]|\\.)*"?)|(#(?=\s|$).*|\/\/.*)|(\d+(?:\.\d+)?(?:x\d+|ms|deg|dp|px|[smfx%])?)|([A-Za-z_][\w-]*)|([\s\S])/g;

function tokenize(text) {
  const tokens = [];
  let atStart = true;
  for (const match of text.matchAll(TOKEN_RE)) {
    const value = match[0];
    let type = 'punct';
    if (match[1]) type = 'space';
    else if (match[2]) type = 'str';
    else if (match[3]) type = 'com';
    else if (match[4]) type = 'num';
    else if (match[5]) type = atStart ? 'cmd' : 'word';
    if (type !== 'space') atStart = value === '{' || value === ';';
    tokens.push({ type, value });
  }
  return tokens;
}

function buildRows(blocks) {
  const rows = [];
  blocks.forEach((block, index) => {
    if (index > 0) {
      const previous = blocks[index - 1];
      rows.push({
        gap: true,
        from: previous.start + previous.lines.length,
        to: block.start - 1,
      });
    }
    block.lines.forEach((text, offset) => {
      rows.push({ n: block.start + offset, text, tokens: tokenize(text) });
    });
  });
  return rows;
}

function formatTime(seconds) {
  const tenths = Math.round(Math.max(0, seconds) * 10);
  const minutes = Math.floor(tenths / 600);
  const rest = tenths - minutes * 600;
  return `${minutes}:${String(Math.floor(rest / 10)).padStart(2, '0')}.${rest % 10}`;
}

const pad = (value) => String(value).padStart(2, '0');

const kindClass = (kind) => `sc-k-${LIVE_KINDS.includes(kind) ? 'live' : kind}`;

function Code({ tokens }) {
  return tokens.map((token, index) =>
    token.type === 'space' ? (
      token.value
    ) : (
      <span key={index} className={`sc-t-${token.type}`}>
        {token.value}
      </span>
    ),
  );
}

function Sample({ text }) {
  const tokens = useMemo(() => tokenize(text), [text]);
  return (
    <pre className="sc-sample">
      <code>
        <Code tokens={tokens} />
      </code>
    </pre>
  );
}

function SectionHead({ index, label, title, intro }) {
  return (
    <header className="sc-head">
      <p className="sc-label">
        <span>{index}</span>
        {label}
      </p>
      <h2 className="sc-title">{title}</h2>
      {intro && <p className="sc-intro">{intro}</p>}
    </header>
  );
}

function CuttingRoom({ cfg, motionOff }) {
  const { video, script, timeline, room } = cfg;
  const cues = timeline.cues;
  const videoRef = useRef(null);
  const paneRef = useRef(null);
  const trackRef = useRef(null);
  const touchedRef = useRef(false);
  const pendingRef = useRef(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);

  const rows = useMemo(() => buildRows(script.blocks), [script.blocks]);
  const lineCue = useMemo(() => {
    const map = {};
    cues.forEach((cue, index) => {
      for (let n = cue.lines[0]; n <= cue.lines[1]; n += 1) map[n] = index;
    });
    return map;
  }, [cues]);

  // Script seconds: the cue starts as written in app.txt. They are scaled to
  // the real length of the video once it is known, so no cue can pass its end.
  const lastStart = cues[cues.length - 1].start;
  const total = Math.max(timeline.total || 0, lastStart + 0.5);
  const scale = duration > 0 ? duration / total : 1;
  const starts = cues.map((cue) => Math.min(cue.start, total) * scale);
  const end = duration > 0 ? duration : total;

  let activeIndex = 0;
  for (let i = 0; i < starts.length; i += 1) {
    if (time + 0.05 >= starts[i]) activeIndex = i;
  }
  const active = cues[activeIndex];
  const activeEnd =
    activeIndex + 1 < starts.length ? starts[activeIndex + 1] : end;
  const activeSpan = Math.max(0.001, activeEnd - starts[activeIndex]);
  const progress = Math.min(
    1,
    Math.max(0, (time - starts[activeIndex]) / activeSpan),
  );

  const sync = () => {
    const element = videoRef.current;
    if (!element) return;
    setTime(element.currentTime || 0);
    setDuration(Number.isFinite(element.duration) ? element.duration : 0);
  };

  const seekTo = (index) => {
    const element = videoRef.current;
    if (!element) return;
    touchedRef.current = true;
    const length = Number.isFinite(element.duration) ? element.duration : 0;
    if (!length) {
      // Metadata has not arrived yet: remember the cue, show it as current,
      // and seek as soon as the duration is known.
      pendingRef.current = index;
      setTime(cues[index].start);
      return;
    }
    const target = Math.min(
      (Math.min(cues[index].start, total) / total) * length,
      Math.max(0, length - 0.05),
    );
    element.currentTime = target;
    setDuration(length);
    setTime(target);
  };

  const handleMetadata = () => {
    const index = pendingRef.current;
    pendingRef.current = null;
    if (index === null) sync();
    else seekTo(index);
  };

  // Keep the active cue in view inside the two scrolling strips. Only the
  // strips scroll, never the page, and never before the visitor has started.
  useEffect(() => {
    if (!touchedRef.current) return;
    const behavior = motionOff ? 'auto' : 'smooth';
    const pane = paneRef.current;
    const line = pane?.querySelector(`[data-first="${activeIndex}"]`);
    if (pane && line) {
      pane.scrollTo({
        top: Math.max(0, line.offsetTop - pane.clientHeight * 0.3),
        behavior,
      });
    }
    const track = trackRef.current;
    const cue = track?.querySelector(`[data-cue="${activeIndex}"]`);
    if (track && cue) {
      track.scrollTo({
        left: Math.max(
          0,
          cue.offsetLeft - (track.clientWidth - cue.offsetWidth) / 2,
        ),
        behavior,
      });
    }
  }, [activeIndex, motionOff]);

  return (
    <div className="sc-room">
      <div className="sc-pane sc-script">
        <div className="sc-pane-bar">
          <span className="sc-file">{script.name}</span>
          <a href={script.url} target="_blank" rel="noreferrer">
            {script.linkLabel} <ArrowUpRightIcon size={13} weight="bold" />
          </a>
        </div>
        <div className="sc-scroll-box">
          <div
            className="sc-scroll"
            ref={paneRef}
            tabIndex={0}
            role="group"
            aria-label={`Script: ${script.name}`}
          >
            <ol className="sc-code">
              {rows.map((row) => {
                if (row.gap) {
                  return (
                    <li key={`gap-${row.from}`} className="sc-gap">
                      lines {row.from}–{row.to} not shown
                    </li>
                  );
                }
                const cueIndex = lineCue[row.n];
                const hasCue = cueIndex !== undefined;
                const isOn = hasCue && cueIndex === activeIndex;
                const isFirst = hasCue && cues[cueIndex].lines[0] === row.n;
                const content = (
                  <>
                    <span className="sc-ln">{row.n}</span>
                    <code className="sc-lc">
                      <Code tokens={row.tokens} />
                    </code>
                  </>
                );
                return (
                  <li
                    key={row.n}
                    className={`sc-row${isOn ? ' sc-row-on' : ''}`}
                    data-first={isFirst ? cueIndex : undefined}
                  >
                    {hasCue ? (
                      <button
                        type="button"
                        className="sc-line sc-line-cue"
                        tabIndex={isFirst ? 0 : -1}
                        aria-current={isOn && isFirst ? 'true' : undefined}
                        aria-label={
                          isFirst
                            ? `Line ${row.n}: ${row.text.trim()}. Jump to cue ${cueIndex + 1}, ${cues[cueIndex].label}`
                            : undefined
                        }
                        onClick={() => seekTo(cueIndex)}
                      >
                        {content}
                      </button>
                    ) : (
                      <div className="sc-line">{content}</div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>

      <div className="sc-pane sc-stage">
        <div className="sc-pane-bar">
          <span className="sc-file">{room.stageLabel}</span>
          <span className={`sc-state${playing ? ' sc-state-on' : ''}`}>
            {playing ? 'Playing' : 'Paused'}
          </span>
        </div>
        <div className="sc-screen">
          <video
            ref={videoRef}
            className="sc-video"
            src={video.src}
            poster={video.poster}
            width={video.width}
            height={video.height}
            aria-label={video.label}
            controls
            preload="metadata"
            playsInline
            muted
            onLoadedMetadata={handleMetadata}
            onDurationChange={sync}
            onTimeUpdate={sync}
            onSeeked={sync}
            onSeeking={() => {
              touchedRef.current = true;
              sync();
            }}
            onPlay={() => {
              touchedRef.current = true;
              setPlaying(true);
            }}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
          />
        </div>
        <div className="sc-now">
          <span className="sc-now-n" aria-hidden="true">
            {pad(activeIndex + 1)}
          </span>
          <div className="sc-now-body">
            <p className="sc-now-top">
              <span className="sc-now-label">{room.nowLabel}</span>
              <span className={`sc-chip ${kindClass(active.kind)}`}>
                {active.label}
              </span>
              <span className="sc-now-scene">scene “{active.scene}”</span>
            </p>
            <p className="sc-now-note">{active.note}</p>
          </div>
          <p className="sc-clock">
            <strong>{formatTime(time)}</strong>
            <span>/ {formatTime(end)}</span>
          </p>
        </div>
      </div>

      <div className="sc-timeline">
        <div className="sc-timeline-bar">
          <span className="sc-file">
            {timeline.label} · {cues.length} cues
          </span>
          <ul className="sc-legend" aria-label="Cue kinds">
            {timeline.legend.map((item) => (
              <li key={item.kind} className={`sc-k-${item.kind}`}>
                <i aria-hidden="true" />
                {item.label}
              </li>
            ))}
          </ul>
        </div>
        <div
          className="sc-track"
          ref={trackRef}
          role="group"
          aria-label="Timeline cues"
        >
          <ol className="sc-cues">
            {cues.map((cue, index) => {
              const isOn = index === activeIndex;
              const next =
                index + 1 < cues.length ? cues[index + 1].start : total;
              const fill = isOn ? progress : index < activeIndex ? 1 : 0;
              return (
                <li
                  key={`${cue.label}-${cue.start}`}
                  data-cue={index}
                  style={{ flexGrow: Math.max(0.5, next - cue.start) }}
                >
                  <button
                    type="button"
                    className={`sc-cue ${kindClass(cue.kind)}`}
                    aria-current={isOn ? 'true' : undefined}
                    title={cue.note}
                    onClick={() => seekTo(index)}
                  >
                    <span className="sc-cue-n">
                      {pad(index + 1)} · {cue.scene}
                    </span>
                    <span className="sc-cue-label">{cue.label}</span>
                    <span className="sc-cue-time">
                      {formatTime(starts[index])}
                    </span>
                    <span
                      className="sc-cue-fill"
                      aria-hidden="true"
                      style={{ transform: `scaleX(${fill})` }}
                    />
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
        <p className="sc-timeline-note">{timeline.note}</p>
      </div>
    </div>
  );
}

export default function StagecraftProjectPage() {
  const { cfg, project, loading, failed } = useAppConfig();
  useThemeFonts(FONTS, 'stagecraft-showcase');
  const prefersReducedMotion = useReducedMotion();
  const { reduceMotion } = useAnimation();

  if (loading) return <AppLoading />;
  if (failed || !cfg)
    return <AppMissing background="#070606" color="#f6f1e7" />;

  const motionOff = Boolean(prefersReducedMotion || reduceMotion);
  const { room, renderer, workflow, studio, install, safety } = cfg;
  const meta = [
    `v${cfg.version}`,
    ...(cfg.platforms || []),
    ...(cfg.stack || []),
    ...(cfg.license ? [cfg.license] : []),
  ];

  return (
    <div className={`sc-root${motionOff ? ' sc-still' : ''}`} id="sc-top">
      <AppSeo cfg={cfg} project={project} />
      <a className="sc-skip" href="#sc-room">
        Skip to the cutting room
      </a>

      <header className="sc-top sc-wrap">
        <Link to="/projects" className="sc-back">
          <ArrowLeftIcon size={16} weight="bold" /> All projects
        </Link>
        <span className="sc-top-meta">
          {cfg.name} · v{cfg.version}
        </span>
        <a
          className="sc-top-link"
          href={cfg.repo}
          target="_blank"
          rel="noreferrer"
        >
          <GithubLogoIcon size={17} weight="fill" /> GitHub
        </a>
      </header>

      <section className="sc-hero" aria-labelledby="sc-name">
        <div className="sc-wrap">
          <h1 className="sc-name" id="sc-name">
            {cfg.name}
          </h1>
          <div className="sc-hero-grid">
            <p className="sc-headline">
              {cfg.headline.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </p>
            <div className="sc-hero-side">
              <p className="sc-sub">{cfg.subtitle}</p>
              <div className="sc-actions">
                <a
                  className="sc-btn"
                  href={cfg.download}
                  target="_blank"
                  rel="noreferrer"
                >
                  <DownloadSimpleIcon size={18} weight="bold" />
                  {install.downloadLabel}
                </a>
                <a className="sc-btn sc-btn-ghost" href="#sc-room">
                  Watch the demo
                </a>
              </div>
              <ul className="sc-meta" aria-label="Release details">
                {meta.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section
        className="sc-section sc-wrap"
        id="sc-room"
        aria-label={room.label}
      >
        <SectionHead
          index="01"
          label={room.label}
          title={room.title}
          intro={room.hint}
        />
        <CuttingRoom cfg={cfg} motionOff={motionOff} />
        <p className="sc-room-caption">{cfg.video.caption}</p>
      </section>

      <section className="sc-section sc-wrap" aria-label={renderer.label}>
        <SectionHead
          index="02"
          label={renderer.label}
          title={renderer.title}
          intro={renderer.intro}
        />
        <div className="sc-adds">
          {renderer.items.map((item, index) => (
            <article className="sc-add" key={item.word}>
              <div className="sc-add-word">
                <span>{pad(index + 1)}</span>
                <h3>{item.word}</h3>
              </div>
              <div className="sc-add-body">
                <p>{item.body}</p>
                <Sample text={item.sample} />
              </div>
              {item.image ? (
                <figure className="sc-add-shot">
                  <img
                    src={item.image}
                    alt={item.alt}
                    width="720"
                    height="405"
                    loading="lazy"
                  />
                  <figcaption>{item.caption}</figcaption>
                </figure>
              ) : (
                <div className="sc-add-chips">
                  <p>{item.chipsLabel}</p>
                  <ul>
                    {(item.chips || []).map((chip) => (
                      <li key={chip}>{chip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          ))}
        </div>
        <div className="sc-also">
          <p className="sc-label">{renderer.alsoLabel}</p>
          <ul>
            {renderer.also.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sc-flow" aria-label={workflow.label}>
        <div className="sc-wrap">
          <header className="sc-head">
            <p className="sc-label">
              <span>03</span>
              {workflow.label}
            </p>
            <h2 className="sc-title">{workflow.title}</h2>
            <p className="sc-intro">{workflow.intro}</p>
          </header>
          <ol className="sc-beats">
            {workflow.beats.map((beat, index) => (
              <li key={beat.title}>
                <span className="sc-beat-n" aria-hidden="true">
                  {index + 1}
                </span>
                <h3>{beat.title}</h3>
                <p>{beat.body}</p>
                <code>{beat.command}</code>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        className="sc-section sc-studio sc-wrap"
        aria-label={studio.label}
      >
        <div className="sc-studio-copy">
          <p className="sc-label">
            <span>04</span>
            {studio.label}
          </p>
          <h2 className="sc-title">{studio.title}</h2>
          <p className="sc-intro">{studio.body}</p>
          <p className="sc-studio-note">{studio.note}</p>
        </div>
        <figure className="sc-studio-shot">
          <img
            src={studio.image}
            alt={studio.alt}
            width="720"
            height="405"
            loading="lazy"
          />
        </figure>
      </section>

      <section className="sc-section sc-wrap" aria-label={install.label}>
        <div className="sc-install">
          <div className="sc-install-copy">
            <p className="sc-label">
              <span>05</span>
              {install.label}
            </p>
            <h2 className="sc-title">{install.title}</h2>
            <p className="sc-installer">{install.installer}</p>
            <p className="sc-intro">{install.body}</p>
            <p className="sc-need">{install.requirement}</p>
            <div className="sc-actions">
              <a
                className="sc-btn"
                href={cfg.download}
                target="_blank"
                rel="noreferrer"
              >
                <DownloadSimpleIcon size={18} weight="bold" />
                {install.downloadLabel}
              </a>
              <a
                className="sc-btn sc-btn-ghost"
                href={cfg.repo}
                target="_blank"
                rel="noreferrer"
              >
                <GithubLogoIcon size={18} weight="fill" />
                {install.repoLabel}
              </a>
            </div>
          </div>
          <div className="sc-term">
            <p className="sc-term-bar">{install.quickstartLabel}</p>
            <ol className="sc-term-lines">
              {install.quickstart.map((line) => (
                <li key={line.cmd}>
                  <code>{line.cmd}</code>
                  <span># {line.note}</span>
                </li>
              ))}
            </ol>
            <div className="sc-panic">
              <p className="sc-keys">
                {install.panicKeys.map((key) => (
                  <kbd key={key}>{key}</kbd>
                ))}
              </p>
              <p>{install.panic}</p>
            </div>
            <a
              className="sc-term-link"
              href={install.reference}
              target="_blank"
              rel="noreferrer"
            >
              {install.referenceLabel}{' '}
              <ArrowUpRightIcon size={13} weight="bold" />
            </a>
          </div>
        </div>
        <div className="sc-safety">
          <p className="sc-label">{safety.label}</p>
          <ul>
            {safety.items.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="sc-foot sc-wrap">
        <Link to="/projects" className="sc-back">
          <ArrowLeftIcon size={16} weight="bold" /> Back to projects
        </Link>
        <span>
          {cfg.name} v{cfg.version}
          {cfg.license ? ` · ${cfg.license}` : ''}
        </span>
        <a href={cfg.repo} target="_blank" rel="noreferrer">
          fezcode/Stagecraft <ArrowUpRightIcon size={13} weight="bold" />
        </a>
      </footer>
    </div>
  );
}

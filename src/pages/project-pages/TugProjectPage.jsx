import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import {
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  ArrowUpRightIcon,
  ArrowsOutCardinalIcon,
  ArrowsOutSimpleIcon,
  DownloadSimpleIcon,
  GithubLogoIcon,
  MagnetIcon,
} from '@phosphor-icons/react';
import { useAnimation } from '../../context/AnimationContext';
import {
  useAppConfig,
  useThemeFonts,
  AppLoading,
  AppMissing,
  AppSeo,
} from './app-shell';
import '../../styles/project-showcases/TugShowcase.css';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Unbounded:wght@500;700;800;900&family=Instrument+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap';

/* ------------------------------------------------------------
 * The playable desktop. All geometry is in pixels relative to the
 * screen element; the copy comes from app.txt.
 * ------------------------------------------------------------ */

const MIN_W = 132;
const MIN_H = 88;
const SNAP = 12; // how close an edge must come before it sticks
const EDGE = 10; // how close the pointer must come to a screen edge
const STEP = 16; // keyboard step
const NARROW_BELOW = 620;

// Starting layouts as fractions of the screen: [x, y, w, h].
const WIDE = [
  [0.04, 0.08, 0.54, 0.62],
  [0.58, 0.08, 0.38, 0.44],
  [0.46, 0.58, 0.42, 0.38],
];
const NARROW = [
  [0.03, 0.03, 0.94, 0.47],
  [0.03, 0.5, 0.66, 0.22],
  [0.31, 0.7, 0.66, 0.27],
];
const TONES = ['paper', 'ink', 'rust'];
const ARROWS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const clamp = (value, lo, hi) =>
  Math.min(Math.max(value, lo), Math.max(lo, hi));

/** Keep a rectangle a sensible size and inside the screen. */
function fit(rect, W, H) {
  const w = Math.round(clamp(rect.w, Math.min(MIN_W, W), W));
  const h = Math.round(clamp(rect.h, Math.min(MIN_H, H), H));
  return {
    x: Math.round(clamp(rect.x, 0, W - w)),
    y: Math.round(clamp(rect.y, 0, H - h)),
    w,
    h,
  };
}

function layoutFor(ids, W, H) {
  const fractions = W < NARROW_BELOW ? NARROW : WIDE;
  const next = {};
  ids.forEach((id, index) => {
    const [fx, fy, fw, fh] = fractions[index % fractions.length];
    const x = Math.round(fx * W);
    const y = Math.round(fy * H);
    next[id] = fit(
      {
        x,
        y,
        w: Math.round((fx + fw) * W) - x,
        h: Math.round((fy + fh) * H) - y,
      },
      W,
      H,
    );
  });
  return next;
}

function fitAll(rects, W, H) {
  const next = {};
  Object.keys(rects).forEach((id) => {
    next[id] = fit(rects[id], W, H);
  });
  return next;
}

/** A right-drag resizes from the nearest edge or corner; the middle third
 * resizes around the centre. */
function zoneAt(localX, localY, rect) {
  const col = localX < rect.w / 3 ? -1 : localX > (rect.w * 2) / 3 ? 1 : 0;
  const row = localY < rect.h / 3 ? -1 : localY > (rect.h * 2) / 3 ? 1 : 0;
  const rowName = ['top', '', 'bottom'][row + 1];
  const colName = ['left', '', 'right'][col + 1];
  const name = [rowName, colName].filter(Boolean).join('-') || 'centre';
  let cursor = 'all-scroll';
  if (col !== 0 && row !== 0) {
    cursor = col === row ? 'nwse-resize' : 'nesw-resize';
  } else if (col !== 0) {
    cursor = 'ew-resize';
  } else if (row !== 0) {
    cursor = 'ns-resize';
  }
  return { col, row, name, cursor, index: (row + 1) * 3 + (col + 1) };
}

function snapTargets(rect, others, W, H) {
  const xs = [
    { pos: 0, label: 'screen edge' },
    { pos: W, label: 'screen edge' },
  ];
  const ys = [
    { pos: 0, label: 'screen edge' },
    { pos: H, label: 'screen edge' },
  ];
  others.forEach((other) => {
    if (rect.y < other.y + other.h + SNAP && rect.y + rect.h > other.y - SNAP) {
      xs.push(
        { pos: other.x, label: 'window edge' },
        { pos: other.x + other.w, label: 'window edge' },
      );
    }
    if (rect.x < other.x + other.w + SNAP && rect.x + rect.w > other.x - SNAP) {
      ys.push(
        { pos: other.y, label: 'window edge' },
        { pos: other.y + other.h, label: 'window edge' },
      );
    }
  });
  return { xs, ys };
}

function pull(value, targets) {
  let best = null;
  targets.forEach((target) => {
    const delta = target.pos - value;
    if (
      Math.abs(delta) <= SNAP &&
      (!best || Math.abs(delta) < Math.abs(best.delta))
    ) {
      best = { delta, pos: target.pos, label: target.label };
    }
  });
  return best;
}

const closer = (a, b) => {
  if (!a) return b;
  if (!b) return a;
  return Math.abs(a.delta) <= Math.abs(b.delta) ? a : b;
};

function snapMove(rect, others, W, H) {
  const { xs, ys } = snapTargets(rect, others, W, H);
  const sx = closer(pull(rect.x, xs), pull(rect.x + rect.w, xs));
  const sy = closer(pull(rect.y, ys), pull(rect.y + rect.h, ys));
  const next = { ...rect };
  const guides = [];
  if (sx) {
    next.x += sx.delta;
    guides.push({ axis: 'x', pos: sx.pos, label: sx.label });
  }
  if (sy) {
    next.y += sy.delta;
    guides.push({ axis: 'y', pos: sy.pos, label: sy.label });
  }
  return { rect: next, guides };
}

function resizeRect(drag, dx, dy, others, W, H, magnetic) {
  const { start, zone } = drag;
  const guides = [];
  if (zone.col === 0 && zone.row === 0) {
    const cx = start.x + start.w / 2;
    const cy = start.y + start.h / 2;
    const halfW = clamp(
      start.w / 2 + drag.sx * dx,
      Math.min(MIN_W, W) / 2,
      Math.min(cx, W - cx),
    );
    const halfH = clamp(
      start.h / 2 + drag.sy * dy,
      Math.min(MIN_H, H) / 2,
      Math.min(cy, H - cy),
    );
    return {
      rect: { x: cx - halfW, y: cy - halfH, w: halfW * 2, h: halfH * 2 },
      guides,
    };
  }
  let left = start.x;
  let top = start.y;
  let right = start.x + start.w;
  let bottom = start.y + start.h;
  if (zone.col < 0) left = clamp(left + dx, 0, right - MIN_W);
  if (zone.col > 0) right = clamp(right + dx, left + MIN_W, W);
  if (zone.row < 0) top = clamp(top + dy, 0, bottom - MIN_H);
  if (zone.row > 0) bottom = clamp(bottom + dy, top + MIN_H, H);
  if (magnetic) {
    const { xs, ys } = snapTargets(
      { x: left, y: top, w: right - left, h: bottom - top },
      others,
      W,
      H,
    );
    if (zone.col !== 0) {
      const hit = pull(zone.col < 0 ? left : right, xs);
      if (hit && zone.col < 0 && right - hit.pos >= MIN_W) {
        left = hit.pos;
        guides.push({ axis: 'x', pos: hit.pos, label: hit.label });
      } else if (hit && zone.col > 0 && hit.pos - left >= MIN_W) {
        right = hit.pos;
        guides.push({ axis: 'x', pos: hit.pos, label: hit.label });
      }
    }
    if (zone.row !== 0) {
      const hit = pull(zone.row < 0 ? top : bottom, ys);
      if (hit && zone.row < 0 && bottom - hit.pos >= MIN_H) {
        top = hit.pos;
        guides.push({ axis: 'y', pos: hit.pos, label: hit.label });
      } else if (hit && zone.row > 0 && hit.pos - top >= MIN_H) {
        bottom = hit.pos;
        guides.push({ axis: 'y', pos: hit.pos, label: hit.label });
      }
    }
  }
  return {
    rect: { x: left, y: top, w: right - left, h: bottom - top },
    guides,
  };
}

/** Left or right edge: half. A corner: a quarter. Top edge: maximized. */
function screenZone(px, py, W, H) {
  const left = px <= EDGE;
  const right = px >= W - EDGE;
  const top = py <= EDGE;
  const bottom = py >= H - EDGE;
  const halfW = Math.round(W / 2);
  const halfH = Math.round(H / 2);
  if ((left || right) && (top || bottom)) {
    return {
      label: `${top ? 'top' : 'bottom'}-${left ? 'left' : 'right'} quarter`,
      rect: {
        x: left ? 0 : halfW,
        y: top ? 0 : halfH,
        w: left ? halfW : W - halfW,
        h: top ? halfH : H - halfH,
      },
    };
  }
  if (left || right) {
    return {
      label: `${left ? 'left' : 'right'} half`,
      rect: { x: left ? 0 : halfW, y: 0, w: left ? halfW : W - halfW, h: H },
    };
  }
  if (top) return { label: 'maximized', rect: { x: 0, y: 0, w: W, h: H } };
  return null;
}

function Desktop({ windows, wallpaper, keysId }) {
  const idKey = windows.map((win) => win.id).join('|');
  const ids = useMemo(() => idKey.split('|'), [idKey]);

  const screenRef = useRef(null);
  const sizeRef = useRef(null);
  const rectsRef = useRef(null);
  const dragRef = useRef(null);
  const restoreRef = useRef({});
  const touchedRef = useRef(false);

  const [size, setSize] = useState(null);
  const [rects, setRects] = useState(null);
  const [order, setOrder] = useState(ids);
  const [active, setActive] = useState(ids[0]);
  const [live, setLive] = useState(null);
  const [tool, setTool] = useState('move');
  const [magnet, setMagnet] = useState(true);

  // Measure the screen, lay the windows out, and re-clamp whenever it resizes.
  useEffect(() => {
    const el = screenRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const next = { w, h };
      sizeRef.current = next;
      setSize(next);
      const current = rectsRef.current;
      const fitted =
        current && touchedRef.current
          ? fitAll(current, w, h)
          : layoutFor(ids, w, h);
      rectsRef.current = fitted;
      setRects(fitted);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ids]);

  // Escape, during a drag, puts the window back exactly where it was.
  useEffect(() => {
    const onKeyDown = (event) => {
      const drag = dragRef.current;
      if (event.key !== 'Escape' || !drag) return;
      dragRef.current = null;
      if (drag.held) restoreRef.current[drag.id] = drag.held;
      const next = { ...rectsRef.current, [drag.id]: drag.initial };
      rectsRef.current = next;
      setRects(next);
      setLive(null);
      if (drag.el.hasPointerCapture(drag.pointerId)) {
        drag.el.releasePointerCapture(drag.pointerId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const commit = (next) => {
    rectsRef.current = next;
    setRects(next);
  };

  const raise = (id) => {
    setActive(id);
    setOrder((prev) => [...prev.filter((item) => item !== id), id]);
  };

  const toggleMaximize = (id) => {
    const screen = sizeRef.current;
    const all = rectsRef.current;
    if (!screen || !all) return;
    touchedRef.current = true;
    const earlier = restoreRef.current[id];
    if (earlier) {
      delete restoreRef.current[id];
      commit({ ...all, [id]: fit(earlier, screen.w, screen.h) });
    } else {
      restoreRef.current[id] = all[id];
      commit({ ...all, [id]: { x: 0, y: 0, w: screen.w, h: screen.h } });
    }
  };

  const pointerIn = (event, screen) => {
    const box = screenRef.current.getBoundingClientRect();
    return {
      px: clamp(Math.round(event.clientX - box.left), 0, screen.w),
      py: clamp(Math.round(event.clientY - box.top), 0, screen.h),
    };
  };

  const onPointerDown = (event, id) => {
    const isMouse = event.pointerType === 'mouse';
    if (isMouse && event.button === 1) {
      event.preventDefault();
      raise(id);
      toggleMaximize(id);
      return;
    }
    if (isMouse && event.button !== 0 && event.button !== 2) return;
    const screen = sizeRef.current;
    const all = rectsRef.current;
    if (dragRef.current || !screen || !all) return;
    const { px, py } = pointerIn(event, screen);
    const start = all[id];
    const mode = event.button === 2 ? 'resize' : tool;
    const zone =
      mode === 'resize' ? zoneAt(px - start.x, py - start.y, start) : null;
    const el = event.currentTarget;
    el.setPointerCapture(event.pointerId);
    dragRef.current = {
      id,
      mode,
      zone,
      el,
      pointerId: event.pointerId,
      px,
      py,
      start,
      initial: start,
      held: restoreRef.current[id] || null,
      sx: px >= start.x + start.w / 2 ? 1 : -1,
      sy: py >= start.y + start.h / 2 ? 1 : -1,
      moved: false,
      preview: null,
    };
    touchedRef.current = true;
    raise(id);
    setLive({
      id,
      mode,
      zone,
      guides: [],
      preview: null,
      magnetic: magnet !== event.shiftKey,
    });
  };

  const onPointerMove = (event) => {
    const drag = dragRef.current;
    const screen = sizeRef.current;
    const all = rectsRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !screen || !all) return;
    const { px, py } = pointerIn(event, screen);
    const dx = px - drag.px;
    const dy = py - drag.py;
    if (!drag.moved) {
      if (Math.abs(dx) + Math.abs(dy) < 3) return;
      drag.moved = true;
      if (drag.mode === 'resize') {
        delete restoreRef.current[drag.id];
      } else if (drag.held) {
        // Dragging a maximized or zoned window away restores its earlier
        // size and keeps it under the pointer.
        const along = (drag.px - drag.start.x) / drag.start.w;
        const down = Math.min(drag.py - drag.start.y, drag.held.h - 12);
        drag.start = {
          x: drag.px - along * drag.held.w,
          y: drag.py - down,
          w: drag.held.w,
          h: drag.held.h,
        };
        delete restoreRef.current[drag.id];
      }
    }
    const others = Object.keys(all)
      .filter((key) => key !== drag.id)
      .map((key) => all[key]);
    const magnetic = magnet !== event.shiftKey;
    let result;
    let preview = null;
    if (drag.mode === 'move') {
      const raw = {
        ...drag.start,
        x: drag.start.x + dx,
        y: drag.start.y + dy,
      };
      result = magnetic
        ? snapMove(raw, others, screen.w, screen.h)
        : { rect: raw, guides: [] };
      preview = screenZone(px, py, screen.w, screen.h);
    } else {
      result = resizeRect(drag, dx, dy, others, screen.w, screen.h, magnetic);
    }
    drag.preview = preview;
    commit({ ...all, [drag.id]: fit(result.rect, screen.w, screen.h) });
    setLive({
      id: drag.id,
      mode: drag.mode,
      zone: drag.zone,
      guides: result.guides,
      preview,
      magnetic,
    });
  };

  const endDrag = (event, apply) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    const all = rectsRef.current;
    if (apply && drag.mode === 'move' && drag.moved && drag.preview && all) {
      restoreRef.current[drag.id] = all[drag.id];
      commit({ ...all, [drag.id]: drag.preview.rect });
    }
    setLive(null);
  };

  const onKeyDown = (event, id) => {
    const direction = ARROWS[event.key];
    const screen = sizeRef.current;
    const all = rectsRef.current;
    if (!direction || !screen || !all || dragRef.current) return;
    event.preventDefault();
    touchedRef.current = true;
    delete restoreRef.current[id];
    const rect = all[id];
    const next = event.shiftKey
      ? {
          ...rect,
          w: rect.w + direction[0] * STEP,
          h: rect.h + direction[1] * STEP,
        }
      : {
          ...rect,
          x: rect.x + direction[0] * STEP,
          y: rect.y + direction[1] * STEP,
        };
    commit({ ...all, [id]: fit(next, screen.w, screen.h) });
  };

  const reset = () => {
    const screen = sizeRef.current;
    if (!screen) return;
    touchedRef.current = false;
    restoreRef.current = {};
    dragRef.current = null;
    commit(layoutFor(ids, screen.w, screen.h));
    setOrder(ids);
    setLive(null);
  };

  const activeWindow = windows.find((win) => win.id === active) || windows[0];
  const activeRect = rects ? rects[activeWindow.id] : null;
  let zoneText = 'none';
  let snapText = magnet ? 'none' : 'magnets off';
  if (live) {
    if (live.zone) zoneText = live.zone.name;
    else if (live.preview) zoneText = live.preview.label;
    if (live.guides.length) {
      snapText = live.guides
        .map((guide) => `${guide.label} (${guide.axis})`)
        .join(' + ');
    } else {
      snapText = live.magnetic ? 'none' : 'magnets off';
    }
  }
  const number = (value) => (activeRect ? value : '...');

  return (
    <div className="tg-monitor">
      <div className="tg-screen" ref={screenRef} data-tool={tool}>
        <span className="tg-wallpaper" aria-hidden="true">
          {wallpaper}
        </span>
        {live && live.preview && (
          <div
            className="tg-preview"
            aria-hidden="true"
            style={{
              left: live.preview.rect.x,
              top: live.preview.rect.y,
              width: live.preview.rect.w,
              height: live.preview.rect.h,
            }}
          />
        )}
        {windows.map((win, index) => {
          const rect = rects ? rects[win.id] : null;
          const fraction = WIDE[index % WIDE.length];
          const dragging = live && live.id === win.id;
          const resizing = dragging && live.mode === 'resize';
          const style = rect
            ? { left: rect.x, top: rect.y, width: rect.w, height: rect.h }
            : {
                left: `${fraction[0] * 100}%`,
                top: `${fraction[1] * 100}%`,
                width: `${fraction[2] * 100}%`,
                height: `${fraction[3] * 100}%`,
              };
          style.zIndex = order.indexOf(win.id) + 2;
          if (resizing) style.cursor = live.zone.cursor;
          const Heading = index === 0 ? 'h1' : 'p';
          return (
            <div
              key={win.id}
              role="group"
              tabIndex={0}
              aria-label={`${win.title} window. Drag it anywhere to move it.`}
              aria-describedby={keysId}
              className={`tg-win tg-win-${TONES[index % TONES.length]}${
                dragging ? ' tg-win-held' : ''
              }${live ? '' : ' tg-win-ease'}`}
              style={style}
              onPointerDown={(event) => onPointerDown(event, win.id)}
              onPointerMove={onPointerMove}
              onPointerUp={(event) => endDrag(event, true)}
              onPointerCancel={(event) => endDrag(event, false)}
              onLostPointerCapture={(event) => endDrag(event, false)}
              onDoubleClick={() => toggleMaximize(win.id)}
              onContextMenu={(event) => event.preventDefault()}
              onKeyDown={(event) => onKeyDown(event, win.id)}
              onFocus={() => raise(win.id)}
            >
              <div className="tg-win-bar">
                <span>{win.title}</span>
                <i aria-hidden="true" />
              </div>
              <div className="tg-win-body">
                <Heading className="tg-win-head">{win.heading}</Heading>
                <p className="tg-win-text">{win.body}</p>
              </div>
              {resizing && (
                <div className="tg-zones" aria-hidden="true">
                  {Array.from({ length: 9 }, (_, cell) => (
                    <i
                      key={cell}
                      className={cell === live.zone.index ? 'tg-zone-on' : ''}
                    />
                  ))}
                  {rect && (
                    <b>
                      {rect.w} &times; {rect.h}
                    </b>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {live &&
          size &&
          live.guides.map((guide) => (
            <div
              key={guide.axis}
              aria-hidden="true"
              className={`tg-guide tg-guide-${guide.axis}`}
              style={
                guide.axis === 'x'
                  ? { left: clamp(guide.pos - 1, 0, size.w - 3) }
                  : { top: clamp(guide.pos - 1, 0, size.h - 3) }
              }
            />
          ))}
      </div>

      <div className="tg-taskbar">
        <dl className="tg-readout" aria-label="Live window readout">
          <div className="tg-read-name">
            <dt>window</dt>
            <dd>{activeWindow.title}</dd>
          </div>
          <div className="tg-read-num">
            <dt>x</dt>
            <dd>{number(activeRect && activeRect.x)}</dd>
          </div>
          <div className="tg-read-num">
            <dt>y</dt>
            <dd>{number(activeRect && activeRect.y)}</dd>
          </div>
          <div className="tg-read-num">
            <dt>w</dt>
            <dd>{number(activeRect && activeRect.w)}</dd>
          </div>
          <div className="tg-read-num">
            <dt>h</dt>
            <dd>{number(activeRect && activeRect.h)}</dd>
          </div>
          <div className="tg-read-action">
            <dt>action</dt>
            <dd className={live ? 'tg-read-live' : ''}>
              {live ? live.mode : 'idle'}
            </dd>
          </div>
          <div className="tg-read-zone">
            <dt>zone</dt>
            <dd>{zoneText}</dd>
          </div>
          <div className="tg-read-snap">
            <dt>snap</dt>
            <dd className={live && live.guides.length ? 'tg-read-live' : ''}>
              {snapText}
            </dd>
          </div>
        </dl>
        <div className="tg-controls">
          <div
            className="tg-segment"
            role="group"
            aria-label="What a left-drag or a finger drag does"
          >
            <button
              type="button"
              aria-pressed={tool === 'move'}
              onClick={() => setTool('move')}
            >
              <ArrowsOutCardinalIcon size={16} weight="bold" /> Move
            </button>
            <button
              type="button"
              aria-pressed={tool === 'resize'}
              onClick={() => setTool('resize')}
            >
              <ArrowsOutSimpleIcon size={16} weight="bold" /> Resize
            </button>
          </div>
          <button
            type="button"
            className="tg-chip-btn"
            aria-pressed={magnet}
            onClick={() => setMagnet((value) => !value)}
          >
            <MagnetIcon size={16} weight="bold" /> Magnetic edges{' '}
            {magnet ? 'on' : 'off'}
          </button>
          <button type="button" className="tg-chip-btn" onClick={reset}>
            <ArrowCounterClockwiseIcon size={16} weight="bold" /> Reset layout
          </button>
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ number, children }) {
  return (
    <p className="tg-label">
      <span>{number}</span>
      {children}
    </p>
  );
}

export default function TugProjectPage() {
  const { cfg, project, loading, failed } = useAppConfig();
  useThemeFonts(FONTS, 'tug-showcase');
  const prefersReducedMotion = useReducedMotion();
  const { reduceMotion } = useAnimation();

  if (loading) return <AppLoading />;
  if (failed || !cfg)
    return <AppMissing background="#050816" color="#F4F6FF" />;

  const {
    hero,
    gestures,
    snapping,
    reliability,
    settings,
    install,
    cli,
    build,
    notYet,
  } = cfg;
  const still = prefersReducedMotion || reduceMotion;
  const meta = [
    ...(cfg.platforms || []),
    ...(cfg.stack || []),
    ...(cfg.license ? [`${cfg.license} License`] : []),
    ...(cfg.facts || []),
  ];

  return (
    <div className={`tg-root${still ? ' tg-still' : ''}`} id="tug-top">
      <AppSeo cfg={cfg} project={project} />
      <a className="tg-skip" href="#tug-gestures">
        Skip the interactive desktop
      </a>

      <header className="tg-nav tg-wrap">
        <Link to="/projects" className="tg-back">
          <ArrowLeftIcon size={16} weight="bold" /> Projects
        </Link>
        <a className="tg-brand" href="#tug-top">
          <img src={cfg.icon} width="256" height="256" alt="" />
          {cfg.name}
          <span>v{cfg.version}</span>
        </a>
        <a
          className="tg-btn tg-btn-small"
          href={cfg.download}
          target="_blank"
          rel="noreferrer"
        >
          <DownloadSimpleIcon size={16} weight="bold" /> Download
        </a>
      </header>

      <section className="tg-hero tg-wrap" aria-label={cfg.tagline}>
        <div className="tg-hero-top">
          <p className="tg-kicker">{hero.kicker}</p>
          <p className="tg-sub">{cfg.subtitle}</p>
        </div>

        <Desktop
          windows={hero.windows}
          wallpaper={cfg.name}
          keysId="tug-desktop-keys"
        />

        <div className="tg-hero-foot">
          <div className="tg-hints">
            <p>{hero.hint}</p>
            <p>{hero.touch}</p>
            <p id="tug-desktop-keys">{hero.keys}</p>
          </div>
          <div className="tg-hero-cta">
            <a
              className="tg-btn"
              href={cfg.download}
              target="_blank"
              rel="noreferrer"
            >
              <DownloadSimpleIcon size={18} weight="bold" /> Download for
              Windows
            </a>
            <a
              className="tg-btn tg-btn-ghost"
              href={cfg.repo}
              target="_blank"
              rel="noreferrer"
            >
              <GithubLogoIcon size={18} weight="bold" /> Source on GitHub
            </a>
            <ul className="tg-meta">
              {meta.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section
        className="tg-gestures tg-wrap"
        id="tug-gestures"
        aria-labelledby="tug-gestures-title"
      >
        <div className="tg-section-head">
          <SectionLabel number="01">{gestures.label}</SectionLabel>
          <h2 id="tug-gestures-title">{gestures.title}</h2>
          <p>{gestures.intro}</p>
        </div>
        <ol className="tg-gesture-list">
          {gestures.items.map((item, index) => (
            <li key={item.gesture}>
              <span className="tg-gesture-no">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3>{item.gesture}</h3>
              <p>{item.effect}</p>
            </li>
          ))}
        </ol>
        <div className="tg-actions">
          <div>
            <h3>{gestures.buttonsIntro}</h3>
            <ul className="tg-chips tg-chips-blue">
              {gestures.buttons.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>{gestures.wheelIntro}</h3>
            <ul className="tg-chips tg-chips-rust">
              {gestures.wheel.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="tg-aside">{gestures.pointer}</p>
          </div>
        </div>
      </section>

      <section
        className="tg-band tg-band-blue"
        aria-labelledby="tug-snap-title"
      >
        <div className="tg-wrap tg-snap">
          <div className="tg-snap-copy">
            <SectionLabel number="02">{snapping.label}</SectionLabel>
            <h2 id="tug-snap-title">{snapping.title}</h2>
            <p>{snapping.magnetic}</p>
          </div>
          <div className="tg-snap-zones">
            <h3>{snapping.zonesTitle}</h3>
            <p>{snapping.zonesIntro}</p>
            <ul className="tg-zone-figs">
              {snapping.zones.map((zone) => (
                <li key={zone.shape}>
                  <div
                    className={`tg-zone-fig tg-zone-${zone.shape}`}
                    aria-hidden="true"
                  >
                    <i />
                    <b />
                  </div>
                  <strong>{zone.edge}</strong>
                  <span>{zone.result}</span>
                </li>
              ))}
            </ul>
            <ul className="tg-notes">
              {snapping.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section
        className="tg-band tg-band-rust"
        aria-labelledby="tug-rely-title"
      >
        <div className="tg-wrap tg-rely">
          <div className="tg-rely-side">
            <SectionLabel number="03">{reliability.label}</SectionLabel>
            <h2 id="tug-rely-title">{reliability.title}</h2>
            <p>{reliability.intro}</p>
            <div className="tg-pulse">
              <p className="tg-pulse-figure">
                {reliability.pulse.value}
                <span>{reliability.pulse.unit}</span>
              </p>
              <div className="tg-pulse-bar" aria-hidden="true" />
              <p className="tg-pulse-label">{reliability.pulse.label}</p>
            </div>
          </div>
          <div className="tg-rely-main">
            <ol className="tg-rely-list">
              {reliability.items.map((item, index) => (
                <li key={item.title}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </li>
              ))}
            </ol>
            <p className="tg-rely-foot">{reliability.footnote}</p>
          </div>
        </div>
      </section>

      <section
        className="tg-settings tg-wrap"
        aria-labelledby="tug-settings-title"
      >
        <div className="tg-section-head">
          <SectionLabel number="04">{settings.label}</SectionLabel>
          <h2 id="tug-settings-title">{settings.title}</h2>
          <p>{settings.intro}</p>
        </div>
        <div className="tg-shots">
          {settings.shots.map((shot) => (
            <figure className="tg-shot" key={shot.label}>
              <img
                src={shot.src}
                width="660"
                height="551"
                loading="lazy"
                alt={shot.alt}
              />
              <figcaption>
                <strong>{shot.label}</strong>
                {shot.caption}
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="tg-notes-grid">
          <article className="tg-note">
            <h3>{settings.exceptions.title}</h3>
            <p>{settings.exceptions.body}</p>
          </article>
          <article className="tg-note tg-note-rust">
            <h3>{settings.textFile.title}</h3>
            <code>{settings.textFile.path}</code>
            <p>{settings.textFile.body}</p>
          </article>
        </div>
      </section>

      <section
        className="tg-band tg-band-paper"
        aria-labelledby="tug-install-title"
      >
        <div className="tg-wrap tg-install">
          <div className="tg-install-main">
            <SectionLabel number="05">{install.label}</SectionLabel>
            <h2 id="tug-install-title">{install.title}</h2>
            <ol className="tg-steps">
              {install.steps.map((step, index) => (
                <li key={step.title}>
                  <span aria-hidden="true">{index + 1}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="tg-uninstall">{install.uninstall}</p>
            <div className="tg-install-cta">
              <a
                className="tg-btn"
                href={cfg.download}
                target="_blank"
                rel="noreferrer"
              >
                <DownloadSimpleIcon size={18} weight="bold" /> Get {cfg.name} v
                {cfg.version}
              </a>
              <a
                className="tg-btn tg-btn-ghost"
                href={cfg.repo}
                target="_blank"
                rel="noreferrer"
              >
                Read the source <ArrowUpRightIcon size={18} weight="bold" />
              </a>
            </div>
            <article className="tg-admin">
              <h3>{install.admin.title}</h3>
              <p>{install.admin.body}</p>
            </article>
          </div>

          <div className="tg-install-side">
            <div className="tg-terminal">
              <h3>{cli.title}</h3>
              <dl>
                {cli.commands.map((item) => (
                  <div key={item.cmd}>
                    <dt>
                      <code>{item.cmd}</code>
                    </dt>
                    <dd>{item.does}</dd>
                  </div>
                ))}
              </dl>
              <p>{cli.diag}</p>
              <p>
                {cli.log} <code>{cli.logPath}</code>
              </p>
            </div>
            <div className="tg-side-pair">
              <article>
                <h3>{build.title}</h3>
                <p>{build.body}</p>
                <pre>
                  <code>{build.commands.join('\n')}</code>
                </pre>
                <p>{build.result}</p>
              </article>
              <article>
                <h3>{notYet.title}</h3>
                <ul>
                  {notYet.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            </div>
          </div>
        </div>
      </section>

      <footer className="tg-footer tg-wrap">
        <Link to="/projects" className="tg-back">
          <ArrowLeftIcon size={16} weight="bold" /> Back to projects
        </Link>
        <span>
          {cfg.name} / v{cfg.version}
        </span>
        <span>{cfg.tagline}</span>
      </footer>
    </div>
  );
}

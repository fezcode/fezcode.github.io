import {
  buildRoad,
  ease,
  clamp01,
  placeAt,
  restOf,
  rollWheel,
} from './dunesRoad';

const KEYS = {
  ArrowRight: 1,
  ArrowDown: 1,
  PageDown: 1,
  ' ': 1,
  ArrowLeft: -1,
  ArrowUp: -1,
  PageUp: -1,
  Home: -Infinity,
  End: Infinity,
};
// Milliseconds a reveal takes. It keeps its own pace, and pressing on does not
// cut it short.
const REVEAL_TIME = 4200;

/**
 * Walks along the road: one notch, swipe or key press is one stop, and a
 * finger or the scroll bar that lets go between two stops is taken to one.
 */
export function startWalk(root, track, { categories, still, start }) {
  const road = buildRoad(categories);
  const { stops } = road;
  const stopListening = new AbortController();
  const { signal } = stopListening;
  let height = root.clientHeight;
  let walk = null;
  let aim = 0;
  let roll = null;
  let touching = false;
  let quietSince = 0;

  const measure = () => {
    height = root.clientHeight;
    track.style.height = `${(road.length + 1) * height}px`;
  };
  const find = (category, k) =>
    stops.findIndex((stop) => stop.category === category && stop.k === k);
  measure();
  if (start) {
    const first = start.winner ? -1 : find(start.category, 1);
    const at = first < 0 ? find(start.category, 0) : first;
    if (at >= 0) root.scrollTop = restOf(stops[at]) * height;
  }
  let position = root.scrollTop / height;
  let lastTop = root.scrollTop;
  let { i: current } = placeAt(road, position);

  function show(index) {
    const to = restOf(stops[index]);
    const from = root.scrollTop / height;
    const distance = Math.abs(to - from);
    aim = index;
    if (still || distance > 5) {
      walk = null;
      root.scrollTop = to * height;
      return;
    }
    const near = Math.abs(index - current) <= 1;
    const reveal = stops[index].type === 'win' && near && to - from > 2;
    walk = {
      from,
      to,
      reveal,
      start: performance.now(),
      time: reveal
        ? REVEAL_TIME
        : near
          ? 460 + Math.min(1.6, distance) * 280
          : 1300,
    };
  }
  function step(by) {
    const done = walk ? (performance.now() - walk.start) / walk.time : 1;
    if (walk?.reveal && by > 0 && done < 0.78) return;
    const at = walk ? aim : current;
    const to = Math.min(stops.length - 1, Math.max(0, at + by));
    if (to !== at || !walk) show(to);
  }

  root.addEventListener(
    'keydown',
    (event) => {
      let by = KEYS[event.key];
      if (!by || event.altKey || event.ctrlKey || event.metaKey) return;
      // Space still presses the button or link that has the focus.
      if (event.key === ' ' && event.target.closest('a, button')) return;
      if (event.key === ' ' && event.shiftKey) by = -1;
      event.preventDefault();
      step(by);
    },
    { signal },
  );
  root.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      const { deltaX, deltaY, deltaMode } = event;
      const by = Math.abs(deltaY) > Math.abs(deltaX) ? deltaY : deltaX;
      roll = rollWheel(roll, by * (deltaMode ? 40 : 1), performance.now());
      if (roll.step) step(roll.step);
    },
    { passive: false, signal },
  );
  const touch = (event) => {
    touching = event.touches.length > 0;
    if (touching) walk = null;
  };
  ['touchstart', 'touchend', 'touchcancel'].forEach((name) =>
    root.addEventListener(name, touch, { passive: true, signal }),
  );

  return {
    stops,
    show,
    step,
    get walking() {
      return Boolean(walk);
    },
    go(category, k = 0) {
      show(find(category, k));
    },
    /** The reader stays at the same stop when the window changes. */
    resize() {
      const at = root.scrollTop / height;
      measure();
      root.scrollTop = at * height;
      position = at;
      walk = null;
    },
    /** Moves on by one frame and says where the reader is now. */
    advance(now, dt) {
      if (walk) {
        const t = clamp01((now - walk.start) / walk.time);
        position =
          walk.from + (walk.to - walk.from) * (walk.reveal ? t : ease(t));
        root.scrollTop = position * height;
        if (t === 1) walk = null;
      } else {
        const goal = root.scrollTop / height;
        const gap = goal - position;
        position =
          still || Math.abs(gap) > 5 || Math.abs(gap) < 0.0004
            ? goal
            : position + gap * (1 - Math.exp(-dt * 9));
      }
      const settling = Math.abs(root.scrollTop / height - position) > 0.003;
      if (walk || touching || settling || root.scrollTop !== lastTop) {
        quietSince = now;
      }
      lastTop = root.scrollTop;
      const place = placeAt(road, position);
      current = place.i;
      if (place.turn > 0 && !walk && now - quietSince > 180) {
        quietSince = now;
        show(place.turn > 0.4 ? place.i + 1 : place.i);
      }
      return place;
    },
    dispose() {
      stopListening.abort();
    },
  };
}

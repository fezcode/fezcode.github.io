// Where every stop lies along the scroll. Distances are in screens. Nothing
// here touches the page.

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (x) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

const REST = { open: 0.4, nominee: 0.35, win: 1.1, end: 0.6 };
const TURN = 1.1;
const REVEAL = 2.6;
// The nominees of one category never take more scrolling than this.
const LONGEST = 7;

/**
 * The stops of a year: the opening, each category's nominees and then its
 * winner, and the closing. A stop rests for a while, then turns into the next.
 * `k` is the place in the category's items, where the winner is 0.
 */
export function buildRoad(categories) {
  const stops = [{ type: 'open', category: -1 }];
  categories.forEach(({ items }, category) => {
    const others = items.length - 1;
    const pace = Math.min(1, LONGEST / (others * (REST.nominee + TURN)));
    for (let k = 1; k <= others; k += 1) {
      stops.push({ type: 'nominee', category, k, pace });
    }
    stops.push({ type: 'win', category, k: 0 });
  });
  stops.push({ type: 'end', category: -1 });
  let at = 0;
  stops.forEach((stop, i) => {
    const { pace = 1 } = stop;
    const next = stops[i + 1];
    stop.from = at;
    stop.rest = REST[stop.type] * pace;
    if (!next) stop.turn = 0;
    else stop.turn = next.type === 'win' ? REVEAL : TURN * pace;
    at += stop.rest + stop.turn;
  });
  return { stops, length: at };
}

/** Which stop is on show, and how far it has turned into the next one. */
export function placeAt({ stops }, screens) {
  let i = stops.length - 1;
  while (i > 0 && screens < stops[i].from) i -= 1;
  const { from, rest, turn } = stops[i];
  return { i, turn: turn ? clamp01((screens - from - rest) / turn) : 0 };
}

/** The scroll position that shows a stop at its best. */
export const restOf = ({ from, rest }) => from + rest * 0.8;

/**
 * Turns wheel events into single steps. Notches of a mouse all have the same
 * size and may follow each other; a trackpad's swipe fades out, and its tail
 * must not count again.
 */
export function rollWheel(last, delta, now) {
  const fresh = !last || now - last.now > 160 || delta * last.delta < 0;
  const sum = (fresh ? 0 : last.sum) + delta;
  const size = Math.abs(delta);
  const again = size >= 80 && size >= Math.abs(last?.delta || 0);
  const free = fresh || !last.spent || (again && now - last.stepped > 380);
  const step = free && Math.abs(sum) >= 30 ? Math.sign(sum) : 0;
  return {
    now,
    delta,
    step,
    sum: step ? 0 : sum,
    spent: Boolean(step) || (!fresh && last.spent),
    stepped: step ? now : last?.stepped || 0,
  };
}

// Metres of desert between things.
const START = -20;
const APART = 25;
const BEFORE_WINNER = 41;
const BETWEEN = 54;
const CLOSING = 110;

/** The middle of the valley, which winds from side to side. */
export const bend = (z) => 24 * Math.sin(z * 0.0185);

/** Where every cover stands, category by category, and the closing row. */
export function layOut(categories) {
  let z = START;
  const places = categories.map(({ items }) => {
    const spots = [];
    for (let k = 1; k < items.length; k += 1) {
      const side = k % 2 ? 1 : -1;
      spots[k] = { z, x: bend(z) + side * 4.4, side };
      z -= k < items.length - 1 ? APART : BEFORE_WINNER;
    }
    spots[0] = { z, x: bend(z) - 4.6, side: -1 };
    z -= BETWEEN;
    return spots;
  });
  return { places, end: z + BETWEEN - CLOSING };
}

/** Width and height of a cover; wide ones are lower, so none towers. */
export function coverSize(ratio, tall) {
  const share = ratio > 1.2 ? 0.62 : ratio > 0.9 ? 0.82 : 1;
  return [tall * share * ratio, tall * share];
}

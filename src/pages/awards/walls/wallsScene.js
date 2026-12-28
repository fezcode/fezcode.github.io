import { createSun } from './sunShader';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const isSmall = () => window.innerWidth <= 820;

const SHADOWS = 5;
const PLAIN = 9;
// How prints hang along a wall: centre y and height, in screens, repeating.
const HANG = [
  [0.61, 0.46],
  [0.55, 0.54],
  [0.64, 0.42],
  [0.56, 0.52],
  [0.62, 0.45],
];
// Video stills are wide and phones are narrow, so there they hang in two rows.
const ROWS_WIDE = [
  [0.4, 0.3],
  [0.77, 0.27],
];
const ROWS_SMALL = [
  [0.42, 0.27],
  [0.78, 0.24],
];
// Screens of scrolling before the wall moves, and for the winner after it.
const LEAD = 0.15;
const REVEAL = 3.3;

function paintPlaster() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const pen = canvas.getContext('2d');
  let seed = 3;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i += 1) {
    const x = random() * 512;
    const y = random() * 512;
    const r = 12 + random() * 70;
    const stain = pen.createRadialGradient(x, y, 0, x, y, r);
    stain.addColorStop(0, `rgba(0,0,0,${random() * 0.09})`);
    stain.addColorStop(1, 'rgba(0,0,0,0)');
    pen.fillStyle = stain;
    // Repeated across the edges so the tile has no seam.
    for (const dx of [0, -512, 512]) {
      for (const dy of [0, -512, 512]) {
        pen.setTransform(1, 0, 0, 1, dx, dy);
        pen.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
    }
  }
  pen.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 9000; i += 1) {
    pen.fillStyle = `rgba(0,0,0,${random() * 0.12})`;
    pen.fillRect(random() * 512, random() * 512, 1 + random() * 2, 1);
  }
  return canvas.toDataURL();
}

const ratioOf = (image) =>
  image.naturalWidth ? image.naturalWidth / image.naturalHeight : 2 / 3;

/**
 * Hangs the prints along the wall, left to right, with the winner next to last.
 * Returns their places by print, and how far the wall must move to show all.
 */
function hangAlong(ratios, small, width, height) {
  const wide = ratios.filter((ratio) => ratio > 1.2).length * 2 > ratios.length;
  const rows = small ? ROWS_SMALL : wide ? ROWS_WIDE : null;
  const order = ratios.map((_, k) => k).slice(1);
  order.splice(Math.max(0, order.length - 1), 0, 0);
  const edge = small ? 18 : width * 0.04;
  const gap = small ? 16 : width * 0.034;
  const ends = rows ? [edge, edge + (small ? 40 : width * 0.09)] : [edge];
  const places = [];
  order.forEach((k, n) => {
    const ratio = ratios[k];
    const row = rows ? n % 2 : 0;
    const [y, tall] = rows ? rows[row] : HANG[n % HANG.length];
    let h = tall * height * (!rows && ratio > 0.9 ? 0.78 : 1);
    let w = h * ratio;
    const widest = width * (small ? 0.62 : 0.32);
    if (w > widest) {
      w = widest;
      h = w / ratio;
    }
    places[k] = { w, h, x: ends[row], y: y * height - h / 2, n };
    ends[row] += w + gap;
  });
  const long = Math.max(...ends) - gap + edge;
  // A wall that fits on the screen hangs in its middle instead.
  if (long < width) places.forEach((at) => (at.x += (width - long) / 2));
  return { places, pan: Math.max(0, long - width) };
}

/** Size and place of the winner once it has come forward. */
function forward(ratio, onRight, small, width, height) {
  // On short phones the winner stays clear of the two rows of links above.
  let h = (small ? Math.min(0.34, 0.61 - 210 / height) : 0.76) * height;
  let w = h * ratio;
  const widest = width * (small ? 0.7 : 0.42);
  if (w > widest) {
    w = widest;
    h = w / ratio;
  }
  const middle = width * (onRight ? 0.745 : 0.255);
  return {
    w,
    h,
    x: small ? 18 : middle - w / 2,
    y: height * (small ? 0.305 : 0.525) - h / 2,
  };
}

/** Ties the walls and their light to scrolling. Returns { go, dispose }. */
export function startWalls(root, options) {
  const { header, darkInk, still, start, onCategory } = options;
  const sections = [...root.querySelectorAll('[data-wall]')];
  const walls = root.querySelectorAll('[data-wall="category"]');
  const parts = [...walls].map((section) => ({
    section,
    onRight: section.dataset.side === 'right',
    word: section.querySelector('.aw-wall-word'),
    text: section.querySelector('.aw-wall-text'),
    prints: [...section.querySelectorAll('.aw-print')].map((element) => ({
      element,
      image: element.querySelector('img'),
      caption: element.querySelector('figcaption'),
    })),
    places: [],
    pan: 0,
    walk: 0,
  }));
  const night = sections[sections.length - 1];
  const sun = createSun(root.querySelector('.aw-walls-sun'));
  root.style.setProperty('--plaster', `url(${paintPlaster()})`);

  // Works out every wall for this window and the covers loaded so far. A wall
  // with more prints is a longer walk; the reader stays where they were.
  const measure = (width, height, small) => {
    const top = root.scrollTop;
    let moved = 0;
    parts.forEach((part) => {
      const { section } = part;
      const from = section.offsetTop - moved;
      const before = from + (part.walk + 1) * height;
      const { places, pan } = hangAlong(
        part.prints.map(({ image }) => ratioOf(image)),
        small,
        width,
        height,
      );
      const walk = (pan / height) * 0.85;
      if (Math.abs(walk - part.walk) > 0.001) {
        section.style.height = `${(REVEAL + walk) * height}px`;
        if (top >= before - height * 0.6) moved += (walk - part.walk) * height;
      }
      Object.assign(part, { places, pan, walk });
    });
    if (moved) root.scrollTop = top + moved;
    return moved;
  };
  const stopOf = (i, item = 0) => {
    const { section, places, pan, walk } = parts[i];
    const height = root.clientHeight;
    if (!item) return section.offsetTop + (walk + 1.72) * height;
    const at = places[item];
    const shown = clamp01(
      (at.x + at.w / 2 - root.clientWidth / 2) / (pan || 1),
    );
    return section.offsetTop + (LEAD + shown * walk) * height;
  };
  measure(root.clientWidth, root.clientHeight, isSmall());
  if (start >= 0) root.scrollTop = stopOf(start);

  let position = root.scrollTop;
  let last = performance.now();
  let time = still ? 30 : 0;
  let average = 16;
  let detail = 0.6 * Math.min(1.5, window.devicePixelRatio || 1);
  let active = null;
  let drawn = '';
  let measured = '';
  let frameId = 0;

  const hang = (part, width, height, small) => {
    const top = part.section.offsetTop - position;
    const tall = part.section.offsetHeight;
    if (top > height * 1.05 || top < -tall) return;
    const scrolled = -top / height;
    const { places, pan, walk } = part;
    const passed = walk ? clamp01((scrolled - LEAD) / walk) * pan : 0;
    const along = clamp01((scrolled - walk) / (REVEAL - 1));
    const entering = clamp01(top / height);
    const reading = smooth(0.5, 0.66, along);
    part.word.style.transform = `translate(${-entering * width * 0.12}px, ${
      -smooth(0.2, 0.58, along) * height * 0.95
    }px)`;
    part.text.style.opacity = reading;
    part.text.inert = reading < 0.5;
    part.text.style.transform = `translateY(${(1 - reading) * 34}px)`;

    // The winner steps forward while the rest of the wall passes by.
    const leaving = smooth(0.14, 0.56, along) * width * 1.15;
    part.prints.forEach(({ element, image, caption }, k) => {
      const from = places[k];
      const first = k === 0;
      const t = first ? smooth(0.18, 0.58, along) : 0;
      const to = first
        ? forward(ratioOf(image), part.onRight, small, width, height)
        : from;
      const x = mix(from.x - passed, to.x, t) - (first ? 0 : leaving);
      const w = mix(from.w, to.w, t);
      const rise = entering * height * (0.06 + 0.05 * (from.n % 5));
      const visible = x < width + 40 && x + w > -40;
      element.style.visibility = visible ? 'visible' : 'hidden';
      if (!visible) return;
      element.style.width = `${w}px`;
      element.style.height = `${mix(from.h, to.h, t)}px`;
      element.style.transform = `translate(${x}px, ${
        mix(from.y, to.y, t) + rise
      }px)`;
      element.style.zIndex = first ? 5 : 2;
      caption.style.opacity = first ? 1 - smooth(0.12, 0.25, along) : 1;
    });
  };

  const frame = (now) => {
    frameId = requestAnimationFrame(frame);
    const elapsed = now - last;
    const dt = Math.min(0.05, elapsed / 1000);
    last = now;
    average = average * 0.96 + Math.min(100, elapsed) * 0.04;
    if (average > 19 && detail > 0.34) {
      detail *= 0.85;
      average = 16;
    }
    const width = root.clientWidth;
    const height = root.clientHeight;
    const small = isSmall();
    const gap = root.scrollTop - position;
    position =
      still || Math.abs(gap) > height * 6
        ? root.scrollTop
        : position + gap * (1 - Math.exp(-dt * 6));
    if (!still) time += dt;

    // Morning at the first wall, nightfall after the last.
    const day = clamp01(position / (night.offsetTop || 1));
    // The page itself only changes with the scroll, the size or a cover that
    // has just loaded; between those only the shadows move.
    const covers = parts.reduce(
      (sum, part) =>
        sum + part.prints.filter(({ image }) => image.naturalWidth).length,
      0,
    );
    const state = [position.toFixed(1), width, height, covers].join();
    if (state !== drawn) {
      const size = [width, height, covers].join();
      if (size !== measured) {
        measured = size;
        position += measure(width, height, small);
      }
      drawn = state;
      root.style.setProperty('--sun-x', `${mix(20, -20, day).toFixed(1)}px`);
      root.style.setProperty(
        '--sun-y',
        `${mix(16, 24, Math.abs(day - 0.5) * 2).toFixed(1)}px`,
      );
      parts.forEach((part) => hang(part, width, height, small));
    }

    const tops = sections.map((section) => section.offsetTop - position);
    const nightTop = tops[tops.length - 1];
    let on = -1;
    parts.forEach((part, i) => {
      if (tops[i + 1] < height * 0.5) on = i;
    });
    if (nightTop < height * 0.5) on = -1;
    if (on !== active) {
      active = on;
      onCategory(on);
    }
    const under = parts.findIndex(
      ({ section }, i) =>
        tops[i + 1] < 40 && tops[i + 1] + section.offsetHeight > 40,
    );
    header.classList.toggle('is-ink', Boolean(darkInk[under]));

    if (!sun) return;
    let above = 0;
    tops.forEach((top, i) => {
      if (top <= 0) above = i;
    });
    const next = tops[above + 1] ?? 1e6;
    // The opening shares the first wall's window; the night has no shadow.
    const motif = (i) => {
      if (i >= sections.length - 1) return PLAIN;
      return i === 0 ? 0 : (i - 1) % SHADOWS;
    };
    const pinned = above > 0 && above < sections.length - 1;
    sun.draw(Math.round(width * detail), Math.round(height * detail), {
      time,
      day,
      split: next * detail,
      night: clamp01(1 - nightTop / height),
      motif0: motif(above),
      motif1: motif(above + 1),
      offset0: pinned
        ? -Math.max(0, height - next) / height
        : tops[above] / height,
      offset1: next / height,
    });
  };
  frameId = requestAnimationFrame(frame);

  return {
    go(i, item) {
      const to = stopOf(i, item);
      const far = Math.abs(to - root.scrollTop) > root.clientHeight * 5;
      root.scrollTo({
        top: to,
        behavior: still || far ? 'auto' : 'smooth',
      });
    },
    dispose() {
      cancelAnimationFrame(frameId);
      sun?.dispose();
    },
  };
}

// One WebGL renderer for many small Flow fields.
//
// A page full of cards can't give each card its own WebGL context: browsers
// keep only about sixteen alive and silently drop the oldest. So a single
// hidden WebGL canvas renders the Studio Flow shader (the same field as
// StudioFlow and Sunroom's Flow) for each visible tile in turn, and copies the
// frame into that tile's ordinary 2D canvas.
//
// Tiles off screen are skipped, everything pauses when the tab is hidden, and
// under reduced motion each tile is painted once, still.

import { studioFlowFragment } from './studioFlowShader';

// Sunroom's Flow palettes: base, two washes, one accent.
export const FLOW_PALETTES = {
  hero: ['#fbf4e6', '#f6d2c0', '#c9e4d4', '#ee9166'],
  sage: ['#dcebe1', '#f3f6e6', '#a9d3ba', '#f2d9a0'],
  terra: ['#f7dfd3', '#fbf1e2', '#f0b89c', '#f2d9a0'],
  brass: ['#f8ecd0', '#fbf4e6', '#efd39a', '#f6d2c0'],
  indigo: ['#e2e4fa', '#f4f4fd', '#b9bff0', '#f6d2c0'],
};

const rgb = (hex) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

// The field is soft, so it is drawn small and stretched, as StudioFlow does.
const SCALE = 0.4;
const FRAME_MS = 1000 / 30;

let gl = null;
let glCanvas = null;
let uniforms = null;
let failed = false;
const tiles = new Set();
let raf = 0;
let last = 0;
let observer = null;

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function setup() {
  if (gl || failed) return Boolean(gl);
  glCanvas = document.createElement('canvas');
  gl = glCanvas.getContext('webgl', {
    antialias: false,
    alpha: false,
    powerPreference: 'low-power',
    preserveDrawingBuffer: true,
  });
  if (!gl) {
    failed = true;
    return false;
  }
  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = compile(
    gl.VERTEX_SHADER,
    'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}',
  );
  const fs = compile(gl.FRAGMENT_SHADER, studioFlowFragment);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) {
    failed = true;
    gl = null;
    return false;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    failed = true;
    gl = null;
    return false;
  }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(prog, n);
  uniforms = {
    r: u('r'),
    t: u('t'),
    m: u('m'),
    boost: u('boost'),
    c: [0, 1, 2, 3].map((i) => u(`c${i}`)),
  };
  glCanvas.addEventListener('webglcontextlost', () => {
    // Keep the CSS washes underneath; stop drawing.
    failed = true;
    gl = null;
    cancelAnimationFrame(raf);
    tiles.forEach((tile) => (tile.canvas.style.opacity = '0'));
  });
  return true;
}

function paint(tile, now) {
  const { canvas, ctx } = tile;
  const w = canvas.width;
  const h = canvas.height;
  if (w < 2 || h < 2) return;
  if (glCanvas.width < w || glCanvas.height < h) {
    glCanvas.width = Math.max(glCanvas.width, w);
    glCanvas.height = Math.max(glCanvas.height, h);
  }
  tile.mx += (tile.tx - tile.mx) * 0.06;
  tile.my += (tile.ty - tile.my) * 0.06;
  tile.boost += ((tile.surging ? 1 : 0) - tile.boost) * 0.08;
  gl.viewport(0, 0, w, h);
  gl.uniform2f(uniforms.r, w, h);
  tile.palette.forEach((c, i) => gl.uniform3fv(uniforms.c[i], c));
  // Surging speeds the water up a little while the pointer is over the card.
  tile.clock += (now - (tile.at || now)) * (1 + tile.boost * 2.5);
  tile.at = now;
  gl.uniform1f(uniforms.t, tile.offset + tile.clock / 1000);
  gl.uniform2f(uniforms.m, tile.mx, tile.my);
  gl.uniform1f(uniforms.boost, tile.boost);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  // WebGL's origin is bottom-left: the tile's frame is the bottom strip.
  ctx.drawImage(glCanvas, 0, glCanvas.height - h, w, h, 0, 0, w, h);
}

function loop(now) {
  raf = requestAnimationFrame(loop);
  if (now - last < FRAME_MS) return;
  last = now;
  tiles.forEach((tile) => {
    if (tile.visible && !tile.still) paint(tile, now);
  });
}

function sync() {
  cancelAnimationFrame(raf);
  raf = 0;
  if (!gl || reducedMotion() || document.hidden) return;
  if ([...tiles].some((tile) => tile.visible && !tile.still))
    raf = requestAnimationFrame(loop);
}

function size(tile) {
  const box = tile.host.getBoundingClientRect();
  tile.canvas.width = Math.max(2, Math.round(box.width * SCALE));
  tile.canvas.height = Math.max(2, Math.round(box.height * SCALE));
  if (gl) paint(tile, performance.now());
}

const seedOf = (key) =>
  [...String(key)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7);

// Registers a tile. Returns a cleanup function; returns null without WebGL,
// in which case the CSS washes under the canvas are the whole effect.
export function registerFlowTile({
  host,
  canvas,
  palette = 'hero',
  seed = '',
  still = false, // the site's own reduce-motion setting
}) {
  if (!setup()) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const s = seedOf(seed);
  const tile = {
    host,
    canvas,
    ctx,
    palette: (FLOW_PALETTES[palette] || FLOW_PALETTES.hero).map(rgb),
    offset: 20 + s * 0.37, // each card starts somewhere else in the field
    clock: 0,
    at: 0,
    visible: false,
    surging: false,
    still,
    boost: 0,
    mx: 0.5,
    my: 0.5,
    tx: 0.5,
    ty: 0.5,
  };
  tiles.add(tile);

  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const t = [...tiles].find((x) => x.host === entry.target);
          if (t) t.visible = entry.isIntersecting;
        });
        sync();
      },
      { rootMargin: '120px' },
    );
    document.addEventListener('visibilitychange', sync);
  }
  observer.observe(host);
  const resize = new ResizeObserver(() => size(tile));
  resize.observe(host);

  const onEnter = () => (tile.surging = true);
  const onLeave = () => {
    tile.surging = false;
    tile.tx = 0.5;
    tile.ty = 0.5;
  };
  const onMove = (e) => {
    const box = host.getBoundingClientRect();
    tile.tx = (e.clientX - box.left) / box.width;
    tile.ty = 1 - (e.clientY - box.top) / box.height;
  };
  // Listen on the whole card, so hovering the title counts too.
  const target = host.closest('a, [data-flow-card]') || host;
  target.addEventListener('pointerenter', onEnter);
  target.addEventListener('pointerleave', onLeave);
  target.addEventListener('pointermove', onMove);

  size(tile);
  sync();

  return () => {
    tiles.delete(tile);
    observer?.unobserve(host);
    resize.disconnect();
    target.removeEventListener('pointerenter', onEnter);
    target.removeEventListener('pointerleave', onLeave);
    target.removeEventListener('pointermove', onMove);
    sync();
  };
}

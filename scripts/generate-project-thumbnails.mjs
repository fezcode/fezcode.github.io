// Project thumbnails for the /projects cards: one family of 16:10 vector
// illustrations, each showing what the project does. They float in a small
// frame on the card's Flow water, so they use bold shapes and little text.
// Run from any working directory; writes public/images/projects/thumbs/.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(
  dirname(fileURLToPath(import.meta.url)),
  '../public/images/projects/thumbs',
);

// — Studio colours —
const C = {
  ink: '#16130f',
  ink2: '#2a241e',
  paper: '#fbf8f2',
  white: '#ffffff',
  rule: '#e5e2dc',
  sunken: '#f2f0eb',
  muted: '#9a9288',
  terra: '#c96442',
  terraT: '#f7dfd3',
  sage: '#3f7a5c',
  sageT: '#dcebe1',
  brass: '#e3b65b',
  brassT: '#f6e9cc',
  indigo: '#5560d6',
  indigoT: '#e2e4fa',
  plum: '#8a5a9c',
  plumT: '#efe3f3',
  sky: '#3a8fb7',
};
const SANS = "Inter, 'Helvetica Neue', Arial, sans-serif";
const MONO =
  "'JetBrains Mono', 'SF Mono', Menlo, Consolas, 'DejaVu Sans Mono', monospace";

const esc = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

// — primitives —
const rect = (x, y, w, h, fill, r = 0, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const circle = (cx, cy, r, fill, extra = '') =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
const path = (d, fill, extra = '') =>
  `<path d="${d}" fill="${fill}" ${extra}/>`;
const stroke = (d, color, w = 8, extra = '') =>
  path(
    d,
    'none',
    `stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}`,
  );
const text = (
  x,
  y,
  value,
  size,
  fill,
  { weight = 700, font = SANS, anchor = 'start', spacing = 0 } = {},
) =>
  `<text x="${x}" y="${y}" fill="${fill}" font-family="${font}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" letter-spacing="${spacing}" xml:space="preserve">${esc(value)}</text>`;
const mono = (x, y, value, size, fill, weight = 600) =>
  text(x, y, value, size, fill, { font: MONO, weight });
// A "line of text" drawn as a rounded bar.
const bar = (x, y, w, fill = C.rule, h = 22) => rect(x, y, w, h, fill, h / 2);
const bars = (x, y, widths, fill = C.rule, gap = 46, h = 22) =>
  widths.map((w, i) => bar(x, y + i * gap, w, fill, h)).join('');
// An arrow from (x1,y) to (x2,y).
const arrow = (x1, y1, x2, y2, color = C.ink, w = 14) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hx = (d, s) => x2 - Math.cos(a + s) * d;
  const hy = (d, s) => y2 - Math.sin(a + s) * d;
  return (
    stroke(`M${x1} ${y1}L${x2} ${y2}`, color, w) +
    stroke(
      `M${hx(44, 0.55)} ${hy(44, 0.55)}L${x2} ${y2}L${hx(44, -0.55)} ${hy(44, -0.55)}`,
      color,
      w,
    )
  );
};

// A window: drop shadow, title bar with three dots, optional title.
const win = (
  x,
  y,
  w,
  h,
  {
    body = C.white,
    bar: barFill = C.sunken,
    dark = false,
    title = '',
    radius = 30,
  } = {},
) => {
  const top = 70;
  const fg = dark ? '#ffffff66' : C.muted;
  return (
    `<g filter="url(#shadow)">${rect(x, y, w, h, body, radius)}</g>` +
    `<path d="M${x} ${y + top}V${y + radius}Q${x} ${y} ${x + radius} ${y}H${x + w - radius}Q${x + w} ${y} ${x + w} ${y + radius}V${y + top}Z" fill="${barFill}"/>` +
    circle(x + 44, y + top / 2, 12, dark ? '#ffffff38' : '#d8d3ca') +
    circle(x + 82, y + top / 2, 12, dark ? '#ffffff38' : '#d8d3ca') +
    circle(x + 120, y + top / 2, 12, dark ? '#ffffff38' : '#d8d3ca') +
    (title
      ? text(x + w / 2, y + top / 2 + 11, title, 30, fg, {
          anchor: 'middle',
          weight: 600,
        })
      : '')
  );
};
// A card: shadowed rounded panel.
const card = (x, y, w, h, fill = C.white, r = 30) =>
  `<g filter="url(#shadow)">${rect(x, y, w, h, fill, r)}</g>`;
const pill = (x, y, w, h, fill, label, color, size = 34, font = SANS) =>
  rect(x, y, w, h, fill, h / 2) +
  text(x + w / 2, y + h / 2 + size * 0.36, label, size, color, {
    anchor: 'middle',
    font,
    weight: 700,
  });

const svg = (bg, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">` +
  `<defs>` +
  `<filter id="shadow" x="-15%" y="-15%" width="130%" height="150%"><feDropShadow dx="0" dy="22" stdDeviation="26" flood-color="#16130f" flood-opacity="0.16"/></filter>` +
  `<pattern id="dots" width="44" height="44" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="3" fill="#16130f" opacity="0.06"/></pattern>` +
  `<linearGradient id="sunset" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5560d6"/><stop offset="0.55" stop-color="#c96442"/><stop offset="1" stop-color="#e3b65b"/></linearGradient>` +
  `<linearGradient id="album" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3b65b"/><stop offset="0.6" stop-color="#c96442"/><stop offset="1" stop-color="#8a5a9c"/></linearGradient>` +
  `<linearGradient id="desk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a8fb7"/><stop offset="1" stop-color="#5560d6"/></linearGradient>` +
  `<pattern id="checker" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#ffffff"/><rect width="20" height="20" fill="#ece8e1"/><rect x="20" y="20" width="20" height="20" fill="#ece8e1"/></pattern>` +
  `</defs>` +
  rect(0, 0, 1600, 1000, bg) +
  rect(0, 0, 1600, 1000, 'url(#dots)') +
  body +
  `</svg>`;

// A tiny seeded random, so generated art is the same every run.
const seeded = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

// — the thumbnails —
const THUMBS = {
  // Bookmarks for the shell: named places, saved as ribbons in a terminal.
  bm: () => {
    const x = 200,
      y = 140,
      w = 1200,
      h = 720;
    const row = (i, name, where, color) => {
      const ry = y + 250 + i * 108;
      return (
        rect(x + 50, ry, 1100, 88, '#ffffff0f', 20) +
        path(`M${x + 84} ${ry + 18}h36v54l-18 -15l-18 15z`, color) +
        mono(x + 156, ry + 57, name, 38, C.white, 700) +
        mono(x + 400, ry + 57, where, 34, '#ffffff8c', 500)
      );
    };
    return svg(
      C.terraT,
      win(x, y, w, h, { body: '#1d1a17', bar: '#2a2520', dark: true }) +
        mono(x + 60, y + 172, '~', 46, C.brass, 700) +
        mono(x + 112, y + 172, 'bm show', 46, C.white, 700) +
        row(0, 'ws', '~/workspace', C.terra) +
        row(1, 'home', '~', C.brass) +
        row(2, 'config', '~/.bm', '#6fae8d') +
        row(3, 'notes', '~/docs/notes', '#8f98f0') +
        `<g filter="url(#shadow)">${path(`M${x + 960} ${y - 50}h170v320l-85 -70l-85 70z`, C.terra)}</g>` +
        stroke(
          `M${x + 1012} ${y + 50}l36 34l-36 34M${x + 1062} ${y + 122}h34`,
          C.white,
          14,
        ),
    );
  },

  // Markdown vault: files, a rendered note with wiki links, and the graph.
  descry: () => {
    const x = 140,
      y = 120,
      w = 1320,
      h = 760;
    const nodes = [
      [1130, 440, 40, C.terra],
      [1010, 320, 24, C.sage],
      [1270, 310, 28, C.indigo],
      [1330, 480, 20, C.brass],
      [1240, 620, 30, C.plum],
      [1030, 610, 22, C.sky],
      [1150, 760, 18, C.sage],
      [1350, 730, 18, C.terra],
    ];
    const links = [
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [0, 5],
      [2, 3],
      [4, 6],
      [4, 7],
    ];
    const file = (i, wd, indent = 0, on = false) =>
      (on ? rect(x + 20, y + 107 + i * 66, 230, 56, C.white, 14) : '') +
      rect(
        x + 42 + indent,
        y + 122 + i * 66,
        22,
        26,
        on ? C.terra : '#cfc9bf',
        5,
      ) +
      bar(x + 80 + indent, y + 125 + i * 66, wd, on ? C.ink : '#cfc9bf', 20);
    return svg(
      C.sageT,
      win(x, y, w, h, { body: C.white }) +
        path(`M${x} ${y + 70}h270v${h - 70}h-240q-30 0 -30 -30z`, C.sunken) +
        file(0, 130) +
        file(1, 110, 28, true) +
        file(2, 90, 28) +
        file(3, 140) +
        file(4, 100) +
        file(5, 90, 28) +
        file(6, 120) +
        mono(x + 320, y + 178, '#', 64, C.terra, 700) +
        bar(x + 384, y + 134, 260, C.ink, 44) +
        bars(x + 320, y + 236, [400, 350], C.rule) +
        text(x + 320, y + 392, '[[', 48, C.muted, { font: MONO }) +
        text(x + 384, y + 390, 'wiki link', 44, C.sage) +
        text(x + 584, y + 392, ']]', 48, C.muted, { font: MONO }) +
        bars(x + 320, y + 446, [380, 410], C.rule) +
        [0, 1, 2]
          .map(
            (i) =>
              rect(
                x + 320,
                y + 566 + i * 56,
                34,
                34,
                i < 2 ? C.sage : C.rule,
                9,
              ) +
              (i < 2
                ? stroke(
                    `M${x + 328} ${y + 584 + i * 56}l7 7l12 -14`,
                    C.white,
                    5,
                  )
                : '') +
              bar(x + 374, y + 572 + i * 56, [250, 310, 200][i], C.rule),
          )
          .join('') +
        path(`M${x + 790} ${y + 70}h530v${h - 100}q0 30 -30 30h-500z`, C.ink) +
        links
          .map(([a, b]) =>
            stroke(
              `M${nodes[a][0]} ${nodes[a][1]}L${nodes[b][0]} ${nodes[b][1]}`,
              '#ffffff4d',
              5,
            ),
          )
          .join('') +
        nodes
          .map(
            ([cx, cy, r, color]) =>
              circle(cx, cy, r + 12, color, 'opacity="0.28"') +
              circle(cx, cy, r, color),
          )
          .join(''),
    );
  },

  // 45 small CLI tools: a wall of tool tiles.
  'atlas-projects': () => {
    const glyphs = [
      '>_',
      '✓',
      '#',
      '{}',
      '~',
      '%',
      '$',
      '@',
      '::',
      '<>',
      '+',
      '?',
      '=',
      '/',
      '*',
    ];
    const hot = {
      3: C.sage,
      11: C.terra,
      19: C.ink,
      24: C.brass,
      31: C.indigo,
      40: C.terra,
    };
    let body = '';
    for (let i = 0; i < 45; i++) {
      const x = 206 + (i % 9) * 136;
      const y = 172 + Math.floor(i / 9) * 136;
      const fill = hot[i] || C.white;
      const fg = hot[i] ? C.white : C.ink;
      body += `<g filter="url(#shadow)">${rect(x, y, 110, 110, fill, 24)}</g>`;
      body += text(x + 55, y + 71, glyphs[i % glyphs.length], 44, fg, {
        anchor: 'middle',
        font: MONO,
      });
    }
    return svg(C.sageT, body);
  },

  // Terminal with tabs and split panes.
  clockt: () => {
    const x = 200,
      y = 130,
      w = 1200,
      h = 740;
    const prompt = (px, py, widths) =>
      widths
        .map(
          (wd, i) =>
            circle(
              px + 10,
              py + i * 58 + 11,
              10,
              i % 3 === 0 ? C.sage : '#ffffff40',
            ) +
            bar(
              px + 36,
              py + i * 58,
              wd,
              i % 3 === 0 ? '#ffffffcc' : '#ffffff55',
            ),
        )
        .join('');
    return svg(
      C.indigoT,
      win(x, y, w, h, { body: '#1d1a17', bar: '#2a2520', dark: true }) +
        rect(x + 170, y + 14, 220, 56, '#1d1a17', 14) +
        text(x + 280, y + 52, 'pwsh', 28, '#ffffffcc', {
          anchor: 'middle',
          font: MONO,
        }) +
        text(x + 470, y + 52, 'wsl', 28, '#ffffff66', {
          anchor: 'middle',
          font: MONO,
        }) +
        text(x + 600, y + 52, 'ssh', 28, '#ffffff66', {
          anchor: 'middle',
          font: MONO,
        }) +
        rect(x + 640, y + 70, 4, h - 70, '#ffffff22') +
        rect(x + 644, y + 400, w - 644, 4, '#ffffff22') +
        prompt(x + 50, y + 120, [380, 300, 460, 260, 420, 340, 200, 300, 360]) +
        rect(x + 86, y + 650, 22, 40, C.terra, 3) +
        prompt(x + 690, y + 120, [300, 420, 220, 380]) +
        bars(x + 690, y + 450, [440, 360, 400], '#ffffff33', 58) +
        rect(x + 690, y + 640, 240, 40, C.indigo, 20) +
        rect(x + 950, y + 640, 140, 40, '#ffffff30', 20),
    );
  },

  // App manager: a grid of apps, one lifting off.
  airlift: () => {
    const x = 220,
      y = 140,
      w = 1160,
      h = 720;
    const app = (ax, ay, color, label, installed) =>
      card(ax, ay, 330, 240, C.white, 26) +
      rect(ax + 30, ay + 30, 90, 90, color, 24) +
      bar(ax + 140, ay + 46, 150, C.ink, 24) +
      bar(ax + 140, ay + 88, 110) +
      bars(ax + 30, ay + 150, [270], C.rule) +
      pill(
        ax + 30,
        ay + 188,
        installed ? 150 : 130,
        40,
        installed ? C.sageT : C.ink,
        label,
        installed ? C.sage : C.white,
        22,
      );
    return svg(
      C.brassT,
      win(x, y, w, h, { body: C.paper }) +
        app(x + 50, y + 120, C.terra, 'Install', false) +
        app(x + 415, y + 120, C.sage, 'Installed', true) +
        app(x + 780, y + 120, C.indigo, 'Update', false) +
        app(x + 50, y + 410, C.plum, 'Installed', true) +
        app(x + 415, y + 410, C.brass, 'Install', false) +
        `<g filter="url(#shadow)">${circle(x + w - 40, y + 30, 120, C.ink)}</g>` +
        stroke(
          `M${x + w - 40} ${y + 95}V${y - 30}M${x + w - 95} ${y + 25}L${x + w - 40} ${y - 30}L${x + w + 15} ${y + 25}`,
          C.white,
          22,
        ),
    );
  },

  // Virtual machines: a running desktop inside the app.
  qemik: () => {
    const x = 180,
      y = 120,
      w = 1240,
      h = 760;
    const vm = (vy, color, active) =>
      rect(x + 30, vy, 300, 120, active ? C.white : 'transparent', 22) +
      rect(x + 56, vy + 26, 68, 68, color, 18) +
      bar(x + 146, vy + 36, 140, C.ink, 22) +
      circle(x + 158, vy + 86, 9, active ? C.sage : C.muted) +
      bar(x + 178, vy + 76, 90, C.rule, 20);
    const sx = x + 380,
      sy = y + 110,
      sw = 820,
      sh = 520;
    return svg(
      C.plumT,
      win(x, y, w, h, { body: C.sunken, bar: C.sunken }) +
        vm(y + 100, C.sky, true) +
        vm(y + 240, C.terra, false) +
        vm(y + 380, C.plum, false) +
        rect(sx, sy, sw, sh, 'url(#desk)', 22) +
        circle(sx + 650, sy + 120, 70, '#ffffff33') +
        path(
          `M${sx} ${sy + sh - 150}Q${sx + 240} ${sy + 260} ${sx + 470} ${sy + sh - 130}T${sx + sw} ${sy + sh - 170}V${sy + sh - 22}Q${sx + sw} ${sy + sh} ${sx + sw - 22} ${sy + sh}H${sx + 22}Q${sx} ${sy + sh} ${sx} ${sy + sh - 22}Z`,
          '#ffffff40',
        ) +
        card(sx + 120, sy + 110, 380, 240, C.white, 18) +
        rect(sx + 120, sy + 110, 380, 46, C.sunken, 0) +
        rect(sx + 120, sy + 110, 380, 18, C.sunken, 18) +
        bars(sx + 150, sy + 190, [300, 220, 260], C.rule) +
        rect(sx, sy + sh + 30, sw, 70, C.white, 35) +
        circle(sx + 60, sy + sh + 65, 22, C.sage) +
        rect(sx + 120, sy + sh + 52, 26, 26, C.ink, 4) +
        bar(sx + 190, sy + sh + 54, 300, C.rule),
    );
  },

  // Music player: album art, sampled accent, live spectrum.
  timp: () => {
    const x = 200,
      y = 160,
      w = 1200,
      h = 680;
    const spectrum = [
      60, 120, 180, 140, 220, 260, 200, 150, 230, 180, 120, 160, 210, 130, 90,
      140, 70, 110,
    ];
    return svg(
      C.terraT,
      card(x, y, w, h, C.ink, 40) +
        rect(x + 60, y + 60, 560, 560, 'url(#album)', 28) +
        circle(x + 340, y + 330, 150, '#ffffff38') +
        circle(x + 340, y + 330, 60, '#ffffff55') +
        bar(x + 680, y + 100, 380, '#ffffffee', 40) +
        bar(x + 680, y + 170, 240, '#ffffff66', 28) +
        spectrum
          .map((v, i) =>
            rect(
              x + 680 + i * 30,
              y + 440 - v,
              20,
              v,
              i % 5 === 2 ? C.brass : C.terra,
              6,
            ),
          )
          .join('') +
        bar(x + 680, y + 480, 460, '#ffffff26', 12) +
        bar(x + 680, y + 480, 250, C.terra, 12) +
        circle(x + 930, y + 486, 18, C.white) +
        stroke(
          `M${x + 760} ${y + 560}L${x + 730} ${y + 585}L${x + 760} ${y + 610}`,
          '#ffffffaa',
          12,
        ) +
        circle(x + 910, y + 585, 52, C.white) +
        path(
          `M${x + 893} ${y + 558}L${x + 935} ${y + 585}L${x + 893} ${y + 612}Z`,
          C.ink,
        ) +
        stroke(
          `M${x + 1060} ${y + 560}L${x + 1090} ${y + 585}L${x + 1060} ${y + 610}`,
          '#ffffffaa',
          12,
        ),
    );
  },

  // Video player: a scene, subtitles, a scrubber.
  tivi: () => {
    const x = 180,
      y = 120,
      w = 1240,
      h = 760;
    const vx = x,
      vy = y,
      vw = w,
      vh = 640;
    return svg(
      C.indigoT,
      card(x, y, w, h, C.ink, 36) +
        `<clipPath id="tv"><path d="M${vx} ${vy + vh}V${vy + 36}Q${vx} ${vy} ${vx + 36} ${vy}H${vx + vw - 36}Q${vx + vw} ${vy} ${vx + vw} ${vy + 36}V${vy + vh}Z"/></clipPath>` +
        `<g clip-path="url(#tv)">` +
        rect(vx, vy, vw, vh, 'url(#sunset)') +
        circle(vx + 860, vy + 330, 110, '#ffd58a') +
        path(
          `M${vx} ${vy + 470}Q${vx + 300} ${vy + 330} ${vx + 620} ${vy + 470}T${vx + vw} ${vy + 440}V${vy + vh}H${vx}Z`,
          '#3b2a4d',
        ) +
        path(
          `M${vx} ${vy + 560}Q${vx + 420} ${vy + 450} ${vx + 820} ${vy + 560}T${vx + vw} ${vy + 540}V${vy + vh}H${vx}Z`,
          '#1f1830',
        ) +
        `</g>` +
        rect(vx + 380, vy + 520, 480, 64, '#000000aa', 14) +
        bar(vx + 410, vy + 541, 420, '#ffffffee', 22) +
        bar(x + 140, y + 680, 1040, '#ffffff2a', 12) +
        bar(x + 140, y + 680, 620, C.terra, 12) +
        circle(x + 760, y + 686, 20, C.white) +
        path(
          `M${x + 50} ${y + 662}L${x + 92} ${y + 686}L${x + 50} ${y + 710}Z`,
          C.white,
        ),
    );
  },

  // Image and SVG viewer: a vector shape with Bézier handles, zoomed in.
  atelier: () => {
    const x = 180,
      y = 120,
      w = 1240,
      h = 760;
    const cx = x + 560,
      cy = y + 420;
    const handle = (hx, hy) =>
      rect(
        hx - 14,
        hy - 14,
        28,
        28,
        C.white,
        4,
        `stroke="${C.indigo}" stroke-width="5"`,
      );
    const knob = (hx, hy) => circle(hx, hy, 14, C.indigo);
    return svg(
      C.sageT,
      win(x, y, w, h, { body: C.white }) +
        rect(x + 30, y + 100, 900, 630, 'url(#checker)', 20) +
        path(
          `M${cx - 260} ${cy + 40}C${cx - 300} ${cy - 220} ${cx - 20} ${cy - 290} ${cx + 120} ${cy - 160}C${cx + 300} ${cy - 10} ${cx + 330} ${cy + 220} ${cx + 80} ${cy + 230}C${cx - 120} ${cy + 240} ${cx - 230} ${cy + 230} ${cx - 260} ${cy + 40}Z`,
          C.terra,
        ) +
        stroke(`M${cx - 20} ${cy - 290}L${cx + 260} ${cy - 30}`, C.indigo, 5) +
        stroke(`M${cx - 300} ${cy - 220}L${cx - 260} ${cy + 40}`, C.indigo, 5) +
        handle(cx + 120, cy - 160) +
        handle(cx - 260, cy + 40) +
        handle(cx + 80, cy + 230) +
        knob(cx - 20, cy - 290) +
        knob(cx + 260, cy - 30) +
        knob(cx - 300, cy - 220) +
        pill(x + 720, y + 640, 180, 64, C.ink, '800%', C.white, 32) +
        rect(x + 960, y + 100, 250, 630, C.sunken, 20) +
        [0, 1, 2, 3]
          .map(
            (i) =>
              rect(
                x + 985,
                y + 130 + i * 90,
                200,
                70,
                i === 1 ? C.white : 'transparent',
                14,
              ) +
              rect(
                x + 1005,
                y + 148 + i * 90,
                34,
                34,
                [C.sage, C.terra, C.brass, C.indigo][i],
                8,
              ) +
              bar(x + 1055, y + 154 + i * 90, 100),
          )
          .join(''),
    );
  },

  // PDF reader: outline, a page, a search hit.
  pidi: () => {
    const x = 180,
      y = 120,
      w = 1240,
      h = 760;
    const px = x + 470,
      py = y + 110;
    return svg(
      C.terraT,
      win(x, y, w, h, { body: C.sunken, bar: C.sunken }) +
        [0, 1, 2, 3, 4, 5]
          .map(
            (i) =>
              (i === 2
                ? rect(x + 30, y + 112 + i * 62, 330, 48, C.white, 14)
                : '') +
              bar(
                x + 60 + (i % 3 === 1 ? 30 : 0),
                y + 125 + i * 62,
                [200, 170, 230, 150, 210, 180][i],
                i === 2 ? C.terra : '#d8d3ca',
              ),
          )
          .join('') +
        card(px, py, 620, 640, C.white, 6) +
        bar(px + 60, py + 70, 380, C.ink, 34) +
        bars(px + 60, py + 150, [500, 470, 500, 300], C.rule, 44) +
        rect(px + 230, py + 232, 160, 40, C.brass, 8, 'opacity="0.7"') +
        bars(px + 60, py + 350, [500, 430, 490, 470, 260], C.rule, 44) +
        card(px + 380, py - 60, 360, 76, C.white, 38) +
        circle(
          px + 425,
          py - 22,
          16,
          'none',
          `stroke="${C.ink}" stroke-width="6"`,
        ) +
        stroke(`M${px + 437} ${py - 10}L${px + 452} ${py + 5}`, C.ink, 6) +
        bar(px + 470, py - 33, 150, C.ink) +
        pill(px + 640, py - 42, 76, 40, C.brassT, '1/3', C.ink, 22),
    );
  },

  // Typewriter: paper rolling out of the platen.
  typewriter: () => {
    const lines = [
      'Dear reader,',
      '',
      'Every word here',
      'was struck, one',
      'key at a time.',
    ];
    return svg(
      C.brassT,
      card(470, 60, 660, 700, '#fffdf6', 6) +
        lines
          .map((l, i) => mono(540, 170 + i * 74, l, 50, C.ink2, 500))
          .join('') +
        rect(538, 520, 26, 52, C.terra, 3) +
        circle(
          1010,
          620,
          82,
          'none',
          `stroke="#8b5a35" stroke-width="12" opacity="0.28" stroke-dasharray="380 40 70 30"`,
        ) +
        `<g filter="url(#shadow)">${rect(340, 700, 920, 110, C.ink, 55)}</g>` +
        circle(360, 755, 66, C.ink2) +
        circle(1240, 755, 66, C.ink2) +
        rect(460, 735, 680, 40, '#3a332c', 20) +
        [0, 1, 2, 3, 4, 5, 6, 7]
          .map((i) =>
            circle(
              470 + i * 94,
              900,
              40,
              i === 3 ? C.terra : C.white,
              `stroke="${C.ink}" stroke-width="8"`,
            ),
          )
          .join(''),
    );
  },

  // Text editor: folders, a Markdown outline, find and replace.
  texticle: () => {
    const x = 180,
      y = 120,
      w = 1240,
      h = 760;
    return svg(
      C.indigoT,
      win(x, y, w, h, { body: C.white }) +
        rect(x, y + 70, 280, h - 70, C.sunken) +
        rect(x, y + h - 30, 280, 30, C.sunken, 30) +
        [0, 1, 2, 3, 4, 5]
          .map(
            (i) =>
              (i === 1
                ? rect(x + 20, y + 100 + i * 62, 240, 48, C.plum, 14)
                : '') +
              bar(
                x + 50 + (i > 1 && i < 4 ? 30 : 0),
                y + 113 + i * 62,
                [160, 150, 120, 140, 170, 110][i],
                i === 1 ? C.white : '#d8d3ca',
              ),
          )
          .join('') +
        text(x + 340, y + 220, '#', 90, C.plum) +
        bar(x + 420, y + 160, 420, C.ink, 56) +
        bars(x + 340, y + 280, [700, 640, 680], C.rule, 50) +
        rect(x + 500, y + 324, 130, 34, C.brass, 8, 'opacity="0.75"') +
        text(x + 340, y + 500, '##', 64, C.plum) +
        bar(x + 440, y + 455, 320, C.ink, 44) +
        bars(x + 340, y + 560, [660, 580], C.rule, 50) +
        rect(x + 720, y + 574, 120, 34, C.brass, 8, 'opacity="0.75"') +
        card(x + 760, y + 100, 440, 150, C.white, 22) +
        rect(x + 790, y + 125, 270, 44, C.sunken, 12) +
        bar(x + 810, y + 136, 120, C.ink) +
        pill(x + 1075, y + 127, 100, 40, C.brassT, '2/7', C.ink, 22) +
        rect(x + 790, y + 185, 270, 44, C.sunken, 12) +
        bar(x + 810, y + 196, 160, C.muted) +
        pill(x + 1075, y + 187, 100, 40, C.plum, 'All', C.white, 22),
    );
  },

  // PIML in, Go struct out.
  'go-piml': () =>
    codePair({
      bg: C.sageT,
      left: ['(name) codex', '(status) curious', '(built) with care'],
      right: ['type Codex struct {', '  Name   string', '  Status string', '}'],
      rightTag: 'Go',
      accent: '#00add8',
    }),

  // PIML in, JavaScript object out.
  'piml.js': () =>
    codePair({
      bg: C.brassT,
      left: ['(name) codex', '(status) curious', '(built) with care'],
      right: ['{', '  name: "codex",', '  status: "curious"', '}'],
      rightTag: 'JS',
      accent: '#e8c62f',
      tagInk: C.ink,
    }),

  // An editor full of coloured PIML.
  'piml-highlighter': () => {
    const x = 180,
      y = 120,
      w = 1240,
      h = 760;
    const line = (n, parts) => {
      let cx = x + 160;
      const ty = y + 190 + n * 78;
      let s = text(x + 90, ty, String(n + 1), 40, '#ffffff40', {
        anchor: 'end',
        font: MONO,
        weight: 500,
      });
      parts.forEach(([t, color]) => {
        s += mono(cx, ty, t, 48, color, 600);
        cx += t.length * 29;
      });
      return s;
    };
    return svg(
      C.plumT,
      win(x, y, w, h, { body: '#1f1b24', bar: '#2a2530', dark: true }) +
        rect(x + 150, y + 10, 260, 60, '#1f1b24', 14) +
        text(x + 280, y + 50, 'notes.piml', 28, '#ffffffcc', {
          anchor: 'middle',
          font: MONO,
          weight: 500,
        }) +
        line(0, [['# a little codex', '#ffffff55']]) +
        line(1, [
          ['(', C.terra],
          ['project', '#9bd3b4'],
          [')', C.terra],
        ]) +
        line(2, [
          ['  (', C.terra],
          ['name', '#9bd3b4'],
          [') ', C.terra],
          ['codex', '#f2d08a'],
        ]) +
        line(3, [
          ['  (', C.terra],
          ['status', '#9bd3b4'],
          [') ', C.terra],
          ['curious', '#f2d08a'],
        ]) +
        line(4, [
          ['  (', C.terra],
          ['tags', '#9bd3b4'],
          [')', C.terra],
        ]) +
        line(5, [
          ['    > ', '#c9a8e8'],
          ['piml', '#f2d08a'],
        ]) +
        line(6, [
          ['    > ', '#c9a8e8'],
          ['vscode', '#f2d08a'],
        ]),
    );
  },

  // A documentation site.
  runir: () => {
    const x = 180,
      y = 120,
      w = 1240,
      h = 760;
    return svg(
      C.sageT,
      win(x, y, w, h, { body: C.white }) +
        path(`M${x + 230} ${y + 35}l22 -22l22 22l-22 22z`, C.sage) +
        bar(x + 285, y + 24, 120, C.ink) +
        rect(x, y + 70, 300, h - 70, C.sunken) +
        rect(x, y + h - 30, 300, 30, C.sunken, 30) +
        [0, 1, 2, 3, 4, 5, 6]
          .map(
            (i) =>
              (i === 2
                ? rect(x + 20, y + 100 + i * 62, 260, 48, C.sageT, 14)
                : '') +
              bar(
                x + 50 + (i % 3 ? 26 : 0),
                y + 113 + i * 62,
                [150, 130, 170, 120, 160, 110, 140][i],
                i === 2 ? C.sage : '#d8d3ca',
              ),
          )
          .join('') +
        bar(x + 360, y + 130, 480, C.ink, 56) +
        bars(x + 360, y + 230, [800, 760, 520], C.rule, 46) +
        rect(x + 360, y + 380, 820, 120, C.sageT, 18) +
        rect(x + 360, y + 380, 12, 120, C.sage, 6) +
        bars(x + 400, y + 410, [560, 420], '#a9c9b6', 44) +
        rect(x + 360, y + 540, 820, 170, '#1f1b17', 18) +
        mono(x + 400, y + 610, '$ runir build docs/', 40, '#9bd3b4', 500) +
        mono(x + 400, y + 670, '✓ 42 pages', 40, '#ffffff88', 500),
    );
  },

  // A shell with its own small language.
  dush: () => {
    const x = 200,
      y = 140,
      w = 1200,
      h = 720;
    const rows = [
      [
        ['dush', C.terra],
        [' > ', '#ffffff66'],
        ['name = "dush"', '#ffffffdd'],
      ],
      [
        ['dush', C.terra],
        [' > ', '#ffffff66'],
        ['echo "hi, $name"', '#ffffffdd'],
      ],
      [['hi, dush', '#9bd3b4']],
      [
        ['dush', C.terra],
        [' > ', '#ffffff66'],
        ['ls | count', '#ffffffdd'],
      ],
      [['12', '#9bd3b4']],
      [
        ['dush', C.terra],
        [' > ', '#ffffff66'],
      ],
    ];
    return svg(
      C.indigoT,
      win(x, y, w, h, {
        body: '#1a1d29',
        bar: '#242838',
        dark: true,
        title: 'dush',
      }) +
        rows
          .map((parts, i) => {
            let cx = x + 70;
            return parts
              .map(([t, color]) => {
                const s = mono(cx, y + 190 + i * 92, t, 54, color, 600);
                cx += t.length * 32.5;
                return s;
              })
              .join('');
          })
          .join('') +
        rect(x + 70 + 7 * 32.5, y + 190 + 5 * 92 - 46, 30, 58, C.terra, 3),
    );
  },

  // Procedural box art: a canvas split again and again.
  stroque: () => {
    const rnd = seeded(20240101);
    const boxes = [];
    const split = (bx, by, bw, bh, depth) => {
      if (depth > 4 || (depth > 1 && rnd() < 0.22) || bw < 150 || bh < 120) {
        boxes.push([bx, by, bw, bh]);
        return;
      }
      if (bw / bh > 1.2 || (bw / bh > 0.8 && rnd() < 0.5)) {
        const cut = bw * (0.35 + rnd() * 0.3);
        split(bx, by, cut, bh, depth + 1);
        split(bx + cut, by, bw - cut, bh, depth + 1);
      } else {
        const cut = bh * (0.35 + rnd() * 0.3);
        split(bx, by, bw, cut, depth + 1);
        split(bx, by + cut, bw, bh - cut, depth + 1);
      }
    };
    split(170, 110, 1260, 780, 0);
    const fills = [
      C.white,
      C.terra,
      C.indigo,
      C.brass,
      C.white,
      C.sageT,
      C.indigoT,
      C.terra,
      C.white,
      C.brassT,
    ];
    return svg(
      C.paper,
      `<g filter="url(#shadow)">${rect(170, 110, 1260, 780, C.white, 0)}</g>` +
        boxes
          .map(([bx, by, bw, bh], i) =>
            rect(
              bx,
              by,
              bw,
              bh,
              fills[(i * 7 + Math.floor(rnd() * 3)) % fills.length],
              0,
              `stroke="${C.ink}" stroke-width="12"`,
            ),
          )
          .join('') +
        rect(
          170,
          110,
          1260,
          780,
          'none',
          0,
          `stroke="${C.ink}" stroke-width="18"`,
        ),
    );
  },

  // Human time, both ways.
  'go-homo-sapiens-time': () => {
    const cx = 480,
      cy = 500;
    const ticks = Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      const r1 = i % 3 ? 230 : 210;
      return stroke(
        `M${cx + Math.sin(a) * r1} ${cy - Math.cos(a) * r1}L${cx + Math.sin(a) * 250} ${cy - Math.cos(a) * 250}`,
        C.ink,
        i % 3 ? 8 : 14,
      );
    }).join('');
    return svg(
      C.sageT,
      `<g filter="url(#shadow)">${circle(cx, cy, 300, C.white)}</g>` +
        ticks +
        stroke(`M${cx} ${cy}L${cx + 105} ${cy + 110}`, C.ink, 22) +
        stroke(`M${cx} ${cy}L${cx} ${cy - 200}`, C.sage, 14) +
        circle(cx, cy, 22, C.terra) +
        card(880, 300, 520, 140, C.white, 70) +
        text(1140, 395, '2h 30m', 76, C.ink, { anchor: 'middle' }) +
        stroke('M1080 490V600', C.sage, 14) +
        stroke('M1050 570L1080 600L1110 570', C.sage, 14) +
        stroke('M1200 600V490', C.terra, 14) +
        stroke('M1170 520L1200 490L1230 520', C.terra, 14) +
        card(880, 650, 520, 140, C.ink, 70) +
        text(1140, 742, '9000000', 72, C.white, {
          anchor: 'middle',
          font: MONO,
        }),
    );
  },

  // Single elimination, down to one.
  'go-tournament-brackets': () => {
    const col = (x, n, top, gap, fills) =>
      Array.from(
        { length: n },
        (_, i) =>
          card(x, top + i * gap, 240, 70, fills?.[i] || C.white, 35) +
          bar(
            x + 34,
            top + i * gap + 24,
            140,
            fills?.[i] ? '#ffffffcc' : C.rule,
          ),
      ).join('');
    const join = (x1, ys, x2) =>
      ys
        .map((y, i) =>
          i % 2
            ? ''
            : stroke(
                `M${x1} ${y + 35}H${x1 + 50}V${ys[i + 1] + 35}H${x1}M${x1 + 50} ${(y + ys[i + 1]) / 2 + 35}H${x2}`,
                C.ink,
                7,
              ),
        )
        .join('');
    const c1 = Array.from({ length: 8 }, (_, i) => 90 + i * 104);
    const c2 = [0, 1, 2, 3].map((i) => (c1[i * 2] + c1[i * 2 + 1]) / 2);
    const c3 = [0, 1].map((i) => (c2[i * 2] + c2[i * 2 + 1]) / 2);
    const c4 = (c3[0] + c3[1]) / 2;
    return svg(
      C.terraT,
      join(360, c1, 460) +
        join(700, c2, 800) +
        join(1040, c3, 1140) +
        col(120, 8, 90, 104) +
        col(460, 4, c2[0], c2[1] - c2[0], [null, C.ink]) +
        col(800, 2, c3[0], c3[1] - c3[0], [C.terra]) +
        card(1140, c4 - 20, 340, 110, C.brass, 55) +
        path(`M1210 ${c4 + 8}h60v26a30 30 0 0 1 -60 0z`, C.white) +
        rect(1232, c4 + 62, 16, 16, C.white) +
        rect(1218, c4 + 76, 44, 10, C.white, 4) +
        bar(1300, c4 + 24, 140, '#ffffffdd', 26),
    );
  },

  // A new tab opens right next to the one you're on.
  'open-tab-with-respect': () => {
    const x = 180,
      y = 160,
      w = 1240,
      h = 700;
    const tab = (i, fill, fg, glow) =>
      (glow
        ? rect(
            x + 30 + i * 230 - 8,
            y + 92,
            236,
            96,
            C.terra,
            26,
            'opacity="0.25"',
          )
        : '') +
      rect(x + 30 + i * 230, y + 100, 220, 80, fill, 20) +
      circle(x + 70 + i * 230, y + 140, 14, glow ? C.white : C.muted) +
      bar(x + 100 + i * 230, y + 129, 110, fg);
    return svg(
      C.plumT,
      win(x, y, w, h, { body: C.white, bar: C.sunken }) +
        rect(x, y + 70, w, 130, C.sunken) +
        tab(0, C.sunken, '#d8d3ca') +
        tab(1, C.white, C.ink) +
        tab(2, C.terra, '#ffffffdd', true) +
        tab(3, C.sunken, '#d8d3ca') +
        tab(4, C.sunken, '#d8d3ca') +
        stroke(
          `M${x + 1190} ${y + 60}C${x + 1170} ${y - 70} ${x + 700} ${y - 80} ${x + 600} ${y + 40}`,
          C.terra,
          12,
          'stroke-dasharray="2 26"',
        ) +
        path(
          `M${x + 572} ${y + 22}L${x + 600} ${y + 76}L${x + 636} ${y + 30}Z`,
          C.terra,
        ) +
        `<g filter="url(#shadow)">${circle(x + 1190, y + 82, 46, C.ink)}</g>` +
        stroke(
          `M${x + 1190} ${y + 60}V${y + 104}M${x + 1168} ${y + 82}H${x + 1212}`,
          C.white,
          10,
        ) +
        bar(x + 60, y + 290, 520, C.ink, 46) +
        bars(x + 60, y + 380, [1080, 1020, 1100, 700], C.rule, 56),
    );
  },

  // Snippets collected into one clipboard.
  'clipboard-concat': () => {
    const snip = (sx, sy, color) =>
      card(sx, sy, 380, 120, C.white, 24) +
      rect(sx + 26, sy + 30, 60, 60, color, 16) +
      bar(sx + 110, sy + 36, 220, C.ink) +
      bar(sx + 110, sy + 70, 160);
    return svg(
      C.sageT,
      snip(130, 170, C.terra) +
        snip(130, 420, C.indigo) +
        snip(130, 670, C.brass) +
        arrow(560, 230, 820, 400, C.sage, 14) +
        arrow(560, 480, 820, 500, C.sage, 14) +
        arrow(560, 730, 820, 600, C.sage, 14) +
        card(880, 140, 560, 760, C.white, 30) +
        rect(1060, 100, 200, 90, C.ink, 22) +
        rect(1100, 125, 120, 40, C.ink2, 12) +
        [C.terra, C.indigo, C.brass]
          .map(
            (c, i) =>
              rect(940, 260 + i * 200, 20, 150, c, 8) +
              bars(990, 270 + i * 200, [380, 320, 350], C.rule, 46),
          )
          .join(''),
    );
  },

  // A web page turned into structured data.
  scrappy: () => {
    const x = 130,
      y = 170;
    return svg(
      C.brassT,
      win(x, y, 700, 640, { body: C.white }) +
        rect(x + 50, y + 120, 600, 200, C.sunken, 16) +
        path(
          `M${x + 50} ${y + 320}l170 -110l120 80l110 -60l200 90z`,
          '#d8d3ca',
        ) +
        circle(x + 520, y + 175, 34, '#d8d3ca') +
        rect(
          x + 40,
          y + 110,
          620,
          220,
          'none',
          18,
          `stroke="${C.terra}" stroke-width="7" stroke-dasharray="22 14"`,
        ) +
        bar(x + 50, y + 370, 420, C.ink, 40) +
        rect(
          x + 40,
          y + 360,
          440,
          60,
          'none',
          14,
          `stroke="${C.terra}" stroke-width="7" stroke-dasharray="22 14"`,
        ) +
        bars(x + 50, y + 460, [600, 560, 380], C.rule, 46) +
        arrow(880, 490, 1000, 490, C.ink, 16) +
        card(1040, 230, 450, 520, C.ink, 30) +
        mono(1080, 330, '{', 52, '#ffffffaa', 600) +
        mono(1110, 410, 'title:', 44, '#9bd3b4', 600) +
        mono(1110, 470, '"…"', 44, '#f2d08a', 600) +
        mono(1110, 560, 'image:', 44, '#9bd3b4', 600) +
        mono(1110, 620, '"…"', 44, '#f2d08a', 600) +
        mono(1080, 700, '}', 52, '#ffffffaa', 600),
    );
  },

  // A boxerfile in, an archive out.
  boxer: () => {
    const bx = 1080,
      by = 560;
    return svg(
      C.terraT,
      card(150, 200, 560, 600, C.white, 28) +
        rect(150, 200, 560, 90, C.sunken, 0) +
        rect(150, 200, 560, 30, C.sunken, 28) +
        mono(200, 262, 'boxerfile', 40, C.ink, 700) +
        mono(200, 380, 'include src/', 42, C.sage, 600) +
        mono(200, 460, 'include docs/', 42, C.sage, 600) +
        mono(200, 540, 'exclude *.log', 42, C.terra, 600) +
        mono(200, 620, 'out app.box', 42, C.ink, 600) +
        arrow(740, 500, 800, 500, C.ink, 16) +
        `<g filter="url(#shadow)">` +
        path(
          `M${bx} ${by - 220}L${bx + 260} ${by - 90}L${bx} ${by + 40}L${bx - 260} ${by - 90}Z`,
          '#e7a283',
        ) +
        path(
          `M${bx - 260} ${by - 90}L${bx} ${by + 40}V${by + 320}L${bx - 260} ${by + 190}Z`,
          C.terra,
        ) +
        path(
          `M${bx + 260} ${by - 90}L${bx} ${by + 40}V${by + 320}L${bx + 260} ${by + 190}Z`,
          '#a4462a',
        ) +
        `</g>` +
        path(
          `M${bx - 70} ${by - 185}L${bx + 190} ${by - 55}L${bx + 190} ${by + 10}L${bx - 70} ${by - 120}Z`,
          C.brass,
          'opacity="0.9"',
        ) +
        stroke(
          `M${bx - 200} ${by + 30}L${bx - 60} ${by + 100}`,
          '#ffffff99',
          14,
        ),
    );
  },

  // The same browser in three colours.
  'firefox-themes': () => {
    const themed = (x, y, frame, tab, page, rot) =>
      `<g transform="rotate(${rot} ${x + 380} ${y + 260})">` +
      card(x, y, 760, 520, frame, 26) +
      rect(x + 120, y + 20, 200, 56, tab, 16) +
      rect(x + 340, y + 30, 140, 36, '#ffffff22', 14) +
      rect(x + 30, y + 92, 700, 54, '#ffffff22', 27) +
      rect(x + 20, y + 166, 720, 334, page, 16) +
      bar(x + 60, y + 210, 300, '#00000022', 34) +
      bars(x + 60, y + 280, [620, 580, 640, 400], '#00000014', 46) +
      `</g>`;
    return svg(
      C.indigoT,
      themed(150, 300, C.sage, '#5f9a7b', '#eef5f0', -7) +
        themed(690, 120, C.brass, '#efcb7f', '#fdf6e6', 6) +
        themed(420, 360, '#2a2238', C.plum, '#f6f2f9', -1),
    );
  },
};

// Two code cards with an arrow between: PIML on the left, a language on the right.
function codePair({ bg, left, right, rightTag, accent, tagInk = C.white }) {
  return svg(
    bg,
    card(110, 230, 600, 540, C.white, 30) +
      rect(110, 230, 600, 90, C.sunken, 0) +
      rect(110, 230, 600, 30, C.sunken, 30) +
      mono(160, 292, '.piml', 38, C.muted, 600) +
      left
        .map((l, i) => {
          const m = l.match(/^(\()(\w+)(\)) (.*)$/);
          return (
            mono(160, 420 + i * 100, '(', 46, C.terra) +
            mono(188, 420 + i * 100, m[2], 46, C.sage) +
            mono(188 + m[2].length * 28, 420 + i * 100, ')', 46, C.terra) +
            mono(
              188 + (m[2].length + 2) * 28,
              420 + i * 100,
              m[4],
              46,
              C.ink,
              500,
            )
          );
        })
        .join('') +
      stroke('M760 455H850', C.ink, 16) +
      stroke('M820 425L850 455L820 485', C.ink, 16) +
      stroke('M850 545H760', C.ink, 16) +
      stroke('M790 515L760 545L790 575', C.ink, 16) +
      card(900, 230, 600, 540, C.ink, 30) +
      pill(1360, 190, 120, 80, accent, rightTag, tagInk, 40) +
      right
        .map((l, i) =>
          mono(
            950,
            380 + i * 96,
            l,
            42,
            i === 0 || i === right.length - 1 ? '#ffffffcc' : '#f2d08a',
            600,
          ),
        )
        .join(''),
  );
}

mkdirSync(out, { recursive: true });
const only = process.argv.slice(2);
for (const [slug, draw] of Object.entries(THUMBS)) {
  if (only.length && !only.includes(slug)) continue;
  writeFileSync(join(out, `${slug}.svg`), draw());
}
console.log(
  `project thumbnails: ${only.length || Object.keys(THUMBS).length} written to public/images/projects/thumbs`,
);

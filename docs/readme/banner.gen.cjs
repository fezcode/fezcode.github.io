// Generative README banners. Run from the repo: node <file> <outdir>
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const out = process.argv[2];
const W = 2560;
const H = 1280;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function noise2(seed) {
  const r = rng(seed);
  const p = new Uint8Array(512);
  const perm = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const g = (h, x, y) => {
    const a = (h & 7) * 0.785398;
    return Math.cos(a) * x + Math.sin(a) * y;
  };
  const f = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = f(xf);
    const v = f(yf);
    const aa = p[p[X] + Y];
    const ab = p[p[X] + Y + 1];
    const ba = p[p[X + 1] + Y];
    const bb = p[p[X + 1] + Y + 1];
    const l = (a, b, t) => a + (b - a) * t;
    return l(
      l(g(aa, xf, yf), g(ba, xf - 1, yf), u),
      l(g(ab, xf, yf - 1), g(bb, xf - 1, yf - 1), u),
      v,
    );
  };
}
const fbm = (n, x, y) =>
  n(x, y) + 0.5 * n(x * 2.03, y * 2.03) + 0.25 * n(x * 4.01, y * 4.01);

const SANS = 'Nimbus Sans';
const wrap = (bg, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${bg}"/>${body}</svg>`;
const mark = (fg, sub, plate) =>
  `${plate || ''}<g font-family="${SANS}" fill="${fg}">
    <text x="150" y="1090" font-weight="bold" font-size="150" letter-spacing="-6">Fezcodex</text>
    <text x="156" y="1160" font-size="40" fill="${sub}">The Scriptorium · a personal codex by fezcode</text>
  </g>`;

const B = {};

/* A · Currents: a flow field of thousands of fine strokes in warm and cool inks on deep navy */
{
  const n = noise2(11);
  const r = rng(5);
  const pal = ['#f4d35e', '#ee964b', '#f95738', '#e8e4d8', '#5bc0be', '#3a86ff'];
  let p = '';
  for (let i = 0; i < 3400; i++) {
    let x = r() * W;
    let y = r() * H;
    const c = pal[Math.floor(Math.pow(r(), 1.3) * pal.length)];
    let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    const steps = 40 + Math.floor(r() * 90);
    for (let k = 0; k < steps; k++) {
      const a = fbm(n, x / 620, y / 620) * Math.PI * 2.2;
      x += Math.cos(a) * 9;
      y += Math.sin(a) * 9;
      if (x < -20 || x > W + 20 || y < -20 || y > H + 20) break;
      d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    p += `<path d="${d}" stroke="${c}" stroke-width="${(0.8 + r() * 2.6).toFixed(1)}" stroke-opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`;
  }
  B['a-currents'] = wrap(
    '#0d1b2a',
    `<g fill="none" stroke-linecap="round">${p}</g>
     <defs><linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1b2a" stop-opacity="0"/><stop offset="1" stop-color="#0d1b2a" stop-opacity=".92"/></linearGradient></defs>
     <rect x="0" y="760" width="${W}" height="520" fill="url(#sh)"/>` +
      mark('#ffffff', '#c9d6e2'),
  );
}

/* B · Strata: stacked wavy ridgelines, sunset to deep sea, like layered terrain */
{
  const n = noise2(23);
  const cols = ['#ffd6a5', '#ffb37a', '#ff8e6e', '#f0627a', '#c14a8b', '#8a3f97', '#5a3a94', '#39357f', '#252b63', '#161c44', '#0b1029'];
  let p = '';
  cols.forEach((c, i) => {
    const base = 150 + i * 98;
    let d = `M0 ${H}L0 ${base}`;
    for (let x = 0; x <= W; x += 16) {
      const y =
        base +
        fbm(n, x / 520 + i * 3.1, i * 1.7) * (70 + i * 9) +
        Math.sin(x / 190 + i) * 10;
      d += `L${x} ${y.toFixed(1)}`;
    }
    d += `L${W} ${H}Z`;
    p += `<path d="${d}" fill="${c}"/>`;
    // fine contour lines inside each band
    for (let k = 1; k <= 3; k++) {
      let l = '';
      for (let x = 0; x <= W; x += 16) {
        const y =
          base +
          k * 20 +
          fbm(n, x / 520 + i * 3.1, i * 1.7 + k * 0.05) * (70 + i * 9) +
          Math.sin(x / 190 + i) * 10;
        l += (x ? 'L' : 'M') + x + ' ' + y.toFixed(1);
      }
      p += `<path d="${l}" fill="none" stroke="#fff" stroke-opacity="${0.16 - k * 0.035}" stroke-width="2"/>`;
    }
  });
  const r = rng(3);
  let stars = '';
  for (let i = 0; i < 0; i++) stars += '';
  B['b-strata'] = wrap(
    '#ffe9c9',
    `<circle cx="1960" cy="250" r="150" fill="#fff7e6"/>${p}${stars}` +
      mark('#ffffff', '#d9d4f0'),
  );
}

/* C · Loom: hundreds of threads woven over and under, on linen */
{
  const n = noise2(41);
  const r = rng(9);
  const pal = ['#1d3557', '#457b9d', '#e63946', '#f4a261', '#2a9d8f', '#6d597a', '#e9c46a', '#264653'];
  let p = '';
  const rows = 46;
  for (let i = 0; i < rows; i++) {
    const y0 = 40 + (i * (H - 80)) / (rows - 1);
    const c = pal[Math.floor(fbm(n, i / 6, 2) * 4 + 4 + r() * 1.5) % pal.length];
    const w = 10 + r() * 12;
    let d = '';
    for (let x = -20; x <= W + 20; x += 20) {
      const y = y0 + fbm(n, x / 700, i / 9) * 46 + Math.sin(x / 60 + i * 1.3) * 3;
      d += (d ? 'L' : 'M') + x + ' ' + y.toFixed(1);
    }
    p += `<path d="${d}" stroke="#000" stroke-opacity=".18" stroke-width="${(w + 4).toFixed(1)}" transform="translate(0 4)"/><path d="${d}" stroke="${c}" stroke-width="${w.toFixed(1)}"/><path d="${d}" stroke="#fff" stroke-opacity=".22" stroke-width="${(w * 0.22).toFixed(1)}" transform="translate(0 ${(-w * 0.22).toFixed(1)})"/>`;
  }
  // warp: vertical linen threads passing over every other row
  let warp = '';
  for (let x = 30; x < W; x += 44) {
    warp += `<rect x="${x}" y="0" width="12" height="${H}" fill="#efe6d2" opacity=".9"/><rect x="${x + 12}" y="0" width="3" height="${H}" fill="#000" opacity=".12"/>`;
  }
  B['c-loom'] = wrap(
    '#e9dfc8',
    `<g fill="none" stroke-linecap="round">${p}</g><g>${warp}</g>
     <rect x="110" y="930" width="1180" height="270" fill="#1d1a16"/>` +
      mark('#f4efe2', '#cfc6b0'),
  );
}

/* D · Topography: nested contour rings around several summits, cream on forest */
{
  const n = noise2(77);
  const lv = 26;
  const G = 8;
  const cw = Math.ceil(W / G) + 1;
  const chh = Math.ceil(H / G) + 1;
  const f = new Float32Array(cw * chh);
  for (let j = 0; j < chh; j++)
    for (let i = 0; i < cw; i++) f[j * cw + i] = fbm(n, (i * G) / 760, (j * G) / 760);
  let p = '';
  for (let L = 0; L < lv; L++) {
    const t = -0.95 + (L / (lv - 1)) * 1.9;
    let d = '';
    for (let j = 0; j < chh - 1; j++)
      for (let i = 0; i < cw - 1; i++) {
        const a = f[j * cw + i];
        const b = f[j * cw + i + 1];
        const c = f[(j + 1) * cw + i + 1];
        const e = f[(j + 1) * cw + i];
        const pts = [];
        const ip = (v1, v2) => (t - v1) / (v2 - v1);
        if (a < t !== b < t) pts.push([(i + ip(a, b)) * G, j * G]);
        if (b < t !== c < t) pts.push([(i + 1) * G, (j + ip(b, c)) * G]);
        if (e < t !== c < t) pts.push([(i + ip(e, c)) * G, (j + 1) * G]);
        if (a < t !== e < t) pts.push([i * G, (j + ip(a, e)) * G]);
        for (let k = 0; k + 1 < pts.length; k += 2)
          d += `M${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)}L${pts[k + 1][0].toFixed(1)} ${pts[k + 1][1].toFixed(1)}`;
      }
    const major = L % 5 === 0;
    p += `<path d="${d}" stroke="${major ? '#f6e7b4' : '#cfe3c8'}" stroke-opacity="${major ? 0.95 : 0.5}" stroke-width="${major ? 3.4 : 1.6}"/>`;
  }
  B['d-topography'] = wrap(
    '#173a33',
    `<g fill="none" stroke-linecap="round">${p}</g>
     <rect x="110" y="930" width="1180" height="270" fill="#173a33"/>` +
      mark('#f6e7b4', '#cfe3c8'),
  );
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  for (const [k, s] of Object.entries(B)) {
    fs.writeFileSync(path.join(out, k + '.svg'), s);
    const i = await sharp(Buffer.from(s)).png({ compressionLevel: 9 }).toFile(path.join(out, k + '.png'));
    await sharp(Buffer.from(s)).resize(1280).png().toFile(path.join(out, k + '.sm.png'));
    console.log(k, i.size);
  }
})();

// Modern quote styles. Each one paints its whole card: a real background
// (light, texture, shapes) and typography made for it. Colours come from the
// generator's state, so the Canvas tab can recolour every style:
//   backgroundColor = base, gradientColor1 = accent, gradientColor2 = accent 2,
//   textColor = text.
// All randomness is seeded, so the preview and the download are identical and
// "New variation" (the seed) reshuffles the background.

// ── small helpers ──────────────────────────────────────────────────────────

const hexToRgb = (hex) => {
  let h = String(hex || '#000000').replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgba = (hex, a = 1) => `rgba(${hexToRgb(hex).join(',')},${a})`;
const mix = (a, b, t) => {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

// mulberry32: a tiny seeded generator.
const seeded = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const hash = (str) =>
  [...str].reduce(
    (h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619),
    2166136261,
  );

const blob = (ctx, x, y, r, color, alpha) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
};

// Film grain from one cached noise tile, laid over the card as a pattern.
let noiseTile = null;
const grain = (ctx, W, H, alpha) => {
  if (!noiseTile) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const img = g?.createImageData?.(128, 128);
    if (!img?.data) return;
    const rnd = seeded(7);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rnd() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    noiseTile = c;
  }
  const pattern = ctx.createPattern(noiseTile, 'repeat');
  if (!pattern) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
};

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

// Letter-spaced text, drawn glyph by glyph so it works in every browser.
const trackedWidth = (ctx, str, track) =>
  [...str].reduce((w, ch) => w + ctx.measureText(ch).width + track, 0) - track;
const drawTracked = (ctx, str, x, y, track) => {
  for (const ch of str) {
    ctx.fillText(ch, x, y);
    x += ctx.measureText(ch).width + track;
  }
};

const LABEL_FONT = '"Inter", "Helvetica Neue", Arial, sans-serif';
const label = (ctx, str, x, y, size, color, align = 'left') => {
  ctx.save();
  ctx.font = `600 ${size}px ${LABEL_FONT}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'top';
  const track = size * 0.2;
  const text = str.toUpperCase();
  const w = trackedWidth(ctx, text, track);
  drawTracked(ctx, text, align === 'right' ? x - w : x, y, track);
  ctx.restore();
};

// Word wrap that keeps the line breaks the writer typed.
const wrap = (ctx, text, maxWidth) =>
  String(text)
    .split('\n')
    .flatMap((para) => {
      const words = para.split(/\s+/).filter(Boolean);
      if (!words.length) return [''];
      const lines = [];
      let line = words[0];
      for (const word of words.slice(1)) {
        if (ctx.measureText(`${line} ${word}`).width <= maxWidth)
          line += ` ${word}`;
        else {
          lines.push(line);
          line = word;
        }
      }
      lines.push(line);
      return lines;
    });

// ── the shared type block ──────────────────────────────────────────────────
// Sets the quote inside `box`, shrinking the size until it fits, and the
// author underneath as small caps behind a short rule, or as an italic line.

const drawQuote = (ctx, s, box, o = {}) => {
  const align = s.textAlign || 'left';
  const fontFor = (size) => `${s.fontWeight} ${size}px "${s.fontFamily}"`;
  const caps = o.author !== 'italic';
  const authorSize = (fs) => (caps ? Math.max(14, fs * 0.3) : fs * 0.46);
  const markSize = (fs) => (o.mark ? fs * 2.4 : 0);

  let fs = s.fontSize;
  let lines = [];
  let total = 0;
  for (;;) {
    ctx.font = fontFor(fs);
    // Keep lines to a readable measure: on wide cards the quote becomes a
    // column instead of one thin line across the whole width.
    lines = wrap(ctx, s.text, Math.min(box.w, box.measure || box.w));
    const textH = lines.length * fs * s.lineHeight;
    const authorH = s.author ? fs * 0.9 + authorSize(fs) * 1.2 : 0;
    total = markSize(fs) * 0.62 + textH + authorH;
    if (total <= box.h || fs <= 14) break;
    fs *= 0.94;
  }

  let y = box.y + (box.h - total) / 2;
  const xFor = (w) =>
    align === 'center'
      ? box.x + (box.w - w) / 2
      : align === 'right'
        ? box.x + box.w - w
        : box.x;

  ctx.textBaseline = 'top';
  if (o.mark) {
    ctx.save();
    ctx.font = `${s.fontWeight} ${markSize(fs)}px "${s.fontFamily}"`;
    ctx.fillStyle = o.markColor;
    const w = ctx.measureText('“').width;
    ctx.fillText('“', xFor(w), y - markSize(fs) * 0.12);
    ctx.restore();
    y += markSize(fs) * 0.62;
  }

  ctx.font = fontFor(fs);
  lines.forEach((line, i) => {
    const w = ctx.measureText(line).width;
    const x = xFor(w);
    const ly = y + i * fs * s.lineHeight;
    if (o.misregister) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = o.misregister.color;
      ctx.fillText(line, x + o.misregister.d, ly + o.misregister.d);
      ctx.restore();
    }
    if (o.glow) {
      ctx.save();
      ctx.shadowColor = o.glow;
      ctx.shadowBlur = fs * 0.5;
    }
    ctx.fillStyle = o.color || s.textColor;
    ctx.fillText(line, x, ly);
    if (o.glow) ctx.restore();
  });
  y += lines.length * fs * s.lineHeight;

  if (!s.author) return;
  y += fs * 0.9;
  const as = authorSize(fs);
  ctx.fillStyle = o.authorColor || o.color || s.textColor;
  if (!caps) {
    ctx.font = `italic ${s.fontWeight > 500 ? 500 : 400} ${as}px "${s.fontFamily}"`;
    const str = `— ${s.author}`;
    ctx.fillText(str, xFor(ctx.measureText(str).width), y);
    return;
  }
  ctx.font = `600 ${as}px ${LABEL_FONT}`;
  const name = s.author.toUpperCase();
  const track = as * 0.2;
  const nameW = trackedWidth(ctx, name, track);
  const rule = as * 2.2;
  const gap = as * 0.8;
  const ruleY = y + as * 0.5;
  const lineH = Math.max(1.5, as * 0.08);
  if (align === 'center') {
    // the rule sits above a centred name
    ctx.fillRect(box.x + (box.w - rule) / 2, y, rule, lineH);
    drawTracked(ctx, name, box.x + (box.w - nameW) / 2, y + as * 0.7, track);
  } else if (align === 'right') {
    const nameX = box.x + box.w - nameW;
    drawTracked(ctx, name, nameX, y, track);
    ctx.fillRect(nameX - gap - rule, ruleY, rule, lineH);
  } else {
    ctx.fillRect(box.x, ruleY, rule, lineH);
    drawTracked(ctx, name, box.x + rule + gap, y, track);
  }
};

// ── the styles ─────────────────────────────────────────────────────────────
// paint(ctx, s, k) draws the background and returns the text box and options.
// k: { W, H, m (short side), u (m / 1080), pad, rnd, base, c1, c2, ink }

const STYLES = {
  aurora(ctx, s, k) {
    const { W, H, m, rnd, base, c1, c2, ink } = k;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const colors = [c1, c2, mix(c1, c2, 0.5), c1, c2];
    colors.forEach((c, i) => {
      const band = i % 2 ? 0.75 : 0.2; // glow along the top and bottom
      blob(
        ctx,
        W * (0.1 + rnd() * 0.8),
        H * (band + (rnd() - 0.5) * 0.3),
        m * (0.45 + rnd() * 0.35),
        c,
        0.55,
      );
    });
    ctx.restore();
    const v = ctx.createRadialGradient(
      W / 2,
      H / 2,
      m * 0.3,
      W / 2,
      H / 2,
      Math.max(W, H) * 0.75,
    );
    v.addColorStop(0, rgba(base, 0));
    v.addColorStop(1, rgba(base, 0.7));
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
    grain(ctx, W, H, 0.16);
    return {
      box: { x: k.pad, y: k.pad, w: W - k.pad * 2, h: H - k.pad * 2 },
      color: ink,
      authorColor: mix(c2, '#ffffff', 0.35),
    };
  },

  mesh(ctx, s, k) {
    const { W, H, m, rnd, base, c1, c2 } = k;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    const colors = [c1, c2, mix(c1, '#ffffff', 0.25), mix(c1, c2, 0.5), c2, c1];
    colors.forEach((c, i) => {
      blob(
        ctx,
        W * ((i % 3) / 2) + (rnd() - 0.5) * W * 0.4,
        H * (i < 3 ? 0.1 : 0.9) + (rnd() - 0.5) * H * 0.4,
        m * (0.45 + rnd() * 0.3),
        c,
        0.85,
      );
    });
    grain(ctx, W, H, 0.14);
    return { box: { x: k.pad, y: k.pad, w: W - k.pad * 2, h: H - k.pad * 2 } };
  },

  editorial(ctx, s, k) {
    const { W, H, u, pad, base, c1, ink, seed } = k;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    grain(ctx, W, H, 0.1);
    const ls = 15 * u;
    const top = pad * 0.6;
    label(ctx, 'Quotation', pad, top, ls, rgba(ink, 0.7));
    label(
      ctx,
      `Nº ${String(seed).padStart(2, '0')}`,
      W - pad,
      top,
      ls,
      rgba(ink, 0.7),
      'right',
    );
    ctx.fillStyle = rgba(ink, 0.8);
    ctx.fillRect(pad, top + ls * 2, W - pad * 2, Math.max(1.5, 2 * u));
    ctx.fillRect(pad, H - top, W - pad * 2, Math.max(1, 1 * u));
    ctx.fillRect(pad, H - top - 6 * u, W - pad * 2, Math.max(1, 1 * u));
    const y = top + ls * 2 + 40 * u;
    return {
      box: { x: pad, y, w: W - pad * 2, h: H - top - 40 * u - y },
      mark: true,
      markColor: c1,
      author: 'italic',
      authorColor: c1,
    };
  },

  swiss(ctx, s, k) {
    const { W, H, m, u, pad, base, c1, ink, seed } = k;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = rgba(ink, 0.06);
    const colW = (W - pad * 2) / 12;
    for (let i = 0; i <= 12; i++)
      ctx.fillRect(pad + i * colW, 0, Math.max(1, u), H);
    ctx.fillStyle = c1;
    ctx.fillRect(0, 0, m * 0.035, H);
    ctx.beginPath();
    ctx.arc(W - pad - m * 0.08, pad + m * 0.08, m * 0.08, 0, Math.PI * 2);
    ctx.fill();
    const ls = 16 * u;
    label(ctx, 'Quote', pad, pad, ls, ink);
    label(
      ctx,
      `${String(seed).padStart(2, '0')} / ${new Date().getFullYear()}`,
      W - pad,
      H - pad - ls,
      ls,
      ink,
      'right',
    );
    return {
      box: {
        x: pad,
        y: pad + m * 0.2,
        w: W - pad * 2,
        h: H - pad * 2 - m * 0.3,
      },
      authorColor: c1,
    };
  },

  bauhaus(ctx, s, k) {
    const { W, H, m, rnd, base, c1, c2, ink } = k;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    grain(ctx, W, H, 0.1);
    ctx.save();
    if (rnd() < 0.5) {
      ctx.translate(W, 0);
      ctx.scale(-1, 1); // mirror the composition every other variation
    }
    const q = m * (0.28 + rnd() * 0.06);
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, q, 0, Math.PI / 2);
    ctx.fill();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(
      W - m * 0.12,
      H - m * 0.12,
      m * (0.17 + rnd() * 0.05),
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(W - m * 0.06, m * 0.06);
    ctx.lineTo(W - m * 0.06, m * 0.24);
    ctx.lineTo(W - m * 0.24, m * 0.06);
    ctx.fill();
    ctx.fillStyle = '#E3A72F';
    ctx.beginPath();
    ctx.arc(m * 0.22, H, m * 0.12, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(2, m * 0.004);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(m * 0.42 + i * m * 0.03, H - m * 0.04);
      ctx.lineTo(m * 0.42 + i * m * 0.03, H - m * 0.16);
      ctx.stroke();
    }
    ctx.restore();
    const pad = Math.max(k.pad, m * 0.2);
    return { box: { x: pad, y: pad, w: W - pad * 2, h: H - pad * 2 } };
  },

  glass(ctx, s, k) {
    const { W, H, m, u, rnd, base, c1, c2, ink } = k;
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    blob(ctx, W * 0.2, H * 0.25, m * 0.5, mix(c1, '#ffffff', 0.4), 0.7);
    blob(ctx, W * 0.85, H * 0.8, m * 0.55, base, 0.6);
    blob(
      ctx,
      W * (0.4 + rnd() * 0.3),
      H * (0.4 + rnd() * 0.3),
      m * 0.35,
      mix(c2, '#ffffff', 0.3),
      0.5,
    );
    const inset = Math.max(m * 0.07, k.pad * 0.5);
    const card = { x: inset, y: inset, w: W - inset * 2, h: H - inset * 2 };
    const r = m * 0.05;
    ctx.save();
    ctx.shadowColor = rgba(base, 0.45);
    ctx.shadowBlur = 80 * u;
    ctx.shadowOffsetY = 30 * u;
    roundRect(ctx, card.x, card.y, card.w, card.h, r);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.restore();
    roundRect(ctx, card.x, card.y, card.w, card.h, r);
    const sheen = ctx.createLinearGradient(
      card.x,
      card.y,
      card.x + card.w * 0.6,
      card.y + card.h,
    );
    sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.02)');
    ctx.fillStyle = sheen;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = Math.max(1.5, 2 * u);
    ctx.stroke();
    grain(ctx, W, H, 0.08);
    const p = Math.max(k.pad * 0.7, m * 0.06);
    return {
      box: {
        x: card.x + p,
        y: card.y + p,
        w: card.w - p * 2,
        h: card.h - p * 2,
      },
      color: ink,
    };
  },

  noir(ctx, s, k) {
    const { W, H, m, u, pad, base, c1, ink } = k;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    const spot = ctx.createRadialGradient(
      W / 2,
      -H * 0.1,
      0,
      W / 2,
      -H * 0.1,
      Math.max(W, H) * 1.05,
    );
    spot.addColorStop(0, 'rgba(255,255,255,0.2)');
    spot.addColorStop(0.5, 'rgba(255,255,255,0.05)');
    spot.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);
    grain(ctx, W, H, 0.22);
    const f = m * 0.045;
    ctx.strokeStyle = rgba(ink, 0.28);
    ctx.lineWidth = Math.max(1, 1.5 * u);
    ctx.strokeRect(f, f, W - f * 2, H - f * 2);
    ctx.fillStyle = c1;
    const t = m * 0.03;
    const lw = Math.max(2, 3 * u);
    [
      [f, f, 1, 1],
      [W - f, f, -1, 1],
      [f, H - f, 1, -1],
      [W - f, H - f, -1, -1],
    ].forEach(([x, y, dx, dy]) => {
      ctx.fillRect(dx > 0 ? x : x - t, dy > 0 ? y : y - lw, t, lw);
      ctx.fillRect(dx > 0 ? x : x - lw, dy > 0 ? y : y - t, lw, t);
    });
    return {
      box: { x: pad, y: pad, w: W - pad * 2, h: H - pad * 2 },
      author: 'italic',
      authorColor: c1,
    };
  },

  horizon(ctx, s, k) {
    const { W, H, m, u, pad, base, c1, c2, ink } = k;
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, base);
    sky.addColorStop(0.55, mix(base, c2, 0.55));
    sky.addColorStop(0.82, c2);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    const horizonY = H * 0.8;
    const r = m * 0.26;
    const cy = horizonY - r * 0.3;
    const sun = ctx.createLinearGradient(0, cy - r, 0, cy + r);
    sun.addColorStop(0, c1);
    sun.addColorStop(1, mix(c1, c2, 0.75));
    ctx.save();
    ctx.shadowColor = rgba(c1, 0.6);
    ctx.shadowBlur = 90 * u;
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(W / 2, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = sky; // the stripes are cut out of the sun with sky colour
    for (let i = 0; i < 6; i++) {
      const sy = cy - r * 0.05 + i * r * 0.17;
      ctx.fillRect(W / 2 - r, sy, r * 2, r * 0.025 * (i + 1));
    }
    const ground = mix(base, '#000000', 0.25);
    ctx.fillStyle = ground;
    ctx.fillRect(0, horizonY, W, H - horizonY);
    ctx.strokeStyle = rgba(c2, 0.55);
    ctx.lineWidth = Math.max(1, 1.5 * u);
    for (let i = 1; i <= 7; i++) {
      const gy = horizonY + (H - horizonY) * (i / 7) ** 1.8;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }
    for (let i = -10; i <= 10; i++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + i * W * 0.02, horizonY);
      ctx.lineTo(W / 2 + i * W * 0.16, H);
      ctx.stroke();
    }
    ctx.fillStyle = c1;
    ctx.fillRect(0, horizonY - Math.max(1, u), W, Math.max(2, 3 * u));
    const bottom = cy - r - m * 0.05;
    return {
      box: {
        x: pad,
        y: pad,
        w: W - pad * 2,
        h: Math.max(m * 0.25, bottom - pad),
      },
      color: ink,
      glow: rgba(c2, 0.55),
      authorColor: c1,
    };
  },

  riso(ctx, s, k) {
    const { W, H, m, u, rnd, base, c1, c2 } = k;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.62;
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.arc(
      W * (0.74 + rnd() * 0.1),
      H * (0.22 + rnd() * 0.1),
      m * 0.34,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(
      W * (0.22 + rnd() * 0.12),
      H * (0.8 + rnd() * 0.08),
      m * 0.3,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();
    // halftone dots fading across the card
    ctx.fillStyle = rgba(c2, 0.35);
    const step = 22 * u;
    for (let y = step / 2; y < H; y += step)
      for (let x = step / 2; x < W; x += step) {
        const t = Math.max(0, x / W + y / H - 1.1);
        if (t <= 0) continue;
        ctx.beginPath();
        ctx.arc(x, y, Math.min(step * 0.45, t * step * 0.9), 0, Math.PI * 2);
        ctx.fill();
      }
    grain(ctx, W, H, 0.2);
    return {
      box: { x: k.pad, y: k.pad, w: W - k.pad * 2, h: H - k.pad * 2 },
      misregister: { color: rgba(c1, 0.75), d: Math.max(2, 4 * u) },
    };
  },

  tides(ctx, s, k) {
    const { W, H, m, rnd, base, c1, c2 } = k;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) {
      const baseY = H * (0.62 + i * 0.09);
      const amp = m * (0.025 + rnd() * 0.02);
      const freq = ((1 + rnd() * 0.8) * Math.PI * 2) / W;
      const phase = rnd() * Math.PI * 2;
      ctx.fillStyle = mix(c1, c2, i / 3);
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8)
        ctx.lineTo(
          x,
          baseY +
            Math.sin(x * freq + phase) * amp +
            Math.sin(x * freq * 2.3 + phase * 1.7) * amp * 0.35,
        );
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
    }
    grain(ctx, W, H, 0.1);
    return {
      box: { x: k.pad, y: k.pad, w: W - k.pad * 2, h: H * 0.58 - k.pad },
      authorColor: c2,
    };
  },
};

export const MODERN_STYLE_IDS = Object.keys(STYLES);
export const isModernStyle = (id) => Object.hasOwn(STYLES, id);

export const drawModern = (ctx, s) => {
  const W = s.width;
  const H = s.height;
  const m = Math.min(W, H);
  const seed = s.seed || 1;
  const k = {
    W,
    H,
    m,
    u: m / 1080,
    pad: s.padding,
    seed,
    rnd: seeded(seed * 9973 + hash(s.themeType)),
    base: s.backgroundColor,
    c1: s.gradientColor1,
    c2: s.gradientColor2,
    ink: s.textColor,
  };
  ctx.save();
  const o = STYLES[s.themeType](ctx, s, k);
  ctx.restore();
  ctx.save();
  drawQuote(ctx, s, { ...o.box, measure: m * 1.05 }, o);
  ctx.restore();
};

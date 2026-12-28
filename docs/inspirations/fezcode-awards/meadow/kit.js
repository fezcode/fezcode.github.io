// Shared by the drafts: the running order, smoothed scrolling, header, captions
// and a full-screen WebGL 2 shader fed with one drawn picture per stop.
const KIT = (() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`);
  const small = () => innerWidth <= 760;
  const params = new URLSearchParams(location.search);

  // open, then every category: its nominees, its winner; then the closing.
  const stops = [{ type: 'open', ci: 0 }];
  CATS.forEach((cat, ci) =>
    cat.items.forEach((item, k) => {
      const win = k === cat.items.length - 1;
      // With a reveal, everyone lines up once more before the winner.
      if (win && window.REVEAL) stops.push({ type: 'row', cat, ci });
      stops.push({ type: win ? 'win' : 'nominee', cat, ci, k, item });
    }),
  );
  stops.push({ type: 'end', ci: CATS.length - 1 });

  const load = () =>
    Promise.all(CATS.flatMap((c) => c.items.map(async (item) => {
      item.img = new Image();
      item.img.src = item.src;
      await item.img.decode();
    })));

  /** Lays the stops along the page. Each rests for a while, then turns. */
  function track(list, { rest = { nominee: 0.45, win: 1.3 }, turn = 0.9 } = {}) {
    const toWin = (s) => window.JOURNEY && list[list.indexOf(s) + 1]?.type === 'win';
    const turnOf = (s) => (s.type === 'row' || toWin(s) ? 2.6 : turn);
    let at = 0;
    const from = list.map((s, i) => {
      const y = at;
      at += (rest[s.type] ?? 0.6) + (i < list.length - 1 ? turnOf(s) : 0);
      return y;
    });
    const page = document.createElement('div');
    page.style.height = `${(at + 1) * 100}vh`;
    document.body.append(page);
    const position = (v) => {
      let i = from.findLastIndex((y) => v >= y);
      if (i < 0) i = 0;
      const pause = rest[list[i].type] ?? 0.6;
      return { i, t: i < list.length - 1 ? clamp((v - from[i] - pause) / turnOf(list[i])) : 0, held: clamp((v - from[i]) / pause) };
    };
    const restAt = (i) => from[i] + (rest[list[i].type] ?? 0.6) * 0.85;
    let walk = null, aim = 0, touching = false, quiet = 0, lastY = -1, roll = null;
    const go = (i) => {
      const to = restAt(i), start = scrollY / innerHeight, far = Math.abs(to - start);
      aim = i;
      if (still || far > 5) { walk = null; scrollTo(0, to * innerHeight); return; }
      // A reveal runs at its own steady pace, and is not cut short.
      const reveal = list[i].type === 'win' && (window.JOURNEY || list[i - 1]?.type === 'row') && far > 2 && to > start;
      walk = { start, to, reveal, t0: performance.now(), time: reveal ? window.JOURNEY || 3000 : Math.min(1300, 420 + far * 380) };
    };
    const step = (by) => {
      if (walk?.reveal && by > 0 && performance.now() - walk.t0 < walk.time * 0.78) return;
      const at = walk ? aim : position(v).i, to = clamp(at + by, 0, list.length - 1);
      if (to !== at || !walk) go(to);
    };
    // One notch of the wheel, or one trackpad swipe, is one stop.
    addEventListener('wheel', (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      const now = performance.now(), delta = e.deltaY * (e.deltaMode ? 40 : 1);
      const fresh = !roll || now - roll.now > 160 || delta * roll.delta < 0;
      const sum = (fresh ? 0 : roll.sum) + delta;
      const again = Math.abs(delta) >= 80 && Math.abs(delta) >= Math.abs(roll?.delta || 0) && now - (roll?.stepped || 0) > 380;
      const hit = (fresh || !roll.spent || again) && Math.abs(sum) >= 30;
      roll = { now, delta, sum: hit ? 0 : sum, spent: hit || (!fresh && roll.spent), stepped: hit ? now : roll?.stepped || 0 };
      if (hit) step(Math.sign(delta));
    }, { passive: false });
    for (const n of ['touchstart', 'touchend', 'touchcancel']) addEventListener(n, (e) => { touching = e.touches.length > 0; if (touching) walk = null; });
    addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
      if (!d || (e.key === ' ' && e.target.closest?.('a,button'))) return;
      e.preventDefault(); step(d);
    });
    let v = scrollY / innerHeight;
    const jump = params.get('s');
    if (jump) { const [i, t = 0] = jump.split('.').map(Number); v = from[i] + (rest[list[i].type] ?? 0.6) * (t ? 1 : 0.95) + (t / (String(t).length > 1 ? 100 : 10)) * turnOf(list[i]); history.scrollRestoration = 'manual'; scrollTo(0, v * innerHeight); }
    return {
      go, step, list,
      step(dt) {
        const clock = performance.now(), goal = scrollY / innerHeight;
        if (walk) {
          const t = clamp((clock - walk.t0) / walk.time);
          v = walk.start + (walk.to - walk.start) * (walk.reveal ? t : ease(t));
          scrollTo(0, v * innerHeight);
          if (t === 1) walk = null;
        } else v = still || Math.abs(goal - v) > 5 ? goal : v + (goal - v) * (1 - Math.exp(-dt * 9));
        // A finger or the scroll bar can stop half way: finish the turn.
        if (walk || touching || scrollY !== lastY || Math.abs(goal - v) > 0.003) quiet = clock;
        lastY = scrollY;
        const where = position(v);
        if (!jump && where.t > 0 && where.t < 1 && !walk && clock - quiet > 180) go(where.t > 0.4 ? where.i + 1 : where.i);
        const now = position(v);
        document.body.classList.toggle('revealing', (list[now.i].type === 'row' || toWin(list[now.i])) && now.t > 0.02);
        document.documentElement.dataset.at = `${now.i}.${Math.floor(now.t * 10 + 0.01)}`;
        return now;
      },
    };
  }

  function header(road) {
    const top = document.createElement('header');
    top.className = 'top';
    top.innerHTML = `<a href="index.html" aria-label="Fezcode Awards"><span>Fezcode </span>Awards</a><nav aria-label="Categories">${CATS.map((c) => `<a href="#${c.name}">${c.name}</a>`).join('')}</nav><b>2027</b>`;
    document.body.append(top);
    const links = [...top.querySelectorAll('nav a')];
    links.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); road.go(road.list.findIndex((s) => s.type !== 'open' && s.ci === i)); }));
    // One thin line for every stop, grouped by category, and two buttons.
    const rail = document.createElement('div');
    rail.className = 'rail';
    rail.innerHTML = `<p></p><div aria-hidden="true">${road.list.map((s) => `<i class="is-${s.type}"></i>`).join('')}</div><button aria-label="Previous">↑</button><button aria-label="Next">↓</button>`;
    document.body.append(rail);
    const lines = [...rail.querySelectorAll('i')], say = rail.querySelector('p');
    lines.forEach((l, i) => l.addEventListener('click', () => road.go(i)));
    rail.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => road.step(i ? 1 : -1)));
    let shown = -1;
    const place = (stop, i) => {
      if (i === shown) return;
      shown = i;
      lines.forEach((l, k) => { l.dataset.at = k === i ? 'here' : k < i ? 'past' : ''; });
      say.textContent = stop.type === 'open' ? 'Scroll to begin' : stop.type === 'nominee' ? (window.JOURNEY && stop.k === stop.cat.items.length - 2 ? 'Next, the winner' : `${stop.k + 1} of ${stop.cat.items.length - 1}`) : stop.type === 'win' ? 'Winner' : stop.type === 'row' ? 'Next, the winner' : '';
    };
    return (stop, i) => { road.now = i; place(stop, i); links.forEach((a, k) => a.setAttribute('aria-current', stop.type !== 'open' && stop.type !== 'end' && stop.ci === k)); };
  }

  /** One block of HTML per stop, faded in and out around it. */
  function captions(list, html) {
    const blocks = list.map((stop, i) => {
      const el = document.createElement('section');
      el.className = `cap is-${stop.type}`;
      el.innerHTML = html(stop, i);
      document.body.append(el);
      return el;
    });
    return (i, t, held) => blocks.forEach((el, k) => {
      // The next text is drawn unseen while the page rests, so it appears without a stutter.
      const show = k === i ? 1 - clamp(t * 3.2) : k === i + 1 ? Math.max(window.JOURNEY ? 0.002 : 0, clamp((t - 0.7) * 3.4)) : 0;
      el.style.opacity = show;
      el.style.visibility = show ? 'visible' : 'hidden';
      el.classList.toggle('on', show > 0.6);
    });
  }

  const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 hash2(vec2 p){return vec2(hash(p),hash(p+71.7));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=noise(p)*a;p=p*2.03+17.;a*=.5;}return s/.9375;}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 out_(vec3 c){c=c*(1.+c*.1)/(1.+c*.24);return pow(max(c,0.),vec3(1./2.2));}`;

  /** A full-screen fragment shader. `p` is in CSS pixels from the top left. */
  function shader(body) {
    const canvas = document.getElementById('c');
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('These drafts need WebGL 2');
    const make = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    };
    const program = gl.createProgram();
    make(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}');
    make(gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;uniform vec2 res;uniform float time,dpr;uniform vec2 mouse;out vec4 o;${NOISE}\n${body}\nvoid main(){vec2 p=vec2(gl_FragCoord.x,res.y*dpr-gl_FragCoord.y)/dpr;o=vec4(paint(p),1);}`);
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const places = {};
    const at = (n) => (places[n] ??= gl.getUniformLocation(program, n));
    const mouse = [innerWidth * 0.3, innerHeight * 0.2], aim = [...mouse];
    addEventListener('pointermove', (e) => { aim[0] = e.clientX; aim[1] = e.clientY; });
    let scale = 1;
    return {
      gl,
      get scale() { return scale; },
      set(values) {
        for (const [n, v] of Object.entries(values)) {
          if (typeof v === 'number') gl.uniform1f(at(n), v);
          else gl[`uniform${v.length > 4 ? '4' : v.length}fv`](at(n), v);
        }
      },
      texture(source) {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.generateMipmap(gl.TEXTURE_2D);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        return tex;
      },
      bind(name, unit, tex) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(at(name), unit); },
      draw(time, dt) {
        scale = Math.min(devicePixelRatio || 1, 3);
        const [w, h] = [Math.round(innerWidth * scale), Math.round(innerHeight * scale)];
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        for (const k of [0, 1]) mouse[k] += (aim[k] - mouse[k]) * (1 - Math.exp(-dt * 5));
        gl.viewport(0, 0, w, h);
        this.set({ res: [innerWidth, innerHeight], time, dpr: scale, mouse });
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  }

  /** Draws a picture for each stop when it is first needed; keeps a few. */
  function pictures(gpu, list, paint) {
    let made = new Map(), size = '';
    return (i) => {
      const now = `${innerWidth}x${innerHeight}`;
      if (now !== size) { made.forEach((m) => gpu.gl.deleteTexture(m.tex)); made = new Map(); size = now; }
      if (!made.has(i)) {
        const canvas = document.createElement('canvas');
        const k = Math.min(devicePixelRatio || 1, 3);
        canvas.width = innerWidth * k; canvas.height = innerHeight * k;
        const ctx = canvas.getContext('2d');
        ctx.scale(k, k);
        const info = paint(ctx, list[i], innerWidth, innerHeight, i) || {};
        gpu.gl.activeTexture(gpu.gl.TEXTURE7);
        made.set(i, { tex: gpu.texture(canvas), ...info });
        if (made.size > 6) { const [old] = [...made.keys()].sort((a, b) => Math.abs(b - i) - Math.abs(a - i)); gpu.gl.deleteTexture(made.get(old).tex); made.delete(old); }
      }
      return made.get(i);
    };
  }

  /** The largest rectangle of the item's shape inside a box: [x, y, w, h]. */
  const fit = (item, [x, y, w, h]) => {
    const k = Math.min(w / item.w, h / item.h);
    return [x + (w - item.w * k) / 2, y + (h - item.h * k) / 2, item.w * k, item.h * k];
  };
  /** Breaks text to a width and returns the size that makes it fit a box. */
  function setType(ctx, text, font, w, h, { max = 400, lead = 0.9 } = {}) {
    const words = text.split(' ');
    for (let size = max; size > 12; size *= 0.96) {
      ctx.font = font(size);
      const lines = [];
      let line = '';
      let ok = true;
      for (const word of words) {
        if (ctx.measureText(word).width > w) ok = false;
        const next = line ? `${line} ${word}` : word;
        if (ctx.measureText(next).width > w && line) { lines.push(line); line = word; } else line = next;
      }
      lines.push(line);
      if (ok && lines.length * size * lead <= h) return { size, lines, lead: size * lead };
    }
    return { size: 12, lines: [text], lead: 12 };
  }

  function run(fn) {
    let last = performance.now(), time = still ? 8 : 0;
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!still) time += dt;
      fn(dt, time);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  /** Whole covers of one height in as many rows as show them largest. */
  function lineUp(items, [bx, by, bw, bh], gap) {
    let best = null;
    for (let rows = 1; rows <= 5; rows++) {
      const per = Math.ceil(items.length / rows), lines = Array.from({ length: rows }, (_, r) => items.slice(r * per, (r + 1) * per)).filter((l) => l.length);
      const h = Math.min((bh - gap * (lines.length - 1)) / lines.length, ...lines.map((l) => (bw - gap * (l.length - 1)) / l.reduce((n, it) => n + it.w / it.h, 0)));
      if (!best || h > best.h) best = { h, lines };
    }
    const { h, lines } = best, top = by + (bh - h * lines.length - gap * (lines.length - 1)) / 2;
    return lines.flatMap((l, r) => {
      let x = bx + (bw - l.reduce((n, it) => n + (h * it.w) / it.h, 0) - gap * (l.length - 1)) / 2;
      return l.map((item) => { const w = (h * item.w) / item.h, box = [x, top + r * (h + gap), w, h]; x += w + gap; return { item, box }; });
    });
  }
  /** The nominees in one line, the winner somewhere among them. */
  const seated = (ci) => { const five = [...CATS[ci].items]; five.splice([2, 0, 3, 1, 4][ci % 5] % five.length, 0, five.pop()); return five; };
  const log = (item) => `<a href="https://fezcode.com${item.path}">Read the log</a>`;
  return { still, clamp, ease, esc, small, stops, load, track, header, captions, shader, pictures, fit, setType, run, log, lineUp, seated };
})();

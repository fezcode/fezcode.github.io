import * as THREE from 'three';

const FACE = '"Sofia Sans Extra Condensed"';

// Lengths along the scroll, in screens.
const OPENING = 1.1;
const ENDING = 1.6;
const NOMINEE = 0.5;

/**
 * Where each category begins and how long it lasts, in screens of scrolling
 * and in metres of hall. More nominees make a longer walk to the winner.
 */
function planChapters(categories) {
  let at = OPENING;
  let z = -14;
  const chapters = categories.map(({ items }) => {
    const steps = Math.max(0, items.length - 2);
    const chapter = {
      at,
      z,
      hold: 1.55 + steps * NOMINEE,
      // Far enough that the last nominee is behind a reader on a phone.
      winnerZ: z - 28 - steps * 5.6,
    };
    chapter.length = chapter.hold + 1.35;
    at += chapter.length;
    z = chapter.winnerZ - 9;
    return chapter;
  });
  return { chapters, end: at, endZ: z - 14 };
}

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const isSmall = () => window.innerWidth <= 820;

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext('2d');
  pen.imageSmoothingQuality = 'high';
  return [canvas, pen];
}

function makeTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function loadPicture(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    // A missing cover leaves a dark slab instead of stopping the hall.
    image.onerror = () => resolve(makeCanvas(400, 600)[0]);
    image.src = src;
  });
}

/** The soft coloured light a cover throws on the wall behind it. */
function makeHalo(image) {
  const [medium, mediumPen] = makeCanvas(64, 64);
  mediumPen.drawImage(image, 0, 0, 64, 64);
  const [tiny, tinyPen] = makeCanvas(8, 8);
  tinyPen.drawImage(medium, 0, 0, 8, 8);
  const pixels = tinyPen.getImageData(0, 0, 8, 8).data;
  const mean = [0, 0, 0];
  for (let i = 0; i < pixels.length; i += 4) {
    for (let k = 0; k < 3; k += 1) {
      mean[k] += (pixels[i + k] / 255) ** 2.2 / 64;
    }
  }
  const light = mean[0] * 0.25 + mean[1] * 0.6 + mean[2] * 0.15;
  const gain = Math.min(5, Math.max(0.7, 0.22 / Math.max(light, 0.001)));

  const [glow, glowPen] = makeCanvas(128, 128);
  glowPen.drawImage(tiny, 0, 0, 128, 128);
  const data = glowPen.getImageData(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 1) {
    for (let x = 0; x < 128; x += 1) {
      const r = Math.hypot((x - 63.5) / 64, (y - 63.5) / 64);
      const fall = Math.max(0, 1 - r) ** 2.1 * gain ** 0.45;
      const at = (y * 128 + x) * 4;
      data.data[at] *= fall;
      data.data[at + 1] *= fall;
      data.data[at + 2] *= fall;
      data.data[at + 3] = 255;
    }
  }
  glowPen.putImageData(data, 0, 0);
  return {
    texture: makeTexture(glow),
    color: new THREE.Color(...mean.map((v) => v * gain)),
  };
}

/** Words as a flat sheet whose lower edge is the foot of the letters. */
function makeWords(lines, color) {
  const size = 360;
  const font = `900 ${size}px ${FACE}`;
  const [, probe] = makeCanvas(8, 8);
  probe.font = font;
  const width = Math.max(...lines.map((line) => probe.measureText(line).width));
  const leading = size * 0.8;
  const cap = size * 0.71;
  const [canvas, pen] = makeCanvas(
    Math.ceil(width + 24),
    Math.ceil(cap + (lines.length - 1) * leading + size * 0.03),
  );
  pen.font = font;
  pen.fillStyle = '#fff';
  lines.forEach((line, i) => pen.fillText(line, 12, cap + i * leading));
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: makeTexture(canvas),
      transparent: true,
      color,
      depthWrite: false,
    }),
  );
  mesh.userData.ratio = canvas.width / canvas.height;
  return mesh;
}

function standWords(mesh, x, height, z) {
  mesh.scale.set(height * mesh.userData.ratio, height, 1);
  mesh.position.set(x, height / 2, z);
  return mesh;
}

/** Concrete cast in panels, drawn with a fixed seed so it never changes. */
function makeConcrete() {
  let seed = 9;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const [canvas, pen] = makeCanvas(512, 1024);
  pen.fillStyle = '#8b8d8c';
  pen.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 900; i += 1) {
    const r = 10 + random() * 90;
    const x = random() * 512;
    const y = random() * 1024;
    const tone = random() < 0.5 ? 0 : 255;
    const stain = pen.createRadialGradient(x, y, 0, x, y, r);
    stain.addColorStop(0, `rgba(${tone},${tone},${tone},.05)`);
    stain.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
    pen.fillStyle = stain;
    pen.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 26000; i += 1) {
    pen.fillStyle = `rgba(0,0,0,${random() * 0.14})`;
    pen.fillRect(random() * 512, random() * 1024, 1 + random(), 1 + random());
  }
  pen.fillStyle = 'rgba(0,0,0,.42)';
  for (let y = 0; y < 1024; y += 256) {
    pen.fillRect(0, y, 512, 3);
    for (const x of [90, 422]) {
      pen.beginPath();
      pen.arc(x, y + 128, 7, 0, 7);
      pen.fill();
    }
  }
  const texture = makeTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({
    map: texture,
    bumpMap: texture,
    bumpScale: 1.2,
    roughness: 0.92,
    metalness: 0,
    color: '#9a9d9e',
  });
}

function buildHall(scene, length) {
  const concrete = makeConcrete();
  const count = Math.ceil(length / 6.25);
  const piers = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.5, 11, 1.15),
    concrete,
    count * 2,
  );
  const beams = new THREE.InstancedMesh(
    new THREE.BoxGeometry(19, 1.1, 1.15),
    concrete,
    count,
  );
  const place = new THREE.Matrix4();
  for (let i = 0; i < count; i += 1) {
    const z = 6 - i * 6.25;
    piers.setMatrixAt(i * 2, place.makeTranslation(-6.6, 5.5, z));
    piers.setMatrixAt(i * 2 + 1, place.makeTranslation(6.6, 5.5, z));
    beams.setMatrixAt(i, place.makeTranslation(0, 9.4, z));
  }
  piers.frustumCulled = false;
  beams.frustumCulled = false;
  scene.add(piers, beams);

  const wallMaterial = concrete.clone();
  wallMaterial.map = concrete.map.clone();
  wallMaterial.map.repeat.set(length / 6, 2);
  wallMaterial.bumpMap = wallMaterial.map;
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(length, 12),
      wallMaterial,
    );
    wall.rotation.y = (-side * Math.PI) / 2;
    wall.position.set(side * 9.6, 6, 10 - length / 2);
    scene.add(wall);
  }
}

const WATER_VERTEX = `
varying vec3 world;
void main() {
  vec4 p = modelMatrix * vec4(position, 1.);
  world = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}`;

// The hall is drawn once more from below the water, then looked up through
// slow waves and up to eight rings left by drips and the pointer.
const WATER_FRAGMENT = `
uniform sampler2D mirror;
uniform float time;
uniform vec2 size;
uniform vec3 eye, drops[8];
varying vec3 world;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float height(vec2 v) {
  return noise(v * vec2(1.1, 1.9) + vec2(time * .13, time * .2)) * .011
    + noise(v * vec2(3.1, 5.2) - vec2(time * .21, time * .15)) * .0036
    + noise(v * vec2(8., 14.) + vec2(time * .35, -time * .3)) * .0009;
}
void main() {
  vec2 p = world.xz;
  float away = length(world - eye), e = .02, here = height(p);
  vec2 slope = vec2(height(p + vec2(e, 0.)) - here,
                    height(p + vec2(0., e)) - here) / e;
  for (int i = 0; i < 8; i++) {
    float age = time - drops[i].z;
    if (age < 0. || age > 8.) continue;
    vec2 v = p - drops[i].xy;
    float r = length(v) + 1e-4, q = r - age * .75;
    slope += v / r * sin(q * 17.) * exp(-q * q * 8.) * exp(-age * .55)
      * .05 * smoothstep(0., .2, age);
  }
  vec2 uv = gl_FragCoord.xy / size;
  uv.y = 1. - uv.y;
  vec2 bend = vec2(slope.x * .55, slope.y * 1.25) * smoothstep(.4, 5., away);
  float blur = 1.1 + smoothstep(2., 30., away) * 1.6;
  vec3 c = vec3(0.);
  for (int i = 0; i < 5; i++) {
    float k = float(i) - 2.;
    vec2 at = uv + bend * (1. + k * .12) + vec2(0., k * .0035);
    c += textureLod(mirror, clamp(at, .002, .998), blur).rgb;
  }
  c /= 5.;
  float grazing = 1. - normalize(eye - world).y;
  c *= mix(.32, .9, pow(clamp(grazing, 0., 1.), 2.2));
  gl_FragColor = vec4(c + vec3(.0008, .0011, .0014), 1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash(gl_FragCoord.xy + fract(time) * 37.) - .5) * .01;
}`;

function buildWater(scene, length, still) {
  const target = new THREE.WebGLRenderTarget(4, 4, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const uniforms = {
    mirror: { value: target.texture },
    time: { value: still ? 40 : 0 },
    size: { value: new THREE.Vector2() },
    eye: { value: new THREE.Vector3() },
    drops: {
      value: Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, -99)),
    },
  };
  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(40, length + 60),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: WATER_VERTEX,
      fragmentShader: WATER_FRAGMENT,
    }),
  );
  surface.rotation.x = -Math.PI / 2;
  surface.position.z = 20 - (length + 60) / 2;
  scene.add(surface);
  let next = 0;
  const drop = (x, z) => {
    uniforms.drops.value[next % 8].set(x, z, uniforms.time.value);
    next += 1;
  };
  return { surface, uniforms, target, drop };
}

/** A smooth path through keys of {s, z, x, turn} that never overshoots. */
function followPath(keys, s) {
  let i = 0;
  while (i < keys.length - 2 && s > keys[i + 1].s) i += 1;
  const a = keys[i];
  const b = keys[i + 1];
  const before = keys[i - 1] || a;
  const after = keys[i + 2] || b;
  const span = b.s - a.s;
  const t = clamp01((s - a.s) / span);
  const ease = (u, v) => (u * v <= 0 ? 0 : (2 * u * v) / (u + v));
  const along = (key) => {
    const slope = (b[key] - a[key]) / span;
    const into = (a[key] - before[key]) / (a.s - before.s || 1);
    const out = (after[key] - b[key]) / (after.s - b.s || 1);
    const start = ease(into, slope) * span;
    const end = ease(slope, out) * span;
    return (
      (2 * t ** 3 - 3 * t ** 2 + 1) * a[key] +
      (t ** 3 - 2 * t ** 2 + t) * start +
      (-2 * t ** 3 + 3 * t ** 2) * b[key] +
      (t ** 3 - t ** 2) * end
    );
  };
  return { z: along('z'), x: along('x'), turn: along('turn') };
}

function show(element, amount) {
  const opacity = clamp01(amount);
  element.style.opacity = opacity;
  element.style.visibility = opacity < 0.01 ? 'hidden' : 'visible';
  element.inert = opacity < 0.5;
}

/**
 * Draws the hall inside `root` (the awards scroller) and ties it to scrolling.
 * Throws when WebGL is unavailable. Returns { go, drift, dispose }.
 */
export function startHall(root, { award, still, start, onCategory, onDrift }) {
  const { categories } = award;
  const find = (selector) => root.querySelector(selector);
  const { chapters, end: endAt, endZ } = planChapters(categories);
  const total = endAt + ENDING;
  const renderer = new THREE.WebGLRenderer({
    canvas: find('canvas'),
    antialias: true,
    powerPreference: 'high-performance',
  });
  const stopListening = new AbortController();
  const { signal } = stopListening;
  const scene = new THREE.Scene();
  const disposables = [];
  let disposed = false;
  let frameId = 0;
  let screen = root.clientHeight || window.innerHeight;
  let drifting = false;
  let driftAt = 0;
  let current = 0;

  const stopOf = (i, item = 0) =>
    chapters[i].at +
    (item ? 0.55 + (item - 1) * NOMINEE : chapters[i].hold + 0.3);
  const drift = (on) => {
    if (on === drifting) return;
    drifting = on;
    driftAt = root.scrollTop;
    onDrift(on);
  };
  const go = (i, item) => {
    drift(false);
    const stop = stopOf(i, item);
    const far = Math.abs(stop - current) > 5;
    root.scrollTo({
      top: stop * screen,
      behavior: still || far ? 'auto' : 'smooth',
    });
  };

  const track = find('.aw-hall-track');
  track.style.height = `${(total + 1) * screen}px`;
  const startAt = categories.findIndex((category) => category.id === start);
  if (startAt >= 0) {
    current = stopOf(startAt);
    root.scrollTop = current * screen;
  }

  async function open() {
    const letters = award.categories
      .flatMap((c) => [c.name, ...c.items[0].lines])
      .join('');
    await document.fonts
      ?.load(`900 100px ${FACE}`, `Fezcode Awards ${letters}`)
      .catch(() => {});
    if (disposed) return;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    scene.background = new THREE.Color('#020304');
    scene.fog = new THREE.FogExp2('#020304', 0.0205);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 140);
    const below = new THREE.PerspectiveCamera(40, 1, 0.1, 140);
    const length = 56 - endZ;
    buildHall(scene, length);

    // Every cover is a slab of light standing in the water.
    const works = [];
    const words = [];
    const edge = new THREE.MeshStandardMaterial({
      color: '#0b0c0d',
      roughness: 0.6,
    });
    const addSlab = async (item, size, x, z, turn, extra) => {
      const image = await loadPicture(item.art);
      if (disposed) return null;
      const ratio = image.width / image.height;
      let height = size * (ratio > 0.9 ? 0.74 : 1);
      let width = height * ratio;
      // A winning video is wider than a poster and may use the space for it.
      const widest = size * (size > 3.3 ? 1.15 : 0.95);
      if (width > widest) {
        width = widest;
        height = width / ratio;
      }
      const across = Math.min(1100, image.width);
      const [face, pen] = makeCanvas(across, Math.round(across / ratio));
      pen.drawImage(image, 0, 0, face.width, face.height);
      const front = new THREE.MeshBasicMaterial({ map: makeTexture(face) });
      const slab = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.14), [
        edge,
        edge,
        edge,
        edge,
        front,
        edge,
      ]);
      slab.position.y = height / 2 + 0.16;
      const halo = makeHalo(image);
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(width * 3.6, height * 2.9),
        new THREE.MeshBasicMaterial({
          map: halo.texture,
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false,
          opacity: 0.95,
        }),
      );
      glow.position.set(0, slab.position.y, -0.35);
      const group = new THREE.Group();
      group.add(glow, slab);
      group.position.set(x, 0, z);
      group.rotation.y = turn;
      scene.add(group);
      const work = {
        group,
        width,
        height,
        color: halo.color,
        power: size > 3.3 ? 1.7 : 1,
        at: new THREE.Vector3(x, height * 0.55, z),
        facing: new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn)),
        ...extra,
      };
      works.push(work);
      return work;
    };

    const jobs = [];
    categories.forEach((category, i) => {
      const { z, winnerZ } = chapters[i];
      const name = standWords(
        makeWords([category.name], '#8f9698'),
        0,
        5.2,
        z - 3,
      );
      words.push({ mesh: name, z: z - 3, near: 7, opacity: 0.9, far: true });
      scene.add(name);
      category.items.slice(1).forEach((item, k) => {
        const side = k % 2 ? 1 : -1;
        jobs.push(
          addSlab(item, 2.9, side * 2.95, z - 11 - k * 5.6, -side * 0.52, {
            tag: `${i},${k + 1}`,
            side,
          }),
        );
      });
      const winner = category.items[0];
      jobs.push(
        addSlab(winner, 3.35, -2.35, winnerZ, 0, {}).then((work) => {
          if (!work) return;
          const tint = new THREE.Color('#f4f3ee').lerp(
            work.color.clone().multiplyScalar(1.6),
            0.16,
          );
          const mesh = makeWords(winner.lines, tint);
          const height = Math.min(
            [2.6, 3.1, 3.4][winner.lines.length - 1],
            5.9 / mesh.userData.ratio,
          );
          standWords(
            mesh,
            0.05 + (height * mesh.userData.ratio) / 2,
            height,
            winnerZ - 1.2,
          );
          words.push({
            mesh,
            z: winnerZ - 1.2,
            near: 5.5,
            opacity: 1,
            title: i,
            top: height,
          });
          scene.add(mesh);
        }),
      );
    });
    const opening = makeWords(
      ['Fezcode', 'Awards', String(award.year)],
      '#e9ebe8',
    );
    words.push({ mesh: opening, z: -11, near: 6, opacity: 1, opening: true });
    scene.add(opening);
    const middle = (categories.length - 1) / 2;
    const gap = Math.min(2.7, 10.8 / categories.length);
    categories.forEach((category, i) => {
      const off = i - middle;
      jobs.push(
        addSlab(
          category.items[0],
          gap,
          off * gap,
          endZ + Math.abs(off) * 0.5,
          -off * 0.16,
          {},
        ),
      );
    });
    await Promise.all(jobs);
    if (disposed) return;

    const lights = Array.from({ length: 5 }, () => {
      const light = new THREE.PointLight(0xffffff, 0, 17, 1.7);
      scene.add(light);
      return light;
    });
    const openingLight = new THREE.PointLight('#c7d6df', 26, 22, 1.6);
    openingLight.position.set(0, 3.4, -8.5);
    scene.add(openingLight, new THREE.AmbientLight('#9fb0bb', 0.035));
    const water = buildWater(scene, length, still);
    disposables.push(water.target);

    let keys = [];
    const layPath = () => {
      const small = isSmall();
      const hold = small ? 15 : 9.6;
      keys = [
        { s: 0, z: 6.5, x: 0, turn: 0 },
        { s: OPENING * 0.5, z: 4, x: 0, turn: 0 },
      ];
      categories.forEach((category, i) => {
        const { at: s, z, hold: holdAt, winnerZ } = chapters[i];
        const x = small ? -2.35 : 1.05;
        keys.push({ s, z: z + 5, x: 0, turn: 0 });
        category.items.slice(1).forEach((_, k) => {
          const side = k % 2 ? 1 : -1;
          keys.push({
            s: s + 0.55 + k * NOMINEE,
            z: z - 11 - k * 5.6 + (small ? 7.6 : 5.8),
            x: -side * (small ? 0.09 : 0.33),
            turn: -side * (small ? 0.16 : 0.1),
          });
        });
        keys.push(
          { s: s + holdAt, z: winnerZ + hold, x, turn: 0 },
          { s: s + holdAt + 1, z: winnerZ + hold - 0.7, x, turn: 0 },
        );
      });
      keys.push(
        { s: total - 0.55, z: endZ + (small ? 17 : 13.5), x: 0, turn: 0 },
        { s: total, z: endZ + (small ? 16 : 12.5), x: 0, turn: 0 },
      );
    };

    const density = Math.min(1.75, window.devicePixelRatio || 1);
    let quality = 1;
    const fit = () => {
      const width = root.clientWidth;
      screen = root.clientHeight;
      track.style.height = `${(total + 1) * screen}px`;
      renderer.setPixelRatio(density * quality);
      renderer.setSize(width, screen, false);
      const drawn = renderer.getDrawingBufferSize(new THREE.Vector2());
      water.uniforms.size.value.copy(drawn);
      water.target.setSize(Math.round(drawn.x / 2), Math.round(drawn.y / 2));
      camera.fov = isSmall() ? 46 : 40;
      camera.aspect = width / screen;
      standWords(opening, 0, isSmall() ? 4.6 : 5.5, -11);
      layPath();
    };
    fit();
    window.addEventListener(
      'resize',
      () => {
        fit();
        root.scrollTop = current * screen;
      },
      { signal },
    );

    const pointer = { x: 0, y: 0 };
    const eased = { x: 0, y: 0 };
    const ray = new THREE.Raycaster();
    const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const spot = new THREE.Vector3();
    const lastDrop = new THREE.Vector3(99, 0, 0);
    root.addEventListener(
      'pointermove',
      (event) => {
        pointer.x = (event.clientX / root.clientWidth) * 2 - 1;
        pointer.y = 1 - (event.clientY / screen) * 2;
        if (still) return;
        ray.setFromCamera(pointer, camera);
        if (
          ray.ray.intersectPlane(ground, spot) &&
          spot.distanceTo(camera.position) < 16 &&
          spot.distanceTo(lastDrop) > 0.7
        ) {
          lastDrop.copy(spot);
          water.drop(spot.x, spot.z);
        }
      },
      { signal },
    );

    const cards = [...root.querySelectorAll('.aw-hall-card')];
    const tags = [...root.querySelectorAll('.aw-hall-tag')].map((element) => ({
      element,
      work: works.find((work) => work.tag === element.dataset.tag),
    }));
    const intro = find('.aw-hall-intro');
    const ending = find('.aw-hall-end');
    const point = new THREE.Vector3();
    const place = (element, extra = '') => {
      point.project(camera);
      const x = (point.x * 0.5 + 0.5) * root.clientWidth;
      const y = (0.5 - point.y * 0.5) * screen;
      element.style.transform = `translate(${x}px, calc(${y}px${extra}))`;
    };

    const opened = performance.now();
    let last = opened;
    let average = 16;
    let shift = 0;
    let drip = 2;
    let active = null;

    const frame = (now) => {
      frameId = requestAnimationFrame(frame);
      const elapsed = now - last;
      const dt = Math.min(0.05, elapsed / 1000);
      const small = isSmall();
      last = now;
      // Draw fewer pixels on machines that cannot keep up.
      average = average * 0.96 + Math.min(100, elapsed) * 0.04;
      if (average > 26 && quality > 0.55 && now - opened > 4000) {
        quality *= 0.85;
        average = 16;
        fit();
      }
      if (drifting) {
        driftAt += dt * screen * 0.075;
        root.scrollTop = driftAt;
        if (driftAt >= root.scrollHeight - screen - 2) drift(false);
      }
      const wanted = root.scrollTop / screen;
      current += (wanted - current) * (still ? 1 : 1 - Math.exp(-dt * 4.2));

      const at = followPath(keys, current);
      if (!still) {
        water.uniforms.time.value += dt;
        eased.x += (pointer.x - eased.x) * 0.035;
        eased.y += (pointer.y - eased.y) * 0.035;
      }
      const time = water.uniforms.time.value;
      if (!still && time > drip) {
        water.drop(
          at.x + (Math.random() - 0.5) * 7,
          at.z - 4 - Math.random() * 7,
        );
        drip = time + 2.5 + Math.random() * 4;
      }
      camera.position.set(
        at.x + eased.x * 0.22,
        1.5 + eased.y * 0.1 + Math.sin(time * 0.5) * 0.02,
        at.z,
      );
      camera.rotation.set(0, at.turn - eased.x * 0.018, 0);

      const chapter = chapters.findIndex(
        ({ at: from, length: long }) =>
          current >= from && current < from + long,
      );
      const inside = chapter >= 0;
      const local = inside
        ? current - chapters[chapter].at - chapters[chapter].hold
        : 0;
      const card = inside
        ? smooth(-0.3, 0, local) * (1 - smooth(1.03, 1.27, local))
        : 0;
      const end = smooth(total - 1.05, total - 0.6, current);
      // Shifting the lens, not tilting it, keeps the piers upright.
      const lens = small
        ? -0.1 - 0.36 * Math.max(card, end)
        : -0.12 - 0.14 * card - 0.26 * end;
      shift += (lens - shift) * (still ? 1 : 1 - Math.exp(-dt * 5));
      camera.updateProjectionMatrix();
      camera.projectionMatrix.elements[9] = shift;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.updateMatrixWorld();
      below.position.set(
        camera.position.x,
        -camera.position.y,
        camera.position.z,
      );
      below.rotation.copy(camera.rotation);
      below.projectionMatrix.copy(camera.projectionMatrix);
      below.projectionMatrix.elements[9] = -shift;
      below.projectionMatrixInverse.copy(below.projectionMatrix).invert();
      below.updateMatrixWorld();
      water.uniforms.eye.value.copy(camera.position);

      const light = still ? 1 : smooth(0, 1, (now - opened) / 2400);
      for (const word of words) {
        const away = camera.position.z - word.z;
        const isTitle = word.title !== undefined;
        let opacity = word.opacity * smooth(1.2, word.near, away);
        if (isTitle) opacity *= small ? 0 : smooth(19, 11.5, away);
        if (word.far) opacity *= smooth(19.5, 12, away);
        if (word.opening) opacity *= light;
        word.shown = opacity;
        word.mesh.visible = opacity > 0.003;
        // A softer reflection keeps the text over the water readable.
        word.mesh.material.opacity = isTitle ? opacity * 0.34 : opacity;
      }
      openingLight.intensity = 26 * light;
      const near = works
        .map((work) => {
          work.group.visible = false;
          return { work, away: camera.position.z - work.group.position.z };
        })
        .filter(({ away }) => away > -2 && away < 46)
        .sort((a, b) => a.away - b.away);
      near.forEach(({ work }) => {
        work.group.visible = true;
      });
      lights.forEach((lamp, i) => {
        const lit = near[i];
        lamp.intensity = 0;
        if (!lit) return;
        lamp.color.copy(lit.work.color);
        lamp.position.copy(lit.work.at).addScaledVector(lit.work.facing, 1.5);
        lamp.intensity =
          150 * lit.work.power * smooth(-2, 2, lit.away) * (i === 4 ? 0.6 : 1);
      });

      water.surface.visible = false;
      renderer.setRenderTarget(water.target);
      renderer.render(scene, below);
      renderer.setRenderTarget(null);
      water.surface.visible = true;
      for (const word of words) word.mesh.material.opacity = word.shown;
      renderer.render(scene, camera);

      cards.forEach((element, i) => {
        show(element, i === chapter ? card : 0);
        if (i !== chapter) return;
        const label = element.firstElementChild;
        const word = words.find((entry) => entry.title === i);
        if (small || !word) {
          label.style.transform = '';
          return;
        }
        point.set(
          word.mesh.position.x - word.mesh.scale.x / 2 + 0.06,
          word.top + 0.16,
          word.z,
        );
        place(label, ' - 100%');
      });
      for (const { element, work } of tags) {
        const away = work ? camera.position.z - work.group.position.z : 0;
        const amount =
          away > 1.5 && away < 13
            ? smooth(2.6, 4.2, away) * smooth(9.6, 7.2, away)
            : 0;
        if (amount > 0.01) {
          point.set(
            work.at.x + (small ? 0 : -work.side * (work.width * 0.43 + 0.22)),
            small ? -0.02 : work.height * 0.32,
            work.at.z + (small ? 0 : 0.5),
          );
          place(element);
        }
        show(element, amount);
      }
      show(ending, end);
      show(intro, 1 - smooth(0.12, 0.5, current));
      const nowActive = inside && current < total - 1 ? chapter : -1;
      if (nowActive !== active) {
        active = nowActive;
        onCategory(active);
      }
    };
    root.dataset.ready = 'true';
    frameId = requestAnimationFrame(frame);
  }

  const stop = () => drift(false);
  root.addEventListener('wheel', stop, { passive: true, signal });
  root.addEventListener('touchmove', stop, { passive: true, signal });
  root.addEventListener(
    'keydown',
    (event) => {
      if (/^(Escape|Arrow|Page|Home|End)/.test(event.key)) stop();
    },
    { signal },
  );
  open().catch((error) => console.error('The hall could not open:', error));

  return {
    go,
    drift,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      stopListening.abort();
      delete root.dataset.ready;
      scene.traverse((object) => {
        object.geometry?.dispose();
        for (const material of [object.material].flat()) {
          material?.map?.dispose();
          material?.dispose();
        }
      });
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
    },
  };
}

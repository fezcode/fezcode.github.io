import * as THREE from 'three';
import { bend, clamp01, coverSize, ease, layOut, mix } from './dunesRoad';
import { startWalk } from './dunesWalk';
import {
  BAKE_FRAGMENT,
  FULL_VERTEX,
  GRIT_FRAGMENT,
  GRIT_VERTEX,
  LAYERS,
  SAND_FRAGMENT,
  SAND_VERTEX,
  SKY_FRAGMENT,
  SKY_VERTEX,
  SLAB_FRAGMENT,
  SLAB_VERTEX,
  WORD_FRAGMENT,
  WORD_VERTEX,
} from './dunesShaders';

const FACE = 'Anybody';
const WHITE = '#fff';
// One day in the desert: every category has its own hour. `el` is the height
// of the sun in degrees, `ink` the colour of words on the sand and
// `halo` the soft shade around them that keeps them readable.
const HOURS = [
  // Sunrise
  {
    zen: '#1b3fa0',
    hor: '#ff8a5c',
    sunCol: '#ff9a55',
    amb: '#5a62c8',
    sand: '#e08a50',
    el: 11,
    power: 3,
    night: 0,
    halo: '#4a0c0c',
    ink: WHITE,
  },
  // Noon
  {
    zen: '#0038b0',
    hor: '#5cb4f0',
    sunCol: '#ffe6b8',
    amb: '#4a90e0',
    sand: '#e2873a',
    el: 34,
    power: 2.1,
    night: 0,
    halo: '#ffdf98',
    ink: '#2a0f02',
  },
  // Afternoon on pink sand
  {
    zen: '#007f8c',
    hor: '#7fe0cc',
    sunCol: '#ffd9a8',
    amb: '#4fb0c0',
    sand: '#e8707c',
    el: 29,
    power: 2.4,
    night: 0,
    halo: '#ffc9c4',
    ink: '#2c0410',
  },
  // Red dusk
  {
    zen: '#3b1a5e',
    hor: '#ff5a36',
    sunCol: '#ff5a24',
    amb: '#7a3f9c',
    sand: '#cc4a30',
    el: 7,
    power: 2.9,
    night: 0.15,
    halo: '#52081a',
    ink: WHITE,
  },
  // Moonlight
  {
    zen: '#030a22',
    hor: '#1d3f7a',
    sunCol: '#a9c8ff',
    amb: '#1c3672',
    sand: '#7f93c4',
    el: 24,
    power: 1.15,
    night: 1,
    halo: '#010620',
    ink: WHITE,
  },
];
const COLOURS = ['zen', 'hor', 'sunCol', 'amb', 'sand'];

const FOV = 38;
const TAN = Math.tan((FOV * Math.PI) / 360);
const EYE = 1.7;
// Heights of the covers in metres.
const NOMINEE = 5.2;
const WINNER = 8.4;
const OPEN_Z = 28;
const GRAINS = 60000;

const isSmall = () => window.innerWidth <= 820;

/** The way of breaking a title into lines that fills a box best. */
function breakTitle(title, pen, wide, tall) {
  const words = title.split(' ');
  let best = null;
  const long = Math.min(words.length - 1, 11);
  for (let bits = 0; bits < 1 << long; bits += 1) {
    const lines = [words[0]];
    for (let i = 1; i < words.length; i += 1) {
      if (bits & (1 << (i - 1))) lines.push(words[i]);
      else lines[lines.length - 1] += ` ${words[i]}`;
    }
    const width = Math.max(...lines.map((l) => pen.measureText(l).width)) / 100;
    const size = Math.min(
      wide / width,
      tall / (0.7 + (lines.length - 1) * 0.8),
    );
    if (!best || size > best.size) best = { size, lines };
  }
  return best.lines;
}

/** White letters on nothing. `foot` is the part of the height below them. */
function paintLetters(title, wide, tall) {
  const size = 300;
  const pad = 14;
  const canvas = document.createElement('canvas');
  const pen = canvas.getContext('2d');
  pen.font = `900 100px ${FACE}`;
  const lines = breakTitle(title, pen, wide, tall);
  pen.font = `900 ${size}px ${FACE}`;
  const boxes = lines.map((line) => pen.measureText(line));
  const up = Math.max(size * 0.7, boxes[0].actualBoundingBoxAscent);
  const down = Math.max(0, boxes[boxes.length - 1].actualBoundingBoxDescent);
  canvas.width = Math.ceil(Math.max(...boxes.map((b) => b.width)) + pad * 2);
  canvas.height = Math.ceil(
    up + down + pad * 2 + (lines.length - 1) * size * 0.8,
  );
  pen.font = `900 ${size}px ${FACE}`;
  pen.fillStyle = '#fff';
  lines.forEach((line, i) =>
    pen.fillText(line, pad, pad + up + i * size * 0.8),
  );
  return { canvas, lines: lines.length, foot: (down + pad) / canvas.height };
}

function makeTexture(source) {
  const texture = new THREE.Texture(source);
  texture.anisotropy = 16;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Vertices in a fan around the reader: dense nearby, wide apart far off. */
function makeFan(rings, spokes) {
  const position = new Float32Array(rings * spokes * 3);
  const index = [];
  for (let r = 0; r < rings; r += 1) {
    for (let s = 0; s < spokes; s += 1) {
      const at = r * spokes + s;
      const angle = (s / (spokes - 1) - 0.5) * 2.9;
      position[at * 3] = Math.sin(angle);
      position[at * 3 + 1] = 0.6 * 1300 ** (r / (rings - 1)) - 0.55;
      position[at * 3 + 2] = -Math.cos(angle);
      if (r && s) {
        const up = at - spokes;
        index.push(up - 1, up, at, up - 1, at, at - 1);
      }
    }
  }
  const fan = new THREE.BufferGeometry();
  fan.setAttribute('position', new THREE.BufferAttribute(position, 3));
  fan.setIndex(index);
  return fan;
}

function sunAt(target, azimuth, elevation) {
  const a = (azimuth * Math.PI) / 180;
  const e = (elevation * Math.PI) / 180;
  return target.set(
    Math.sin(a) * Math.cos(e),
    Math.sin(e),
    -Math.cos(a) * Math.cos(e),
  );
}

/**
 * Draws the desert inside `root` (the awards scroller) and ties it to
 * scrolling. Throws when WebGL is unavailable.
 */
export function startDunes(root, options) {
  const { award, still, start, onStop, onLost } = options;
  const { categories } = award;
  const canvas = root.querySelector('canvas');
  const words = [...root.querySelectorAll('.aw-dunes-words')];
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.NoToneMapping;
  const walk = startWalk(root, root.querySelector('.aw-dunes-track'), {
    categories,
    still,
    start,
  });
  const { stops } = walk;
  const { places, end: endZ } = layOut(categories);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 3000);
  const hours = HOURS.map((hour) => ({
    ...hour,
    ...Object.fromEntries(
      COLOURS.map((name) => [name, new THREE.Color(hour[name])]),
    ),
  }));
  const hourOf = (category) => hours[category % hours.length];
  let ended = false;
  let frameId = 0;
  let width = 1;
  let height = 1;

  const many = (count, make) => ({
    value: Array.from({ length: count }, make),
  });
  const nowhere = () => new THREE.Vector4(0, -5, 9999, 0);
  const uniforms = {
    ...Object.fromEntries(
      COLOURS.map((name) => [name, { value: new THREE.Color() }]),
    ),
    baked: { value: null },
    sunDir: { value: new THREE.Vector3(0, 1, -1) },
    cam: { value: new THREE.Vector3() },
    unproject: { value: new THREE.Matrix4() },
    night: { value: 0 },
    power: { value: 1 },
    time: { value: still ? 20 : 0 },
    slabs: many(6, nowhere),
    heaps: many(4, () => new THREE.Vector4(0, 9999, 0, 1)),
    heapW: many(4, () => 0),
    word: { value: null },
    wordAt: { value: nowhere() },
    wordSize: { value: new THREE.Vector2(1, 1) },
    stir: { value: new THREE.Vector4() },
  };
  const material = (vertexShader, fragmentShader, own = {}, rest = {}) =>
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { ...uniforms, ...own },
      ...rest,
    });
  const add = (mesh) => {
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };

  // The shape of the dunes, worked out once.
  const baked = new THREE.WebGLRenderTarget(2048, 2048, {
    type: THREE.HalfFloatType,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter,
    generateMipmaps: true,
    depthBuffer: false,
  });
  uniforms.baked.value = baked.texture;
  const bake = () => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: FULL_VERTEX,
        fragmentShader: BAKE_FRAGMENT,
        depthTest: false,
      }),
    );
    mesh.frustumCulled = false;
    const only = new THREE.Scene().add(mesh);
    renderer.setRenderTarget(baked);
    renderer.render(only, camera);
    renderer.setRenderTarget(null);
    mesh.geometry.dispose();
    mesh.material.dispose();
  };

  const backdrop = add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      material(SKY_VERTEX, SKY_FRAGMENT, {}, { depthWrite: false }),
    ),
  );
  backdrop.renderOrder = -10;
  const light = isSmall();
  add(
    new THREE.Mesh(
      makeFan(light ? 260 : 420, light ? 260 : 620),
      material(SAND_VERTEX, SAND_FRAGMENT, {}, { side: THREE.DoubleSide }),
    ),
  );

  // Covers are mounted slabs; only their blank foot stands in the sand.
  const blank = makeTexture(document.createElement('canvas'));
  blank.image.width = 1;
  blank.image.height = 1;
  const makeSlab = (item, tall, spot) => {
    const mesh = add(
      new THREE.Mesh(
        undefined,
        material(SLAB_VERTEX, SLAB_FRAGMENT, {
          map: { value: blank },
          loaded: { value: 0 },
          pour: { value: 0 },
          box: { value: new THREE.Vector2() },
        }),
      ),
    );
    const slab = { ...spot, mesh, item, foot: tall * 0.075, up: 1 };
    slab.shape = (ratio) => {
      const [w, h] = coverSize(ratio, tall);
      const rim = tall * 0.018;
      const under = slab.foot + 1.2;
      const box = new THREE.BoxGeometry(w + rim * 2, h + rim + under, 0.22);
      box.translate(0, (h + rim - under) / 2, -0.11);
      mesh.geometry.dispose();
      mesh.geometry = box;
      mesh.material.uniforms.box.value.set(w, h);
      Object.assign(slab, {
        width: w + rim * 2,
        height: h,
        top: h + rim + slab.foot,
      });
    };
    // Until the picture is here, a poster is the best guess.
    slab.shape(0.67);
    return slab;
  };
  const rooms = categories.map(({ items }, i) => ({
    slabs: items.map((item, k) =>
      makeSlab(item, k ? NOMINEE : WINNER, places[i][k]),
    ),
  }));
  const row = categories.map(({ items }) =>
    makeSlab(items[0], 5.4, { x: 0, z: endZ, side: 0 }),
  );
  const slabs = [...rooms.flatMap((room) => room.slabs), ...row];

  const makeWord = (title, wide, tall) => {
    const { canvas: drawn, lines, foot } = paintLetters(title, wide, tall);
    const ratio = drawn.width / drawn.height;
    const h = Math.min(tall, wide / ratio);
    const w = h * ratio;
    const flat = new THREE.PlaneGeometry(w, h);
    flat.translate(w / 2, h / 2, 0);
    const map = makeTexture(drawn);
    const mesh = add(
      new THREE.InstancedMesh(
        flat,
        material(
          WORD_VERTEX,
          WORD_FRAGMENT,
          { map: { value: map }, deep: { value: (h * 0.09) / lines + 0.12 } },
          { alphaToCoverage: true },
        ),
        LAYERS,
      ),
    );
    mesh.visible = false;
    return { mesh, map, width: w, height: h, foot: foot * h };
  };

  const grit = (() => {
    const r = Float32Array.from({ length: GRAINS * 4 }, Math.random);
    const cloud = new THREE.BufferGeometry();
    cloud.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(GRAINS * 3), 3),
    );
    cloud.setAttribute('r', new THREE.BufferAttribute(r, 4));
    const points = add(
      new THREE.Points(
        cloud,
        material(
          GRIT_VERTEX,
          GRIT_FRAGMENT,
          {
            up: { value: 0 },
            px: { value: 1 },
            box: { value: new THREE.Vector2() },
            base: { value: new THREE.Vector3() },
          },
          { transparent: true, depthWrite: false },
        ),
      ),
    );
    points.renderOrder = 5;
    return points;
  })();

  // Pictures arrive in the order they are met. The graphics card gets them
  // one at a time and only between steps, so none of them interrupts a move.
  const pictures = new Map();
  const waiting = [];
  const fetchPicture = async (slab) => {
    const { art } = slab.item;
    if (!pictures.has(art)) {
      const image = new Image();
      image.src = art;
      pictures.set(
        art,
        image.decode().then(
          () => makeTexture(image),
          // A missing cover leaves a blank slab instead of stopping the page.
          () => null,
        ),
      );
    }
    const map = await pictures.get(art);
    if (map && !ended) waiting.push({ slab, map });
  };
  const hang = ({ slab, map }) => {
    slab.shape(map.image.naturalWidth / map.image.naturalHeight);
    renderer.initTexture(map);
    slab.mesh.material.uniforms.map.value = map;
    slab.mesh.material.uniforms.loaded.value = 1;
    if (slab.z === endZ) lineUp();
  };
  const fetchAll = async (first) => {
    const turn = rooms.map((_, i) => (first + i) % rooms.length);
    for (const i of turn) {
      // eslint-disable-next-line no-await-in-loop
      await Promise.all(rooms[i].slabs.map(fetchPicture));
    }
    await Promise.all(row.map(fetchPicture));
  };
  let rowWidth = 1;
  function lineUp() {
    const gap = 0.9;
    rowWidth = row.reduce((sum, slab) => sum + slab.width + gap, -gap);
    let x = bend(endZ) - rowWidth / 2;
    for (const slab of row) {
      slab.x = x + slab.width / 2;
      x += slab.width + gap;
    }
  }
  lineUp();

  let opening = null;

  /** Where the reader stands at a stop, and how the light falls there. */
  const poseOf = ({ type, category, k }) => {
    const small = isSmall();
    const across = TAN * (width / height);
    if (type === 'open') {
      return {
        ...hourOf(0),
        x: bend(OPEN_Z),
        y: 1.9,
        z: OPEN_Z + Math.max(30, opening.width / 1.76 / across),
        shift: -0.3,
        az: -21,
        el: 9,
      };
    }
    if (type === 'end') {
      return {
        ...hourOf(categories.length - 1),
        x: bend(endZ),
        y: EYE,
        z: endZ + rowWidth / 1.72 / across,
        shift: small ? 0.1 : -0.12,
        az: 14,
      };
    }
    const slab = rooms[category].slabs[k];
    const win = k === 0;
    const away = Math.max(
      slab.height / (2 * (small ? 0.5 : win ? 0.61 : 0.64) * TAN),
      slab.width / 2 / (small ? 0.84 : win ? 0.46 : 0.5) / across,
    );
    const half = away * across;
    // Left edge for a winner, one side or the other for a nominee.
    let aside = slab.side * 0.47;
    if (win) aside = slab.width / 2 / half - 0.9;
    const middle = (slab.foot + slab.height / 2 - EYE) / (away * TAN);
    return {
      ...hourOf(category),
      x: slab.x - (small ? 0 : aside * half),
      y: EYE,
      z: slab.z + away,
      shift: (small ? 0.27 : win ? 0.2 : 0.09) - middle,
      az: win ? -14 : -48,
    };
  };
  const NUMBERS = ['x', 'y', 'z', 'shift', 'az', 'el', 'power', 'night'];
  const pose = {};

  const pointer = { x: 0, y: 0 };
  const eased = { x: 0, y: 0 };
  const stopListening = new AbortController();
  const { signal } = stopListening;
  root.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch') return;
      pointer.x = event.clientX / width - 0.5;
      pointer.y = event.clientY / height - 0.5;
    },
    { signal },
  );
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      if (!ended) onLost();
    },
    { signal },
  );

  let detail = 1;
  const resize = () => {
    width = root.clientWidth || window.innerWidth;
    height = root.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * detail);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
  };
  resize();

  const RAISED = 0.3;
  const RISE = 0.46;
  let last = performance.now();
  let average = 8;
  let current = -1;
  let colours = '';

  const draw = (now) => {
    const elapsed = now - last;
    const dt = Math.min(0.05, elapsed / 1000);
    last = now;
    if (root.clientWidth !== width || root.clientHeight !== height) {
      resize();
      walk.resize();
    }
    // Slow graphics cards draw a little coarser, but never blurry.
    average += (Math.min(100, elapsed) - average) * 0.03;
    if (average > 34 && detail > 0.72) {
      detail *= 0.85;
      average = 16;
      resize();
    }
    if (waiting.length && !walk.walking) hang(waiting.shift());

    const { i, turn } = walk.advance(now, dt);
    const stop = stops[i];
    const next = stops[i + 1] || stop;
    if (i !== current) {
      current = i;
      onStop(stop, i);
    }
    const reveal = next !== stop && next.type === 'win';
    const from = poseOf(stop);
    const to = poseOf(next);
    const moved = reveal ? ease(turn / 0.62) : ease(turn);
    for (const name of NUMBERS) pose[name] = mix(from[name], to[name], moved);
    // Over the letters and the winner, not through them.
    if (stop.type === 'open') pose.y += Math.sin(Math.PI * moved) * 10;
    if (stop.type === 'win') pose.y += Math.sin(Math.PI * moved) * 11;
    // The sun passes behind the rising winner and comes out beside it.
    if (reveal) pose.az = mix(from.az, to.az, ease((turn - 0.25) / 0.75));
    if (!still) {
      uniforms.time.value += dt;
      eased.x += (pointer.x - eased.x) * (1 - Math.exp(-dt * 3));
      eased.y += (pointer.y - eased.y) * (1 - Math.exp(-dt * 3));
    }
    const time = uniforms.time.value;
    camera.position.set(
      pose.x + eased.x * 0.35,
      pose.y - eased.y * 0.12 + Math.sin(time * 0.5) * 0.012,
      pose.z,
    );
    camera.updateProjectionMatrix();
    // Shifting the lens, not tilting it, keeps the covers upright.
    camera.projectionMatrix.elements[9] = -pose.shift;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    uniforms.cam.value.copy(camera.position);
    uniforms.unproject.value
      .copy(camera.matrixWorld)
      .multiply(camera.projectionMatrixInverse);
    for (const name of COLOURS) {
      uniforms[name].value.lerpColors(from[name], to[name], moved);
    }
    uniforms.power.value = pose.power;
    uniforms.night.value = pose.night;
    sunAt(uniforms.sunDir.value, pose.az, pose.el);

    // Everything ahead of the current category is still under the sand.
    let here = stop.category;
    if (stop.type === 'end') here = rooms.length;
    const small = isSmall();
    rooms.forEach((room, c) => {
      const [winner, ...others] = room.slabs;
      const known = c < here || (c === here && stop.type === 'win');
      const rising = c === here && reveal;
      winner.up = known ? 1 : rising ? clamp01((turn - RAISED) / RISE) : 0;
      winner.mesh.material.uniforms.pour.value = rising
        ? 0.74 * (1 - ease((turn - 0.36) / 0.56))
        : 0;
      let seen = c <= Math.max(0, here) ? 1 : 0;
      if (c === here + 1 && stop.type === 'win') seen = ease((turn - 0.2) * 2);
      others.forEach((slab) => (slab.up = seen));

      const { word } = room;
      const title = known ? 1 : rising ? ease((turn - 0.62) / 0.3) : 0;
      word.mesh.visible = title > 0 && c === here && !small;
      if (!word.mesh.visible) return;
      const left = winner.x + winner.width / 2 + 0.75;
      const view = poseOf({ type: 'win', category: c, k: 0 });
      const half = (view.z - winner.z) * TAN * (width / height);
      const size = Math.min(
        1.25,
        (view.x + half * 0.92 - left) / word.width,
        5.6 / word.height,
      );
      word.mesh.scale.setScalar(size);
      word.mesh.position.set(
        left,
        0.12 - (word.foot + (1 - title) * (word.height + 0.4)) * size,
        winner.z + 0.4,
      );
    });
    // A category with no other nominees goes straight to its winner.
    const closing =
      stop.type === 'end'
        ? 1
        : next.type === 'end'
          ? ease(turn * 1.6 - 0.4)
          : 0;
    row.forEach((slab) => (slab.up = closing));
    opening.mesh.visible = camera.position.z > OPEN_Z;

    for (const slab of slabs) {
      const { mesh, up, top, foot } = slab;
      const shake = up > 0 && up < 1 && slab.side && !still;
      mesh.visible = up > 0 && slab.z < camera.position.z;
      mesh.position.set(
        slab.x,
        foot -
          (1 - ease(up)) * (top + 0.5) +
          (shake ? Math.sin(time * 70) * 0.006 : 0),
        slab.z,
      );
    }
    // Only what is close by throws a shadow or heaps up the sand.
    const near = slabs
      .filter((slab) => slab.up > 0 && slab.z < camera.position.z + 14)
      .sort(
        (a, b) =>
          Math.abs(a.z - camera.position.z + 10) -
          Math.abs(b.z - camera.position.z + 10),
      );
    uniforms.slabs.value.forEach((place, k) => {
      const slab = near[k];
      if (!slab) place.set(0, -5, 9999, 0);
      else {
        const top = slab.mesh.position.y + slab.height;
        place.set(slab.x, top, slab.z, slab.width / 2);
      }
    });
    uniforms.heaps.value.forEach((heap, k) => {
      const slab = near[k];
      if (!slab) {
        heap.set(0, 9999, 0, 1);
        return;
      }
      const winner =
        slab.height > NOMINEE + 0.3 ||
        slab.mesh.material.uniforms.pour.value > 0;
      const swell = winner ? Math.sin(Math.PI * clamp01(slab.up * 1.1)) : 0;
      heap.set(
        slab.x,
        slab.z,
        0.2 * Math.min(1, slab.up * 4) + swell * 0.9,
        0.7 + swell * 5,
      );
      uniforms.heapW.value[k] = slab.width / 2 - 0.2;
    });
    const word = opening.mesh.visible ? opening : rooms[here]?.word;
    if (word?.mesh.visible) {
      const { x, y, z } = word.mesh.position;
      const size = word.mesh.scale.x;
      uniforms.word.value = word.map;
      uniforms.wordAt.value.set(x, y, z, 1);
      uniforms.wordSize.value.set(word.width * size, word.height * size);
    } else uniforms.wordAt.value.set(0, 0, 9999, 1);

    grit.visible = reveal && turn > RAISED && !still;
    if (reveal) {
      const [winner] = rooms[next.category].slabs;
      const own = grit.material.uniforms;
      own.up.value = Math.min(1.6, (turn - RAISED) / RISE);
      own.box.value.set(winner.width, winner.top);
      own.base.value.set(winner.x, 0, winner.z);
      own.px.value = canvas.height / (2 * TAN);
      const stirred = Math.sin(Math.PI * clamp01((turn - 0.18) / 0.75));
      uniforms.stir.value.set(winner.x + 1, winner.z + 1, stirred, 0);
    } else uniforms.stir.value.z = 0;
    renderer.render(scene, camera);

    const hour = moved < 0.5 ? from : to;
    if (hour.ink + hour.halo !== colours) {
      colours = hour.ink + hour.halo;
      root.style.setProperty('--ink', hour.ink);
      root.style.setProperty('--halo', hour.halo);
    }
    root.classList.toggle('is-revealing', reveal && turn > 0.02);
    words.forEach((element, k) => {
      let shown = 0;
      if (k === i) shown = 1 - clamp01(turn * 3.2);
      // The next words are drawn unseen, so they appear without a stutter.
      else if (k === i + 1) shown = Math.max(0.002, (turn - 0.7) * 3.4);
      element.style.opacity = Math.min(1, shown);
      element.style.visibility = shown ? 'visible' : 'hidden';
      element.inert = shown < 0.5;
    });
  };

  const frame = (now) => {
    frameId = requestAnimationFrame(frame);
    draw(now);
  };

  async function open() {
    const titles = categories.map(({ items }) => items[0].title).join('');
    await document.fonts
      ?.load(`900 100px ${FACE}`, `${titles}${award.year}`)
      .catch(() => {});
    if (ended) return;
    opening = makeWord(String(award.year), 30, 8);
    opening.mesh.position.set(
      bend(OPEN_Z) - opening.width / 2,
      -opening.foot,
      OPEN_Z,
    );
    rooms.forEach((room, i) => {
      room.word = makeWord(categories[i].items[0].title, 10.6, 5.4);
      renderer.initTexture(room.word.map);
    });
    uniforms.word.value = opening.map;
    // Compiled in the background, so the page stays alive meanwhile.
    await renderer.compileAsync(scene, camera);
    if (ended) return;
    bake();
    fetchAll(Math.max(0, start?.category ?? 0));
    last = performance.now();
    draw(last);
    canvas.classList.add('is-ready');
    frameId = requestAnimationFrame(frame);
  }
  open().catch((error) => {
    console.error('The dunes could not be drawn:', error);
    if (!ended) onLost();
  });

  return {
    go: walk.go,
    show: walk.show,
    step: walk.step,
    dispose() {
      ended = true;
      cancelAnimationFrame(frameId);
      stopListening.abort();
      walk.dispose();
      scene.traverse((object) => {
        object.geometry?.dispose();
        object.material?.uniforms?.map?.value?.dispose();
        object.material?.dispose();
      });
      baked.dispose();
      renderer.dispose();
    },
  };
}

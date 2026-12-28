// Shared by the three places (Dunes, Meadow, Nave): three.js, covers and
// letters as objects, and a camera that travels between poses.
// Bundle: npx esbuild source/world.js --bundle --minify --format=iife --outfile=assets/world.js
import * as T from 'three';

const { clamp, ease } = KIT;
const mix = (a, b, t) => a + (b - a) * t;
const lin = (hex) => new T.Color(hex);
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

function texture(source, srgb = true) {
  const t = new T.Texture(source);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 16;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Letters as a white-on-nothing texture; the canvas ends at their feet. */
function letters(lines, font, { size = 300, lead = 0.8, cap = 0.72, pad = 14, track = 0 } = {}) {
  const [, m] = canvasOf(8, 8);
  m.font = font(size); m.letterSpacing = `${track * size}px`;
  const boxes = lines.map((l) => m.measureText(l));
  const width = Math.max(...boxes.map((b) => b.width));
  const up = Math.max(cap * size, boxes[0].actualBoundingBoxAscent), down = Math.max(0, boxes.at(-1).actualBoundingBoxDescent);
  const [c, x] = canvasOf(Math.ceil(width + pad * 2), Math.ceil(up + pad * 2 + down + (lines.length - 1) * size * lead));
  x.font = font(size); x.letterSpacing = `${track * size}px`; x.fillStyle = '#fff';
  lines.forEach((l, i) => x.fillText(l, pad, pad + up + i * size * lead));
  return { tex: texture(c, false), ratio: c.width / c.height, foot: (down + pad) / c.height };
}
/** The way of breaking a title that fills a box best. */
function breakTitle(title, font, w, h, opts = {}) {
  const words = title.split(' '), n = words.length, [, m] = canvasOf(8, 8), lead = opts.lead ?? 0.8, cap = opts.cap ?? 0.72;
  m.font = font(100); m.letterSpacing = `${(opts.track || 0) * 100}px`;
  let best = null;
  for (let bits = 0; bits < 1 << (n - 1); bits++) {
    const lines = [words[0]];
    for (let i = 1; i < n; i++) if (bits & (1 << (i - 1))) lines.push(words[i]); else lines[lines.length - 1] += ` ${words[i]}`;
    const wide = Math.max(...lines.map((l) => m.measureText(l).width)) / 100, tall = cap + (lines.length - 1) * lead;
    const size = Math.min(w / wide, h / tall);
    if (!best || size > best.size) best = { size, lines };
  }
  return best.lines;
}

/** A renderer on canvas#c. frame(dt, time) is called with the camera ready. */
function stage(frame, { fog } = {}) {
  const renderer = new T.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NoToneMapping;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(38, 1, 0.1, 3000);
  const mouse = { x: 0, y: 0 }, aim = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { aim.x = e.clientX / innerWidth - 0.5; aim.y = e.clientY / innerHeight - 0.5; });
  const size = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
  };
  addEventListener('resize', size); size();
  const place = (p) => {
    camera.fov = p.fov; camera.position.set(p.x, p.y, p.z); camera.rotation.set(p.pitch || 0, p.yaw || 0, 0, 'YXZ');
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = -(p.sx || 0);
    camera.projectionMatrix.elements[9] = -(p.sy || 0);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  };
  return { renderer, scene, camera, place, mouse, start() {
    KIT.run((dt, time) => {
      for (const k of 'xy') mouse[k] += (aim[k] - mouse[k]) * (1 - Math.exp(-dt * 3));
      frame(dt, time);
    });
  } };
}
const blend = (a, b, t) => { const o = {}; for (const k of Object.keys(a)) o[k] = typeof a[k] === 'number' ? mix(a[k], b[k], t) : a[k]?.isColor || a[k]?.isVector3 ? a[k].clone().lerp(b[k], t) : t < 0.5 ? a[k] : b[k]; return o; };

const full = (fragment, uniforms) => {
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec3 ray;uniform mat4 unproject;void main(){vec4 q=unproject*vec4(position.xy,1.,1.);ray=q.xyz/q.w-cameraPosition;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: fragment }));
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  return mesh;
};
const NOISE = `
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=noise(p)*a;p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s;}
vec3 film(vec3 c){return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}`;
window.W = { T, mix, lin, clamp, ease, texture, letters, breakTitle, stage, blend, full, NOISE, canvasOf };

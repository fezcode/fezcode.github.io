// GLSL of the desert. The ground is one height function, `land`, that the
// vertices, the shading and the shadows all share.

export const NOISE = `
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
float fbm(vec2 p) {
  float s = 0., a = .5;
  for (int i = 0; i < 5; i++) {
    s += noise(p) * a;
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.;
    a *= .5;
  }
  return s;
}
vec3 film(vec3 c) {
  return clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.);
}
vec3 srgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055,
             step(.0031308, c));
}
`;
const DITHER = `
float dither() { return (hash(gl_FragCoord.xy) - .5) / 200.; }`;

const SKY = `
uniform vec3 zen, hor, sunCol, sunDir;
uniform float night, time, power;
vec3 sky(vec3 d, float detail) {
  float y = max(d.y, 0.), s = max(dot(d, sunDir), 0.);
  vec3 c = mix(hor, zen, 1. - exp(-y * 4.2));
  c += sunCol * (pow(s, 6.) * .16 + pow(s, 60.) * .35) * mix(1., .35, night);
  c = mix(c, hor * 1.06, exp(-y * 22.) * .6);
  if (detail > .5) {
    vec2 q = d.xz / (d.y + .12);
    float w = fbm(q * vec2(.55, 1.9) + vec2(time * .006, 0.));
    float wisps = smoothstep(.5, .95, w) * smoothstep(.02, .3, d.y);
    c = mix(c, c + sunCol * .32 + hor * .12, wisps * mix(.8, .12, night));
    float disk = smoothstep(.99955, .9997, dot(d, sunDir));
    c += sunCol * (disk * mix(9., 3.4, night) + pow(s, 900.) * 1.6);
    if (night > .02) {
      vec2 g = vec2(atan(d.x, -d.z), d.y) * 160., i = floor(g);
      vec2 f = fract(g) - .5 - (vec2(hash(i + 3.), hash(i + 9.)) - .5) * .6;
      float h = hash(i), twinkle = .7 + .3 * sin(time * (1. + h * 3.) + h * 40.);
      c += vec3(.8, .9, 1.) * night * twinkle * step(.962, h)
        * (1. - smoothstep(0., .2, length(f))) * 1.5 * fract(h * 317.)
        * smoothstep(.02, .2, d.y);
    }
  }
  return c;
}`;

const LAND = `
uniform sampler2D baked;
uniform vec3 cam;
uniform vec4 heaps[4];
uniform float heapW[4];
float dune(vec2 p) {
  float away = abs(p.x - 24. * sin(p.y * .0185));
  float open = smoothstep(12., 60., away);
  // Far off, where a pixel covers metres, a smoother height is read.
  float level = max(0., log2(distance(p, cam.xz) * .045));
  return textureLod(baked, p / 200., level).r
    * mix(.016, 1., open * open * (3. - 2. * open))
    + pow(max(away - 60., 0.) * .02, 1.3);
}
float land(vec2 p) {
  float h = dune(p);
  for (int i = 0; i < 4; i++) {
    vec2 d = p - heaps[i].xy;
    d.x = max(abs(d.x) - heapW[i], 0.);
    h += heaps[i].z * exp(-dot(d, d) / heaps[i].w);
  }
  return h;
}`;

export const FULL_VERTEX = `
varying vec2 at;
void main() {
  at = uv;
  gl_Position = vec4(position.xy, 1., 1.);
}`;

export const SKY_VERTEX = `
varying vec3 ray;
uniform mat4 unproject;
void main() {
  vec4 q = unproject * vec4(position.xy, 1., 1.);
  ray = q.xyz / q.w - cameraPosition;
  gl_Position = vec4(position.xy, 1., 1.);
}`;
export const SKY_FRAGMENT = `
varying vec3 ray;
${NOISE}${DITHER}${SKY}
void main() {
  gl_FragColor = vec4(srgb(film(sky(normalize(ray), 1.))) + dither(), 1.);
}`;

// Drawn once into a tile that repeats every 200 metres: long dunes with a
// gentle side, a sharp crest and a steep side, and smaller ones across them.
export const BAKE_FRAGMENT = `
varying vec2 at;
${NOISE}
float cell(vec2 p, float n) { return hash(mod(p, n) + n * 3.7); }
float tiled(vec2 p, float n) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(cell(i, n), cell(i + vec2(1, 0), n), f.x),
             mix(cell(i + vec2(0, 1), n), cell(i + 1., n), f.x), f.y);
}
float ridge(float s) {
  s = fract(s);
  return s < .72 ? smoothstep(0., 1., s / 1.44) * 2.
                 : pow(1. - (s - .72) / .28, 1.35);
}
void main() {
  float bend1 = tiled(at * 4., 4.) * 1.1 + tiled(at * 9. + .3, 9.) * .34;
  float bend2 = tiled(at * 7. + .5, 7.) * .9 + tiled(at * 15., 15.) * .25;
  float big = tiled(at * 3. + .7, 3.);
  float h = ridge(dot(at, vec2(2., 4.)) + bend1) * (5. + 13. * big)
    + ridge(dot(at, vec2(5., 7.)) + bend2) * (1.2 + 2.4 * tiled(at * 5., 5.))
    + big * 5.;
  gl_FragColor = vec4(h, 0., 0., 1.);
}`;

export const SAND_VERTEX = `
varying vec3 at;
${LAND}
void main() {
  vec2 p = cam.xz + position.xz * position.y;
  at = vec3(p.x, land(p), p.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
}`;
export const SAND_FRAGMENT = `
varying vec3 at;
uniform vec3 amb, sand;
uniform vec4 slabs[6], wordAt, stir;
uniform sampler2D word;
uniform vec2 wordSize;
${NOISE}${DITHER}${LAND}${SKY}
// Light that gets past the covers and the letters standing in the sand.
float standing(vec3 p) {
  float lit = 1.;
  for (int i = 0; i < 6; i++) {
    float t = (slabs[i].z - p.z) / sunDir.z;
    if (t < 0. || t > 120.) continue;
    vec2 q = p.xy + sunDir.xy * t;
    float soft = .015 + t * .013;
    float x = 1. - smoothstep(-soft, soft, abs(q.x - slabs[i].x) - slabs[i].w);
    float y = 1. - smoothstep(-soft, soft, q.y - slabs[i].y);
    lit = min(lit, 1. - x * y);
  }
  float t = (wordAt.z - p.z) / sunDir.z;
  if (t > 0. && t < 120.) {
    vec2 q = (p.xy + sunDir.xy * t - wordAt.xy) / wordSize;
    if (q.x > 0. && q.x < 1. && q.y < 1. && q.y > -.4) {
      float level = log2(1. + t * .16) * 1.35;
      lit *= 1. - textureLod(word, vec2(q.x, max(q.y, 0.)), level).a;
    }
  }
  return lit;
}
void main() {
  vec3 v = at - cam;
  float away = length(v);
  v /= away;
  vec2 p = at.xz;
  float e = .12 + away * .004, h = land(p);
  vec2 slope = vec2(land(p + vec2(e, 0.)) - h, land(p + vec2(0., e)) - h) / e;

  // Wind ripples, finer up close and gone where they would shimmer.
  vec2 wind = normalize(vec2(.86, .5));
  float a = dot(p, wind) * 30. + noise(p * .35) * 12. + noise(p * 1.3) * 3.6;
  float b = dot(p, normalize(vec2(.95, .3))) * 5.2 + noise(p * .21) * 6.;
  float fine = (cos(a) + .35 * cos(a * 2. + 1.))
    * (1. - smoothstep(.7, 2.4, fwidth(a)));
  float broad = cos(b) * (1. - smoothstep(.7, 2.4, fwidth(b)));
  slope += wind * (fine * .17 + broad * .07)
    * (1. - smoothstep(.34, .62, length(slope)));
  vec2 speck = floor(p * 260.);
  slope += (vec2(hash(speck), hash(speck + 7.)) - .5) * .34
    * (1. - smoothstep(3., 16., away));
  vec3 n = normalize(vec3(-slope.x, 1., -slope.y));

  // Shadows of the dunes on each other.
  float t = .35, clear = 1.;
  for (int i = 0; i < 18; i++) {
    vec3 q = at + sunDir * t;
    clear = min(clear, .5 + (q.y - dune(q.xz)) / (t * .035 + .02));
    if (clear < 0. || q.y > 34.) break;
    t *= 1.34;
  }
  float shade = standing(at) * clamp(clear, 0., 1.);

  // Sand glows when one looks along it towards the sun.
  float glow = pow(max(dot(v, sunDir), 0.), 4.)
    * pow(1. - max(dot(n, -v), 0.), 3.);
  vec3 skylight = mix(hor * .45, amb, .5 + .5 * n.y) * .62;
  float grain = .9 + .2 * noise(p * 7.) * noise(p * .6 + 3.)
    + .1 * (hash(floor(p * 190.)) - .5) * (1. - smoothstep(4., 22., away));
  vec3 c = sand * grain * (
    sunCol * power * (max(dot(n, sunDir), 0.) + glow * .8) * shade
    + skylight + sand * sunCol * .12 * power * (1. - n.y * .5));

  // Loose sand hissing over the surface, more of it where something rises.
  float along = dot(p, wind), across = dot(p, vec2(-wind.y, wind.x));
  float s = noise(vec2(along * .55 - time * 3.4,
                       across * 3.1 + noise(p * .3) * 3.));
  float drift = smoothstep(.62, .95, s)
    * smoothstep(.35, .75, noise(p * .09 - time * .16))
    * (1. - smoothstep(60., 160., away));
  vec2 d = p - stir.xy;
  drift += exp(-dot(d, d) / 60.) * stir.z * .8
    * smoothstep(.35, .8, noise(p * 2.2 + vec2(time * 5., time * 2.)));
  vec3 blown = (sunCol * power * .36 * mix(.25, 1., shade) + skylight)
    * mix(sand, vec3(1.), .25);
  c = mix(c, blown, clamp(drift, 0., 1.) * .3);
  if (away < 18.) {
    float glint = hash(floor(p * 150.) + floor(v.xy * 40.));
    c += sunCol * power * shade * step(.9985, glint) * (1. - away / 18.) * 1.4;
  }
  float haze = 1. - exp(-pow(away * .0042, 1.35));
  c = mix(c, sky(normalize(vec3(v.x, max(v.y, .015), v.z)), 0.), haze);
  gl_FragColor = vec4(srgb(film(c)) + dither(), 1.);
}`;

export const SLAB_VERTEX = `
varying vec3 nor;
varying vec2 q;
void main() {
  nor = normal;
  q = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;
// The cover itself is shown exactly as it is. While a winner rises, sand
// runs down over it: `pour` says how much.
export const SLAB_FRAGMENT = `
varying vec3 nor;
varying vec2 q;
uniform sampler2D map;
uniform vec2 box;
uniform vec3 amb, sand;
uniform float pour, loaded;
${NOISE}${SKY}
void main() {
  vec2 u = q / box + vec2(.5, 0.);
  float x = q.x * 1.7, fall = q.y * .9 + time * 7.;
  float run = noise(vec2(x * 1.3, fall * .35)) * .5
    + noise(vec2(x * 5. + sin(q.y * 1.4) * .4, fall * .9)) * .32
    + noise(vec2(x * 22., fall * 2.2)) * .18;
  float over = pour > 0.
    ? smoothstep(1.02 - pour, 1.16 - pour, run + .3 * (1. - u.y) * pour) : 0.;
  vec3 grit = film(sand * (.45 + 1.1 * run)
    * (.8 + .35 * hash(floor(q * 90. + vec2(0., time * 60.))))
    * (sunCol * power * .34 + amb * .55));
  bool face = nor.z > .5 && u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.;
  if (face && loaded > .5) {
    vec3 art = texture2D(map, u).rgb;
    gl_FragColor = vec4(mix(art, srgb(grit), over * .96), 1.);
    return;
  }
  vec3 c = vec3(.9, .88, .84) * (sunCol * power * max(dot(nor, sunDir), 0.)
    + mix(hor, amb, .5) * .55 + .05);
  gl_FragColor = vec4(srgb(mix(film(c), grit, over)), 1.);
}`;

// Letters are one flat shape stacked into a solid.
export const LAYERS = 26;
export const WORD_VERTEX = `
varying vec2 u;
varying float k;
varying float up;
uniform float deep;
void main() {
  u = uv;
  k = float(gl_InstanceID) / ${LAYERS - 1}.;
  vec4 w = modelMatrix * vec4(position + vec3(0., 0., (k - 1.) * deep), 1.);
  up = w.y;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const WORD_FRAGMENT = `
varying vec2 u;
varying float k;
varying float up;
uniform sampler2D map;
uniform vec3 amb;
${NOISE}${SKY}
void main() {
  float a = texture2D(map, u).a;
  a = clamp((a - .5) / max(fwidth(a), 1e-4) + .5, 0., 1.);
  if (a < .02) discard;
  vec3 front = mix(vec3(1.), sunCol, .12) * (1.15 + .25 * night)
    - exp(-max(up, 0.) * 1.6) * vec3(.10, .16, .22);
  vec3 side = .9 * (sunCol * power * .42 * max(sunDir.y, .2)
    + mix(hor, amb, .6) * .34);
  gl_FragColor = vec4(srgb(film(k > .99 ? front * 1.7 : side)), a);
}`;

// Sand pouring off the winner. Each grain leaves at its own moment of the
// rise, so the whole thing can also be played backwards.
export const GRIT_VERTEX = `
attribute vec4 r;
uniform float up, px;
uniform vec2 box;
uniform vec3 base;
varying float a;
${NOISE}
void main() {
  float born = r.x * 1.02, age = (up - born) * 3.3, life = .5 + r.y * 1.1;
  float risen = clamp(born, 0., 1.);
  float top = risen * risen * (3. - 2. * risen) * box.y;
  float x = (r.z - .5) * box.x, run = noise(vec2(x * 2.3, 3.));
  vec3 p = base + vec3(x + (run - .5) * .5,
                       mix(top, top * r.w, step(.8, r.y)),
                       .06 + .2 * hash(r.xy));
  p += vec3(age * (.4 + 1.2 * r.w), .3 * age - 2.9 * age * age,
            age * (.35 + r.w * .9));
  a = step(0., age) * (1. - smoothstep(life * .35, life, age))
    * step(-.15, p.y) * step(.01, up) * (.35 + .65 * run);
  vec4 q = viewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * q;
  gl_PointSize = clamp((.013 + .026 * r.w * r.w) * px / -q.z, 1., 9.);
  if (a < .01) gl_Position = vec4(2.);
}`;
export const GRIT_FRAGMENT = `
varying float a;
uniform vec3 amb, sand;
${NOISE}${SKY}
void main() {
  vec3 c = sand * (sunCol * power * .4 + amb * .5);
  float d = length(gl_PointCoord - .5);
  gl_FragColor = vec4(srgb(film(c)), a * (1. - smoothstep(.15, .5, d)));
}`;

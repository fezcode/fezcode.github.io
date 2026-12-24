// Lights the city like a physical model.
//
// The rectangles are stamped into two small textures, eight texels a cell: one
// of plain colour, one of height, material and a random id per box. A shader
// then works out relief, sun, shade, gloss, grout, cracks and dirt for exactly
// the pixels on screen, so zooming in finds more surface instead of blur.

const TEXELS = 8;

export const LIGHTS = [
  { value: 'morning', label: 'Morning' },
  { value: 'noon', label: 'Noon' },
  { value: 'dusk', label: 'Dusk' },
];
// slope: how fast a shadow falls, in cells of height per cell of ground.
const SUNS = {
  morning: { slope: 1.35, sun: [1.0, 0.9, 0.72], sky: [0.5, 0.57, 0.68] },
  noon: { slope: 2.6, sun: [1.0, 0.97, 0.9], sky: [0.5, 0.54, 0.6] },
  dusk: { slope: 0.8, sun: [1.12, 0.66, 0.36], sky: [0.42, 0.42, 0.66] },
};

const VERTEX = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D colorMap;
uniform sampler2D dataMap;
uniform vec2 cells;      // size of the map
uniform vec2 origin;     // cell at the top left of the picture
uniform vec2 picture;    // size of the picture in pixels
uniform float pixel;     // cells per pixel
uniform vec2 focus;
uniform float reveal;    // how far the building work has reached
uniform float dirt;
uniform float slope;
uniform vec3 sunColor;
uniform vec3 skyColor;
uniform vec3 dust;
uniform vec3 paper;
uniform vec3 ink;
uniform int samples;
uniform bool lit;
out vec4 result;

float hash(ivec2 p) {
  uvec2 q = uvec2(p) * uvec2(1597334673u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334673u;
  n ^= n >> 15;
  return float(n * 2246822519u >> 8) / 16777216.0;
}
float hash(vec2 p) { return hash(ivec2(floor(p))); }
float noise(vec2 p) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + ivec2(1, 0)), f.x),
    mix(hash(i + ivec2(0, 1)), hash(i + ivec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0;
  float size = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += noise(p) * size;
    p = p * 2.03 + 17.3;
    size *= 0.5;
  }
  return sum / 0.9375;
}
// Slope of a noise field, for tilting the surface.
vec2 lean(vec2 p) {
  float e = 0.35;
  float h = noise(p);
  return vec2(noise(p + vec2(e, 0.0)) - h, noise(p + vec2(0.0, e)) - h) / e;
}

vec4 boxAt(vec2 p) {
  return texture(dataMap, clamp(p, vec2(0.01), cells - 0.01) / cells) * 255.0;
}
float heightAt(vec2 p) { return boxAt(p).r / 32.0 - 1.0; }

// A grid of tiles. xy: a random pair per tile; z: 1 on the face, 0 in the
// joint; zw of the lean come back through 'tilt' as a rounded edge.
vec3 tile(vec2 p, vec2 size, float joint, float shift, out vec2 tilt) {
  vec2 q = p / size;
  q.x += shift * mod(floor(q.y), 2.0);
  vec2 id = floor(q);
  vec2 f = (fract(q) - 0.5) * size;
  vec2 room = size * 0.5 - abs(f);
  float soft = max(pixel * 0.7, 0.008);
  float face = smoothstep(joint - soft, joint + soft, min(room.x, room.y));
  vec2 edge = 1.0 - smoothstep(vec2(joint), vec2(joint + 0.045), room);
  tilt = sign(f) * edge;
  return vec3(hash(id + 31.0), hash(id * 1.7 + 113.0), face);
}

struct Surface {
  vec3 color;
  vec2 tilt;
  float rough;
  float metal;
  float open; // 1 where dirt can settle
};

vec3 shift(vec3 color, float amount) {
  // Brighter keeps its hue; only a little of it turns to white.
  return amount > 0.0
    ? mix(min(color * (1.0 + amount * 1.1), vec3(1.0)), vec3(1.0), amount * 0.1)
    : color * (1.0 + amount);
}

Surface surfaceOf(int kind, vec2 p, vec3 color, float id, float blend) {
  Surface s = Surface(color, vec2(0.0), 0.85, 0.0, 1.0);
  float wide = fbm(p * 0.45 + id * 7.0);
  float fine = noise(p * 21.0);
  // Far away, texture finer than a pixel is left out rather than shimmering.
  if (kind == 0) {
    // Trodden earth: pale tracks, damp patches, gravel.
    float patches = fbm(p * 0.7);
    s.color *= 0.74 + 0.5 * patches;
    s.color = mix(s.color, s.color * vec3(0.8, 0.72, 0.6), smoothstep(0.55, 0.75, fbm(p * 1.9 + 40.0)) * 0.6);
    float stone = hash(p * 9.0);
    float grit = step(0.93, stone) * blend;
    s.color = mix(s.color, s.color * (0.55 + hash(p * 9.0 + 7.0)), grit);
    s.color *= 1.0 + (fine - 0.5) * 0.28 * blend;
    s.tilt = lean(p * 5.0) * 0.22 + lean(p * 17.0) * 0.16 * blend;
    s.rough = 0.95;
  } else if (kind == 1) {
    // Limewash over brick: brush marks, rain streaks, cracks, bare patches.
    s.color *= 0.84 + 0.32 * wide;
    s.color *= 1.0 + (noise(vec2(p.x * 26.0, p.y * 5.0)) - 0.5) * 0.16 * blend;
    float streak = smoothstep(0.55, 0.9, noise(vec2(p.x * 6.0, p.y * 0.8 + id * 9.0)));
    s.color *= 1.0 - streak * 0.26 * dirt;
    s.tilt = lean(p * 7.0) * 0.12;
    float peel = smoothstep(0.62, 0.65, fbm(p * 1.5 + id * 31.0) + dirt * 0.06 - 0.03);
    vec2 bt;
    vec3 brick = tile(p, vec2(0.34, 0.15), 0.014, 0.5, bt);
    vec3 clay = mix(vec3(0.42, 0.33, 0.25), vec3(0.5, 0.2, 0.11) * (0.7 + brick.x * 0.7), brick.z);
    s.color = mix(s.color, clay, peel * dirt);
    s.tilt = mix(s.tilt, bt * 0.6, peel * dirt);
    float crack = 1.0 - smoothstep(0.0, 0.018, abs(fbm(p * 1.1 + id * 17.0) - 0.47));
    s.color *= 1.0 - crack * 0.5 * dirt * blend;
    s.rough = 0.9;
  } else if (kind == 2) {
    // Barrel tiles: every one fired a little differently, some slipped.
    vec2 t;
    vec3 k = tile(p, vec2(0.25, 0.25), 0.012, 0.5, t);
    s.color = shift(s.color, (k.x - 0.55) * 0.55);
    s.color = mix(s.color, s.color.brg * 0.8 + s.color * 0.3, step(0.94, k.y) * 0.35);
    s.color *= mix(0.42, 1.0, k.z);
    s.color *= 0.86 + 0.26 * fine * blend + 0.13 * (1.0 - blend);
    s.tilt = t * 0.75 + (vec2(k.x, k.y) - 0.5) * 0.3 + lean(p * 15.0) * 0.12 * blend;
    float moss = smoothstep(0.56, 0.74, fbm(p * 1.3 + 90.0)) * smoothstep(0.3, 0.7, noise(p * 11.0));
    s.color = mix(s.color, vec3(0.12, 0.17, 0.05), moss * 0.6 * dirt);
    s.rough = 0.78;
  } else if (kind == 3) {
    // Zellige: hand-cut glazed chips, none of them quite level or alike.
    vec2 t;
    vec3 k = tile(p, vec2(0.25), 0.011, 0.0, t);
    s.color = shift(s.color, (k.x - 0.5) * 0.5);
    s.color = mix(s.color, s.color.gbr, max(k.y - 0.6, 0.0) * 0.16);
    s.color *= 0.9 + 0.22 * noise(p * 6.0 + k.xy * 40.0);
    float chip = step(0.965 - dirt * 0.03, k.y) * smoothstep(0.4, 0.55, noise(p * 9.0 + 3.0));
    vec3 biscuit = vec3(0.5, 0.33, 0.2) * (0.7 + fine * 0.5);
    s.color = mix(s.color, biscuit, chip * dirt);
    vec3 grout = mix(vec3(0.5, 0.45, 0.37), vec3(0.17, 0.13, 0.1), dirt * 0.8);
    // From afar the joints would only grey the glaze.
    s.color = mix(grout, s.color, mix(0.93, k.z, blend));
    s.tilt = t * 0.35 + (k.xy - 0.5) * 0.3 + lean(p * 9.0) * 0.07;
    s.rough = mix(0.9, 0.16 + 0.22 * k.x + chip * 0.6, k.z);
    s.open = 0.75;
  } else if (kind == 4) {
    // Cut stone in courses, pitted and stained, with a vein here and there.
    vec2 t;
    vec3 k = tile(p + id * 3.0, vec2(0.5, 0.25), 0.012, 0.5, t);
    s.color = shift(s.color, (k.x - 0.5) * 0.34);
    s.color = mix(s.color, s.color * vec3(1.06, 0.95, 0.8), k.y * 0.6);
    s.color *= mix(0.5, 1.0, k.z);
    float vein = 1.0 - smoothstep(0.0, 0.03, abs(fbm(p * 1.7 + 5.0) - 0.5));
    s.color *= 1.0 - vein * 0.22;
    float pit = smoothstep(0.76, 0.9, noise(p * 15.0)) * blend;
    s.color *= (1.0 - pit * 0.42) * (0.88 + fine * 0.24);
    s.tilt = t * 0.5 + lean(p * 13.0) * 0.16 * blend + (k.xy - 0.5) * 0.1;
    s.rough = 0.62 + 0.25 * k.y;
  } else if (kind == 5) {
    // Water: shallow and silty by the bank, deep and blue in the middle.
    float land = 0.0;
    for (int i = 1; i <= 4; i++) {
      float r = float(i) * 0.55;
      land += step(-0.6, heightAt(p + vec2(r, 0.0))) + step(-0.6, heightAt(p - vec2(r, 0.0)))
            + step(-0.6, heightAt(p + vec2(0.0, r))) + step(-0.6, heightAt(p - vec2(0.0, r)));
    }
    land = clamp(land / 5.0, 0.0, 1.0);
    float depth = fbm(p * 0.22 + 3.0);
    s.color *= 0.4 + 0.75 * depth;
    s.color = mix(s.color, s.color * 0.7 + vec3(0.03, 0.2, 0.17), land * 0.65);
    vec2 w = p + fbm(p * 0.6) * 1.4;
    s.tilt = lean(w * vec2(1.4, 3.1)) * 0.2 + lean(w * vec2(4.0, 8.0) + 9.0) * 0.15 * (0.4 + 0.6 * blend);
    float caustic = 1.0 - smoothstep(0.0, 0.09, abs(noise(w * 2.6) - 0.5));
    s.color += s.color * caustic * 0.3 * (0.35 + land);
    s.color = mix(s.color, vec3(0.2, 0.19, 0.08), smoothstep(0.55, 0.8, fbm(p * 0.9 + 60.0)) * 0.35 * dirt);
    s.rough = 0.12;
    s.open = 0.0;
  } else if (kind == 6) {
    // Leaves in clumps, with dark hollows and the odd dry sprig or fruit.
    float clump = noise(p * 5.0 + id * 11.0);
    float leaf = hash(p * 16.0);
    s.color *= 0.5 + 0.65 * clump + (leaf - 0.5) * 0.55 * blend;
    s.color = mix(s.color, s.color.grb * vec3(1.15, 1.0, 0.5), smoothstep(0.55, 0.8, fbm(p * 0.8 + 21.0)) * 0.45);
    s.color = mix(s.color, vec3(0.75, 0.32, 0.05), step(0.992, hash(p * 8.0 + 5.0)) * blend);
    s.tilt = lean(p * 5.0 + id * 11.0) * 0.55 + lean(p * 16.0) * 0.35 * blend;
    s.rough = 0.8;
    s.open = 0.35;
  } else if (kind == 7) {
    // Ploughed soil and stubble.
    float clod = noise(p * 9.0);
    s.color *= 0.66 + 0.4 * wide + 0.3 * (clod - 0.35);
    s.color = mix(s.color, vec3(0.3, 0.19, 0.1), smoothstep(0.42, 0.72, fbm(p * 1.2 + id * 5.0)) * 0.5);
    s.color *= 1.0 + (noise(vec2(p.x * 30.0, p.y * 9.0)) - 0.5) * 0.35 * blend;
    s.tilt = lean(p * 9.0) * 0.4;
    s.rough = 1.0;
  } else if (kind == 8) {
    // Weathered planks.
    float grain = noise(vec2(p.x * 5.0, p.y * 40.0));
    s.color = mix(s.color, vec3(0.36, 0.23, 0.13), 0.45) * (0.7 + grain * 0.5 * blend + 0.25 * (1.0 - blend));
    s.color *= 0.75 + 0.5 * id;
    s.tilt = vec2(0.0, (grain - 0.5) * 0.3 * blend);
    s.rough = 0.75;
  } else if (kind == 9) {
    // Sun-bleached cloth, sagging between its poles.
    float weave = 0.5 + 0.5 * (step(0.5, fract(p.x * 14.0)) - step(0.5, fract(p.y * 14.0)));
    s.color *= 0.86 + 0.1 * weave * blend + 0.24 * wide;
    s.color = mix(s.color, vec3(dot(s.color, vec3(0.33))) * 1.15, smoothstep(0.5, 0.8, fbm(p + 70.0)) * 0.4);
    s.tilt = lean(p * 2.6) * 0.4;
    s.rough = 0.95;
  } else {
    // Gilt over copper, worn through to verdigris.
    vec2 t;
    vec3 k = tile(p, vec2(0.25), 0.008, 0.0, t);
    s.color = shift(s.color, (k.x - 0.5) * 0.25) * mix(0.5, 1.0, k.z);
    float worn = smoothstep(0.55, 0.72, fbm(p * 1.8 + 8.0)) * dirt;
    s.color = mix(s.color, vec3(0.16, 0.4, 0.33), worn * 0.55);
    s.tilt = t * 0.4 + (k.xy - 0.5) * 0.22 + lean(p * 6.0) * 0.1;
    s.rough = mix(0.28, 0.8, worn);
    s.metal = 0.7 * (1.0 - worn);
  }
  return s;
}

// Light only ever travels along the two axes of the plan, so every shadow is
// a box too.
float shadowAt(vec2 p, float h) {
  float shade = 0.0;
  float reach = min(3.4 / slope, 3.2);
  for (int i = 1; i <= 12; i++) {
    float far = reach * float(i) / 12.0;
    float ray = h + far * slope + 0.04;
    float west = heightAt(p - vec2(far, 0.0)) - ray;
    float north = heightAt(p - vec2(0.0, far)) - ray;
    shade = max(shade, smoothstep(0.0, 0.14, max(west, north)));
  }
  return shade;
}

vec3 paperPlan(vec2 p) {
  float e = max(pixel, 0.07);
  float h = heightAt(p);
  float line = step(0.05, max(abs(heightAt(p + vec2(e, 0.0)) - h), abs(heightAt(p + vec2(0.0, e)) - h)));
  vec3 sheet = paper * (0.93 + 0.1 * fbm(p * 0.8) + 0.03 * noise(p * 12.0));
  return mix(sheet, ink, line * 0.6);
}

vec3 render(vec2 p) {
  vec3 flatColor = texture(colorMap, p / cells).rgb;

  vec2 away = abs(p - focus);
  float front = reveal - max(away.x, away.y);
  if (front < 0.0) return paperPlan(p);
  if (!lit) return flatColor;

  vec4 box = boxAt(p);
  float h = box.r / 32.0 - 1.0;
  float id = box.b / 255.0;
  vec3 base = pow(flatColor, vec3(2.2));
  base = shift(base, (id - 0.5) * 0.22);
  float blend = 1.0 - smoothstep(0.05, 0.16, pixel);
  Surface s = surfaceOf(int(box.g + 0.5), p, base, id, blend);

  // Relief between neighbouring boxes becomes a bevel on their edges.
  float e = 0.055;
  float right = heightAt(p + vec2(e, 0.0));
  float left = heightAt(p - vec2(e, 0.0));
  float below = heightAt(p + vec2(0.0, e));
  float above = heightAt(p - vec2(0.0, e));
  vec2 bevel = clamp(vec2(left - right, above - below) * 1.6, -0.9, 0.9);

  // Corners and wall feet see less sky, and that is where dirt collects.
  float closed = 0.0;
  float proud = 0.0;
  for (int i = 0; i < 8; i++) {
    float turn = float(i) * 0.7853982 + 0.39;
    vec2 way = vec2(cos(turn), sin(turn));
    float near = heightAt(p + way * 0.22) - h;
    float far = heightAt(p + way * 0.75) - h;
    closed += clamp(near, 0.0, 0.7) * 1.1 + clamp(far, 0.0, 1.4) * 0.5;
    proud += clamp(-near, 0.0, 0.3);
  }
  closed = clamp(closed / 8.0, 0.0, 1.0);
  float ambient = 1.0 - closed * 0.85;

  float grime = fbm(p * 1.1 + 200.0);
  float settled = smoothstep(0.32, 0.8, grime * 0.75 + closed * 1.1) * s.open * dirt;
  s.color = mix(s.color, s.color * vec3(0.34, 0.27, 0.2), settled * 0.85);
  float dusty = smoothstep(0.45, 0.8, fbm(p * 0.5 + 120.0)) * s.open * dirt;
  s.color = mix(s.color, dust * 0.55, dusty * 0.2);
  s.rough = mix(s.rough, 0.95, max(settled, dusty) * 0.7);
  // Edges that stick out lose their colour first.
  float worn = smoothstep(0.05, 0.16, proud / 8.0) * smoothstep(0.42, 0.66, noise(p * 7.0)) * s.open;
  s.color = mix(s.color, s.color * 0.5 + dust * 0.45, worn * 0.5 * dirt);

  vec3 n = normalize(vec3(bevel + s.tilt, 1.0));
  vec3 l = normalize(vec3(-0.62, -0.62, slope * 0.75));
  vec3 v = vec3(0.0, 0.0, 1.0);
  vec3 half_ = normalize(l + v);
  float nl = max(dot(n, l), 0.0);
  float nh = max(dot(n, half_), 0.0);
  float nv = max(n.z, 0.05);
  float sunny = 1.0 - shadowAt(p, h) * 0.92;

  // Cook-Torrance, with the usual GGX lobe.
  float a = max(s.rough * s.rough, 0.02);
  float d = nh * nh * (a * a - 1.0) + 1.0;
  float lobe = a * a / (3.14159 * d * d);
  float k = (s.rough + 1.0) * (s.rough + 1.0) / 8.0;
  float mask = 1.0 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k) * 4.0);
  vec3 f0 = mix(vec3(0.045), s.color, s.metal);
  vec3 fresnel = f0 + (1.0 - f0) * pow(1.0 - max(dot(half_, v), 0.0), 5.0);
  vec3 gloss = min(lobe * mask * fresnel, vec3(2.5));

  float level = 1.0 / l.z; // a flat roof looks the same at any hour
  vec3 body = s.color * (1.0 - s.metal * 0.6);
  vec3 light = body * sunColor * nl * level * sunny * 0.92;
  light += body * skyColor * ambient * (0.62 + 0.25 * n.y * -1.0);
  light += gloss * sunColor * nl * sunny * 0.9;
  // A smooth surface also mirrors the sky.
  float mirror = pow(1.0 - s.rough, 2.0) * (0.02 + 0.4 * dot(s.tilt, s.tilt));
  light += skyColor * mirror * ambient * 0.5;

  light = light * (1.0 + light * 0.12) / (1.0 + light * 0.28);
  float grey = dot(light, vec3(0.2126, 0.7152, 0.0722));
  light = max(mix(vec3(grey), light, 1.18), 0.0);
  vec3 seen = pow(light, vec3(1.0 / 2.2));
  // Dust hangs over the edge of the building work.
  return mix(seen, dust, (1.0 - smoothstep(0.0, 5.0, front)) * 0.55 * step(reveal, max(cells.x, cells.y)));
}

void main() {
  vec2 at = vec2(gl_FragCoord.x, picture.y - gl_FragCoord.y);
  vec3 sum = vec3(0.0);
  for (int j = 0; j < samples; j++)
    for (int i = 0; i < samples; i++) {
      vec2 sub = (vec2(i, j) + 0.5) / float(samples) - 0.5;
      sum += render(origin + (at + sub) * pixel);
    }
  result = vec4(sum / float(samples * samples), 1.0);
}`;

const channels = (hex) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
const unit = (hex) => channels(hex).map((value) => value / 255);

// Stamps the rectangles into the two textures.
export function stampCity(city, palette, { lit = true, shadows = true } = {}) {
  const width = city.width * TEXELS;
  const height = city.height * TEXELS;
  const color = new Uint32Array(width * height);
  const data = new Uint32Array(width * height);
  const packed = Object.fromEntries(
    Object.entries(palette).map(([token, hex]) => {
      const [r, g, b] = channels(hex);
      return [token, (255 << 24) | (b << 16) | (g << 8) | r];
    }),
  );
  const stamp = ([x, y, w, h, token, z, material]) => {
    // Painted shadows are for the flat drawing; the sun casts its own.
    if (token === 'shade' && (lit || !shadows)) return;
    const [l, t] = [x * TEXELS, y * TEXELS];
    const [r, b] = [l + w * TEXELS, t + h * TEXELS];
    const id = (Math.imul(l * 73856093, 1) ^ Math.imul(t * 19349663, 1)) >>> 11;
    const tall = Math.max(0, Math.min(255, Math.round((z + 1) * 32)));
    const info = (255 << 24) | ((id & 255) << 16) | (material << 8) | tall;
    for (let row = t; row < b; row += 1) {
      color.fill(packed[token], row * width + l, row * width + r);
      data.fill(info, row * width + l, row * width + r);
    }
  };
  city.base.forEach(stamp);
  for (const { rects } of city.lots) rects.forEach(stamp);
  return { width, height, color, data };
}

export class CitySurface {
  // Returns null where WebGL 2 is missing, so the page can draw flat instead.
  static create(canvas) {
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!gl) return null;
    try {
      return new CitySurface(canvas, gl);
    } catch (error) {
      console.error(error);
      return null;
    }
  }

  constructor(canvas, gl) {
    this.canvas = canvas;
    this.gl = gl;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(shader) || 'Shader failed');
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(program) || 'Program failed');
    gl.useProgram(program);
    this.program = program;
    this.places = {};
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const corner = gl.getAttribLocation(program, 'corner');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    this.textures = ['colorMap', 'dataMap'].map((name, slot) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + slot);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      for (const [key, value] of [
        [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
        [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, key, value);
      gl.uniform1i(this.place(name), slot);
      return texture;
    });
  }

  place(name) {
    this.places[name] ??= this.gl.getUniformLocation(this.program, name);
    return this.places[name];
  }

  setCity(city, palette, { lit, shadows }) {
    const { gl } = this;
    const { width, height, color, data } = stampCity(city, palette, {
      lit,
      shadows,
    });
    [color, data].forEach((pixels, slot) => {
      gl.activeTexture(gl.TEXTURE0 + slot);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        width,
        height,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array(pixels.buffer),
      );
    });
    this.city = city;
    gl.uniform2f(this.place('cells'), city.width, city.height);
    gl.uniform2f(this.place('focus'), city.focus[0], city.focus[1]);
    gl.uniform1i(this.place('lit'), lit ? 1 : 0);
    const dust = unit(palette.street);
    gl.uniform3fv(this.place('dust'), dust);
    gl.uniform3fv(this.place('paper'), unit(palette.patio));
    gl.uniform3fv(this.place('ink'), unit(palette.line));
  }

  // `x` and `y` are the cell at the top left; `scale` is pixels per cell.
  draw({
    x = 0,
    y = 0,
    scale,
    width,
    height,
    dirt = 0.6,
    light = 'morning',
    reveal = 1e6,
    samples = 2,
  }) {
    const { gl, canvas } = this;
    if (!this.city || !width || !height) return;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const { slope, sun, sky } = SUNS[light];
    gl.viewport(0, 0, width, height);
    gl.uniform2f(this.place('origin'), x, y);
    gl.uniform2f(this.place('picture'), width, height);
    gl.uniform1f(this.place('pixel'), 1 / scale);
    gl.uniform1f(this.place('reveal'), reveal);
    gl.uniform1f(this.place('dirt'), dirt);
    gl.uniform1f(this.place('slope'), slope);
    gl.uniform3fv(this.place('sunColor'), sun);
    gl.uniform3fv(this.place('skyColor'), sky);
    gl.uniform1i(this.place('samples'), samples);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  destroy() {
    const { gl } = this;
    this.textures.forEach((texture) => gl.deleteTexture(texture));
    gl.deleteBuffer(this.buffer);
    gl.deleteProgram(this.program);
  }
}

// Paints the whole map onto one canvas, a piece at a time so that no single
// draw keeps the graphics card busy for long.
export function paintCity(city, palette, scale, settings) {
  const target = document.createElement('canvas');
  target.width = city.width * scale;
  target.height = city.height * scale;
  const ctx = target.getContext('2d');
  const surface = CitySurface.create(document.createElement('canvas'));
  if (!surface) return null;
  surface.setCity(city, palette, { lit: true, shadows: false });
  const piece = 512;
  for (let top = 0; top < target.height; top += piece)
    for (let left = 0; left < target.width; left += piece) {
      const width = Math.min(piece, target.width - left);
      const height = Math.min(piece, target.height - top);
      surface.draw({
        ...settings,
        x: left / scale,
        y: top / scale,
        scale,
        width,
        height,
      });
      ctx.drawImage(surface.canvas, left, top);
    }
  surface.destroy();
  return target;
}

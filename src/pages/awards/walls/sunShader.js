const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1);
  gl_Position = vec4(p, 0, 1);
}`;

// Returns how much light reaches a wall. Two walls can be on screen at once:
// the one above `split` and the one below it, each with its own shadow.
const FRAGMENT = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 size;
uniform float time, day, split, night, offset0, offset1;
uniform int motif0, motif1;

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
mat2 turn(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

// Scattered leaves stirred by gusts.
float leaves(vec2 p, float scale, float soft, float seed, float amount) {
  float gust = .5 + .5 * sin(time * .21 + seed) * sin(time * .083 + seed * 2.);
  p += vec2(sin(time * .52 + seed + p.y * .8), cos(time * .41 + seed + p.x * .6))
    * (.012 + .03 * gust);
  p *= scale;
  vec2 cell = floor(p), f = fract(p);
  float shade = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = vec2(x, y), id = cell + c + seed * 17.;
    float k = hash(id);
    if (noise((cell + c) * .43 + seed * 9.) < 1. - amount + k * .12) continue;
    float sway = sin(time * (.6 + k * .7) + k * 30.) * (.07 + .13 * gust);
    vec2 q = turn(k * 2.4 - 1.9 + sway)
      * (f - c - vec2(hash(id + 3.1), hash(id + 7.7)) * .8 - .1);
    float reach = .5 + .26 * hash(id + 1.7);
    float width = .17 * sqrt(max(0., 1. - pow(abs(q.x) / reach, 1.7)))
      * (1. - .35 * q.x / reach);
    shade = max(shade, (1. - smoothstep(-soft, soft, abs(q.y) - width))
      * smoothstep(reach + soft, reach - soft, abs(q.x)));
  }
  return 1. - shade;
}

float frond(vec2 p, float angle, float reach, float seed) {
  angle += sin(time * .33 + seed) * .05 + sin(time * .9 + seed * 3.) * .012;
  p = turn(angle) * p;
  p.y += p.x * p.x * .42;
  if (p.x < 0. || p.x > reach) return 1.;
  float s = p.x / reach;
  float width = .36 * pow(sin(3.1416 * clamp(s * .93 + .06, 0., 1.)), .7);
  float d = abs(p.y);
  float blade = p.x * 17. - d * 20.;
  float light = smoothstep(.30, .42, abs(fract(blade) - .5) + .12 * d / width);
  light = mix(light, 1., smoothstep(width * .86, width, d));
  return min(light, smoothstep(.003, .010, d));
}

float window(vec2 p, float slant) {
  vec2 w = p - vec2(mix(-.5, .45, day), .02);
  w.x += w.y * slant * .55;
  w /= vec2(1.2, 1.);
  float edge = max(abs(w.x) - .82, abs(w.y) - .62);
  float open = 1. - smoothstep(-.018, .018, edge);
  open *= smoothstep(.012, .032, abs(abs(w.x) - .28))
    * smoothstep(.012, .032, abs(w.y - .12));
  float tree = leaves(w, 4., .10, 1.3, .6)
    * mix(.4, 1., leaves(w * turn(.5) + 3., 2.6, .22, 4.1, .5));
  return open * mix(.12, 1., tree);
}

float lattice(vec2 p, float slant) {
  vec2 w = p;
  w.x += w.y * slant * .5;
  w.y += w.x * .10;
  vec2 f = abs(fract(w / .150) - .5);
  float open = 1. - smoothstep(.30, .36, max(f.x, f.y));
  float inside = smoothstep(-.02, .02, w.x + .72) * smoothstep(.92, .88, w.x + .1);
  float beam = smoothstep(.40, .46, abs(w.y + .02));
  return mix(1., open, inside * (1. - beam)) * (1. - beam * inside);
}

float palms(vec2 p) {
  vec2 q = (p - vec2(1.02, .62)) * vec2(-1., 1.);
  float light = min(frond(q, .30, 1.7, 1.), frond(q, .85, 1.45, 2.3));
  light = min(light, frond(q, -.18, 1.5, 4.));
  return min(light, frond(p - vec2(-1.15, -.6), -.62, 1.35, 5.5));
}

float roofline(vec2 p) {
  float edge = p.y - (p.x * mix(.62, -.35, day) + mix(.30, .18, day));
  float open = smoothstep(.012, -.012, edge);
  return open * mix(.25, 1., leaves(p * turn(.3) + 9., 3.1, .12, 2.2, .42));
}

// Low evening sun through slatted blinds, with a cord hanging beside them.
float blinds(vec2 p, float slant) {
  vec2 w = p - vec2(.12, .02);
  w.y += w.x * .16;
  w.x += w.y * slant * .30;
  float edge = max(abs(w.x) - .92, abs(w.y) - .60);
  float open = 1. - smoothstep(-.012, .012, edge);
  float slats = smoothstep(.16, .24, abs(fract(w.y * 11. + sin(time * .4) * .03) - .5));
  float cord = smoothstep(.004, .010, abs(w.x - .55 - sin(time * .7 + w.y * 2.) * .008));
  return open * mix(.10, 1., slats * cord);
}

float shadow(int motif, vec2 p) {
  float slant = mix(.75, -.75, day);
  if (motif == 0) return window(p, slant);
  if (motif == 1) return lattice(p, slant);
  if (motif == 2) return palms(p);
  if (motif == 3) return roofline(p);
  if (motif == 4) return blinds(p, slant);
  return 1.;
}

void main() {
  vec2 px = gl_FragCoord.xy;
  float y = size.y - px.y;
  bool lower = y > split;
  vec2 p = (px - size * .5) / size.y;
  p.y += lower ? offset1 : offset0;
  float light = shadow(lower ? motif1 : motif0, p);
  float late = smoothstep(.5, 1., day);
  vec3 shade = mix(vec3(.62, .58, .76), vec3(.57, .49, .70), late);
  vec3 sun = mix(vec3(1.), vec3(1., .86, .70), late);
  vec3 c = mix(shade, sun, light);
  if (lower) c *= mix(.72, 1., smoothstep(0., .05 * size.y, y - split));
  c = mix(c, vec3(.62, .66, .95), night);
  color = vec4(c + (hash(px) - .5) * .012, 1.);
}`;

const NAMES = [
  'size',
  'time',
  'day',
  'split',
  'night',
  'offset0',
  'offset1',
  'motif0',
  'motif1',
];

/** The moving shadows. Returns null where WebGL 2 is missing. */
export function createSun(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(
      'The sunlight could not be drawn:',
      gl.getProgramInfoLog(program),
    );
    return null;
  }
  gl.useProgram(program);
  const at = Object.fromEntries(
    NAMES.map((name) => [name, gl.getUniformLocation(program, name)]),
  );
  return {
    draw(width, height, values) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.uniform2f(at.size, width, height);
      gl.uniform1i(at.motif0, values.motif0);
      gl.uniform1i(at.motif1, values.motif1);
      for (const name of NAMES.slice(1, 7))
        gl.uniform1f(at[name], values[name]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteProgram(program);
    },
  };
}

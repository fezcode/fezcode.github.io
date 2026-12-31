import { MAX_BLOBS } from './motion';

export const meltVertex =
  'attribute vec2 pos;void main(){gl_Position=vec4(pos,0.,1.);}';

// Photo `under` lies flat. Photo `over` is a thick liquid on top of it, shaped
// by the front and blobs from motion.js, lit and refracted near its rim.
export const meltFragment = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D under;
uniform sampler2D over;
uniform vec2 res;
uniform vec2 underFit;
uniform vec2 overFit;
uniform vec3 front;
uniform vec4 blobs[${MAX_BLOBS}];
uniform float radii[${MAX_BLOBS}];
uniform float grow;
uniform float stick;
uniform float turn;
uniform float gloss;
uniform float bend;

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}

float field(vec2 q) {
  float side = dot(q, vec2(-front.y, front.x));
  float ripple = .016 * sin(side * 9. + turn) + .010 * sin(side * 21. - turn * 2.);
  float d = dot(q, front.xy) - front.z + ripple;
  for (int i = 0; i < ${MAX_BLOBS}; i++) {
    vec4 b = blobs[i];
    vec2 v = q - b.xy;
    float along = clamp(dot(v, b.zw) / max(dot(b.zw, b.zw), 1e-6), 0., 1.);
    bool hole = radii[i] < -1.;
    float away = length(v - b.zw * along) - (hole ? -1. - radii[i] : radii[i]);
    d = hole ? -smin(-d, away, stick) : smin(d, away, stick);
  }
  return d - grow;
}

vec3 photo(sampler2D tex, vec2 uv, vec2 fit) {
  return texture2D(tex, (clamp(uv, 0., 1.) - .5) * fit + .5).rgb;
}

void main() {
  float aspect = res.x / res.y;
  vec2 uv = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / res;
  vec2 q = vec2(uv.x * aspect, uv.y);
  float px = 1. / res.y;

  float d = field(q);
  vec2 e = vec2(.004, 0.);
  vec2 grad = vec2(field(q + e.xy) - d, field(q + e.yx) - d);
  vec2 n = grad / max(length(grad), 1e-5);
  vec2 toUv = vec2(1. / aspect, 1.);
  // Halfway between two blobs the direction flips; fade the lens out there.
  float sure = smoothstep(.25, .9, length(grad) / e.x);

  // The photo below is dragged toward the goo and sits in its shadow.
  float outside = max(d, 0.);
  float pull = exp(-outside / .05) * bend * .05 * sure;
  vec3 below = photo(under, uv + n * pull * toUv, underFit);
  float shade = exp(-max(field(q - vec2(.006, .014)), 0.) / .022);
  below *= 1. - .42 * shade;

  // Thickness rises from the rim like the edge of a drop.
  float rim = 1. - clamp(-d / .05, 0., 1.);
  float slope = rim * rim * sure;
  vec3 liquid = photo(over, uv - n * slope * bend * .11 * toUv, overFit);
  // A little of the other photo's colour bleeds into the edge.
  liquid = mix(liquid, photo(under, uv + n * .03 * toUv, underFit), slope * .28);

  vec3 normal = normalize(vec3(n * slope * 1.9, 1.));
  vec3 light = normalize(vec3(-.45, -.75, .62));
  vec3 halfway = normalize(light + vec3(0., 0., 1.));
  float spec = pow(max(dot(normal, halfway), 0.), 70.) * step(.001, slope);
  float lit = dot(normal, light) - light.z;
  liquid *= 1. + lit * .55 * gloss;
  liquid += spec * gloss * .95;
  // Light passing through and gathering on the far edge.
  liquid += liquid * slope * max(-lit, 0.) * gloss * .5;

  float inside = smoothstep(px, -px, d);
  gl_FragColor = vec4(mix(below, liquid, inside), 1.);
}
`;

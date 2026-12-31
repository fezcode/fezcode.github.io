import { MAX_BLOBS, gooAt, loopAt } from './motion';
import { meltFragment, meltVertex } from './shader';

const UNIFORMS = [
  'under',
  'over',
  'res',
  'underFit',
  'overFit',
  'front',
  'blobs',
  'radii',
  'grow',
  'stick',
  'turn',
  'gloss',
  'bend',
];

// Crop a photo to fill the frame, like CSS object-fit: cover.
export const coverFit = (photoAspect, frameAspect) =>
  photoAspect > frameAspect
    ? [frameAspect / photoAspect, 1]
    : [1, photoAspect / frameAspect];

// Returns null when WebGL is missing, so the page can say so.
export function createMeltRenderer(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return null;

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram();
  const shaders = [
    compile(gl.VERTEX_SHADER, meltVertex),
    compile(gl.FRAGMENT_SHADER, meltFragment),
  ];
  shaders.forEach((shader) => gl.attachShader(program, shader));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const pos = gl.getAttribLocation(program, 'pos');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

  const at = Object.fromEntries(
    UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]),
  );
  const photos = [0, 1].map(() => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return { texture, aspect: 0 };
  });
  const blobs = new Float32Array(MAX_BLOBS * 4);
  const radii = new Float32Array(MAX_BLOBS);

  return {
    maxSize: Math.min(
      gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048,
      gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 2048,
    ),
    setPhoto(index, source) {
      gl.bindTexture(gl.TEXTURE_2D, photos[index].texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      photos[index].aspect = source.width / source.height;
    },
    draw(phase, look) {
      if (photos.some((photo) => !photo.aspect)) return;
      const { width, height } = canvas;
      const aspect = width / height;
      const { progress, swapped } = loopAt(phase);
      const goo = gooAt({
        melt: look.melt,
        seed: look.seed,
        size: 0.55 + look.size * 0.9,
        progress,
        phase,
        aspect,
      });
      blobs.fill(0);
      radii.fill(0);
      goo.blobs.forEach(([x, y, dx, dy, r], i) => {
        blobs.set([x, y, dx, dy], i * 4);
        radii[i] = r;
      });
      const [under, over] = swapped ? [1, 0] : [0, 1];
      [under, over].forEach((index, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, photos[index].texture);
      });
      gl.viewport(0, 0, width, height);
      gl.uniform1i(at.under, 0);
      gl.uniform1i(at.over, 1);
      gl.uniform2f(at.res, width, height);
      gl.uniform2fv(at.underFit, coverFit(photos[under].aspect, aspect));
      gl.uniform2fv(at.overFit, coverFit(photos[over].aspect, aspect));
      gl.uniform3fv(at.front, goo.front);
      gl.uniform4fv(at.blobs, blobs);
      gl.uniform1fv(at.radii, radii);
      gl.uniform1f(at.grow, goo.grow);
      gl.uniform1f(at.stick, 0.015 + look.stick * 0.17);
      gl.uniform1f(at.turn, phase * Math.PI * 2);
      gl.uniform1f(at.gloss, look.gloss);
      gl.uniform1f(at.bend, look.bend);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      photos.forEach((photo) => gl.deleteTexture(photo.texture));
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      shaders.forEach((shader) => gl.deleteShader(shader));
    },
  };
}

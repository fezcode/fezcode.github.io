// Lesson 13: how floating-point formats store a number.
// Each format: 1 sign bit, `exp` exponent bits, `man` mantissa bits.

export const FORMATS = [
  { id: 'FP32', exp: 8, man: 23, max: 3.4028234663852886e38 },
  { id: 'BF16', exp: 8, man: 7, max: 3.3895313892515355e38 },
  { id: 'FP16', exp: 5, man: 10, max: 65504 },
  { id: 'FP8 E4M3', exp: 4, man: 3, max: 448 },
  { id: 'FP8 E5M2', exp: 5, man: 2, max: 57344 },
  { id: 'FP4 E2M1', exp: 2, man: 1, max: 6 },
];

/** Round x to the nearest value the format can hold (round half to even). */
export function quantize(x, { exp, man, max }) {
  if (!Number.isFinite(x)) return { value: x, overflow: true };
  if (x === 0) return { value: 0, overflow: false };
  const bias = 2 ** (exp - 1) - 1;
  const eMin = 1 - bias; // smallest normal exponent; below it values are subnormal
  const a = Math.abs(x);
  const e = Math.max(Math.floor(Math.log2(a)), eMin);
  const step = 2 ** (e - man);
  const q = a / step;
  let r = Math.round(q);
  if (Math.abs(q - Math.trunc(q) - 0.5) < 1e-12) r = Math.trunc(q) % 2 === 0 ? Math.trunc(q) : Math.trunc(q) + 1;
  const v = r * step;
  if (v > max) return { value: Math.sign(x) * Infinity, overflow: true };
  return { value: Math.sign(x) * v, overflow: false };
}

/** Sign / exponent / mantissa bit strings for a value already representable in the format. */
export function bits(v, { exp, man }) {
  const bias = 2 ** (exp - 1) - 1;
  const sign = v < 0 || Object.is(v, -0) ? '1' : '0';
  const a = Math.abs(v);
  if (a === 0) return { sign, exponent: '0'.repeat(exp), mantissa: '0'.repeat(man) };
  if (!Number.isFinite(a)) return { sign, exponent: '1'.repeat(exp), mantissa: '0'.repeat(man) };
  let e = Math.floor(Math.log2(a));
  let field = e + bias;
  let frac;
  if (field <= 0) {
    // subnormal: exponent field 0, value = mantissa * 2^(1 - bias - man)
    field = 0;
    frac = Math.round(a / 2 ** (1 - bias - man));
  } else {
    frac = Math.round((a / 2 ** e - 1) * 2 ** man);
    if (frac === 2 ** man) {
      frac = 0;
      e += 1;
      field += 1;
    }
  }
  return {
    sign,
    exponent: field.toString(2).padStart(exp, '0'),
    mantissa: frac.toString(2).padStart(man, '0'),
  };
}

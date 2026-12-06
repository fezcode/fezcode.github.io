import { FORMATS, bits, quantize } from './floatFormats';

const f = (id) => FORMATS.find((x) => x.id === id);

it('rounds pi the way PyTorch does (lesson13_machine/gpu_machine.py output)', () => {
  expect(quantize(Math.PI, f('BF16')).value).toBe(3.140625);
  expect(quantize(Math.PI, f('FP16')).value).toBe(3.140625);
  expect(quantize(Math.PI, f('FP8 E4M3')).value).toBe(3.25);
  expect(quantize(Math.PI, f('FP8 E5M2')).value).toBe(3);
});

it('overflows FP16 at 70,000 but not BF16', () => {
  expect(quantize(70000, f('FP16')).overflow).toBe(true);
  expect(quantize(70000, f('BF16')).value).toBe(70144);
});

it('FP4 E2M1 holds only 0, 0.5, 1, 1.5, 2, 3, 4, 6', () => {
  const values = [0.2, 0.5, 0.8, 1.2, 1.6, 2.4, 3.3, 4.9, 5.9].map((x) => quantize(x, f('FP4 E2M1')).value);
  expect(values).toEqual([0, 0.5, 1, 1, 1.5, 2, 3, 4, 6]);
});

it('writes the bit fields of 1.0 and -2.5 in FP16', () => {
  expect(bits(1, f('FP16'))).toEqual({ sign: '0', exponent: '01111', mantissa: '0000000000' });
  expect(bits(-2.5, f('FP16'))).toEqual({ sign: '1', exponent: '10000', mantissa: '0100000000' });
});

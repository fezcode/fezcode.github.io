import fs from 'node:fs';
import path from 'node:path';
import { forward, loadModel, readout } from './tinyGpt';

const DIR = path.join(process.cwd(), 'public/apps/llm-visualizer');
const manifest = JSON.parse(fs.readFileSync(path.join(DIR, 'model.json'), 'utf8'));
const bin = fs.readFileSync(path.join(DIR, 'model.bin'));
const model = loadModel(manifest, bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));
const ref = JSON.parse(fs.readFileSync(path.join(DIR, 'reference.json'), 'utf8'));

it('the JavaScript forward pass matches PyTorch', () => {
  const ids = [...ref.text].map((c) => model.stoi[c]);
  const { hidden, attention } = forward(model, ids);
  const logits = readout(model, hidden[hidden.length - 1][ids.length - 1], { logits: true });
  const maxDiff = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
  expect(maxDiff([...logits], ref.last_logits)).toBeLessThan(2e-3);
  expect(maxDiff([...attention[0][0][ids.length - 1]], ref.attention_l0h0_last)).toBeLessThan(1e-4);
  expect(maxDiff([...hidden[2][ids.length - 1]], ref.residual_last_l2)).toBeLessThan(2e-3);
});

it('switching off every head of a layer changes the prediction', () => {
  const ids = [...'ROMEO:\nWhat'].map((c) => model.stoi[c]);
  const a = forward(model, ids).probs;
  const mask = Array.from({ length: 4 }, (_, l) => Array(4).fill(l !== 0));
  const b = forward(model, ids, { headMask: mask }).probs;
  expect(Math.max(...a.map((v, i) => Math.abs(v - b[i])))).toBeGreaterThan(0.01);
});

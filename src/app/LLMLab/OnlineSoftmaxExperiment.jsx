import React, { useState } from 'react';
import LabFrame from './LabFrame';

// FlashAttention's key trick: softmax-weighted averages computed one tile of
// keys at a time, keeping only a running max, running sum and running output.
const SCORES = [1.2, 3.5, 0.4, 2.8, -0.6, 4.1, 1.9, 0.0];
const VALUES = [2, 5, 1, 4, 0, 7, 3, 1];

function steps(tile) {
  const out = [];
  let m = -Infinity;
  let l = 0;
  let acc = 0;
  for (let start = 0; start < SCORES.length; start += tile) {
    const s = SCORES.slice(start, start + tile);
    const v = VALUES.slice(start, start + tile);
    const mNew = Math.max(m, ...s);
    const scaleOld = Math.exp(m - mNew);      // rescale what we had to the new max
    l = l * scaleOld + s.reduce((a, x) => a + Math.exp(x - mNew), 0);
    acc = acc * scaleOld + s.reduce((a, x, i) => a + Math.exp(x - mNew) * v[i], 0);
    m = mNew;
    out.push({ start, m, l, result: acc / l });
  }
  return out;
}

export default function OnlineSoftmaxExperiment({ embedded = true }) {
  const [tile, setTile] = useState(2);
  const trace = steps(tile);
  const exact = (() => {
    const mx = Math.max(...SCORES);
    const e = SCORES.map((s) => Math.exp(s - mx));
    const z = e.reduce((a, b) => a + b, 0);
    return e.reduce((a, x, i) => a + (x / z) * VALUES[i], 0);
  })();

  return (
    <LabFrame id="online-softmax" embedded={embedded}>
      <p>
        One query, eight keys. Attention needs softmax(scores) · values. The
        textbook way stores all eight scores first; FlashAttention reads the
        keys a tile at a time and never stores more than one tile.
      </p>
      <label className="pc-field">
        <span>Tile size: {tile} keys at a time</span>
        <input type="range" min={1} max={8} value={tile} aria-label="Tile size"
          onChange={(e) => setTile(Number(e.target.value))} />
      </label>
      <table className="lab-table">
        <thead><tr><th>After keys</th><th>running max</th><th>running sum</th><th>output so far</th></tr></thead>
        <tbody>
          {trace.map((t) => (
            <tr key={t.start}>
              <td className="lab-mono">{t.start + 1}–{Math.min(t.start + tile, SCORES.length)}</td>
              <td className="lab-mono">{t.m.toFixed(2)}</td>
              <td className="lab-mono">{t.l.toFixed(3)}</td>
              <td className="lab-mono">{t.result.toFixed(4)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p aria-live="polite">
        Final answer {trace[trace.length - 1].result.toFixed(6)}; computed the
        textbook way: {exact.toFixed(6)}. Identical, with any tile size.
      </p>
      <p className="pc-note">
        When a new tile has a bigger score, everything accumulated so far is
        multiplied by e^(old max − new max). That&apos;s the &quot;online softmax&quot;. On a GPU
        each tile sits in fast on-chip memory, so the T × T score table never
        travels to main memory: memory grows with T instead of T², and the
        kernel runs faster because it moves fewer bytes.
      </p>
    </LabFrame>
  );
}

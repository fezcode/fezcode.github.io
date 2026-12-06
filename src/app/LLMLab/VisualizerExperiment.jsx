import React, { useEffect, useMemo, useRef, useState } from 'react';
import LabFrame from './LabFrame';
import { forward, loadModel, readout } from './tinyGpt';

const BASE = '/apps/llm-visualizer';
const show = (c) => (c === '\n' ? '⏎' : c === ' ' ? '␣' : c);

function useModel() {
  const [state, setState] = useState({ model: null, error: null });
  useEffect(() => {
    let alive = true;
    Promise.all([fetch(`${BASE}/model.json`).then((r) => r.json()), fetch(`${BASE}/model.bin`).then((r) => r.arrayBuffer())])
      .then(([m, b]) => alive && setState({ model: loadModel(m, b), error: null }))
      .catch((e) => alive && setState({ model: null, error: String(e) }));
    return () => { alive = false; };
  }, []);
  return state;
}

function Heatmap({ matrix, chars, selected }) {
  const ref = useRef(null);
  const T = matrix.length;
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const cell = Math.max(3, Math.floor(320 / T));
    c.width = c.height = cell * T;
    ctx.clearRect(0, 0, c.width, c.height);
    for (let i = 0; i < T; i++) {
      for (let j = 0; j <= i; j++) {
        const v = matrix[i][j];
        ctx.fillStyle = `rgba(200, 134, 42, ${Math.min(1, v * 1.4).toFixed(3)})`;
        ctx.fillRect(j * cell, i * cell, cell - (cell > 4 ? 1 : 0), cell - (cell > 4 ? 1 : 0));
      }
    }
    ctx.strokeStyle = 'rgba(79, 122, 58, 0.95)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, selected * cell, cell * (selected + 1), cell);
  }, [matrix, selected, T]);
  return <canvas ref={ref} className="lab-heatmap" aria-label={`Attention pattern over ${chars.length} characters`} />;
}

export default function VisualizerExperiment({ text: initial, embedded = true }) {
  const { model, error } = useModel();
  const [text, setText] = useState(typeof initial === 'string' && initial ? initial.slice(0, 96) : 'ROMEO:\nWhat light through yonder window');
  const [pos, setPos] = useState(null);
  const [layer, setLayer] = useState(0);
  const [head, setHead] = useState(0);
  const [mask, setMask] = useState(() => Array.from({ length: 4 }, () => Array(4).fill(true)));

  const chars = model ? [...text].filter((c) => c in model.stoi).slice(-96) : [];
  const run = useMemo(() => (model && chars.length ? forward(model, chars.map((c) => model.stoi[c]), { headMask: mask }) : null),
    [model, chars.join(''), mask]); // eslint-disable-line react-hooks/exhaustive-deps
  const at = pos === null || pos >= chars.length ? chars.length - 1 : pos;

  if (error) return <LabFrame id="visualizer" embedded={embedded}><p>Could not load the model: {error}</p></LabFrame>;
  if (!model || !run) return <LabFrame id="visualizer" embedded={embedded}><p>Loading a 0.8M-parameter GPT (1.6 MB)…</p></LabFrame>;

  const top = (probs, k) => [...probs].map((p, i) => [p, i]).sort((a, b) => b[0] - a[0]).slice(0, k);
  const next = top(run.probs, 8);
  const lens = run.hidden.map((h) => top(readout(model, h[at]), 3));
  const generate = () => setText((t) => (t + model.chars[next[0][1]]).slice(-96));

  return (
    <LabFrame id="visualizer" embedded={embedded}>
      <label className="pc-field">
        <span>Text (the model was trained on Shakespeare; up to 96 characters)</span>
        <textarea rows={2} value={text} onChange={(e) => { setText(e.target.value.slice(0, 96)); setPos(null); }} />
      </label>
      <div className="lab-tokens" aria-label="Characters; click one to inspect it">
        {chars.map((c, i) => (
          <button key={i} className={`lab-token ${i === at ? 'is-new' : ''}`} onClick={() => setPos(i)} title={`position ${i}`}>
            {show(c)}
          </button>
        ))}
      </div>
      <div className="lab-viz-grid">
        <section>
          <h3>Next character</h3>
          <div className="lab-bars">
            {next.map(([p, i]) => (
              <React.Fragment key={i}>
                <span className="lab-mono">{show(model.chars[i])}</span>
                <span className="pc-bar"><span style={{ width: `${(p * 100).toFixed(1)}%` }} /></span>
                <span className="lab-num">{(p * 100).toFixed(1)}%</span>
              </React.Fragment>
            ))}
          </div>
          <button className="pc-primary" onClick={generate}>Append the top prediction</button>
        </section>
        <section>
          <h3>Attention: layer {layer + 1}, head {head + 1}</h3>
          <div className="lab-row">
            <label className="pc-field"><span>Layer</span>
              <select value={layer} onChange={(e) => setLayer(Number(e.target.value))}>
                {[0, 1, 2, 3].map((l) => <option key={l} value={l}>{l + 1}</option>)}
              </select></label>
            <label className="pc-field"><span>Head</span>
              <select value={head} onChange={(e) => setHead(Number(e.target.value))}>
                {[0, 1, 2, 3].map((h) => <option key={h} value={h}>{h + 1}</option>)}
              </select></label>
          </div>
          <Heatmap matrix={run.attention[layer][head]} chars={chars} selected={at} />
          <p className="pc-note">
            Row = the character looking; column = where it looks. The green box is the
            selected character&apos;s row. “{show(chars[at])}” attends most to “
            {show(chars[run.attention[layer][head][at].indexOf(Math.max(...run.attention[layer][head][at].slice(0, at + 1)))])}”.
          </p>
        </section>
      </div>
      <h3>Logit lens at “{show(chars[at])}” (position {at})</h3>
      <table className="lab-table">
        <tbody>
          {lens.map((row, l) => (
            <tr key={l}>
              <th>{l === 0 ? 'embedding' : `after layer ${l}`}</th>
              <td className="lab-mono">{row.map(([p, i]) => `${show(model.chars[i])} ${(p * 100).toFixed(0)}%`).join('   ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Switch heads off (ablation)</h3>
      <div className="lab-moe">
        {mask.map((heads, l) => (
          <React.Fragment key={l}>
            <span className="lab-mono">layer {l + 1}</span>
            <span className="lab-moe-row" style={{ gridTemplateColumns: 'repeat(4, minmax(48px, 1fr))' }}>
              {heads.map((on, h) => (
                <button key={h} className={`lab-cell ${on ? 'is-on' : ''}`} aria-pressed={on}
                  style={on ? { background: 'color-mix(in srgb, #4f7a3a 35%, transparent)' } : undefined}
                  onClick={() => setMask((m) => m.map((r, i) => r.map((v, j) => (i === l && j === h ? !v : v))))}>
                  head {h + 1}
                </button>
              ))}
            </span>
          </React.Fragment>
        ))}
      </div>
      <p className="pc-note">
        A real 4-layer GPT with 795,648 parameters runs in your browser: no server.
        Each layer adds to the residual stream; the logit lens decodes it early.
        Turn heads off and watch the prediction and the lens change.
      </p>
    </LabFrame>
  );
}

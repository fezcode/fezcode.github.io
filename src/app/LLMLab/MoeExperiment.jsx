import React, { useMemo, useState } from 'react';
import LabFrame from './LabFrame';
import { route } from './transformerMath';

const TOKENS = ['The', ' king', ' said', ' 3', ' +', ' 4', ' =', ' 7', ' to', ' his', ' def', ' fn', '(', 'x', '):', ' return'];
const EXPERTS = 8;

// Deterministic "router scores" per token: a hash-like pattern with a built-in
// favourite expert, the way an untrained or unbalanced router behaves.
function rawScores(t) {
  return Array.from({ length: EXPERTS }, (_, e) =>
    Math.sin((t + 1) * (e + 3) * 1.7) * 1.2 + (e === 2 ? 1.1 : 0) + (e === 5 ? 0.6 : 0));
}

export default function MoeExperiment({ k, embedded = true }) {
  const k0 = Number(k);
  const [topK, setTopK] = useState(k0 >= 1 && k0 <= 4 ? k0 : 2);
  const [bias, setBias] = useState(() => Array(EXPERTS).fill(0));
  const routes = useMemo(
    () => TOKENS.map((_, t) => route(rawScores(t).map((s, e) => s + bias[e]), topK)),
    [topK, bias],
  );
  const load = Array(EXPERTS).fill(0);
  routes.forEach((r) => r.forEach((c) => { load[c.expert] += 1; }));
  const ideal = (TOKENS.length * topK) / EXPERTS;

  // DeepSeek-V3's auxiliary-loss-free balancing: nudge a per-expert bias up
  // for underused experts and down for overused ones.
  const balanceStep = () => setBias((b) => b.map((x, e) => x + (load[e] < ideal ? 0.15 : load[e] > ideal ? -0.15 : 0)));

  return (
    <LabFrame id="moe-router" embedded={embedded}>
      <div className="lab-row">
        <label className="pc-field">
          <span>Experts per token (top-k): {topK}</span>
          <input type="range" min={1} max={4} value={topK} aria-label="Top k"
            onChange={(e) => setTopK(Number(e.target.value))} />
        </label>
        <div className="pc-actions">
          <button className="pc-primary" onClick={balanceStep}>Balance step</button>
          <button onClick={() => setBias(Array(EXPERTS).fill(0))}>Reset</button>
        </div>
      </div>
      <div className="lab-moe" role="table" aria-label="Expert choices per token">
        {TOKENS.map((tok, t) => (
          <React.Fragment key={t}>
            <span className="lab-mono">{JSON.stringify(tok)}</span>
            <span className="lab-moe-row">
              {Array.from({ length: EXPERTS }, (_, e) => {
                const hit = routes[t].find((c) => c.expert === e);
                return (
                  <span key={e} className={`lab-cell ${hit ? 'is-on' : ''}`}
                    title={hit ? `expert ${e}: weight ${(hit.weight * 100).toFixed(0)}%` : `expert ${e}`}
                    style={hit ? { background: `color-mix(in srgb, #c8862a ${30 + Math.round(hit.weight * 70)}%, transparent)` } : undefined}>
                    {hit ? Math.round(hit.weight * 100) : ''}
                  </span>
                );
              })}
            </span>
          </React.Fragment>
        ))}
        <span className="lab-mono">load</span>
        <span className="lab-moe-row">
          {load.map((n, e) => <span key={e} className="lab-cell lab-mono" title={`expert ${e}`}>{n}</span>)}
        </span>
      </div>
      <p aria-live="polite">
        Each of the {TOKENS.length} tokens uses {topK} of {EXPERTS} experts, so
        only {((topK / EXPERTS) * 100).toFixed(0)}% of the expert weights run
        per token. A fair share would be {ideal.toFixed(1)} tokens per expert;
        the busiest expert has {Math.max(...load)} and the idlest{' '}
        {Math.min(...load)}.
      </p>
      <p className="pc-note">
        The router scores every expert, keeps the top k and renormalises their
        weights. Left alone, routers tend to favour a few experts, which then
        get all the training and all the traffic. A load-balancing loss
        (Switch Transformer, Mixtral) or a per-expert bias nudged after every
        batch (DeepSeek-V3, the “Balance step” button) spreads the work.
      </p>
    </LabFrame>
  );
}

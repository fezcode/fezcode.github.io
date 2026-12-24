import React from 'react';

export default function Mulberry32() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        A pseudorandom number generator small enough to paste into anything. Its
        entire memory is one 32-bit number. Written by Tommy Ettinger, and
        popular in JavaScript because <code>Math.random()</code> cannot be given
        a seed.
      </p>
      <div className="border border-white/10 p-4">
        <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-2">
          The whole generator
        </h4>
        <pre className="text-xs overflow-x-auto">
          {`function mulberry32(state) {
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}`}
        </pre>
        <p className="text-xs text-gray-400 mt-3">
          The first line only counts, in big odd steps. The rest scrambles that
          count until it looks random, then scales it to between 0 and 1.
        </p>
      </div>
      <div className="border border-white/10 p-4">
        <h4 className="text-xs font-bold text-sky-400 uppercase tracking-widest mb-2">
          Same seed, same numbers
        </h4>
        <p className="text-xs text-gray-400">
          Seed <code>1</code> always begins <code>0.627, 0.003, 0.527</code>.
          That is how a game or a generated picture can be rebuilt from one
          short number.
        </p>
      </div>
      <div className="border-l-2 border-white/20 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Limits
        </strong>
        <span className="text-gray-400 text-xs">
          With 32 bits of memory it repeats after about 4.3 billion numbers.
          Fine for art and games, too short for serious simulations, and never
          for secrets: its output is predictable.
        </span>
      </div>
    </div>
  );
}

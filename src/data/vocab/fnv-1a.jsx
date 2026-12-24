import React from 'react';

export default function Fnv1a() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        A tiny hash function that turns any text into a fixed-size number. It is
        named after its authors, Glenn <strong>F</strong>owler, Landon Curt{' '}
        <strong>N</strong>oll and Kiem-Phong <strong>V</strong>o.
      </p>
      <div className="border border-white/10 p-4">
        <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-2">
          The whole algorithm (32-bit)
        </h4>
        <pre className="text-xs overflow-x-auto">
          {`let hash = 2166136261;
for (const byte of bytes) {
  hash ^= byte;
  hash = Math.imul(hash, 16777619);
}
hash >>>= 0;`}
        </pre>
        <p className="text-xs text-gray-400 mt-3">
          Mix in a byte with XOR, multiply by a prime, repeat. The older FNV-1
          multiplies first; the &quot;a&quot; variant swaps the two steps, which
          scatters the last byte better.
        </p>
      </div>
      <div className="border border-white/10 p-4">
        <h4 className="text-xs font-bold text-sky-400 uppercase tracking-widest mb-2">
          One letter apart
        </h4>
        <ul className="text-xs text-gray-400 space-y-1">
          <li>
            <code>cat</code> → <code>06745c07</code>
          </li>
          <li>
            <code>car</code> → <code>047458e1</code>
          </li>
        </ul>
      </div>
      <div className="border-l-2 border-white/20 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Good for, bad for
        </strong>
        <span className="text-gray-400 text-xs">
          Hash tables, checksums and turning a word into a random seed. Never
          passwords or signatures: it is not a cryptographic hash, and making
          two inputs collide on purpose is easy.
        </span>
      </div>
    </div>
  );
}

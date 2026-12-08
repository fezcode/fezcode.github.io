import React from 'react';

export default function CryptographicHash() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        A <strong className="text-current">cryptographic hash function</strong>{' '}
        maps any input, from one byte to a whole disk image, to a fixed-size
        output called a digest or fingerprint. SHA-256 always outputs 32 bytes.
      </p>
      <div className="bg-black p-4 border border-white/10 text-xs space-y-1">
        <div className="text-gray-500">{'//'} change one letter, everything changes</div>
        <div>
          <span className="text-white">SHA256("hello") </span>
          <span className="text-emerald-400 break-all">2cf24dba5fb0a30e…</span>
        </div>
        <div>
          <span className="text-white">SHA256("hellp") </span>
          <span className="text-emerald-400 break-all">fdd7585e08c4e2af…</span>
        </div>
      </div>
      <div className="border border-white/10 p-4 space-y-3 text-xs text-gray-400">
        <h4 className="font-bold text-purple-400 uppercase tracking-widest">
          The properties that matter
        </h4>
        <p>
          <strong className="text-current">Deterministic</strong>: the same
          input always gives the same output.
        </p>
        <p>
          <strong className="text-current">Preimage resistant</strong>: given
          an output, you cannot find an input that produces it. For SHA-256 the
          best known attack is guessing, about 2^256 tries.
        </p>
        <p>
          <strong className="text-current">Collision resistant</strong>: you
          cannot find any two inputs with the same output. The birthday paradox
          makes this the weaker bound, about 2^128 tries.
        </p>
      </div>
      <div className="border-l-2 border-white/20 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Commitments
        </strong>
        <span className="text-gray-400 text-xs">
          Publish the hash of a secret now, reveal the secret later, and anyone
          can check you didn’t change it. PKCE uses exactly this.
        </span>
      </div>
    </div>
  );
}

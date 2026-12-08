import React from 'react';

export default function Entropy() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        In security, <strong className="text-current">entropy</strong> measures
        how unpredictable a secret is, in bits. A secret with <em>n</em> bits of
        entropy is one of 2<sup>n</sup> equally likely values, so an attacker
        needs about 2<sup>n-1</sup> guesses on average.
      </p>
      <div className="bg-black p-4 border border-white/10 text-xs space-y-1">
        <div>
          <span className="text-gray-500">4-digit PIN       </span>
          <span className="text-rose-400">≈ 13 bits</span>
        </div>
        <div>
          <span className="text-gray-500">random 8-char a-z </span>
          <span className="text-amber-400">≈ 38 bits</span>
        </div>
        <div>
          <span className="text-gray-500">32 random bytes   </span>
          <span className="text-emerald-400">256 bits</span>
        </div>
      </div>
      <p className="text-xs text-gray-400">
        Length is not entropy. <code>aaaaaaaaaaaa</code> is long and has none.
        Entropy comes from how the secret was <em>chosen</em>, which is why the
        source of randomness matters.
      </p>
      <div className="border-l-2 border-white/20 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Use a CSPRNG
        </strong>
        <span className="text-gray-400 text-xs">
          A cryptographically secure random generator, such as{' '}
          <code>crypto.getRandomValues</code> or Go’s <code>crypto/rand</code>.{' '}
          <code>Math.random()</code> is fast but predictable, and its output can
          be reconstructed from a few samples.
        </span>
      </div>
    </div>
  );
}

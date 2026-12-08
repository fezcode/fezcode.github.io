import React from 'react';

export default function Base64Url() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Base64</strong> writes arbitrary bytes
        using 64 printable characters, so binary data can travel through
        text-only places. Each character carries 6 bits, so 3 bytes (24 bits)
        become 4 characters.
      </p>
      <p>
        <strong className="text-current">Base64URL</strong> is the variant that
        is safe inside URLs and filenames (RFC 4648, section 5):
      </p>
      <div className="bg-black p-4 border border-white/10 text-xs space-y-1">
        <div>
          <span className="text-gray-500">+ becomes </span>
          <span className="text-emerald-400">-</span>
        </div>
        <div>
          <span className="text-gray-500">/ becomes </span>
          <span className="text-emerald-400">_</span>
        </div>
        <div>
          <span className="text-gray-500">trailing = padding is </span>
          <span className="text-emerald-400">dropped</span>
        </div>
      </div>
      <p className="text-xs text-gray-400">
        In standard Base64, <code>+</code>, <code>/</code> and <code>=</code>{' '}
        all mean something in a URL and would need percent-escaping. A SHA-256
        hash (32 bytes, 256 bits) needs 256 / 6 = 42.67, so 43 Base64URL
        characters.
      </p>
      <div className="border-l-2 border-white/20 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Not encryption
        </strong>
        <span className="text-gray-400 text-xs">
          Base64 hides nothing. Anyone can decode it. It changes how bytes are
          written, not who can read them.
        </span>
      </div>
    </div>
  );
}

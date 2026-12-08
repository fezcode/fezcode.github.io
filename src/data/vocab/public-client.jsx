import React from 'react';

export default function PublicClient() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        OAuth sorts apps by one question: <em>can it keep a secret?</em>
      </p>
      <div className="border border-white/10 p-4">
        <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-2">
          Confidential client
        </h4>
        <p className="text-xs text-gray-400">
          Code runs on a server you control, such as a classic web backend. It
          can hold a <code>client_secret</code> and prove its identity at the
          token endpoint.
        </p>
      </div>
      <div className="border border-white/10 p-4">
        <h4 className="text-xs font-bold text-rose-400 uppercase tracking-widest mb-2">
          Public client
        </h4>
        <p className="text-xs text-gray-400">
          Code runs on the user’s device: phone apps, single-page apps, desktop
          apps, CLIs. Every user has a copy, so any embedded secret can be
          extracted with a decompiler or DevTools. It gets a public{' '}
          <code>client_id</code> and no secret.
        </p>
      </div>
      <div className="border-l-2 border-white/20 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Why it matters
        </strong>
        <span className="text-gray-400 text-xs">
          Without a secret, the token endpoint cannot tell the real app from an
          impostor holding a stolen code. PKCE was invented to close that gap.
        </span>
      </div>
    </div>
  );
}

import React from 'react';

export default function RedirectUri() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        The <strong className="text-current">redirect URI</strong> is where the
        authorization server sends the browser after you approve, carrying the
        authorization code. The app registers it in advance, and the server
        should only accept an exact match.
      </p>
      <div className="bg-black p-4 border border-white/10 text-xs space-y-2">
        <div>
          <span className="text-gray-500">web app  </span>
          <span className="text-emerald-400 break-all">
            https://photoprint.app/callback
          </span>
        </div>
        <div>
          <span className="text-gray-500">claimed  </span>
          <span className="text-emerald-400 break-all">
            https://photoprint.app/oauth (App Link / Universal Link)
          </span>
        </div>
        <div>
          <span className="text-gray-500">custom   </span>
          <span className="text-amber-400 break-all">photoprint://callback</span>
        </div>
        <div>
          <span className="text-gray-500">loopback </span>
          <span className="text-emerald-400 break-all">
            http://127.0.0.1:53682/callback
          </span>
        </div>
      </div>
      <p className="text-xs text-gray-400">
        The last three are for native apps (RFC 8252). A{' '}
        <strong className="text-current">claimed https</strong> link is
        verified by the OS against a file on the domain, so only the real app
        can receive it. A <strong className="text-current">custom scheme</strong>{' '}
        like <code>photoprint://</code> can be registered by any app, which is
        why it can be hijacked. A <strong className="text-current">loopback</strong>{' '}
        address is how desktop apps and CLIs receive the code.
      </p>
      <div className="border-l-2 border-white/20 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Why exact matching
        </strong>
        <span className="text-gray-400 text-xs">
          If the server allowed wildcards or prefixes, an attacker could set
          the redirect to a page they control and collect codes there.
        </span>
      </div>
    </div>
  );
}

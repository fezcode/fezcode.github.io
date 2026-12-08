import React from 'react';

export default function FrontChannel() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        Two ways a message can get from one server to another in a web
        protocol:
      </p>
      <div className="border border-white/10 p-4">
        <h4 className="text-xs font-bold text-amber-400 uppercase tracking-widest mb-2">
          Front channel
        </h4>
        <p className="text-xs text-gray-400">
          Through the user’s browser, usually as a redirect URL. Easy and
          universal, but URLs are copied everywhere: browser history, server and
          proxy logs, the <code>Referer</code> header, extensions, screenshots.
          Treat anything here as potentially public.
        </p>
      </div>
      <div className="border border-white/10 p-4">
        <h4 className="text-xs font-bold text-blue-400 uppercase tracking-widest mb-2">
          Back channel
        </h4>
        <p className="text-xs text-gray-400">
          A direct HTTPS request from one server to the other. The browser is
          not involved, TLS protects it, and both ends can authenticate.
          Secrets belong here.
        </p>
      </div>
      <p className="text-xs text-gray-400">
        OAuth’s design follows from this split: only a short-lived,
        single-use code crosses the front channel. Tokens, client secrets and
        PKCE verifiers stay on the back channel.
      </p>
    </div>
  );
}

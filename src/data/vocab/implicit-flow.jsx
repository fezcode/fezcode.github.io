import React from 'react';

export default function ImplicitFlow() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        The <strong className="text-current">implicit flow</strong> was OAuth
        2.0’s original answer for browser apps. Instead of returning a code to
        exchange, the authorization server put the access token directly in the
        redirect URL’s fragment:
      </p>
      <div className="bg-black p-4 border border-white/10 text-xs">
        <div className="text-rose-400 break-all">
          https://app.example/callback#access_token=eyJ…&amp;expires_in=3600
        </div>
      </div>
      <p className="text-xs text-gray-400">
        It existed because, in 2012, browser JavaScript could not easily make
        cross-origin POST requests (CORS was not yet everywhere), and a browser
        app could not keep a client secret anyway.
      </p>
      <div className="border-l-2 border-rose-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Deprecated
        </strong>
        <span className="text-gray-400 text-xs">
          The token itself travels the front channel, where it can leak through
          history, extensions or injected scripts, and nothing binds it to the
          app that asked. The OAuth security best practice (RFC 9700) says not
          to use it, and OAuth 2.1 removes it. Use the authorization code flow
          with PKCE instead.
        </span>
      </div>
    </div>
  );
}

import React from 'react';

export default function AccessToken() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        An <strong className="text-current">access token</strong> is a string
        an app sends with each API request to prove it was granted access. In
        OAuth it is the “valet key”: it opens some doors, for a while, and can
        be cancelled on its own.
      </p>
      <ul className="space-y-3 text-xs text-gray-400">
        <li>
          <strong className="text-current">Scoped</strong>: it carries a list of
          allowed actions, such as <code>photos.read</code>, and nothing more.
        </li>
        <li>
          <strong className="text-current">Short-lived</strong>: typically
          minutes to an hour.
        </li>
        <li>
          <strong className="text-current">Bearer</strong>: whoever holds it can
          use it, like cash. That is why it must never leak.
        </li>
      </ul>
      <div className="bg-black p-4 border border-white/10 text-xs">
        <div className="text-gray-500 mb-2">{'//'} sent on every API call</div>
        <div className="text-emerald-400 break-all">
          Authorization: Bearer eyJhbGciOiJSUzI1NiJ9…
        </div>
      </div>
      <div className="border-l-2 border-white/20 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Refresh tokens
        </strong>
        <span className="text-gray-400 text-xs">
          A longer-lived companion token. When the access token expires, the
          app trades the refresh token for a new one without asking you to log
          in again.
        </span>
      </div>
    </div>
  );
}

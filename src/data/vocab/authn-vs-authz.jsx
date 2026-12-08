import React from 'react';

export default function AuthnVsAuthz() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        Two words that look alike and are constantly confused:
      </p>
      <div className="grid grid-cols-1 gap-4">
        <div className="border border-white/10 p-4">
          <h4 className="text-xs font-bold text-amber-400 uppercase tracking-widest mb-2">
            Authentication (AuthN)
          </h4>
          <p className="text-xs text-gray-400">
            <em>Who are you?</em> Proving identity: a password, a passkey, a
            fingerprint. Answered by a login.
          </p>
        </div>
        <div className="border border-white/10 p-4">
          <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-2">
            Authorization (AuthZ)
          </h4>
          <p className="text-xs text-gray-400">
            <em>What may you do?</em> Permissions: read these photos, but not
            delete them. Answered by a policy or a token.
          </p>
        </div>
      </div>
      <p>
        A hotel makes it concrete: the front desk checks your passport
        (authentication), then gives you a key card that opens room 412 and
        the gym but not room 413 (authorization).
      </p>
      <div className="border-l-2 border-white/20 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          OAuth vs OpenID Connect
        </strong>
        <span className="text-gray-400 text-xs">
          OAuth 2.0 is an authorization protocol: it hands out access tokens.
          “Log in with Google” needs authentication too, so OpenID Connect adds
          an ID token on top of OAuth that says who the user is.
        </span>
      </div>
    </div>
  );
}

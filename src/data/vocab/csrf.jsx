import React from 'react';

export default function Csrf() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Cross-Site Request Forgery (CSRF)</strong>{' '}
        tricks your browser into sending a request you never meant to send, to
        a site where you are already logged in. The browser attaches your
        cookies automatically, so the site thinks it was you.
      </p>
      <div className="bg-black p-4 border border-white/10 text-xs">
        <div className="text-gray-500 mb-2">{'//'} hidden on evil.example</div>
        <div className="text-rose-400 break-all">
          {'<img src="https://bank.example/transfer?to=mallory&amount=500">'}
        </div>
      </div>
      <p>
        <strong className="text-current">In OAuth</strong> the forged request
        is the callback: the attacker sends your browser to{' '}
        <code>/callback?code=ATTACKERS_CODE</code>. Your account at the app
        ends up linked to <em>their</em> photos or <em>their</em> storage, so
        whatever you upload goes to them.
      </p>
      <div className="border-l-2 border-white/20 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          The defense
        </strong>
        <span className="text-gray-400 text-xs">
          A random value the attacker cannot know, created when you start and
          checked when you return: the <code>state</code> parameter, or PKCE’s
          verifier, which the attacker’s code was never paired with.
        </span>
      </div>
    </div>
  );
}

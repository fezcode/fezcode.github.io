import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function WillfulBlindness() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Willful blindness</strong> is the legal
        name for avoiding the truth on purpose. In many courts, someone who
        deliberately kept themselves from learning a fact can be treated as if
        they knew it.
      </p>

      <p>
        The classic case is a courier who is paid far too much to carry a sealed
        bag, guesses what is inside and takes care not to ask.
      </p>

      <div className="border-l-2 border-sky-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          The test
        </strong>
        <span className="text-gray-400 text-xs">
          In <em>Global-Tech v. SEB</em> (2011), the US Supreme Court set two
          conditions: the person believed the fact was very likely true, and
          they took deliberate steps to avoid confirming it. Being careless is
          not enough.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">See also:</span>
        <MarkdownLink
          href="/vocab/willful-ignorance"
          className="text-sky-400 hover:underline"
        >
          Willful Ignorance
        </MarkdownLink>
        <MarkdownLink
          href="/vocab/ostrichism"
          className="text-sky-400 hover:underline"
        >
          Ostrichism
        </MarkdownLink>
      </div>
    </div>
  );
}

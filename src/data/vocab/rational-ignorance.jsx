import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function RationalIgnorance() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Rational ignorance</strong> is not
        learning something because finding out would cost more than knowing it
        is worth.
      </p>

      <p>
        Nobody reads every terms of service. The hours are certain, and the
        benefit is small and unlikely.
      </p>

      <div className="border-l-2 border-sky-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Where it comes from
        </strong>
        <span className="text-gray-400 text-xs">
          The economist Anthony Downs described it in{' '}
          <em>An Economic Theory of Democracy</em> (1957). One vote almost never
          decides an election, so a voter gains little from studying every
          policy. Each choice is sensible, but together they make a poorly
          informed public.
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
      </div>
    </div>
  );
}

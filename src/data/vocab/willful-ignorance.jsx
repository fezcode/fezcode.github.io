import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function WillfulIgnorance() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Willful ignorance</strong> is choosing
        not to know something you could easily find out, usually because the
        answer would be uncomfortable or would oblige you to act.
      </p>

      <p>
        It differs from plain ignorance, where you simply never learned. Here
        you suspect there is something to learn, and you look away.
      </p>

      <div className="border-l-2 border-sky-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          An example
        </strong>
        <span className="text-gray-400 text-xs">
          Someone never asks why a watch is so cheap. They have not lied to
          anyone, but they made sure they would never have to.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">See also:</span>
        <MarkdownLink
          href="/vocab/willful-blindness"
          className="text-sky-400 hover:underline"
        >
          Willful Blindness
        </MarkdownLink>
        <MarkdownLink
          href="/vocab/ostrichism"
          className="text-sky-400 hover:underline"
        >
          Ostrichism
        </MarkdownLink>
        <MarkdownLink
          href="/vocab/rational-ignorance"
          className="text-sky-400 hover:underline"
        >
          Rational Ignorance
        </MarkdownLink>
      </div>
    </div>
  );
}

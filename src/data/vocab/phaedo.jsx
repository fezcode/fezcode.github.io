import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function Phaedo() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Phaedo</strong> is a dialogue by Plato
        describing the last day of Socrates in 399 BC. Sitting in prison with
        his friends, Socrates gives a series of arguments that the soul is
        immortal, and then calmly drinks the hemlock.
      </p>

      <p>
        It was the natural book for a philosopher about to die. Plutarch says
        that on his last night in Utica, Cato read it through twice before
        taking his own life. The scene made Cato a Stoic hero and a favourite
        subject for painters.
      </p>

      <div className="border-l-2 border-emerald-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Main claim
        </strong>
        <span className="text-gray-400 text-xs">
          A philosopher should not fear death, because death frees the soul from
          the body.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">See also:</span>
        <MarkdownLink
          href="/vocab/utica"
          className="text-emerald-400 hover:underline"
        >
          Utica
        </MarkdownLink>
        <MarkdownLink
          href="/vocab/theory-of-forms"
          className="text-emerald-400 hover:underline"
        >
          Theory of Forms
        </MarkdownLink>
        <MarkdownLink
          href="/vocab/plutarch"
          className="text-emerald-400 hover:underline"
        >
          Plutarch
        </MarkdownLink>
      </div>
    </div>
  );
}

import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function Clementia() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Clementia</strong> is Latin for mercy
        or clemency. Caesar made it his policy in the civil war: instead of
        killing defeated opponents, as earlier victors had done, he pardoned
        them and often gave them back their careers.
      </p>

      <p>
        It was generous and it was also political. A pardon can only be given by
        someone with the power to punish, so every Roman who accepted one was
        admitting that Caesar was his superior. That is why Cato refused it.
        Near the end of Caesar’s life the Senate even voted a temple to his
        clemency.
      </p>

      <div className="border-l-2 border-emerald-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          The irony
        </strong>
        <span className="text-gray-400 text-xs">
          Several of the men who stabbed Caesar in 44 BC, Brutus among them,
          were men he had pardoned.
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
          href="/vocab/anticato"
          className="text-emerald-400 hover:underline"
        >
          Anticato
        </MarkdownLink>
      </div>
    </div>
  );
}

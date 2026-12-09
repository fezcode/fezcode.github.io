import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function CatilineConspiracy() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        The <strong className="text-current">Catiline conspiracy</strong> was a
        plot in 63 BC to seize power in Rome by force. Its leader, Lucius
        Sergius Catilina, was a bankrupt aristocrat who had lost the election
        for consul and promised his followers that all debts would be cancelled.
      </p>

      <div className="border-l-2 border-amber-500/50 pl-4 py-1 italic opacity-70 text-xs">
        “How long, Catiline, will you go on abusing our patience?” (Cicero,
        opening his first speech against him)
      </div>

      <p>
        The consul Cicero exposed the plot in the Senate. Five conspirators were
        caught in Rome, and on 5 December 63 BC the Senate debated what to do
        with them. Caesar argued for life imprisonment; Cato argued for death
        and won. They were executed the same day, without a trial. Catiline died
        fighting at the head of his army a few weeks later.
      </p>

      <div className="border-l-2 border-emerald-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Why it mattered
        </strong>
        <span className="text-gray-400 text-xs">
          Executing citizens without trial haunted Roman politics for years.
          Cicero was later exiled for it.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">See also:</span>
        <MarkdownLink
          href="/vocab/sallust"
          className="text-emerald-400 hover:underline"
        >
          Sallust
        </MarkdownLink>
        <MarkdownLink
          href="/vocab/consul"
          className="text-emerald-400 hover:underline"
        >
          Consul
        </MarkdownLink>
      </div>
    </div>
  );
}

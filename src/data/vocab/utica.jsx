import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function Utica() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Utica</strong> was an ancient port city
        in North Africa, in what is now Tunisia. Founded by Phoenicians, it was
        older than its neighbour Carthage, and after Rome destroyed Carthage in
        146 BC it became the capital of the Roman province of Africa.
      </p>

      <p>
        After Caesar beat the last republican army at Thapsus in April 46 BC,
        Cato was in command of Utica. He organised ships so that others could
        escape, and then killed himself rather than be pardoned. He has been
        known ever since as Cato Uticensis, “Cato of Utica”.
      </p>

      <div className="border-l-2 border-emerald-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Today
        </strong>
        <span className="text-gray-400 text-xs">
          The river silted up the harbour long ago; the ruins now lie several
          kilometres inland.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">See also:</span>
        <MarkdownLink
          href="/vocab/clementia"
          className="text-emerald-400 hover:underline"
        >
          Clementia
        </MarkdownLink>
        <MarkdownLink
          href="/vocab/phaedo"
          className="text-emerald-400 hover:underline"
        >
          Phaedo
        </MarkdownLink>
      </div>
    </div>
  );
}

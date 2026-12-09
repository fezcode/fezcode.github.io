import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function Consul() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        A <strong className="text-current">consul</strong> held the highest
        elected office of the Roman Republic. Two consuls were chosen every
        year. They led the Senate and commanded the armies, and each could veto
        the other, so that no single man held the power of the old kings.
      </p>

      <p>
        Romans dated their years by the two consuls’ names. Caesar was consul in
        59 BC with Bibulus, a rival who was pushed aside so completely that
        people joked it was the consulship “of Julius and Caesar”.
      </p>

      <div className="border-l-2 border-emerald-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          After the Republic
        </strong>
        <span className="text-gray-400 text-xs">
          The emperors kept the title, but it became an honour without real
          power.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">See also:</span>
        <MarkdownLink
          href="/vocab/filibuster"
          className="text-emerald-400 hover:underline"
        >
          Filibuster
        </MarkdownLink>
        <MarkdownLink
          href="/vocab/pompey"
          className="text-emerald-400 hover:underline"
        >
          Pompey
        </MarkdownLink>
      </div>
    </div>
  );
}

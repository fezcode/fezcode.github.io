import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function Servilia() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Servilia</strong> (about 100 BC to
        after 42 BC) was a Roman noblewoman who stood at the centre of the
        Republic’s last generation: she was the elder half-sister of Cato, the
        long-time lover of Caesar, and the mother of Marcus Brutus.
      </p>

      <p>
        Her affair with Caesar lasted for decades and was an open secret.
        Suetonius says he gave her a pearl worth six million sesterces. In 63 BC
        a love letter from her was handed to Caesar in the middle of a Senate
        debate, and Cato, suspecting a plot, forced him to show it.
      </p>

      <div className="border-l-2 border-emerald-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          The twist
        </strong>
        <span className="text-gray-400 text-xs">
          Her son Brutus led the conspiracy that killed Caesar on the Ides of
          March, 44 BC.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">See also:</span>
        <MarkdownLink
          href="/vocab/catiline-conspiracy"
          className="text-emerald-400 hover:underline"
        >
          Catiline Conspiracy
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

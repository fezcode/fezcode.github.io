import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function Plutarch() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Plutarch</strong> (about AD 46 to after
        119) was a Greek writer from the small town of Chaeronea, and for many
        years a priest at Delphi. He is best known for the “Parallel Lives”,
        biographies of famous Greeks and Romans arranged in pairs.
      </p>

      <p>
        He wrote about a century and a half after Caesar and Cato, drawing on
        sources now lost. Most of the personal stories about them come from him:
        the love letter in the Senate, Cato’s last night, Caesar’s remark on
        hearing of his death. Shakespeare took his Roman plays largely from
        Plutarch.
      </p>

      <div className="border-l-2 border-emerald-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          His aim
        </strong>
        <span className="text-gray-400 text-xs">
          He said he was writing lives, not histories: a small remark or a joke
          often reveals character better than a battle.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">See also:</span>
        <MarkdownLink
          href="/vocab/suetonius"
          className="text-emerald-400 hover:underline"
        >
          Suetonius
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

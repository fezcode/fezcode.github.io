import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function Anticato() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Anticato</strong> was a pamphlet in two
        books that Caesar wrote around 45 BC, attacking the character of the
        dead Cato. It answered a short work by Cicero, simply called “Cato”,
        which had praised him as a model Roman.
      </p>

      <p>
        Caesar wrote it while on campaign in Spain. It apparently accused Cato
        of drunkenness, greed and odd behaviour in his private life. It is lost;
        only a few fragments and descriptions survive.
      </p>

      <div className="border-l-2 border-emerald-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          What it shows
        </strong>
        <span className="text-gray-400 text-xs">
          The most powerful man in the world felt he had to argue with a dead
          opponent. The attack did nothing to dent Cato’s reputation.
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
          href="/vocab/plutarch"
          className="text-emerald-400 hover:underline"
        >
          Plutarch
        </MarkdownLink>
      </div>
    </div>
  );
}

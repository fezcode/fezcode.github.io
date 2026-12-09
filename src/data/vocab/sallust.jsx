import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function Sallust() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Sallust</strong> (Gaius Sallustius
        Crispus, 86 to about 35 BC) was a Roman politician who turned historian.
        He supported Caesar in the civil war, governed a province in Africa, was
        accused of plundering it, and retired to write.
      </p>

      <div className="border-l-2 border-amber-500/50 pl-4 py-1 italic opacity-70 text-xs">
        “He preferred to be good rather than to seem good.” (Sallust on Cato)
      </div>

      <p>
        Two short works survive complete: one on the Catiline conspiracy and one
        on the war against the African king Jugurtha. In the first he sets
        Caesar and Cato side by side as the two great men of his time, and,
        though he was Caesar’s man, gives Cato the more admiring portrait.
      </p>

      <div className="border-l-2 border-emerald-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          His theme
        </strong>
        <span className="text-gray-400 text-xs">
          Rome was ruined from within, by greed and ambition, once it had no
          enemies left to fear.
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
      </div>
    </div>
  );
}

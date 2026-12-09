import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function Pompey() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Pompey</strong> (Gnaeus Pompeius
        Magnus, 106 to 48 BC) was the most celebrated Roman general of his day,
        having cleared the Mediterranean of pirates and conquered much of the
        East before he was forty-five.
      </p>

      <p>
        Around 60 BC he made a private alliance with Caesar and Crassus, now
        called the First Triumvirate, and married Caesar’s daughter Julia. After
        Julia and Crassus died the alliance fell apart, and when Caesar crossed
        the Rubicon it was Pompey who led the Senate’s side. He lost the battle
        of Pharsalus in 48 BC, fled to Egypt, and was murdered as he stepped
        ashore.
      </p>

      <div className="border-l-2 border-emerald-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Cato’s view
        </strong>
        <span className="text-gray-400 text-xs">
          Cato distrusted Pompey for years and joined him only because the
          alternative was Caesar.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">See also:</span>
        <MarkdownLink
          href="/vocab/rubicon"
          className="text-emerald-400 hover:underline"
        >
          Rubicon
        </MarkdownLink>
        <MarkdownLink
          href="/vocab/lucan"
          className="text-emerald-400 hover:underline"
        >
          Lucan
        </MarkdownLink>
      </div>
    </div>
  );
}

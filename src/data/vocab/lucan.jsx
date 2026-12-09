import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function Lucan() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Lucan</strong> (Marcus Annaeus Lucanus,
        AD 39 to 65) was a Roman poet and the nephew of the philosopher Seneca.
        His one surviving work is an epic on the civil war between Caesar and
        Pompey, known as the “Pharsalia” or “On the Civil War”.
      </p>

      <div className="border-l-2 border-amber-500/50 pl-4 py-1 italic opacity-70 text-xs">
        “The winning cause pleased the gods, but the losing one pleased Cato.”
      </div>

      <p>
        The poem has no gods directing events and no real hero. Caesar is a
        destructive force, Pompey a tired shadow of his own fame, and Cato the
        one man of principle. It breaks off unfinished in its tenth book.
      </p>

      <div className="border-l-2 border-emerald-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          His end
        </strong>
        <span className="text-gray-400 text-xs">
          Lucan fell out with the emperor Nero, joined a conspiracy against him,
          and was forced to kill himself at twenty-five.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">See also:</span>
        <MarkdownLink
          href="/vocab/pompey"
          className="text-emerald-400 hover:underline"
        >
          Pompey
        </MarkdownLink>
        <MarkdownLink
          href="/vocab/utica"
          className="text-emerald-400 hover:underline"
        >
          Utica
        </MarkdownLink>
      </div>
    </div>
  );
}

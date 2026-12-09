import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function Rubicon() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        The <strong className="text-current">Rubicon</strong> is a small river
        in north-eastern Italy. In the late Republic it marked the border
        between the province of Cisalpine Gaul and Italy proper, and a governor
        who brought his army across it was, by law, making war on Rome.
      </p>

      <div className="border-l-2 border-amber-500/50 pl-4 py-1 italic opacity-70 text-xs">
        “The die is cast.” (Caesar at the river, according to Suetonius;
        Plutarch says he said it in Greek)
      </div>

      <p>
        In January 49 BC Caesar crossed it with a single legion, the Thirteenth,
        and the civil war against Pompey and the Senate began. He was master of
        Rome within months.
      </p>

      <div className="border-l-2 border-emerald-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          The phrase
        </strong>
        <span className="text-gray-400 text-xs">
          “Crossing the Rubicon” now means taking a step that cannot be undone.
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
          href="/vocab/suetonius"
          className="text-emerald-400 hover:underline"
        >
          Suetonius
        </MarkdownLink>
      </div>
    </div>
  );
}

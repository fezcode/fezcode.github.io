import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function Suetonius() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Suetonius</strong> (about AD 69 to
        after 122) was a Roman scholar who served as a secretary to the emperor
        Hadrian, which gave him access to the imperial archives. His surviving
        work is “The Twelve Caesars”, biographies running from Julius Caesar to
        Domitian.
      </p>

      <div className="border-l-2 border-amber-500/50 pl-4 py-1 italic opacity-70 text-xs">
        “Caesar was the only man who set out to overthrow the state while
        sober.” (Cato, as reported by Suetonius)
      </div>

      <p>
        He arranges each life by topic rather than in order of time: ancestry,
        career, appearance, habits, vices, death. He loved gossip and recorded
        it without much filtering, which makes him less reliable and far more
        entertaining than most ancient historians.
      </p>

      <div className="border-l-2 border-emerald-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Worth knowing
        </strong>
        <span className="text-gray-400 text-xs">
          Many of the best-known anecdotes about the emperors come from him
          alone.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">See also:</span>
        <MarkdownLink
          href="/vocab/plutarch"
          className="text-emerald-400 hover:underline"
        >
          Plutarch
        </MarkdownLink>
        <MarkdownLink
          href="/vocab/rubicon"
          className="text-emerald-400 hover:underline"
        >
          Rubicon
        </MarkdownLink>
      </div>
    </div>
  );
}

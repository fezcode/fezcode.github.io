import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function Filibuster() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        A <strong className="text-current">filibuster</strong> is the tactic of
        blocking a vote by talking until time runs out. The word comes from the
        Dutch “vrijbuiter” (freebooter, a pirate) by way of Spanish
        “filibustero”, and was first applied to obstruction in the United States
        Senate in the 1850s.
      </p>

      <p>
        Cato the Younger is the earliest practitioner we know by name. Roman
        senators could speak for as long as they liked, and the Senate had to
        finish its business by nightfall, so he would simply talk until sunset.
        He used it against Caesar more than once, most famously in 59 BC, when
        Caesar had him hauled off to prison in the middle of a speech.
      </p>

      <div className="border-l-2 border-emerald-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          The idea
        </strong>
        <span className="text-gray-400 text-xs">
          A rule meant to protect debate, used to prevent a decision.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">See also:</span>
        <MarkdownLink
          href="/vocab/consul"
          className="text-emerald-400 hover:underline"
        >
          Consul
        </MarkdownLink>
      </div>
    </div>
  );
}

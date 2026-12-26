import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function PathologicalAltruism() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Pathological altruism</strong> is help
        that does harm: a sincere attempt to do good that hurts the person being
        helped, the helper or someone else, in a way an outsider could have seen
        coming.
      </p>

      <p>
        Giving money to an addicted relative is the classic example. The care is
        real, and so is the damage.
      </p>

      <div className="border-l-2 border-sky-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Where it comes from
        </strong>
        <span className="text-gray-400 text-xs">
          The engineer Barbara Oakley made the term widely known with the essay
          collection <em>Pathological Altruism</em> (2012). Her point is that
          good intentions feel like proof of good results, so nobody checks.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">See also:</span>
        <MarkdownLink
          href="/vocab/utilitarianism"
          className="text-sky-400 hover:underline"
        >
          Utilitarianism
        </MarkdownLink>
      </div>
    </div>
  );
}

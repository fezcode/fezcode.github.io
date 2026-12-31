import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function ReactiveAbuse() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Reactive abuse</strong> is when someone
        who is being abused gets pushed to their limit and finally lashes out at
        the person abusing them. They might shout, insult, threaten or hit back.
      </p>

      <p>
        The abuser can then point at that one moment and leave out everything
        that led to it: &quot;See? You are the abusive one.&quot;
      </p>

      <div className="border-l-2 border-rose-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          A misleading name
        </strong>
        <span className="text-gray-400 text-xs">
          Abuse is a pattern of power and control over another person. The US
          National Domestic Violence Hotline says that defending yourself from
          an abusive partner is not abuse, because you are trying to get your
          own power back, not to control someone else.
        </span>
      </div>

      <p>
        So one outburst says little by itself. The better question is who holds
        the power, and who is afraid of whom, the rest of the time.
      </p>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">Source:</span>
        <MarkdownLink
          href="https://www.thehotline.org/resources/what-is-reactive-abuse/"
          className="text-rose-400 hover:underline"
        >
          The Hotline
        </MarkdownLink>
      </div>
    </div>
  );
}

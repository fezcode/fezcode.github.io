import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function Ostrichism() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Ostrichism</strong> is dealing with a
        problem by refusing to look at it, like the ostrich that supposedly
        buries its head in the sand.
      </p>

      <p>
        The unopened bill and the ignored warning light are both ostrichism. The
        word is rare, and lighter in tone than willful ignorance.
      </p>

      <div className="border-l-2 border-sky-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          Unfair to ostriches
        </strong>
        <span className="text-gray-400 text-xs">
          They do not bury their heads. They lower them to the ground to feed
          and to turn the eggs in their nests, which are shallow holes in the
          ground. From far away it can look as if the head has disappeared.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">See also:</span>
        <MarkdownLink
          href="/vocab/willful-ignorance"
          className="text-sky-400 hover:underline"
        >
          Willful Ignorance
        </MarkdownLink>
        <MarkdownLink
          href="/vocab/willful-blindness"
          className="text-sky-400 hover:underline"
        >
          Willful Blindness
        </MarkdownLink>
      </div>
    </div>
  );
}

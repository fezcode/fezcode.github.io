import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function Crescendo() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Crescendo</strong> is a gradual
        increase in loudness in a piece of music. The word is Italian for
        &quot;growing&quot;, from <em>crescere</em>, &quot;to grow&quot;.
      </p>

      <div className="border-l-2 border-orange-500/50 pl-4 py-1 italic opacity-70 text-xs">
        &quot;Softly at first, then louder, and louder still.&quot;
      </div>

      <p>
        In a score it is written as <em>cresc.</em> or drawn as a widening
        wedge (&lt;) under the notes, sometimes called a hairpin. Its opposite
        is the <em>decrescendo</em> or <em>diminuendo</em>, a gradual softening,
        drawn as a closing wedge (&gt;).
      </p>

      <p>
        Outside music, people often say something &quot;reached a
        crescendo&quot; to mean it hit its peak. Strictly, the crescendo is the
        build-up itself, not the loudest moment at the end of it.
      </p>

      <div className="flex flex-col gap-4 pt-4 border-t border-current/10">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest font-bold">
          <span>See also:</span>
          <MarkdownLink
            href="/vocab/legato"
            className="text-blue-400 hover:underline"
            width={600}
          >
            Legato
          </MarkdownLink>
          <MarkdownLink
            href="/vocab/tremolo"
            className="text-blue-400 hover:underline"
            width={600}
          >
            Tremolo
          </MarkdownLink>
        </div>
      </div>
    </div>
  );
}

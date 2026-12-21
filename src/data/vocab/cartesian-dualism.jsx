import React from 'react';
import MarkdownLink from '../../components/MarkdownLink';

export default function CartesianDualism() {
  return (
    <div className="space-y-6 font-mono text-sm leading-relaxed">
      <p>
        <strong className="text-current">Cartesian dualism</strong> is René
        Descartes&apos; view that a person is made of two different kinds of
        thing: a mind and a body. He set it out in his{' '}
        <em>Meditations on First Philosophy</em> (1641).
      </p>

      <ul className="space-y-2 list-none pl-0">
        <li>
          <strong className="text-current">Res cogitans</strong>, the
          &quot;thinking thing&quot;: the mind. It thinks, doubts and wills, and
          it takes up no space.
        </li>
        <li>
          <strong className="text-current">Res extensa</strong>, the
          &quot;extended thing&quot;: matter, the body included. It has size and
          shape, and it follows the laws of physics.
        </li>
      </ul>

      <p>
        His argument: he could doubt that he had a body, but he could not doubt
        that he was thinking. So the mind must be something separate from the
        body.
      </p>

      <div className="border-l-2 border-sky-500/50 pl-4 py-1">
        <strong className="text-current uppercase tracking-wider text-xs block mb-1">
          The problem
        </strong>
        <span className="text-gray-400 text-xs">
          If the mind takes up no space, how does it move an arm? Princess
          Elisabeth of Bohemia put this to Descartes in her letters of 1643. His
          answer was that the two meet in the pineal gland, a small gland in the
          middle of the brain. Few people were convinced.
        </span>
      </div>

      <p>
        This is the mind–body problem, and it is still open. In{' '}
        <em>The Concept of Mind</em> (1949), Gilbert Ryle mocked Descartes&apos;
        picture as &quot;the ghost in the machine&quot;.
      </p>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 border-t border-current/10 text-xs uppercase tracking-widest font-bold">
        <span className="opacity-50">See also:</span>
        <MarkdownLink
          href="/vocab/cogito-ergo-sum"
          className="text-sky-400 hover:underline"
        >
          Cogito, ergo sum
        </MarkdownLink>
        <MarkdownLink
          href="/vocab/qualia"
          className="text-sky-400 hover:underline"
        >
          Qualia
        </MarkdownLink>
        <MarkdownLink
          href="/vocab/solipsism"
          className="text-sky-400 hover:underline"
        >
          Solipsism
        </MarkdownLink>
      </div>
    </div>
  );
}

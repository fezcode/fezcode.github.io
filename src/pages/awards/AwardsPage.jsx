import React from 'react';
import { Link } from 'react-router-dom';
import { LockIcon } from '@phosphor-icons/react';
import AwardsFrame, { AwardsMessage } from './AwardsFrame';
import { useAwards } from './useAwards';
import { AWARDS_DESCRIPTION } from './yearSeo';
import './hub.css';

// Leaves in the window light over 2026: x, y, length, angle.
const LEAVES = [
  [420, 40, 74, 24],
  [505, 96, 60, -18],
  [585, 34, 82, 40],
  [660, 120, 66, 8],
  [728, 58, 78, -32],
  [812, 104, 70, 20],
  [874, 36, 60, -8],
  [560, 176, 54, 34],
  [770, 188, 62, -22],
  [452, 164, 50, 4],
];

/** Morning light through a window, falling on the painted wall. */
function WindowLight() {
  return (
    <svg
      className="aw-light"
      viewBox="0 0 1000 400"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g className="aw-light-panes">
        <path
          fillRule="evenodd"
          d="M-400-100H1400V500H-400ZM330 20 500 20 590 180 420 180ZM520 20 690 20 780 180 610 180ZM710 20 880 20 970 180 800 180ZM431 200 601 200 691 360 521 360ZM621 200 791 200 881 360 711 360ZM811 200 981 200 1071 360 901 360Z"
        />
        <g className="aw-light-leaves">
          {LEAVES.map(([x, y, length, angle]) => (
            <path
              key={`${x}-${y}`}
              transform={`translate(${x} ${y}) rotate(${angle})`}
              d={`M0 0Q${length / 2}-${length / 4} ${length} 0Q${length / 2} ${length / 4} 0 0Z`}
            />
          ))}
        </g>
      </g>
    </svg>
  );
}

/** One year, dressed like the page it opens. Nothing here gives a result away. */
function YearBand({ award }) {
  return (
    <li>
      <Link
        className={`aw-band is-${award.style}`}
        to={`/awards/${award.year}`}
      >
        {award.style === 'sunlit-walls' && <i className="aw-band-wall" />}
        <span className="aw-band-year">{award.year}</span>
        {award.style === 'hall' && (
          <span className="aw-band-water" aria-hidden="true">
            {award.year}
          </span>
        )}
        <span className="aw-band-names">
          {award.categories.map((category) => category.name).join(', ')}
        </span>
        {award.style === 'sunlit-walls' && <WindowLight />}
      </Link>
    </li>
  );
}

const BAND = '/images/awards/band';

/** The year to come: a picture of its place, with no way in yet. */
function LockedBand({ award }) {
  return (
    <li>
      <div className={`aw-band is-locked is-${award.style}`}>
        <h2 className="aw-sr">{award.year}</h2>
        <picture>
          <source
            media="(max-width: 820px)"
            srcSet={`${BAND}-${award.year}-small.webp`}
          />
          <img
            src={`${BAND}-${award.year}-medium.webp`}
            srcSet={`${BAND}-${award.year}-medium.webp 1920w, ${BAND}-${award.year}.webp 3840w`}
            sizes="100vw"
            alt=""
          />
        </picture>
        <p className="aw-band-names">
          <LockIcon weight="fill" aria-hidden="true" /> Locked until I have
          picked the winners
        </p>
      </div>
    </li>
  );
}

export default function AwardsPage() {
  const { awards, error } = useAwards();
  if (error) return <AwardsMessage error />;
  if (!awards) return <AwardsMessage />;
  return (
    <AwardsFrame
      className="aw-hub"
      title="Fezcode Awards"
      description={AWARDS_DESCRIPTION}
    >
      <main className="aw-home">
        <header>
          <h1>Fezcode Awards</h1>
          <p>{AWARDS_DESCRIPTION}</p>
          <Link to="/">Fezcodex</Link>
        </header>
        <ul>
          {awards.map((award) =>
            award.locked ? (
              <LockedBand key={award.year} award={award} />
            ) : (
              <YearBand key={award.year} award={award} />
            ),
          )}
        </ul>
      </main>
    </AwardsFrame>
  );
}

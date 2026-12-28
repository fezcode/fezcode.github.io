import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import AwardsFrame from '../AwardsFrame';
import AwardsTop from '../AwardsTop';
import { countLine } from '../awardsData';
import { rememberCategory, useStill } from '../useAwards';
import { yearSeo } from '../yearSeo';
import { startWalls } from './wallsScene';
import './walls.css';

// Paint and ink of each wall, in the order the sun reaches them.
const PAINT = [
  { wall: '#2142bd', ink: '#fff3e2' },
  { wall: '#f4b421', ink: '#1d1230' },
  { wall: '#b493e6', ink: '#1d1230' },
  { wall: '#c93419', ink: '#fff3e2' },
  { wall: '#0b7a63', ink: '#fff3e2' },
];
const longestWord = (title) =>
  Math.max(...title.split(' ').map((word) => word.length));

/** As large as the longest word and the likely number of lines allow. */
function titleSize(title) {
  const word = longestWord(title);
  const wide = word > 8 ? 11.5 : word > 5 ? 15 : 21;
  const tall = title.length > 24 ? 14 : title.length > 8 ? 17 : 27;
  return `min(${title.includes(' ') ? wide : wide + 2}vw, ${tall}vh)`;
}

/** Painted walls in moving sunlight. Scrolling brings each winner forward. */
export default function WallsYear({ award, years }) {
  const still = useStill();
  const scroller = useRef(null);
  const top = useRef(null);
  const walls = useRef(null);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    walls.current = startWalls(scroller.current, {
      header: top.current,
      darkInk: award.categories.map(
        (_, i) => PAINT[i % PAINT.length].ink === '#1d1230',
      ),
      still,
      start: award.categories.findIndex(
        (category) => category.id === window.location.hash.slice(1),
      ),
      onCategory: (i) => {
        setActive(i);
        rememberCategory(award.categories[i]?.id);
      },
    });
    return () => walls.current.dispose();
  }, [award, still]);

  return (
    <AwardsFrame ref={scroller} className="aw-walls" {...yearSeo(award)}>
      <AwardsTop
        ref={top}
        award={award}
        years={years}
        active={active}
        onCategory={(i) => walls.current?.go(i)}
      />
      <main>
        <section className="aw-walls-open" data-wall="open">
          <i className="is-side" />
          <i className="is-front" />
          <i className="is-edge" />
          <h1>
            <span className="aw-sr">Fezcode Awards </span>
            {award.year}
          </h1>
          <p className="aw-walls-name" aria-hidden="true">
            Fezcode Awards
          </p>
          <p className="aw-walls-intro">{countLine(award)}</p>
        </section>
        {award.categories.map((category, i) => {
          const [winner, ...others] = category.items;
          const paint = PAINT[i % PAINT.length];
          return (
            <section
              key={category.id}
              className="aw-wall"
              data-wall="category"
              data-side={i % 2 ? 'left' : 'right'}
              style={{ '--wall': paint.wall, '--ink': paint.ink }}
            >
              <div className="aw-wall-stage">
                <i className="aw-plaster" />
                <div className="aw-wall-word" aria-hidden="true">
                  {category.name}
                </div>
                {category.items.map((item) => (
                  <figure key={item.slug} className="aw-print">
                    <img src={item.art} alt="" />
                    <figcaption>{item.title}</figcaption>
                  </figure>
                ))}
                <div
                  className="aw-wall-text"
                  style={{ '--size': titleSize(winner.title) }}
                >
                  <p>{category.name} of the year</p>
                  <h2>{winner.title}</h2>
                  {winner.by && <p className="aw-wall-by">{winner.by}</p>}
                  <p>{winner.dates}</p>
                  {winner.note && <p className="aw-wall-note">{winner.note}</p>}
                  {winner.path && (
                    <p className="aw-wall-log">
                      <Link to={winner.path}>Read the log</Link>
                    </p>
                  )}
                  {others.length > 0 && (
                    <div className="aw-wall-also">
                      <p>Also nominated</p>
                      <ul>
                        {others.map((item, k) => (
                          <li key={item.slug}>
                            <button
                              type="button"
                              onClick={() => walls.current?.go(i, k + 1)}
                            >
                              {item.title}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </section>
          );
        })}
        <section className="aw-walls-night" data-wall="night">
          <h2>The winners of {award.year}</h2>
          <ul>
            {award.categories.map((category, i) => (
              <li key={category.id}>
                <button type="button" onClick={() => walls.current?.go(i)}>
                  <img src={category.items[0].art} alt="" />
                  <b>{category.items[0].title}</b>
                  {category.name}
                </button>
              </li>
            ))}
          </ul>
          <Link to="/awards">See every year</Link>
        </section>
      </main>
      <canvas className="aw-walls-sun" aria-hidden="true" />
    </AwardsFrame>
  );
}

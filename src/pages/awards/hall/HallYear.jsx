import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import AwardsFrame from '../AwardsFrame';
import AwardsTop from '../AwardsTop';
import PlainYear from '../PlainYear';
import { countLine } from '../awardsData';
import { rememberCategory, useStill } from '../useAwards';
import { yearSeo } from '../yearSeo';
import { startHall } from './hallScene';
import './hall.css';

/** A long flooded hall. Scrolling walks through it, one category at a time. */
export default function HallYear({ award, years }) {
  const still = useStill();
  const scroller = useRef(null);
  const hall = useRef(null);
  const [active, setActive] = useState(-1);
  const [drifting, setDrifting] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    try {
      hall.current = startHall(scroller.current, {
        award,
        still,
        start: window.location.hash.slice(1),
        onCategory: (i) => {
          setActive(i);
          rememberCategory(award.categories[i]?.id);
        },
        onDrift: setDrifting,
      });
    } catch (error) {
      console.error('The hall could not be drawn:', error);
      setFailed(true);
      return undefined;
    }
    return () => hall.current.dispose();
  }, [award, still]);

  if (failed) return <PlainYear award={award} />;
  const go = (category, item = 0) => hall.current?.go(category, item);

  return (
    <AwardsFrame
      ref={scroller}
      className={`aw-hall${drifting ? ' is-drifting' : ''}`}
      {...yearSeo(award)}
    >
      <AwardsTop
        award={award}
        years={years}
        active={active}
        onCategory={(i) => go(i)}
      />
      <div className="aw-hall-track">
        <main className="aw-hall-stage">
          <canvas aria-hidden="true" />
          <h1 className="aw-sr">Fezcode Awards {award.year}</h1>
          <p className="aw-hall-intro">{countLine(award)} Scroll to walk in.</p>
          {award.categories.flatMap((category, i) =>
            category.items.slice(1).map((item, k) => (
              <div
                key={`${category.id}/${item.slug}`}
                className={`aw-hall-tag ${k % 2 ? 'is-right' : 'is-left'}`}
                data-tag={`${i},${k + 1}`}
              >
                <b>{item.title}</b>
                <span>
                  {[item.by, item.released].filter(Boolean).join(', ')}
                </span>
              </div>
            )),
          )}
          {award.categories.map((category, i) => {
            const [winner, ...others] = category.items;
            return (
              <article key={category.id} className="aw-hall-card">
                <p className="aw-hall-cat">{category.name} of the year</p>
                <h2 className={winner.lines.length > 2 ? 'is-long' : ''}>
                  {winner.title}
                </h2>
                <div
                  className={`aw-hall-cols${others.length > 4 ? ' is-many' : ''}`}
                >
                  <div>
                    {winner.by && <p className="aw-hall-by">{winner.by}</p>}
                    <p>{winner.dates}</p>
                  </div>
                  <div>
                    {winner.note && (
                      <p className="aw-hall-note">{winner.note}</p>
                    )}
                    {winner.path && <Link to={winner.path}>Read the log</Link>}
                  </div>
                  {others.length > 0 && (
                    <div className={`aw-hall-also is-${category.id}`}>
                      <p>Also nominated</p>
                      <ul>
                        {others.map((item, k) => (
                          <li key={item.slug}>
                            <button
                              type="button"
                              aria-label={`Walk back to ${item.title}`}
                              onClick={() => go(i, k + 1)}
                            >
                              <img src={item.art} alt="" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
          <section className="aw-hall-end">
            <h2>The winners of {award.year}</h2>
            <ul>
              {award.categories.map((category, i) => (
                <li key={category.id}>
                  <button type="button" onClick={() => go(i)}>
                    <span>{category.name}</span>
                    {category.items[0].title}
                  </button>
                </li>
              ))}
            </ul>
            <Link to="/awards">See every year</Link>
          </section>
          <button
            type="button"
            className="aw-hall-drift"
            onClick={() => hall.current?.drift(!drifting)}
          >
            {drifting ? 'Stop drifting' : 'Drift through'}
          </button>
        </main>
      </div>
    </AwardsFrame>
  );
}

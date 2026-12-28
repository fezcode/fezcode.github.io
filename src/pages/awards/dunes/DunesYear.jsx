import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CaretDownIcon, CaretUpIcon } from '@phosphor-icons/react';
import AwardsFrame from '../AwardsFrame';
import AwardsTop from '../AwardsTop';
import PlainYear from '../PlainYear';
import { countLine } from '../awardsData';
import { rememberCategory, useStill } from '../useAwards';
import { yearSeo } from '../yearSeo';
import { buildRoad } from './dunesRoad';
import { startDunes } from './dunesScene';
import './dunes.css';

// The address says #movie on the way to a winner and #movie-winner at it, so
// a reload before the reveal gives nothing away.
const WON = '-winner';

function startFrom(award) {
  const hash = window.location.hash.slice(1);
  const winner = hash.endsWith(WON);
  const id = winner ? hash.slice(0, -WON.length) : hash;
  const category = award.categories.findIndex((entry) => entry.id === id);
  return category < 0 ? null : { category, winner };
}

function Winner({ category, index, go }) {
  const [winner, ...others] = category.items;
  return (
    <section className="aw-dunes-words is-winner">
      <div>
        <p className="aw-dunes-kind">{category.name} of the year</p>
        <h2>{winner.title}</h2>
        {winner.by && <p className="aw-dunes-by">{winner.by}</p>}
        <p>{winner.dates}</p>
      </div>
      <div>
        {winner.note && <p>{winner.note}</p>}
        {winner.path && <Link to={winner.path}>Read the log</Link>}
      </div>
      {others.length > 0 && (
        <div className="aw-dunes-also">
          <p>Also nominated</p>
          <ul>
            {others.map((item, k) => (
              <li key={item.slug}>
                <button
                  type="button"
                  aria-label={`Back to ${item.title}`}
                  title={item.title}
                  onClick={() => go(index, k + 1)}
                >
                  <img src={item.art} alt="" loading="lazy" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** Where the reader is: one thin line for every stop, grouped by category. */
function Rail({ stops, at, dunes }) {
  const { type, k, category } = stops[at];
  const last = stops[at + 1]?.type === 'win';
  const others = stops.filter(
    (stop) => stop.category === category && stop.type === 'nominee',
  ).length;
  const label = {
    open: 'Scroll to begin',
    nominee: last ? 'Next, the winner' : `${k} of ${others}`,
    win: 'Winner',
    end: '',
  }[type];
  return (
    <div className="aw-dunes-rail">
      <p>{label}</p>
      <div className="aw-dunes-lines" aria-hidden="true">
        {stops.map((stop, i) => (
          <button
            key={`${stop.category}-${stop.type}-${stop.k}`}
            type="button"
            tabIndex={-1}
            className={`is-${stop.type} ${i === at ? 'is-here' : i < at ? 'is-past' : ''}`}
            onClick={() => dunes.current?.show(i)}
          />
        ))}
      </div>
      <button
        type="button"
        aria-label="Previous"
        disabled={at === 0}
        onClick={() => dunes.current?.step(-1)}
      >
        <CaretUpIcon weight="bold" />
      </button>
      <button
        type="button"
        aria-label="Next"
        disabled={at === stops.length - 1}
        onClick={() => dunes.current?.step(1)}
      >
        <CaretDownIcon weight="bold" />
      </button>
    </div>
  );
}

/** One day in the desert. Winners rise out of the sand. */
export default function DunesYear({ award, years }) {
  const still = useStill();
  const scroller = useRef(null);
  const dunes = useRef(null);
  const [at, setAt] = useState(0);
  const [failed, setFailed] = useState(false);
  const { stops } = useMemo(() => buildRoad(award.categories), [award]);
  const go = (category, item) => dunes.current?.go(category, item);

  useEffect(() => {
    try {
      dunes.current = startDunes(scroller.current, {
        award,
        still,
        start: startFrom(award),
        onStop: ({ type, category }, i) => {
          setAt(i);
          const id = award.categories[category]?.id;
          rememberCategory(id && type === 'win' ? id + WON : id);
        },
        onLost: () => setFailed(true),
      });
    } catch (error) {
      console.error('The dunes could not be drawn:', error);
      setFailed(true);
      return undefined;
    }
    return () => dunes.current.dispose();
  }, [award, still]);

  if (failed) return <PlainYear award={award} />;
  return (
    <AwardsFrame ref={scroller} className="aw-dunes" {...yearSeo(award)}>
      <canvas aria-hidden="true" />
      <AwardsTop
        award={award}
        years={years}
        active={stops[at].category}
        onCategory={(i) => go(i, award.categories[i].items.length > 1 ? 1 : 0)}
      />
      {/* One block of words for each stop, in the order of buildRoad. */}
      <main>
        <section className="aw-dunes-words is-open">
          <h1 className="aw-sr">Fezcode Awards {award.year}</h1>
          <p>{countLine(award)}</p>
        </section>
        {award.categories.map((category, i) => (
          <React.Fragment key={category.id}>
            {category.items.slice(1).map((item, k) => (
              <section
                key={item.slug}
                className={`aw-dunes-words is-nominee ${k % 2 ? 'is-right' : ''}`}
              >
                <h2 className={item.title.length > 26 ? 'is-long' : ''}>
                  {item.title}
                </h2>
                {item.by && <p>{item.by}</p>}
              </section>
            ))}
            <Winner category={category} index={i} go={go} />
          </React.Fragment>
        ))}
        <section className="aw-dunes-words is-end">
          <h2>The winners of {award.year}</h2>
          <ul>
            {award.categories.map((category, i) => (
              <li key={category.id}>
                <button type="button" onClick={() => go(i, 0)}>
                  <b>{category.items[0].title}</b>
                  {category.name}
                </button>
              </li>
            ))}
          </ul>
          <Link to="/awards">See every year</Link>
        </section>
      </main>
      <Rail stops={stops} at={at} dunes={dunes} />
      <div className="aw-dunes-track" />
    </AwardsFrame>
  );
}

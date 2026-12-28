import React from 'react';
import { Link } from 'react-router-dom';
import AwardsFrame from './AwardsFrame';
import { countLine } from './awardsData';
import { yearSeo } from './yearSeo';
import './hub.css';

/** The year as a readable page, for browsers that cannot draw the 3D one. */
export default function PlainYear({ award }) {
  return (
    <AwardsFrame className="aw-hub" {...yearSeo(award)}>
      <main className="aw-plain">
        <Link to="/awards">Fezcode Awards</Link>
        <h1>{award.year}</h1>
        <p>{countLine(award)}</p>
        {award.categories.map((category) => {
          const [winner, ...others] = category.items;
          return (
            <section key={category.id} id={category.id}>
              <img src={winner.art} alt="" />
              <div>
                <p>{category.name} of the year</p>
                <h2>{winner.title}</h2>
                {winner.by && <p>{winner.by}</p>}
                <p>{winner.dates}</p>
                {winner.note && <p>{winner.note}</p>}
                {winner.path && <Link to={winner.path}>Read the log</Link>}
                <p>
                  Also nominated: {others.map((item) => item.title).join(', ')}
                </p>
              </div>
            </section>
          );
        })}
      </main>
    </AwardsFrame>
  );
}

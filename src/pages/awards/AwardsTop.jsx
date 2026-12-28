import React from 'react';
import { Link } from 'react-router-dom';

/** Header shared by every year: home of the awards, categories, years. */
export default function AwardsTop({ award, years, active, onCategory, ref }) {
  return (
    <header className="aw-top" ref={ref}>
      <Link to="/awards">Fezcode Awards</Link>
      <nav className="aw-cats" aria-label="Categories">
        {award.categories.map((category, i) => (
          <button
            key={category.id}
            type="button"
            aria-current={active === i ? 'true' : undefined}
            onClick={() => onCategory(i)}
          >
            {category.name}
          </button>
        ))}
      </nav>
      <nav aria-label="Years">
        {years.map((year) => (
          <Link
            key={year}
            to={`/awards/${year}`}
            aria-current={year === award.year ? 'page' : undefined}
          >
            {year}
          </Link>
        ))}
      </nav>
    </header>
  );
}

import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../../components/Seo';
import { AWARDS_DESCRIPTION, AWARDS_IMAGE } from './yearSeo';
import './awards.css';

/**
 * The awards bring their own scroller: body is the site's scroll box and
 * clips sideways, which would break the sticky stages these pages use.
 */
export default function AwardsFrame({
  className,
  title,
  description,
  image = AWARDS_IMAGE,
  ref,
  children,
}) {
  const own = useRef(null);
  const scroller = ref || own;
  useEffect(() => {
    // Lets the arrow, space and page keys scroll straight away.
    scroller.current?.focus({ preventScroll: true });
  }, [scroller]);
  return (
    <div
      ref={scroller}
      className={`aw ${className}`}
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      role="region"
      aria-label={title}
    >
      <Seo
        title={`${title} | Fezcodex`}
        description={description}
        image={image}
      />
      {children}
    </div>
  );
}

export function AwardsMessage({ error, year, locked }) {
  return (
    <AwardsFrame
      className="aw-hub"
      title="Fezcode Awards"
      description={AWARDS_DESCRIPTION}
    >
      <main className="aw-message" role={error ? 'alert' : 'status'}>
        {error && (
          <>
            <h1>The awards did not load</h1>
            <p>Check your connection, then reload the page.</p>
          </>
        )}
        {!error && year && (
          <>
            <h1>
              {locked
                ? `The ${year} awards are still locked`
                : `There are no awards for ${year}`}
            </h1>
            {locked && <p>They open once I have picked the winners.</p>}
            <p>
              <Link to="/awards">See every year</Link>
            </p>
          </>
        )}
        {!error && !year && <p>Loading the awards</p>}
      </main>
    </AwardsFrame>
  );
}

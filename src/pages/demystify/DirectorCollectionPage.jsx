import React, { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import Seo from '../../components/Seo';
import DemystifyShell from './DemystifyShell';
import useDemystifyResource from './useDemystifyResource';
import { loadEntries } from './demystifyData';

const COLLECTION_ID = 'director';
const BASE_PATH = '/demystify/director';
const MOVIE_PATH = '/demystify/movie';
const LOG_PATH = '/logs/movie';

/** Turns `michael-mann` into `MICHAEL MANN` for titles shown before data arrives. */
const slugToLabel = (slug) => (slug || '').replace(/[-_]+/g, ' ').toUpperCase();

const filmKey = (title) => title.trim().toLowerCase();

/**
 * One director: rank, name, and their films. A film is "filed" when it has a
 * discovery log or appears under a technique in the movie collection; those
 * rows carry the links, the rest are there for the filmography.
 */
const DirectorBlock = ({ director, techniques, linkName }) => (
  <article className="dm-dir">
    <header className="dm-dir-head">
      <span className="dm-rank">{director.rank}</span>
      <h2 className="dm-dir-name">
        {linkName ? (
          <Link to={`${BASE_PATH}/${director.id}`}>{director.name}</Link>
        ) : (
          director.name
        )}
      </h2>
      {director.years && <span className="dm-dir-years">{director.years}</span>}
    </header>

    <ul className="dm-film-list">
      {director.films.map((film) => {
        const found = techniques.get(filmKey(film.title)) || [];
        const filed = Boolean(film.log) || found.length > 0;
        return (
          <li
            key={`${film.title}-${film.year}`}
            className={`dm-film${filed ? ' is-filed' : ''}`}
          >
            <span className="dm-film-year">{film.year}</span>
            <span className="dm-film-title">{film.title}</span>
            {filed && (
              <span className="dm-film-links">
                {film.log && (
                  <Link
                    className="dm-film-link is-log"
                    to={`${LOG_PATH}/${film.log}`}
                  >
                    LOG
                  </Link>
                )}
                {found.map((technique) => (
                  <Link
                    key={technique.id}
                    className="dm-film-link"
                    to={`${MOVIE_PATH}/${technique.id}`}
                  >
                    {technique.name}
                  </Link>
                ))}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  </article>
);

const DirectorCollectionPage = () => {
  const { entryId } = useParams();

  const index = useDemystifyResource(COLLECTION_ID, () =>
    loadEntries(COLLECTION_ID),
  );
  // The movie collection is only read to find which techniques cite a film.
  // If it fails to load the page still lists every director, without those links.
  const movie = useDemystifyResource('director-techniques', () =>
    loadEntries('movie').catch(() => []),
  );

  const directors = useMemo(() => index.data || [], [index.data]);

  const techniques = useMemo(() => {
    const map = new Map();
    for (const entry of movie.data || []) {
      for (const example of entry.examples) {
        const key = filmKey(example.title);
        const list = map.get(key) || [];
        if (!list.some((item) => item.id === entry.id)) {
          list.push({ id: entry.id, name: entry.name });
        }
        map.set(key, list);
      }
    }
    return map;
  }, [movie.data]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [entryId]);

  const filmCount = useMemo(
    () => directors.reduce((sum, d) => sum + d.films.length, 0),
    [directors],
  );
  const loggedCount = useMemo(
    () =>
      directors.reduce(
        (sum, d) => sum + d.films.filter((film) => film.log).length,
        0,
      ),
    [directors],
  );

  const position = directors.findIndex((item) => item.id === entryId);
  const director = position >= 0 ? directors[position] : null;
  const prev = position > 0 ? directors[position - 1] : null;
  const next =
    position >= 0 && position < directors.length - 1
      ? directors[position + 1]
      : null;

  const heading = entryId
    ? director?.name || slugToLabel(entryId)
    : 'DEMYSTIFY / DIRECTOR';

  return (
    <DemystifyShell
      brand={entryId ? `DIRECTOR / ${heading}` : 'DEMYSTIFY / DIRECTOR'}
      tagline={entryId ? 'ONE DIRECTOR' : 'THE FAVOURITES'}
      backTo={entryId ? BASE_PATH : '/demystify'}
      backLabel={entryId ? 'ALL DIRECTORS' : 'ALL COLLECTIONS'}
      footerNote="DIRECTOR ARCHIVE"
    >
      <Seo
        title={
          entryId
            ? `${heading} — Demystify / Director`
            : 'Demystify / Director — The Favourites'
        }
        description={
          director?.sub ||
          'My favourite film directors, in order, each with their best-known films and links to the ones logged or taken apart on this site.'
        }
        keywords={[
          'demystify director',
          'favourite directors',
          'film directors',
          'filmography',
          director?.name || 'michael mann',
        ]}
      />

      {index.status === 'loading' && (
        <p className="dm-notice">LOADING DIRECTOR INDEX…</p>
      )}

      {index.status === 'error' && (
        <p className="dm-notice dm-notice-error">
          COULD NOT READ /demystify/director/index.txt
        </p>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* One director                                                      */}
      {/* ---------------------------------------------------------------- */}
      {entryId && index.status === 'ready' && !director && (
        <div className="dm-notice dm-notice-error">
          <p>NO DIRECTOR FILED UNDER “{slugToLabel(entryId)}”</p>
          <Link className="dm-uplink" to={BASE_PATH}>
            [← BACK TO ALL DIRECTORS]
          </Link>
        </div>
      )}

      {entryId && index.status === 'ready' && director && (
        <>
          <DirectorBlock director={director} techniques={techniques} />
          {(prev || next) && (
            <nav className="dm-pager" aria-label="Adjacent directors">
              {prev ? (
                <Link className="dm-pager-link" to={`${BASE_PATH}/${prev.id}`}>
                  ← {prev.name}
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link
                  className="dm-pager-link is-next"
                  to={`${BASE_PATH}/${next.id}`}
                >
                  {next.name} →
                </Link>
              )}
            </nav>
          )}
        </>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* The whole list                                                    */}
      {/* ---------------------------------------------------------------- */}
      {!entryId && index.status === 'ready' && (
        <>
          <p className="dm-intro">
            My favourite directors, in order. Under each one are their
            best-known films. A film in bold is one I have filed here:{' '}
            <strong>LOG</strong> opens my discovery log for it, and a technique
            name opens the page in the movie collection that cites it.
          </p>

          <p className="dm-stats">
            <span>
              <strong>{directors.length}</strong> DIRECTORS
            </span>
            <span>
              <strong>{filmCount}</strong> FILMS
            </span>
            <span>
              <strong>{loggedCount}</strong> LOGGED
            </span>
          </p>

          {directors.length === 0 ? (
            <p className="dm-notice">NO DIRECTORS FILED YET</p>
          ) : (
            <ol className="dm-dir-list">
              {directors.map((item) => (
                <li key={item.id}>
                  <DirectorBlock
                    director={item}
                    techniques={techniques}
                    linkName
                  />
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </DemystifyShell>
  );
};

export default DirectorCollectionPage;

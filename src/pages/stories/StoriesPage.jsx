import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Seo from '../../components/Seo';
import { useAchievements } from '../../context/AchievementContext';
import usePersistentState from '../../hooks/usePersistentState';
import {
  loadEpisodeText,
  loadStoriesSources,
  loadStoriesStats,
} from '../../hooks/useStoriesData';
import { mountStories } from '../../stories/storiesApp';
import { normaliseStories } from '../../stories/storiesData';
import '../../stories/stories.css';
import {
  parseStoriesUrl,
  settleStoriesRoute,
  storiesPageTitle,
  storiesRouteTitle,
  storiesUrl,
} from './storiesRoutes';

/**
 * /stories: "From Serfs and Frauds". One component serves every /stories URL.
 * The section itself is the framework-free module in src/stories; this page
 * loads its data, mounts it into a full-viewport box and keeps the address
 * bar, the page title and the language choice in step with it.
 */

const FONTS_ID = 'stories-fonts';
const FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Anybody:wdth,wght@50..150,100..900&family=Inter+Tight:ital,wght@0,400;0,500;0,700;0,900;1,400;1,700&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,700;1,7..72,400;1,7..72,700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,700;1,8..60,400&display=swap';
/* the six painted plates are the PNGs the items index already points at */
const ASSET_BASE = '/stories/meta-items/';
const LANGUAGE_KEY = 'stories-language';
/* A reader who chose Turkish in the old section keeps it: its setting is the
   default until this one is written. */
const legacyLanguage = () => {
  try {
    const raw = window.localStorage.getItem('dnd-language') || '';
    return raw.replace(/"/g, '') === 'tr' ? 'tr' : 'en';
  } catch {
    return 'en';
  }
};

/* Above the page, below what a visitor opens on purpose (command palette and
   modals sit at 1000). The site chrome is not rendered here at all. Paper and
   ink are the module's own, so loading hands over without a flash. */
const SCREEN = {
  position: 'fixed',
  inset: 0,
  zIndex: 900,
  background: '#f6f5f1',
  color: '#0b0b0b',
};
const NOTICE = {
  ...SCREEN,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'flex-end',
  alignItems: 'flex-start',
  gap: 12,
  padding: '6vw',
  fontFamily: "'Inter Tight', Helvetica, Arial, sans-serif",
  fontSize: 15,
  lineHeight: 1.35,
};
const NOTICE_TITLE = {
  margin: 0,
  maxWidth: '12em',
  fontSize: 'clamp(40px, 9vw, 128px)',
  fontWeight: 900,
  lineHeight: 0.92,
  letterSpacing: '-0.03em',
};
const NOTICE_ACTION = {
  padding: 0,
  border: 0,
  borderBottom: '2px solid currentColor',
  borderRadius: 0,
  background: 'none',
  color: 'inherit',
  font: 'inherit',
  fontWeight: 700,
  textDecoration: 'none',
  cursor: 'pointer',
};

const DESCRIPTIONS = {
  wall: 'From Serfs and Frauds: stories from a Dungeons & Dragons campaign, in seven volumes.',
  volume: 'A volume of From Serfs and Frauds and the stories in it.',
  story: 'A story from the Dungeons & Dragons campaign, From Serfs and Frauds.',
  characters: 'The characters of From Serfs and Frauds.',
  places: 'The places of From Serfs and Frauds.',
  items: 'The items and artifacts of From Serfs and Frauds.',
  entry: 'A dossier from the world of From Serfs and Frauds.',
  timeline: 'The timeline of the world of From Serfs and Frauds, era by era.',
  authors: 'The authors of From Serfs and Frauds.',
};

const asLanguage = (value) => (value === 'tr' ? 'tr' : 'en');
const isStoriesPath = (pathname) => /^\/stories(\/|$)/.test(pathname);

/* normalised data per language; failures are not remembered */
const dataCache = new Map();
function loadStoriesData(language) {
  if (dataCache.has(language)) return dataCache.get(language);
  const promise = Promise.all([
    loadStoriesSources(language),
    loadStoriesStats(language),
  ]).then(([sources, stats]) => normaliseStories(sources, { stats }));
  dataCache.set(language, promise);
  promise.catch(() => dataCache.delete(language));
  return promise;
}

/* react-router numbers its history entries; absent under a memory router */
const historyIndex = () => {
  const idx = window.history.state && window.history.state.idx;
  return typeof idx === 'number' ? idx : null;
};

function StoriesPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const achievements = useAchievements();
  const [storedLanguage, setStoredLanguage] = usePersistentState(
    LANGUAGE_KEY,
    legacyLanguage(),
  );
  const [load, setLoad] = useState({ status: 'loading', data: null });
  const [attempt, setAttempt] = useState(0);
  /* the title the module gave for the location it last announced */
  const [announced, setAnnounced] = useState({ url: '', title: '' });

  const containerRef = useRef(null);
  const appRef = useRef(null);
  const dataRef = useRef(null);
  const languageRef = useRef(asLanguage(storedLanguage));
  const swapRef = useRef(0);
  /* the URL the module is showing, or is on its way to */
  const expectedRef = useRef('');
  /* history index -> URL, for every entry seen during this visit */
  const trailRef = useRef(new Map());
  const latest = useRef({});
  useEffect(() => {
    latest.current = { location, navigate, achievements };
  });

  const ready = load.status === 'ready';
  const parsed = parseStoriesUrl(location.pathname, location.search);
  const route = ready
    ? settleStoriesRoute(parsed.route, load.data)
    : parsed.route;
  const url = storiesUrl(route);

  /* the fonts the module is drawn in, loaded on this page only */
  useEffect(() => {
    if (document.getElementById(FONTS_ID)) return undefined;
    const link = document.createElement('link');
    link.id = FONTS_ID;
    link.rel = 'stylesheet';
    link.href = FONTS_HREF;
    document.head.appendChild(link);
    return () => link.remove();
  }, []);

  /* data for the first paint; later language changes swap it in place */
  useEffect(() => {
    let active = true;
    setLoad({ status: 'loading', data: null });
    loadStoriesData(languageRef.current).then(
      (data) => {
        if (!active) return;
        dataRef.current = data;
        setLoad({ status: 'ready', data });
      },
      () => active && setLoad({ status: 'error', data: null }),
    );
    return () => {
      active = false;
    };
  }, [attempt]);

  /* mount once the data is in; StrictMode mounts, destroys and mounts again */
  useEffect(() => {
    if (!ready || !containerRef.current) return undefined;
    const here = latest.current.location;
    const start = settleStoriesRoute(
      parseStoriesUrl(here.pathname, here.search).route,
      dataRef.current,
    );
    expectedRef.current = storiesUrl(start);

    const onRoute = (next, info) => {
      const target = storiesUrl(next);
      setAnnounced({ url: target, title: (info && info.title) || '' });
      if (target === expectedRef.current) return;
      expectedRef.current = target;
      const go = latest.current.navigate;
      const idx = historyIndex();
      /* the in-app Back may use the browser's only when the entry behind
         this one is known to be exactly where it leads */
      if (
        info &&
        info.back &&
        idx !== null &&
        trailRef.current.get(idx - 1) === target
      ) {
        go(-1);
        return;
      }
      go(target, { replace: !!(info && info.replace) });
    };

    const onLanguage = (value) => {
      const next = asLanguage(value);
      const previous = languageRef.current;
      const ticket = ++swapRef.current;
      languageRef.current = next;
      setStoredLanguage(next);
      loadStoriesData(next).then(
        (data) => {
          if (swapRef.current !== ticket || !appRef.current) return;
          dataRef.current = data;
          setLoad({ status: 'ready', data });
          setAnnounced({ url: '', title: '' });
          appRef.current.setLanguage(next);
          appRef.current.setData(data);
        },
        () => {
          /* the other language did not load: stay in the one we have */
          if (swapRef.current !== ticket) return;
          languageRef.current = previous;
          setStoredLanguage(previous);
          if (appRef.current) appRef.current.setLanguage(previous);
        },
      );
    };

    const app = mountStories(containerRef.current, {
      data: dataRef.current,
      loadText: loadEpisodeText,
      route: start,
      assetBase: ASSET_BASE,
      language: languageRef.current,
      exitLabel: 'fezcode.com',
      onRoute,
      onLanguage,
      onExit: () => latest.current.navigate('/'),
    });
    appRef.current = app;
    return () => {
      swapRef.current += 1;
      appRef.current = null;
      app.destroy();
    };
  }, [ready, setStoredLanguage]);

  /* the address changed: browser back/forward, a link, or our own navigate */
  useEffect(() => {
    /* on the way out (Exit, a site link) the address is no longer ours */
    if (!ready || !isStoriesPath(location.pathname)) return;
    const idx = historyIndex();
    if (idx !== null) trailRef.current.set(idx, url);
    /* retired or unknown addresses are rewritten to what is shown instead */
    if (!parsed.known || url !== storiesUrl(parsed.route))
      latest.current.navigate(url, { replace: true });
    if (url === expectedRef.current) return;
    expectedRef.current = url;
    if (appRef.current) appRef.current.setRoute(route);
    // `route` and `parsed` are derived from the location; `url` stands for them
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, url, parsed.known, location.pathname, location.search]);

  useEffect(() => {
    const unlock = latest.current.achievements?.unlockAchievement;
    if (!unlock) return;
    unlock('story_explorer');
    if (route.name === 'authors') unlock('author_aficionado');
  }, [route.name]);

  const title =
    (announced.url === url && announced.title) ||
    storiesRouteTitle(route, load.data);

  return (
    <>
      <Seo
        title={storiesPageTitle(title)}
        description={DESCRIPTIONS[route.name] || DESCRIPTIONS.wall}
        canonicalPath={url.split('?')[0]}
        type={route.name === 'story' ? 'article' : 'website'}
      />
      {ready ? (
        <div ref={containerRef} style={SCREEN} data-stories-host="" />
      ) : load.status === 'error' ? (
        <div style={NOTICE} role="alert">
          <h1 style={NOTICE_TITLE}>From Serfs and Frauds</h1>
          <p style={{ margin: 0 }}>The stories could not be loaded.</p>
          <p style={{ margin: 0, display: 'flex', gap: 24 }}>
            <button
              type="button"
              style={NOTICE_ACTION}
              onClick={() => setAttempt((n) => n + 1)}
            >
              Try again
            </button>
            <Link to="/" style={NOTICE_ACTION}>
              fezcode.com
            </Link>
          </p>
        </div>
      ) : (
        <div style={NOTICE} role="status">
          <h1 style={NOTICE_TITLE}>From Serfs and Frauds</h1>
          <p style={{ margin: 0 }}>Loading</p>
        </div>
      )}
    </>
  );
}

export default StoriesPage;

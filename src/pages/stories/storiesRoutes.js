/**
 * URL <-> route for the /stories section. The stories module speaks in route
 * objects (see src/stories/README.md); the site speaks in URLs. Both
 * directions live here so they cannot drift apart.
 *
 *   /stories                                   { name: 'wall' }
 *   /stories/books/:bookId                     { name: 'volume', bookId }
 *   /stories/books/:bookId/pages/:episodeId    { name: 'story', bookId, episodeId }
 *   /stories/characters | places | items       { name, filter? }  ?book= &category= &q=
 *   /stories/characters/:id (places, items)    { name: 'entry', kind, id }
 *   /stories/timeline                          { name: 'timeline', filter? }  ?book=
 *   /stories/authors                           { name: 'authors' }
 */

export const STORIES_BASE = '/stories';
export const STORIES_BRAND = 'From Serfs and Frauds';

const LIST_KIND = { characters: 'character', places: 'place', items: 'item' };
const KIND_LIST = { character: 'characters', place: 'places', item: 'items' };
const LIST_TITLE = {
  characters: 'Characters',
  places: 'Places',
  items: 'Items',
  timeline: 'Timeline',
  authors: 'Authors',
};

const enc = (v) => encodeURIComponent(String(v));
const dec = (v) => {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
};

/** The canonical URL of a route. Anything unrecognised is the wall. */
export function storiesUrl(route) {
  const r = route || {};
  const f = r.filter || {};
  const query = (keys) => {
    const q = new URLSearchParams();
    if (keys.includes('book') && f.bookId != null && f.bookId !== '')
      q.set('book', String(f.bookId));
    if (keys.includes('category') && f.category)
      q.set('category', String(f.category));
    if (keys.includes('q') && f.q) q.set('q', String(f.q));
    const s = q.toString();
    return s ? `?${s}` : '';
  };
  switch (r.name) {
    case 'volume':
      return `${STORIES_BASE}/books/${enc(r.bookId)}`;
    case 'story':
      return `${STORIES_BASE}/books/${enc(r.bookId)}/pages/${enc(r.episodeId)}`;
    case 'characters':
    case 'places':
    case 'items':
      return `${STORIES_BASE}/${r.name}${query(['book', 'category', 'q'])}`;
    case 'timeline':
      return `${STORIES_BASE}/timeline${query(['book'])}`;
    case 'authors':
      return `${STORIES_BASE}/authors`;
    case 'entry':
      return KIND_LIST[r.kind] && r.id != null && r.id !== ''
        ? `${STORIES_BASE}/${KIND_LIST[r.kind]}/${enc(r.id)}`
        : STORIES_BASE;
    default:
      return STORIES_BASE;
  }
}

/**
 * The route a location stands for. `known` is false for a path this section
 * does not have (a typo, or the retired /stories/lore): the route is then the
 * wall and the caller should correct the address bar.
 */
export function parseStoriesUrl(pathname, search) {
  const parts = String(pathname || '')
    .split('/')
    .filter(Boolean)
    .map(dec);
  const params = new URLSearchParams(search || '');
  const wall = { name: 'wall' };
  if (parts[0] !== 'stories') return { route: wall, known: false };
  const [, section, a, b, c, ...rest] = parts;
  if (!section) return { route: wall, known: true };
  if (rest.length) return { route: wall, known: false };

  if (section === 'books') {
    if (a && !b) return { route: { name: 'volume', bookId: a }, known: true };
    if (a && b === 'pages' && c)
      return {
        route: { name: 'story', bookId: a, episodeId: c },
        known: true,
      };
    return { route: wall, known: false };
  }
  if (b) return { route: wall, known: false };

  if (LIST_KIND[section]) {
    if (a)
      return {
        route: { name: 'entry', kind: LIST_KIND[section], id: a },
        known: true,
      };
    const filter = {};
    if (params.get('book')) filter.bookId = params.get('book');
    if (params.get('category')) filter.category = params.get('category');
    if (params.get('q')) filter.q = params.get('q');
    const route = { name: section };
    if (Object.keys(filter).length) route.filter = filter;
    return { route, known: true };
  }
  if (a) return { route: wall, known: false };
  if (section === 'timeline') {
    const route = { name: 'timeline' };
    if (params.get('book')) route.filter = { bookId: params.get('book') };
    return { route, known: true };
  }
  if (section === 'authors') return { route: { name: 'authors' }, known: true };
  return { route: wall, known: false };
}

/**
 * A plain title for a route, from normalised data: the fallback for locations
 * the module did not announce itself (a deep link, browser back and forward).
 * Empty for the wall.
 */
export function storiesRouteTitle(route, data) {
  const r = route || {};
  const d = data || {};
  const same = (x, y) => String(x) === String(y);
  const book = (d.books || []).find((b) => same(b.id, r.bookId));
  if (r.name === 'volume') return book ? book.name || book.title : '';
  if (r.name === 'story') {
    const episode = (book?.episodes || []).find((e) => same(e.id, r.episodeId));
    return episode ? episode.title : '';
  }
  if (r.name === 'entry') {
    const rows = d[KIND_LIST[r.kind]] || [];
    const entry = rows.find((x) => same(x.id, r.id));
    return entry ? entry.name : LIST_TITLE[KIND_LIST[r.kind]] || '';
  }
  return LIST_TITLE[r.name] || '';
}

/**
 * A route the data cannot show, corrected the way the module would fall back:
 * a missing volume or story is the wall, a missing dossier is its index.
 */
export function settleStoriesRoute(route, data) {
  const r = route || { name: 'wall' };
  if (r.name === 'volume' || r.name === 'story')
    return storiesRouteTitle(r, data) ? r : { name: 'wall' };
  if (r.name === 'entry') {
    const list = KIND_LIST[r.kind];
    if (!list) return { name: 'wall' };
    const found = ((data || {})[list] || []).some(
      (x) => String(x.id) === String(r.id),
    );
    return found ? r : { name: list };
  }
  return r;
}

/** "<title> | From Serfs and Frauds", or the section's own title on the wall. */
export function storiesPageTitle(title) {
  return title && title !== STORIES_BRAND
    ? `${title} | ${STORIES_BRAND}`
    : `${STORIES_BRAND} | Fezcodex`;
}

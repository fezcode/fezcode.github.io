import { filterItems } from '../../utils/search';

// One lower-case, accent-free character per original character, so a match
// found in the folded text can be cut out of the original at the same index.
// (Plain toLowerCase() turns "İ" into two characters and shifts everything.)
const foldChar = (char) => {
  const base = char.normalize('NFD')[0].toLowerCase()[0];
  return base === 'ı' ? 'i' : base;
};
export const fold = (text) =>
  Array.from({ length: text.length }, (_, i) => foldChar(text[i])).join('');

const isWordChar = (char) => /[\p{L}\p{N}]/u.test(char || '');

/** Split a title around the query, or null when it does not contain it. */
export const splitTitle = (title, query) => {
  const needle = fold(query.trim());
  if (!needle) return null;
  const text = fold(title);
  let at = -1;
  // Prefer a match that starts a word over one buried inside one.
  for (
    let i = text.indexOf(needle);
    i !== -1;
    i = text.indexOf(needle, i + 1)
  ) {
    if (at === -1) at = i;
    if (!isWordChar(text[i - 1])) {
      at = i;
      break;
    }
  }
  if (at === -1) return null;
  const end = at + needle.length;
  return {
    pre: title.slice(0, at),
    hit: title.slice(at, end),
    post: title.slice(end),
    rank: at === 0 ? 0 : isWordChar(text[at - 1]) ? 2 : 1,
  };
};

/**
 * Titles containing the query come first and line up on it. Items that match
 * only through a tag, technology or category fill whatever room is left.
 */
export const lineUp = (items, query, limit = 8) => {
  if (!query.trim()) return { rows: [], lined: 0, total: 0 };
  const seen = new Set();
  const pool = items.filter((item) => {
    if (item.type === 'command' || !item.title || !item.path) return false;
    if (seen.has(item.path)) return false;
    seen.add(item.path);
    return true;
  });
  const lined = [];
  const titled = new Set();
  pool.forEach((item) => {
    const split = splitTitle(item.title, query);
    if (!split) return;
    titled.add(item.path);
    lined.push({ item, ...split });
  });
  lined.sort((a, b) => a.rank - b.rank || a.pre.length - b.pre.length);
  const also = filterItems(pool, query.trim())
    .filter((item) => !titled.has(item.path))
    .map((item) => ({ item, pre: '', hit: '', post: item.title }));
  const shown = lined.slice(0, limit);
  return {
    rows: [...shown, ...also.slice(0, limit - shown.length)],
    lined: shown.length,
    total: lined.length + also.length,
  };
};

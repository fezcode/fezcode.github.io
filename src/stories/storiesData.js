/**
 * storiesData.js: pure helpers that turn the PIML files in public/stories
 * into the `options.data` shape consumed by storiesApp.js. No React, no DOM,
 * no dependencies. See README.md in this folder for the full shape.
 *
 *   normaliseStories({ books, characters, places, items, timeline, authors },
 *                    { stats, plates, tints })            -> data
 *   storyStats(markdown)                                  -> { words, firstLine }
 *   collectStats(books, loadText, { firstOnly })          -> Promise<stats>
 *
 * Word counts and first lines are NOT in the PIML index. They are derived
 * from the episode text: pass them in as `stats` (keyed "bookId.episodeId")
 * or leave them out. Without them the app still works: it hides word-count
 * figures, draws the story bars at one length (progress only), learns each
 * count when a story is opened and skips the intro trailer.
 */

/** Poster colours per volume, [background, ink]. The wall owns this palette. */
export const VOLUME_TINTS = [
  ['#1B3CF2', '#F4EEDD'],
  ['#E8281F', '#FFD6DC'],
  ['#F1FF3A', '#4A1FE0'],
  ['#FFC21A', '#121212'],
  ['#FF5B1F', '#0C2A2C'],
  ['#FF4A93', '#3A0417'],
  ['#A8DCFF', '#0B1E6E'],
];

/** The six painted plates in public/stories/meta-items. */
export const PLATE_FILES = [
  'alilberry_extract.png',
  'beret_of_lorhud_krauper.png',
  'soul_of_viyu.png',
  'the_chronometer.png',
  'touch_of_rose.png',
  'valeth_notebook.png',
];

const ROMAN = { I: 1, V: 5, X: 10, L: 50, C: 100 };
const str = (v) => (v == null ? '' : String(v));
const list = (v, key) =>
  Array.isArray(v) ? v : v && Array.isArray(v[key]) ? v[key] : [];

function fromRoman(r) {
  const s = str(r).toUpperCase();
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const a = ROMAN[s[i]];
    const b = ROMAN[s[i + 1]] || 0;
    if (!a) return 0;
    n += a < b ? -a : a;
  }
  return n;
}

/** "Doctor Blade" -> "doctor-blade" (Turkish letters folded to ASCII). */
export function slugify(s) {
  const map = { ı: 'i', İ: 'i', ş: 's', Ş: 's', ğ: 'g', Ğ: 'g' };
  return (
    str(s)
      .replace(/[ıİşŞğĞ]/g, (c) => map[c])
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'x'
  );
}

/** Markdown -> plain prose, good enough for counting and for a first line. */
export function stripMarkdown(text) {
  return str(text)
    .replace(/\r/g, '')
    .replace(/^\s{0,3}#{1,6}\s+.*$/gm, ' ')
    .replace(/^\s{0,3}([-*_])(\s*\1){2,}\s*$/gm, ' ')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s*([-*+]|\d+\.)\s+/gm, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*\*|\*\*|\*|___|__|`)/g, '')
    .replace(/(^|[^A-Za-z0-9])_(?=\S)/g, '$1')
    .replace(/_(?=[^A-Za-z0-9]|$)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function countWords(text) {
  const t = stripMarkdown(text);
  return t ? t.split(' ').length : 0;
}

/** The opening sentence of a story, for the intro trailer. */
export function firstLineOf(text) {
  /* headings and "Label: value" lines are not prose: start at the first
     paragraph that reads like a sentence */
  const paras = str(text)
    .replace(/\r/g, '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(
      (p) =>
        p &&
        !/^\s{0,3}#{1,6}\s/.test(p) &&
        !/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(p),
    );
  const prose = paras.find((p) => !/^\*\*[^*]+:\*\*/.test(p)) || paras[0] || '';
  const t = stripMarkdown(prose).slice(0, 600);
  const re = /[.!?…]["”’)]?(?=\s+["“‘([]?[A-ZÇĞİÖŞÜ]|$)/g;
  let m;
  while ((m = re.exec(t))) {
    const cut = t.slice(0, m.index + m[0].length);
    const words = cut.split(' ');
    const lastWord = words[words.length - 1];
    if (/^(Dr|St|Mr|Mrs|Ms)\.$/.test(lastWord) || words.length < 4) continue;
    return cut;
  }
  return t;
}

export function storyStats(text) {
  return { words: countWords(text), firstLine: firstLineOf(text) };
}

/**
 * Loads episode texts and returns { "bookId.episodeId": { words, firstLine } }.
 * `books` is either the parsed PIML books array or normalised data.books.
 * `loadText(bookId, episodeId)` is the same loader given to mountStories.
 * `firstOnly` loads just the first story of each volume (all the intro needs).
 * Failed loads are skipped.
 */
export async function collectStats(books, loadText, options) {
  const firstOnly = !!(options && options.firstOnly);
  const jobs = [];
  list(books, 'books').forEach((b) => {
    const bookId = b.bookId != null ? b.bookId : b.id;
    const eps = b.episodes || [];
    (firstOnly ? eps.slice(0, 1) : eps).forEach((e) => {
      jobs.push(
        Promise.resolve()
          .then(() => loadText(bookId, e.id))
          .then((text) => [bookId + '.' + e.id, storyStats(text)])
          .catch(() => null),
      );
    });
  });
  const out = {};
  (await Promise.all(jobs)).forEach((r) => {
    if (r) out[r[0]] = r[1];
  });
  return out;
}

const tokens = (s) =>
  str(s)
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((w) => w && w !== 'of' && w !== 'the' && w !== 's');
const baseName = (p) => str(p).split(/[\\/]/).pop();
const stem = (p) => baseName(p).replace(/\.[a-z0-9]+$/i, '');

/**
 * Converts the objects parsed from the repository's PIML files into the
 * `options.data` shape. Every argument may be the parsed object
 * ({ books: [...] }) or the bare array, exactly as useStoriesData exposes them.
 *
 * options.stats   { "bookId.episodeId": { words, firstLine } }  (optional)
 * options.plates  plate filenames available under assetBase
 *                 (default PLATE_FILES; pass .webp names if you serve those)
 * options.tints   per-volume [bg, fg] pairs (default VOLUME_TINTS)
 */
export function normaliseStories(src, options) {
  const s = src || {};
  const o = options || {};
  const stats = o.stats || {};
  const tints = o.tints || VOLUME_TINTS;
  const plates = (o.plates || PLATE_FILES).map(baseName);

  const rawBooks = list(s.books, 'books')
    .slice()
    .sort((a, b) => Number(a.bookId) - Number(b.bookId));

  const books = rawBooks.map((b, bi) => {
    const title = str(b.bookTitle);
    const tint = tints[bi % tints.length] || ['#0b0b0b', '#f6f5f1'];
    return {
      id: b.bookId,
      title,
      name: title.replace(/^[^\s:]+\s+[IVXLC]+\s*:\s*/i, '') || title,
      bg: tint[0],
      fg: tint[1],
      episodes: (b.episodes || []).map((e) => {
        const st = stats[b.bookId + '.' + e.id] || {};
        const ep = {
          id: e.id,
          title: str(e.title),
          author: str(e.author),
          date: str(e.date),
        };
        const words = Number(e.words != null ? e.words : st.words) || 0;
        const firstLine = str(e.firstLine || st.firstLine);
        if (words > 0) ep.words = words;
        if (firstLine) ep.firstLine = firstLine;
        return ep;
      }),
    };
  });

  /* "Volume III: The RedLink Arc" -> bookId 3, whatever language the books
     index is in: by exact title, then by the Roman numeral, then by name */
  const bookIdOf = (title, id) => {
    if (id != null && rawBooks.some((b) => String(b.bookId) === String(id)))
      return rawBooks.find((b) => String(b.bookId) === String(id)).bookId;
    const t = str(title).trim().toLowerCase();
    if (!t) return null;
    const exact = books.find((b) => b.title.toLowerCase() === t);
    if (exact) return exact.id;
    const m = /^[^\s:]+\s+([IVXLC]+)\b/i.exec(str(title).trim());
    const n = m ? fromRoman(m[1]) : 0;
    if (n) {
      const byId = books.find((b) => Number(b.id) === n);
      if (byId) return byId.id;
      if (books[n - 1]) return books[n - 1].id;
    }
    const byName = books.find((b) => t.indexOf(b.name.toLowerCase()) > -1);
    return byName ? byName.id : null;
  };

  const used = {};
  const uid = (prefix, name) => {
    const base = slugify(name);
    let id = base;
    let n = 2;
    while (used[prefix + id]) id = base + '-' + n++;
    used[prefix + id] = 1;
    return id;
  };

  const characters = list(s.characters, 'characters').map((c) => ({
    id: uid('c:', c.name),
    name: str(c.name),
    role: str(c.role),
    bookId: bookIdOf(c.book, c.bookId),
    description: str(c.description),
    status: str(c.status),
  }));

  const places = list(s.places, 'places').map((p) => ({
    id: uid('p:', p.name),
    name: str(p.name),
    type: str(p.type),
    category: str(p.category),
    bookId: bookIdOf(p.book, p.bookId),
    description: str(p.description),
    status: str(p.status),
  }));

  /* plates: an item's own `image` wins (matched to the available files by
     name, so a .png reference finds a .webp copy); the rest are matched by
     the words in the filename, as the prototype did */
  const rawItems = list(s.items, 'items');
  const plateOf = {};
  const taken = {};
  rawItems.forEach((it, i) => {
    if (!it.image) return;
    const want = stem(it.image).toLowerCase();
    const hit = plates.find((p) => stem(p).toLowerCase() === want);
    plateOf[i] = hit || baseName(it.image);
    taken[plateOf[i]] = 1;
  });
  plates.forEach((file) => {
    if (taken[file]) return;
    const pt = tokens(file.replace(/_/g, ' '));
    let best = -1;
    let score = 0;
    rawItems.forEach((it, i) => {
      if (plateOf[i]) return;
      const tt = tokens(str(it.name) + ' ' + str(it.owner));
      const sc = pt.filter((w) => tt.indexOf(w) > -1).length / (pt.length || 1);
      if (sc > score) {
        score = sc;
        best = i;
      }
    });
    if (best > -1 && score >= 0.5) {
      plateOf[best] = file;
      taken[file] = 1;
    }
  });
  const items = rawItems.map((it, i) => {
    const item = {
      id: uid('i:', it.name),
      name: str(it.name),
      type: str(it.type),
      bookId: bookIdOf(it.book, it.bookId),
      description: str(it.description),
      owner: str(it.owner),
    };
    if (plateOf[i]) item.plate = plateOf[i];
    return item;
  });

  const timeline = list(s.timeline, 'timeline').map((e) => ({
    title: str(e.eraTitle),
    span: str(e.eraSpan),
    description: str(e.eraDescription),
    events: (e.events || []).map((v) => ({
      year: str(v.year),
      title: str(v.title),
      description: str(v.description),
      bookId: bookIdOf(v.book, v.bookId),
    })),
  }));

  const authors = list(s.authors, 'authors').map((a) => ({
    name: str(a.name),
    alias: str(a.alias || a.name),
    website: str(a.website),
    image: str(a.image),
  }));

  return { books, characters, places, items, timeline, authors };
}

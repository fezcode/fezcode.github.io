import piml from 'piml';

/**
 * Loaders for the "From Serfs and Frauds" data in public/stories, used by the
 * /stories page. Parsed PIML files are cached per URL at module level, so a
 * language switch or a return visit does not refetch them.
 */

const cache = new Map();

export function loadPiml(url) {
  if (cache.has(url)) return cache.get(url);
  const promise = (async () => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to load ${url} (${res.status})`);
    return piml.parse(await res.text());
  })();
  cache.set(url, promise);
  promise.catch(() => cache.delete(url)); // don't cache failures
  return promise;
}

const booksUrl = (language) =>
  `/stories/books_${language === 'tr' ? 'tr' : 'en'}.piml`;

/**
 * Everything normaliseStories() needs, in one language. Only the books index
 * is translated; the other files are shared.
 */
export async function loadStoriesSources(language) {
  const [books, characters, places, items, timeline, authors] =
    await Promise.all([
      loadPiml(booksUrl(language)),
      loadPiml('/stories/characters.piml'),
      loadPiml('/stories/places.piml'),
      loadPiml('/stories/meta-items/items.piml'),
      loadPiml('/stories/timeline.piml'),
      loadPiml('/stories/authors.piml'),
    ]);
  return { books, characters, places, items, timeline, authors };
}

/**
 * Word counts and first lines written by scripts/generate-stories-stats.mjs.
 * Optional: without them the section still works, so a failure is an empty set.
 */
export async function loadStoriesStats(language) {
  try {
    const res = await fetch(
      `/stories/stats_${language === 'tr' ? 'tr' : 'en'}.json`,
    );
    if (!res.ok) return {};
    const stats = await res.json();
    return stats && typeof stats === 'object' ? stats : {};
  } catch {
    return {};
  }
}

/** An episode's markdown, found through its `filename` in the books index. */
export async function loadEpisodeText(bookId, episodeId, language) {
  const { books = [] } = await loadPiml(booksUrl(language));
  const book = books.find((b) => String(b.bookId) === String(bookId));
  const episode = (book?.episodes || []).find(
    (e) => String(e.id) === String(episodeId),
  );
  if (!episode?.filename)
    throw new Error(`Unknown story ${bookId}.${episodeId}`);
  const res = await fetch(`/stories/${episode.filename}`);
  if (!res.ok)
    throw new Error(`Failed to load ${episode.filename} (${res.status})`);
  return res.text();
}

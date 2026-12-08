import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import piml from 'piml';
import { storyStats } from '../src/stories/storiesData.js';

// Word counts and opening lines for every story, per language, so the
// /stories section shows reading times and plays its intro on a first visit
// without fetching all the episode texts in the browser. Uses the module's
// own storyStats(), so the numbers match what it would count itself. Pure
// file reads: it runs in milliseconds and belongs in `pregenerate`.
//
//   public/stories/books_<lang>.piml   the index: bookId, episode id, filename
//   public/stories/stats_<lang>.json   generated here:
//                                      { "bookId.episodeId": { words, firstLine } }

const started = performance.now();
const STORIES = join('public', 'stories');
const LANGUAGES = ['en', 'tr'];

let failed = false;
for (const language of LANGUAGES) {
  const index = join(STORIES, `books_${language}.piml`);
  if (!existsSync(index)) {
    console.error(`generate-stories-stats: ${index} is missing`);
    failed = true;
    continue;
  }
  const { books = [] } = piml.parse(readFileSync(index, 'utf8'));
  const stats = {};
  const missing = [];
  for (const book of books) {
    for (const episode of book.episodes || []) {
      const file = join(STORIES, String(episode.filename || ''));
      if (!episode.filename || !existsSync(file)) {
        missing.push(`${book.bookId}.${episode.id} (${episode.filename})`);
        continue;
      }
      stats[`${book.bookId}.${episode.id}`] = storyStats(
        readFileSync(file, 'utf8'),
      );
    }
  }
  // A story without a text file is a broken index: fail the build, not the page.
  if (missing.length) {
    console.error(
      `generate-stories-stats: ${language}: no text for ${missing.join(', ')}`,
    );
    failed = true;
  }
  const out = join(STORIES, `stats_${language}.json`);
  const json = `${JSON.stringify(stats, null, 2)}\n`;
  // Leave the file alone when nothing changed, so a build does not touch it.
  if (!existsSync(out) || readFileSync(out, 'utf8') !== json)
    writeFileSync(out, json);
  const words = Object.values(stats).reduce((n, s) => n + s.words, 0);
  console.log(
    `stories stats: ${language}: ${Object.keys(stats).length} stories, ${words} words -> ${out}`,
  );
}

console.log(
  `stories stats done in ${Math.round(performance.now() - started)}ms`,
);
if (failed) process.exit(1);

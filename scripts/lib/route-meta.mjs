import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import piml from 'piml';
import { storyEntries } from '../../pages/discoverRoutes.js';
import { resolveAwards } from '../../src/pages/awards/awardsData.js';
import {
  AWARDS_DESCRIPTION,
  AWARDS_IMAGE,
  yearSeo,
} from '../../src/pages/awards/yearSeo.js';

export const PUBLIC = 'public';
export const DIST = 'dist/client';
export const SITE = 'https://fezcode.com';
export const DEFAULT_IMAGE = '/images/og/default.png';
export const DEFAULT_DESC =
  'Fezcodex, a personal codex by fezcode: a digital vault of experimental software, architectural thoughts, and the pursuit of code as an art form.';

export function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

export function parsePimlItems(text) {
  const items = [];
  let current = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('> (item)')) {
      if (current) items.push(current);
      current = {};
      continue;
    }
    if (!current) continue;
    const m = line.match(/^\(([\w-]+)\)\s*(.*)$/);
    if (m) current[m[1]] = m[2];
  }
  if (current) items.push(current);
  return items;
}

// A post whose `image` points at a local file that doesn't exist would share a
// broken link; drop it so the build generates a card for that post instead.
function existingImage(image) {
  if (!image) return undefined;
  if (/^https?:\/\//.test(image)) return image;
  const local = join(PUBLIC, image.replace(/^\//, ''));
  return existsSync(local) ? image : undefined;
}

// Share card rendered by scripts/generate-codex-og.mjs, when one exists.
function codexCard(route) {
  const file = routeToOgPath(route);
  return existsSync(join(PUBLIC, file)) ? '/' + file : undefined;
}

function blogMeta(routeMap, posts) {
  for (const entry of posts) {
    if (!entry?.slug) continue;
    if (entry.series?.posts?.length) {
      routeMap.set(`/blog/series/${entry.slug}`, {
        title: entry.title,
        description: entry.description,
        image:
          existingImage(entry.image) || codexCard(`/blog/series/${entry.slug}`),
        type: 'article',
      });
      for (const ep of entry.series.posts) {
        if (!ep?.slug) continue;
        routeMap.set(`/blog/series/${entry.slug}/${ep.slug}`, {
          title: ep.title || entry.title,
          description: ep.description || entry.description,
          image:
            existingImage(ep.image) ||
            existingImage(entry.image) ||
            codexCard(`/blog/series/${entry.slug}/${ep.slug}`),
          type: 'article',
        });
      }
    } else {
      routeMap.set(`/blog/${entry.slug}`, {
        title: entry.title,
        description: entry.description,
        image: existingImage(entry.image) || codexCard(`/blog/${entry.slug}`),
        type: 'article',
      });
    }
  }
}

// Strip quotes that wrap the whole title (some quote titles are ""...""),
// but keep a title that merely starts with a quoted phrase.
function unwrapQuotes(title) {
  let t = title?.trim();
  while (t && t.length > 1 && t.startsWith('"') && t.endsWith('"'))
    t = t.slice(1, -1).trim();
  return t;
}

function logsMeta(routeMap) {
  const root = join(PUBLIC, 'logs');
  if (!existsSync(root)) return;
  for (const cat of readdirSync(root, { withFileTypes: true })) {
    if (!cat.isDirectory()) continue;
    const pimlPath = join(root, cat.name, `${cat.name}.piml`);
    if (!existsSync(pimlPath)) continue;
    const items = parsePimlItems(readFileSync(pimlPath, 'utf8'));
    for (const it of items) {
      if (!it.slug) continue;
      const meta = {
        title: unwrapQuotes(it.title) || cat.name,
        description: it.description,
        // Share the generated card even when the log has its own image.
        image:
          codexCard(`/logs/${cat.name}/${it.slug}`) || existingImage(it.image),
        type: 'article',
      };
      routeMap.set(`/logs/${cat.name}/${it.slug}`, meta);
      // The discovery gallery shows the same entry; share it the same way.
      routeMap.set(`/discovery/${cat.name}/${it.slug}`, meta);
    }
  }
}

function projectsMeta(routeMap) {
  const registryPath = join(PUBLIC, 'projects', 'projects.piml');
  if (!existsSync(registryPath)) return;
  const { projects } = piml.parse(readFileSync(registryPath, 'utf8'));
  if (!Array.isArray(projects)) return;
  for (const project of projects) {
    if (!project?.slug) continue;
    routeMap.set(`/projects/${project.slug}`, {
      title: `${project.title} | Fezcodex`,
      description: project.shortDescription,
      image: project.image,
      type: 'website',
    });
  }
}

function wordupMeta(routeMap) {
  routeMap.set('/wordup', {
    title: 'Wordup — A living lexicon | Fezcodex',
    description:
      "Invented Turkish and English words for feelings that don't have a name yet. Explore a living lexicon by fezcode.",
    image: '/images/og/wordup.webp',
    type: 'website',
  });
  const registryPath = join(PUBLIC, 'wordup', 'words.piml');
  if (!existsSync(registryPath)) return;
  const { words = [] } = piml.parse(readFileSync(registryPath, 'utf8'));
  for (const word of words) {
    if (!word?.slug) continue;
    routeMap.set(`/wordup/${word.slug}`, {
      title: `${word.word} — Wordup | Fezcodex`,
      description: word.definition,
      image:
        word.ogImage || word.image || `/images/og/wordup/${word.slug}.webp`,
      type: 'article',
    });
  }
}

// Same words as the pages' own <Seo> tags: see src/pages/awards/yearSeo.js.
function awardsMeta(routeMap) {
  routeMap.set('/awards', {
    title: 'Fezcode Awards | Fezcodex',
    description: AWARDS_DESCRIPTION,
    image: AWARDS_IMAGE,
    type: 'website',
  });
  const file = join(PUBLIC, 'awards', 'awards.piml');
  if (!existsSync(file)) return;
  const logs = {};
  const { awards = [] } = piml.parse(readFileSync(file, 'utf8'));
  for (const category of awards.flatMap((award) => award.categories || [])) {
    const log = join(PUBLIC, 'logs', category.log, `${category.log}.piml`);
    if (logs[category.log] || !existsSync(log)) continue;
    logs[category.log] = piml.parse(readFileSync(log, 'utf8')).logs || [];
  }
  for (const award of resolveAwards({ awards }, logs)) {
    if (award.locked) continue;
    const { title, description, image } = yearSeo(award);
    routeMap.set(`/awards/${award.year}`, {
      title: `${title} | Fezcodex`,
      description,
      image,
      type: 'website',
    });
  }
}

// Pages with a fixed address. Wording follows what each page already says
// about itself in its own <Seo> tag, so a shared link and the open tab agree.
// The home page is left out on purpose: it keeps the shell's own tags.
const STATIC_META = {
  '/about': ['About | Fezcodex', 'Learn more about the creator of Fezcodex.'],
  '/about/friends': [
    'Friends of the Show | Fezcodex',
    'A curated list of signals, portals, and archives from the digital garden.',
  ],
  '/achievements': [
    'Achievements | Fezcodex',
    'Track your progress and unlocked secrets in Fezcodex.',
  ],
  '/apps': ['Apps | Fezcodex', 'A collection of digital tools and artifacts.'],
  '/pinned-apps': [
    'Featured Apps | Fezcodex',
    'A curated selection of core tools and essential applications.',
  ],
  '/blog': ['Blog | Fezcodex', 'Posts and series from Fezcodex.'],
  '/logs': [
    'Logs | Fezcodex',
    'A collection of logs, thoughts, and other miscellaneous writings.',
  ],
  '/discovery': [
    'Discovery | Fezcodex',
    'A collection of logs, thoughts, and other miscellaneous writings.',
  ],
  '/projects': [
    'Projects | Fezcodex',
    'A curated collection of digital experiments and deployed systems.',
  ],
  '/vocab': [
    'Glossary | Fezcodex',
    'A dictionary of technical concepts and patterns.',
  ],
  '/tags': [
    'Tags | Fezcodex',
    'Every tag across Fezcodex posts, logs and projects.',
  ],
  '/graph': [
    'Knowledge Graph | Fezcodex',
    'Every post, app and project on Fezcodex, connected by the tags they share.',
  ],
  '/timeline': [
    'Timeline | Fezcodex',
    'A chronological overview of key milestones and events.',
  ],
  '/commands': [
    'All Commands | Fezcodex',
    'All the available commands that can be used in Fezcodex.',
  ],
  '/settings': [
    'Settings | Fezcodex',
    'Customize your experience and configure site settings.',
  ],
  '/colophon': ['Colophon | Fezcodex', "The facts of this site's making."],
  '/dashboard': [
    'Dashboard | Fezcodex',
    'The FZX Control Surface: Fezcodex metrics on phosphor LCDs and LED meters.',
  ],
  '/design': ['Design System | Fezcodex', 'Explore the Fezcodex themes.'],
  '/brufez': [
    'Brufez | Design Language Spec',
    'System documentation for the Brufez design language. A study in systemic transparency and digital rawness.',
  ],
  '/design/brufez': [
    'Brufez | Design Language Spec',
    'System documentation for the Brufez design language. A study in systemic transparency and digital rawness.',
  ],
  '/brufez/panels': [
    'Brufez | Two-Panel Layout',
    'Demonstration of the Brufez dual-panel architecture for information-dense interfaces.',
  ],
  '/design/brufez/panels': [
    'Brufez | Two-Panel Layout',
    'Demonstration of the Brufez dual-panel architecture for information-dense interfaces.',
  ],
  '/reading': [
    'Mission Logs // Intel | Fezcodex',
    'Classified operational intelligence and briefing materials.',
  ],
  '/terminal': [
    'Fezminal | Fezcodex',
    'Low-level architectural interface for Fezcodex archives.',
  ],
  '/the-vague': [
    'The Vague | Fezcodex',
    'Issues of The Vague. A collection of thoughts and whispers.',
  ],
  '/welcome': ['Welcome | Fezcodex', 'Setup your Fezcodex experience.'],
  '/stories': [
    'From Serfs and Frauds | Fezcodex',
    'Welcome to the world of From Serfs and Frauds, a Dungeons & Dragons campaign.',
  ],
  '/stories/authors': [
    'Authors | From Serfs and Frauds',
    'Meet the authors behind the Dungeons & Dragons stories, From Serfs and Frauds.',
  ],
  '/stories/characters': [
    'Characters | From Serfs and Frauds',
    'Meet the characters of the Dungeons & Dragons campaign, From Serfs and Frauds.',
  ],
  '/stories/items': [
    'Items | From Serfs and Frauds',
    'Inspect the artifacts and items of the Dungeons & Dragons campaign, From Serfs and Frauds.',
  ],
  '/stories/places': [
    'Places | From Serfs and Frauds',
    'Explore the locations and landmarks of the Dungeons & Dragons campaign, From Serfs and Frauds.',
  ],
  '/stories/timeline': [
    'Timeline | From Serfs and Frauds',
    "A timeline of the world of Thornus, from the end of the Great War to the Fall of St. Jude's, era by era.",
  ],
};

function staticMeta(routeMap) {
  for (const [route, [title, description]] of Object.entries(STATIC_META)) {
    routeMap.set(route, { title, description, type: 'website' });
  }
}

function appsMeta(routeMap) {
  const apps = readJson(join(PUBLIC, 'apps', 'apps.json')) || {};
  for (const category of Object.values(apps)) {
    for (const app of category?.apps || []) {
      if (!app?.to?.startsWith('/apps/') || !app.title) continue;
      routeMap.set(app.to, {
        title: `${app.title} | Fezcodex Apps`,
        description: app.description,
        type: 'website',
      });
    }
  }
}

// The vocabulary registry is a source module, so titles are read off it by
// pattern, the same way pages/discoverRoutes.js finds the slugs.
function vocabMeta(routeMap) {
  let source = '';
  try {
    source = readFileSync(join('src', 'data', 'vocabulary.js'), 'utf8');
  } catch {
    return;
  }
  const entry = /^ {2}'?([a-zA-Z0-9-]+)'?:\s*\{\s*title:\s*(['"])(.*?)\2,/gms;
  for (const [, slug, , title] of source.matchAll(entry)) {
    routeMap.set(`/vocab/${slug}`, {
      title: `${title} | Fezcodex Glossary`,
      description: `${title}, explained in the Fezcodex glossary of technical concepts and patterns.`,
      type: 'article',
    });
  }
}

function storiesMeta(routeMap) {
  const file = join(PUBLIC, 'stories', 'books_en.piml');
  if (!existsSync(file)) return;
  const { books = [] } = piml.parse(readFileSync(file, 'utf8'));
  for (const book of books) {
    if (!book?.bookId) continue;
    routeMap.set(`/stories/books/${book.bookId}`, {
      title: `${book.bookTitle} | From Serfs and Frauds`,
      description: `Explore the episodes of ${book.bookTitle}, a book in the From Serfs and Frauds D&D campaign.`,
      type: 'website',
    });
    for (const ep of book.episodes || []) {
      if (!ep?.id) continue;
      routeMap.set(`/stories/books/${book.bookId}/pages/${ep.id}`, {
        title: `${ep.title} | From Serfs and Frauds`,
        description: `Read the episode "${ep.title}" from the Dungeons & Dragons campaign, From Serfs and Frauds.`,
        type: 'article',
      });
    }
  }
}

function storyEntriesMeta(routeMap) {
  for (const entry of storyEntries()) {
    routeMap.set(entry.route, {
      title: `${entry.name} | ${entry.label} | From Serfs and Frauds`,
      description: entry.description || undefined,
      type: 'article',
    });
  }
}

// Each "===" block in a demystify index.txt is one record of "key: value" lines.
function demystifyRecords(file) {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split(/^===\s*$/m)
    .map((block) => {
      const record = {};
      for (const line of block.split(/\r?\n/)) {
        const m = line.match(/^([a-zA-Z]+):\s*(.+)$/);
        if (m) record[m[1]] = m[2].trim();
      }
      return record;
    })
    .filter((record) => record.id);
}

function titleCase(text) {
  return text
    .toLowerCase()
    .replace(/(^|[\s&/-])\p{L}/gu, (c) => c.toUpperCase());
}

function demystifyMeta(routeMap) {
  const root = join(PUBLIC, 'demystify');
  const collections = demystifyRecords(join(root, 'index.txt'));
  if (!collections.length) return;
  routeMap.set('/demystify', {
    title: 'Demystify | Fezcodex',
    description: collections
      .map((c) => c.blurb)
      .filter(Boolean)
      .join(' ')
      .slice(0, 300),
    type: 'website',
  });
  for (const collection of collections) {
    const name = titleCase(collection.name || collection.id);
    routeMap.set(`/demystify/${collection.id}`, {
      title: `${name} | Demystify | Fezcodex`,
      description: collection.blurb,
      type: 'website',
    });
    const entries = demystifyRecords(join(root, collection.id, 'index.txt'));
    for (const entry of entries) {
      routeMap.set(`/demystify/${collection.id}/${entry.id}`, {
        title: `${titleCase(entry.name || entry.id)} | Demystify ${name} | Fezcodex`,
        description: entry.sub || collection.blurb,
        type: 'article',
      });
    }
  }
}

function tagsMeta(routeMap) {
  const file = join(PUBLIC, 'tags', 'index.piml');
  if (!existsSync(file)) return;
  const { tags = [] } = piml.parse(readFileSync(file, 'utf8'));
  for (const tag of tags) {
    if (!tag?.slug) continue;
    const label = tag.label || tag.slug;
    routeMap.set(`/tags/${tag.slug}`, {
      title: `${label} | Tags | Fezcodex`,
      description:
        tag.description || `Posts, logs and projects tagged ${label}.`,
      type: 'website',
    });
  }
}

export function buildRouteMetaMap() {
  const map = new Map();
  // Fixed pages first, so the data-driven entries below win where both exist.
  staticMeta(map);
  appsMeta(map);
  vocabMeta(map);
  storiesMeta(map);
  storyEntriesMeta(map);
  demystifyMeta(map);
  tagsMeta(map);
  const posts = readJson(join(PUBLIC, 'posts', 'posts.json')) || [];
  blogMeta(map, posts);
  logsMeta(map);
  projectsMeta(map);
  wordupMeta(map);
  awardsMeta(map);
  return map;
}

export function routeToOgPath(route) {
  // /blog/foo -> images/og/blog/foo.webp
  // /logs/book/bar -> images/og/logs/book/bar.webp
  const clean = route.replace(/^\//, '').replace(/\/$/, '');
  return `images/og/${clean}.webp`;
}

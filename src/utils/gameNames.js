import {
  GENRES,
  KNOWN_TITLES,
  MOODS,
  SETTINGS,
  SOUNDS,
} from '../data/gameNameWords';

// Lowercase words in a template are printed as they are; the others are slots.
const TEMPLATES = [
  ['coined', 'coined'],
  // Listed twice: fused words make better one-word titles than plain nouns.
  ['coined', 'compound'],
  ['coined', 'compound'],
  ['place', 'place'],
  ['character', 'role'],
  ['idea', 'abstract'],
  ['idea', 'things'],

  ['idea', 'adj noun'],
  ['idea', 'adj things'],
  ['idea', 'noun things'],
  ['idea', 'the noun'],
  ['place', 'adj place'],
  ['place', 'noun place'],
  ['place', 'the place'],
  ['character', 'adj role'],
  ['character', 'noun role'],
  ['character', 'the role'],
  ['action', 'verb things'],
  ['action', 'verb coined'],
  ['coined', 'coined things'],
  ['coined', 'adj coined'],

  ['idea', 'things of abstract'],
  ['idea', 'abstract and things'],
  ['idea', 'the adj noun'],
  ['place', 'place of things'],
  ['place', 'adj noun place'],
  ['place', 'the adj place'],
  ['place', 'beyond the place'],
  ['character', 'role of things'],
  ['character', 'the adj role'],
  ['character', 'the noun role'],
  ['action', 'verb the role'],
  ['action', 'verb the place'],
  ['action', 'verb adj things'],
  ['coined', 'things of coined'],
  ['coined', 'role of coined'],

  ['idea', 'things of adj things'],
  ['idea', 'things of the role'],
  ['idea', 'the noun of abstract'],
  ['idea', 'the last adj noun'],
  ['place', 'place of the role'],
  ['place', 'place of adj things'],
  ['place', 'the place of things'],
  ['character', 'role of the place'],
  ['character', 'the role of coined'],
  ['character', 'the adj noun role'],
  ['action', 'verb the adj role'],
  ['action', 'verb the adj place'],
  ['coined', 'adj things of coined'],
  ['coined', 'coined and the role'],

  ['idea', 'the adj noun of abstract'],
  ['idea', 'adj things of the place'],
  ['idea', 'things of the adj role'],
  ['place', 'place of the adj role'],
  ['place', 'the adj place of things'],
  ['place', 'beyond the place of things'],
  ['character', 'the role of adj things'],
  ['character', 'role of the adj place'],
  ['action', 'verb the place of things'],
  ['action', 'verb the role of things'],
  ['coined', 'coined and the adj role'],
  ['coined', 'the adj things of coined'],

  ['idea', 'the things of the adj role'],
  ['idea', 'the noun and the adj role'],
  ['place', 'the adj place of adj things'],
  ['place', 'the place of the adj role'],
  ['character', 'the adj role of the place'],
  ['character', 'the role and the adj noun'],
  ['action', 'verb the adj role of things'],
  ['action', 'verb the place of adj things'],
  ['coined', 'coined and the place of things'],
  ['coined', 'the adj role of adj coined'],
].map(([shape, pattern]) => ({ shape, slots: pattern.split(' ') }));

const FIXED = new Set(['the', 'of', 'and', 'beyond', 'last']);
const LOWER = new Set(['the', 'of', 'and']);

export const WORD_COUNTS = [1, 2, 3, 4, 5, 6];
export const NO_LENGTH_LIMIT = 60;
export const SHAPES = [
  { value: 'any', label: 'Any shape' },
  { value: 'idea', label: 'Object or idea' },
  { value: 'place', label: 'Place' },
  { value: 'character', label: 'Character' },
  { value: 'action', label: 'Action' },
  { value: 'coined', label: 'Invented name' },
];
export const EXTRAS = [
  { value: 'none', label: 'None' },
  { value: 'number', label: 'Sequel number (2, 3…)' },
  { value: 'roman', label: 'Roman numeral (II, III…)' },
  { value: 'edition', label: 'Edition (Remastered…)' },
];
export const DEFAULT_OPTIONS = {
  genre: 'rpg',
  blend: 'none',
  setting: 'any',
  mood: 'any',
  words: 0, // 0 = any count
  shape: 'any',
  the: 'any', // any | always | never
  include: '',
  position: 'any', // any | first | last
  letter: '',
  avoid: '',
  maxLength: NO_LENGTH_LIMIT,
  alliterate: false,
  subtitle: false,
  extra: 'none',
};

const NUMBERS = ['2', '3', '4', '5'];
const NUMERALS = ['II', 'III', 'IV', 'V'];
const EDITIONS = [
  'Remastered',
  'Definitive Edition',
  'Director’s Cut',
  'Game of the Year Edition',
  'Anniversary Edition',
];

const pick = (list, rng) => list[Math.floor(rng() * list.length)];
const splitWords = (text) => text.trim().split(/\s+/).filter(Boolean);
const capital = (word) => word.charAt(0).toUpperCase() + word.slice(1);
const initial = (word) => word.charAt(0).toLocaleLowerCase('en');

// The slots your own word may take without breaking the grammar.
const hostSlots = ({ slots }, position) => {
  const last = slots.length - 1;
  const firstContent = slots.findIndex((slot) => slot !== 'the');
  return slots.reduce((found, slot, index) => {
    if (FIXED.has(slot) || slot === 'verb') return found;
    if (slot === 'adj' && position !== 'first') return found;
    if (position === 'first' && index !== firstContent) return found;
    if (position === 'last' && index !== last) return found;
    return [...found, index];
  }, []);
};

// Templates that can satisfy the word count, shape, "The" and own-word rules.
export function matchingTemplates(options) {
  const own = splitWords(options.include).length;
  return TEMPLATES.filter((template) => {
    const { shape, slots } = template;
    const length = slots.length + Math.max(0, own - 1);
    if (options.words ? length !== options.words : length > 6) return false;
    if (options.shape !== 'any' && options.shape !== shape) return false;
    if (options.the === 'always' && slots[0] !== 'the') return false;
    if (options.the === 'never' && slots[0] === 'the') return false;
    return !own || hostSlots(template, options.position).length > 0;
  });
}

const coin = (sound, rng) => {
  const { start, middle, end } = SOUNDS[sound];
  const word =
    pick(start, rng) + (rng() < 0.4 ? pick(middle, rng) : '') + pick(end, rng);
  // Skip joins nobody could pronounce, such as "Drauomoth" or "Uroggrim".
  return /[aeiou]{3}|[^aeiouy]{4}|(.)\1/i.test(word) ? null : word;
};

const compound = (heads, tails, rng) => {
  const head = pick(heads, rng);
  const tail = pick(tails, rng);
  // "Fistfist" and "Starrrise" style joins read as typos.
  if (head.toLowerCase() === tail || head.slice(-1) === tail[0]) return null;
  return head + tail;
};

// Genre leads; setting and mood colour the slots they have words for.
function wordFor(slot, options, letter, rng) {
  const genres = [GENRES[options.genre], GENRES[options.blend]].filter(Boolean);
  const setting = SETTINGS[options.setting];
  const mood = MOODS[options.mood];
  const fits = (word) => word && (!letter || initial(word) === letter);

  if (slot === 'coined' || slot === 'compound') {
    for (let i = 0; i < 60; i += 1) {
      const genre = pick(genres, rng);
      const heads = setting && rng() < 0.45 ? setting.heads : genre.heads;
      const word =
        slot === 'coined'
          ? coin(genre.sound, rng)
          : compound(heads, pick(genres, rng).tails, rng);
      if (fits(word)) return word;
    }
    return null;
  }

  const sources = [
    ...genres.map((words) => [words[slot], 5 / genres.length]),
    [setting?.[slot], 4],
    [mood?.[slot], 4],
  ]
    .map(([words, weight]) => [(words || []).filter(fits), weight])
    .filter(([words]) => words.length);
  let roll = rng() * sources.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [words, weight] of sources) {
    roll -= weight;
    if (roll <= 0) return pick(words, rng);
  }
  return null;
}

// "Star" next to "Starfall", or "Echo" next to "Echoes".
const tooSimilar = (a, b) => {
  const [x, y] = [a.toLowerCase(), b.toLowerCase()];
  return (
    x === y ||
    (Math.min(x.length, y.length) > 2 &&
      (x.startsWith(y.slice(0, 4)) || y.startsWith(x.slice(0, 4))))
  );
};

function fillTemplate(template, options, rng, locked = null) {
  const own = splitWords(options.include).map(capital).join(' ');
  const hosts = own && !locked ? hostSlots(template, options.position) : [];
  const host = hosts.length ? pick(hosts, rng) : -1;
  const firstContent = template.slots.findIndex((slot) => slot !== 'the');
  const wanted = initial(options.letter.trim());
  let shared = '';
  if (options.alliterate) {
    const kept = locked?.find((token) => token.locked && !token.fixed);
    shared = (kept && initial(kept.text)) || wanted || (own && initial(own));
  }

  const tokens = [];
  for (const [index, slot] of template.slots.entries()) {
    const kept = locked?.[index];
    if (FIXED.has(slot)) {
      const text = index && LOWER.has(slot) ? slot : capital(slot);
      tokens.push({ slot, text, fixed: true });
    } else if (kept && (kept.locked || kept.own)) {
      tokens.push(kept);
    } else if (index === host) {
      tokens.push({ slot, text: own, own: true });
    } else {
      const letter = (index === firstContent && wanted) || shared;
      const text = wordFor(slot, options, letter, rng);
      if (!text) return null;
      if (options.alliterate && !shared) shared = initial(text);
      tokens.push({ slot, text });
    }
  }

  const content = tokens.filter((token) => !token.fixed);
  if (template.slots.includes('last') && content.some((t) => t.text === 'Last'))
    return null;
  if (wanted && initial(tokens[firstContent].text) !== wanted) return null;
  if (options.alliterate && content.some((t) => initial(t.text) !== shared))
    return null;
  for (let i = 0; i < content.length; i += 1)
    for (let j = 0; j < i; j += 1)
      if (tooSimilar(content[i].text, content[j].text)) return null;
  return tokens;
}

const SUBTITLE_TEMPLATES = TEMPLATES.filter(
  ({ shape, slots }) =>
    shape !== 'coined' && slots.length > 1 && slots.length < 5,
);

function buildExtras(options, main, rng) {
  let subtitle = '';
  if (options.subtitle) {
    // The brief's word rules are about the title itself, not its subtitle.
    const loose = { ...options, include: '', letter: '', alliterate: false };
    for (let i = 0; i < 20 && !subtitle; i += 1) {
      const tokens = fillTemplate(pick(SUBTITLE_TEMPLATES, rng), loose, rng);
      const clash = tokens?.some(
        (token) =>
          !token.fixed &&
          main.some(
            (other) => !other.fixed && tooSimilar(token.text, other.text),
          ),
      );
      if (tokens && !clash) subtitle = tokens.map((t) => t.text).join(' ');
    }
    if (!subtitle) return null;
  }
  const number =
    options.extra === 'number'
      ? pick(NUMBERS, rng)
      : options.extra === 'roman'
        ? pick(NUMERALS, rng)
        : '';
  const edition = options.extra === 'edition' ? pick(EDITIONS, rng) : '';
  return (
    (number && ` ${number}`) +
    (subtitle && `: ${subtitle}`) +
    (edition && (subtitle ? ` – ${edition}` : ` ${edition}`))
  );
}

function attempt(template, options, rng, locked) {
  const tokens = fillTemplate(template, options, rng, locked);
  if (!tokens) return null;
  const main = tokens.map((token) => token.text).join(' ');
  if (KNOWN_TITLES.has(main.toLowerCase().replace(/^the /, ''))) return null;
  const tail = buildExtras(options, tokens, rng);
  if (tail === null) return null;
  const title = main + tail;
  if (options.maxLength < NO_LENGTH_LIMIT && title.length > options.maxLength)
    return null;
  const lower = title.toLowerCase();
  const banned = options.avoid
    .toLowerCase()
    .split(/[\s,]+/)
    .filter(Boolean);
  if (banned.some((word) => lower.includes(word))) return null;
  return { title, main, tail, tokens, template, genre: options.genre };
}

// Up to `count` different names. Fewer (or none) when the brief is too tight.
export function generateNames(options, count, rng = Math.random) {
  const templates = matchingTemplates(options);
  if (!templates.length) return [];
  // Pick the length first, so long patterns don't crowd out short ones.
  const byLength = Object.values(
    templates.reduce((groups, template) => {
      (groups[template.slots.length] ||= []).push(template);
      return groups;
    }, {}),
  );
  const names = new Map();
  for (let i = 0; i < 400 + count * 60 && names.size < count; i += 1) {
    const name = attempt(pick(pick(byLength, rng), rng), options, rng);
    if (name && !names.has(name.title)) names.set(name.title, name);
  }
  return [...names.values()];
}

// Same pattern, new words everywhere except the locked ones.
export function rerollName(name, options, rng = Math.random) {
  for (let i = 0; i < 400; i += 1) {
    const next = attempt(name.template, options, rng, name.tokens);
    if (next && next.title !== name.title) return next;
  }
  return null;
}

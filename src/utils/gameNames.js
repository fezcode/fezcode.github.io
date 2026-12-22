import {
  GENRES,
  KNOWN_TITLES,
  MOODS,
  SETTINGS,
  SOUNDS,
} from '../data/gameNameWords';
import { GENRE_TWISTS, MUTATIONS, SHARED } from '../data/gameNameTwists';

// A naming style is a list of patterns. Lowercase names from SLOTS are filled in;
// everything else is printed as written. "a" turns into "an" where needed.
const SLOTS = new Set(
  `adj noun things place role abstract verb coined compound mutant odd pop myth
  era gerund frame city latin latinate first surname owner keeper tail`
    .trim()
    .split(/\s+/),
);

const PLAIN = {
  idea: `
    abstract
    adj noun | adj things | noun things
    things of abstract | abstract and things | the adj noun
    things of adj things | things of the role | the noun of abstract | the Last adj noun
    the adj noun of abstract | adj things of the place | things of the adj role
    the things of the adj role | the noun and the adj role`,
  place: `
    adj place | noun place
    place of things | adj noun place | the adj place | Beyond the place
    place of the role | place of adj things | the place of things
    place of the adj role | the adj place of things | Beyond the place of things
    the adj place of adj things | the place of the adj role`,
  character: `
    adj role | noun role
    role of things | the adj role | the noun role
    role of the place | the role of coined | the adj noun role
    the role of adj things | role of the adj place
    the adj role of the place | the role and the adj noun`,
  action: `
    verb things | verb coined
    verb the role | verb the place | verb adj things
    verb the adj role | verb the adj place
    verb the place of things | verb the role of things
    verb the adj role of things | verb the place of adj things`,
  coined: `
    coined | compound | compound
    coined things | adj coined | the compound
    things of coined | role of coined
    adj things of coined | coined and the role
    coined and the adj role | the adj things of coined
    coined and the place of things | the adj role of adj coined`,
};

const BOLD = {
  couple: `
    pop myth | odd myth | pop myth | pop things | pop place | odd place | odd abstract
    adj pop myth | pop myth role | myth and odd | the odd myth
    the role of pop myth | pop myth and things | the Last odd of myth
    the adj role of pop myth | pop Nights in adj myth
    the role and the odd of myth`,
  hero: `
    first surname | first surname | Inspector surname | Saint first | Mother surname
    first surname Lives | first the role | Who Is surname? | the surname abstract
    Who Killed first surname? | first surname Must Die | the adj first surname | Goodnight, first surname
    first surname and the odd | the Trial of first surname | the Last odd of surname
    the Many Deaths of first surname | first surname and the adj noun`,
  project: `
    mutant | mutant
    frame mutant | frame mutant | frame odd | frame coined | the mutant
    frame mutant Zero | frame mutant Nine | the adj mutant
    Welcome to Camp mutant | Attack of the mutant | Beware of the mutant
    Nobody Survives Camp mutant Alone | the mutant in Room Nine
    Everything Is Fine at Hotel mutant | Everything Is Fine at Camp mutant`,
  era: `
    noun era | odd era | noun gerund | odd era | place gerund
    adj noun era | the odd era | the noun gerund
    Age of the role | Gospel of the role | the adj odd era
    the Age of adj things | the Theory of adj things
    the odd Republic of the place | the odd Parade of the place`,
  hotline: `
    odd city | noun city | pop city
    adj odd city | role of city | Midnight in city
    the Last role in city | the odd of city | No things in city
    the adj role of city | city Is Full of things
    the Last adj odd in city`,
  owner: `
    owner tail | owner odd | owner tail
    owner adj tail | owner Last tail | the keeper tail
    the keeper Second Best odd | owner Guide to things
    owner Guide to adj things | owner tail and the odd
    the keeper Guide to adj things`,
  latin: `
    latin latinate
    latin latinate Zero | latin and odd
    latin and the odd`,
  phrase: `
    things, Please | Mostly things | Goodnight, role | Against abstract
    Don’t Trust things | No More things | Everybody Loves abstract | This Is abstract | Sorry About abstract | Too Many things
    Don’t Wake the role | Nobody Mourns the role | We Were Once things | My Neighbor the role | Sorry About the odd | Never Trust a role
    Please Don’t Feed the role | What the role Left Behind | All Our things Are Lonely | How to Bury a role | My Father Was a role
    the Night the role Came Home | How to Befriend a adj role | Nobody Told the role About abstract | the Last Honest role Alive | One Does Not verb the role`,
};

const capital = (word) => word.charAt(0).toUpperCase() + word.slice(1);

const parse = (styles, bold) =>
  Object.entries(styles).flatMap(([shape, patterns]) =>
    patterns
      .trim()
      .split(/\s*[|\n]\s*/)
      .map((pattern) => {
        const words = pattern.split(' ').map((word) => {
          const [, slot, after] = word.match(/^(.*?)([,?]?)$/);
          return { slot, after };
        });
        return { shape, bold, words, slots: words.map(({ slot }) => slot) };
      }),
  );
const TEMPLATES = [...parse(PLAIN, false), ...parse(BOLD, true)];

export const WORD_COUNTS = [1, 2, 3, 4, 5, 6];
export const NO_LENGTH_LIMIT = 60;
export const BOLDNESS = [
  { value: 'classic', label: 'Classic' },
  { value: 'bold', label: 'Bold' },
  { value: 'wild', label: 'Wild' },
];
export const SHAPES = [
  { value: 'any', label: 'A mix of everything' },
  { value: 'couple', label: 'Odd couple (Disco Elysium)' },
  { value: 'hero', label: 'Punning hero (Max Payne)' },
  { value: 'project', label: 'Secret project (Project Zomboid)' },
  { value: 'era', label: 'Big idea (Dragon Age)' },
  { value: 'hotline', label: 'Far-off city (Hotline Miami)' },
  { value: 'owner', label: 'Someone’s something (Baldur’s Gate)' },
  { value: 'latin', label: 'Dead language (Deus Ex)' },
  { value: 'phrase', label: 'Strange sentence (Papers, Please)' },
  { value: 'idea', label: 'Classic: object or idea' },
  { value: 'place', label: 'Classic: place' },
  { value: 'character', label: 'Classic: character' },
  { value: 'action', label: 'Classic: action' },
  { value: 'coined', label: 'Classic: invented name' },
];
export const STYLE_NAMES = Object.fromEntries(
  SHAPES.map(({ value, label }) => [
    value,
    capital(label.replace(/^Classic: | \(.*$/g, '')),
  ]),
);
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
  boldness: 'bold', // classic | bold | wild; ignored when a style is chosen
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
const initial = (word) => word.charAt(0).toLocaleLowerCase('en');

// The slots your own word may take without breaking the grammar.
const HOSTS = new Set(
  'noun things place role abstract coined compound mutant odd myth'.split(' '),
);
const hostSlots = ({ slots }, position) => {
  const last = slots.length - 1;
  const firstContent = slots.findIndex((slot) => slot !== 'the');
  return slots.reduce((found, slot, index) => {
    if (!HOSTS.has(slot) && !(slot === 'adj' && position === 'first'))
      return found;
    if (position === 'first' && index !== firstContent) return found;
    if (position === 'last' && index !== last) return found;
    return [...found, index];
  }, []);
};

// Templates that can satisfy the word count, style, "The" and own-word rules.
export function matchingTemplates(options) {
  const own = splitWords(options.include).length;
  return TEMPLATES.filter((template) => {
    const { shape, slots, bold } = template;
    const length = slots.length + Math.max(0, own - 1);
    if (options.words ? length !== options.words : length > 6) return false;
    if (options.shape !== 'any') {
      if (options.shape !== shape) return false;
    } else if (
      bold ? options.boldness === 'classic' : options.boldness === 'wild'
    )
      return false;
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

const wordsOf = (key) => ({ ...GENRES[key], ...GENRE_TWISTS[key] });

// Genre leads; setting and mood colour the slots they have words for.
function wordFor(slot, options, letter, rng) {
  if (slot === 'owner' || slot === 'keeper') {
    const kind =
      slot === 'keeper'
        ? 'role'
        : pick(['coined', 'role', 'first', 'surname'], rng);
    const owner = wordFor(kind, options, letter, rng);
    return owner && owner + (owner.endsWith('s') ? '’' : '’s');
  }
  const genres = [options.genre, options.blend]
    .filter((key) => GENRES[key])
    .map(wordsOf);
  // Wild titles now and then steal a word from a genre nobody asked for.
  if (options.boldness === 'wild' && rng() < 0.25)
    genres.push(wordsOf(pick(Object.keys(GENRES), rng)));
  const setting = SETTINGS[options.setting];
  const mood = MOODS[options.mood];
  const fits = (word) => word && (!letter || initial(word) === letter);

  if (slot === 'coined' || slot === 'compound' || slot === 'mutant') {
    for (let i = 0; i < 60; i += 1) {
      const genre = pick(genres, rng);
      const heads = setting && rng() < 0.45 ? setting.heads : genre.heads;
      const word = {
        coined: () => coin(genre.sound, rng),
        compound: () => compound(heads, pick(genres, rng).tails, rng),
        mutant: () => pick(genre.stem, rng) + pick(MUTATIONS, rng),
      }[slot]();
      if (fits(word)) return word;
    }
    return null;
  }

  const sources = [
    ...genres.map((words) => [words[slot], 5 / genres.length]),
    [SHARED[slot], 5],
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
  const hosts =
    own && !locked?.some((token) => token?.own)
      ? hostSlots(template, options.position).filter(
          (index) => !locked?.[index],
        )
      : [];
  const host = hosts.length ? pick(hosts, rng) : -1;
  const firstContent = template.slots.findIndex((slot) => slot !== 'the');
  const wanted = initial(options.letter.trim());
  let shared = '';
  if (options.alliterate) {
    const kept = locked?.find((token) => token?.locked && !token.fixed);
    shared = (kept && initial(kept.text)) || wanted || (own && initial(own));
  }

  const tokens = [];
  for (const [index, { slot, after }] of template.words.entries()) {
    const kept = locked?.[index];
    if (!SLOTS.has(slot)) {
      const text = index ? slot : capital(slot);
      tokens.push({
        slot,
        text,
        after,
        fixed: true,
        locked: Boolean(kept?.locked),
      });
    } else if (kept && (kept.locked || kept.own)) {
      tokens.push({ ...kept, after });
    } else if (index === host) {
      tokens.push({ slot, text: own, after, own: true });
    } else {
      const letter = (index === firstContent && wanted) || shared;
      const text = wordFor(slot, options, letter, rng);
      if (!text) return null;
      if (options.alliterate && !shared) shared = initial(text);
      tokens.push({ slot, text, after });
    }
  }

  tokens.forEach((token, index) => {
    if (token.slot === 'a')
      token.text = /^[aeiou]/i.test(tokens[index + 1].text) ? 'an' : 'a';
  });
  const content = tokens.filter((token) => !token.fixed);
  if (
    template.slots.includes('Last') &&
    content.some((t) => /^(Last|Final)$/.test(t.text))
  )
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
  ({ shape, slots, bold }) =>
    !bold && shape !== 'coined' && slots.length > 1 && slots.length < 5,
);

const joinTokens = (tokens) =>
  tokens.map(({ text, after }) => text + after).join(' ');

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
      if (tokens && !clash) subtitle = joinTokens(tokens);
    }
    if (!subtitle) return null;
  }
  const number =
    options.extra === 'number'
      ? pick(NUMBERS, rng)
      : options.extra === 'roman'
        ? pick(NUMERALS, rng)
        : '';
  // "Who Is Payne?: …" would be one mark too many.
  const asks = main[main.length - 1].after === '?';
  const edition = options.extra === 'edition' ? pick(EDITIONS, rng) : '';
  return (
    (number && ` ${number}`) +
    (subtitle && `${asks && !number ? '' : ':'} ${subtitle}`) +
    (edition && (subtitle ? ` – ${edition}` : ` ${edition}`))
  );
}

function attempt(template, options, rng, locked) {
  const tokens = fillTemplate(template, options, rng, locked);
  if (!tokens) return null;
  const main = joinTokens(tokens);
  if (
    KNOWN_TITLES.has(
      main.toLowerCase().replace(/[,?]/g, '').replace(/^the /, ''),
    )
  )
    return null;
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
  return { title, main, tail, tokens, template, style: template.shape };
}

// Most real titles are two or three words long.
const LENGTH_WEIGHTS = [0, 2, 6, 4, 2.5, 1.5, 1];

function drawTemplate(templates, rng) {
  // "Bold" is mostly the stranger styles, with a classic title now and then.
  const strange = rng() < 0.8;
  const mood = templates.filter(({ bold }) => bold === strange);
  const pool = mood.length ? mood : templates;
  // Then a length, favouring short titles, then a style, then a pattern, so
  // that a style with many patterns doesn't crowd out the others.
  const lengths = [...new Set(pool.map(({ slots }) => slots.length))];
  let roll =
    rng() * lengths.reduce((sum, length) => sum + LENGTH_WEIGHTS[length], 0);
  const length =
    lengths.find((each) => (roll -= LENGTH_WEIGHTS[each]) <= 0) || lengths[0];
  const sized = pool.filter(({ slots }) => slots.length === length);
  const shape = pick([...new Set(sized.map((each) => each.shape))], rng);
  return pick(
    sized.filter((each) => each.shape === shape),
    rng,
  );
}

// Up to `count` different names. Fewer (or none) when the brief is too tight.
export function generateNames(options, count, rng = Math.random) {
  const templates = matchingTemplates(options);
  if (!templates.length) return [];
  const names = new Map();
  for (let i = 0; i < 400 + count * 60 && names.size < count; i += 1) {
    const name = attempt(drawTemplate(templates, rng), options, rng);
    if (name && !names.has(name.title)) names.set(name.title, name);
  }
  return [...names.values()];
}

// Seats locked words in another pattern, in order, each in the same kind of
// slot it came from. Null when they don't all fit.
function seat(held, { slots }) {
  const seats = [];
  let from = 0;
  for (const token of held) {
    const index = slots.indexOf(token.slot, from);
    if (index < 0) return null;
    seats[index] = token;
    from = index + 1;
  }
  return seats;
}

// New words everywhere except the locked ones. Locking a fixed word, such as
// "Don’t" in "Don’t Trust Masks", keeps the phrasing; otherwise it changes too.
export function rerollName(name, options, rng = Math.random) {
  if (!name.tokens.some((token) => token.fixed && token.locked)) {
    // Your own word is placed by the brief's rules, so it isn't seated here.
    const held = name.tokens.filter((token) => token.locked && !token.own);
    const keepOwn = name.tokens.some((token) => token.locked && token.own);
    const own = splitWords(options.include).length > 0;
    const templates = matchingTemplates(options).filter((template) => {
      const seats = template !== name.template && seat(held, template);
      return (
        seats &&
        (!own ||
          hostSlots(template, options.position).some((index) => !seats[index]))
      );
    });
    for (let i = 0; i < 400 && templates.length; i += 1) {
      const template = drawTemplate(templates, rng);
      const next = attempt(template, options, rng, seat(held, template));
      if (next && next.title !== name.title) {
        if (keepOwn)
          next.tokens.forEach((token) => {
            if (token.own) token.locked = true;
          });
        return next;
      }
    }
  }
  // Same pattern: the phrasing is locked, or no other pattern fits.
  for (let i = 0; i < 400; i += 1) {
    const next = attempt(name.template, options, rng, name.tokens);
    if (next && next.title !== name.title) return next;
  }
  return null;
}

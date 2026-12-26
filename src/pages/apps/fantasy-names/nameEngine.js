import { LINEAGE_KEYS, SOUNDS } from './lineages';

export { LINEAGE_KEYS, SOUNDS };

export const CADENCES = [
  { id: 'classic', label: 'Classic' },
  { id: 'short', label: 'Short' },
  { id: 'grand', label: 'Grand' },
];
export const STYLES = [
  { id: 'first', label: 'First name' },
  { id: 'surname', label: '+ Surname' },
  { id: 'title', label: '+ Title' },
];

// Free mixing of sounds sooner or later spells something rude, in English or
// Turkish. These are never shown.
const RUDE =
  /fuck|fuk|shit|cunt|cock|dick|dik$|penis|porn|sex|jizz|cum|semen|turd|slut|whore|bitch|wank|twat|prick|puss|titt|tits|anus|anal|rapi|rape$|pedo|retard|nigg|niga|nigr|negr|fag|kike|coon|dyke|homo|paki|chink|spic|gook|nazi|hitl|adolf|osama|sik|amc|amk|yarra|yarak|orosp|pust|^pic|gavat|ibne|kahpe|bok$|tassak|^kaka|^(ass|arse|got|am|bok|tit|poo|pee)$/;
export const isRude = (name) =>
  name
    .toLowerCase()
    .split(/[^a-z]+/)
    .some((word) => RUDE.test(word));

// Real words that a lone syllable or two can land on by accident.
const PLAIN = new Set(
  'air all and any app are arm art ash ask ate bad bag bat bath bed been bell bend best bib big bin bit bits book boss both bow box bread bus but buzz can cap car card cat chat chin chip clan clip clock cod cold corn cost cut dad dan darn dart dash dead deer den dial did dig dish dog doll dot down dress drill drum dud dull ear east eat egg end era fail fan far fast fat feed fell felt fern fig fill film fin fish fist fit flat flip fog fold food fork form fox fun fur gas get gift gin girl glass got gum gun had hall ham hand has hat hell hem her hill him hip his hit hold horn hot house hub hut ill inn its jam jar jazz jet job jog jug keg kid kill kiss kit lamp land last leg less let lid lip list lit log loss lost lot mall man map mash mass math meal meat meet melt men mess mill mind miss mist mix moss moth much mud mug must nap net nor not nun nut oil one onion open oral ore our out oven oven owl own pan pass past pet pie pig pill pin pink plan plum pond pool pop post pot pub pull pump push quit quiz rag ran rash rat red rent rest rib rice rich rim rip rob rod room rot rub rug run rush sad sand sat saw sell sent shall shell ship shop shot sick sin sink sip sit six skin skip smell sock soft son song soon spell spin spot stiff still stink suck sum sun swim tan tap tart tax tea tell ten test than that the them then they thin thing this tin tip toast ton too tool top toss town toy tram trash tray tree trip truck tub tug van vest vet vile was wash wasp wax web wed well went were west wet what when whip will win wish with word worm yard yes yell yet you zip zoo dum whom who says mean rosen'.split(
    ' ',
  ),
);

const VOWEL = /[aeiouy]/;
const pick = (list, rng) => list[Math.floor(rng() * list.length)];
const capital = (word) => word.charAt(0).toUpperCase() + word.slice(1);

// The consonants between two vowels. An ending that brings its own first
// consonant gets a single light one before it, so clusters never pile up.
function joint({ middles }, vowel, after, rng, light) {
  if (!VOWEL.test(after[0])) return pick(['l', 'm', 'n', 'n', 'r', 'r'], rng);
  for (let i = 0; i < 20; i += 1) {
    const middle = pick(middles, rng);
    if (light && middle.length > 1) continue;
    // "Aebbl" is hard to say: long vowels take short consonants.
    if (vowel.length > 1 && middle.length > 2) continue;
    return middle;
  }
  return 'n';
}

function soundedName(sounds, cadence, rng) {
  const onset = pick(sounds.onsets, rng);
  // No "Yyrn" and no "Quaurn".
  const fits = sounds.vowels.filter(
    (v) =>
      !(/[yw]$/.test(onset) && v[0] === 'y') &&
      !(/qu$/.test(onset) && /^(u|au|oo)/.test(v)),
  );
  const vowel = pick(fits, rng);
  const start = onset + vowel;
  const roll = rng();
  const beats =
    cadence === 'short'
      ? roll < 0.45
        ? 1
        : 2
      : cadence === 'grand'
        ? 3
        : roll < 0.12
          ? 1
          : roll < 0.8
            ? 2
            : 3;
  if (beats === 1) return start + pick(sounds.stops, rng);
  // Long endings only suit names of two beats.
  let ending = pick(sounds.endings, rng);
  if (cadence === 'short' || beats === 3)
    while (ending.length > 3) ending = pick(sounds.endings, rng);
  if (sounds.roots && rng() < 0.6) {
    const root = pick(sounds.roots, rng);
    if (beats === 3) {
      const link = pick(['a', 'e', 'i', 'o'], rng);
      return root + link + joint(sounds, link, ending, rng, true) + ending;
    }
    while (!VOWEL.test(ending[0])) ending = pick(sounds.endings, rng);
    return root + ending;
  }
  if (beats === 2) return start + joint(sounds, vowel, ending, rng) + ending;
  const second = pick(
    sounds.vowels.filter((v) => v.length === 1),
    rng,
  );
  // Only one of the two joints may be heavy.
  const early = rng() < 0.5;
  return (
    start +
    joint(sounds, vowel, 'a', rng, !early) +
    second +
    joint(sounds, second, ending, rng, early) +
    ending
  );
}

// Survivors keep an old name, take one off a shelf, or answer to a nickname.
function survivorName(sounds, cadence, rng, alone) {
  const plain = () => pick(rng() < 0.6 ? sounds.given : sounds.salvage, rng);
  const roll = rng();
  if (cadence === 'short')
    return roll < 0.5 ? plain() : soundedName(sounds, 'short', rng);
  const decorated = cadence === 'grand' ? 1 : 0.4;
  if (roll < decorated * 0.65 || (!alone && roll < decorated))
    return `${pick(sounds.nicknames, rng)} ${plain()}`;
  if (roll < decorated) return `${plain()} ${pick(sounds.numbers, rng)}`;
  return roll < 0.8 ? plain() : soundedName(sounds, 'classic', rng);
}

function firstName(sounds, cadence, rng, alone = true) {
  for (;;) {
    const name = capital(
      sounds.given
        ? survivorName(sounds, cadence, rng, alone)
        : soundedName(sounds, cadence, rng),
    );
    const plain = name.toLowerCase();
    if (!sounds.given && PLAIN.has(plain)) continue;
    if (name.length < 3 || name.length > 18 || isRude(name)) continue;
    // No stutters: "nnn", "ananan", "Dusty Dusty".
    if (/(.)\1\1|(.{2,3})\2/.test(plain) || /\b(\w+) \1\b/.test(plain))
      continue;
    return name;
  }
}

function surname({ front, back }, rng) {
  for (;;) {
    const [a, b] = [pick(front, rng), pick(back, rng)];
    const word = a + b;
    const clash = a.toLowerCase().includes(b) || b.includes(a.toLowerCase());
    if (!clash && a.at(-1) !== b[0] && word.length < 16 && !isRude(word))
      return word;
  }
}

function origin(sounds, rng) {
  if (sounds.places)
    return `from ${pick(sounds.places, rng)} ${1 + Math.floor(rng() * 99)}`;
  return `of ${firstName(sounds, 'short', rng)}`;
}

export function craftName(
  lineage,
  { cadence = 'classic', style = 'first', rng = Math.random } = {},
) {
  const sounds = SOUNDS[lineage];
  const first = firstName(sounds, cadence, rng, style !== 'surname');
  if (style === 'surname') return `${first} ${surname(sounds, rng)}`;
  if (style === 'title')
    return `${first} ${rng() < 0.65 ? pick(sounds.titles, rng) : origin(sounds, rng)}`;
  return first;
}

// Remembers what has been shown. A name never comes back, and for a while
// neither does its opening, its ending or its surname: names that only look
// alike feel like repeats too.
export function createNameMaker(rng = Math.random) {
  const shown = new Set();
  let recent = [];
  const traits = (name) => {
    const [first, ...rest] = name.toLowerCase().split(' ');
    return [
      `^${first.slice(0, 3)}`,
      `${first.slice(-3)}$`,
      ...(rest.length ? [rest.join(' '), rest.at(-1).slice(0, 4)] : []),
    ];
  };
  const likeness = (name) =>
    traits(name).filter((trait) => recent.includes(trait)).length;
  return function next(lineage, options) {
    let best = null;
    for (let i = 0; i < 60; i += 1) {
      const name = craftName(lineage, { ...options, rng });
      if (shown.has(name)) continue;
      const alike = likeness(name);
      if (!best || alike < best.alike) best = { name, alike };
      if (!alike) break;
    }
    // Practically unreachable: sixty names in a row were all seen before.
    if (!best) {
      shown.clear();
      best = { name: craftName(lineage, { ...options, rng }) };
    }
    shown.add(best.name);
    recent = [...recent, ...traits(best.name)].slice(-90);
    return best.name;
  };
}

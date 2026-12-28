import piml from 'piml';

export const AWARDS_FILE = '/awards/awards.piml';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const NUMBERS =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  );
const TENS =
  'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');

// PIML turns bare numbers into numbers, and some titles are numbers (1670).
const text = (value) =>
  value === null || value === undefined || typeof value === 'object'
    ? ''
    : String(value).trim();

export function numberWord(value) {
  if (value < 20) return NUMBERS[value];
  if (value > 99) return String(value);
  const rest = value % 10;
  return TENS[Math.floor(value / 10)] + (rest ? `-${NUMBERS[rest]}` : '');
}

/** "Heat (1995)" is "Heat" from 1995; "Severance (TV Series)" is "Severance". */
export function splitTitle(value) {
  let title = text(value);
  let released = '';
  const year = title.match(/\s*\((\d{4})(?:[–-]\d{2,4})?\)$/);
  if (year) {
    released = year[1];
    title = title.slice(0, year.index);
  }
  return {
    title: title.replace(/\s*\((?:TV Series|Miniseries|album)\)$/i, ''),
    released,
  };
}

/** Breaks a title into two or three even lines, for the big standing letters. */
export function titleLines(title) {
  const words = title.split(' ');
  if (title.length < 9 || words.length < 2) return [title];
  const split = (rest, count) => {
    if (count === 1) return [rest.join(' ')];
    let best = null;
    for (let i = 1; i <= rest.length - count + 1; i += 1) {
      const lines = [
        rest.slice(0, i).join(' '),
        ...split(rest.slice(i), count - 1),
      ];
      const longest = Math.max(...lines.map((line) => line.length));
      if (!best || longest < best.longest) best = { longest, lines };
    }
    return best.lines;
  };
  return split(words, title.length > 26 && words.length > 2 ? 3 : 2);
}

function loggedMonth(date) {
  const match = text(date).match(/^(\d{4})-(\d{2})/);
  return match ? `${MONTHS[Number(match[2]) - 1]} ${match[1]}` : '';
}

/** "Album, released 2018, logged December 2025", leaving out what is unknown. */
export function dateLine({ kind, released, logged }) {
  const line = [
    kind,
    released && `released ${released}`,
    logged && `logged ${logged}`,
  ]
    .filter(Boolean)
    .join(', ');
  return line.charAt(0).toUpperCase() + line.slice(1);
}

function resolveNominee(raw, folder, logs) {
  const slug = text(raw.slug);
  const dir = text(raw.log) || folder;
  const log = (logs[dir] || []).find((entry) => text(entry.slug) === slug);
  const named = splitTitle(log?.title);
  const title = text(raw.title) || named.title;
  const art = text(raw.art) || text(log?.image);
  if (!title || !art) return null;
  const maker = [log?.artist, log?.director, log?.creator, log?.developer].find(
    (value) => text(value),
  );
  const nominee = {
    slug,
    title,
    art,
    by: text(raw.by) || text(maker),
    released: text(raw.released) || named.released || text(log?.year),
    kind: text(raw.kind),
    note: text(raw.note),
    logged: loggedMonth(log?.date),
    path: log ? `/discovery/${dir}/${slug}` : '',
    lines: titleLines(title),
  };
  return { ...nominee, dates: dateLine(nominee) };
}

/**
 * Joins the awards file with the logs it points at. In every category the
 * winner comes first in `items`; a category without a known winner is left out.
 * A locked year is announced, but has no page and says nothing about its picks.
 */
export function resolveAwards(raw, logs) {
  return (raw?.awards || [])
    .map((award) => ({ ...award, locked: text(award.locked) === 'true' }))
    .map(({ year, style, locked, categories }) => ({
      year: Number(year),
      style: text(style),
      locked,
      categories: (locked ? [] : categories || [])
        .map((category) => {
          const name = text(category.name);
          const items = (category.nominees || [])
            .map((item) => resolveNominee(item, text(category.log), logs))
            .filter(Boolean);
          const at = items.findIndex(
            (item) => item.slug === text(category.winner),
          );
          if (at > 0) items.unshift(...items.splice(at, 1));
          return {
            name,
            id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            items: at < 0 ? [] : items,
          };
        })
        .filter((category) => category.items.length),
    }))
    .filter(
      (award) => award.year && (award.locked || award.categories.length),
    )
    .sort((a, b) => b.year - a.year);
}

/** The log folders an awards file needs. */
export function logFolders(raw) {
  const folders = new Set();
  for (const award of raw?.awards || []) {
    for (const category of award.categories || []) {
      if (text(category.log)) folders.add(text(category.log));
      for (const item of category.nominees || []) {
        if (text(item.log)) folders.add(text(item.log));
      }
    }
  }
  return [...folders];
}

async function read(path, signal) {
  const response = await fetch(path, { signal });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return piml.parse(await response.text());
}

export async function loadAwards(signal) {
  const raw = await read(AWARDS_FILE, signal);
  const folders = logFolders(raw);
  const files = await Promise.all(
    folders.map((folder) => read(`/logs/${folder}/${folder}.piml`, signal)),
  );
  return resolveAwards(
    raw,
    Object.fromEntries(
      folders.map((folder, i) => [folder, files[i].logs || []]),
    ),
  );
}

/** "Twenty things I watched, played and heard in 2025", for the openings. */
export function countLine(award) {
  const total = award.categories.reduce((sum, c) => sum + c.items.length, 0);
  const said = numberWord(total);
  const won = numberWord(award.categories.length);
  return `${said.charAt(0).toUpperCase()}${said.slice(1)} things I watched, played and heard in ${award.year}, whenever they came out. ${won.charAt(0).toUpperCase()}${won.slice(1)} of them won.`;
}

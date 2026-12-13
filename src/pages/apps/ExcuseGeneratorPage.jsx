import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CopySimpleIcon,
  CheckIcon,
  DiceFiveIcon,
  StarIcon,
  TrashIcon,
  ClockCounterClockwiseIcon,
  BookmarkSimpleIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import { useToast } from '../../hooks/useToast';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './ExcuseGenerator.css';

// ---------------------------------------------------------------------------
// Excuse Generator, Studio (Daylight) style: category filter pills, playful
// believability & tone scoring, session history, localStorage favorites,
// one-click copy, and Space / C / F keyboard shortcuts.
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'fezcodex_excuse_favorites';

const EXCUSES = {
  late: [
    'My cat achieved sentience and demanded a philosophical debate on the nature of time.',
    'I was abducted by aliens, but they returned me after realizing I had no marketable skills.',
    'A rogue squirrel declared war on my shoelaces.',
    'I got stuck in a time loop and had to relive the same 5 minutes until I found the perfect outfit.',
    'My coffee machine staged a protest against early mornings.',
    "I accidentally joined a flash mob and couldn't find my way out.",
    'The traffic was unusually heavy due to a parade of very slow snails.',
    'I was helping a lost unicorn find its way back to its dimension.',
    'My alarm clock started playing interpretive dance music instead of ringing.',
    'I had to wrestle a giant rubber duck for control of the bathtub.',
    'I was momentarily trapped in a parallel dimension where socks only have one match.',
    'My pet rock needed emotional support after a bad dream.',
    'I overslept because my dreams were in 4K and I wanted to see the ending.',
    'A flock of geese stole my car keys and demanded a ransom of artisanal bread.',
    'I was busy perfecting my invisibility cloak, and it worked a little too well.',
    "My reflection challenged me to a dance-off, and I couldn't back down.",
    'I encountered a philosophical paradox while tying my shoes.',
    'My house spontaneously decided to redecorate itself, and I had to supervise.',
    'I was performing an emergency rescue of a tiny ant from a puddle.',
    "My internal clock is currently set to 'island time'.",
  ],
  work: [
    'My computer developed a personality and refused to cooperate.',
    'I was busy training a team of highly intelligent pigeons to deliver urgent messages.',
    'The internet went down because a rogue AI decided to play hide-and-seek with the servers.',
    'I spent all morning trying to teach my goldfish to code.',
    'My keyboard spontaneously combusted due to excessive typing of brilliant ideas.',
    'I was caught in a philosophical discussion with my stapler about its existential purpose.',
    'A flock of geese mistook my office for their annual migration stop.',
    "My monitor started displaying only cat memes, and I couldn't look away.",
    'I accidentally formatted my brain instead of my hard drive.',
    'I was performing emergency surgery on a broken coffee mug.',
    'My mouse ran away to join the circus, and I had to track it down.',
    'I was debugging a quantum entanglement issue in my coffee maker.',
    'My office plant started giving me unsolicited life advice, and I had to listen.',
    'I got into a staring contest with a blank document and lost.',
    'My productivity was severely hampered by a sudden urge to reorganize my sock drawer.',
    'I was busy translating ancient hieroglyphs found on my whiteboard.',
    'My chair achieved sentience and demanded a union contract.',
    'I was trapped in a spreadsheet vortex, unable to escape.',
    'My brain decided to take an unscheduled coffee break without me.',
    'I was trying to communicate with my printer using interpretive dance.',
  ],
  school: [
    'My dog ate my homework, then asked for seconds.',
    'I was busy conducting a scientific experiment on the optimal napping position.',
    'My textbook spontaneously transformed into a graphic novel, and I got engrossed.',
    'I accidentally joined a secret society dedicated to the preservation of forgotten memes.',
    'My pen ran out of ink because it was writing a novel in my dreams.',
    'I was helping a group of sentient dust bunnies unionize.',
    'The school Wi-Fi was so slow, I aged three years waiting for a page to load.',
    'My backpack declared independence and ran away with my assignments.',
    'I was trying to prove the existence of parallel universes using only a calculator and a rubber band.',
    'My brain decided to major in procrastination today.',
  ],
  partner: [
    'I was busy fighting a dragon in my dreams, and I needed my beauty sleep to recover.',
    'My pet hamster started a cryptocurrency mining operation, and I had to supervise.',
    'I got lost in the labyrinth of your amazingness.',
    'My phone ran out of battery because it was trying to calculate how much I love you.',
    'I was abducted by a rogue pillow and forced into a cuddle marathon.',
    "I was trying to teach the cat to fetch, and it's a very demanding student.",
    'My brain cells were too busy thinking about you to remember anything else.',
    'I was performing an archaeological dig for the remote control.',
    'I accidentally ordered a lifetime supply of compliments for you, and they just arrived.',
    "I was busy practicing my 'surprise romantic gesture' for you, but it's a secret!",
  ],
  general: [
    "I'm currently in a witness protection program for my embarrassing dance moves.",
    "My spirit animal is a sloth, and it's having a particularly strong influence today.",
    "I'm allergic to responsibilities.",
    "I'm operating on a different timezone, specifically 'whenever-I-feel-like-it' time.",
    'My inner child threw a tantrum and demanded ice cream.',
    "I'm conducting a very important experiment on the gravitational pull of my couch.",
    "I'm currently in a staring contest with my reflection, and I'm losing.",
    'My brain cells are on strike for better working conditions.',
    "I'm pretty sure I left my motivation in another dimension.",
    "I'm practicing my invisibility skills, and I'm getting really good at it.",
    "I was abducted by a rogue thought and couldn't find my way back.",
    'My imaginary friend needed urgent emotional support.',
    "I'm currently in a deep philosophical debate with my toaster.",
    'I accidentally swapped bodies with a squirrel, and it took a while to switch back.',
    "My pet rock is going through an existential crisis, and I'm its therapist.",
    "I'm training for the 'Extreme Couch Potato' Olympics.",
    "I'm pretty sure my socks are plotting against me.",
    'I was busy deciphering the secret language of dust bunnies.',
    'My attention span is currently on vacation in the Bahamas.',
    "I'm in a committed relationship with my bed, and it's very demanding.",
  ],
};

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'late', label: 'Late' },
  { id: 'work', label: 'Work' },
  { id: 'school', label: 'School' },
  { id: 'partner', label: 'Partner' },
  { id: 'general', label: 'General' },
];

const ALL_ENTRIES = Object.entries(EXCUSES).flatMap(([category, list]) =>
  list.map((text) => ({ text, category })),
);

const CATEGORY_LABELS = {
  late: 'Late',
  work: 'Work',
  school: 'School',
  partner: 'Partner',
  general: 'General',
};

function rateExcuse(text, category) {
  const lower = text.toLowerCase();
  if (
    /alien|dimension|unicorn|time loop|quantum|invisibility|parallel universe|dragon|swapped bodies/.test(
      lower,
    )
  ) {
    return {
      score: 6,
      label: 'Pure fiction',
      tone: 'Cosmic',
      chip: 'terra',
    };
  }
  if (
    /sentience|sentient|union|combusted|witness protection|cryptocurrency|pigeons|geese|squirrel|goldfish|rubber duck/.test(
      lower,
    )
  ) {
    return {
      score: 16,
      label: 'Zero chance',
      tone: 'Absurd',
      chip: 'terra',
    };
  }
  if (
    /amazingness|love you|compliments|romantic|cuddle|thinking about you/.test(
      lower,
    )
  ) {
    return {
      score: 48,
      label: 'Sweet talk',
      tone: 'Charming',
      chip: 'sage',
    };
  }
  if (
    /wi-fi|coffee|alarm|overslept|remote control|spreadsheet|blank document|sock drawer|traffic|dog ate|procrastination|battery/.test(
      lower,
    )
  ) {
    return {
      score: 54,
      label: 'Plausible-ish',
      tone: 'Deadpan',
      chip: 'sage',
    };
  }
  if (category === 'partner') {
    return {
      score: 36,
      label: 'Suspicious',
      tone: 'Playful',
      chip: 'brass',
    };
  }
  return {
    score: 28,
    label: 'Unlikely',
    tone: 'Whimsical',
    chip: 'brass',
  };
}

function pickExcuse(category, avoidText = '') {
  const pool =
    category === 'all'
      ? ALL_ENTRIES
      : (EXCUSES[category] || EXCUSES.general).map((text) => ({
          text,
          category,
        }));
  const filtered =
    pool.length > 1 ? pool.filter((item) => item.text !== avoidText) : pool;
  return filtered[Math.floor(Math.random() * filtered.length)];
}

function loadFavorites() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const ExcuseGeneratorPage = () => {
  const { addToast } = useToast();

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [current, setCurrent] = useState(() => pickExcuse('all'));
  const [history, setHistory] = useState(() => []);
  const [favorites, setFavorites] = useState(loadFavorites);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota errors.
    }
  }, [favorites]);

  const favoriteSet = useMemo(
    () => new Set(favorites.map((item) => item.text)),
    [favorites],
  );

  const generateExcuse = useCallback(
    (categoryOverride) => {
      const targetCat = categoryOverride ?? selectedCategory;
      const next = pickExcuse(targetCat, current?.text || '');
      if (current) {
        setHistory((prev) =>
          [current, ...prev.filter((item) => item.text !== current.text)].slice(
            0,
            12,
          ),
        );
      }
      setCurrent(next);
    },
    [selectedCategory, current],
  );

  const handleCategoryChange = (catId) => {
    setSelectedCategory(catId);
    generateExcuse(catId);
  };

  const copyExcuse = useCallback(
    async (text, key = 'main', label = 'Excuse') => {
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(''), 1600);
        addToast({
          title: 'Copied',
          message: `${label} copied to clipboard.`,
          duration: 2000,
        });
      } catch {
        addToast({
          title: 'Copy failed',
          message: 'Clipboard access was blocked by the browser.',
          type: 'error',
        });
      }
    },
    [addToast],
  );

  const toggleFavorite = useCallback((entry) => {
    if (!entry) return;
    setFavorites((prev) => {
      const exists = prev.some((item) => item.text === entry.text);
      if (exists) {
        return prev.filter((item) => item.text !== entry.text);
      }
      return [entry, ...prev];
    });
  }, []);

  // Keyboard shortcuts: Space rolls a new excuse, C copies, F bookmarks.
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable
      )
        return;

      if (e.code === 'Space' || e.key === ' ') {
        if (tag === 'button' || tag === 'a') return;
        e.preventDefault();
        generateExcuse();
      } else if (e.key === 'c' || e.key === 'C') {
        if (!current) return;
        e.preventDefault();
        copyExcuse(current.text, 'main', 'Excuse');
      } else if (e.key === 'f' || e.key === 'F') {
        if (!current) return;
        e.preventDefault();
        toggleFavorite(current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [generateExcuse, copyExcuse, toggleFavorite, current]);

  const rating = useMemo(
    () =>
      current
        ? rateExcuse(current.text, current.category)
        : { score: 0, label: 'Unknown', tone: 'Dry', chip: 'neutral' },
    [current],
  );

  const isCurrentFavorite = current ? favoriteSet.has(current.text) : false;

  return (
    <StudioSurface>
      <Seo
        title="Excuse Generator | Fezcodex"
        description="Generate funny, absurd, and playfully questionable excuses for any situation with category filters, believability ratings, and saved favorites."
        keywords={[
          'Fezcodex',
          'excuse generator',
          'funny excuses',
          'absurd excuses',
          'humor',
        ]}
      />
      <div className="std-page sapp ex">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">HUMOR · GENERATORS</p>
            <h1 className="std-title">Excuse generator</h1>
            <p className="std-intro">
              Roll a lighthearted, wildly questionable excuse for running late,
              skipping chores, or dodging a meeting. Filter by situation and
              keep your favorites close.
            </p>
          </div>
        </header>

        <section
          className="sapp-stage std-flow ex-stage"
          aria-labelledby="ex-stage-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="ex-stage-title" className="sapp-sr">
            Generated excuse
          </h2>

          <div className="ex-stage-top">
            <div className="ex-pills" role="group" aria-label="Category filter">
              {CATEGORIES.map((cat) => {
                const count =
                  cat.id === 'all'
                    ? ALL_ENTRIES.length
                    : EXCUSES[cat.id].length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className="sapp-pill"
                    aria-pressed={selectedCategory === cat.id}
                    onClick={() => handleCategoryChange(cat.id)}
                  >
                    {cat.label}
                    <span className="ex-pill-count">{count}</span>
                  </button>
                );
              })}
            </div>

            <span className={`sapp-chip sapp-chip-${rating.chip}`}>
              {rating.label} · {rating.tone}
            </span>
          </div>

          <div className="ex-display" aria-live="polite" aria-atomic="true">
            <div className="ex-badges">
              <span className="sapp-chip sapp-chip-neutral">
                {CATEGORY_LABELS[current?.category] || 'General'}
              </span>
            </div>
            <p className="ex-quote">“{current?.text}”</p>
          </div>

          <div className="ex-meter-row">
            <div className="ex-meter-wrap">
              <div className="ex-meter-track" aria-hidden="true">
                <div
                  className={`ex-meter-fill is-${rating.chip}`}
                  style={{ width: `${rating.score}%` }}
                />
              </div>
              <div className="ex-meter-meta">
                <span>Believability: {rating.score}%</span>
                <span>Tone: {rating.tone}</span>
              </div>
            </div>

            <div className="ex-actions">
              <button
                type="button"
                className="sapp-btn-main"
                onClick={() => generateExcuse()}
              >
                <DiceFiveIcon weight="bold" size={18} aria-hidden="true" />
                New excuse
              </button>
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={() => toggleFavorite(current)}
                aria-pressed={isCurrentFavorite}
              >
                <StarIcon
                  weight={isCurrentFavorite ? 'fill' : 'bold'}
                  size={18}
                  aria-hidden="true"
                />
                {isCurrentFavorite ? 'Saved' : 'Save'}
              </button>
              <button
                type="button"
                className="sapp-btn-sage"
                onClick={() => copyExcuse(current?.text, 'main', 'Excuse')}
              >
                {copiedKey === 'main' ? (
                  <>
                    <CheckIcon weight="bold" size={18} aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <CopySimpleIcon weight="bold" size={18} aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          <p className="ex-hints">
            <span>
              <kbd className="sapp-kbd">Space</kbd> New excuse ·{' '}
              <kbd className="sapp-kbd">C</kbd> Copy ·{' '}
              <kbd className="sapp-kbd">F</kbd> Save
            </span>
            <span>Use responsibly in low-stakes social situations.</span>
          </p>
        </section>

        <div className="sapp-grid ex-lower">
          <section className="sapp-card" aria-labelledby="ex-history-title">
            <div className="sapp-card-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2 id="ex-history-title">Recent excuses</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  {history.length}
                </span>
              </div>
              {history.length > 0 && (
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={() => setHistory([])}
                >
                  <TrashIcon weight="bold" size={14} aria-hidden="true" />
                  Clear
                </button>
              )}
            </div>

            {history.length > 0 ? (
              <ul className="ex-list">
                {history.map((item) => {
                  const itemRating = rateExcuse(item.text, item.category);
                  const isStarred = favoriteSet.has(item.text);
                  const isActive = current?.text === item.text;
                  return (
                    <li
                      key={item.text}
                      className={`ex-item${isActive ? ' is-active' : ''}`}
                    >
                      <button
                        type="button"
                        className="ex-item-body"
                        onClick={() => setCurrent(item)}
                      >
                        <span className="ex-item-text">“{item.text}”</span>
                        <span className="ex-item-meta">
                          <span className="ex-item-tag">
                            {CATEGORY_LABELS[item.category] || item.category}
                          </span>
                          <span>
                            {itemRating.label} · {itemRating.score}%
                          </span>
                        </span>
                      </button>
                      <div className="ex-item-actions">
                        <button
                          type="button"
                          className={`ex-icon-btn${isStarred ? ' is-starred' : ''}`}
                          onClick={() => toggleFavorite(item)}
                          aria-label={
                            isStarred
                              ? 'Remove excuse from favorites'
                              : 'Save excuse to favorites'
                          }
                          title={isStarred ? 'Remove favorite' : 'Favorite'}
                        >
                          <StarIcon
                            weight={isStarred ? 'fill' : 'bold'}
                            size={15}
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          className="ex-icon-btn"
                          onClick={() =>
                            copyExcuse(
                              item.text,
                              `hist-${item.text}`,
                              'Excuse',
                            )
                          }
                          aria-label="Copy excuse"
                          title="Copy"
                        >
                          {copiedKey === `hist-${item.text}` ? (
                            <CheckIcon weight="bold" size={15} aria-hidden="true" />
                          ) : (
                            <CopySimpleIcon
                              weight="bold"
                              size={15}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="ex-empty">
                <ClockCounterClockwiseIcon size={24} aria-hidden="true" />
                <p>
                  Previous excuses you roll during this session show up here in
                  case you click past a great one.
                </p>
              </div>
            )}
          </section>

          <section className="sapp-card" aria-labelledby="ex-fav-title">
            <div className="sapp-card-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2 id="ex-fav-title">Favorite excuses</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  {favorites.length}
                </span>
              </div>
              {favorites.length > 0 && (
                <div className="ex-card-actions">
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() =>
                      copyExcuse(
                        favorites.map((item) => item.text).join('\n'),
                        'fav-all',
                        'Favorite excuses',
                      )
                    }
                  >
                    {copiedKey === 'fav-all' ? (
                      <>
                        <CheckIcon weight="bold" size={14} aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <CopySimpleIcon weight="bold" size={14} aria-hidden="true" />
                        Copy all
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => setFavorites([])}
                  >
                    <TrashIcon weight="bold" size={14} aria-hidden="true" />
                    Clear
                  </button>
                </div>
              )}
            </div>

            {favorites.length > 0 ? (
              <ul className="ex-list">
                {favorites.map((item) => {
                  const itemRating = rateExcuse(item.text, item.category);
                  return (
                    <li key={item.text} className="ex-item">
                      <button
                        type="button"
                        className="ex-item-body"
                        onClick={() => setCurrent(item)}
                      >
                        <span className="ex-item-text">“{item.text}”</span>
                        <span className="ex-item-meta">
                          <span className="ex-item-tag">
                            {CATEGORY_LABELS[item.category] || item.category}
                          </span>
                          <span>{itemRating.tone}</span>
                        </span>
                      </button>
                      <div className="ex-item-actions">
                        <button
                          type="button"
                          className="ex-icon-btn"
                          onClick={() =>
                            copyExcuse(
                              item.text,
                              `fav-${item.text}`,
                              'Favorite excuse',
                            )
                          }
                          aria-label="Copy favorite excuse"
                          title="Copy"
                        >
                          {copiedKey === `fav-${item.text}` ? (
                            <CheckIcon weight="bold" size={15} aria-hidden="true" />
                          ) : (
                            <CopySimpleIcon
                              weight="bold"
                              size={15}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                        <button
                          type="button"
                          className="ex-icon-btn is-danger"
                          onClick={() => toggleFavorite(item)}
                          aria-label="Remove favorite excuse"
                          title="Remove"
                        >
                          <TrashIcon weight="bold" size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="ex-empty">
                <BookmarkSimpleIcon size={24} aria-hidden="true" />
                <p>
                  Star your best excuses to keep them saved in your browser for
                  future emergencies.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </StudioSurface>
  );
};

export default ExcuseGeneratorPage;

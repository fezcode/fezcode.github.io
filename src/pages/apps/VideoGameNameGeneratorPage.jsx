import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  BookmarkSimpleIcon,
  CheckIcon,
  CopySimpleIcon,
  DownloadSimpleIcon,
  HeartIcon,
  MagnifyingGlassIcon,
  ShuffleIcon,
  SparkleIcon,
  TrashIcon,
  XIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import StudioSelect from '../../components/studio/StudioSelect';
import useStudioDialog from '../../components/studio/useStudioDialog';
import { GENRES, MOODS, SETTINGS } from '../../data/gameNameWords';
import {
  BOLDNESS,
  DEFAULT_OPTIONS,
  EXTRAS,
  NO_LENGTH_LIMIT,
  SHAPES,
  STYLE_NAMES,
  WORD_COUNTS,
  generateNames,
  matchingTemplates,
  rerollName,
} from '../../utils/gameNames';
import '../../styles/StudioApp.css';
import './FantasyNameGenerator.css';
import './VideoGameNameGenerator.css';

const STORAGE_KEY = 'fezcodex_game_name_favorites';
const BATCH_SIZES = [6, 12, 24];

const toOptions = (group) =>
  Object.entries(group).map(([value, { label }]) => ({ value, label }));
const GENRE_OPTIONS = toOptions(GENRES);
const SETTING_OPTIONS = [
  { value: 'any', label: 'Any' },
  ...toOptions(SETTINGS),
];
const MOOD_OPTIONS = [{ value: 'any', label: 'Any' }, ...toOptions(MOODS)];
const THE_OPTIONS = [
  { value: 'any', label: 'Sometimes' },
  { value: 'always', label: 'Always' },
  { value: 'never', label: 'Never' },
];
const POSITION_OPTIONS = [
  { value: 'any', label: 'Anywhere' },
  { value: 'first', label: 'First' },
  { value: 'last', label: 'Last' },
];

const pickValue = (list) => list[Math.floor(Math.random() * list.length)].value;

function loadFavorites() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    return Array.isArray(parsed)
      ? parsed.filter((item) => typeof item?.title === 'string')
      : [];
  } catch {
    return [];
  }
}

const describe = ({ genre, blend, setting, mood }) =>
  [
    GENRES[genre].label + (GENRES[blend] ? ` × ${GENRES[blend].label}` : ''),
    SETTINGS[setting]?.label,
    MOODS[mood]?.label,
  ]
    .filter(Boolean)
    .join(' · ');

const Pills = ({ label, options, value, onChange }) => (
  <div>
    <span className="sapp-label">{label}</span>
    <div className="vgn-pills" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="sapp-pill"
          aria-pressed={value === option.value}
          disabled={option.disabled}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  </div>
);

const Choice = ({ label, ...props }) => (
  <div>
    <span className="sapp-label">{label}</span>
    <StudioSelect ariaLabel={label} {...props} />
  </div>
);

const Toggle = ({ label, pressed, onChange }) => (
  <button
    type="button"
    className="sapp-toggle"
    aria-pressed={pressed}
    onClick={() => onChange(!pressed)}
  >
    {label}
    <span className="sapp-switch" aria-hidden="true" />
  </button>
);

const VideoGameNameGeneratorPage = () => {
  const { addToast } = useToast();
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [batchSize, setBatchSize] = useState(12);
  const [batch, setBatch] = useState(() => generateNames(DEFAULT_OPTIONS, 12));
  const [current, setCurrent] = useState(() => batch[0] || null);
  const [favorites, setFavorites] = useState(loadFavorites);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const drawerRef = useStudioDialog(drawerOpen, closeDrawer);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Storage may be full or blocked; the shortlist still works this visit.
    }
  }, [favorites]);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  const show = useCallback((name) => {
    setCurrent(name);
    setCopied(false);
  }, []);

  const rollBatch = (nextOptions = options, size = batchSize) => {
    const next = generateNames(nextOptions, size);
    setBatch(next);
    show(next[0] || null);
  };

  const update = (changes) => {
    const next = { ...options, ...changes };
    setOptions(next);
    rollBatch(next);
  };

  const surprise = () =>
    update({
      genre: pickValue(GENRE_OPTIONS),
      blend: 'none',
      shape: 'any',
      setting: pickValue(SETTING_OPTIONS),
      mood: pickValue(MOOD_OPTIONS),
    });

  const words = current?.tokens || [];
  const lockCount = words.filter((token) => token.locked).length;
  const allLocked = words.length > 0 && lockCount === words.length;

  const roll = useCallback(() => {
    if (allLocked) return;
    const next = lockCount
      ? rerollName(current, options)
      : generateNames(options, 1)[0];
    if (!next) {
      addToast({
        title: 'No other name fits',
        message: lockCount
          ? 'Unlock a word or loosen the brief.'
          : 'Loosen the brief and roll again.',
      });
      return;
    }
    show(next);
    setBatch((previous) =>
      [next, ...previous.filter((item) => item.title !== next.title)].slice(
        0,
        batchSize,
      ),
    );
  }, [addToast, allLocked, batchSize, current, lockCount, options, show]);

  // The fixed words of a title are one phrase, so they lock together.
  const toggleLock = (index) =>
    setCurrent((name) => {
      const { fixed, locked } = name.tokens[index];
      return {
        ...name,
        tokens: name.tokens.map((token, i) =>
          i === index || (fixed && token.fixed)
            ? { ...token, locked: !locked }
            : token,
        ),
      };
    });

  const copy = useCallback(
    async (text, label, spotlight = false) => {
      try {
        await navigator.clipboard.writeText(text);
        if (spotlight) setCopied(true);
        addToast({
          title: 'Copied',
          message: `${label} copied to clipboard.`,
          duration: 2000,
        });
      } catch {
        addToast({
          title: 'Copy failed',
          message: 'Could not access the clipboard.',
          type: 'error',
        });
      }
    },
    [addToast],
  );

  const isFavorite = (title) => favorites.some((item) => item.title === title);
  const toggleFavorite = useCallback(
    (title, note) =>
      setFavorites((previous) =>
        previous.some((item) => item.title === title)
          ? previous.filter((item) => item.title !== title)
          : [{ title, note }, ...previous],
      ),
    [],
  );

  const exportFavorites = () => {
    const text = favorites.map((item) => `${item.title} (${item.note})`);
    const url = URL.createObjectURL(
      new Blob([text.join('\n')], { type: 'text/plain;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'game-names.txt';
    link.click();
    URL.revokeObjectURL(url);
  };
  const copyFavorites = () =>
    copy(
      favorites.map((item) => item.title).join('\n'),
      `${favorites.length} saved ${favorites.length === 1 ? 'name' : 'names'}`,
    );

  const note = describe(options);

  useEffect(() => {
    const onKey = (event) => {
      if (drawerOpen || event.defaultPrevented || event.repeat) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const { target } = event;
      if (target.closest?.('input, textarea, select, [contenteditable]'))
        return;
      const key = event.key.toLowerCase();
      if (key === ' ') {
        if (target.closest?.('button, a')) return;
        event.preventDefault();
        roll();
      } else if (key === 'c' && current) {
        copy(current.title, current.title, true);
      } else if (key === 'f' && current) {
        toggleFavorite(current.title, note);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [copy, current, drawerOpen, note, roll, toggleFavorite]);

  const possible = matchingTemplates(options).length > 0;
  const wordOptions = [
    { value: 0, label: 'Any' },
    ...WORD_COUNTS.map((count) => ({
      value: count,
      label: String(count),
      disabled:
        options.words !== count &&
        !matchingTemplates({ ...options, words: count }).length,
    })),
  ];
  // A colon stays glued to the last word when the title wraps.
  const colon = current?.tail.startsWith(':') ? ':' : '';
  const endOf = (token, index) =>
    token.after + (index === current.tokens.length - 1 ? colon : '');
  const saved = current ? isFavorite(current.title) : false;

  return (
    <StudioSurface>
      <Seo
        title="Video Game Name Generator | Fezcodex"
        description="Generate video game titles by genre, setting, mood and word count. Lock the words you like, reroll the rest and keep a shortlist."
        keywords={[
          'Fezcodex',
          'video game name generator',
          'game title generator',
          'indie game names',
          'random game name',
        ]}
      />
      <div className="std-page sapp vgn">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">GENERATORS · GAMES</p>
            <h1 className="std-title">Video game name generator</h1>
            <p className="std-intro">
              Pick a genre, choose how strange it may get and roll. Lock the
              words you like and reroll the rest.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button type="button" className="sapp-btn-soft" onClick={surprise}>
              <ShuffleIcon weight="bold" size={16} aria-hidden="true" />
              Surprise me
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => setDrawerOpen(true)}
            >
              <BookmarkSimpleIcon weight="bold" size={16} aria-hidden="true" />
              Shortlist
              {favorites.length > 0 && (
                <span className="fng-badge">{favorites.length}</span>
              )}
            </button>
          </div>
        </header>

        <section
          className="sapp-stage std-flow fng-stage"
          aria-labelledby="vgn-stage-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="vgn-stage-title" className="sapp-sr">
            Generated title
          </h2>
          <span className="fng-spotlight-meta">{note}</span>

          <div className="fng-spotlight">
            {current ? (
              <>
                <p className="sapp-sr" aria-live="polite">
                  {current.title}
                </p>
                <div
                  className={`fng-spotlight-name vgn-title${current.title.length > 32 ? ' is-long' : ''}`}
                  data-testid="spotlight"
                >
                  {current.tokens.map((token, index) => (
                    <React.Fragment key={`${index}-${token.text}`}>
                      {index > 0 && ' '}
                      <span className="vgn-glue">
                        <button
                          type="button"
                          className="vgn-word"
                          aria-pressed={Boolean(token.locked)}
                          aria-label={`Lock ${token.text}`}
                          title={
                            token.locked
                              ? 'Unlock'
                              : token.fixed
                                ? 'Lock the phrasing'
                                : 'Lock this word'
                          }
                          onClick={() => toggleLock(index)}
                        >
                          {token.text}
                        </button>
                        {endOf(token, index)}
                      </span>
                    </React.Fragment>
                  ))}
                  {current.tail && (
                    <span className="vgn-tail">
                      {current.tail.slice(colon.length)}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <p className="vgn-empty" role="status">
                {possible
                  ? 'No name fits this brief. Try another starting letter, a longer title, or fewer words to avoid.'
                  : 'No title pattern fits these rules together. Change the word count, the naming style, “The” or where your own word goes.'}
              </p>
            )}
          </div>

          <div className="fng-stage-actions">
            <button
              type="button"
              className="sapp-btn-main"
              onClick={roll}
              disabled={!current || allLocked}
            >
              <ArrowsClockwiseIcon weight="bold" size={18} aria-hidden="true" />
              {lockCount ? 'Reroll the rest' : 'Roll name'}
            </button>
            <button
              type="button"
              className="sapp-btn-glass"
              disabled={!current}
              onClick={() => copy(current.title, current.title, true)}
            >
              {copied ? (
                <CheckIcon weight="bold" size={17} aria-hidden="true" />
              ) : (
                <CopySimpleIcon weight="bold" size={17} aria-hidden="true" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              className={`sapp-btn-glass${saved ? ' fng-fav-active' : ''}`}
              disabled={!current}
              aria-pressed={saved}
              onClick={() => toggleFavorite(current.title, note)}
            >
              <HeartIcon
                weight={saved ? 'fill' : 'bold'}
                size={17}
                aria-hidden="true"
              />
              {saved ? 'Saved' : 'Save'}
            </button>
            {current && (
              <a
                className="sapp-btn-glass"
                href={`https://store.steampowered.com/search/?term=${encodeURIComponent(current.main)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MagnifyingGlassIcon
                  weight="bold"
                  size={17}
                  aria-hidden="true"
                />
                Taken on Steam?
              </a>
            )}
          </div>

          <div className="fng-hints">
            <span>
              {allLocked
                ? 'Nothing left to change. Unlock a word to reroll.'
                : 'Click a word to lock it'}
            </span>
            <span>
              <kbd className="sapp-kbd">Space</kbd> Roll
            </span>
            <span>
              <kbd className="sapp-kbd">C</kbd> Copy
            </span>
            <span>
              <kbd className="sapp-kbd">F</kbd> Save
            </span>
          </div>
        </section>

        <div className="sapp-grid-sidebar fng-main-grid">
          <section
            className="sapp-card vgn-brief"
            aria-labelledby="vgn-brief-title"
          >
            <div className="sapp-card-head">
              <h2 id="vgn-brief-title">The brief</h2>
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={() => update(DEFAULT_OPTIONS)}
              >
                Reset
              </button>
            </div>

            <Choice
              label="Genre"
              options={GENRE_OPTIONS}
              value={options.genre}
              onChange={(genre) =>
                update({
                  genre,
                  blend: options.blend === genre ? 'none' : options.blend,
                })
              }
            />
            <div>
              <Choice
                label="Naming style"
                options={SHAPES}
                value={options.shape}
                onChange={(shape) => update({ shape })}
              />
              <p className="vgn-note">
                Each style borrows its trick from the game in brackets.
              </p>
            </div>
            {options.shape === 'any' && (
              <Pills
                label="How strange"
                options={BOLDNESS}
                value={options.boldness}
                onChange={(boldness) => update({ boldness })}
              />
            )}
            <Choice
              label="Blend with"
              options={[
                { value: 'none', label: 'Nothing' },
                ...GENRE_OPTIONS.filter(({ value }) => value !== options.genre),
              ]}
              value={options.blend}
              onChange={(blend) => update({ blend })}
            />
            <div className="vgn-field-row">
              <Choice
                label="Setting"
                options={SETTING_OPTIONS}
                value={options.setting}
                onChange={(setting) => update({ setting })}
              />
              <Choice
                label="Mood"
                options={MOOD_OPTIONS}
                value={options.mood}
                onChange={(mood) => update({ mood })}
              />
            </div>
            <div>
              <Pills
                label="Number of words"
                options={wordOptions}
                value={options.words}
                onChange={(count) => update({ words: count })}
              />
              <p className="vgn-note">
                Counts every word in the title, “the” and “of” included.
                Subtitles and sequel numbers are extra.
              </p>
            </div>
            <Pills
              label="Start with “The”"
              options={THE_OPTIONS}
              value={options.the}
              onChange={(the) => update({ the })}
            />

            <div className="vgn-more">
              <div>
                <label className="sapp-label" htmlFor="vgn-include">
                  Must include
                </label>
                <input
                  id="vgn-include"
                  className="sapp-input"
                  value={options.include}
                  maxLength={24}
                  placeholder="fox"
                  autoComplete="off"
                  onChange={(event) => update({ include: event.target.value })}
                />
              </div>
              {options.include.trim() && (
                <Pills
                  label="Where it goes"
                  options={POSITION_OPTIONS}
                  value={options.position}
                  onChange={(position) => update({ position })}
                />
              )}
              <div>
                <label className="sapp-label" htmlFor="vgn-avoid">
                  Never use
                </label>
                <input
                  id="vgn-avoid"
                  className="sapp-input"
                  value={options.avoid}
                  maxLength={80}
                  placeholder="dark, blood"
                  autoComplete="off"
                  onChange={(event) => update({ avoid: event.target.value })}
                />
              </div>
              <div>
                <label className="sapp-label" htmlFor="vgn-letter">
                  Starting letter (skips “The”)
                </label>
                <input
                  id="vgn-letter"
                  className="sapp-input"
                  value={options.letter}
                  maxLength={1}
                  placeholder="Any"
                  autoComplete="off"
                  onChange={(event) =>
                    update({
                      letter: event.target.value.trim().toUpperCase(),
                    })
                  }
                />
              </div>
              <div>
                <label className="sapp-label" htmlFor="vgn-length">
                  Longest title:{' '}
                  {options.maxLength === NO_LENGTH_LIMIT
                    ? 'no limit'
                    : `${options.maxLength} characters`}
                </label>
                <input
                  id="vgn-length"
                  type="range"
                  className="sapp-range"
                  min={8}
                  max={NO_LENGTH_LIMIT}
                  value={options.maxLength}
                  onChange={(event) =>
                    update({ maxLength: Number(event.target.value) })
                  }
                />
              </div>
              <Toggle
                label="Same first letter on every word"
                pressed={options.alliterate}
                onChange={(alliterate) => update({ alliterate })}
              />
              <Toggle
                label="Add a subtitle"
                pressed={options.subtitle}
                onChange={(subtitle) => update({ subtitle })}
              />
              <Choice
                label="Sequel or edition"
                options={EXTRAS}
                value={options.extra}
                onChange={(extra) => update({ extra })}
              />
            </div>
          </section>

          <section className="sapp-card" aria-labelledby="vgn-batch-title">
            <div className="sapp-card-head">
              <h2 id="vgn-batch-title">Batch results</h2>
              <div className="fng-batch-controls">
                {BATCH_SIZES.map((size) => (
                  <button
                    key={size}
                    type="button"
                    className="sapp-pill"
                    aria-pressed={batchSize === size}
                    aria-label={`${size} names per batch`}
                    onClick={() => {
                      setBatchSize(size);
                      rollBatch(options, size);
                    }}
                  >
                    {size}
                  </button>
                ))}
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={() => rollBatch()}
                >
                  <SparkleIcon weight="bold" size={14} aria-hidden="true" />
                  Roll batch
                </button>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  disabled={!batch.length}
                  onClick={() =>
                    copy(
                      batch.map((item) => item.title).join('\n'),
                      `${batch.length} names`,
                    )
                  }
                >
                  <CopySimpleIcon weight="bold" size={14} aria-hidden="true" />
                  Copy all
                </button>
              </div>
            </div>

            {batch.length > 0 && batch.length < batchSize && (
              <p className="vgn-note">
                Only {batch.length} {batch.length === 1 ? 'name' : 'names'}{' '}
                found for this brief.
              </p>
            )}
            <div className="fng-batch-grid" data-testid="batch">
              {batch.map((item) => {
                const fav = isFavorite(item.title);
                return (
                  <div
                    key={item.title}
                    className={`fng-name-row${item.title === current?.title ? ' is-active' : ''}`}
                  >
                    <button
                      type="button"
                      className="fng-name-btn"
                      onClick={() => show(item)}
                      title="Show in spotlight"
                    >
                      <span className="fng-name-text">{item.title}</span>
                      <span className="fng-name-sub">
                        {STYLE_NAMES[item.style]} · {item.title.length}{' '}
                        characters
                      </span>
                    </button>
                    <div className="fng-row-actions">
                      <button
                        type="button"
                        className="fng-icon-btn"
                        onClick={() => copy(item.title, item.title)}
                        aria-label={`Copy ${item.title}`}
                      >
                        <CopySimpleIcon weight="bold" size={15} />
                      </button>
                      <button
                        type="button"
                        className={`fng-icon-btn${fav ? ' is-fav' : ''}`}
                        onClick={() => toggleFavorite(item.title, note)}
                        aria-label={`Save ${item.title}`}
                        aria-pressed={fav}
                      >
                        <HeartIcon weight={fav ? 'fill' : 'bold'} size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {drawerOpen && (
        <div
          className="fng-drawer-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDrawer();
          }}
        >
          <aside
            ref={drawerRef}
            className="fng-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vgn-drawer-title"
          >
            <div className="fng-drawer-head">
              <div>
                <h2 id="vgn-drawer-title">Shortlist</h2>
                <p className="fng-drawer-sub">
                  {favorites.length} {favorites.length === 1 ? 'name' : 'names'}{' '}
                  saved on this device
                </p>
              </div>
              <button
                type="button"
                className="fng-icon-btn"
                onClick={closeDrawer}
                aria-label="Close shortlist"
              >
                <XIcon weight="bold" size={16} />
              </button>
            </div>

            {favorites.length > 0 ? (
              <>
                <div className="fng-drawer-actions">
                  <button
                    type="button"
                    className="sapp-btn-soft"
                    onClick={copyFavorites}
                  >
                    <CopySimpleIcon
                      weight="bold"
                      size={15}
                      aria-hidden="true"
                    />
                    Copy all
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-soft"
                    onClick={exportFavorites}
                  >
                    <DownloadSimpleIcon
                      weight="bold"
                      size={15}
                      aria-hidden="true"
                    />
                    Export .txt
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-soft"
                    onClick={() => setFavorites([])}
                  >
                    <TrashIcon weight="bold" size={15} aria-hidden="true" />
                    Clear
                  </button>
                </div>
                <div className="fng-drawer-list">
                  {favorites.map((item) => (
                    <div key={item.title} className="fng-fav-item">
                      <div className="fng-fav-info">
                        <span className="fng-fav-name">{item.title}</span>
                        <span className="fng-fav-race">{item.note}</span>
                      </div>
                      <div className="fng-row-actions">
                        <button
                          type="button"
                          className="fng-icon-btn"
                          onClick={() => copy(item.title, item.title)}
                          aria-label={`Copy ${item.title}`}
                        >
                          <CopySimpleIcon weight="bold" size={15} />
                        </button>
                        <button
                          type="button"
                          className="fng-icon-btn"
                          onClick={() => toggleFavorite(item.title)}
                          aria-label={`Remove ${item.title}`}
                        >
                          <TrashIcon weight="bold" size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="fng-drawer-empty">
                <HeartIcon weight="duotone" size={36} aria-hidden="true" />
                <p>Nothing saved yet. Click the heart on a name to keep it.</p>
              </div>
            )}
          </aside>
        </div>
      )}
    </StudioSurface>
  );
};

export default VideoGameNameGeneratorPage;

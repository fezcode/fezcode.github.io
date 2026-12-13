import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CopySimpleIcon,
  CheckIcon,
  ArrowsClockwiseIcon,
  StarIcon,
  StackIcon,
  TrashIcon,
  BookmarkSimpleIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './CodenameGenerator.css';

// ---------------------------------------------------------------------------
// Codename Generator, Studio (Daylight) style: themed word pools, format
// styles (Title Case, UPPERCASE, kebab-case), batch-of-5 generation, and a
// localStorage-backed favorites list.
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'fezcodex_codename_favorites';

const THEMES = {
  operations: {
    label: 'Operations',
    prefixes: [
      'Operation',
      'Project',
      'Directive',
      'Initiative',
      'Task Force',
      'Unit',
      'Division',
      'Asset',
      'Gold',
      'Silver',
      'Bronze',
    ],
    nouns: [
      'Overlord',
      'Watchtower',
      'Fortitude',
      'Crossbow',
      'Paperclip',
      'Viking',
      'Midway',
      'Normandy',
      'Market Garden',
      'Aegis',
      'Shield',
      'Sword',
      'Dagger',
      'Arrow',
      'Spear',
      'Javelin',
      'Trident',
      'Hammer',
      'Anvil',
      'Crucible',
      'Compass',
      'Bastion',
      'Sentinel',
      'Vanguard',
      'Beacon',
    ],
  },
  mythology: {
    label: 'Mythology',
    prefixes: [
      'Golden',
      'Silver',
      'Bronze',
      'Crimson',
      'Obsidian',
      'Solar',
      'Lunar',
      'Project',
      'Operation',
    ],
    nouns: [
      'Phoenix',
      'Hydra',
      'Cerberus',
      'Valkyrie',
      'Prometheus',
      'Icarus',
      'Daedalus',
      'Orpheus',
      'Morpheus',
      'Nyx',
      'Erebus',
      'Styx',
      'Charon',
      'Fenrir',
      'Valhalla',
      'Asgard',
      'Midgard',
      'Sleipnir',
      'Titan',
      'Colossus',
      'Leviathan',
      'Behemoth',
      'Goliath',
      'Kraken',
      'Chimera',
      'Griffin',
      'Basilisk',
      'Manticore',
      'Wyvern',
      'Dragon',
      'Oracle',
      'Archon',
      'Seraph',
    ],
  },
  cosmos: {
    label: 'Cosmos & Weather',
    prefixes: [
      'Project',
      'Deep',
      'Red',
      'Blue',
      'White',
      'Black',
      'Pale',
      'Solar',
      'Astral',
    ],
    nouns: [
      'Sun',
      'Moon',
      'Star',
      'Comet',
      'Nebula',
      'Galaxy',
      'Quasar',
      'Pulsar',
      'Supernova',
      'Singularity',
      'Event Horizon',
      'Black Hole',
      'Storm',
      'Tempest',
      'Maelstrom',
      'Vortex',
      'Avalanche',
      'Blizzard',
      'Cyclone',
      'Hurricane',
      'Tornado',
      'Typhoon',
      'Volcano',
      'Tsunami',
      'Aurora',
      'Eclipse',
    ],
  },
  stealth: {
    label: 'Wildlife & Stealth',
    prefixes: [
      'Shadow',
      'Ghost',
      'Silent',
      'Night',
      'Black',
      'Silver',
      'Green',
      'Copper',
      'Red',
    ],
    nouns: [
      'Viper',
      'Raven',
      'Crow',
      'Jackal',
      'Cobra',
      'Owl',
      'Hawk',
      'Fox',
      'Mamba',
      'Orchid',
      'Serpent',
      'Hunter',
      'Nomad',
      'Wanderer',
      'Ronin',
      'Spectre',
      'Wraith',
      'Kestrel',
      'Osprey',
      'Lynx',
      'Panther',
      'Falcon',
      'Wind',
    ],
  },
  scifi: {
    label: 'Sci-Fi & Studio',
    prefixes: [
      'Project',
      'Module',
      'Signal',
      'Vector',
      'Alloy',
      'Studio',
      'Directive',
      'White',
      'Gold',
    ],
    nouns: [
      'Nexus',
      'Genesis',
      'Exodus',
      'Cyborg',
      'Android',
      'Mech',
      'Drone',
      'Prism',
      'Catalyst',
      'Lattice',
      'Meridian',
      'Dynamo',
      'Horizon',
      'Avatar',
      'Echo',
      'Vertex',
      'Helix',
      'Cipher',
      'Paladin',
      'Spartan',
    ],
  },
};

const THEME_KEYS = Object.keys(THEMES);

const FORMATS = [
  { id: 'title', label: 'Title Case' },
  { id: 'upper', label: 'UPPERCASE' },
  { id: 'kebab', label: 'kebab-case' },
];

function formatName(raw, style) {
  if (!raw) return '';
  if (style === 'upper') return raw.toUpperCase();
  if (style === 'kebab') return raw.toLowerCase().replace(/\s+/g, '-');
  return raw;
}

function rollEntry(themeId) {
  const poolKey =
    themeId === 'all'
      ? THEME_KEYS[Math.floor(Math.random() * THEME_KEYS.length)]
      : themeId;
  const theme = THEMES[poolKey] || THEMES.operations;
  const prefix =
    theme.prefixes[Math.floor(Math.random() * theme.prefixes.length)];
  const noun = theme.nouns[Math.floor(Math.random() * theme.nouns.length)];
  return {
    raw: `${prefix} ${noun}`,
    theme: poolKey,
    themeLabel: theme.label,
  };
}

function rollBatch(themeId, count = 5, avoidSet = new Set()) {
  const results = [];
  const seen = new Set(avoidSet);
  let guard = 0;
  while (results.length < count && guard < 80) {
    guard += 1;
    const entry = rollEntry(themeId);
    if (!seen.has(entry.raw)) {
      seen.add(entry.raw);
      results.push(entry);
    }
  }
  return results;
}

function loadFavorites() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const CodenameGeneratorPage = () => {
  const { addToast } = useToast();

  const [selectedTheme, setSelectedTheme] = useState('all');
  const [formatStyle, setFormatStyle] = useState('title');
  const [batch, setBatch] = useState(() => rollBatch('all', 5));
  const [featured, setFeatured] = useState(() => batch[0]);
  const [favorites, setFavorites] = useState(loadFavorites);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota errors in private mode.
    }
  }, [favorites]);

  const favoriteSet = useMemo(
    () => new Set(favorites.map((f) => f.raw)),
    [favorites],
  );

  const rollSingle = useCallback(
    (themeOverride) => {
      const targetTheme = themeOverride ?? selectedTheme;
      const avoid = featured ? new Set([featured.raw]) : new Set();
      const [next] = rollBatch(targetTheme, 1, avoid);
      if (next) {
        setFeatured(next);
        setBatch((prev) => [
          next,
          ...prev.filter((item) => item.raw !== next.raw),
        ].slice(0, 5));
      }
    },
    [selectedTheme, featured],
  );

  const rollFive = useCallback(
    (themeOverride) => {
      const targetTheme = themeOverride ?? selectedTheme;
      const nextBatch = rollBatch(targetTheme, 5);
      setBatch(nextBatch);
      if (nextBatch[0]) setFeatured(nextBatch[0]);
    },
    [selectedTheme],
  );

  const handleThemeChange = (nextTheme) => {
    setSelectedTheme(nextTheme);
    rollFive(nextTheme);
  };

  const copyText = useCallback(
    async (text, key = 'main', toastLabel = 'Codename') => {
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(''), 1600);
        addToast({
          title: 'Copied',
          message: `${toastLabel} copied to clipboard.`,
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

  const toggleFavorite = useCallback(
    (entry) => {
      if (!entry) return;
      setFavorites((prev) => {
        const exists = prev.some((item) => item.raw === entry.raw);
        if (exists) {
          return prev.filter((item) => item.raw !== entry.raw);
        }
        return [entry, ...prev];
      });
    },
    [],
  );

  // Keyboard shortcuts: Space rolls 1, B rolls batch of 5, C copies featured.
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
        rollSingle();
      } else if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        rollFive();
      } else if (e.key === 'c' || e.key === 'C') {
        if (!featured) return;
        e.preventDefault();
        copyText(formatName(featured.raw, formatStyle), 'main', 'Codename');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rollSingle, rollFive, copyText, featured, formatStyle]);

  const featuredFormatted = featured ? formatName(featured.raw, formatStyle) : '';
  const isFeaturedStarred = featured ? favoriteSet.has(featured.raw) : false;

  return (
    <StudioSurface>
      <Seo
        title="Codename Generator | Fezcodex"
        description="Generate distinctive codenames for projects, releases, teams, or tabletop campaigns with theme filters, batch rolls, and saved favorites."
        keywords={[
          'Fezcodex',
          'codename generator',
          'random name generator',
          'project names',
          'release codenames',
        ]}
      />
      <div className="std-page sapp cg">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">GENERATORS · NAMING</p>
            <h1 className="std-title">Codename generator</h1>
            <p className="std-intro">
              Spin up memorable codenames for software releases, side projects,
              or tabletop campaigns. Filter by theme, roll five at a time, and
              bookmark your favorites.
            </p>
          </div>
        </header>

        <section
          className="sapp-stage std-flow cg-stage"
          aria-labelledby="cg-stage-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="cg-stage-title" className="sapp-sr">
            Featured codename
          </h2>

          <div className="cg-stage-top">
            <div className="cg-theme-pills" role="group" aria-label="Theme">
              <button
                type="button"
                className="sapp-pill"
                aria-pressed={selectedTheme === 'all'}
                onClick={() => handleThemeChange('all')}
              >
                All themes
              </button>
              {THEME_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  className="sapp-pill"
                  aria-pressed={selectedTheme === key}
                  onClick={() => handleThemeChange(key)}
                >
                  {THEMES[key].label}
                </button>
              ))}
            </div>

            <div className="sapp-tabs" role="group" aria-label="Case format">
              {FORMATS.map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  className="sapp-tab"
                  aria-pressed={formatStyle === fmt.id}
                  onClick={() => setFormatStyle(fmt.id)}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="cg-display" aria-live="polite" aria-atomic="true">
            {featured && (
              <span className="sapp-chip sapp-chip-sage">
                {featured.themeLabel}
              </span>
            )}
            <p
              className={`cg-name${formatStyle === 'kebab' ? ' is-kebab' : ''}`}
            >
              {featuredFormatted || '—'}
            </p>
          </div>

          <div className="cg-stage-controls">
            <div className="cg-stage-actions">
              <button
                type="button"
                className="sapp-btn-main"
                onClick={() => rollSingle()}
              >
                <ArrowsClockwiseIcon weight="bold" size={18} aria-hidden="true" />
                New codename
              </button>
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={() => rollFive()}
              >
                <StackIcon weight="bold" size={18} aria-hidden="true" />
                Batch ×5
              </button>
            </div>

            <div className="cg-stage-actions">
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={() => toggleFavorite(featured)}
                disabled={!featured}
                aria-pressed={isFeaturedStarred}
              >
                <StarIcon
                  weight={isFeaturedStarred ? 'fill' : 'bold'}
                  size={18}
                  aria-hidden="true"
                />
                {isFeaturedStarred ? 'Saved' : 'Save'}
              </button>
              <button
                type="button"
                className="sapp-btn-sage"
                onClick={() =>
                  copyText(featuredFormatted, 'main', 'Codename')
                }
                disabled={!featured}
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

          <p className="cg-hints">
            <span>
              <kbd className="sapp-kbd">Space</kbd> New codename ·{' '}
              <kbd className="sapp-kbd">B</kbd> Batch ×5 ·{' '}
              <kbd className="sapp-kbd">C</kbd> Copy
            </span>
            <span>Click any item below to feature it on stage.</span>
          </p>
        </section>

        <div className="sapp-grid cg-lower">
          <section className="sapp-card" aria-labelledby="cg-batch-title">
            <div className="sapp-card-head">
              <h2 id="cg-batch-title">Batch of 5</h2>
              <div className="cg-card-actions">
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={() => rollFive()}
                >
                  <ArrowsClockwiseIcon weight="bold" size={14} aria-hidden="true" />
                  Roll 5 new
                </button>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={() =>
                    copyText(
                      batch
                        .map((item) => formatName(item.raw, formatStyle))
                        .join('\n'),
                      'batch-all',
                      'All 5 codenames',
                    )
                  }
                  disabled={batch.length === 0}
                >
                  {copiedKey === 'batch-all' ? (
                    <>
                      <CheckIcon weight="bold" size={14} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <CopySimpleIcon weight="bold" size={14} aria-hidden="true" />
                      Copy all 5
                    </>
                  )}
                </button>
              </div>
            </div>

            <ul className="cg-list">
              {batch.map((item) => {
                const formatted = formatName(item.raw, formatStyle);
                const isStarred = favoriteSet.has(item.raw);
                const isFeatured = featured?.raw === item.raw;
                return (
                  <li
                    key={item.raw}
                    className={`cg-row${isFeatured ? ' is-featured' : ''}`}
                  >
                    <button
                      type="button"
                      className="cg-row-main"
                      onClick={() => setFeatured(item)}
                    >
                      <span
                        className={`cg-row-name${formatStyle === 'kebab' ? ' is-kebab' : ''}`}
                      >
                        {formatted}
                      </span>
                      <span className="cg-row-meta">{item.themeLabel}</span>
                    </button>
                    <div className="cg-row-actions">
                      <button
                        type="button"
                        className={`cg-icon-btn${isStarred ? ' is-starred' : ''}`}
                        onClick={() => toggleFavorite(item)}
                        aria-label={
                          isStarred
                            ? `Remove ${formatted} from favorites`
                            : `Save ${formatted} to favorites`
                        }
                        title={isStarred ? 'Remove bookmark' : 'Bookmark'}
                      >
                        <StarIcon
                          weight={isStarred ? 'fill' : 'bold'}
                          size={16}
                          aria-hidden="true"
                        />
                      </button>
                      <button
                        type="button"
                        className="cg-icon-btn"
                        onClick={() =>
                          copyText(formatted, `batch-${item.raw}`, formatted)
                        }
                        aria-label={`Copy ${formatted}`}
                        title="Copy"
                      >
                        {copiedKey === `batch-${item.raw}` ? (
                          <CheckIcon weight="bold" size={16} aria-hidden="true" />
                        ) : (
                          <CopySimpleIcon
                            weight="bold"
                            size={16}
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="sapp-card" aria-labelledby="cg-fav-title">
            <div className="sapp-card-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2 id="cg-fav-title">Saved bookmarks</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  {favorites.length}
                </span>
              </div>
              {favorites.length > 0 && (
                <div className="cg-card-actions">
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() =>
                      copyText(
                        favorites
                          .map((item) => formatName(item.raw, formatStyle))
                          .join('\n'),
                        'fav-all',
                        'Saved codenames',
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
              <ul className="cg-list">
                {favorites.map((item) => {
                  const formatted = formatName(item.raw, formatStyle);
                  return (
                    <li key={item.raw} className="cg-row">
                      <button
                        type="button"
                        className="cg-row-main"
                        onClick={() => setFeatured(item)}
                      >
                        <span
                          className={`cg-row-name${formatStyle === 'kebab' ? ' is-kebab' : ''}`}
                        >
                          {formatted}
                        </span>
                        <span className="cg-row-meta">{item.themeLabel}</span>
                      </button>
                      <div className="cg-row-actions">
                        <button
                          type="button"
                          className="cg-icon-btn"
                          onClick={() =>
                            copyText(formatted, `fav-${item.raw}`, formatted)
                          }
                          aria-label={`Copy ${formatted}`}
                          title="Copy"
                        >
                          {copiedKey === `fav-${item.raw}` ? (
                            <CheckIcon weight="bold" size={16} aria-hidden="true" />
                          ) : (
                            <CopySimpleIcon
                              weight="bold"
                              size={16}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                        <button
                          type="button"
                          className="cg-icon-btn is-danger"
                          onClick={() => toggleFavorite(item)}
                          aria-label={`Remove ${formatted}`}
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
              <div className="cg-empty">
                <BookmarkSimpleIcon size={24} aria-hidden="true" />
                <p>
                  Star any codename to keep a shortlist here. Bookmarks are
                  saved locally in your browser.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </StudioSurface>
  );
};

export default CodenameGeneratorPage;

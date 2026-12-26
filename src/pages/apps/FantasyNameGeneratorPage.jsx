import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  BookmarkSimpleIcon,
  CheckIcon,
  CopySimpleIcon,
  DownloadSimpleIcon,
  HeartIcon,
  SparkleIcon,
  TrashIcon,
  XIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import {
  CADENCES,
  LINEAGE_KEYS,
  SOUNDS,
  STYLES,
  createNameMaker,
} from './fantasy-names/nameEngine';
import './FantasyNameGenerator.css';

const STORAGE_KEY = 'fezcodex_fantasy_name_favorites';

const BATCH_SIZES = [6, 12, 18, 30];

function createBatch(makeName, race, count, options) {
  return Array.from({ length: count }, () => ({
    name: makeName(race, options),
    race,
  }));
}

const inThousands = (count) =>
  `${(Math.floor(count / 1e4) * 1e4).toLocaleString('en-US')}+`;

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

const FantasyNameGeneratorPage = () => {
  const { addToast } = useToast();

  const [nameType, setNameType] = useState('human');
  const [cadence, setCadence] = useState('classic');
  const [style, setStyle] = useState('first');
  // One maker per visit, so nothing it has shown comes back.
  const [makeName] = useState(createNameMaker);
  const [batchSize, setBatchSize] = useState(12);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copiedSpotlight, setCopiedSpotlight] = useState(false);
  const [favorites, setFavorites] = useState(loadFavorites);

  const [batch, setBatch] = useState(() => createBatch(makeName, 'human', 12));
  const [generatedName, setGeneratedName] = useState(() => batch[0].name);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota errors
    }
  }, [favorites]);

  const rollSingle = useCallback(() => {
    const next = makeName(nameType, { cadence, style });
    setGeneratedName(next);
    setCopiedSpotlight(false);
    setBatch((prev) =>
      [{ name: next, race: nameType }, ...prev].slice(0, batchSize),
    );
  }, [makeName, nameType, cadence, style, batchSize]);

  // Rolls a fresh batch, with whichever setting has just changed.
  const rollBatch = (change = {}) => {
    const next = { race: nameType, size: batchSize, cadence, style, ...change };
    const names = createBatch(makeName, next.race, next.size, next);
    setBatch(names);
    setGeneratedName(names[0].name);
    setCopiedSpotlight(false);
  };

  const handleRaceChange = (race) => {
    setNameType(race);
    rollBatch({ race });
  };

  const handleBatchSizeChange = (size) => {
    setBatchSize(size);
    rollBatch({ size });
  };

  const handleCadenceChange = (nextCadence) => {
    setCadence(nextCadence);
    rollBatch({ cadence: nextCadence });
  };

  const handleStyleChange = (nextStyle) => {
    setStyle(nextStyle);
    rollBatch({ style: nextStyle });
  };

  const copyText = useCallback(
    async (text, label = 'Name', isSpotlight = false) => {
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        if (isSpotlight) {
          setCopiedSpotlight(true);
          setTimeout(() => setCopiedSpotlight(false), 1800);
        }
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

  const isFavorite = useCallback(
    (name) => favorites.some((item) => item.name === name),
    [favorites],
  );

  const toggleFavorite = useCallback((name, race) => {
    if (!name) return;
    setFavorites((prev) => {
      const exists = prev.some((item) => item.name === name);
      if (exists) {
        return prev.filter((item) => item.name !== name);
      }
      return [{ name, race }, ...prev];
    });
  }, []);

  const handleCopyAllFavorites = () => {
    if (favorites.length === 0) return;
    const text = favorites.map((item) => item.name).join('\n');
    copyText(text, `${favorites.length} favorite names`);
  };

  const handleDownloadFavorites = () => {
    if (favorites.length === 0) return;
    const content = favorites
      .map((item) => `${item.name} (${SOUNDS[item.race]?.label || item.race})`)
      .join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fantasy-names.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Keyboard shortcuts: Space rolls, C copies, F favorites, Escape closes drawer.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
        return;
      }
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
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        copyText(generatedName, generatedName, true);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFavorite(generatedName, nameType);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    drawerOpen,
    rollSingle,
    copyText,
    generatedName,
    toggleFavorite,
    nameType,
  ]);

  const currentParts = SOUNDS[nameType];
  const spotlightSaved = isFavorite(generatedName);

  return (
    <StudioSurface>
      <Seo
        title="Fantasy Name Generator | Fezcodex"
        description="Generate fantasy character names for thirteen peoples, from elves and goblins to post-apocalyptic wastelanders, with surnames and titles."
        keywords={[
          'Fezcodex',
          'fantasy name generator',
          'random name',
          'human names',
          'elf names',
          'dwarf names',
          'orc names',
          'goblin names',
          'giant names',
          'fae names',
          'post-apocalyptic names',
        ]}
      />
      <div className="std-page sapp fng">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">GENERATORS · FANTASY</p>
            <h1 className="std-title">Fantasy name generator</h1>
            <p className="std-intro">
              Roll character names for thirteen peoples, from elves and goblins
              to post-apocalyptic wastelanders. Add a surname or a title, and
              keep the good ones in your favorites drawer.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => setDrawerOpen(true)}
            >
              <BookmarkSimpleIcon weight="bold" size={16} aria-hidden="true" />
              Favorites
              {favorites.length > 0 && (
                <span className="fng-badge">{favorites.length}</span>
              )}
            </button>
          </div>
        </header>

        <section
          className="sapp-stage std-flow fng-stage"
          aria-labelledby="fng-stage-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="fng-stage-title" className="sapp-sr">
            Generated name
          </h2>

          <div className="fng-stage-top">
            <div
              className="sapp-tabs fng-peoples"
              role="group"
              aria-label="People"
            >
              {LINEAGE_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  className="sapp-tab"
                  aria-pressed={nameType === key}
                  onClick={() => handleRaceChange(key)}
                >
                  {SOUNDS[key].label}
                </button>
              ))}
            </div>

            <div className="sapp-tabs" role="group" aria-label="Name cadence">
              {CADENCES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  className="sapp-tab"
                  aria-pressed={cadence === mode.id}
                  onClick={() => handleCadenceChange(mode.id)}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <div className="sapp-tabs" role="group" aria-label="Name style">
              {STYLES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className="sapp-tab"
                  aria-pressed={style === option.id}
                  onClick={() => handleStyleChange(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="fng-spotlight" aria-live="polite" aria-atomic="true">
            <p
              className={`fng-spotlight-name${generatedName.length > 14 ? ' is-long' : ''}`}
            >
              {generatedName}
            </p>
            <span className="fng-spotlight-meta">
              <strong>{currentParts.label}</strong> · {currentParts.blurb}
            </span>
          </div>

          <div className="fng-stage-actions">
            <button
              type="button"
              className="sapp-btn-main"
              onClick={() => rollSingle()}
            >
              <ArrowsClockwiseIcon weight="bold" size={18} aria-hidden="true" />
              Roll name
            </button>

            <button
              type="button"
              className="sapp-btn-glass"
              onClick={() => copyText(generatedName, generatedName, true)}
              disabled={!generatedName}
            >
              {copiedSpotlight ? (
                <>
                  <CheckIcon weight="bold" size={17} aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <CopySimpleIcon weight="bold" size={17} aria-hidden="true" />
                  Copy
                </>
              )}
            </button>

            <button
              type="button"
              className={`sapp-btn-glass${spotlightSaved ? ' fng-fav-active' : ''}`}
              onClick={() => toggleFavorite(generatedName, nameType)}
              aria-pressed={spotlightSaved}
            >
              <HeartIcon
                weight={spotlightSaved ? 'fill' : 'bold'}
                size={17}
                aria-hidden="true"
              />
              {spotlightSaved ? 'Saved' : 'Favorite'}
            </button>
          </div>

          <div className="fng-hints">
            <span>
              <kbd className="sapp-kbd">Space</kbd> Roll
            </span>
            <span>
              <kbd className="sapp-kbd">C</kbd> Copy
            </span>
            <span>
              <kbd className="sapp-kbd">F</kbd> Favorite
            </span>
          </div>
        </section>

        <div className="sapp-grid fng-main-grid">
          <section className="sapp-card" aria-labelledby="fng-batch-title">
            <div className="sapp-card-head">
              <div>
                <h2 id="fng-batch-title">Batch results</h2>
              </div>
              <div className="fng-batch-controls">
                {BATCH_SIZES.map((size) => (
                  <button
                    key={size}
                    type="button"
                    className="sapp-pill"
                    aria-pressed={batchSize === size}
                    onClick={() => handleBatchSizeChange(size)}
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
                  onClick={() =>
                    copyText(
                      batch.map((item) => item.name).join('\n'),
                      `${batch.length} names`,
                    )
                  }
                >
                  <CopySimpleIcon weight="bold" size={14} aria-hidden="true" />
                  Copy all
                </button>
              </div>
            </div>

            <div className="fng-batch-grid">
              {batch.map((item) => {
                const fav = isFavorite(item.name);
                const isSpotlight = item.name === generatedName;
                return (
                  <div
                    key={item.name}
                    className={`fng-name-row${isSpotlight ? ' is-active' : ''}`}
                  >
                    <button
                      type="button"
                      className="fng-name-btn"
                      onClick={() => {
                        setGeneratedName(item.name);
                        setCopiedSpotlight(false);
                      }}
                      title="Show in spotlight"
                    >
                      <span className="fng-name-text">{item.name}</span>
                      <span className="fng-name-sub">
                        {SOUNDS[item.race]?.label}
                      </span>
                    </button>
                    <div className="fng-row-actions">
                      <button
                        type="button"
                        className="fng-icon-btn"
                        onClick={() => copyText(item.name, item.name)}
                        aria-label={`Copy ${item.name}`}
                        title="Copy name"
                      >
                        <CopySimpleIcon weight="bold" size={15} />
                      </button>
                      <button
                        type="button"
                        className={`fng-icon-btn${fav ? ' is-fav' : ''}`}
                        onClick={() => toggleFavorite(item.name, item.race)}
                        aria-label={
                          fav
                            ? `Remove ${item.name} from favorites`
                            : `Save ${item.name} to favorites`
                        }
                        aria-pressed={fav}
                        title={fav ? 'Remove favorite' : 'Add to favorites'}
                      >
                        <HeartIcon weight={fav ? 'fill' : 'bold'} size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="fng-lineages-title">
              <h2 id="fng-lineages-title">Peoples</h2>
              <div className="fng-lineage-list">
                {LINEAGE_KEYS.map((key) => {
                  const info = SOUNDS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      className="fng-lineage-item"
                      aria-pressed={nameType === key}
                      onClick={() => handleRaceChange(key)}
                    >
                      <span className="fng-lineage-head">
                        <span>{info.label}</span>
                        <span className="fng-lineage-count">
                          {inThousands(info.combinations)} first names
                        </span>
                      </span>
                      <span className="fng-lineage-desc">{info.blurb}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="fng-fav-card-title">
              <div className="sapp-card-head">
                <h2 id="fng-fav-card-title">Saved shortlist</h2>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={() => setDrawerOpen(true)}
                >
                  Open drawer ({favorites.length})
                </button>
              </div>
              {favorites.length > 0 ? (
                <>
                  <div className="fng-batch-controls">
                    {favorites.slice(0, 6).map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        className="sapp-pill"
                        onClick={() => copyText(item.name, item.name)}
                        title="Click to copy"
                      >
                        {item.name}
                      </button>
                    ))}
                    {favorites.length > 6 && (
                      <span className="sapp-chip sapp-chip-neutral">
                        +{favorites.length - 6} more
                      </span>
                    )}
                  </div>
                  <div className="fng-drawer-actions">
                    <button
                      type="button"
                      className="sapp-btn-soft"
                      onClick={handleCopyAllFavorites}
                    >
                      <CopySimpleIcon
                        weight="bold"
                        size={15}
                        aria-hidden="true"
                      />
                      Copy all favorites
                    </button>
                  </div>
                </>
              ) : (
                <p
                  className="std-muted"
                  style={{ margin: 0, fontSize: '0.9375rem' }}
                >
                  Tap the heart on any generated name or press{' '}
                  <kbd className="sapp-kbd">F</kbd> to collect candidates for
                  your campaign.
                </p>
              )}
            </section>
          </div>
        </div>
      </div>

      {drawerOpen && (
        <div
          className="fng-drawer-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <aside
            className="fng-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="fng-drawer-title"
          >
            <div className="fng-drawer-head">
              <div>
                <h2 id="fng-drawer-title">Favorite names</h2>
                <p className="fng-drawer-sub">
                  {favorites.length}{' '}
                  {favorites.length === 1 ? 'name saved' : 'names saved'} on
                  this device
                </p>
              </div>
              <button
                type="button"
                className="fng-icon-btn"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close favorites drawer"
              >
                <XIcon weight="bold" size={16} />
              </button>
            </div>

            {favorites.length > 0 && (
              <div className="fng-drawer-actions">
                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={handleCopyAllFavorites}
                  style={{ padding: '10px 16px', fontSize: '0.875rem' }}
                >
                  <CopySimpleIcon weight="bold" size={15} aria-hidden="true" />
                  Copy all
                </button>
                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={handleDownloadFavorites}
                  style={{ padding: '10px 14px' }}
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
                  style={{ padding: '10px 14px' }}
                >
                  <TrashIcon weight="bold" size={15} aria-hidden="true" />
                  Clear
                </button>
              </div>
            )}

            {favorites.length > 0 ? (
              <div className="fng-drawer-list">
                {favorites.map((item) => (
                  <div key={item.name} className="fng-fav-item">
                    <div className="fng-fav-info">
                      <span className="fng-fav-name">{item.name}</span>
                      <span className="fng-fav-race">
                        {SOUNDS[item.race]?.label || item.race}
                      </span>
                    </div>
                    <div className="fng-row-actions">
                      <button
                        type="button"
                        className="fng-icon-btn"
                        onClick={() => copyText(item.name, item.name)}
                        aria-label={`Copy ${item.name}`}
                      >
                        <CopySimpleIcon weight="bold" size={15} />
                      </button>
                      <button
                        type="button"
                        className="fng-icon-btn"
                        onClick={() => toggleFavorite(item.name, item.race)}
                        aria-label={`Remove ${item.name}`}
                      >
                        <TrashIcon weight="bold" size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="fng-drawer-empty">
                <HeartIcon weight="duotone" size={36} aria-hidden="true" />
                <p>
                  No favorites saved yet. Click the heart on any name to add it
                  here.
                </p>
              </div>
            )}
          </aside>
        </div>
      )}
    </StudioSurface>
  );
};

export default FantasyNameGeneratorPage;

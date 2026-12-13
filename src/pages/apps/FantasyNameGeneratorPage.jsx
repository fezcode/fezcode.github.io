import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
import './FantasyNameGenerator.css';

const STORAGE_KEY = 'fezcodex_fantasy_name_favorites';

const NAME_PARTS = {
  human: {
    label: 'Human',
    blurb: 'Grounded medieval & frontier syllables with sturdy endings.',
    prefixes: [
      'Ael',
      'Bor',
      'Cael',
      'Dra',
      'El',
      'Fen',
      'Gor',
      'Hal',
      'Isol',
      'Jor',
      'Kal',
      'Lor',
      'Mor',
      'Nor',
      'Orin',
      'Per',
      'Quinn',
      'Roric',
      'Ser',
      'Thorn',
      'Ulric',
      'Val',
      'Wyn',
      'Ald',
      'Bran',
      'Cor',
      'Dain',
      'Ed',
      'Finn',
      'Gareth',
      'Haldor',
      'Ivar',
      'Kaelen',
      'Leif',
      'Magnus',
      'Niall',
      'Odin',
      'Perrin',
      'Ragnar',
      'Sten',
      'Torvin',
      'Ulf',
      'Vance',
      'Wulf',
    ],
    middles: [
      'an',
      'den',
      'ric',
      'wyn',
      'gar',
      'lin',
      'dor',
      'mar',
      'van',
      'thar',
      'mond',
      'bert',
      'fred',
      'gorn',
      'hald',
      'kiel',
      'land',
      'morn',
      'niel',
      'rath',
      'sian',
      'tian',
      'vyn',
      'ard',
      'ast',
      'ber',
      'dal',
      'dred',
      'eon',
      'fyn',
      'glen',
      'hark',
      'ing',
      'kyn',
      'lar',
      'mond',
      'nys',
      'oth',
      'pyr',
      'quen',
      'ryn',
      'syl',
      'tav',
      'und',
      'ver',
      'wynn',
    ],
    suffixes: [
      'us',
      'a',
      'on',
      'en',
      'or',
      'yn',
      'ia',
      'eth',
      'an',
      'ar',
      'da',
      'el',
      'is',
      'ra',
      'os',
      'er',
      'in',
      'of',
      'um',
      'ald',
      'ard',
      'bert',
      'mond',
      'red',
      'son',
      'ton',
      'born',
      'brook',
      'field',
      'ford',
      'ham',
      'hurst',
      'ley',
      'mont',
      'ridge',
      'shire',
      'stead',
      'ton',
      'vale',
      'wood',
      'wick',
      'worth',
      'stone',
      'shield',
      'blade',
      'heart',
    ],
  },
  elf: {
    label: 'Elf',
    blurb: 'Airy vowel-rich roots and lyrical woodland cadences.',
    prefixes: [
      'Aer',
      'Ael',
      'El',
      'Fael',
      'Lae',
      'Lir',
      'Sil',
      'Thran',
      'Val',
      'Xyl',
      'Yl',
      'Zyl',
      'Aen',
      'Alat',
      'Aran',
      'Bael',
      'Caelen',
      'Dae',
      'Eil',
      'Fin',
      'Gael',
      'Hael',
      'Ili',
      'Jor',
      'Kael',
      'Loth',
      'Mael',
      'Nym',
      'Olen',
      'Pael',
      'Quen',
      'Riel',
      'Sael',
      'Tael',
      'Ulen',
      'Ven',
      'Wyl',
    ],
    middles: [
      'an',
      'ara',
      'en',
      'iel',
      'ion',
      'ith',
      'or',
      'wen',
      'yn',
      'dor',
      'mar',
      'van',
      'thal',
      'rion',
      'syl',
      'tir',
      'aen',
      'al',
      'ath',
      'dar',
      'dran',
      'eon',
      'fiel',
      'glen',
      'hian',
      'ian',
      'ith',
      'lan',
      'lin',
      'mir',
      'nys',
      'oth',
      'phyr',
      'quel',
      'ryn',
      'sian',
      'tian',
      'und',
      'vyn',
      'wen',
    ],
    suffixes: [
      'as',
      'a',
      'el',
      'en',
      'ia',
      'ion',
      'is',
      'or',
      'os',
      'ra',
      'us',
      'wyn',
      'ys',
      'eth',
      'iel',
      'in',
      'on',
      'ril',
      'wen',
      'dore',
      'fiel',
      'las',
      'mar',
      'nys',
      'ore',
      'riel',
      'sil',
      'thas',
      'van',
      'wen',
      'wyn',
      'ys',
      'aen',
      'dar',
      'ion',
      'ith',
      'lan',
      'lin',
      'mir',
    ],
  },
  dwarf: {
    label: 'Dwarf',
    blurb: 'Forged consonants and mountain-clan compound endings.',
    prefixes: [
      'Bor',
      'Dur',
      'Gim',
      'Kael',
      'Thrain',
      'Bal',
      'Dwal',
      'Fili',
      'Kili',
      'Oin',
      'Gloin',
      'Thor',
      'Bif',
      'Bof',
      'Bomb',
      'Bard',
      'Brok',
      'Dori',
      'Farin',
      'Flint',
      'Gror',
      'Haldor',
      'Iron',
      'Khard',
      'Lodur',
      'Mordin',
      'Nain',
      'Orik',
      'Roric',
      'Stone',
      'Throk',
      'Ulfgar',
      'Volk',
    ],
    middles: [
      'in',
      'grim',
      'li',
      'son',
      'gar',
      'rek',
      'und',
      'orn',
      'rak',
      'dal',
      'mar',
      'stone',
      'beard',
      'hammer',
      'axe',
      'axe',
      'beard',
      'braid',
      'breaker',
      'delver',
      'fist',
      'forge',
      'hand',
      'heart',
      'helm',
      'hide',
      'iron',
      'rock',
      'shield',
      'stone',
      'stride',
      'tamer',
      'thane',
      'hammer',
    ],
    suffixes: [
      'son',
      'in',
      'grim',
      'li',
      'rek',
      'und',
      'orn',
      'rak',
      'dal',
      'mar',
      'stone',
      'beard',
      'hammer',
      'axe',
      'foot',
      'hand',
      'shield',
      'born',
      'brook',
      'delver',
      'dottir',
      'fist',
      'forge',
      'hand',
      'heart',
      'helm',
      'hide',
      'iron',
      'rock',
      'shield',
      'son',
      'stone',
      'stride',
      'tamer',
      'thane',
      'hammer',
    ],
  },
  orc: {
    label: 'Orc',
    blurb: 'Hard percussive roots and fierce warband epithets.',
    prefixes: [
      'Grak',
      'Thorg',
      'Ur',
      'Morg',
      'Grish',
      'Azog',
      'Bolg',
      'Drog',
      'Grog',
      'Karg',
      'Maug',
      'Snag',
      'Blud',
      'Drak',
      'Frak',
      'Gnar',
      'Harg',
      'Krag',
      'Lurg',
      'Mulg',
      'Oog',
      'Ragn',
      'Skarg',
      'Trog',
      'Vorg',
      'Zog',
    ],
    middles: [
      'ash',
      'uk',
      'og',
      'nar',
      'gul',
      'rak',
      'oth',
      'fang',
      'skull',
      'blood',
      'hide',
      'tooth',
      'bash',
      'bone',
      'gut',
      'head',
      'jaw',
      'maul',
      'rend',
      'rip',
      'snarl',
      'smash',
      'spike',
      'tusk',
      'gore',
      'flesh',
    ],
    suffixes: [
      'ak',
      'ug',
      'osh',
      'uk',
      'a',
      'ar',
      'da',
      'er',
      'ish',
      'ok',
      'or',
      'oth',
      'ra',
      'rag',
      'rot',
      'ruk',
      'um',
      'un',
      'ur',
      'blood',
      'fang',
      'fist',
      'hide',
      'killer',
      'maul',
      'ripper',
      'scar',
      'skull',
      'smasher',
      'tooth',
      'axe',
      'blade',
      'gut',
      'jaw',
    ],
  },
};

const RACE_KEYS = Object.keys(NAME_PARTS);
const BATCH_SIZES = [6, 12, 18];
const CADENCE_MODES = [
  { id: 'classic', label: 'Classic', middleChance: 0.7 },
  { id: 'short', label: 'Short', middleChance: 0.15 },
  { id: 'grand', label: 'Grand', middleChance: 1.0 },
];

const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

function craftName(raceKey, middleChance = 0.7) {
  const parts = NAME_PARTS[raceKey];
  if (!parts) return '';
  let name = pickRandom(parts.prefixes);
  if (Math.random() < middleChance) {
    name += pickRandom(parts.middles);
  }
  name += pickRandom(parts.suffixes);
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function createBatch(raceKey, count, middleChance) {
  const seen = new Set();
  const list = [];
  let guard = 0;
  while (list.length < count && guard < count * 8) {
    guard += 1;
    const candidate = craftName(raceKey, middleChance);
    if (!seen.has(candidate)) {
      seen.add(candidate);
      list.push({ name: candidate, race: raceKey });
    }
  }
  return list;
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

const FantasyNameGeneratorPage = () => {
  const { addToast } = useToast();

  const [nameType, setNameType] = useState('human');
  const [cadence, setCadence] = useState('classic');
  const [batchSize, setBatchSize] = useState(12);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copiedSpotlight, setCopiedSpotlight] = useState(false);
  const [favorites, setFavorites] = useState(loadFavorites);

  const middleChance = useMemo(
    () => CADENCE_MODES.find((c) => c.id === cadence)?.middleChance ?? 0.7,
    [cadence],
  );

  const [batch, setBatch] = useState(() => createBatch('human', 12, 0.7));
  const [generatedName, setGeneratedName] = useState(
    () => batch[0]?.name || craftName('human', 0.7),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota errors
    }
  }, [favorites]);

  const rollSingle = useCallback(
    (raceOverride) => {
      const targetRace = raceOverride || nameType;
      const next = craftName(targetRace, middleChance);
      setGeneratedName(next);
      setCopiedSpotlight(false);
      setBatch((prev) => {
        const filtered = prev.filter((item) => item.name !== next);
        return [{ name: next, race: targetRace }, ...filtered].slice(
          0,
          batchSize,
        );
      });
    },
    [nameType, middleChance, batchSize],
  );

  const rollBatch = useCallback(
    (raceOverride, sizeOverride, chanceOverride) => {
      const targetRace = raceOverride || nameType;
      const targetSize = sizeOverride || batchSize;
      const targetChance =
        typeof chanceOverride === 'number' ? chanceOverride : middleChance;
      const nextBatch = createBatch(targetRace, targetSize, targetChance);
      setBatch(nextBatch);
      if (nextBatch[0]) {
        setGeneratedName(nextBatch[0].name);
        setCopiedSpotlight(false);
      }
    },
    [nameType, batchSize, middleChance],
  );

  const handleRaceChange = (nextRace) => {
    setNameType(nextRace);
    rollBatch(nextRace, batchSize, middleChance);
  };

  const handleBatchSizeChange = (nextSize) => {
    setBatchSize(nextSize);
    rollBatch(nameType, nextSize, middleChance);
  };

  const handleCadenceChange = (nextCadence) => {
    setCadence(nextCadence);
    const nextChance =
      CADENCE_MODES.find((c) => c.id === nextCadence)?.middleChance ?? 0.7;
    rollBatch(nameType, batchSize, nextChance);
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
      .map((item) => `${item.name} (${NAME_PARTS[item.race]?.label || item.race})`)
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

  const currentParts = NAME_PARTS[nameType];
  const spotlightSaved = isFavorite(generatedName);

  return (
    <StudioSurface>
      <Seo
        title="Fantasy Name Generator | Fezcodex"
        description="Generate fantasy character names for humans, elves, dwarves, and orcs in batches and save your favorites."
        keywords={[
          'Fezcodex',
          'fantasy name generator',
          'random name',
          'human names',
          'elf names',
          'dwarf names',
          'orc names',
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
              Roll character names for humans, elves, dwarves, and orcs. Browse
              a full batch at once and keep a shortlist in your favorites
              drawer.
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
            <div className="sapp-tabs" role="group" aria-label="Race or culture">
              {RACE_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  className="sapp-tab"
                  aria-pressed={nameType === key}
                  onClick={() => handleRaceChange(key)}
                >
                  {NAME_PARTS[key].label}
                </button>
              ))}
            </div>

            <div className="sapp-tabs" role="group" aria-label="Name cadence">
              {CADENCE_MODES.map((mode) => (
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
          </div>

          <div className="fng-spotlight" aria-live="polite" aria-atomic="true">
            <p className="fng-spotlight-name">{generatedName}</p>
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
                        {NAME_PARTS[item.race]?.label}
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
              <h2 id="fng-lineages-title">Lineages & syllable pools</h2>
              <div className="fng-lineage-list">
                {RACE_KEYS.map((key) => {
                  const info = NAME_PARTS[key];
                  const combos =
                    info.prefixes.length *
                    (info.middles.length + 1) *
                    info.suffixes.length;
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
                          {combos.toLocaleString()} combinations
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
                        {NAME_PARTS[item.race]?.label || item.race}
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

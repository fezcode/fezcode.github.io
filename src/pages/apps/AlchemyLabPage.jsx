import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  FireIcon,
  WavesIcon,
  WindIcon,
  SkullIcon,
  SwordIcon,
  PersonIcon,
  HeartIcon,
  LightningIcon,
  CloudRainIcon,
  SunIcon,
  MoonIcon,
  AtomIcon,
  PlantIcon,
  TreeIcon,
  BugIcon,
  GlobeIcon,
  HardDriveIcon,
  CodeIcon,
  PlusIcon,
  ArrowLeftIcon,
  SparkleIcon,
  MagnifyingGlassIcon,
  XIcon,
  LightbulbIcon,
  ArrowCounterClockwiseIcon,
  BookOpenIcon,
  FlaskIcon,
  CheckCircleIcon,
} from '@phosphor-icons/react';
import Fez from '../../components/Fez';
import usePersistentState from '../../hooks/usePersistentState';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './AlchemyLab.css';

const BASE_ELEMENTS = ['fire', 'water', 'air', 'earth'];

const ITEMS = {
  // Base Elements
  fire: { id: 'fire', name: 'Fire', icon: FireIcon, tier: 0, category: 'base' },
  water: {
    id: 'water',
    name: 'Water',
    icon: WavesIcon,
    tier: 0,
    category: 'base',
  },
  air: { id: 'air', name: 'Air', icon: WindIcon, tier: 0, category: 'base' },
  earth: {
    id: 'earth',
    name: 'Earth',
    icon: GlobeIcon,
    tier: 0,
    category: 'base',
  },

  // Tier 1
  lava: {
    id: 'lava',
    name: 'Lava',
    icon: FireIcon,
    tier: 1,
    category: 'nature',
  },
  mud: { id: 'mud', name: 'Mud', icon: GlobeIcon, tier: 1, category: 'nature' },
  steam: {
    id: 'steam',
    name: 'Steam',
    icon: WindIcon,
    tier: 1,
    category: 'nature',
  },
  dust: {
    id: 'dust',
    name: 'Dust',
    icon: WindIcon,
    tier: 1,
    category: 'nature',
  },
  rain: {
    id: 'rain',
    name: 'Rain',
    icon: CloudRainIcon,
    tier: 1,
    category: 'nature',
  },
  energy: {
    id: 'energy',
    name: 'Energy',
    icon: LightningIcon,
    tier: 1,
    category: 'nature',
  },

  // Tier 2
  stone: {
    id: 'stone',
    name: 'Stone',
    icon: GlobeIcon,
    tier: 2,
    category: 'nature',
  },
  life: {
    id: 'life',
    name: 'Life',
    icon: HeartIcon,
    tier: 2,
    category: 'living',
  },
  plant: {
    id: 'plant',
    name: 'Plant',
    icon: PlantIcon,
    tier: 2,
    category: 'living',
  },
  metal: {
    id: 'metal',
    name: 'Metal',
    icon: AtomIcon,
    tier: 2,
    category: 'craft',
  },
  sun: { id: 'sun', name: 'Sun', icon: SunIcon, tier: 2, category: 'nature' },
  moon: {
    id: 'moon',
    name: 'Moon',
    icon: MoonIcon,
    tier: 2,
    category: 'nature',
  },

  // Tier 3
  sword: {
    id: 'sword',
    name: 'Sword',
    icon: SwordIcon,
    tier: 3,
    category: 'craft',
  },
  organism: {
    id: 'organism',
    name: 'Organism',
    icon: BugIcon,
    tier: 3,
    category: 'living',
  },
  tree: {
    id: 'tree',
    name: 'Tree',
    icon: TreeIcon,
    tier: 3,
    category: 'living',
  },
  electricity: {
    id: 'electricity',
    name: 'Electricity',
    icon: LightningIcon,
    tier: 3,
    category: 'craft',
  },

  // Tier 4
  human: {
    id: 'human',
    name: 'Human',
    icon: PersonIcon,
    tier: 4,
    category: 'living',
  },
  computer: {
    id: 'computer',
    name: 'Computer',
    icon: HardDriveIcon,
    tier: 4,
    category: 'craft',
  },
  knight: {
    id: 'knight',
    name: 'Knight',
    icon: SwordIcon,
    tier: 4,
    category: 'craft',
  },

  // Tier 5 (Ultimate)
  code: {
    id: 'code',
    name: 'Code',
    icon: CodeIcon,
    tier: 5,
    category: 'craft',
  },
  fezcodex: {
    id: 'fezcodex',
    name: 'Fezcodex',
    icon: Fez,
    tier: 5,
    category: 'craft',
    isCustomCrest: true,
  },
  ghost: {
    id: 'ghost',
    name: 'Ghost',
    icon: SkullIcon,
    tier: 5,
    category: 'living',
  },
};

const RECIPES = [
  { a: 'fire', b: 'earth', result: 'lava' },
  { a: 'water', b: 'earth', result: 'mud' },
  { a: 'fire', b: 'water', result: 'steam' },
  { a: 'air', b: 'earth', result: 'dust' },
  { a: 'air', b: 'water', result: 'rain' },
  { a: 'air', b: 'fire', result: 'energy' },
  { a: 'lava', b: 'air', result: 'stone' },
  { a: 'energy', b: 'mud', result: 'life' },
  { a: 'life', b: 'earth', result: 'plant' },
  { a: 'stone', b: 'fire', result: 'metal' },
  { a: 'energy', b: 'fire', result: 'sun' },
  { a: 'stone', b: 'sun', result: 'moon' },
  { a: 'metal', b: 'fire', result: 'sword' },
  { a: 'life', b: 'water', result: 'organism' },
  { a: 'plant', b: 'earth', result: 'tree' },
  { a: 'metal', b: 'energy', result: 'electricity' },
  { a: 'organism', b: 'earth', result: 'human' },
  { a: 'electricity', b: 'metal', result: 'computer' },
  { a: 'human', b: 'sword', result: 'knight' },
  { a: 'human', b: 'computer', result: 'code' },
  { a: 'code', b: 'life', result: 'fezcodex' },
  { a: 'human', b: 'energy', result: 'ghost' },
];

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'base', label: 'Base' },
  { id: 'nature', label: 'Nature' },
  { id: 'living', label: 'Living' },
  { id: 'craft', label: 'Craft' },
];

const TOTAL_ITEMS = Object.keys(ITEMS).length;

function ElementGlyph({ id, size = 'md' }) {
  const item = ITEMS[id];
  if (!item) return null;
  const iconPx = size === 'lg' ? 28 : size === 'sm' ? 15 : 21;
  const Icon = item.icon;

  return (
    <span
      className={`alc-icon-wrap is-${size} alc-tone-${id}`}
      aria-hidden="true"
    >
      {item.isCustomCrest ? (
        <span className="alc-fez-crest">
          <Icon />
        </span>
      ) : (
        <Icon size={iconPx} weight="bold" />
      )}
    </span>
  );
}

const AlchemyLabPage = () => {
  const [discovered, setDiscovered] = usePersistentState(
    'alchemy-discovered',
    BASE_ELEMENTS,
  );
  const [recipeLog, setRecipeLog] = usePersistentState(
    'alchemy-recipe-log',
    [],
  );
  const [slot1, setSlot1] = useState(null);
  const [slot2, setSlot2] = useState(null);
  const [lastResult, setLastResult] = useState(null); // { status: 'success' | 'fail', id?: string, isNew?: boolean }
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [autoCombine, setAutoCombine] = useState(false);
  const [activeHint, setActiveHint] = useState(null);
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const clearTimerRef = useRef(null);
  const { addToast } = useToast();

  // Filter valid discovered IDs in case storage ever holds an unknown key
  const safeDiscovered = useMemo(
    () => discovered.filter((id) => Boolean(ITEMS[id])),
    [discovered],
  );

  const isMaster = safeDiscovered.length === TOTAL_ITEMS;
  const progressPct = Math.round((safeDiscovered.length / TOTAL_ITEMS) * 100);

  const clearOutcomeTimer = useCallback(() => {
    if (clearTimerRef.current) {
      clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearOutcomeTimer(), [clearOutcomeTimer]);

  const runCombine = useCallback(
    (first, second) => {
      if (!first || !second) return;
      clearOutcomeTimer();

      const recipe = RECIPES.find(
        (r) =>
          (r.a === first && r.b === second) ||
          (r.a === second && r.b === first),
      );

      if (recipe) {
        const resultId = recipe.result;
        const isNew = !safeDiscovered.includes(resultId);
        setLastResult({ status: 'success', id: resultId, isNew });
        setActiveHint(null);

        if (isNew) {
          setDiscovered((prev) =>
            prev.includes(resultId) ? prev : [...prev, resultId],
          );
          addToast({
            title: 'New discovery',
            message: `Created ${ITEMS[resultId].name} from ${ITEMS[first].name} + ${ITEMS[second].name}.`,
            duration: 3000,
          });
        }

        setRecipeLog((prev) => {
          const entry = {
            key: `${first}-${second}-${Date.now()}`,
            a: first,
            b: second,
            result: resultId,
            isNew,
          };
          // Keep newest 24 attempts, deduplicating immediate repeats
          const filtered = prev.filter(
            (item) =>
              !(
                item.result === resultId &&
                ((item.a === first && item.b === second) ||
                  (item.a === second && item.b === first))
              ),
          );
          return [entry, ...filtered].slice(0, 24);
        });
      } else {
        setLastResult({ status: 'fail' });
      }

      clearTimerRef.current = setTimeout(() => {
        setSlot1(null);
        setSlot2(null);
        setLastResult(null);
      }, 2200);
    },
    [clearOutcomeTimer, safeDiscovered, setDiscovered, setRecipeLog, addToast],
  );

  const combine = useCallback(() => {
    runCombine(slot1, slot2);
  }, [runCombine, slot1, slot2]);

  const handleItemClick = useCallback(
    (id) => {
      clearOutcomeTimer();
      if (lastResult) {
        setLastResult(null);
        setSlot1(id);
        setSlot2(null);
        return;
      }

      if (!slot1) {
        setSlot1(id);
      } else if (!slot2) {
        setSlot2(id);
        if (autoCombine) {
          runCombine(slot1, id);
        }
      } else {
        // Replace slot 2 so rapid experimenting feels fluid
        setSlot2(id);
        if (autoCombine) {
          runCombine(slot1, id);
        }
      }
    },
    [clearOutcomeTimer, lastResult, slot1, slot2, autoCombine, runCombine],
  );

  const handleClearSlots = useCallback(() => {
    clearOutcomeTimer();
    setSlot1(null);
    setSlot2(null);
    setLastResult(null);
  }, [clearOutcomeTimer]);

  const handleLoadResult = useCallback(
    (id) => {
      clearOutcomeTimer();
      setSlot1(id);
      setSlot2(null);
      setLastResult(null);
    },
    [clearOutcomeTimer],
  );

  const handleHint = useCallback(() => {
    const undiscoveredRecipes = RECIPES.filter(
      (r) =>
        !safeDiscovered.includes(r.result) &&
        safeDiscovered.includes(r.a) &&
        safeDiscovered.includes(r.b),
    );
    if (undiscoveredRecipes.length === 0) {
      setActiveHint(null);
      return;
    }
    const pick =
      undiscoveredRecipes[
        Math.floor(Math.random() * undiscoveredRecipes.length)
      ];
    setActiveHint({
      a: pick.a,
      b: pick.b,
      result: pick.result,
    });
  }, [safeDiscovered]);

  // Keyboard shortcuts: Enter combines when both slots are ready, Escape clears.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (isResetDialogOpen) {
        if (e.key === 'Escape') setIsResetDialogOpen(false);
        return;
      }
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'Enter' && slot1 && slot2 && !lastResult) {
        e.preventDefault();
        combine();
      } else if (e.key === 'Escape' && (slot1 || slot2 || lastResult)) {
        e.preventDefault();
        handleClearSlots();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isResetDialogOpen, slot1, slot2, lastResult, combine, handleClearSlots]);

  const filteredDiscovered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return safeDiscovered.filter((id) => {
      const item = ITEMS[id];
      if (!item) return false;
      if (category !== 'all' && item.category !== category) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [safeDiscovered, searchQuery, category]);

  const handleConfirmReset = () => {
    clearOutcomeTimer();
    setDiscovered(BASE_ELEMENTS);
    setRecipeLog([]);
    setSlot1(null);
    setSlot2(null);
    setLastResult(null);
    setActiveHint(null);
    setSearchQuery('');
    setCategory('all');
    setIsResetDialogOpen(false);
    addToast({
      title: 'Lab reset',
      message: 'Cleared back to the 4 base elements.',
      type: 'info',
    });
  };

  return (
    <StudioSurface>
      <Seo
        title="Alchemy Lab | Fezcodex"
        description="Combine base elements to discover the secrets of the digital universe in this atmospheric alchemy game."
        keywords={['alchemy', 'game', 'crafting', 'elements', 'fezcodex']}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">GAMES · ALCHEMY</p>
            <h1 className="std-title">Alchemy lab</h1>
            <p className="std-intro">
              Start with four base elements and combine pairs on the workbench
              to uncover every creation—all the way to the Fezcodex itself.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleHint}
              disabled={isMaster}
            >
              <LightbulbIcon weight="bold" size={16} aria-hidden="true" />
              Hint
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => setIsResetDialogOpen(true)}
              disabled={safeDiscovered.length === BASE_ELEMENTS.length}
            >
              <ArrowCounterClockwiseIcon
                weight="bold"
                size={16}
                aria-hidden="true"
              />
              Reset lab
            </button>
          </div>
        </header>

        <div className="sapp-grid">
          <div className="sapp-stack">
            {/* Workbench Stage */}
            <section
              className="sapp-stage std-flow alc-stage"
              aria-labelledby="alc-workbench-title"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="alc-workbench-title" className="sapp-sr">
                Workbench
              </h2>

              <div className="alc-stage-top">
                <span
                  className={`alc-stage-badge${isMaster ? ' is-master' : ''}`}
                >
                  {isMaster ? (
                    <>
                      <CheckCircleIcon
                        weight="fill"
                        size={16}
                        aria-hidden="true"
                      />
                      All {TOTAL_ITEMS} elements discovered
                    </>
                  ) : (
                    <>
                      <FlaskIcon weight="bold" size={15} aria-hidden="true" />
                      Workbench · {safeDiscovered.length} of {TOTAL_ITEMS}
                    </>
                  )}
                </span>

                <button
                  type="button"
                  className="sapp-pill"
                  aria-pressed={autoCombine}
                  onClick={() => setAutoCombine((v) => !v)}
                >
                  <SparkleIcon weight="bold" size={14} aria-hidden="true" />
                  Auto-combine {autoCombine ? 'on' : 'off'}
                </button>
              </div>

              <div className="alc-bench">
                <button
                  type="button"
                  className={`alc-slot${slot1 ? ' is-filled' : ''}`}
                  onClick={() => {
                    clearOutcomeTimer();
                    setSlot1(null);
                    setLastResult(null);
                  }}
                  aria-label={
                    slot1
                      ? `Remove ${ITEMS[slot1].name} from first slot`
                      : 'First ingredient slot, empty'
                  }
                >
                  {slot1 ? (
                    <>
                      <span className="alc-slot-clear" aria-hidden="true">
                        <XIcon weight="bold" size={12} />
                      </span>
                      <ElementGlyph id={slot1} size="lg" />
                      <span className="alc-slot-name">{ITEMS[slot1].name}</span>
                    </>
                  ) : (
                    <>
                      <PlusIcon
                        size={22}
                        weight="bold"
                        style={{ color: 'var(--std-muted)' }}
                        aria-hidden="true"
                      />
                      <span className="alc-slot-empty-label">First item</span>
                    </>
                  )}
                </button>

                <span className="alc-plus" aria-hidden="true">
                  <PlusIcon size={20} weight="bold" />
                </span>

                <button
                  type="button"
                  className={`alc-slot${slot2 ? ' is-filled' : ''}`}
                  onClick={() => {
                    clearOutcomeTimer();
                    setSlot2(null);
                    setLastResult(null);
                  }}
                  aria-label={
                    slot2
                      ? `Remove ${ITEMS[slot2].name} from second slot`
                      : 'Second ingredient slot, empty'
                  }
                >
                  {slot2 ? (
                    <>
                      <span className="alc-slot-clear" aria-hidden="true">
                        <XIcon weight="bold" size={12} />
                      </span>
                      <ElementGlyph id={slot2} size="lg" />
                      <span className="alc-slot-name">{ITEMS[slot2].name}</span>
                    </>
                  ) : (
                    <>
                      <PlusIcon
                        size={22}
                        weight="bold"
                        style={{ color: 'var(--std-muted)' }}
                        aria-hidden="true"
                      />
                      <span className="alc-slot-empty-label">Second item</span>
                    </>
                  )}
                </button>
              </div>

              <div className="alc-outcome" aria-live="polite">
                {lastResult?.status === 'success' && ITEMS[lastResult.id] ? (
                  <button
                    type="button"
                    className="alc-result-pill"
                    onClick={() => handleLoadResult(lastResult.id)}
                    title="Click to place this element in slot 1"
                  >
                    <ElementGlyph id={lastResult.id} size="md" />
                    <span className="alc-result-meta">
                      <span className="alc-result-eyebrow">
                        {lastResult.isNew
                          ? 'New discovery · Click to use'
                          : 'Known recipe · Click to use'}
                      </span>
                      <span className="alc-result-name">
                        {ITEMS[lastResult.id].name}
                      </span>
                    </span>
                  </button>
                ) : lastResult?.status === 'fail' ? (
                  <div className="alc-fail-pill">
                    No reaction between {slot1 ? ITEMS[slot1]?.name : ''} and{' '}
                    {slot2 ? ITEMS[slot2]?.name : ''}. Try another pair.
                  </div>
                ) : (
                  <div className="alc-actions">
                    <button
                      type="button"
                      className="sapp-btn-main"
                      onClick={combine}
                      disabled={!slot1 || !slot2}
                    >
                      <SparkleIcon weight="fill" size={16} aria-hidden="true" />
                      Combine elements
                    </button>
                    {(slot1 || slot2) && (
                      <button
                        type="button"
                        className="sapp-btn-glass"
                        onClick={handleClearSlots}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                )}
              </div>

              {activeHint && (
                <div className="alc-hint-banner">
                  <span className="alc-hint-text">
                    <LightbulbIcon weight="fill" size={18} aria-hidden="true" />
                    <span>
                      Try combining <strong>{ITEMS[activeHint.a].name}</strong>{' '}
                      with something else to make a new element.
                    </span>
                  </span>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => handleLoadResult(activeHint.a)}
                  >
                    Load {ITEMS[activeHint.a].name}
                  </button>
                </div>
              )}
            </section>

            {/* Discovery Progress */}
            <section
              className="sapp-card alc-progress-card"
              aria-labelledby="alc-progress-title"
            >
              <div className="sapp-card-head">
                <h2 id="alc-progress-title">Discovery progress</h2>
                <span
                  className={`sapp-chip ${isMaster ? 'sapp-chip-sage' : 'sapp-chip-brass'}`}
                >
                  {progressPct}% complete
                </span>
              </div>
              <div
                className="alc-progress-track"
                role="progressbar"
                aria-valuenow={safeDiscovered.length}
                aria-valuemin={0}
                aria-valuemax={TOTAL_ITEMS}
              >
                <div
                  className={`alc-progress-fill${isMaster ? ' is-complete' : ''}`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="alc-progress-meta">
                <span>
                  <strong>{safeDiscovered.length}</strong> of{' '}
                  <strong>{TOTAL_ITEMS}</strong> elements discovered
                </span>
                <span>
                  <strong>{TOTAL_ITEMS - safeDiscovered.length}</strong>{' '}
                  remaining
                </span>
              </div>
            </section>

            {/* Recent Recipe Log */}
            <section className="sapp-card" aria-labelledby="alc-log-title">
              <div className="sapp-card-head">
                <h2 id="alc-log-title">Recent recipes</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  <BookOpenIcon weight="bold" size={14} aria-hidden="true" />
                  {recipeLog.length} logged
                </span>
              </div>

              {recipeLog.length > 0 ? (
                <ol className="alc-log-list">
                  {recipeLog.map((entry) => {
                    if (
                      !ITEMS[entry.a] ||
                      !ITEMS[entry.b] ||
                      !ITEMS[entry.result]
                    ) {
                      return null;
                    }
                    return (
                      <li key={entry.key} className="alc-log-row">
                        <button
                          type="button"
                          className="alc-log-chip"
                          onClick={() => handleItemClick(entry.a)}
                        >
                          <ElementGlyph id={entry.a} size="sm" />
                          {ITEMS[entry.a].name}
                        </button>
                        <span className="alc-log-op">+</span>
                        <button
                          type="button"
                          className="alc-log-chip"
                          onClick={() => handleItemClick(entry.b)}
                        >
                          <ElementGlyph id={entry.b} size="sm" />
                          {ITEMS[entry.b].name}
                        </button>
                        <span className="alc-log-op">=</span>
                        <button
                          type="button"
                          className="alc-log-chip is-result"
                          onClick={() => handleItemClick(entry.result)}
                        >
                          <ElementGlyph id={entry.result} size="sm" />
                          {ITEMS[entry.result].name}
                        </button>
                        {entry.isNew && (
                          <span className="alc-log-new">New</span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="alc-empty">
                  Successful combinations appear here so you can retrace your
                  discoveries or click any ingredient to reuse it.
                </div>
              )}
            </section>
          </div>

          {/* Discovered Elements Sidebar */}
          <aside className="sapp-card" aria-labelledby="alc-inventory-title">
            <div className="sapp-card-head">
              <h2 id="alc-inventory-title">Elements</h2>
              <span className="sapp-chip sapp-chip-sage">
                {filteredDiscovered.length} shown
              </span>
            </div>

            <div className="alc-search-wrap">
              <MagnifyingGlassIcon
                size={17}
                weight="bold"
                className="alc-search-icon"
                aria-hidden="true"
              />
              <input
                type="search"
                className="sapp-input alc-search-input"
                placeholder="Search discovered elements…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search discovered elements"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="alc-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <XIcon size={14} weight="bold" />
                </button>
              )}
            </div>

            <div
              className="alc-filter-row"
              role="group"
              aria-label="Filter elements by category"
            >
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className="sapp-pill"
                  aria-pressed={category === cat.id}
                  onClick={() => setCategory(cat.id)}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {filteredDiscovered.length > 0 ? (
              <div className="alc-inventory-grid">
                {filteredDiscovered.map((id) => {
                  const isSelected = slot1 === id || slot2 === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`alc-item-btn${isSelected ? ' is-selected' : ''}`}
                      onClick={() => handleItemClick(id)}
                    >
                      <ElementGlyph id={id} size="md" />
                      <span className="alc-item-name">{ITEMS[id].name}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="alc-empty">
                No discovered elements match that filter.
              </div>
            )}
          </aside>
        </div>
      </div>

      {isResetDialogOpen && (
        <div
          className="alc-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="alc-reset-title"
          onClick={() => setIsResetDialogOpen(false)}
        >
          <div className="alc-modal" onClick={(e) => e.stopPropagation()}>
            <h2 id="alc-reset-title">Reset your lab?</h2>
            <p>
              This clears your recipe log and returns your inventory to the four
              base elements: Fire, Water, Air, and Earth.
            </p>
            <div className="alc-modal-actions">
              <button
                type="button"
                className="sapp-btn-soft"
                onClick={() => setIsResetDialogOpen(false)}
              >
                Keep progress
              </button>
              <button
                type="button"
                className="sapp-btn-terra"
                onClick={handleConfirmReset}
              >
                Reset lab
              </button>
            </div>
          </div>
        </div>
      )}
    </StudioSurface>
  );
};

export default AlchemyLabPage;

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  RulerIcon,
  ArrowsVerticalIcon,
  ScalesIcon,
  DropIcon,
  CopySimpleIcon,
  CheckIcon,
  TrashIcon,
  GlobeHemisphereWestIcon,
  PlantIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './BananaConverter.css';

// Standard Cavendish banana reference constants.
const BANANA_LENGTH_CM = 18;
const BANANA_WEIGHT_G = 120;
const BANANA_VOLUME_ML = 120;
const BANANA_KCAL = 105;
const BANANA_POTASSIUM_MG = 422;

const DIMENSIONS = [
  {
    id: 'length',
    label: 'Length',
    unitPhrase: 'bananas long',
    baseConstant: BANANA_LENGTH_CM,
    baseUnit: 'cm',
    icon: RulerIcon,
    units: [
      { value: 'cm', label: 'cm', name: 'Centimeters', system: 'metric', toBase: 1 },
      { value: 'm', label: 'm', name: 'Meters', system: 'metric', toBase: 100 },
      { value: 'km', label: 'km', name: 'Kilometers', system: 'metric', toBase: 100000 },
      { value: 'in', label: 'in', name: 'Inches', system: 'imperial', toBase: 2.54 },
      { value: 'ft', label: 'ft', name: 'Feet', system: 'imperial', toBase: 30.48 },
      { value: 'yd', label: 'yd', name: 'Yards', system: 'imperial', toBase: 91.44 },
      { value: 'mi', label: 'mi', name: 'Miles', system: 'imperial', toBase: 160934.4 },
    ],
  },
  {
    id: 'height',
    label: 'Height',
    unitPhrase: 'bananas tall',
    baseConstant: BANANA_LENGTH_CM,
    baseUnit: 'cm',
    icon: ArrowsVerticalIcon,
    units: [
      { value: 'cm', label: 'cm', name: 'Centimeters', system: 'metric', toBase: 1 },
      { value: 'm', label: 'm', name: 'Meters', system: 'metric', toBase: 100 },
      { value: 'in', label: 'in', name: 'Inches', system: 'imperial', toBase: 2.54 },
      { value: 'ft', label: 'ft', name: 'Feet', system: 'imperial', toBase: 30.48 },
      { value: 'stories', label: 'stories', name: 'Floors (~3.3 m)', system: 'imperial', toBase: 330 },
    ],
  },
  {
    id: 'weight',
    label: 'Weight',
    unitPhrase: 'bananas heavy',
    baseConstant: BANANA_WEIGHT_G,
    baseUnit: 'g',
    icon: ScalesIcon,
    units: [
      { value: 'g', label: 'g', name: 'Grams', system: 'metric', toBase: 1 },
      { value: 'kg', label: 'kg', name: 'Kilograms', system: 'metric', toBase: 1000 },
      { value: 't', label: 't', name: 'Metric tons', system: 'metric', toBase: 1000000 },
      { value: 'oz', label: 'oz', name: 'Ounces', system: 'imperial', toBase: 28.3495 },
      { value: 'lb', label: 'lb', name: 'Pounds', system: 'imperial', toBase: 453.592 },
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    unitPhrase: 'bananas of volume',
    baseConstant: BANANA_VOLUME_ML,
    baseUnit: 'ml',
    icon: DropIcon,
    units: [
      { value: 'ml', label: 'ml', name: 'Milliliters', system: 'metric', toBase: 1 },
      { value: 'l', label: 'L', name: 'Liters', system: 'metric', toBase: 1000 },
      { value: 'floz', label: 'fl oz', name: 'Fluid ounces', system: 'imperial', toBase: 29.5735 },
      { value: 'cup', label: 'cup', name: 'US cups', system: 'imperial', toBase: 236.588 },
      { value: 'gal', label: 'gal', name: 'US gallons', system: 'imperial', toBase: 3785.41 },
    ],
  },
];

const LANDMARK_PRESETS = [
  { id: 'person', name: 'Average person', dimension: 'height', value: '175', unit: 'cm', detail: '175 cm' },
  { id: 'giraffe', name: 'Giraffe', dimension: 'height', value: '5.5', unit: 'm', detail: '5.5 m' },
  { id: 'liberty', name: 'Statue of Liberty', dimension: 'height', value: '93', unit: 'm', detail: '93 m' },
  { id: 'eiffel', name: 'Eiffel Tower', dimension: 'height', value: '330', unit: 'm', detail: '330 m' },
  { id: 'burj', name: 'Burj Khalifa', dimension: 'height', value: '828', unit: 'm', detail: '828 m' },
  { id: 'everest', name: 'Mount Everest', dimension: 'height', value: '8849', unit: 'm', detail: '8,849 m' },
  { id: 'whale', name: 'Blue whale', dimension: 'length', value: '30', unit: 'm', detail: '30 m' },
  { id: 'field', name: 'Football field', dimension: 'length', value: '100', unit: 'yd', detail: '100 yd' },
  { id: 'goldengate', name: 'Golden Gate Bridge', dimension: 'length', value: '2737', unit: 'm', detail: '2,737 m' },
  { id: 'marathon', name: 'Marathon race', dimension: 'length', value: '26.2', unit: 'mi', detail: '26.2 mi' },
  { id: 'cat', name: 'House cat', dimension: 'weight', value: '4.5', unit: 'kg', detail: '4.5 kg' },
  { id: 'piano', name: 'Grand piano', dimension: 'weight', value: '350', unit: 'kg', detail: '350 kg' },
  { id: 'elephant', name: 'African elephant', dimension: 'weight', value: '6000', unit: 'kg', detail: '6,000 kg' },
  { id: 'mug', name: 'Coffee mug', dimension: 'volume', value: '12', unit: 'floz', detail: '12 fl oz' },
  { id: 'bathtub', name: 'Bathtub', dimension: 'volume', value: '150', unit: 'l', detail: '150 L' },
  { id: 'pool', name: 'Olympic pool', dimension: 'volume', value: '2500000', unit: 'l', detail: '2.5M L' },
];

const MAX_STACK_ICONS = 24;

function formatBananaNumber(num) {
  if (!Number.isFinite(num)) return '—';
  if (num === 0) return '0';
  if (num < 0.01) return num.toFixed(4);
  if (num < 10) return num.toFixed(2);
  if (num < 1000) {
    return num.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  return num.toLocaleString(undefined, { maximumFractionDigits: 1 });
}

function formatCompactNum(num) {
  if (!Number.isFinite(num)) return '—';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 10_000) return `${(num / 1_000).toFixed(1)}k`;
  return Math.round(num).toLocaleString();
}

function computeVisualStack(bananas) {
  if (!Number.isFinite(bananas) || bananas <= 0) {
    return { scale: 1, fullIcons: 0, partialFrac: 0, overflowCount: 0 };
  }

  let scale = 1;
  while (bananas / scale > MAX_STACK_ICONS && scale < 1_000_000) {
    scale *= 10;
  }

  const scaled = bananas / scale;
  const rawFull = Math.floor(scaled);
  const fullIcons = Math.min(rawFull, MAX_STACK_ICONS);
  const overflowCount = Math.max(0, rawFull - MAX_STACK_ICONS);
  const partialFrac =
    overflowCount === 0 && fullIcons < MAX_STACK_ICONS ? scaled - rawFull : 0;

  return { scale, fullIcons, partialFrac, overflowCount };
}

const BananaConverterPage = () => {
  const { addToast } = useToast();
  const [dimensionId, setDimensionId] = useState('height');
  const [inputValue, setInputValue] = useState('175');
  const [inputUnit, setInputUnit] = useState('cm');
  const [activePresetId, setActivePresetId] = useState('person');
  const [presetFilter, setPresetFilter] = useState('all'); // 'all' | 'matching'
  const [copied, setCopied] = useState(false);

  const copyTimerRef = useRef(null);
  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const dimension = useMemo(
    () => DIMENSIONS.find((d) => d.id === dimensionId) || DIMENSIONS[0],
    [dimensionId],
  );

  const selectedUnit = useMemo(
    () =>
      dimension.units.find((u) => u.value === inputUnit) || dimension.units[0],
    [dimension, inputUnit],
  );

  const parsedValue = useMemo(() => {
    const n = parseFloat(inputValue);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }, [inputValue]);

  const baseValue = useMemo(() => {
    if (parsedValue === null) return null;
    return parsedValue * selectedUnit.toBase;
  }, [parsedValue, selectedUnit]);

  const bananaCount = useMemo(() => {
    if (baseValue === null) return null;
    return baseValue / dimension.baseConstant;
  }, [baseValue, dimension.baseConstant]);

  const stack = useMemo(
    () => computeVisualStack(bananaCount ?? 0),
    [bananaCount],
  );

  const crossEquivs = useMemo(() => {
    if (baseValue === null) return [];
    return dimension.units
      .filter((u) => u.value !== selectedUnit.value)
      .slice(0, 4)
      .map((u) => {
        const converted = baseValue / u.toBase;
        const formatted =
          converted >= 100
            ? converted.toLocaleString(undefined, { maximumFractionDigits: 1 })
            : converted >= 1
              ? converted.toLocaleString(undefined, {
                  maximumFractionDigits: 2,
                })
              : converted.toPrecision(3);
        return { label: u.label, value: formatted };
      });
  }, [baseValue, dimension.units, selectedUnit.value]);

  const visiblePresets = useMemo(() => {
    if (presetFilter === 'matching') {
      return LANDMARK_PRESETS.filter((p) => p.dimension === dimensionId);
    }
    return LANDMARK_PRESETS;
  }, [presetFilter, dimensionId]);

  const metricUnits = dimension.units.filter((u) => u.system === 'metric');
  const imperialUnits = dimension.units.filter((u) => u.system === 'imperial');

  const handleDimensionChange = (nextId) => {
    const nextDim = DIMENSIONS.find((d) => d.id === nextId);
    if (!nextDim) return;
    setDimensionId(nextId);
    setActivePresetId(null);
    if (!nextDim.units.some((u) => u.value === inputUnit)) {
      setInputUnit(nextDim.units[0].value);
    }
  };

  const handlePresetClick = (preset) => {
    setDimensionId(preset.dimension);
    setInputUnit(preset.unit);
    setInputValue(preset.value);
    setActivePresetId(preset.id);
  };

  const handleValueChange = (val) => {
    setInputValue(val);
    setActivePresetId(null);
  };

  const handleUnitChange = (unitVal) => {
    setInputUnit(unitVal);
    setActivePresetId(null);
  };

  const handleReset = () => {
    setInputValue('');
    setActivePresetId(null);
  };

  const resultSentence = useMemo(() => {
    if (bananaCount === null) return '';
    return `${parsedValue} ${selectedUnit.label} = ${formatBananaNumber(bananaCount)} ${dimension.unitPhrase} 🍌`;
  }, [bananaCount, parsedValue, selectedUnit.label, dimension.unitPhrase]);

  const handleCopy = () => {
    if (!resultSentence) return;
    navigator.clipboard.writeText(resultSentence).then(() => {
      setCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
      addToast({
        title: 'Copied',
        message: 'Banana scale result copied to clipboard.',
        duration: 2000,
      });
    });
  };

  const activePreset = LANDMARK_PRESETS.find((p) => p.id === activePresetId);
  const bunches = bananaCount !== null ? bananaCount / 5 : null;
  const totalKcal = bananaCount !== null ? bananaCount * BANANA_KCAL : null;

  return (
    <StudioSurface>
      <Seo
        title="Banana Converter | Fezcodex"
        description="Convert metric and imperial lengths, heights, weights, and volumes into standard bananas with a visual stack counter and landmark presets."
        keywords={[
          'Fezcodex',
          'banana for scale',
          'converter',
          'fun',
          'measurement',
        ]}
      />
      <div className="std-page sapp ban">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">FUN · UNIVERSAL SCALE</p>
            <h1 className="std-title">Banana converter</h1>
            <p className="std-intro">
              Translate metric and imperial lengths, heights, weights, and
              volumes into the internet’s favorite unit of measure: the standard
              Cavendish banana.
            </p>
          </div>
          <div className="sapp-head-actions">
            <div className="sapp-tabs" role="group" aria-label="Measurement dimension">
              {DIMENSIONS.map((dim) => {
                const Icon = dim.icon;
                return (
                  <button
                    key={dim.id}
                    type="button"
                    className="sapp-tab"
                    aria-pressed={dimensionId === dim.id}
                    onClick={() => handleDimensionChange(dim.id)}
                  >
                    <Icon weight="bold" size={15} aria-hidden="true" />
                    {dim.label}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        <div className="sapp-grid">
          {/* Left column: Result Stage + Input & Units */}
          <div className="sapp-stack">
            <section
              className="sapp-stage std-flow ban-stage"
              aria-labelledby="ban-stage-title"
            >
              <StudioFlow />
              <StudioShapes />

              <div className="ban-stage-top">
                <h2 id="ban-stage-title" className="sapp-sr">
                  Banana conversion result
                </h2>
                <span className="sapp-chip sapp-chip-brass">
                  <PlantIcon weight="fill" size={14} aria-hidden="true" />
                  {activePreset
                    ? `Preset · ${activePreset.name}`
                    : `${dimension.label} in bananas`}
                </span>
                {parsedValue !== null && (
                  <span className="sapp-chip sapp-chip-neutral">
                    {parsedValue.toLocaleString()} {selectedUnit.label}
                  </span>
                )}
              </div>

              <div className="ban-readout" aria-live="polite" aria-atomic="true">
                <div className="ban-number-row">
                  <p className="ban-number">
                    {bananaCount !== null ? formatBananaNumber(bananaCount) : '—'}
                  </p>
                  <span className="ban-unit-label">{dimension.unitPhrase}</span>
                </div>
                <p className="ban-subtitle">
                  {bananaCount !== null
                    ? `About ${formatCompactNum(bunches)} bunches of 5 · ~${formatCompactNum(totalKcal)} kcal of bananas`
                    : 'Enter a measurement or pick a landmark preset to see the banana scale.'}
                </p>
              </div>

              {/* Visual Banana Stack Counter */}
              <div className="ban-stack-box">
                <div className="ban-stack-head">
                  <span className="ban-stack-title">Visual banana stack</span>
                  <span className="sapp-chip sapp-chip-sage">
                    {stack.scale === 1
                      ? '1 icon = 1 banana'
                      : `1 icon = ${stack.scale.toLocaleString()} bananas`}
                  </span>
                </div>

                {bananaCount !== null && bananaCount > 0 ? (
                  <>
                    <div
                      className="ban-stack-grid"
                      aria-label={`Visual representation of ${formatBananaNumber(bananaCount)} bananas`}
                    >
                      {Array.from({ length: stack.fullIcons }, (_, i) => (
                        <span key={i} className="ban-token" aria-hidden="true">
                          🍌
                        </span>
                      ))}
                      {stack.partialFrac > 0.02 && (
                        <span
                          className="ban-token is-partial"
                          title={`${Math.round(stack.partialFrac * 100)}% of ${stack.scale === 1 ? 'a banana' : `${stack.scale.toLocaleString()} bananas`}`}
                          aria-hidden="true"
                        >
                          <span
                            className="ban-token-fill"
                            style={{ transform: `scaleX(${stack.partialFrac})` }}
                          />
                          <span className="ban-token-emoji">🍌</span>
                        </span>
                      )}
                      {stack.overflowCount > 0 && (
                        <span className="ban-token-more">
                          +{stack.overflowCount.toLocaleString()} ×{' '}
                          {stack.scale.toLocaleString()}
                        </span>
                      )}
                    </div>

                    <div className="ban-meter-wrap">
                      <div className="ban-meter-track" aria-hidden="true">
                        <div
                          className="ban-meter-bar"
                          style={{
                            width: `${Math.min(
                              100,
                              stack.overflowCount > 0
                                ? 100
                                : ((stack.fullIcons + stack.partialFrac) /
                                    MAX_STACK_ICONS) *
                                    100,
                            )}%`,
                          }}
                        />
                      </div>
                      <div className="ban-meter-caption">
                        <span>0</span>
                        <span>
                          {stack.overflowCount > 0
                            ? `${formatBananaNumber(bananaCount)} total`
                            : `${(MAX_STACK_ICONS * stack.scale).toLocaleString()} bananas scale`}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="ban-note">
                    Your banana stack will build here as soon as you enter a
                    positive number.
                  </p>
                )}
              </div>

              <div className="ban-stage-foot">
                <span className="sapp-chip sapp-chip-neutral">
                  1 banana = {dimension.baseConstant} {dimension.baseUnit}
                </span>
                <div className="ban-actions">
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={handleReset}
                    disabled={!inputValue}
                  >
                    <TrashIcon weight="bold" size={16} aria-hidden="true" />
                    Clear
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-main"
                    onClick={handleCopy}
                    disabled={!resultSentence}
                  >
                    {copied ? (
                      <>
                        <CheckIcon weight="bold" size={16} aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <CopySimpleIcon
                          weight="bold"
                          size={16}
                          aria-hidden="true"
                        />
                        Copy result
                      </>
                    )}
                  </button>
                </div>
              </div>
            </section>

            {/* Input & Units Card */}
            <section className="sapp-card" aria-labelledby="ban-input-title">
              <div className="sapp-card-head">
                <h2 id="ban-input-title">Measurement input</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  Metric &amp; Imperial
                </span>
              </div>

              <div className="ban-input-row">
                <div>
                  <label htmlFor="ban-value-input" className="sapp-label">
                    {dimension.label} value ({selectedUnit.name})
                  </label>
                  <input
                    id="ban-value-input"
                    type="number"
                    min="0"
                    step="any"
                    value={inputValue}
                    onChange={(e) => handleValueChange(e.target.value)}
                    placeholder="Enter a number…"
                    className="sapp-input ban-number-input"
                  />
                </div>
              </div>

              <div className="ban-unit-groups">
                <div className="ban-unit-group">
                  <span className="ban-unit-group-label">Metric units</span>
                  <div className="ban-unit-pills" role="group" aria-label="Metric units">
                    {metricUnits.map((u) => (
                      <button
                        key={u.value}
                        type="button"
                        className="ban-unit-btn"
                        aria-pressed={selectedUnit.value === u.value}
                        onClick={() => handleUnitChange(u.value)}
                      >
                        <span>{u.label}</span>
                        <span className="ban-unit-btn-name">{u.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="ban-unit-group">
                  <span className="ban-unit-group-label">Imperial &amp; everyday units</span>
                  <div className="ban-unit-pills" role="group" aria-label="Imperial units">
                    {imperialUnits.map((u) => (
                      <button
                        key={u.value}
                        type="button"
                        className="ban-unit-btn"
                        aria-pressed={selectedUnit.value === u.value}
                        onClick={() => handleUnitChange(u.value)}
                      >
                        <span>{u.label}</span>
                        <span className="ban-unit-btn-name">{u.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {crossEquivs.length > 0 && (
                <div className="ban-equivs" aria-label="Equivalent units">
                  <span>Also equals:</span>
                  {crossEquivs.map((eq) => (
                    <span key={eq.label} className="ban-equiv-item">
                      <strong>{eq.value}</strong> {eq.label}
                    </span>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right column: Landmark Presets & Reference Constants */}
          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="ban-presets-title">
              <div className="sapp-card-head">
                <h2 id="ban-presets-title">Real-world presets</h2>
                <div className="sapp-tabs" role="group" aria-label="Filter presets">
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={presetFilter === 'all'}
                    onClick={() => setPresetFilter('all')}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={presetFilter === 'matching'}
                    onClick={() => setPresetFilter('matching')}
                  >
                    {dimension.label}
                  </button>
                </div>
              </div>

              <p className="ban-note">
                <GlobeHemisphereWestIcon
                  size={15}
                  weight="bold"
                  style={{
                    display: 'inline',
                    verticalAlign: '-2px',
                    marginRight: '6px',
                  }}
                  aria-hidden="true"
                />
                Pick a landmark or everyday object to measure it in bananas right
                away.
              </p>

              <div className="ban-presets-grid">
                {visiblePresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`ban-preset-btn${activePresetId === preset.id ? ' is-active' : ''}`}
                    onClick={() => handlePresetClick(preset)}
                  >
                    <span className="ban-preset-top">
                      <span className="ban-preset-name">{preset.name}</span>
                      <span className="ban-preset-dim">{preset.dimension}</span>
                    </span>
                    <span className="ban-preset-val">{preset.detail}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="ban-ref-title">
              <h2 id="ban-ref-title">Cavendish reference</h2>
              <dl className="sapp-stats">
                <div>
                  <dt>Length / height</dt>
                  <dd>{BANANA_LENGTH_CM} cm</dd>
                </div>
                <div>
                  <dt>Weight</dt>
                  <dd>{BANANA_WEIGHT_G} g</dd>
                </div>
                <div>
                  <dt>Volume</dt>
                  <dd>{BANANA_VOLUME_ML} ml</dd>
                </div>
                <div>
                  <dt>Potassium</dt>
                  <dd>{BANANA_POTASSIUM_MG} mg</dd>
                </div>
              </dl>
              <p className="ban-note">
                Based on a medium peeled Cavendish banana: roughly 7.09 inches
                long, 4.23 ounces heavy, and 4.06 fluid ounces by displacement.
              </p>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default BananaConverterPage;

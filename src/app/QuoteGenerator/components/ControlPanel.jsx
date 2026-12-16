import React, { useState } from 'react';
import {
  TextAlignLeftIcon,
  TextAlignCenterIcon,
  TextAlignRightIcon,
  ShuffleIcon,
} from '@phosphor-icons/react';
import {
  FONT_OPTIONS,
  THEME_PRESETS,
  THEME_STYLE_OPTIONS,
  SAMPLE_QUOTES,
} from '../presets';
import { isModernStyle } from '../modernStyles';

// The side panel, in the Studio app kit: four tabs instead of one long
// column of cards. Looks are shown as tiles painted in their own colours
// and typeface, so you pick by eye rather than by name.

const TABS = [
  { id: 'style', label: 'Style' },
  { id: 'words', label: 'Words' },
  { id: 'type', label: 'Type' },
  { id: 'canvas', label: 'Canvas' },
];

const ALIGN = [
  { v: 'left', Icon: TextAlignLeftIcon },
  { v: 'center', Icon: TextAlignCenterIcon },
  { v: 'right', Icon: TextAlignRightIcon },
];

// The tile background follows the look: flat colour, or its gradient.
const tileBackground = ({ config, modern }) => {
  // Modern looks: their two accents glowing on the base colour.
  if (modern)
    return `radial-gradient(circle at 22% 24%, ${config.gradientColor1} 0, transparent 58%), radial-gradient(circle at 82% 80%, ${config.gradientColor2} 0, transparent 60%), ${config.backgroundColor}`;
  if (config.backgroundType === 'radial')
    return `radial-gradient(circle at 50% 40%, ${config.gradientColor1}, ${config.gradientColor2})`;
  if (config.backgroundType === 'linear')
    return `linear-gradient(135deg, ${config.gradientColor1}, ${config.gradientColor2})`;
  return config.backgroundColor;
};

const Slider = ({ label, value, min, max, step = 1, onChange, unit = '' }) => {
  const shown =
    typeof value === 'number' && !Number.isInteger(value)
      ? value.toFixed(1)
      : value;
  return (
    <label className="qg-slider">
      <span className="qg-slider-head">
        <span>{label}</span>
        <span className="qg-slider-val">
          {shown}
          {unit}
        </span>
      </span>
      <input
        type="range"
        className="sapp-range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </label>
  );
};

const ColorField = ({ label, value, onChange }) => (
  <label className="qg-color">
    <span className="qg-color-meta">
      <span className="qg-color-name">{label}</span>
      <span className="qg-color-hex">{value}</span>
    </span>
    <input
      type="color"
      className="qg-color-input"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </label>
);

const ControlPanel = ({
  state,
  updateState,
  activePreset,
  onPreset,
  onVariation,
}) => {
  const modern = isModernStyle(state.themeType);
  const [tab, setTab] = useState('style');
  const set = (key) => (value) => updateState({ [key]: value });
  const bgType = state.backgroundType || 'solid';

  const nextSample = () => {
    const i = SAMPLE_QUOTES.findIndex((q) => q.text === state.text);
    updateState(SAMPLE_QUOTES[(i + 1) % SAMPLE_QUOTES.length]);
  };

  return (
    <section className="sapp-card qg-panel" aria-label="Quote settings">
      <div className="sapp-tabs qg-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`qg-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`qg-pane-${t.id}`}
            className={`sapp-tab${tab === t.id ? ' is-active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        className="qg-pane"
        role="tabpanel"
        id={`qg-pane-${tab}`}
        aria-labelledby={`qg-tab-${tab}`}
      >
        {tab === 'style' && (
          <>
            <div className="sapp-card-head">
              <h2>Looks</h2>
              <span className="sapp-chip sapp-chip-neutral">
                {THEME_PRESETS.length} looks
              </span>
            </div>
            <div className="qg-looks">
              {[
                ['New', THEME_PRESETS.filter((p) => p.modern)],
                ['Classic', THEME_PRESETS.filter((p) => !p.modern)],
              ].map(([group, presets]) => (
                <React.Fragment key={group}>
                  <p className="qg-looks-group">{group}</p>
                  {presets.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      className="qg-look"
                      aria-pressed={activePreset === preset.name}
                      onClick={() => onPreset(preset)}
                    >
                      <span
                        className="qg-look-swatch"
                        style={{
                          background: tileBackground(preset),
                          color: preset.config.textColor,
                          fontFamily: `'${preset.config.fontFamily}', serif`,
                          fontWeight: preset.config.fontWeight,
                        }}
                        aria-hidden="true"
                      >
                        Aa
                      </span>
                      <span className="qg-look-name">{preset.name}</span>
                    </button>
                  ))}
                </React.Fragment>
              ))}
            </div>
            <label>
              <span className="sapp-label">Decoration</span>
              <select
                className="sapp-select"
                value={state.themeType}
                onChange={(e) => set('themeType')(e.target.value)}
              >
                {[
                  ['New', THEME_STYLE_OPTIONS.filter((o) => o.modern)],
                  ['Classic', THEME_STYLE_OPTIONS.filter((o) => !o.modern)],
                ].map(([group, options]) => (
                  <optgroup key={group} label={group}>
                    {options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            {modern && (
              <button
                type="button"
                className="sapp-btn-soft qg-variation"
                onClick={onVariation}
              >
                <ShuffleIcon weight="bold" aria-hidden="true" /> New variation
              </button>
            )}
          </>
        )}

        {tab === 'words' && (
          <>
            <div className="sapp-card-head">
              <h2>Words</h2>
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={nextSample}
              >
                <ShuffleIcon weight="bold" aria-hidden="true" /> Sample quote
              </button>
            </div>
            <label>
              <span className="sapp-label">Quote</span>
              <textarea
                className="sapp-textarea qg-quote-input"
                value={state.text}
                onChange={(e) => set('text')(e.target.value)}
                placeholder="Type or paste a quote"
                rows={6}
              />
            </label>
            <label>
              <span className="sapp-label">Author</span>
              <input
                type="text"
                className="sapp-input"
                value={state.author}
                onChange={(e) => set('author')(e.target.value)}
                placeholder="Who said it"
              />
            </label>
          </>
        )}

        {tab === 'type' && (
          <>
            <h2>Type</h2>
            <div>
              <span className="sapp-label">Typeface</span>
              <div className="qg-fonts">
                {FONT_OPTIONS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    className="qg-font"
                    aria-pressed={state.fontFamily === f.value}
                    onClick={() => set('fontFamily')(f.value)}
                    style={{ fontFamily: `'${f.value}', serif` }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="sapp-label">Alignment</span>
              <div className="sapp-tabs qg-align">
                {ALIGN.map(({ v, Icon }) => (
                  <button
                    key={v}
                    type="button"
                    className={`sapp-tab${state.textAlign === v ? ' is-active' : ''}`}
                    aria-pressed={state.textAlign === v}
                    aria-label={`Align ${v}`}
                    onClick={() => set('textAlign')(v)}
                  >
                    <Icon size={16} weight="bold" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
            <Slider
              label="Size"
              value={state.fontSize}
              min={12}
              max={128}
              onChange={set('fontSize')}
              unit="px"
            />
            <Slider
              label="Line height"
              value={state.lineHeight}
              min={0.8}
              max={3}
              step={0.1}
              onChange={set('lineHeight')}
            />
            <Slider
              label="Weight"
              value={state.fontWeight}
              min={100}
              max={900}
              step={100}
              onChange={set('fontWeight')}
            />
          </>
        )}

        {tab === 'canvas' && (
          <>
            <h2>Canvas</h2>
            {modern ? (
              <div className="qg-color-grid">
                <ColorField
                  label="Base"
                  value={state.backgroundColor}
                  onChange={set('backgroundColor')}
                />
                <ColorField
                  label="Text"
                  value={state.textColor}
                  onChange={set('textColor')}
                />
                <ColorField
                  label="Accent"
                  value={state.gradientColor1}
                  onChange={set('gradientColor1')}
                />
                <ColorField
                  label="Accent 2"
                  value={state.gradientColor2}
                  onChange={set('gradientColor2')}
                />
              </div>
            ) : (
              <>
                <div>
                  <span className="sapp-label">Background</span>
                  <div className="sapp-tabs qg-bg-type">
                    {[
                      { v: 'solid', label: 'Solid' },
                      { v: 'linear', label: 'Linear' },
                      { v: 'radial', label: 'Radial' },
                    ].map(({ v, label }) => (
                      <button
                        key={v}
                        type="button"
                        className={`sapp-tab${bgType === v ? ' is-active' : ''}`}
                        aria-pressed={bgType === v}
                        onClick={() => set('backgroundType')(v)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="qg-color-grid">
                  {bgType === 'solid' ? (
                    <ColorField
                      label="Background"
                      value={state.backgroundColor}
                      onChange={set('backgroundColor')}
                    />
                  ) : (
                    <>
                      <ColorField
                        label="From"
                        value={state.gradientColor1 || '#ff0000'}
                        onChange={set('gradientColor1')}
                      />
                      <ColorField
                        label="To"
                        value={state.gradientColor2 || '#0000ff'}
                        onChange={set('gradientColor2')}
                      />
                    </>
                  )}
                  <ColorField
                    label="Text"
                    value={state.textColor}
                    onChange={set('textColor')}
                  />
                </div>
                {bgType === 'linear' && (
                  <Slider
                    label="Angle"
                    value={state.gradientAngle ?? 135}
                    min={0}
                    max={360}
                    onChange={set('gradientAngle')}
                    unit="°"
                  />
                )}
              </>
            )}
            <Slider
              label="Padding"
              value={state.padding}
              min={0}
              max={200}
              onChange={set('padding')}
              unit="px"
            />
            <div className="qg-slider-pair">
              <Slider
                label="Width"
                value={state.width}
                min={500}
                max={2000}
                step={10}
                onChange={set('width')}
                unit="px"
              />
              <Slider
                label="Height"
                value={state.height}
                min={500}
                max={2000}
                step={10}
                onChange={set('height')}
                unit="px"
              />
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default ControlPanel;

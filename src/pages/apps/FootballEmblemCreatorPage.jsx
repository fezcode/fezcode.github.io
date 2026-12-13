import React, { useState, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowCounterClockwiseIcon,
  ArrowsLeftRightIcon,
  CheckIcon,
  CopySimpleIcon,
  TrophyIcon,
  StarIcon,
  HeartIcon,
  SkullIcon,
  PawPrintIcon,
  AtomIcon,
  LightningIcon,
  SoccerBallIcon,
  CrownIcon,
  FireIcon,
  SwordIcon,
  AnchorIcon,
  DownloadSimpleIcon,
  FileSvgIcon,
  MagnifyingGlassIcon,
  ShuffleIcon,
  AlienIcon,
  GhostIcon,
  RobotIcon,
  SmileyIcon,
  ShieldIcon,
  GameControllerIcon,
  BasketballIcon,
  BaseballIcon,
  VolleyballIcon,
  FootballIcon,
  TennisBallIcon,
  HockeyIcon,
  BirdIcon,
  CatIcon,
  DogIcon,
  FishIcon,
  BugIcon,
  TreeIcon,
  LeafIcon,
  SunIcon,
  MoonIcon,
  SnowflakeIcon,
  RocketIcon,
  BoatIcon,
  AirplaneIcon,
  CarIcon,
  BicycleIcon,
  PizzaIcon,
  HamburgerIcon,
  CoffeeIcon,
  MusicNoteIcon,
  HeadphonesIcon,
  GlobeHemisphereWestIcon,
  LightbulbIcon,
  InfinityIcon,
  BrainIcon,
  PaletteIcon,
  SlidersHorizontalIcon,
  SquaresFourIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './FootballEmblemCreator.css';

// ---------------------------------------------------------------------------
// Football Emblem Creator — Studio (Daylight) edition.
// Vector shield designer with curated club presets, randomization, color kit
// tools, searchable emblem icons, and clean PNG / SVG export.
// ---------------------------------------------------------------------------

const ICON_ENTRIES = [
  { key: 'soccer', label: 'Soccer Ball', element: <SoccerBallIcon weight="fill" /> },
  { key: 'trophy', label: 'Trophy', element: <TrophyIcon weight="fill" /> },
  { key: 'star', label: 'Star', element: <StarIcon weight="fill" /> },
  { key: 'heart', label: 'Heart', element: <HeartIcon weight="fill" /> },
  { key: 'skull', label: 'Skull', element: <SkullIcon weight="fill" /> },
  { key: 'paw', label: 'Paw Print', element: <PawPrintIcon weight="fill" /> },
  { key: 'atom', label: 'Atom', element: <AtomIcon weight="fill" /> },
  { key: 'lightning', label: 'Lightning', element: <LightningIcon weight="fill" /> },
  { key: 'crown', label: 'Crown', element: <CrownIcon weight="fill" /> },
  { key: 'fire', label: 'Fire', element: <FireIcon weight="fill" /> },
  { key: 'sword', label: 'Sword', element: <SwordIcon weight="fill" /> },
  { key: 'anchor', label: 'Anchor', element: <AnchorIcon weight="fill" /> },
  { key: 'alien', label: 'Alien', element: <AlienIcon weight="fill" /> },
  { key: 'ghost', label: 'Ghost', element: <GhostIcon weight="fill" /> },
  { key: 'robot', label: 'Robot', element: <RobotIcon weight="fill" /> },
  { key: 'smiley', label: 'Smiley', element: <SmileyIcon weight="fill" /> },
  { key: 'shield', label: 'Shield', element: <ShieldIcon weight="fill" /> },
  { key: 'game', label: 'Gamepad', element: <GameControllerIcon weight="fill" /> },
  { key: 'basketball', label: 'Basketball', element: <BasketballIcon weight="fill" /> },
  { key: 'baseball', label: 'Baseball', element: <BaseballIcon weight="fill" /> },
  { key: 'volleyball', label: 'Volleyball', element: <VolleyballIcon weight="fill" /> },
  { key: 'football', label: 'Football', element: <FootballIcon weight="fill" /> },
  { key: 'tennis', label: 'Tennis', element: <TennisBallIcon weight="fill" /> },
  { key: 'hockey', label: 'Hockey', element: <HockeyIcon weight="fill" /> },
  { key: 'bird', label: 'Bird', element: <BirdIcon weight="fill" /> },
  { key: 'cat', label: 'Cat', element: <CatIcon weight="fill" /> },
  { key: 'dog', label: 'Dog', element: <DogIcon weight="fill" /> },
  { key: 'fish', label: 'Fish', element: <FishIcon weight="fill" /> },
  { key: 'bug', label: 'Bug', element: <BugIcon weight="fill" /> },
  { key: 'tree', label: 'Tree', element: <TreeIcon weight="fill" /> },
  { key: 'leaf', label: 'Leaf', element: <LeafIcon weight="fill" /> },
  { key: 'sun', label: 'Sun', element: <SunIcon weight="fill" /> },
  { key: 'moon', label: 'Moon', element: <MoonIcon weight="fill" /> },
  { key: 'snowflake', label: 'Snowflake', element: <SnowflakeIcon weight="fill" /> },
  { key: 'rocket', label: 'Rocket', element: <RocketIcon weight="fill" /> },
  { key: 'boat', label: 'Boat', element: <BoatIcon weight="fill" /> },
  { key: 'airplane', label: 'Airplane', element: <AirplaneIcon weight="fill" /> },
  { key: 'car', label: 'Car', element: <CarIcon weight="fill" /> },
  { key: 'bicycle', label: 'Bicycle', element: <BicycleIcon weight="fill" /> },
  { key: 'pizza', label: 'Pizza', element: <PizzaIcon weight="fill" /> },
  { key: 'hamburger', label: 'Burger', element: <HamburgerIcon weight="fill" /> },
  { key: 'coffee', label: 'Coffee', element: <CoffeeIcon weight="fill" /> },
  { key: 'music', label: 'Music Note', element: <MusicNoteIcon weight="fill" /> },
  { key: 'headphones', label: 'Headphones', element: <HeadphonesIcon weight="fill" /> },
  { key: 'globe', label: 'Globe', element: <GlobeHemisphereWestIcon weight="fill" /> },
  { key: 'lightbulb', label: 'Lightbulb', element: <LightbulbIcon weight="fill" /> },
  { key: 'infinity', label: 'Infinity', element: <InfinityIcon weight="fill" /> },
  { key: 'brain', label: 'Brain', element: <BrainIcon weight="fill" /> },
];

const ICON_MAP = Object.fromEntries(ICON_ENTRIES.map((e) => [e.key, e.element]));

const SHIELD_SHAPES = [
  { value: 'shield1', label: 'Classic' },
  { value: 'shield2', label: 'Roundel' },
  { value: 'shield3', label: 'Diamond' },
  { value: 'shield4', label: 'Crest' },
  { value: 'shield5', label: 'Pennant' },
];

const PATTERN_OPTIONS = [
  { value: 'none', label: 'Solid' },
  { value: 'stripes', label: 'Stripes' },
  { value: 'half', label: 'Half & Half' },
  { value: 'cross', label: 'Cross' },
  { value: 'diagonal', label: 'Sash' },
  { value: 'hoops', label: 'Hoops' },
  { value: 'checkered', label: 'Checkered' },
  { value: 'diamonds', label: 'Diamonds' },
];

const CLUB_PRESETS = [
  {
    id: 'fez',
    name: 'Fez FC',
    teamName: 'FEZ FC',
    foundedYear: '2025',
    primaryColor: '#3f7a5c',
    secondaryColor: '#faf9f6',
    accentColor: '#16130f',
    shieldShape: 'shield1',
    selectedIcon: 'soccer',
    pattern: 'stripes',
    fontSize: 10,
    opacity: 0.5,
    showEstPrefix: true,
  },
  {
    id: 'terracotta',
    name: 'Athletic Roma',
    teamName: 'ATHLETIC ROMA',
    foundedYear: '1908',
    primaryColor: '#c96442',
    secondaryColor: '#f7dfd3',
    accentColor: '#231812',
    shieldShape: 'shield4',
    selectedIcon: 'crown',
    pattern: 'diagonal',
    fontSize: 8,
    opacity: 0.75,
    showEstPrefix: true,
  },
  {
    id: 'royal',
    name: 'Royal Brass',
    teamName: 'ROYAL BRASS',
    foundedYear: '1899',
    primaryColor: '#1e2c4a',
    secondaryColor: '#e3b65b',
    accentColor: '#faf9f6',
    shieldShape: 'shield2',
    selectedIcon: 'trophy',
    pattern: 'diamonds',
    fontSize: 8,
    opacity: 0.45,
    showEstPrefix: true,
  },
  {
    id: 'harbor',
    name: 'Harbor City',
    teamName: 'HARBOR CITY',
    foundedYear: '1924',
    primaryColor: '#25528a',
    secondaryColor: '#ffffff',
    accentColor: '#102138',
    shieldShape: 'shield5',
    selectedIcon: 'anchor',
    pattern: 'hoops',
    fontSize: 8,
    opacity: 0.5,
    showEstPrefix: true,
  },
  {
    id: 'forest',
    name: 'Forest Rovers',
    teamName: 'FOREST ROVERS',
    foundedYear: '1912',
    primaryColor: '#1e4635',
    secondaryColor: '#e3b65b',
    accentColor: '#fffdf8',
    shieldShape: 'shield1',
    selectedIcon: 'leaf',
    pattern: 'half',
    fontSize: 7,
    opacity: 0.35,
    showEstPrefix: true,
  },
  {
    id: 'alpine',
    name: 'Alpine United',
    teamName: 'ALPINE UTD',
    foundedYear: '1956',
    primaryColor: '#9e2a2b',
    secondaryColor: '#ffffff',
    accentColor: '#1b1b1e',
    shieldShape: 'shield3',
    selectedIcon: 'snowflake',
    pattern: 'cross',
    fontSize: 8,
    opacity: 0.75,
    showEstPrefix: false,
  },
];

const KIT_PALETTES = [
  { name: 'Sage & Ink', colors: ['#3f7a5c', '#faf9f6', '#16130f'] },
  { name: 'Terracotta Gold', colors: ['#c96442', '#e3b65b', '#221814'] },
  { name: 'Midnight Brass', colors: ['#1d2b44', '#e3b65b', '#faf9f6'] },
  { name: 'Crimson Cream', colors: ['#9e2a2b', '#faf5eb', '#1c1917'] },
  { name: 'Azure Chalk', colors: ['#2b6cb0', '#ffffff', '#10243d'] },
  { name: 'Ochre Forest', colors: ['#e3b65b', '#234a38', '#16130f'] },
];

const RANDOM_PREFIXES = [
  'REAL',
  'ATHLETIC',
  'SPORTING',
  'ROYAL',
  'HARBOR',
  'VALLEY',
  'METRO',
  'ALPINE',
  'SOLAR',
  'NORTH',
  'RIVER',
  'CROWN',
];

const RANDOM_SUFFIXES = [
  'FC',
  'UNITED',
  'CITY',
  'ROVERS',
  'SC',
  'ALBION',
  'WANDERERS',
  'CLUB',
];

const STAGE_MATS = [
  { id: 'light', label: 'White' },
  { id: 'warm', label: 'Paper' },
  { id: 'pitch', label: 'Pitch' },
  { id: 'dark', label: 'Dark' },
  { id: 'checker', label: 'Grid' },
];

const DEFAULT_PRESET = CLUB_PRESETS[0];

const renderShieldShape = (shape, fill, stroke, strokeWidth = 2) => {
  switch (shape) {
    case 'shield1':
      return (
        <path
          d="M10,10 L90,10 L90,30 C90,70 50,95 50,95 C50,95 10,70 10,30 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      );
    case 'shield2':
      return (
        <circle
          cx="50"
          cy="50"
          r="45"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      );
    case 'shield3':
      return (
        <path
          d="M50,5 L95,50 L50,95 L5,50 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      );
    case 'shield4':
      return (
        <path
          d="M10,10 Q50,0 90,10 L90,40 Q90,80 50,95 Q10,80 10,40 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      );
    case 'shield5':
      return (
        <path
          d="M15,10 L85,10 L85,70 L50,95 L15,70 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      );
    default:
      return null;
  }
};

const FootballEmblemCreatorPage = () => {
  const { addToast } = useToast();
  const svgRef = useRef(null);

  const [teamName, setTeamName] = useState(DEFAULT_PRESET.teamName);
  const [foundedYear, setFoundedYear] = useState(DEFAULT_PRESET.foundedYear);
  const [primaryColor, setPrimaryColor] = useState(DEFAULT_PRESET.primaryColor);
  const [secondaryColor, setSecondaryColor] = useState(
    DEFAULT_PRESET.secondaryColor,
  );
  const [accentColor, setAccentColor] = useState(DEFAULT_PRESET.accentColor);
  const [shieldShape, setShieldShape] = useState(DEFAULT_PRESET.shieldShape);
  const [selectedIcon, setSelectedIcon] = useState(DEFAULT_PRESET.selectedIcon);
  const [pattern, setPattern] = useState(DEFAULT_PRESET.pattern);
  const [fontSize, setFontSize] = useState(DEFAULT_PRESET.fontSize);
  const [showEstPrefix, setShowEstPrefix] = useState(
    DEFAULT_PRESET.showEstPrefix,
  );
  const [opacity, setOpacity] = useState(DEFAULT_PRESET.opacity);

  const [activeTab, setActiveTab] = useState('club');
  const [activePresetId, setActivePresetId] = useState(DEFAULT_PRESET.id);
  const [stageMat, setStageMat] = useState('warm');
  const [iconQuery, setIconQuery] = useState('');
  const [copiedSvg, setCopiedSvg] = useState(false);

  const foundedYearFontSize = 6;

  const filteredIcons = useMemo(() => {
    const q = iconQuery.trim().toLowerCase();
    if (!q) return ICON_ENTRIES;
    return ICON_ENTRIES.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.key.toLowerCase().includes(q),
    );
  }, [iconQuery]);

  const applyPreset = (preset) => {
    setTeamName(preset.teamName);
    setFoundedYear(preset.foundedYear);
    setPrimaryColor(preset.primaryColor);
    setSecondaryColor(preset.secondaryColor);
    setAccentColor(preset.accentColor);
    setShieldShape(preset.shieldShape);
    setSelectedIcon(preset.selectedIcon);
    setPattern(preset.pattern);
    setFontSize(preset.fontSize);
    setOpacity(preset.opacity);
    setShowEstPrefix(preset.showEstPrefix);
    setActivePresetId(preset.id);
  };

  const handleRandomize = () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const prefix = pick(RANDOM_PREFIXES);
    const suffix = pick(RANDOM_SUFFIXES);
    const nextName = `${prefix} ${suffix}`.slice(0, 20);
    const palette = pick(KIT_PALETTES);
    const shape = pick(SHIELD_SHAPES).value;
    const pat = pick(PATTERN_OPTIONS).value;
    const icon = pick(ICON_ENTRIES).key;
    const year = String(1885 + Math.floor(Math.random() * 141));

    setTeamName(nextName);
    setFoundedYear(year);
    setPrimaryColor(palette.colors[0]);
    setSecondaryColor(palette.colors[1]);
    setAccentColor(palette.colors[2]);
    setShieldShape(shape);
    setPattern(pat);
    setSelectedIcon(icon);
    setFontSize(nextName.length > 12 ? 7 : nextName.length > 9 ? 8 : 10);
    setOpacity(pick([0.35, 0.5, 0.75]));
    setShowEstPrefix(Math.random() > 0.25);
    setActivePresetId(null);
  };

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET);
  };

  const getSerializedSvg = () => {
    const svg = svgRef.current;
    if (!svg) return null;
    const clone = svg.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', '1000');
    clone.setAttribute('height', '1000');
    return new XMLSerializer().serializeToString(clone);
  };

  const fileBaseName = (teamName.trim() || 'club')
    .replace(/[^a-z0-9]+/gi, '_')
    .replace(/^_|_$/g, '')
    .toLowerCase();

  const handleDownloadPng = () => {
    const svgData = getSerializedSvg();
    if (!svgData) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    const svgSize = 1000;
    canvas.width = svgSize;
    canvas.height = svgSize;

    img.onload = () => {
      ctx.clearRect(0, 0, svgSize, svgSize);
      ctx.drawImage(img, 0, 0, svgSize, svgSize);
      const pngFile = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = `${fileBaseName}_emblem.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
      addToast({
        title: 'PNG exported',
        message: `Saved ${fileBaseName}_emblem.png (1000 × 1000).`,
        type: 'success',
      });
    };

    img.src =
      'data:image/svg+xml;base64,' +
      btoa(unescape(encodeURIComponent(svgData)));
  };

  const handleDownloadSvg = () => {
    const svgData = getSerializedSvg();
    if (!svgData) return;

    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `${fileBaseName}_emblem.svg`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
    addToast({
      title: 'SVG exported',
      message: `Saved ${fileBaseName}_emblem.svg.`,
      type: 'success',
    });
  };

  const handleCopySvg = () => {
    const svgData = getSerializedSvg();
    if (!svgData || !navigator.clipboard) return;
    navigator.clipboard.writeText(svgData).then(() => {
      setCopiedSvg(true);
      setTimeout(() => setCopiedSvg(false), 1800);
      addToast({
        title: 'SVG copied',
        message: 'Vector markup copied to your clipboard.',
        type: 'success',
      });
    });
  };

  const renderPattern = () => (
    <>
      <defs>
        <clipPath id="shieldClip">
          {renderShieldShape(shieldShape, primaryColor, 'none', 0)}
        </clipPath>
      </defs>
      <g clipPath="url(#shieldClip)">
        {pattern === 'stripes' && (
          <>
            <rect
              x="30"
              y="0"
              width="10"
              height="100"
              fill={secondaryColor}
              opacity={opacity}
            />
            <rect
              x="60"
              y="0"
              width="10"
              height="100"
              fill={secondaryColor}
              opacity={opacity}
            />
          </>
        )}
        {pattern === 'half' && (
          <rect
            x="50"
            y="0"
            width="50"
            height="100"
            fill={secondaryColor}
            opacity={opacity}
          />
        )}
        {pattern === 'cross' && (
          <>
            <rect
              x="40"
              y="0"
              width="20"
              height="100"
              fill={secondaryColor}
              opacity={opacity}
            />
            <rect
              x="0"
              y="40"
              width="100"
              height="20"
              fill={secondaryColor}
              opacity={opacity}
            />
          </>
        )}
        {pattern === 'diagonal' && (
          <path
            d="M0,0 L100,100 L100,80 L20,0 Z"
            fill={secondaryColor}
            opacity={opacity}
          />
        )}
        {pattern === 'hoops' && (
          <>
            {[20, 40, 60, 80].map((y) => (
              <rect
                key={y}
                x="0"
                y={y}
                width="100"
                height="10"
                fill={secondaryColor}
                opacity={opacity}
              />
            ))}
          </>
        )}
        {pattern === 'checkered' && (
          <>
            {[0, 40, 80].map((x) =>
              [0, 40, 80].map((y) => (
                <rect
                  key={`${x}-${y}`}
                  x={x}
                  y={y}
                  width="20"
                  height="20"
                  fill={secondaryColor}
                  opacity={opacity}
                />
              )),
            )}
            {[20, 60].map((x) =>
              [20, 60].map((y) => (
                <rect
                  key={`${x}-${y}`}
                  x={x}
                  y={y}
                  width="20"
                  height="20"
                  fill={secondaryColor}
                  opacity={opacity}
                />
              )),
            )}
          </>
        )}
        {pattern === 'diamonds' && (
          <>
            <path
              d="M50,0 L100,50 L50,100 L0,50 Z"
              fill={secondaryColor}
              opacity={Math.min(1, Number(opacity) * 0.65)}
            />
            <path
              d="M50,25 L75,50 L50,75 L25,50 Z"
              fill={secondaryColor}
              opacity={Math.min(1, Number(opacity) * 0.65)}
            />
          </>
        )}
      </g>
    </>
  );

  return (
    <StudioSurface>
      <Seo
        title="Emblem Creator | Fezcodex"
        description="Design custom football team emblems with vector shields, classic kit patterns, icons, and crisp PNG or SVG export."
        keywords={[
          'football',
          'emblem',
          'crest',
          'logo',
          'creator',
          'generator',
          'soccer',
          'svg',
        ]}
      />

      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DESIGN · CLUB IDENTITY</p>
            <h1 className="std-title">Football emblem creator</h1>
            <p className="std-intro">
              Build a custom club crest with classic shields, kit patterns,
              icons, and colors. Export crisp 1000px PNG or scalable SVG files.
            </p>
          </div>

          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleRandomize}
            >
              <ShuffleIcon weight="bold" size={16} aria-hidden="true" />
              Randomize
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={handleDownloadPng}
            >
              <DownloadSimpleIcon weight="bold" size={17} aria-hidden="true" />
              Export PNG
            </button>
          </div>
        </header>

        {/* Quick Club Presets Bar */}
        <section className="sapp-bar" aria-label="Quick club presets">
          <div className="fec-presets">
            <span className="fec-presets-label">Club presets</span>
            {CLUB_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`fec-preset-btn${activePresetId === preset.id ? ' is-active' : ''}`}
                onClick={() => applyPreset(preset)}
              >
                <span className="fec-swatch-duo" aria-hidden="true">
                  <span
                    className="fec-swatch-dot"
                    style={{ background: preset.primaryColor }}
                  />
                  <span
                    className="fec-swatch-dot"
                    style={{ background: preset.secondaryColor }}
                  />
                </span>
                {preset.name}
              </button>
            ))}
          </div>
        </section>

        <div className="fec-layout">
          {/* Left Column: Controls */}
          <div className="sapp-stack">
            <section className="sapp-card" aria-label="Emblem customization">
              <div className="sapp-card-head">
                <div
                  className="sapp-tabs"
                  role="tablist"
                  aria-label="Editor sections"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'club'}
                    className={`sapp-tab${activeTab === 'club' ? ' is-active' : ''}`}
                    onClick={() => setActiveTab('club')}
                  >
                    <SlidersHorizontalIcon
                      weight="bold"
                      size={15}
                      aria-hidden="true"
                    />
                    Club & Shape
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'colors'}
                    className={`sapp-tab${activeTab === 'colors' ? ' is-active' : ''}`}
                    onClick={() => setActiveTab('colors')}
                  >
                    <PaletteIcon weight="bold" size={15} aria-hidden="true" />
                    Colors
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'icons'}
                    className={`sapp-tab${activeTab === 'icons' ? ' is-active' : ''}`}
                    onClick={() => setActiveTab('icons')}
                  >
                    <SquaresFourIcon
                      weight="bold"
                      size={15}
                      aria-hidden="true"
                    />
                    Icons
                  </button>
                </div>

                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleReset}
                  title="Reset to default emblem"
                >
                  <ArrowCounterClockwiseIcon
                    weight="bold"
                    size={14}
                    aria-hidden="true"
                  />
                  Reset
                </button>
              </div>

              {activeTab === 'club' && (
                <div className="sapp-stack">
                  <div className="fec-field-grid">
                    <div>
                      <label htmlFor="fec-team-name" className="sapp-label">
                        Club name
                      </label>
                      <input
                        id="fec-team-name"
                        type="text"
                        className="sapp-input"
                        value={teamName}
                        onChange={(e) => {
                          setTeamName(e.target.value);
                          setActivePresetId(null);
                        }}
                        maxLength={20}
                        placeholder="FEZ FC"
                      />
                    </div>
                    <div>
                      <label htmlFor="fec-founded-year" className="sapp-label">
                        Founded year
                      </label>
                      <input
                        id="fec-founded-year"
                        type="text"
                        className="sapp-input is-mono"
                        value={foundedYear}
                        onChange={(e) => {
                          setFoundedYear(e.target.value);
                          setActivePresetId(null);
                        }}
                        maxLength={4}
                        placeholder="2025"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    className="sapp-toggle"
                    aria-pressed={showEstPrefix}
                    onClick={() => {
                      setShowEstPrefix((prev) => !prev);
                      setActivePresetId(null);
                    }}
                  >
                    <span>Show &ldquo;EST.&rdquo; prefix before year</span>
                    <span className="sapp-switch" aria-hidden="true" />
                  </button>

                  <div>
                    <span className="sapp-label">Shield shape</span>
                    <div className="fec-shape-grid">
                      {SHIELD_SHAPES.map((shape) => (
                        <button
                          key={shape.value}
                          type="button"
                          className={`fec-shape-btn${shieldShape === shape.value ? ' is-active' : ''}`}
                          onClick={() => {
                            setShieldShape(shape.value);
                            setActivePresetId(null);
                          }}
                        >
                          <svg viewBox="0 0 100 100" aria-hidden="true">
                            {renderShieldShape(
                              shape.value,
                              'currentColor',
                              'none',
                              0,
                            )}
                          </svg>
                          <span>{shape.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="sapp-label">Kit pattern</span>
                    <div className="fec-pattern-grid">
                      {PATTERN_OPTIONS.map((pat) => (
                        <button
                          key={pat.value}
                          type="button"
                          className={`sapp-pill${pattern === pat.value ? ' is-active' : ''}`}
                          aria-pressed={pattern === pat.value}
                          onClick={() => {
                            setPattern(pat.value);
                            setActivePresetId(null);
                          }}
                        >
                          {pat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="fec-slider-row">
                    <div className="fec-slider-head">
                      <label htmlFor="fec-font-size" className="sapp-label">
                        Title size
                      </label>
                      <span className="fec-slider-val">{fontSize} pt</span>
                    </div>
                    <input
                      id="fec-font-size"
                      type="range"
                      min="6"
                      max="12"
                      step="1"
                      value={fontSize}
                      onChange={(e) => {
                        setFontSize(Number(e.target.value));
                        setActivePresetId(null);
                      }}
                      className="sapp-range"
                    />
                  </div>

                  <div className="fec-slider-row">
                    <div className="fec-slider-head">
                      <label htmlFor="fec-pattern-opacity" className="sapp-label">
                        Pattern opacity
                      </label>
                      <span className="fec-slider-val">
                        {Math.round(Number(opacity) * 100)}%
                      </span>
                    </div>
                    <input
                      id="fec-pattern-opacity"
                      type="range"
                      min="0.1"
                      max="1"
                      step="0.05"
                      value={opacity}
                      onChange={(e) => {
                        setOpacity(Number(e.target.value));
                        setActivePresetId(null);
                      }}
                      className="sapp-range"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'colors' && (
                <div className="sapp-stack">
                  <div className="fec-color-grid">
                    {[
                      {
                        id: 'fec-primary-color',
                        label: 'Primary',
                        val: primaryColor,
                        set: setPrimaryColor,
                      },
                      {
                        id: 'fec-secondary-color',
                        label: 'Pattern',
                        val: secondaryColor,
                        set: setSecondaryColor,
                      },
                      {
                        id: 'fec-accent-color',
                        label: 'Ink & Trim',
                        val: accentColor,
                        set: setAccentColor,
                      },
                    ].map((c) => (
                      <div key={c.id} className="fec-color-card">
                        <div className="fec-color-top">
                          <label htmlFor={c.id} className="fec-color-name">
                            {c.label}
                          </label>
                          <span className="fec-color-hex">{c.val}</span>
                        </div>
                        <input
                          id={c.id}
                          type="color"
                          value={c.val}
                          onChange={(e) => {
                            c.set(e.target.value);
                            setActivePresetId(null);
                          }}
                          className="fec-color-input"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="fec-swap-row">
                    <button
                      type="button"
                      className="sapp-btn-sm"
                      onClick={() => {
                        setPrimaryColor(secondaryColor);
                        setSecondaryColor(primaryColor);
                        setActivePresetId(null);
                      }}
                    >
                      <ArrowsLeftRightIcon
                        weight="bold"
                        size={14}
                        aria-hidden="true"
                      />
                      Swap primary &amp; pattern
                    </button>
                    <button
                      type="button"
                      className="sapp-btn-sm"
                      onClick={() => {
                        setPrimaryColor(accentColor);
                        setAccentColor(primaryColor);
                        setActivePresetId(null);
                      }}
                    >
                      <ArrowsLeftRightIcon
                        weight="bold"
                        size={14}
                        aria-hidden="true"
                      />
                      Swap primary &amp; ink
                    </button>
                  </div>

                  <div>
                    <span className="sapp-label">Quick kit palettes</span>
                    <div className="fec-palette-grid">
                      {KIT_PALETTES.map((pal) => (
                        <button
                          key={pal.name}
                          type="button"
                          className="fec-palette-btn"
                          onClick={() => {
                            setPrimaryColor(pal.colors[0]);
                            setSecondaryColor(pal.colors[1]);
                            setAccentColor(pal.colors[2]);
                            setActivePresetId(null);
                          }}
                        >
                          <span>{pal.name}</span>
                          <span
                            className="fec-palette-swatches"
                            aria-hidden="true"
                          >
                            {pal.colors.map((hex, i) => (
                              <span key={i} style={{ background: hex }} />
                            ))}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'icons' && (
                <div className="sapp-stack">
                  <div className="fec-icon-search">
                    <MagnifyingGlassIcon
                      weight="bold"
                      size={16}
                      className="fec-icon-search-ico"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      className="sapp-input"
                      value={iconQuery}
                      onChange={(e) => setIconQuery(e.target.value)}
                      placeholder="Filter 48 crest icons..."
                      aria-label="Filter crest icons"
                    />
                  </div>

                  {filteredIcons.length > 0 ? (
                    <div className="fec-icon-grid">
                      {filteredIcons.map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          title={item.label}
                          aria-label={item.label}
                          aria-pressed={selectedIcon === item.key}
                          className={`fec-icon-btn${selectedIcon === item.key ? ' is-active' : ''}`}
                          onClick={() => {
                            setSelectedIcon(item.key);
                            setActivePresetId(null);
                          }}
                        >
                          {React.cloneElement(item.element, { size: 20 })}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="fec-empty">
                      No icons match &ldquo;{iconQuery}&rdquo;. Try another
                      keyword.
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Live Crest Stage */}
          <section
            className="sapp-stage std-flow fec-stage"
            aria-labelledby="fec-stage-title"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="fec-stage-title" className="sapp-sr">
              Emblem preview
            </h2>

            <div className="fec-stage-top">
              <div className="fec-stage-badge">
                <span>{teamName.trim() || 'Untitled Club'}</span>
                {foundedYear && (
                  <span className="fec-stage-badge-muted">
                    · {showEstPrefix ? `Est. ${foundedYear}` : foundedYear}
                  </span>
                )}
              </div>

              <div
                className="fec-mat-picker"
                role="group"
                aria-label="Preview backdrop"
              >
                {STAGE_MATS.map((mat) => (
                  <button
                    key={mat.id}
                    type="button"
                    className={`fec-mat-btn${stageMat === mat.id ? ' is-active' : ''}`}
                    onClick={() => setStageMat(mat.id)}
                  >
                    {mat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={`fec-preview-mat mat-${stageMat}`}>
              <svg
                ref={svgRef}
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 100 100"
                className="fec-svg"
                role="img"
                aria-label={`${teamName || 'Club'} emblem preview`}
              >
                {renderShieldShape(shieldShape, primaryColor, accentColor, 2)}
                {renderPattern()}

                <text
                  x="50"
                  y="25"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fontWeight="900"
                  fontSize={fontSize}
                  letterSpacing="-0.3"
                  textAnchor="middle"
                  fill={accentColor}
                >
                  {teamName.toUpperCase()}
                </text>

                <g transform="translate(30, 35)">
                  {React.cloneElement(ICON_MAP[selectedIcon], {
                    size: 40,
                    color: accentColor,
                    weight: 'fill',
                  })}
                </g>

                <text
                  x="50"
                  y="85"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fontSize={foundedYearFontSize}
                  textAnchor="middle"
                  fill={accentColor}
                  fontWeight="bold"
                >
                  {showEstPrefix && foundedYear
                    ? `EST. ${foundedYear.toUpperCase()}`
                    : foundedYear.toUpperCase()}
                </text>
              </svg>
            </div>

            <div className="fec-stage-actions">
              <button
                type="button"
                className="sapp-btn-main"
                onClick={handleDownloadPng}
              >
                <DownloadSimpleIcon
                  weight="bold"
                  size={17}
                  aria-hidden="true"
                />
                Download PNG
              </button>

              <button
                type="button"
                className="sapp-btn-glass"
                onClick={handleDownloadSvg}
              >
                <FileSvgIcon weight="bold" size={17} aria-hidden="true" />
                Download SVG
              </button>

              <button
                type="button"
                className="sapp-btn-glass"
                onClick={handleCopySvg}
              >
                {copiedSvg ? (
                  <>
                    <CheckIcon weight="bold" size={16} aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <CopySimpleIcon weight="bold" size={16} aria-hidden="true" />
                    Copy SVG
                  </>
                )}
              </button>
            </div>

            <p className="fec-stage-meta">
              Vector SVG source · PNG exports with transparent background at
              1000 × 1000 px
            </p>
          </section>
        </div>
      </div>
    </StudioSurface>
  );
};

export default FootballEmblemCreatorPage;

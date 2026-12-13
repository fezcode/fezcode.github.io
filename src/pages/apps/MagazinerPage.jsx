import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  TrashIcon,
  ArrowsClockwiseIcon,
  TextAaIcon,
  DownloadSimpleIcon,
  PaintBrushIcon,
  ImageIcon,
  PushPinIcon,
  FloppyDiskBackIcon,
  PlusIcon,
  SquareIcon,
  SparkleIcon,
  ShuffleIcon,
  ArrowsLeftRightIcon,
  CopySimpleIcon,
  CheckIcon,
  InfoIcon,
  PaletteIcon,
  FolderOpenIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './Magaziner.css';

// ---------------------------------------------------------------------------
// Magaziner, Studio (Daylight) style: A4 editorial cover composer with
// curated editorial presets, full 10-slot typography controls, generative
// structural patterns, manual line/box elements, accent randomization,
// local draft persistence, and clean 300 DPI PNG export.
// ---------------------------------------------------------------------------

const STYLES = [
  { value: 'brutalist', label: 'Brutalist' },
  { value: 'posh', label: 'Posh editorial' },
  { value: 'glassy', label: 'Glassy flux' },
];

const FONTS = [
  { value: 'JetBrains Mono', label: 'JetBrains Mono' },
  { value: 'Space Mono', label: 'Space Mono' },
  { value: 'Playfair Display', label: 'Playfair Display' },
  { value: 'Arvo', label: 'Arvo Serif' },
  { value: 'Inter', label: 'Inter Sans' },
];

const PATTERNS = [
  { value: 'just_shapes', label: 'Geometric shapes' },
  { value: 'generative_art', label: 'Generative art' },
  { value: 'bauhaus', label: 'Bauhaus grid' },
  { value: 'technical', label: 'Technical axis' },
  { value: 'minimal', label: 'Minimal cross' },
  { value: 'column', label: 'Editorial column' },
  { value: 'diagonal', label: 'Diagonal scan' },
];

const SWATCH_COLORS = [
  { name: 'Daylight Paper', hex: '#FAF9F6' },
  { name: 'Warm Clay', hex: '#F7DFD3' },
  { name: 'Sage Mist', hex: '#DCEBE1' },
  { name: 'Studio Ink', hex: '#16130F' },
  { name: 'Terracotta', hex: '#C96442' },
  { name: 'Forest Sage', hex: '#3F7A5C' },
  { name: 'Antique Brass', hex: '#C69234' },
  { name: 'Pure Obsidian', hex: '#050505' },
  { name: 'Paper White', hex: '#F5F5F5' },
  { name: 'Indigo Flux', hex: '#6366F1' },
  { name: 'Cobalt Print', hex: '#2B4C7E' },
  { name: 'Burgundy Press', hex: '#7A2E3B' },
];

const ACCENT_PAIRINGS = [
  { primary: { name: 'Daylight Paper', hex: '#FAF9F6' }, accent: { name: 'Studio Ink', hex: '#16130F' } },
  { primary: { name: 'Daylight Paper', hex: '#FAF9F6' }, accent: { name: 'Terracotta', hex: '#C96442' } },
  { primary: { name: 'Sage Mist', hex: '#DCEBE1' }, accent: { name: 'Deep Forest', hex: '#1F4231' } },
  { primary: { name: 'Warm Clay', hex: '#F7DFD3' }, accent: { name: 'Burnt Sienna', hex: '#8A341B' } },
  { primary: { name: 'Studio Ink', hex: '#16130F' }, accent: { name: 'Daylight Paper', hex: '#FAF9F6' } },
  { primary: { name: 'Studio Ink', hex: '#16130F' }, accent: { name: 'Antique Brass', hex: '#E3B65B' } },
  { primary: { name: 'Deep Navy', hex: '#121E33' }, accent: { name: 'Warm Cream', hex: '#F3E9D2' } },
  { primary: { name: 'Burgundy Press', hex: '#541D28' }, accent: { name: 'Blush Paper', hex: '#F7DFD3' } },
  { primary: { name: 'Forest Sage', hex: '#264635' }, accent: { name: 'Ochre Gold', hex: '#E6C27A' } },
  { primary: { name: 'Pure Obsidian', hex: '#050505' }, accent: { name: 'Mint Signal', hex: '#34D399' } },
];

const SLOT_LABELS = {
  issueNo: 'Issue number',
  title: 'Masthead title',
  subtitle: 'Masthead subtitle',
  mainStory: 'Lead headline',
  mainStorySub: 'Lead deck',
  secondStory: 'Secondary headline',
  secondStorySub: 'Secondary deck',
  bottomText: 'Footer line',
  rightEdgeText: 'Spine / edge note',
  bottomLeftText: 'Credit line',
};

const initialInputs = {
  issueNo: {
    text: 'ISSUE NO. 42',
    x: 6,
    y: 6,
    size: 14,
    font: 'JetBrains Mono',
  },
  title: { text: 'FEZCODEX', x: 50, y: 15, size: 84, font: 'Playfair Display' },
  subtitle: {
    text: 'THE CRAFT OF DIGITAL ARCHITECTURE',
    x: 50,
    y: 22,
    size: 16,
    font: 'Inter',
  },
  mainStory: {
    text: 'DAYLIGHT FORMS',
    x: 9,
    y: 46,
    size: 48,
    font: 'Playfair Display',
  },
  mainStorySub: {
    text: 'HOW WARM PAPER BROUGHT CALM BACK TO THE WEB',
    x: 9,
    y: 52,
    size: 14,
    font: 'Inter',
  },
  secondStory: {
    text: 'THE PRINT REVIVAL',
    x: 91,
    y: 71,
    size: 28,
    font: 'Playfair Display',
  },
  secondStorySub: {
    text: 'GRID SYSTEMS & TACTILE TYPOGRAPHY',
    x: 91,
    y: 75,
    size: 12,
    font: 'Inter',
  },
  bottomText: {
    text: 'FEZCODEX.COM · AUTUMN EDITION',
    x: 50,
    y: 94,
    size: 12,
    font: 'Inter',
  },
  rightEdgeText: {
    text: 'EDITION 42 · ARCHIVAL PRINT',
    x: 97,
    y: 50,
    size: 10,
    font: 'JetBrains Mono',
  },
  bottomLeftText: {
    text: 'DESIGNED IN STUDIO',
    x: 6,
    y: 94,
    size: 10,
    font: 'JetBrains Mono',
  },
};

const EDITORIAL_PRESETS = [
  {
    id: 'daylight',
    name: 'Daylight Issue',
    sub: 'Warm paper & clay',
    style: 'posh',
    pattern: 'bauhaus',
    primaryColor: { name: 'Daylight Paper', hex: '#FAF9F6' },
    accentColor: { name: 'Terracotta', hex: '#C96442' },
    borderWidth: 10,
    gridOpacity: 0.08,
    shapesOpacity: 0.24,
    shapesCount: 12,
    noiseOpacity: 0.04,
    inputs: initialInputs,
  },
  {
    id: 'atelier',
    name: 'Atelier Ivory',
    sub: 'Classic serif',
    style: 'posh',
    pattern: 'column',
    primaryColor: { name: 'Paper White', hex: '#F5F2EB' },
    accentColor: { name: 'Studio Ink', hex: '#16130F' },
    borderWidth: 6,
    gridOpacity: 0.06,
    shapesOpacity: 0.28,
    shapesCount: 10,
    noiseOpacity: 0.05,
    inputs: {
      issueNo: { text: 'VOL. 09 · WINTER', x: 7, y: 6, size: 12, font: 'Inter' },
      title: { text: 'ATELIER', x: 50, y: 15, size: 106, font: 'Playfair Display' },
      subtitle: { text: 'OBJECTS, SPACE & QUIET MATERIALITY', x: 50, y: 23, size: 13, font: 'Inter' },
      mainStory: { text: 'LIGHT IN STONE', x: 9, y: 48, size: 46, font: 'Playfair Display' },
      mainStorySub: { text: 'CONVERSATIONS WITH MODERN ARCHITECTS', x: 9, y: 54, size: 13, font: 'Inter' },
      secondStory: { text: 'MONOGRAPH', x: 91, y: 72, size: 26, font: 'Playfair Display' },
      secondStorySub: { text: 'CERAMICS OF KYOTO & LISBON', x: 91, y: 76, size: 11, font: 'Inter' },
      bottomText: { text: 'ATELIER QUARTERLY · PRINTED IN EUROPE', x: 50, y: 94, size: 11, font: 'Inter' },
      rightEdgeText: { text: 'ISSN 2049-8812 · EDITION 09', x: 97, y: 50, size: 9, font: 'Inter' },
      bottomLeftText: { text: 'CURATED PRESS', x: 7, y: 94, size: 9, font: 'Inter' },
    },
  },
  {
    id: 'botanical',
    name: 'Botanical Press',
    sub: 'Sage & forest',
    style: 'posh',
    pattern: 'generative_art',
    primaryColor: { name: 'Sage Mist', hex: '#DCEBE1' },
    accentColor: { name: 'Forest Sage', hex: '#1F4231' },
    borderWidth: 12,
    gridOpacity: 0.07,
    shapesOpacity: 0.22,
    shapesCount: 14,
    noiseOpacity: 0.04,
    inputs: {
      issueNo: { text: 'FIELD NOTES · NO. 14', x: 7, y: 6, size: 12, font: 'Space Mono' },
      title: { text: 'HERBARIUM', x: 50, y: 15, size: 88, font: 'Playfair Display' },
      subtitle: { text: 'BOTANICAL STUDIES & LIVING GARDENS', x: 50, y: 22, size: 14, font: 'Inter' },
      mainStory: { text: 'CANOPY STUDY', x: 9, y: 45, size: 44, font: 'Arvo' },
      mainStorySub: { text: 'RESTORING TEMPERATE MOSS GARDENS', x: 9, y: 51, size: 13, font: 'Inter' },
      secondStory: { text: 'SEED ARCHIVE', x: 91, y: 71, size: 26, font: 'Arvo' },
      secondStorySub: { text: 'HEIRLOOM VARIETIES FOR SPRING', x: 91, y: 75, size: 12, font: 'Inter' },
      bottomText: { text: 'BOTANICAL PRESS · SPRING FOLIO', x: 50, y: 94, size: 11, font: 'Space Mono' },
      rightEdgeText: { text: 'ARCHIVAL EDITION · 14', x: 97, y: 50, size: 9, font: 'Space Mono' },
      bottomLeftText: { text: 'BOTANICAL STUDIO', x: 7, y: 94, size: 9, font: 'Space Mono' },
    },
  },
  {
    id: 'monolith',
    name: 'Monolith Noir',
    sub: 'Bold brutalist',
    style: 'brutalist',
    pattern: 'just_shapes',
    primaryColor: { name: 'Pure Void', hex: '#050505' },
    accentColor: { name: 'Brass Gold', hex: '#E3B65B' },
    borderWidth: 14,
    gridOpacity: 0.12,
    shapesOpacity: 0.34,
    shapesCount: 18,
    noiseOpacity: 0.06,
    inputs: {
      issueNo: { text: 'ISSUE NO. 42', x: 6, y: 6, size: 14, font: 'JetBrains Mono' },
      title: { text: 'MONOLITH', x: 50, y: 15, size: 82, font: 'JetBrains Mono' },
      subtitle: { text: 'RAW GEOMETRY & INDUSTRIAL SOUND', x: 50, y: 22, size: 16, font: 'JetBrains Mono' },
      mainStory: { text: 'CHAOS THEORY', x: 9, y: 46, size: 48, font: 'JetBrains Mono' },
      mainStorySub: { text: 'HOW BRUTALIST GRIDS SHAPED MODERN INTERFACES', x: 9, y: 52, size: 14, font: 'JetBrains Mono' },
      secondStory: { text: 'SIGNAL NOISE', x: 91, y: 70, size: 28, font: 'JetBrains Mono' },
      secondStorySub: { text: 'ANALOG SYNTHS IN DIGITAL ROOMS', x: 91, y: 75, size: 12, font: 'JetBrains Mono' },
      bottomText: { text: 'FEZCODEX.COM · SPECIAL PRINT', x: 50, y: 94, size: 12, font: 'JetBrains Mono' },
      rightEdgeText: { text: 'ARCHIVE EDITION · 049', x: 97, y: 50, size: 10, font: 'JetBrains Mono' },
      bottomLeftText: { text: 'FEZCODE PRESS', x: 6, y: 94, size: 10, font: 'JetBrains Mono' },
    },
  },
  {
    id: 'chroma',
    name: 'Chroma Flux',
    sub: 'Glassy gradient',
    style: 'glassy',
    pattern: 'generative_art',
    primaryColor: { name: 'Glassy Indigo', hex: '#6366F1' },
    accentColor: { name: 'Pure White', hex: '#FFFFFF' },
    borderWidth: 8,
    gridOpacity: 0.1,
    shapesOpacity: 0.32,
    shapesCount: 15,
    noiseOpacity: 0.05,
    inputs: {
      issueNo: { text: 'FLUX ISSUE · 07', x: 7, y: 6, size: 12, font: 'JetBrains Mono' },
      title: { text: 'SPECTRUM', x: 50, y: 15, size: 94, font: 'Playfair Display' },
      subtitle: { text: 'COLOUR, OPTICS & GENERATIVE LIGHT', x: 50, y: 23, size: 14, font: 'JetBrains Mono' },
      mainStory: { text: 'GLASS & PRISM', x: 9, y: 47, size: 44, font: 'Arvo' },
      mainStorySub: { text: 'SHADER ARTISTS REDEFINING EDITORIAL', x: 9, y: 53, size: 12, font: 'JetBrains Mono' },
      secondStory: { text: 'REFRACTION', x: 91, y: 71, size: 24, font: 'Playfair Display' },
      secondStorySub: { text: 'NEW GRADIENT SYSTEMS', x: 91, y: 75, size: 11, font: 'JetBrains Mono' },
      bottomText: { text: 'SPECTRUM STUDIO · ANNUAL', x: 50, y: 94, size: 11, font: 'JetBrains Mono' },
      rightEdgeText: { text: 'EDITION 07 · DIGITAL PRINT', x: 97, y: 50, size: 9, font: 'JetBrains Mono' },
      bottomLeftText: { text: 'DESIGNED BY FEZCODE', x: 7, y: 94, size: 9, font: 'JetBrains Mono' },
    },
  },
  {
    id: 'bauhaus_print',
    name: 'Bauhaus Print',
    sub: 'Cobalt & warm sand',
    style: 'brutalist',
    pattern: 'technical',
    primaryColor: { name: 'Warm Clay', hex: '#F7DFD3' },
    accentColor: { name: 'Cobalt Print', hex: '#1F3A60' },
    borderWidth: 16,
    gridOpacity: 0.14,
    shapesOpacity: 0.36,
    shapesCount: 14,
    noiseOpacity: 0.05,
    inputs: {
      issueNo: { text: 'FOLIO 19 · BAUHAUS', x: 7, y: 6, size: 13, font: 'Space Mono' },
      title: { text: 'FORMWERK', x: 50, y: 15, size: 84, font: 'Inter' },
      subtitle: { text: 'PROPORTION, MODULE & FUNCTION', x: 50, y: 22, size: 15, font: 'Space Mono' },
      mainStory: { text: 'GRID LOGIC', x: 9, y: 46, size: 46, font: 'Inter' },
      mainStorySub: { text: 'WHY CONSTRAINTS CREATE BETTER POSTERS', x: 9, y: 52, size: 13, font: 'Space Mono' },
      secondStory: { text: 'TYPE SPECIMEN', x: 91, y: 71, size: 26, font: 'Inter' },
      secondStorySub: { text: 'GEOMETRIC SANS REVIVALS', x: 91, y: 75, size: 11, font: 'Space Mono' },
      bottomText: { text: 'FORMWERK ARCHIVE · ISSUE 19', x: 50, y: 94, size: 11, font: 'Space Mono' },
      rightEdgeText: { text: 'DESSAU STUDIO · PRINT SPEC', x: 97, y: 50, size: 9, font: 'Space Mono' },
      bottomLeftText: { text: 'FEZCODE DESIGN', x: 7, y: 94, size: 9, font: 'Space Mono' },
    },
  },
];

const MagazinerPage = () => {
  const { addToast } = useToast();
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const copyTimerRef = useRef(null);

  // Magazine State (defaults to Studio Daylight editorial preset)
  const [activePresetId, setActivePresetId] = useState('daylight');
  const [activeTab, setActiveTab] = useState('style');
  const [activeSlot, setActiveSlot] = useState('title');
  const [style, setStyle] = useState(EDITORIAL_PRESETS[0].style);
  const [pattern, setPattern] = useState(EDITORIAL_PRESETS[0].pattern);
  const [primaryColor, setPrimaryColor] = useState(
    EDITORIAL_PRESETS[0].primaryColor,
  );
  const [accentColor, setAccentColor] = useState(
    EDITORIAL_PRESETS[0].accentColor,
  );
  const [bgImage, setBgImage] = useState(null);
  const [seed, setSeed] = useState(() => Math.random());
  const [noiseOpacity, setNoiseOpacity] = useState(
    EDITORIAL_PRESETS[0].noiseOpacity,
  );
  const [gridOpacity, setGridOpacity] = useState(
    EDITORIAL_PRESETS[0].gridOpacity,
  );
  const [shapesOpacity, setShapesOpacity] = useState(
    EDITORIAL_PRESETS[0].shapesOpacity,
  );
  const [shapesCount, setShapesCount] = useState(
    EDITORIAL_PRESETS[0].shapesCount,
  );
  const [borderWidth, setBorderWidth] = useState(
    EDITORIAL_PRESETS[0].borderWidth,
  );
  const [inputs, setInputs] = useState(initialInputs);
  const [assets, setAssets] = useState([]);
  const [stickyPreview, setStickyPreview] = useState(true);
  const [copiedPng, setCopiedPng] = useState(false);
  const [hasSavedDraft, setHasSavedDraft] = useState(() =>
    Boolean(localStorage.getItem('magaziner_preset')),
  );

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const applyEditorialPreset = (preset) => {
    setActivePresetId(preset.id);
    setStyle(preset.style);
    setPattern(preset.pattern);
    setPrimaryColor(preset.primaryColor);
    setAccentColor(preset.accentColor);
    setBorderWidth(preset.borderWidth);
    setGridOpacity(preset.gridOpacity);
    setShapesOpacity(preset.shapesOpacity);
    setShapesCount(preset.shapesCount);
    setNoiseOpacity(preset.noiseOpacity);
    setInputs(preset.inputs);
    setSeed(Math.random());
    addToast({
      title: 'Preset applied',
      message: `${preset.name} loaded onto the canvas.`,
      duration: 2000,
    });
  };

  const handleStyleChange = (nextStyle) => {
    setActivePresetId(null);
    setStyle(nextStyle);
    if (nextStyle === 'posh') {
      setInputs((prev) => ({
        ...prev,
        issueNo: { ...prev.issueNo, font: 'Playfair Display', size: 12 },
        title: { ...prev.title, font: 'Playfair Display', size: 96 },
        subtitle: { ...prev.subtitle, font: 'Inter', size: 14 },
        mainStory: { ...prev.mainStory, font: 'Playfair Display', size: 42 },
        mainStorySub: { ...prev.mainStorySub, font: 'Inter', size: 12 },
        secondStory: {
          ...prev.secondStory,
          font: 'Playfair Display',
          size: 24,
        },
        secondStorySub: { ...prev.secondStorySub, font: 'Inter', size: 10 },
        bottomText: { ...prev.bottomText, font: 'Inter', size: 10 },
        rightEdgeText: { ...prev.rightEdgeText, font: 'Inter', size: 9 },
        bottomLeftText: { ...prev.bottomLeftText, font: 'Inter', size: 9 },
      }));
      setPrimaryColor({ name: 'Paper White', hex: '#F5F5F5' });
      setAccentColor({ name: 'Studio Ink', hex: '#16130F' });
    } else if (nextStyle === 'glassy') {
      setInputs((prev) => ({
        ...prev,
        issueNo: { ...prev.issueNo, font: 'JetBrains Mono', size: 12 },
        title: { ...prev.title, font: 'Playfair Display', size: 96 },
        subtitle: { ...prev.subtitle, font: 'JetBrains Mono', size: 14 },
        mainStory: { ...prev.mainStory, font: 'Arvo', size: 45 },
        mainStorySub: {
          ...prev.mainStorySub,
          font: 'JetBrains Mono',
          size: 12,
        },
        secondStory: {
          ...prev.secondStory,
          font: 'Playfair Display',
          size: 24,
        },
        secondStorySub: {
          ...prev.secondStorySub,
          font: 'JetBrains Mono',
          size: 10,
        },
        bottomText: { ...prev.bottomText, font: 'JetBrains Mono', size: 10 },
        rightEdgeText: {
          ...prev.rightEdgeText,
          font: 'JetBrains Mono',
          size: 9,
        },
        bottomLeftText: {
          ...prev.bottomLeftText,
          font: 'JetBrains Mono',
          size: 9,
        },
      }));
      setPrimaryColor({ name: 'Glassy Indigo', hex: '#6366F1' });
      setAccentColor({ name: 'White', hex: '#FFFFFF' });
      setPattern('generative_art');
    } else {
      setInputs((prev) => ({
        ...prev,
        issueNo: { ...prev.issueNo, font: 'JetBrains Mono', size: 14 },
        title: { ...prev.title, font: 'JetBrains Mono', size: 80 },
        subtitle: { ...prev.subtitle, font: 'JetBrains Mono', size: 18 },
        mainStory: { ...prev.mainStory, font: 'JetBrains Mono', size: 50 },
        mainStorySub: { ...prev.mainStorySub, font: 'JetBrains Mono', size: 16 },
        secondStory: { ...prev.secondStory, font: 'JetBrains Mono', size: 30 },
        secondStorySub: {
          ...prev.secondStorySub,
          font: 'JetBrains Mono',
          size: 14,
        },
        bottomText: { ...prev.bottomText, font: 'JetBrains Mono', size: 12 },
        rightEdgeText: {
          ...prev.rightEdgeText,
          font: 'JetBrains Mono',
          size: 10,
        },
        bottomLeftText: {
          ...prev.bottomLeftText,
          font: 'JetBrains Mono',
          size: 10,
        },
      }));
      setPrimaryColor({ name: 'Pure Void', hex: '#050505' });
      setAccentColor({ name: 'Antique Brass', hex: '#E3B65B' });
    }
  };

  const handleRandomizeAccents = () => {
    const candidates = ACCENT_PAIRINGS.filter(
      (pair) =>
        pair.primary.hex.toLowerCase() !== primaryColor.hex.toLowerCase() ||
        pair.accent.hex.toLowerCase() !== accentColor.hex.toLowerCase(),
    );
    const pick =
      candidates[Math.floor(Math.random() * candidates.length)] ||
      ACCENT_PAIRINGS[0];
    setActivePresetId(null);
    setPrimaryColor(pick.primary);
    setAccentColor(pick.accent);
    setSeed(Math.random());
    if (style === 'glassy') {
      setStyle('posh');
    }
  };

  const handleSwapColors = () => {
    setActivePresetId(null);
    const nextPrimary = accentColor;
    const nextAccent = primaryColor;
    setPrimaryColor(nextPrimary);
    setAccentColor(nextAccent);
  };

  const addAsset = (type) => {
    const newAsset = {
      id: Date.now(),
      type,
      x: 50,
      y: 50,
      width: type === 'line' ? 24 : 14,
      height: type === 'line' ? 0.5 : 14,
      rotation: 0,
      opacity: 1,
    };
    setAssets((prev) => [...prev, newAsset]);
    addToast({
      title: 'Element added',
      message: `Added a new ${type} to the cover.`,
      duration: 2000,
    });
  };

  const updateAsset = (id, field, value) => {
    setAssets((prev) =>
      prev.map((a) => (a.id === id ? { ...a, [field]: value } : a)),
    );
  };

  const removeAsset = (id) => {
    setAssets((prev) => prev.filter((a) => a.id !== id));
    addToast({
      title: 'Element removed',
      message: 'Removed from the layout.',
      type: 'info',
      duration: 1800,
    });
  };

  const handleSavePreset = () => {
    const preset = {
      style,
      pattern,
      primaryColor,
      accentColor,
      noiseOpacity,
      gridOpacity,
      shapesOpacity,
      shapesCount,
      borderWidth,
      inputs,
      assets,
    };
    localStorage.setItem('magaziner_preset', JSON.stringify(preset));
    setHasSavedDraft(true);
    addToast({
      title: 'Draft saved',
      message: 'Cover settings saved to your browser.',
    });
  };

  const handleLoadPreset = () => {
    const saved = localStorage.getItem('magaziner_preset');
    if (saved) {
      try {
        const preset = JSON.parse(saved);
        setActivePresetId(null);
        setStyle(preset.style);
        setPattern(preset.pattern);
        setPrimaryColor(preset.primaryColor);
        setAccentColor(preset.accentColor);
        setNoiseOpacity(preset.noiseOpacity);
        setGridOpacity(preset.gridOpacity);
        setShapesOpacity(preset.shapesOpacity);
        setShapesCount(preset.shapesCount);
        setBorderWidth(preset.borderWidth);
        setInputs(preset.inputs);
        setAssets(preset.assets || []);
        addToast({
          title: 'Draft restored',
          message: 'Loaded your saved cover layout.',
        });
      } catch {
        addToast({
          title: 'Could not load draft',
          message: 'The saved preset data appears corrupted.',
          type: 'error',
        });
      }
    } else {
      addToast({
        title: 'No saved draft',
        message: 'Save a cover layout first to restore it later.',
        type: 'info',
      });
    }
  };

  const handleInputChange = (key, field, value) => {
    setActivePresetId(null);
    setInputs((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: value },
    }));
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => setBgImage(img);
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleResetCover = () => {
    applyEditorialPreset(EDITORIAL_PRESETS[0]);
    setBgImage(null);
    setAssets([]);
  };

  const drawMagazine = useCallback(
    (
      ctx,
      width,
      height,
      options = { includeText: true, includeBgImage: true },
    ) => {
      const scale = width / 1000;
      const rng = (s) => {
        let v = s * 12345.678;
        return () => {
          v = (v * 987.654) % 1;
          return v;
        };
      };
      const getRand = rng(seed);

      // 1. Background
      ctx.fillStyle = primaryColor.hex;
      ctx.fillRect(0, 0, width, height);

      if (style === 'glassy' && !bgImage) {
        const bgGradient = ctx.createLinearGradient(0, 0, width, height);
        bgGradient.addColorStop(0, '#6366f1');
        bgGradient.addColorStop(0.5, '#a855f7');
        bgGradient.addColorStop(1, '#ec4899');
        ctx.fillStyle = bgGradient;
        ctx.fillRect(0, 0, width, height);

        const drawBlob = (x, y, r, color) => {
          ctx.save();
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.filter = 'blur(80px)';
          ctx.globalAlpha = 0.4;
          ctx.fill();
          ctx.restore();
        };
        drawBlob(width * 0.2, height * 0.2, 300 * scale, '#c084fc');
        drawBlob(width * 0.8, height * 0.1, 250 * scale, '#facc15');
        drawBlob(width * 0.5, height * 0.9, 350 * scale, '#f472b6');
      }

      if (bgImage && options.includeBgImage) {
        const imgRatio = bgImage.width / bgImage.height;
        const canvasRatio = width / height;
        let dWidth;
        let dHeight;
        let dx;
        let dy;

        if (imgRatio > canvasRatio) {
          dHeight = height;
          dWidth = height * imgRatio;
          dx = (width - dWidth) / 2;
          dy = 0;
        } else {
          dWidth = width;
          dHeight = width / imgRatio;
          dx = 0;
          dy = (height - dHeight) / 2;
        }
        ctx.drawImage(bgImage, dx, dy, dWidth, dHeight);
      }

      // 2. Grid Layer
      if (gridOpacity > 0) {
        ctx.save();
        ctx.strokeStyle = accentColor.hex;
        ctx.globalAlpha = gridOpacity;
        ctx.lineWidth = 1 * scale;
        const gridSize = 50 * scale;

        ctx.beginPath();
        for (let x = 0; x <= width; x += gridSize) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
        }
        for (let y = 0; y <= height; y += gridSize) {
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 3. Shapes & Patterns
      ctx.save();
      ctx.strokeStyle = accentColor.hex;
      ctx.fillStyle = accentColor.hex;
      ctx.lineWidth = 1 * scale;

      if (pattern === 'just_shapes') {
        for (let i = 0; i < shapesCount; i++) {
          const shapeType = Math.floor(getRand() * 10);
          const x = getRand() * width;
          const y = getRand() * height;
          const size = (20 + getRand() * 100) * scale;
          ctx.globalAlpha = shapesOpacity;

          switch (shapeType) {
            case 0:
              ctx.strokeRect(x, y, size, size);
              break;
            case 1:
              ctx.beginPath();
              ctx.arc(x, y, size / 2, 0, Math.PI * 2);
              ctx.stroke();
              break;
            case 2:
              ctx.beginPath();
              ctx.moveTo(x, y);
              ctx.lineTo(x + size, y);
              ctx.lineTo(x + size / 2, y - size);
              ctx.closePath();
              ctx.stroke();
              break;
            case 3:
              ctx.beginPath();
              ctx.moveTo(x - size / 2, y);
              ctx.lineTo(x + size / 2, y);
              ctx.moveTo(x, y - size / 2);
              ctx.lineTo(x, y + size / 2);
              ctx.stroke();
              break;
            case 4: {
              const gSize = size / 4;
              for (let gx = 0; gx < 4; gx++) {
                for (let gy = 0; gy < 4; gy++) {
                  ctx.strokeRect(x + gx * gSize, y + gy * gSize, 2, 2);
                }
              }
              break;
            }
            case 5:
              for (let j = 0; j < 5; j++) {
                ctx.beginPath();
                ctx.arc(
                  x + getRand() * size,
                  y + getRand() * size,
                  2 * scale,
                  0,
                  Math.PI * 2,
                );
                ctx.fill();
              }
              break;
            case 6:
              ctx.beginPath();
              ctx.moveTo(x, y);
              for (let j = 0; j < size; j += 5) {
                ctx.lineTo(x + j, y + Math.sin(j * 0.1) * 10 * scale);
              }
              ctx.stroke();
              break;
            case 7:
              ctx.beginPath();
              ctx.moveTo(x, y);
              ctx.lineTo(x + size, y + size);
              ctx.stroke();
              break;
            case 8:
              ctx.beginPath();
              for (let j = 0; j < 5; j++) {
                ctx.lineTo(
                  x + Math.cos((j * Math.PI * 2) / 5) * size,
                  y + Math.sin((j * Math.PI * 2) / 5) * size,
                );
              }
              ctx.closePath();
              ctx.stroke();
              break;
            case 9:
              ctx.beginPath();
              ctx.arc(x, y, size / 2, 0, Math.PI * 2);
              ctx.stroke();
              ctx.beginPath();
              ctx.arc(x, y, size / 4, 0, Math.PI * 2);
              ctx.stroke();
              break;
            default:
              break;
          }
        }
      } else if (pattern === 'generative_art') {
        const artRng = (s) => {
          let h = 0xdeadbeef;
          const safeSeed = s.toString();
          for (let i = 0; i < safeSeed.length; i++) {
            h = Math.imul(h ^ safeSeed.charCodeAt(i), 2654435761);
          }
          return () => {
            h = Math.imul(h ^ (h >>> 16), 2246822507);
            h = Math.imul(h ^ (h >>> 13), 3266489909);
            return ((h ^= h >>> 16) >>> 0) / 4294967296;
          };
        };
        const gRng = artRng(seed);
        const type = Math.floor(gRng() * 3);
        ctx.globalAlpha = shapesOpacity;
        if (type === 0) {
          const gridSize = 5;
          const cellSize = width / gridSize;
          for (let x = 0; x < gridSize; x++) {
            for (let y = 0; y < gridSize; y++) {
              if (gRng() > 0.5) {
                const shapeType = Math.floor(gRng() * 4);
                const rotation = Math.floor(gRng() * 4) * (Math.PI / 2);
                const cx = x * cellSize + cellSize / 2;
                const cy = y * cellSize + cellSize / 2;
                const is = cellSize * 0.8;
                const p = cellSize * 0.1;
                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(rotation);
                ctx.translate(-cellSize / 2, -cellSize / 2);
                if (shapeType === 0) ctx.strokeRect(p, p, is, is);
                else if (shapeType === 1) {
                  ctx.beginPath();
                  ctx.arc(cellSize / 2, cellSize / 2, is / 2, 0, Math.PI * 2);
                  ctx.stroke();
                } else if (shapeType === 2) {
                  ctx.beginPath();
                  ctx.moveTo(p, p);
                  ctx.lineTo(cellSize - p, p);
                  ctx.arcTo(cellSize - p, cellSize - p, p, cellSize - p, is);
                  ctx.lineTo(p, p);
                  ctx.stroke();
                } else if (shapeType === 3) {
                  ctx.beginPath();
                  ctx.moveTo(p, cellSize - p);
                  ctx.lineTo(cellSize / 2, p);
                  ctx.lineTo(cellSize - p, cellSize - p);
                  ctx.closePath();
                  ctx.stroke();
                }
                ctx.restore();
              }
            }
          }
        } else if (type === 1) {
          for (let i = 0; i < 15; i++) {
            const isVertical = gRng() > 0.5;
            const x = Math.floor(gRng() * 10) * (width / 10);
            const y = Math.floor(gRng() * 10) * (height / 10);
            const thickness = (0.5 + gRng() * 1.5) * scale * 5;
            const len = (20 + gRng() * 60) * scale * 5;
            ctx.fillRect(
              x,
              y,
              isVertical ? thickness : len,
              isVertical ? len : thickness,
            );
            if (gRng() > 0.4) {
              ctx.beginPath();
              ctx.arc(x, y, thickness * 2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else {
          for (let i = 0; i < 8; i++) {
            const cx = gRng() * width;
            const cy = gRng() * height;
            const r = (10 + gRng() * 40) * scale * 5;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        const padding = 60 * scale;
        ctx.globalAlpha = shapesOpacity;
        ctx.lineWidth = 2 * scale;
        if (pattern === 'bauhaus') {
          for (let i = 0; i < 5; i++) {
            ctx.strokeRect(
              getRand() * width,
              getRand() * height,
              200 * scale * getRand(),
              200 * scale * getRand(),
            );
            ctx.beginPath();
            ctx.arc(
              getRand() * width,
              getRand() * height,
              100 * scale * getRand(),
              0,
              Math.PI * 2,
            );
            ctx.stroke();
          }
        } else if (pattern === 'technical') {
          ctx.beginPath();
          ctx.moveTo(width / 2, padding);
          ctx.lineTo(width / 2, height - padding);
          ctx.stroke();
          for (let i = 0; i < 10; i++) {
            const y = padding + getRand() * (height - padding * 2);
            ctx.strokeRect(width / 2 - 20 * scale, y, 40 * scale, 2 * scale);
          }
        } else if (pattern === 'minimal') {
          const cx = width / 2;
          const cy = height / 2;
          const size = 100 * scale;
          ctx.beginPath();
          ctx.moveTo(cx - size, cy);
          ctx.lineTo(cx + size, cy);
          ctx.moveTo(cx, cy - size);
          ctx.lineTo(cx, cy + size);
          ctx.stroke();
          ctx.strokeRect(cx - size / 4, cy - size / 4, size / 2, size / 2);
        } else if (pattern === 'column') {
          const colX = padding * 3;
          ctx.beginPath();
          ctx.moveTo(colX, padding);
          ctx.lineTo(colX, height - padding);
          ctx.stroke();
          for (let i = 0; i < 20; i++) {
            const y = padding + (i * (height - padding * 2)) / 20;
            ctx.strokeRect(colX - 10 * scale, y, 20 * scale, 1 * scale);
          }
        } else if (pattern === 'diagonal') {
          const step = 40 * scale;
          for (let i = -height; i < width + height; i += step) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i + height, height);
            ctx.stroke();
          }
        }
      }
      ctx.restore();

      // 4. Manual Elements
      ctx.save();
      assets.forEach((asset) => {
        ctx.save();
        const ax = (asset.x / 100) * width;
        const ay = (asset.y / 100) * height;
        const aw = (asset.width / 100) * width;
        const ah = (asset.height / 100) * height;

        ctx.translate(ax, ay);
        ctx.rotate(asset.rotation * (Math.PI / 180));
        ctx.globalAlpha = asset.opacity;
        ctx.fillStyle = accentColor.hex;
        ctx.strokeStyle = accentColor.hex;
        ctx.lineWidth = 1.5 * scale;

        if (asset.type === 'line') {
          ctx.fillRect(-aw / 2, -ah / 2, aw, ah);
        } else if (asset.type === 'box') {
          ctx.strokeRect(-aw / 2, -ah / 2, aw, ah);
        }
        ctx.restore();
      });
      ctx.restore();

      // 5. Typography
      if (options.includeText) {
        ctx.fillStyle = accentColor.hex;
        ctx.textBaseline = 'middle';
        Object.entries(inputs).forEach(([key, config]) => {
          if (!config.text) return;
          ctx.save();
          ctx.font = `${style === 'brutalist' ? 'bold' : ''} ${config.size * scale}px "${config.font}"`;
          const x = (config.x / 100) * width;
          const y = (config.y / 100) * height;
          if (key === 'rightEdgeText') {
            ctx.translate(x, y);
            ctx.rotate(Math.PI / 2);
            ctx.textAlign = 'center';
            ctx.fillText(config.text.toUpperCase(), 0, 0);
          } else if (
            key === 'title' ||
            key === 'subtitle' ||
            key === 'bottomText'
          ) {
            ctx.textAlign = 'center';
            ctx.fillText(config.text.toUpperCase(), x, y);
          } else if (key === 'secondStory' || key === 'secondStorySub') {
            ctx.textAlign = 'right';
            ctx.fillText(config.text.toUpperCase(), x, y);
          } else {
            ctx.textAlign = 'left';
            ctx.fillText(config.text.toUpperCase(), x, y);
          }
          ctx.restore();
        });
      }

      // 6. Frame Border
      if (borderWidth > 0) {
        ctx.save();
        ctx.strokeStyle = accentColor.hex;
        ctx.lineWidth = borderWidth * scale;
        const bPadding = 30 * scale;

        if (style === 'glassy') {
          const r = 40 * scale;
          const bx = bPadding;
          const by = bPadding;
          const bw = width - bPadding * 2;
          const bh = height - bPadding * 2;

          ctx.beginPath();
          ctx.moveTo(bx + r, by);
          ctx.lineTo(bx + bw - r, by);
          ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + r);
          ctx.lineTo(bx + bw, by + bh - r);
          ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh);
          ctx.lineTo(bx + r, by + bh);
          ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
          ctx.lineTo(bx, by + r);
          ctx.quadraticCurveTo(bx, by, bx + r, by);
          ctx.closePath();
          ctx.stroke();
        } else {
          ctx.strokeRect(
            bPadding,
            bPadding,
            width - bPadding * 2,
            height - bPadding * 2,
          );
        }
        ctx.restore();
      }

      // 7. Paper Grain / Noise
      if (noiseOpacity > 0) {
        const noiseSize = 256;
        const noiseCanvas = document.createElement('canvas');
        noiseCanvas.width = noiseSize;
        noiseCanvas.height = noiseSize;
        const nCtx = noiseCanvas.getContext('2d');
        const nData = nCtx.createImageData(noiseSize, noiseSize);
        for (let i = 0; i < nData.data.length; i += 4) {
          const val = Math.random() * 255;
          nData.data[i] = nData.data[i + 1] = nData.data[i + 2] = val;
          nData.data[i + 3] = 255;
        }
        nCtx.putImageData(nData, 0, 0);
        ctx.save();
        ctx.globalAlpha = noiseOpacity;
        ctx.globalCompositeOperation = 'overlay';
        const grainPattern = ctx.createPattern(noiseCanvas, 'repeat');
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    },
    [
      style,
      pattern,
      primaryColor,
      accentColor,
      bgImage,
      seed,
      shapesCount,
      shapesOpacity,
      noiseOpacity,
      gridOpacity,
      borderWidth,
      inputs,
      assets,
    ],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawMagazine(ctx, rect.width, rect.height);
  }, [drawMagazine]);

  const renderExportCanvas = (mode = 'full') => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const W = 2480;
    const H = 3508;
    canvas.width = W;
    canvas.height = H;
    drawMagazine(ctx, W, H, {
      includeText: mode === 'full',
      includeBgImage: mode === 'full',
    });
    return canvas;
  };

  const handleDownload = (mode = 'full') => {
    const canvas = renderExportCanvas(mode);
    const slug = (inputs.title?.text || 'cover')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const link = document.createElement('a');
    link.download = `magaziner-${slug || 'cover'}-${mode}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
    addToast({
      title: 'PNG exported',
      message:
        mode === 'full'
          ? 'Saved print-ready A4 cover (2480 × 3508 px).'
          : 'Saved background template without text or photo.',
    });
  };

  const handleCopyPng = async () => {
    try {
      const canvas = renderExportCanvas('full');
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, 'image/png'),
      );
      if (!blob || !navigator.clipboard || !window.ClipboardItem) {
        throw new Error('Clipboard image copy unavailable');
      }
      await navigator.clipboard.write([
        new window.ClipboardItem({ 'image/png': blob }),
      ]);
      setCopiedPng(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedPng(false), 1800);
      addToast({
        title: 'Copied to clipboard',
        message: 'Cover PNG copied and ready to paste.',
        duration: 2200,
      });
    } catch {
      addToast({
        title: 'Copy unavailable',
        message: 'Use Export Cover PNG to download the file instead.',
        type: 'info',
      });
    }
  };

  const currentSlotConfig = inputs[activeSlot];

  return (
    <StudioSurface>
      <Seo
        title="Magaziner | Fezcodex"
        description="Generate high-end magazine covers with brutalist, editorial, or glassy aesthetics."
        keywords={[
          'Fezcodex',
          'magazine cover generator',
          'brutalist design',
          'posh design',
          'typography tool',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DESIGN · COVER STUDIO</p>
            <h1 className="std-title">Magaziner</h1>
            <p className="std-intro">
              Compose A4 magazine covers with editorial typography, structural
              grids, custom accents, and crisp 300 DPI PNG export.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleLoadPreset}
              disabled={!hasSavedDraft}
              title="Restore saved browser draft"
            >
              <FolderOpenIcon weight="bold" size={16} aria-hidden="true" />
              Load draft
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleSavePreset}
              title="Save current layout to browser storage"
            >
              <FloppyDiskBackIcon weight="bold" size={16} aria-hidden="true" />
              Save draft
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={() => handleDownload('full')}
            >
              <DownloadSimpleIcon weight="bold" size={17} aria-hidden="true" />
              Export PNG
            </button>
          </div>
        </header>

        <div className="mag-layout">
          <aside className="mag-sidebar" aria-label="Cover controls">
            <div className="sapp-tabs mag-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'style'}
                className={`sapp-tab${activeTab === 'style' ? ' is-active' : ''}`}
                onClick={() => setActiveTab('style')}
              >
                <PaletteIcon weight="bold" size={15} aria-hidden="true" />
                Style
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'type'}
                className={`sapp-tab${activeTab === 'type' ? ' is-active' : ''}`}
                onClick={() => setActiveTab('type')}
              >
                <TextAaIcon weight="bold" size={15} aria-hidden="true" />
                Type
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'pattern'}
                className={`sapp-tab${activeTab === 'pattern' ? ' is-active' : ''}`}
                onClick={() => setActiveTab('pattern')}
              >
                <PaintBrushIcon weight="bold" size={15} aria-hidden="true" />
                Pattern
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'elements'}
                className={`sapp-tab${activeTab === 'elements' ? ' is-active' : ''}`}
                onClick={() => setActiveTab('elements')}
              >
                <SquareIcon weight="bold" size={15} aria-hidden="true" />
                Shapes
              </button>
            </div>

            {activeTab === 'style' && (
              <>
                <section className="sapp-card" aria-labelledby="mag-presets-h">
                  <div className="mag-section-title">
                    <h2 id="mag-presets-h">Editorial presets</h2>
                    <span className="sapp-chip sapp-chip-sage">
                      <SparkleIcon weight="fill" size={13} aria-hidden="true" />
                      {EDITORIAL_PRESETS.length} issues
                    </span>
                  </div>
                  <div className="mag-presets-grid">
                    {EDITORIAL_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        className="mag-preset-btn"
                        aria-pressed={activePresetId === preset.id}
                        onClick={() => applyEditorialPreset(preset)}
                      >
                        <span
                          className="mag-preset-swatch"
                          style={{ backgroundColor: preset.primaryColor.hex }}
                          aria-hidden="true"
                        >
                          <span
                            className="mag-preset-swatch-bar"
                            style={{ backgroundColor: preset.accentColor.hex }}
                          />
                          <span
                            className="mag-preset-swatch-line"
                            style={{ backgroundColor: preset.accentColor.hex }}
                          />
                        </span>
                        <span className="mag-preset-meta">
                          <span className="mag-preset-name">{preset.name}</span>
                          <span className="mag-preset-sub">{preset.sub}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="sapp-card" aria-labelledby="mag-aesthetic-h">
                  <div className="mag-section-title">
                    <h2 id="mag-aesthetic-h">Style & palette</h2>
                  </div>

                  <div>
                    <span className="sapp-label">Treatment</span>
                    <div className="mag-pill-row">
                      {STYLES.map((item) => (
                        <button
                          key={item.value}
                          type="button"
                          className={`sapp-pill${style === item.value ? ' is-active' : ''}`}
                          aria-pressed={style === item.value}
                          onClick={() => handleStyleChange(item.value)}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mag-color-grid">
                    <div className="mag-color-field">
                      <label htmlFor="mag-bg-color" className="sapp-label">
                        Paper / Base
                      </label>
                      <div className="mag-color-row">
                        <input
                          id="mag-bg-color"
                          type="color"
                          className="mag-color-input"
                          value={primaryColor.hex}
                          onChange={(e) => {
                            setActivePresetId(null);
                            setPrimaryColor({
                              name: 'Custom',
                              hex: e.target.value,
                            });
                          }}
                        />
                        <input
                          type="text"
                          aria-label="Base color hex"
                          className="mag-color-hex"
                          value={primaryColor.hex}
                          onChange={(e) => {
                            setActivePresetId(null);
                            setPrimaryColor({
                              name: 'Custom',
                              hex: e.target.value,
                            });
                          }}
                        />
                      </div>
                    </div>

                    <div className="mag-color-field">
                      <label htmlFor="mag-accent-color" className="sapp-label">
                        Ink / Accent
                      </label>
                      <div className="mag-color-row">
                        <input
                          id="mag-accent-color"
                          type="color"
                          className="mag-color-input"
                          value={accentColor.hex}
                          onChange={(e) => {
                            setActivePresetId(null);
                            setAccentColor({
                              name: 'Custom',
                              hex: e.target.value,
                            });
                          }}
                        />
                        <input
                          type="text"
                          aria-label="Accent color hex"
                          className="mag-color-hex"
                          value={accentColor.hex}
                          onChange={(e) => {
                            setActivePresetId(null);
                            setAccentColor({
                              name: 'Custom',
                              hex: e.target.value,
                            });
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className="sapp-label">Quick ink swatches</span>
                    <div className="mag-swatches">
                      {SWATCH_COLORS.map((swatch) => (
                        <button
                          key={swatch.hex}
                          type="button"
                          className="mag-swatch-dot"
                          style={{ backgroundColor: swatch.hex }}
                          title={`Set accent to ${swatch.name}`}
                          aria-label={`Set accent color to ${swatch.name}`}
                          aria-pressed={
                            accentColor.hex.toLowerCase() ===
                            swatch.hex.toLowerCase()
                          }
                          onClick={() => {
                            setActivePresetId(null);
                            setAccentColor(swatch);
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="mag-color-actions">
                    <button
                      type="button"
                      className="sapp-btn-soft"
                      onClick={handleRandomizeAccents}
                    >
                      <ShuffleIcon weight="bold" size={15} aria-hidden="true" />
                      Randomize accents
                    </button>
                    <button
                      type="button"
                      className="sapp-btn-soft"
                      onClick={handleSwapColors}
                    >
                      <ArrowsLeftRightIcon
                        weight="bold"
                        size={15}
                        aria-hidden="true"
                      />
                      Swap
                    </button>
                  </div>

                  <div className="mag-upload-box">
                    <span className="sapp-label">Backdrop photography</span>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleImageUpload}
                      className="sapp-sr"
                      accept="image/*"
                    />
                    <button
                      type="button"
                      className="mag-upload-btn"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <ImageIcon weight="bold" size={17} aria-hidden="true" />
                      {bgImage ? 'Replace backdrop image' : 'Upload backdrop image'}
                    </button>
                    {bgImage && (
                      <button
                        type="button"
                        className="sapp-btn-sm"
                        onClick={() => setBgImage(null)}
                      >
                        <TrashIcon weight="bold" size={14} aria-hidden="true" />
                        Remove backdrop
                      </button>
                    )}
                  </div>
                </section>
              </>
            )}

            {activeTab === 'type' && (
              <section className="sapp-card" aria-labelledby="mag-type-h">
                <div className="mag-section-title">
                  <h2 id="mag-type-h">Typography slots</h2>
                  <span className="sapp-chip sapp-chip-neutral">10 fields</span>
                </div>

                <div className="mag-slot-pills">
                  {Object.keys(inputs).map((key) => (
                    <button
                      key={key}
                      type="button"
                      className={`sapp-pill${activeSlot === key ? ' is-active' : ''}`}
                      aria-pressed={activeSlot === key}
                      onClick={() => setActiveSlot(key)}
                    >
                      {SLOT_LABELS[key] || key}
                    </button>
                  ))}
                </div>

                {currentSlotConfig && (
                  <div className="mag-slot-editor">
                    <div>
                      <label htmlFor="mag-slot-text" className="sapp-label">
                        {SLOT_LABELS[activeSlot] || activeSlot} copy
                      </label>
                      <input
                        id="mag-slot-text"
                        type="text"
                        className="sapp-input"
                        value={currentSlotConfig.text}
                        onChange={(e) =>
                          handleInputChange(activeSlot, 'text', e.target.value)
                        }
                      />
                    </div>

                    <div>
                      <label htmlFor="mag-slot-font" className="sapp-label">
                        Font family
                      </label>
                      <select
                        id="mag-slot-font"
                        className="sapp-select"
                        value={currentSlotConfig.font}
                        onChange={(e) =>
                          handleInputChange(activeSlot, 'font', e.target.value)
                        }
                      >
                        {FONTS.map((f) => (
                          <option key={f.value} value={f.value}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="mag-slider-row">
                      <div className="mag-slider-head">
                        <label htmlFor="mag-slot-size">Type size</label>
                        <span className="mag-slider-val">
                          {currentSlotConfig.size}px
                        </span>
                      </div>
                      <input
                        id="mag-slot-size"
                        type="range"
                        className="sapp-range"
                        min={5}
                        max={200}
                        value={currentSlotConfig.size}
                        onChange={(e) =>
                          handleInputChange(
                            activeSlot,
                            'size',
                            Number(e.target.value),
                          )
                        }
                      />
                    </div>

                    <div className="mag-slot-grid">
                      <div className="mag-slider-row">
                        <div className="mag-slider-head">
                          <label htmlFor="mag-slot-x">X position</label>
                          <span className="mag-slider-val">
                            {currentSlotConfig.x}%
                          </span>
                        </div>
                        <input
                          id="mag-slot-x"
                          type="range"
                          className="sapp-range"
                          min={0}
                          max={100}
                          value={currentSlotConfig.x}
                          onChange={(e) =>
                            handleInputChange(
                              activeSlot,
                              'x',
                              Number(e.target.value),
                            )
                          }
                        />
                      </div>

                      <div className="mag-slider-row">
                        <div className="mag-slider-head">
                          <label htmlFor="mag-slot-y">Y position</label>
                          <span className="mag-slider-val">
                            {currentSlotConfig.y}%
                          </span>
                        </div>
                        <input
                          id="mag-slot-y"
                          type="range"
                          className="sapp-range"
                          min={0}
                          max={100}
                          value={currentSlotConfig.y}
                          onChange={(e) =>
                            handleInputChange(
                              activeSlot,
                              'y',
                              Number(e.target.value),
                            )
                          }
                        />
                      </div>
                    </div>
                  </div>
                )}
              </section>
            )}

            {activeTab === 'pattern' && (
              <section className="sapp-card" aria-labelledby="mag-pattern-h">
                <div className="mag-section-title">
                  <h2 id="mag-pattern-h">Patterns & texture</h2>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => setSeed(Math.random())}
                  >
                    <ArrowsClockwiseIcon
                      weight="bold"
                      size={14}
                      aria-hidden="true"
                    />
                    Re-seed
                  </button>
                </div>

                <div>
                  <label htmlFor="mag-pattern-select" className="sapp-label">
                    Background motif
                  </label>
                  <select
                    id="mag-pattern-select"
                    className="sapp-select"
                    value={pattern}
                    onChange={(e) => {
                      setActivePresetId(null);
                      setPattern(e.target.value);
                    }}
                  >
                    {PATTERNS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mag-slider-group">
                  <div className="mag-slider-row">
                    <div className="mag-slider-head">
                      <label htmlFor="mag-shapes-count">Shape density</label>
                      <span className="mag-slider-val">{shapesCount}</span>
                    </div>
                    <input
                      id="mag-shapes-count"
                      type="range"
                      className="sapp-range"
                      min={0}
                      max={50}
                      value={shapesCount}
                      onChange={(e) => setShapesCount(Number(e.target.value))}
                    />
                  </div>

                  <div className="mag-slider-row">
                    <div className="mag-slider-head">
                      <label htmlFor="mag-border-width">Frame thickness</label>
                      <span className="mag-slider-val">{borderWidth}px</span>
                    </div>
                    <input
                      id="mag-border-width"
                      type="range"
                      className="sapp-range"
                      min={0}
                      max={100}
                      value={borderWidth}
                      onChange={(e) => setBorderWidth(Number(e.target.value))}
                    />
                  </div>

                  <div className="mag-slider-row">
                    <div className="mag-slider-head">
                      <label htmlFor="mag-shapes-opacity">Pattern opacity</label>
                      <span className="mag-slider-val">
                        {Math.round(shapesOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      id="mag-shapes-opacity"
                      type="range"
                      className="sapp-range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={shapesOpacity}
                      onChange={(e) => setShapesOpacity(Number(e.target.value))}
                    />
                  </div>

                  <div className="mag-slider-row">
                    <div className="mag-slider-head">
                      <label htmlFor="mag-grid-opacity">Grid lines</label>
                      <span className="mag-slider-val">
                        {Math.round(gridOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      id="mag-grid-opacity"
                      type="range"
                      className="sapp-range"
                      min={0}
                      max={0.8}
                      step={0.01}
                      value={gridOpacity}
                      onChange={(e) => setGridOpacity(Number(e.target.value))}
                    />
                  </div>

                  <div className="mag-slider-row">
                    <div className="mag-slider-head">
                      <label htmlFor="mag-noise-opacity">Paper grain</label>
                      <span className="mag-slider-val">
                        {Math.round(noiseOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      id="mag-noise-opacity"
                      type="range"
                      className="sapp-range"
                      min={0}
                      max={0.5}
                      step={0.01}
                      value={noiseOpacity}
                      onChange={(e) => setNoiseOpacity(Number(e.target.value))}
                    />
                  </div>
                </div>
              </section>
            )}

            {activeTab === 'elements' && (
              <section className="sapp-card" aria-labelledby="mag-elements-h">
                <div className="mag-section-title">
                  <h2 id="mag-elements-h">Graphic elements</h2>
                  <span className="sapp-chip sapp-chip-neutral">
                    {assets.length} placed
                  </span>
                </div>

                <div className="mag-color-actions">
                  <button
                    type="button"
                    className="sapp-btn-soft"
                    onClick={() => addAsset('line')}
                  >
                    <PlusIcon weight="bold" size={15} aria-hidden="true" />
                    Add rule line
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-soft"
                    onClick={() => addAsset('box')}
                  >
                    <PlusIcon weight="bold" size={15} aria-hidden="true" />
                    Add frame box
                  </button>
                </div>

                {assets.length === 0 ? (
                  <div className="mag-empty">
                    Add divider lines or geometric boxes to frame headlines and
                    pull quotes anywhere on the cover.
                  </div>
                ) : (
                  <div className="mag-asset-list">
                    {assets.map((asset, index) => (
                      <div key={asset.id} className="mag-asset-card">
                        <div className="mag-asset-head">
                          <span className="mag-asset-name">
                            {asset.type} #{index + 1}
                          </span>
                          <button
                            type="button"
                            className="mag-icon-btn"
                            aria-label={`Remove ${asset.type} ${index + 1}`}
                            onClick={() => removeAsset(asset.id)}
                          >
                            <TrashIcon weight="bold" size={14} aria-hidden="true" />
                          </button>
                        </div>

                        <div className="mag-slot-grid">
                          <div className="mag-slider-row">
                            <div className="mag-slider-head">
                              <label>X</label>
                              <span className="mag-slider-val">{asset.x}%</span>
                            </div>
                            <input
                              type="range"
                              className="sapp-range"
                              min={0}
                              max={100}
                              value={asset.x}
                              onChange={(e) =>
                                updateAsset(asset.id, 'x', Number(e.target.value))
                              }
                            />
                          </div>

                          <div className="mag-slider-row">
                            <div className="mag-slider-head">
                              <label>Y</label>
                              <span className="mag-slider-val">{asset.y}%</span>
                            </div>
                            <input
                              type="range"
                              className="sapp-range"
                              min={0}
                              max={100}
                              value={asset.y}
                              onChange={(e) =>
                                updateAsset(asset.id, 'y', Number(e.target.value))
                              }
                            />
                          </div>

                          <div className="mag-slider-row">
                            <div className="mag-slider-head">
                              <label>Width</label>
                              <span className="mag-slider-val">
                                {asset.width}%
                              </span>
                            </div>
                            <input
                              type="range"
                              className="sapp-range"
                              min={0.1}
                              max={100}
                              step={0.1}
                              value={asset.width}
                              onChange={(e) =>
                                updateAsset(
                                  asset.id,
                                  'width',
                                  Number(e.target.value),
                                )
                              }
                            />
                          </div>

                          <div className="mag-slider-row">
                            <div className="mag-slider-head">
                              <label>Height</label>
                              <span className="mag-slider-val">
                                {asset.height}%
                              </span>
                            </div>
                            <input
                              type="range"
                              className="sapp-range"
                              min={0.1}
                              max={100}
                              step={0.1}
                              value={asset.height}
                              onChange={(e) =>
                                updateAsset(
                                  asset.id,
                                  'height',
                                  Number(e.target.value),
                                )
                              }
                            />
                          </div>

                          <div className="mag-slider-row">
                            <div className="mag-slider-head">
                              <label>Rotation</label>
                              <span className="mag-slider-val">
                                {asset.rotation}°
                              </span>
                            </div>
                            <input
                              type="range"
                              className="sapp-range"
                              min={0}
                              max={360}
                              value={asset.rotation}
                              onChange={(e) =>
                                updateAsset(
                                  asset.id,
                                  'rotation',
                                  Number(e.target.value),
                                )
                              }
                            />
                          </div>

                          <div className="mag-slider-row">
                            <div className="mag-slider-head">
                              <label>Opacity</label>
                              <span className="mag-slider-val">
                                {Math.round(asset.opacity * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              className="sapp-range"
                              min={0}
                              max={1}
                              step={0.01}
                              value={asset.opacity}
                              onChange={(e) =>
                                updateAsset(
                                  asset.id,
                                  'opacity',
                                  Number(e.target.value),
                                )
                              }
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </aside>

          <div
            className={`mag-preview-col${stickyPreview ? ' is-sticky' : ''}`}
          >
            <section
              className="sapp-stage std-flow"
              aria-labelledby="mag-stage-h"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="mag-stage-h" className="sapp-sr">
                Magazine cover preview
              </h2>

              <div className="mag-stage-bar">
                <div className="mag-stage-chips">
                  <span className="sapp-chip sapp-chip-sage">
                    A4 · 2480 × 3508 px
                  </span>
                  <span className="sapp-chip sapp-chip-neutral">300 DPI</span>
                </div>
                <div className="mag-stage-actions">
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={handleRandomizeAccents}
                  >
                    <ShuffleIcon weight="bold" size={15} aria-hidden="true" />
                    Randomize accents
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={() => setSeed(Math.random())}
                  >
                    <ArrowsClockwiseIcon
                      weight="bold"
                      size={15}
                      aria-hidden="true"
                    />
                    Re-seed
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    aria-pressed={stickyPreview}
                    onClick={() => setStickyPreview((prev) => !prev)}
                  >
                    <PushPinIcon
                      weight={stickyPreview ? 'fill' : 'bold'}
                      size={15}
                      aria-hidden="true"
                    />
                    {stickyPreview ? 'Pinned' : 'Pin'}
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={handleResetCover}
                    title="Reset cover to default Daylight issue"
                  >
                    <TrashIcon weight="bold" size={15} aria-hidden="true" />
                    Reset
                  </button>
                </div>
              </div>

              <div className="mag-canvas-shell">
                <canvas ref={canvasRef} className="mag-canvas" />
              </div>

              <div className="mag-stage-foot">
                <div className="mag-export-row">
                  <button
                    type="button"
                    className="sapp-btn-main"
                    onClick={() => handleDownload('full')}
                  >
                    <DownloadSimpleIcon
                      weight="bold"
                      size={17}
                      aria-hidden="true"
                    />
                    Export cover PNG
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={() => handleDownload('page')}
                  >
                    <DownloadSimpleIcon
                      weight="bold"
                      size={16}
                      aria-hidden="true"
                    />
                    Template only
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={handleCopyPng}
                  >
                    {copiedPng ? (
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
                        Copy PNG
                      </>
                    )}
                  </button>
                </div>
              </div>
            </section>

            <section className="sapp-card" aria-label="Print specifications">
              <div className="mag-info-note">
                <InfoIcon weight="fill" size={20} aria-hidden="true" />
                <span>
                  Exports render directly to a 2480 × 3508 px canvas (A4 at 300
                  DPI). Use <strong>Template only</strong> to save the
                  background, pattern, grid, and border without text or
                  photography.
                </span>
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default MagazinerPage;

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowCounterClockwiseIcon,
  DownloadSimpleIcon,
  UploadSimpleIcon,
  FadersIcon,
  ImageIcon,
  ChartBarIcon,
  ArticleIcon,
  PaletteIcon,
  DiceFiveIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './TcgCardGenerator.css';

// ---------------------------------------------------------------------------
// TCG Card Generator — Studio (Daylight) edition.
// Custom trading card creator with archetype presets, stats randomizer,
// drag-and-drop artwork upload, 20 card palettes, and HD PNG export.
// ---------------------------------------------------------------------------

const backgroundOptions = [
  {
    value: 'Techno 1',
    label: 'Cyberpunk (Pink / Blue)',
    colors: ['#ff00cc', '#333399'],
  },
  {
    value: 'Techno 2',
    label: 'Matrix (Green / Black)',
    colors: ['#00ff00', '#000000'],
  },
  {
    value: 'Techno 3',
    label: 'Synthwave (Purple / Orange)',
    colors: ['#833ab4', '#fd1d1d', '#fcb045'],
  },
  {
    value: 'Techno 4',
    label: 'Industrial (Grey / Cyan)',
    colors: ['#2c3e50', '#4ca1af'],
  },
  {
    value: 'Techno 5',
    label: 'Void (Deep Blue / Cyan)',
    colors: ['#000046', '#1cb5e0'],
  },
  {
    value: 'Techno 6',
    label: 'Neon Hazard (Lime / Slate)',
    colors: ['#39ff14', '#222222'],
  },
  {
    value: 'Techno 7',
    label: 'Code Red (Crimson / Black)',
    colors: ['#8b0000', '#000000'],
  },
  {
    value: 'Techno 8',
    label: 'Electric Blue (Cobalt / Navy)',
    colors: ['#0066ff', '#000033'],
  },
  {
    value: 'Techno 9',
    label: 'Digital Gold (Gold / Charcoal)',
    colors: ['#ffd700', '#1a1a1a'],
  },
  {
    value: 'Techno 10',
    label: 'Dark Matter (Violet / Black)',
    colors: ['#240046', '#000000'],
  },
  {
    value: 'Techno 11',
    label: 'Lights (Ice Blue / Lilac)',
    colors: ['#96C3CE', '#A79AB2'],
  },
  {
    value: 'Techno 12',
    label: 'Holographic Rust (Steel / Amber)',
    colors: ['#2C3E50', '#F39C12'],
  },
  {
    value: 'Techno 13',
    label: 'Void Whisper (Indigo / Lavender)',
    colors: ['#0A031F', '#C6A5D6'],
  },
  {
    value: 'Techno 14',
    label: 'Bio-Hazard (Forest / Neon)',
    colors: ['#1a2a1a', '#39ff14'],
  },
  {
    value: 'Techno 15',
    label: 'Plasma (Crimson / Orange / Gold)',
    colors: ['#800000', '#ff4500', '#ffff00'],
  },
  {
    value: 'Techno 16',
    label: 'Frozen Mainframe (Slate / Ice)',
    colors: ['#0f2027', '#203a43', '#2c5364'],
  },
  {
    value: 'Techno 17',
    label: 'Retrowave Grid (Indigo / Rose)',
    colors: ['#3f5efb', '#fc466b'],
  },
  {
    value: 'Techno 18',
    label: 'Obsidian Glass (Jet / Graphite)',
    colors: ['#000000', '#434343'],
  },
  {
    value: 'Techno 19',
    label: 'Pure Black',
    colors: ['#000000', '#000000'],
  },
  {
    value: 'Techno 20',
    label: 'Cyber Spectrum (6-Color)',
    colors: ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff'],
  },
];

const CARD_ARCHETYPES = [
  {
    id: 'cyber-dragon',
    label: 'Cyber Dragon',
    cardName: 'Cyber Dragon',
    hp: '250',
    background: 'Techno 1',
    generation: 'Gen 5 - Neo Tokyo',
    type: 'Machine / Dragon',
    attack: 'Photon Blast',
    defense: 'Titanium Plating',
    cost: '500 Credits',
    description:
      'A mechanical dragon forged in the neon fires of the cybernetic underworld. It patrols the data streams, incinerating viruses with concentrated light.',
    cardNumber: '001',
  },
  {
    id: 'solar-paladin',
    label: 'Solar Paladin',
    cardName: 'Solar Paladin',
    hp: '320',
    background: 'Techno 9',
    generation: 'Gen 2 - Dawn Citadel',
    type: 'Light / Guardian',
    attack: 'Aegis Flare',
    defense: 'Gilded Bulwark',
    cost: '4 Energy',
    description:
      'Sworn to protect the orbital spires, this armored sentinel channels raw starlight through an indestructible brass shield.',
    cardNumber: '014',
  },
  {
    id: 'void-stalker',
    label: 'Void Stalker',
    cardName: 'Void Stalker',
    hp: '180',
    background: 'Techno 13',
    generation: 'Gen 4 - Rift Sector',
    type: 'Shadow / Rogue',
    attack: 'Phase Cleave',
    defense: 'Mirage Cloak',
    cost: '3 Mana',
    description:
      'Slipping between folded dimensions, it strikes before sensors register movement and vanishes into static.',
    cardNumber: '042',
  },
  {
    id: 'cryo-sentinel',
    label: 'Cryo Sentinel',
    cardName: 'Cryo Sentinel',
    hp: '400',
    background: 'Techno 16',
    generation: 'Gen 1 - Frost Core',
    type: 'Frost / Golem',
    attack: 'Glacier Slam',
    defense: 'Permafrost Shell',
    cost: '6 Cores',
    description:
      'Constructed beneath the polar relays, its sub-zero chassis freezes incoming projectiles on contact.',
    cardNumber: '067',
  },
  {
    id: 'bio-alchemist',
    label: 'Bio Alchemist',
    cardName: 'Bio Alchemist',
    hp: '210',
    background: 'Techno 14',
    generation: 'Gen 3 - Verdant Lab',
    type: 'Bio / Mystic',
    attack: 'Spore Surge',
    defense: 'Regen Carapace',
    cost: '350 Credits',
    description:
      'Cultivating luminescent flora in pressurized vials, it turns toxic spores into restorative armor mid-battle.',
    cardNumber: '083',
  },
  {
    id: 'plasma-phoenix',
    label: 'Plasma Phoenix',
    cardName: 'Plasma Phoenix',
    hp: '290',
    background: 'Techno 15',
    generation: 'Gen 6 - Ignition',
    type: 'Fire / Mythic',
    attack: 'Solar Nova',
    defense: 'Ash Rebirth',
    cost: '5 Cores',
    description:
      'Born from a superheated reactor bloom, its wings scatter embers that reignite fallen allies once per match.',
    cardNumber: '099',
  },
];

const RANDOM_GENERATIONS = [
  'Gen 1 - Origin Core',
  'Gen 2 - Dawn Citadel',
  'Gen 3 - Verdant Lab',
  'Gen 4 - Rift Sector',
  'Gen 5 - Neo Tokyo',
  'Gen 6 - Ignition',
  'Gen 7 - Orbital Fringe',
];

const RANDOM_TYPES = [
  'Machine / Dragon',
  'Light / Guardian',
  'Shadow / Rogue',
  'Frost / Golem',
  'Bio / Mystic',
  'Fire / Mythic',
  'Storm / Tactician',
  'Arcane / Construct',
];

const RANDOM_ATTACKS = [
  'Photon Blast',
  'Aegis Flare',
  'Phase Cleave',
  'Glacier Slam',
  'Solar Nova',
  'Pulse Barrage',
  'Arc Lance',
  'Gravity Crush',
  'Ion Tempest',
];

const RANDOM_DEFENSES = [
  'Titanium Plating',
  'Gilded Bulwark',
  'Mirage Cloak',
  'Permafrost Shell',
  'Regen Carapace',
  'Phase Barrier',
  'Carbon Weave',
  'Static Aegis',
];

const RANDOM_COSTS = [
  '250 Credits',
  '400 Credits',
  '500 Credits',
  '3 Energy',
  '4 Energy',
  '5 Cores',
  '3 Mana',
  '6 Mana',
];

const DEFAULT_ARCHETYPE = CARD_ARCHETYPES[0];

const getGradientCss = (colors) =>
  `linear-gradient(135deg, ${colors.join(', ')})`;

const TcgCardGeneratorPage = () => {
  const { addToast } = useToast();

  // --- Card State ---
  const [cardName, setCardName] = useState(DEFAULT_ARCHETYPE.cardName);
  const [hp, setHp] = useState(DEFAULT_ARCHETYPE.hp);
  const [background, setBackground] = useState(DEFAULT_ARCHETYPE.background);
  const [image, setImage] = useState(null);
  const [imageDimensions, setImageDimensions] = useState(null);
  const [loadedImgElement, setLoadedImgElement] = useState(null);

  const [generation, setGeneration] = useState(DEFAULT_ARCHETYPE.generation);
  const [type, setType] = useState(DEFAULT_ARCHETYPE.type);
  const [attack, setAttack] = useState(DEFAULT_ARCHETYPE.attack);
  const [defense, setDefense] = useState(DEFAULT_ARCHETYPE.defense);
  const [cost, setCost] = useState(DEFAULT_ARCHETYPE.cost);
  const [description, setDescription] = useState(DEFAULT_ARCHETYPE.description);

  const [illustrator, setIllustrator] = useState('Fezcodex');
  const [cardNumber, setCardNumber] = useState(DEFAULT_ARCHETYPE.cardNumber);
  const [totalCards, setTotalCards] = useState('100');

  // --- Studio UI & QoL State ---
  const [activeTab, setActiveTab] = useState('basics');
  const [activeArchetypeId, setActiveArchetypeId] = useState(
    DEFAULT_ARCHETYPE.id,
  );
  const [showGrid, setShowGrid] = useState(true);
  const [exportScale, setExportScale] = useState(3);
  const [isDragging, setIsDragging] = useState(false);

  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  // Preload image object when image string changes
  useEffect(() => {
    if (image) {
      const img = new Image();
      img.src = image;
      img.onload = () => setLoadedImgElement(img);
    } else {
      setLoadedImgElement(null);
    }
  }, [image]);

  const applyArchetype = (preset) => {
    setCardName(preset.cardName);
    setHp(preset.hp);
    setBackground(preset.background);
    setGeneration(preset.generation);
    setType(preset.type);
    setAttack(preset.attack);
    setDefense(preset.defense);
    setCost(preset.cost);
    setDescription(preset.description);
    setCardNumber(preset.cardNumber);
    setActiveArchetypeId(preset.id);
  };

  const handleRandomizeStats = () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const randomHp = String((10 + Math.floor(Math.random() * 36)) * 10);
    setHp(randomHp);
    setGeneration(pick(RANDOM_GENERATIONS));
    setType(pick(RANDOM_TYPES));
    setAttack(pick(RANDOM_ATTACKS));
    setDefense(pick(RANDOM_DEFENSES));
    setCost(pick(RANDOM_COSTS));
    setCardNumber(String(1 + Math.floor(Math.random() * 100)).padStart(3, '0'));
    setActiveArchetypeId(null);
    addToast({
      title: 'Stats randomized',
      message: `Rolled HP ${randomHp} and fresh combat stats.`,
      duration: 2000,
    });
  };

  const handleReset = () => {
    applyArchetype(DEFAULT_ARCHETYPE);
    setIllustrator('Fezcodex');
    setTotalCards('100');
    setShowGrid(true);
  };

  // --- Canvas Drawing Helpers ---
  const drawRoundedRect = (ctx, x, y, width, height, radius) => {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  };

  const wrapText = (ctx, text, x, y, maxWidth, lineHeight) => {
    const words = text.split(' ');
    let line = '';
    let currentY = y;

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      const testWidth = metrics.width;
      if (testWidth > maxWidth && n > 0) {
        ctx.fillText(line, x, currentY);
        line = words[n] + ' ';
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, currentY);
    return currentY + lineHeight;
  };

  // --- Main Draw Logic ---
  const drawCard = useCallback(
    (ctx, logicalWidth, logicalHeight) => {
      ctx.clearRect(0, 0, logicalWidth, logicalHeight);

      const selectedBg =
        backgroundOptions.find((b) => b.value === background) ||
        backgroundOptions[0];

      const gradient = ctx.createLinearGradient(
        0,
        0,
        logicalWidth,
        logicalHeight,
      );
      selectedBg.colors.forEach((color, index) => {
        gradient.addColorStop(
          selectedBg.colors.length > 1
            ? index / (selectedBg.colors.length - 1)
            : 0,
          color,
        );
      });

      ctx.fillStyle = gradient;
      drawRoundedRect(ctx, 0, 0, logicalWidth, logicalHeight, 15);
      ctx.fill();

      // Techno Grid Overlay
      if (showGrid) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        const gridSize = 40;
        for (let x = 0; x < logicalWidth; x += gridSize) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, logicalHeight);
          ctx.stroke();
        }
        for (let y = 0; y < logicalHeight; y += gridSize) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(logicalWidth, y);
          ctx.stroke();
        }
      }

      // Border Pattern
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      drawRoundedRect(ctx, 4, 4, logicalWidth - 8, logicalHeight - 8, 12);
      ctx.stroke();

      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      drawRoundedRect(ctx, 10, 10, logicalWidth - 20, logicalHeight - 20, 10);
      ctx.stroke();

      // Header Bar
      const headerHeight = 50;
      const headerY = 20;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';

      // Left side (Name)
      ctx.beginPath();
      ctx.moveTo(20, headerY);
      ctx.lineTo(logicalWidth - 140, headerY);
      ctx.lineTo(logicalWidth - 120, headerY + headerHeight);
      ctx.lineTo(20, headerY + headerHeight);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#00ffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Right side (HP)
      ctx.beginPath();
      ctx.moveTo(logicalWidth - 110, headerY);
      ctx.lineTo(logicalWidth - 20, headerY);
      ctx.lineTo(logicalWidth - 20, headerY + headerHeight);
      ctx.lineTo(logicalWidth - 130, headerY + headerHeight);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ff0055';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Text: Name
      ctx.fillStyle = '#00ffff';
      ctx.font = 'bold 22px "Arvo", serif';
      ctx.textAlign = 'left';
      ctx.shadowColor = '#00ffff';
      ctx.shadowBlur = 8;
      ctx.fillText(cardName.toUpperCase(), 35, headerY + 32);
      ctx.shadowBlur = 0;

      // Text: HP
      ctx.fillStyle = '#ff0055';
      ctx.font = 'bold 20px "Arvo", serif';
      ctx.textAlign = 'right';
      ctx.shadowColor = '#ff0055';
      ctx.shadowBlur = 8;
      ctx.fillText(`HP ${hp}`, logicalWidth - 35, headerY + 32);
      ctx.shadowBlur = 0;

      // Image Area
      const imgX = 25;
      const imgY = headerY + headerHeight + 15;
      const imgW = logicalWidth - 50;
      const imgH = 200;

      ctx.fillStyle = '#000';
      ctx.fillRect(imgX - 2, imgY - 2, imgW + 4, imgH + 4);

      if (loadedImgElement) {
        const srcRatio = loadedImgElement.width / loadedImgElement.height;
        const destRatio = imgW / imgH;
        let sx, sy, sWidth, sHeight;

        if (srcRatio > destRatio) {
          sHeight = loadedImgElement.height;
          sWidth = loadedImgElement.height * destRatio;
          sx = (loadedImgElement.width - sWidth) / 2;
          sy = 0;
        } else {
          sWidth = loadedImgElement.width;
          sHeight = loadedImgElement.width / destRatio;
          sx = 0;
          sy = (loadedImgElement.height - sHeight) / 2;
        }
        ctx.drawImage(
          loadedImgElement,
          sx,
          sy,
          sWidth,
          sHeight,
          imgX,
          imgY,
          imgW,
          imgH,
        );
      } else {
        ctx.fillStyle = '#222';
        ctx.fillRect(imgX, imgY, imgW, imgH);
        ctx.fillStyle = '#555';
        ctx.font = '16px "Arvo", serif';
        ctx.textAlign = 'center';
        ctx.fillText('UPLOAD IMAGE', logicalWidth / 2, imgY + imgH / 2);
      }

      // Techno corners on image
      ctx.strokeStyle = '#00ffff';
      ctx.lineWidth = 2;
      const cornerSize = 15;
      ctx.beginPath();
      ctx.moveTo(imgX, imgY + cornerSize);
      ctx.lineTo(imgX, imgY);
      ctx.lineTo(imgX + cornerSize, imgY);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(imgX + imgW - cornerSize, imgY);
      ctx.lineTo(imgX + imgW, imgY);
      ctx.lineTo(imgX + imgW, imgY + cornerSize);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(imgX, imgY + imgH - cornerSize);
      ctx.lineTo(imgX, imgY + imgH);
      ctx.lineTo(imgX + cornerSize, imgY + imgH);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(imgX + imgW - cornerSize, imgY + imgH);
      ctx.lineTo(imgX + imgW, imgY + imgH);
      ctx.lineTo(imgX + imgW, imgY + imgH - cornerSize);
      ctx.stroke();

      // Content Fields
      let currentY = imgY + imgH + 20;
      const labelWidth = 100;

      const drawField = (label, value, color = '#fff') => {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(25, currentY, labelWidth, 25);
        ctx.strokeStyle = color;
        ctx.strokeRect(25, currentY, labelWidth, 25);

        ctx.fillStyle = color;
        ctx.font = 'bold 12px "Arvo", serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, 25 + labelWidth / 2, currentY + 17);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fillRect(
          25 + labelWidth + 5,
          currentY,
          logicalWidth - 55 - labelWidth,
          25,
        );

        ctx.font = 'bold 14px "Arvo", serif';
        ctx.textAlign = 'left';

        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.strokeText(value, 25 + labelWidth + 15, currentY + 17);

        ctx.fillStyle = color;
        ctx.fillText(value, 25 + labelWidth + 15, currentY + 17);
        currentY += 35;
      };

      drawField('GENERATION', generation, '#00ff00');
      drawField('TYPE', type, '#ffff00');
      drawField('ATTACK', attack, '#ff0055');
      drawField('DEFENSE', defense, '#00aaff');
      drawField('COST', cost, '#ff9900');

      // Description Field
      currentY += 5;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(25, currentY, logicalWidth - 50, 80);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.strokeRect(25, currentY, logicalWidth - 50, 80);

      ctx.fillStyle = '#ccc';
      ctx.font = '12px "Arvo", serif';
      ctx.textAlign = 'left';
      wrapText(ctx, description, 35, currentY + 20, logicalWidth - 70, 16);

      // Footer
      const footerY = logicalHeight - 20;
      ctx.fillStyle = '#fff';
      ctx.font = '10px "Arvo", serif';
      ctx.textAlign = 'left';
      ctx.fillText(`ILLUS: ${illustrator.toUpperCase()}`, 25, footerY);

      const date = new Date().toLocaleDateString();
      ctx.textAlign = 'right';
      ctx.fillText(
        `${date} | FEZCODEX | ${cardNumber}/${totalCards}`,
        logicalWidth - 25,
        footerY,
      );
    },
    [
      cardName,
      hp,
      background,
      loadedImgElement,
      generation,
      type,
      attack,
      defense,
      cost,
      description,
      illustrator,
      cardNumber,
      totalCards,
      showGrid,
    ],
  );

  // Update preview canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const dpr = window.devicePixelRatio || 1;
    const logicalWidth = 420;
    const logicalHeight = 750;

    canvas.width = logicalWidth * dpr;
    canvas.height = logicalHeight * dpr;

    ctx.save();
    ctx.scale(dpr, dpr);
    drawCard(ctx, logicalWidth, logicalHeight);
    ctx.restore();
  }, [drawCard]);

  const loadImageFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        setImageDimensions({ width: img.width, height: img.height });
        setImage(event.target.result);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) loadImageFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadImageFile(file);
  };

  const handleClearImage = () => {
    setImage(null);
    setImageDimensions(null);
    setLoadedImgElement(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const downloadCard = () => {
    const width = 420;
    const height = 750;
    const outW = width * exportScale;
    const outH = height * exportScale;

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');

    ctx.scale(exportScale, exportScale);
    drawCard(ctx, width, height);

    const safeName = (cardName.trim() || 'tcg_card')
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_|_$/g, '');

    const link = document.createElement('a');
    link.download = `${safeName}_card_${exportScale}x.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();

    addToast({
      title: 'Card exported',
      message: `Saved ${safeName}_card_${exportScale}x.png (${outW} × ${outH}).`,
      duration: 2800,
    });
  };

  const activeBg =
    backgroundOptions.find((b) => b.value === background) ||
    backgroundOptions[0];
  const numericHp = Math.min(500, Math.max(50, parseInt(hp, 10) || 50));

  return (
    <StudioSurface>
      <Seo
        title="TCG Card Generator | Fezcodex"
        description="Create custom trading game cards with bespoke artwork, stats, lore, and high-resolution PNG export."
        keywords={[
          'TCG',
          'card generator',
          'pokemon card',
          'magic card',
          'custom card',
          'maker',
        ]}
      />

      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">CREATIVE · CARD STUDIO</p>
            <h1 className="std-title">TCG card generator</h1>
            <p className="std-intro">
              Craft custom trading cards with your own artwork, battle stats,
              lore, and 20 foil-inspired gradients. Export clean high-resolution
              PNGs.
            </p>
          </div>

          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleRandomizeStats}
            >
              <DiceFiveIcon weight="bold" size={17} aria-hidden="true" />
              Randomize stats
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={downloadCard}
            >
              <DownloadSimpleIcon weight="bold" size={17} aria-hidden="true" />
              Download PNG
            </button>
          </div>
        </header>

        {/* Quick Archetype Presets Bar */}
        <section className="sapp-bar" aria-label="Quick card archetypes">
          <div className="tcg-presets">
            <span className="tcg-presets-label">Card archetypes</span>
            {CARD_ARCHETYPES.map((preset) => {
              const bg =
                backgroundOptions.find((b) => b.value === preset.background) ||
                backgroundOptions[0];
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`tcg-preset-btn${activeArchetypeId === preset.id ? ' is-active' : ''}`}
                  onClick={() => applyArchetype(preset)}
                >
                  <span
                    className="tcg-preset-swatch"
                    style={{ background: getGradientCss(bg.colors) }}
                    aria-hidden="true"
                  />
                  {preset.label}
                </button>
              );
            })}
          </div>
        </section>

        <div className="tcg-layout">
          {/* Left Column: Tabbed Card Editor */}
          <div className="sapp-stack">
            <section className="sapp-card" aria-label="Card editor">
              <div className="sapp-card-head">
                <div
                  className="sapp-tabs"
                  role="tablist"
                  aria-label="Card sections"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'basics'}
                    className={`sapp-tab${activeTab === 'basics' ? ' is-active' : ''}`}
                    onClick={() => setActiveTab('basics')}
                  >
                    <FadersIcon weight="bold" size={15} aria-hidden="true" />
                    Basics &amp; Art
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'stats'}
                    className={`sapp-tab${activeTab === 'stats' ? ' is-active' : ''}`}
                    onClick={() => setActiveTab('stats')}
                  >
                    <ChartBarIcon weight="bold" size={15} aria-hidden="true" />
                    Stats
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'lore'}
                    className={`sapp-tab${activeTab === 'lore' ? ' is-active' : ''}`}
                    onClick={() => setActiveTab('lore')}
                  >
                    <ArticleIcon weight="bold" size={15} aria-hidden="true" />
                    Lore &amp; Set
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'theme'}
                    className={`sapp-tab${activeTab === 'theme' ? ' is-active' : ''}`}
                    onClick={() => setActiveTab('theme')}
                  >
                    <PaletteIcon weight="bold" size={15} aria-hidden="true" />
                    Theme
                  </button>
                </div>

                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleReset}
                  title="Reset card to defaults"
                >
                  <ArrowCounterClockwiseIcon
                    weight="bold"
                    size={14}
                    aria-hidden="true"
                  />
                  Reset
                </button>
              </div>

              {activeTab === 'basics' && (
                <div className="sapp-stack">
                  <div>
                    <label htmlFor="tcg-name" className="sapp-label">
                      Card name
                    </label>
                    <input
                      id="tcg-name"
                      type="text"
                      className="sapp-input"
                      value={cardName}
                      onChange={(e) => {
                        setCardName(e.target.value);
                        setActiveArchetypeId(null);
                      }}
                      placeholder="Cyber Dragon"
                    />
                  </div>

                  <div>
                    <label htmlFor="tcg-hp" className="sapp-label">
                      Hit points (HP)
                    </label>
                    <div className="tcg-hp-row">
                      <input
                        id="tcg-hp"
                        type="text"
                        className="sapp-input is-mono"
                        value={hp}
                        onChange={(e) => {
                          setHp(e.target.value);
                          setActiveArchetypeId(null);
                        }}
                      />
                      <input
                        type="range"
                        min="50"
                        max="500"
                        step="10"
                        value={numericHp}
                        onChange={(e) => {
                          setHp(e.target.value);
                          setActiveArchetypeId(null);
                        }}
                        className="sapp-range"
                        aria-label="Adjust HP slider"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="sapp-label">Card artwork</span>
                    <div
                      className={`tcg-dropzone${isDragging ? ' is-dragging' : ''}`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                    >
                      <div className="tcg-art-info">
                        {image ? (
                          <img
                            src={image}
                            alt="Uploaded card artwork thumbnail"
                            className="tcg-art-thumb"
                          />
                        ) : (
                          <div
                            className="tcg-art-placeholder"
                            aria-hidden="true"
                          >
                            <ImageIcon size={24} weight="duotone" />
                          </div>
                        )}
                        <div className="tcg-art-text">
                          <div className="tcg-art-title">
                            {image ? 'Artwork loaded' : 'Drop an image here'}
                          </div>
                          <div className="tcg-art-meta">
                            {imageDimensions
                              ? `${imageDimensions.width} × ${imageDimensions.height} px · auto-cropped to fit`
                              : 'PNG, JPG, or WebP · landscape works best'}
                          </div>
                        </div>
                      </div>

                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="tcg-file-hidden"
                      />

                      <div className="tcg-art-actions">
                        <button
                          type="button"
                          className="sapp-btn-sm"
                          onClick={triggerFileInput}
                        >
                          <UploadSimpleIcon
                            weight="bold"
                            size={14}
                            aria-hidden="true"
                          />
                          {image ? 'Replace' : 'Upload'}
                        </button>
                        {image && (
                          <button
                            type="button"
                            className="sapp-btn-sm"
                            onClick={handleClearImage}
                            aria-label="Remove uploaded artwork"
                            title="Remove artwork"
                          >
                            <TrashIcon
                              weight="bold"
                              size={14}
                              aria-hidden="true"
                            />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="sapp-toggle"
                    aria-pressed={showGrid}
                    onClick={() => setShowGrid((prev) => !prev)}
                  >
                    <span>Show subtle foil grid overlay on card</span>
                    <span className="sapp-switch" aria-hidden="true" />
                  </button>
                </div>
              )}

              {activeTab === 'stats' && (
                <div className="sapp-stack">
                  <div className="sapp-card-head">
                    <span className="sapp-chip sapp-chip-neutral">
                      Combat attributes
                    </span>
                    <button
                      type="button"
                      className="sapp-btn-sm"
                      onClick={handleRandomizeStats}
                    >
                      <DiceFiveIcon
                        weight="bold"
                        size={14}
                        aria-hidden="true"
                      />
                      Roll random stats
                    </button>
                  </div>

                  <div className="tcg-row-2">
                    <div>
                      <label htmlFor="tcg-gen" className="sapp-label">
                        Generation / Set era
                      </label>
                      <input
                        id="tcg-gen"
                        type="text"
                        className="sapp-input"
                        value={generation}
                        onChange={(e) => {
                          setGeneration(e.target.value);
                          setActiveArchetypeId(null);
                        }}
                      />
                    </div>
                    <div>
                      <label htmlFor="tcg-type" className="sapp-label">
                        Type / Class
                      </label>
                      <input
                        id="tcg-type"
                        type="text"
                        className="sapp-input"
                        value={type}
                        onChange={(e) => {
                          setType(e.target.value);
                          setActiveArchetypeId(null);
                        }}
                      />
                    </div>
                  </div>

                  <div className="tcg-row-2">
                    <div>
                      <label htmlFor="tcg-attack" className="sapp-label">
                        Attack
                      </label>
                      <input
                        id="tcg-attack"
                        type="text"
                        className="sapp-input"
                        value={attack}
                        onChange={(e) => {
                          setAttack(e.target.value);
                          setActiveArchetypeId(null);
                        }}
                      />
                    </div>
                    <div>
                      <label htmlFor="tcg-defense" className="sapp-label">
                        Defense
                      </label>
                      <input
                        id="tcg-defense"
                        type="text"
                        className="sapp-input"
                        value={defense}
                        onChange={(e) => {
                          setDefense(e.target.value);
                          setActiveArchetypeId(null);
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="tcg-cost" className="sapp-label">
                      Cost
                    </label>
                    <input
                      id="tcg-cost"
                      type="text"
                      className="sapp-input"
                      value={cost}
                      onChange={(e) => {
                        setCost(e.target.value);
                        setActiveArchetypeId(null);
                      }}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'lore' && (
                <div className="sapp-stack">
                  <div>
                    <div className="tcg-field-head">
                      <label htmlFor="tcg-desc" className="sapp-label">
                        Flavor text / Ability description
                      </label>
                      <span
                        className={`tcg-char-count${description.length > 180 ? ' is-long' : ''}`}
                      >
                        {description.length} chars
                      </span>
                    </div>
                    <textarea
                      id="tcg-desc"
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value);
                        setActiveArchetypeId(null);
                      }}
                      className="sapp-textarea"
                      style={{ minHeight: 120 }}
                    />
                  </div>

                  <div className="tcg-row-3">
                    <div>
                      <label htmlFor="tcg-card-num" className="sapp-label">
                        Card #
                      </label>
                      <input
                        id="tcg-card-num"
                        type="text"
                        className="sapp-input is-mono"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="tcg-total" className="sapp-label">
                        Set total
                      </label>
                      <input
                        id="tcg-total"
                        type="text"
                        className="sapp-input is-mono"
                        value={totalCards}
                        onChange={(e) => setTotalCards(e.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="tcg-illus" className="sapp-label">
                        Illustrator
                      </label>
                      <input
                        id="tcg-illus"
                        type="text"
                        className="sapp-input"
                        value={illustrator}
                        onChange={(e) => setIllustrator(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'theme' && (
                <div className="sapp-stack">
                  <div className="sapp-card-head">
                    <span className="sapp-label" style={{ marginBottom: 0 }}>
                      Card foil palette ({backgroundOptions.length} styles)
                    </span>
                    <span className="sapp-chip sapp-chip-sage">
                      {activeBg.label.split(' (')[0]}
                    </span>
                  </div>

                  <div className="tcg-theme-grid">
                    {backgroundOptions.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        className={`tcg-theme-btn${background === option.value ? ' is-active' : ''}`}
                        onClick={() => {
                          setBackground(option.value);
                          setActiveArchetypeId(null);
                        }}
                      >
                        <span
                          className="tcg-theme-swatch"
                          style={{ background: getGradientCss(option.colors) }}
                          aria-hidden="true"
                        />
                        <span className="tcg-theme-name">{option.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Live Card Stage */}
          <section
            className="sapp-stage std-flow tcg-stage"
            aria-labelledby="tcg-stage-title"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="tcg-stage-title" className="sapp-sr">
              Card preview
            </h2>

            <div className="tcg-stage-top">
              <span className="tcg-stage-pill">
                <span
                  className="tcg-preset-swatch"
                  style={{ background: getGradientCss(activeBg.colors) }}
                  aria-hidden="true"
                />
                {activeBg.label.split(' (')[0]}
              </span>

              <div
                className="tcg-scale-picker"
                role="group"
                aria-label="Export resolution"
              >
                {[
                  { scale: 2, label: '2× Web' },
                  { scale: 3, label: '3× HD' },
                ].map((item) => (
                  <button
                    key={item.scale}
                    type="button"
                    className={`tcg-scale-btn${exportScale === item.scale ? ' is-active' : ''}`}
                    onClick={() => setExportScale(item.scale)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="tcg-canvas-shell">
              <canvas
                ref={canvasRef}
                className="tcg-canvas"
                aria-label={`Preview of ${cardName || 'custom'} trading card`}
              />
            </div>

            <div className="tcg-stage-controls">
              <button
                type="button"
                className="sapp-btn-main"
                onClick={downloadCard}
              >
                <DownloadSimpleIcon
                  weight="bold"
                  size={17}
                  aria-hidden="true"
                />
                Download PNG ({420 * exportScale} × {750 * exportScale})
              </button>
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={handleRandomizeStats}
              >
                <DiceFiveIcon weight="bold" size={16} aria-hidden="true" />
                Randomize stats
              </button>
            </div>

            <p className="tcg-stage-meta">
              Card #{cardNumber}/{totalCards} · Crisp high-DPI PNG export
            </p>
          </section>
        </div>
      </div>
    </StudioSurface>
  );
};

export default TcgCardGeneratorPage;

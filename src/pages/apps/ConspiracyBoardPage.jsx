import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  PushPinIcon,
  TrashIcon,
  LinkIcon,
  LinkBreakIcon,
  CameraIcon,
  NotePencilIcon,
  TextTIcon,
  DownloadSimpleIcon,
  TagIcon,
  SparkleIcon,
  ArrowCounterClockwiseIcon,
  BroomIcon,
  CursorIcon,
  CheckIcon,
  XIcon,
  CopyIcon,
  UploadSimpleIcon,
  SlidersHorizontalIcon,
  ImageIcon,
  ScissorsIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import domtoimage from 'dom-to-image-more';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useAnimation } from '../../context/AnimationContext';
import '../../styles/StudioApp.css';
import './ConspiracyBoard.css';

const STORAGE_KEY = 'fezcodex_conspiracy_board_v1';
const BOARD_HEIGHT = 640;

const CARD_WIDTHS = {
  note: 204,
  header: 390,
  polaroid: 212,
  pin: 184,
};

const NOTE_COLORS = [
  { id: 'butter', label: 'Butter yellow', value: '#fff4b8' },
  { id: 'peach', label: 'Terracotta peach', value: '#fbd8c8' },
  { id: 'sage', label: 'Sage mint', value: '#d7eadf' },
  { id: 'sky', label: 'Archival blue', value: '#d6e5f3' },
  { id: 'ivory', label: 'Warm ivory', value: '#f6f1e5' },
];

const PIN_COLORS = [
  { id: 'red', label: 'Crimson red', value: '#c92a2a' },
  { id: 'terra', label: 'Terracotta', value: '#c96442' },
  { id: 'brass', label: 'Brass', value: '#d49a2a' },
  { id: 'sage', label: 'Studio sage', value: '#3f7a5c' },
  { id: 'ink', label: 'Charcoal ink', value: '#26211c' },
];

const STRING_COLORS = [
  { id: 'red', label: 'Classic red', value: '#c92a2a' },
  { id: 'terra', label: 'Terracotta twine', value: '#c96442' },
  { id: 'brass', label: 'Brass thread', value: '#d99b26' },
  { id: 'sage', label: 'Sage cord', value: '#3f7a5c' },
  { id: 'ink', label: 'Charcoal yarn', value: '#231f1b' },
];

const BOARD_THEMES = [
  { id: 'cork', label: 'Warm cork', bg: '#936542' },
  { id: 'linen', label: 'Archival linen', bg: '#dfd6c7' },
  { id: 'slate', label: 'Dark felt', bg: '#2b3238' },
];

const PHOTO_MOTIFS = [
  { id: 'radar', label: 'Radar sweep' },
  { id: 'lighthouse', label: 'Coastal beacon' },
  { id: 'blueprint', label: 'Blueprint' },
  { id: 'skyline', label: 'Night skyline' },
  { id: 'fingerprint', label: 'Forensic print' },
];

const PIN_TAGS = ['SUSPECT', 'CLUE', 'LOCATION', 'ALIBI', 'TIMELINE'];

const PRESETS = [
  {
    id: 'hidden-architecture',
    title: 'The Hidden Architecture',
    description:
      'Classic surveillance leads, an unmarked archival capture, and intersecting threads.',
    boardTheme: 'cork',
    stringColor: '#c92a2a',
    items: [
      {
        id: 'ha-header',
        type: 'header',
        kicker: 'CASE FILE · 00-A',
        text: 'PROJECT: UNVEILING THE HIDDEN ARCHITECTURE',
        x: 270,
        y: 26,
        rotation: -1.5,
        pinColor: '#c92a2a',
      },
      {
        id: 'ha-note-1',
        type: 'note',
        text: 'THEY ARE WATCHING\n\nCheck relay tower logs between 01:00 and 03:30.',
        x: 56,
        y: 174,
        color: '#fff4b8',
        rotation: -4,
        pinColor: '#c92a2a',
      },
      {
        id: 'ha-photo-1',
        type: 'polaroid',
        src: '',
        motif: 'radar',
        caption: 'FILE_ID: RADAR-409',
        x: 378,
        y: 162,
        rotation: 4.5,
        pinColor: '#d49a2a',
      },
      {
        id: 'ha-note-2',
        type: 'note',
        text: 'FOLLOW THE WHITE RABBIT\n\nSub-basement door only opens on odd Tuesdays.',
        x: 168,
        y: 416,
        color: '#fbd8c8',
        rotation: 2.5,
        pinColor: '#c92a2a',
      },
      {
        id: 'ha-pin-1',
        type: 'pin',
        badge: 'LOCATION',
        title: 'North Annex',
        text: 'Unlisted blueprint floor between 4 and 5.',
        x: 682,
        y: 230,
        color: '#c96442',
        rotation: -3,
        pinColor: '#3f7a5c',
      },
    ],
    connections: [
      { from: 'ha-note-1', to: 'ha-photo-1' },
      { from: 'ha-photo-1', to: 'ha-note-2' },
      { from: 'ha-photo-1', to: 'ha-pin-1' },
      { from: 'ha-header', to: 'ha-photo-1' },
    ],
  },
  {
    id: 'midnight-lighthouse',
    title: 'The Midnight Lighthouse',
    description:
      'A missing keeper, a silent foghorn at 02:14, and a brass key washed ashore.',
    boardTheme: 'slate',
    stringColor: '#c96442',
    items: [
      {
        id: 'ml-header',
        type: 'header',
        kicker: 'MARITIME INQUIRY · #19',
        text: 'THE MIDNIGHT LIGHTHOUSE',
        x: 280,
        y: 26,
        rotation: 1,
        pinColor: '#d49a2a',
      },
      {
        id: 'ml-photo-1',
        type: 'polaroid',
        src: '',
        motif: 'lighthouse',
        caption: 'POINT VERDE · 02:14',
        x: 72,
        y: 158,
        rotation: -5,
        pinColor: '#c92a2a',
      },
      {
        id: 'ml-note-1',
        type: 'note',
        text: 'LOGBOOK ENTRY #412\n\n"Lamp extinguished from inside. Sea was dead calm."',
        x: 374,
        y: 178,
        color: '#d6e5f3',
        rotation: 2,
        pinColor: '#3f7a5c',
      },
      {
        id: 'ml-pin-1',
        type: 'pin',
        badge: 'CLUE',
        title: 'Stamped Brass Key',
        text: 'Found near Pier 3 with salt corrosion; fits lantern room.',
        x: 670,
        y: 150,
        color: '#d49a2a',
        rotation: 4,
        pinColor: '#d49a2a',
      },
      {
        id: 'ml-pin-2',
        type: 'pin',
        badge: 'TIMELINE',
        title: 'Last Ferry — 23:40',
        text: 'Ticket stub purchased in cash; passenger never boarded.',
        x: 618,
        y: 386,
        color: '#3f7a5c',
        rotation: -2.5,
        pinColor: '#c92a2a',
      },
      {
        id: 'ml-note-2',
        type: 'note',
        text: 'WHO SIGNALED THE TRAWLER?\n\nThree short flashes repeated every 90 seconds.',
        x: 248,
        y: 422,
        color: '#fff4b8',
        rotation: -3,
        pinColor: '#c96442',
      },
    ],
    connections: [
      { from: 'ml-photo-1', to: 'ml-note-1' },
      { from: 'ml-note-1', to: 'ml-pin-1' },
      { from: 'ml-pin-1', to: 'ml-pin-2' },
      { from: 'ml-note-2', to: 'ml-photo-1' },
      { from: 'ml-note-2', to: 'ml-pin-2' },
    ],
  },
  {
    id: 'clockmakers-vault',
    title: "The Clockmaker's Vault",
    description:
      'Stolen escapement schematics, contradictory alibis, and a rooftop sighting.',
    boardTheme: 'linen',
    stringColor: '#c92a2a',
    items: [
      {
        id: 'cv-header',
        type: 'header',
        kicker: 'DOSSIER · HOROLOGY',
        text: "THE CLOCKMAKER'S VAULT",
        x: 274,
        y: 26,
        rotation: -1,
        pinColor: '#26211c',
      },
      {
        id: 'cv-photo-1',
        type: 'polaroid',
        src: '',
        motif: 'blueprint',
        caption: 'ESCAPEMENT · PLATE IV',
        x: 66,
        y: 160,
        rotation: -3.5,
        pinColor: '#c92a2a',
      },
      {
        id: 'cv-photo-2',
        type: 'polaroid',
        src: '',
        motif: 'skyline',
        caption: 'EAST ROOFTOP · 22:05',
        x: 652,
        y: 152,
        rotation: 4,
        pinColor: '#c92a2a',
      },
      {
        id: 'cv-pin-1',
        type: 'pin',
        badge: 'ALIBI',
        title: 'Apprentice Statement',
        text: 'Claims shop closed at 19:00, yet chime struck twice at 22:00.',
        x: 376,
        y: 184,
        color: '#c96442',
        rotation: 1.5,
        pinColor: '#c96442',
      },
      {
        id: 'cv-note-1',
        type: 'note',
        text: 'PAWNSHOP RECEIPT #88\n\nMainspring sold for 40 guilders — ink matches ledger.',
        x: 204,
        y: 418,
        color: '#d7eadf',
        rotation: 3,
        pinColor: '#3f7a5c',
      },
      {
        id: 'cv-pin-2',
        type: 'pin',
        badge: 'SUSPECT',
        title: 'Collector V. Mercer',
        text: 'Bid rejected twice at autumn auction. Owns adjoining loft.',
        x: 526,
        y: 416,
        color: '#26211c',
        rotation: -2.5,
        pinColor: '#d49a2a',
      },
    ],
    connections: [
      { from: 'cv-photo-1', to: 'cv-pin-1' },
      { from: 'cv-pin-1', to: 'cv-photo-2' },
      { from: 'cv-photo-1', to: 'cv-note-1' },
      { from: 'cv-note-1', to: 'cv-pin-2' },
      { from: 'cv-pin-2', to: 'cv-photo-2' },
    ],
  },
];

function clonePreset(preset) {
  return {
    items: preset.items.map((item) => ({ ...item })),
    connections: preset.connections.map((conn) => ({ ...conn })),
    boardTheme: preset.boardTheme,
    stringColor: preset.stringColor,
    presetId: preset.id,
  };
}

function loadSavedState() {
  if (typeof window === 'undefined') {
    return clonePreset(PRESETS[0]);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return clonePreset(PRESETS[0]);
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      !Array.isArray(parsed.items) ||
      !Array.isArray(parsed.connections)
    ) {
      return clonePreset(PRESETS[0]);
    }
    return {
      items: parsed.items,
      connections: parsed.connections,
      boardTheme: BOARD_THEMES.some((t) => t.id === parsed.boardTheme)
        ? parsed.boardTheme
        : 'cork',
      stringColor: parsed.stringColor || '#c92a2a',
      presetId: parsed.presetId || null,
    };
  } catch {
    return clonePreset(PRESETS[0]);
  }
}

function getPinAnchor(item) {
  const width = CARD_WIDTHS[item.type] || 200;
  return {
    x: item.x + width / 2,
    y: item.y + 8,
  };
}

function getStringCurve(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const sag = Math.min(46, Math.max(10, dist * 0.1));
  const cx = (a.x + b.x) / 2;
  const cy = (a.y + b.y) / 2 + sag;
  const midX = 0.25 * a.x + 0.5 * cx + 0.25 * b.x;
  const midY = 0.25 * a.y + 0.5 * cy + 0.25 * b.y;
  return {
    d: `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`,
    midX,
    midY,
  };
}

function compressImageDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => resolve(event.target.result);
      img.onload = () => {
        const maxDim = 720;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(event.target.result);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        } catch {
          resolve(event.target.result);
        }
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function ArchivalPhotoSvg({ motif = 'radar' }) {
  if (motif === 'lighthouse') {
    return (
      <svg
        viewBox="0 0 200 200"
        className="cb-polaroid-img"
        role="img"
        aria-label="Archival coastal lighthouse photograph"
      >
        <defs>
          <linearGradient id="cb-lh-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e1c1a" />
            <stop offset="68%" stopColor="#4c453c" />
            <stop offset="100%" stopColor="#26211c" />
          </linearGradient>
        </defs>
        <rect width="200" height="200" fill="url(#cb-lh-sky)" />
        <polygon points="104,58 200,24 200,90" fill="#f3e5c6" opacity="0.32" />
        <polygon points="96,58 0,34 0,76" fill="#f3e5c6" opacity="0.16" />
        <path d="M0 144 Q50 132 100 142 T200 138 L200 200 L0 200 Z" fill="#1b1815" />
        <path d="M0 162 Q60 155 120 165 T200 159" stroke="#7d7264" strokeWidth="1.5" fill="none" opacity="0.6" />
        <path d="M18 178 Q80 171 140 180 T200 175" stroke="#7d7264" strokeWidth="1.2" fill="none" opacity="0.4" />
        <polygon points="88,145 94,64 106,64 112,145" fill="#d9cebc" />
        <rect x="92" y="50" width="16" height="14" fill="#f7ebd2" />
        <polygon points="89,50 100,38 111,50" fill="#2d261f" />
        <rect x="90" y="92" width="20" height="14" fill="#3a2f26" />
        <circle cx="100" cy="57" r="4" fill="#fff7dd" />
        <text x="12" y="20" fill="#d4c7b0" fontSize="9" fontFamily="monospace" opacity="0.8">
          02:14 · N 44.6°
        </text>
      </svg>
    );
  }

  if (motif === 'blueprint') {
    return (
      <svg
        viewBox="0 0 200 200"
        className="cb-polaroid-img"
        role="img"
        aria-label="Archival mechanical blueprint photograph"
      >
        <rect width="200" height="200" fill="#222a33" />
        {[25, 50, 75, 100, 125, 150, 175].map((n) => (
          <g key={n} stroke="#7c96ad" strokeWidth="0.6" opacity="0.28">
            <line x1={n} y1="0" x2={n} y2="200" />
            <line x1="0" y1={n} x2="200" y2={n} />
          </g>
        ))}
        <circle cx="96" cy="102" r="54" fill="none" stroke="#e4dac8" strokeWidth="1.8" />
        <circle cx="96" cy="102" r="36" fill="none" stroke="#e4dac8" strokeWidth="1.2" strokeDasharray="5 4" />
        <circle cx="96" cy="102" r="12" fill="none" stroke="#e4dac8" strokeWidth="1.8" />
        <circle cx="144" cy="64" r="22" fill="none" stroke="#c8d6e0" strokeWidth="1.4" />
        <line x1="24" y1="102" x2="176" y2="102" stroke="#c8d6e0" strokeWidth="0.8" strokeDasharray="3 3" />
        <line x1="96" y1="24" x2="96" y2="176" stroke="#c8d6e0" strokeWidth="0.8" strokeDasharray="3 3" />
        <circle cx="144" cy="64" r="6" fill="none" stroke="#e4dac8" strokeWidth="1.4" />
        <text x="12" y="186" fill="#d9d1c1" fontSize="9" fontFamily="monospace" opacity="0.85">
          FIG. 04 · ESCAPEMENT
        </text>
      </svg>
    );
  }

  if (motif === 'skyline') {
    return (
      <svg
        viewBox="0 0 200 200"
        className="cb-polaroid-img"
        role="img"
        aria-label="Archival night skyline photograph"
      >
        <rect width="200" height="200" fill="#1d1a18" />
        <circle cx="152" cy="46" r="16" fill="#e9dec7" opacity="0.82" />
        <polygon points="62,200 130,30 162,30 98,200" fill="#efe3c8" opacity="0.09" />
        <rect x="8" y="96" width="38" height="104" fill="#2d2722" />
        <rect x="44" y="64" width="46" height="136" fill="#25201c" />
        <rect x="88" y="108" width="34" height="92" fill="#322b25" />
        <rect x="120" y="78" width="42" height="122" fill="#26211d" />
        <rect x="160" y="114" width="36" height="86" fill="#2e2823" />
        <rect x="54" y="78" width="8" height="10" fill="#e8d6ad" opacity="0.85" />
        <rect x="70" y="98" width="8" height="10" fill="#e8d6ad" opacity="0.65" />
        <rect x="132" y="94" width="8" height="10" fill="#e8d6ad" opacity="0.85" />
        <rect x="146" y="116" width="8" height="10" fill="#e8d6ad" opacity="0.55" />
        <rect x="18" y="118" width="8" height="10" fill="#e8d6ad" opacity="0.6" />
        <text x="12" y="20" fill="#d9cbb3" fontSize="9" fontFamily="monospace" opacity="0.8">
          CAM-07 · ROOFTOP
        </text>
      </svg>
    );
  }

  if (motif === 'fingerprint') {
    return (
      <svg
        viewBox="0 0 200 200"
        className="cb-polaroid-img"
        role="img"
        aria-label="Archival forensic fingerprint photograph"
      >
        <rect width="200" height="200" fill="#e9e1d2" />
        {[18, 28, 38, 48, 58, 68, 78].map((r) => (
          <ellipse
            key={r}
            cx="100"
            cy="104"
            rx={r * 0.78}
            ry={r}
            fill="none"
            stroke="#362c24"
            strokeWidth="2.1"
            strokeDasharray={`${r * 1.4} ${r * 0.25}`}
            opacity="0.72"
          />
        ))}
        <circle cx="118" cy="84" r="14" fill="none" stroke="#9e2a2b" strokeWidth="2" />
        <line x1="128" y1="74" x2="154" y2="48" stroke="#9e2a2b" strokeWidth="1.6" />
        <text x="12" y="186" fill="#463a30" fontSize="9" fontFamily="monospace">
          MATCH · 94.2%
        </text>
      </svg>
    );
  }

  // Default: radar sweep
  return (
    <svg
      viewBox="0 0 200 200"
      className="cb-polaroid-img"
      role="img"
      aria-label="Archival surveillance radar photograph"
    >
      <rect width="200" height="200" fill="#1c231f" />
      <circle cx="100" cy="100" r="78" fill="none" stroke="#85a68e" strokeWidth="1" opacity="0.45" />
      <circle cx="100" cy="100" r="54" fill="none" stroke="#85a68e" strokeWidth="1" opacity="0.4" />
      <circle cx="100" cy="100" r="28" fill="none" stroke="#85a68e" strokeWidth="1" opacity="0.4" />
      <line x1="100" y1="16" x2="100" y2="184" stroke="#85a68e" strokeWidth="0.9" opacity="0.35" />
      <line x1="16" y1="100" x2="184" y2="100" stroke="#85a68e" strokeWidth="0.9" opacity="0.35" />
      <path d="M100 100 L166 56 A78 78 0 0 0 100 22 Z" fill="#a8c9b0" opacity="0.24" />
      <circle cx="136" cy="72" r="4.5" fill="#f3ebd8" />
      <circle cx="136" cy="72" r="11" fill="none" stroke="#f3ebd8" strokeWidth="1.2" opacity="0.6" />
      <circle cx="64" cy="126" r="3" fill="#d9cbb2" opacity="0.7" />
      <text x="12" y="20" fill="#c7d6ca" fontSize="9" fontFamily="monospace" opacity="0.85">
        SECTOR 09 · LIVE
      </text>
    </svg>
  );
}

const ConspiracyBoardPage = () => {
  const { reduceMotion } = useAnimation();
  const initialState = useMemo(() => loadSavedState(), []);

  const [items, setItems] = useState(initialState.items);
  const [connections, setConnections] = useState(initialState.connections);
  const [boardTheme, setBoardTheme] = useState(initialState.boardTheme);
  const [stringColor, setStringColor] = useState(initialState.stringColor);
  const [activePresetId, setActivePresetId] = useState(initialState.presetId);

  const [mode, setMode] = useState('move'); // 'move' | 'string'
  const [selectedId, setSelectedId] = useState(null);
  const [linkingFrom, setLinkingFrom] = useState(null);
  const [pointerPos, setPointerPos] = useState(null);
  const [draggingId, setDraggingId] = useState(null);
  const [pendingAction, setPendingAction] = useState(null); // 'reset' | 'clear-board' | null
  const [isExporting, setIsExporting] = useState(false);
  const [saveState, setSaveState] = useState('saved'); // 'saved' | 'quota'
  const [notice, setNotice] = useState('');

  const boardRef = useRef(null);
  const fileInputRef = useRef(null);
  const replaceFileInputRef = useRef(null);
  const dragRef = useRef(null);
  const zOrderRef = useRef(30);
  const noticeTimerRef = useRef(null);

  const showNotice = useCallback((message) => {
    setNotice(message);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(''), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  // Persist board state cleanly to localStorage.
  useEffect(() => {
    try {
      const payload = {
        version: 1,
        items,
        connections,
        boardTheme,
        stringColor,
        presetId: activePresetId,
        updatedAt: Date.now(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      setSaveState('saved');
    } catch {
      setSaveState('quota');
    }
  }, [items, connections, boardTheme, stringColor, activePresetId]);

  const bringToFront = useCallback((id) => {
    zOrderRef.current += 1;
    const nextZ = zOrderRef.current;
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, z: nextZ } : item)),
    );
  }, []);

  const updateItem = useCallback((id, patch) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }, []);

  const deleteItem = useCallback(
    (id) => {
      setItems((prev) => prev.filter((item) => item.id !== id));
      setConnections((prev) =>
        prev.filter((conn) => conn.from !== id && conn.to !== id),
      );
      if (selectedId === id) setSelectedId(null);
      if (linkingFrom === id) setLinkingFrom(null);
    },
    [selectedId, linkingFrom],
  );

  const toggleLink = useCallback(
    (id) => {
      if (!linkingFrom) {
        setLinkingFrom(id);
        setSelectedId(id);
        return;
      }
      if (linkingFrom === id) {
        setLinkingFrom(null);
        return;
      }
      setConnections((prev) => {
        const exists = prev.find(
          (conn) =>
            (conn.from === linkingFrom && conn.to === id) ||
            (conn.from === id && conn.to === linkingFrom),
        );
        if (exists) {
          showNotice('String removed');
          return prev.filter((conn) => conn !== exists);
        }
        showNotice('String connected');
        return [...prev, { from: linkingFrom, to: id }];
      });
      setLinkingFrom(null);
    },
    [linkingFrom, showNotice],
  );

  const removeConnection = useCallback(
    (fromId, toId) => {
      setConnections((prev) =>
        prev.filter(
          (conn) =>
            !(
              (conn.from === fromId && conn.to === toId) ||
              (conn.from === toId && conn.to === fromId)
            ),
        ),
      );
      showNotice('String snipped');
    },
    [showNotice],
  );

  // Keyboard shortcuts: Escape cancels linking/selection; Delete removes selected card.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (linkingFrom) {
          setLinkingFrom(null);
        } else if (pendingAction) {
          setPendingAction(null);
        } else if (selectedId) {
          setSelectedId(null);
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        const tag = (e.target.tagName || '').toLowerCase();
        if (
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          e.target.isContentEditable
        ) {
          return;
        }
        if (selectedId) {
          e.preventDefault();
          deleteItem(selectedId);
          showNotice('Card removed');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [linkingFrom, pendingAction, selectedId, deleteItem, showNotice]);

  const addItem = useCallback(
    (type, options = {}) => {
      const boardWidth = boardRef.current?.clientWidth || 960;
      const cardWidth = CARD_WIDTHS[type] || 204;
      const maxX = Math.max(40, boardWidth - cardWidth - 36);
      const maxY = BOARD_HEIGHT - 220;

      const x =
        typeof options.x === 'number'
          ? Math.max(16, Math.min(maxX, options.x - cardWidth / 2))
          : Math.round(48 + Math.random() * (maxX - 48));
      const y =
        typeof options.y === 'number'
          ? Math.max(20, Math.min(maxY, options.y - 24))
          : Math.round(64 + Math.random() * Math.max(60, maxY - 64));

      const id = `${type}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      zOrderRef.current += 1;

      const randomNoteColor =
        NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)].value;
      const randomPinColor =
        PIN_COLORS[Math.floor(Math.random() * 4)].value;
      const randomMotif =
        PHOTO_MOTIFS[Math.floor(Math.random() * PHOTO_MOTIFS.length)].id;

      let newItem;
      if (type === 'header') {
        newItem = {
          id,
          type: 'header',
          kicker: 'NEW CASE FILE',
          text: 'TOP SECRET INVESTIGATION',
          x,
          y,
          rotation: Number(((Math.random() - 0.5) * 4).toFixed(1)),
          pinColor: '#c92a2a',
          z: zOrderRef.current,
        };
      } else if (type === 'polaroid') {
        newItem = {
          id,
          type: 'polaroid',
          src: options.src || '',
          motif: options.motif || randomMotif,
          caption: options.caption || `FILE_ID: ${id.slice(-5).toUpperCase()}`,
          x,
          y,
          rotation: Number(((Math.random() - 0.5) * 10).toFixed(1)),
          pinColor: randomPinColor,
          z: zOrderRef.current,
        };
      } else if (type === 'pin') {
        newItem = {
          id,
          type: 'pin',
          badge: PIN_TAGS[Math.floor(Math.random() * PIN_TAGS.length)],
          title: 'Key Lead',
          text: 'Add suspect, timestamp, or cross-reference.',
          x,
          y,
          color: '#c96442',
          rotation: Number(((Math.random() - 0.5) * 8).toFixed(1)),
          pinColor: randomPinColor,
          z: zOrderRef.current,
        };
      } else {
        newItem = {
          id,
          type: 'note',
          text: options.text || 'New evidence note...',
          x,
          y,
          color: randomNoteColor,
          rotation: Number(((Math.random() - 0.5) * 10).toFixed(1)),
          pinColor: randomPinColor,
          z: zOrderRef.current,
        };
      }

      setItems((prev) => [...prev, newItem]);
      setSelectedId(id);
      setActivePresetId(null);
      setPendingAction(null);
      return id;
    },
    [],
  );

  const duplicateSelected = useCallback(() => {
    const source = items.find((item) => item.id === selectedId);
    if (!source) return;
    const boardWidth = boardRef.current?.clientWidth || 960;
    const cardWidth = CARD_WIDTHS[source.type] || 204;
    const copyId = `${source.type}-${Date.now()}`;
    zOrderRef.current += 1;
    const copy = {
      ...source,
      id: copyId,
      x: Math.min(boardWidth - cardWidth - 16, source.x + 28),
      y: Math.min(BOARD_HEIGHT - 120, source.y + 28),
      z: zOrderRef.current,
    };
    setItems((prev) => [...prev, copy]);
    setSelectedId(copyId);
    showNotice('Card duplicated');
  }, [items, selectedId, showNotice]);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageDataUrl(file);
      const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 22);
      addItem('polaroid', {
        src: dataUrl,
        caption: cleanName.toUpperCase() || 'UPLOADED EVIDENCE',
      });
      showNotice('Photo pinned to board');
    } catch {
      showNotice('Could not read that image');
    }
  };

  const handleReplacePhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedId) return;
    try {
      const dataUrl = await compressImageDataUrl(file);
      updateItem(selectedId, { src: dataUrl });
      showNotice('Photo updated');
    } catch {
      showNotice('Could not read that image');
    }
  };

  const handleCardPointerDown = (e, item) => {
    if (e.target.closest('button')) {
      return;
    }

    if (mode === 'string' || linkingFrom) {
      e.preventDefault();
      e.stopPropagation();
      toggleLink(item.id);
      return;
    }

    if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') {
      setSelectedId(item.id);
      bringToFront(item.id);
      return;
    }

    e.stopPropagation();
    e.preventDefault();
    setSelectedId(item.id);
    bringToFront(item.id);
    setDraggingId(item.id);
    dragRef.current = {
      id: item.id,
      type: item.type,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: item.x,
      originY: item.y,
    };
  };

  useEffect(() => {
    if (!draggingId) return undefined;

    const onWindowMove = (e) => {
      const rect = boardRef.current?.getBoundingClientRect();
      if (!dragRef.current || !rect) return;
      const { id, type, startClientX, startClientY, originX, originY } =
        dragRef.current;
      const cardWidth = CARD_WIDTHS[type] || 204;
      const dx = e.clientX - startClientX;
      const dy = e.clientY - startClientY;
      const maxX = Math.max(16, rect.width - cardWidth - 12);
      const maxY = BOARD_HEIGHT - 74;
      const nextX = Math.round(Math.max(12, Math.min(maxX, originX + dx)));
      const nextY = Math.round(Math.max(14, Math.min(maxY, originY + dy)));

      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, x: nextX, y: nextY } : item,
        ),
      );
    };

    const onWindowUp = () => {
      dragRef.current = null;
      setDraggingId(null);
    };

    window.addEventListener('pointermove', onWindowMove);
    window.addEventListener('pointerup', onWindowUp);
    return () => {
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
    };
  }, [draggingId]);

  const handleBoardPointerMove = (e) => {
    if (!linkingFrom) return;
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPointerPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleBoardDoubleClick = (e) => {
    if (e.target !== boardRef.current && !e.target.classList.contains('cb-items-layer')) {
      return;
    }
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;
    addItem('note', {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
    showNotice('Sticky note pinned');
  };

  const loadPreset = (preset) => {
    const next = clonePreset(preset);
    setItems(next.items);
    setConnections(next.connections);
    setBoardTheme(next.boardTheme);
    setStringColor(next.stringColor);
    setActivePresetId(next.presetId);
    setSelectedId(null);
    setLinkingFrom(null);
    setPendingAction(null);
    showNotice(`Loaded "${preset.title}"`);
  };

  const handleClearStrings = () => {
    if (connections.length === 0) return;
    setConnections([]);
    setLinkingFrom(null);
    showNotice('All strings cleared');
  };

  const confirmPendingAction = () => {
    if (pendingAction === 'reset') {
      loadPreset(PRESETS[0]);
    } else if (pendingAction === 'clear-board') {
      setItems([]);
      setConnections([]);
      setSelectedId(null);
      setLinkingFrom(null);
      setActivePresetId(null);
      setPendingAction(null);
      showNotice('Corkboard cleared');
    }
  };

  const downloadBoard = async () => {
    if (!boardRef.current || isExporting) return;
    setIsExporting(true);
    setLinkingFrom(null);

    // Wait two animation frames so export classes & static text mirrors paint cleanly.
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );

    const node = boardRef.current;
    const width = node.scrollWidth;
    const height = node.scrollHeight;
    const activeTheme =
      BOARD_THEMES.find((t) => t.id === boardTheme) || BOARD_THEMES[0];

    try {
      let dataUrl;
      try {
        dataUrl = await domtoimage.toPng(node, {
          quality: 1,
          bgcolor: activeTheme.bg,
          width: width * 2,
          height: height * 2,
          style: {
            transform: 'scale(2)',
            transformOrigin: 'top left',
            width: `${width}px`,
            height: `${height}px`,
          },
        });
      } catch {
        dataUrl = await domtoimage.toPng(node, {
          quality: 1,
          bgcolor: activeTheme.bg,
          width,
          height,
        });
      }

      const link = document.createElement('a');
      link.download = `conspiracy-board-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      showNotice('Board exported as PNG');
    } catch {
      showNotice('PNG export failed — try again');
    } finally {
      setIsExporting(false);
    }
  };

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) || null,
    [items, selectedId],
  );

  const linkingSourceItem = useMemo(
    () => items.find((item) => item.id === linkingFrom) || null,
    [items, linkingFrom],
  );

  const connectedItemCount = useMemo(() => {
    const ids = new Set();
    connections.forEach((c) => {
      ids.add(c.from);
      ids.add(c.to);
    });
    return ids.size;
  }, [connections]);

  return (
    <StudioSurface>
      <Seo
        title="The Conspiracy Board | Fezcodex"
        description="Connect the dots, find the truth. A digital corkboard for your wildest theories."
        keywords={[
          'conspiracy',
          'detective',
          'board',
          'mindmap',
          'red string',
          'theory',
        ]}
      />

      <div className="std-page sapp cb-app">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">CREATIVE · EVIDENCE BOARD</p>
            <h1 className="std-title">Conspiracy board</h1>
            <p className="std-intro">
              Pin notes, archival photos, and clue tags onto a tactile
              corkboard, then connect leads with red twine and export your case
              as a crisp PNG.
            </p>
          </div>
          <div className="sapp-head-actions">
            <span
              className={`sapp-chip ${
                saveState === 'quota' ? 'sapp-chip-terra' : 'sapp-chip-sage'
              }`}
              title="Board saves automatically to this browser"
            >
              {saveState === 'quota' ? (
                <>
                  <WarningCircleIcon weight="bold" aria-hidden="true" />
                  Storage full
                </>
              ) : (
                <>
                  <CheckIcon weight="bold" aria-hidden="true" />
                  Auto-saved
                </>
              )}
            </span>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={downloadBoard}
              disabled={isExporting}
            >
              <DownloadSimpleIcon weight="bold" aria-hidden="true" />
              {isExporting ? 'Exporting…' : 'Export PNG'}
            </button>
          </div>
        </header>

        {/* Primary Studio Toolbar */}
        <div
          className="sapp-bar cb-toolbar"
          role="toolbar"
          aria-label="Evidence board controls"
        >
          <div className="cb-toolbar-group">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => {
                addItem('note');
                showNotice('Sticky note pinned');
              }}
            >
              <NotePencilIcon weight="bold" aria-hidden="true" />
              Add note
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => {
                addItem('polaroid');
                showNotice('Photo card pinned');
              }}
            >
              <ImageIcon weight="bold" aria-hidden="true" />
              Add photo
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => fileInputRef.current?.click()}
            >
              <CameraIcon weight="bold" aria-hidden="true" />
              Upload photo
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => {
                addItem('pin');
                showNotice('Pin tag added');
              }}
            >
              <TagIcon weight="bold" aria-hidden="true" />
              Add pin card
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => {
                addItem('header');
                showNotice('Case header added');
              }}
            >
              <TextTIcon weight="bold" aria-hidden="true" />
              Add header
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageUpload}
              accept="image/*"
              className="cb-hidden-input"
            />
            <input
              type="file"
              ref={replaceFileInputRef}
              onChange={handleReplacePhoto}
              accept="image/*"
              className="cb-hidden-input"
            />
          </div>

          <div className="cb-toolbar-group">
            <div className="sapp-tabs" role="group" aria-label="Pointer mode">
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={mode === 'move'}
                onClick={() => {
                  setMode('move');
                  setLinkingFrom(null);
                }}
              >
                <CursorIcon weight="bold" aria-hidden="true" />
                Move
              </button>
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={mode === 'string'}
                onClick={() => setMode('string')}
              >
                <LinkIcon weight="bold" aria-hidden="true" />
                String
              </button>
            </div>

            <span className="cb-toolbar-divider" aria-hidden="true" />

            <button
              type="button"
              className="sapp-btn-sm"
              onClick={handleClearStrings}
              disabled={connections.length === 0}
              title="Remove all strings while keeping cards"
            >
              <ScissorsIcon weight="bold" aria-hidden="true" />
              Clear strings
            </button>
            <button
              type="button"
              className="sapp-btn-sm"
              onClick={() =>
                setPendingAction(pendingAction === 'reset' ? null : 'reset')
              }
            >
              <ArrowCounterClockwiseIcon weight="bold" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>

        {/* Inline confirmation banner (replaces browser confirm) */}
        {pendingAction && (
          <div
            className="cb-confirm-bar"
            role="alert"
            style={{ marginBottom: 16 }}
          >
            <span>
              {pendingAction === 'reset'
                ? 'Reset the corkboard to the starter Hidden Architecture mystery? Unsaved edits will be replaced.'
                : 'Clear every card and string from this corkboard?'}
            </span>
            <div className="cb-toolbar-group">
              <button
                type="button"
                className="sapp-btn-terra"
                onClick={confirmPendingAction}
              >
                {pendingAction === 'reset' ? 'Yes, reset board' : 'Yes, clear all'}
              </button>
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={() => setPendingAction(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Corkboard Studio Stage */}
        <section
          className="sapp-stage std-flow cb-stage"
          aria-labelledby="cb-stage-heading"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="cb-stage-heading" className="sapp-sr">
            Evidence corkboard canvas
          </h2>

          <div className="cb-stage-bar">
            <div className="cb-stage-meta">
              <span className="sapp-chip sapp-chip-neutral">
                <PushPinIcon weight="fill" aria-hidden="true" />
                {items.length} {items.length === 1 ? 'card' : 'cards'}
              </span>
              <span className="sapp-chip sapp-chip-terra">
                <LinkIcon weight="bold" aria-hidden="true" />
                {connections.length}{' '}
                {connections.length === 1 ? 'string' : 'strings'}
              </span>
              {notice && (
                <span className="sapp-chip sapp-chip-sage" role="status">
                  {notice}
                </span>
              )}
            </div>

            {linkingFrom ? (
              <p className="cb-stage-hint is-linking" role="status">
                Click another card to tie or untie a string
                <button
                  type="button"
                  className="cb-stage-hint-cancel"
                  onClick={() => setLinkingFrom(null)}
                >
                  Cancel
                </button>
              </p>
            ) : (
              <p className="cb-stage-hint">
                {mode === 'string'
                  ? 'String mode: click any two cards to connect them, or click a string to snip it.'
                  : 'Drag cards to arrange · double-click board for a quick note · click a string to snip it.'}
              </p>
            )}
          </div>

          <div
            className={`cb-board-frame${
              boardTheme === 'linen'
                ? ' is-linen'
                : boardTheme === 'slate'
                  ? ' is-slate'
                  : ''
            }`}
          >
            <div className="cb-board-scroll">
              <div
                ref={boardRef}
                className={`cb-board is-theme-${boardTheme}${
                  mode === 'string' || linkingFrom ? ' is-string-mode' : ''
                }${isExporting ? ' is-exporting' : ''}`}
                onPointerMove={handleBoardPointerMove}
                onPointerDown={(e) => {
                  if (
                    e.target === boardRef.current ||
                    e.target.classList.contains('cb-items-layer')
                  ) {
                    setSelectedId(null);
                    if (linkingFrom) setLinkingFrom(null);
                  }
                }}
                onDoubleClick={handleBoardDoubleClick}
              >
                {/* Pinned Evidence Cards */}
                <div className="cb-items-layer">
                  <AnimatePresence>
                    {items.map((item) => {
                      const isSelected = selectedId === item.id;
                      const isLinkingSource = linkingFrom === item.id;
                      const isDragging = draggingId === item.id;
                      const pinBg = item.pinColor || '#c92a2a';

                      return (
                        <motion.div
                          key={item.id}
                          initial={
                            reduceMotion
                              ? false
                              : { scale: 0.88, opacity: 0, rotate: item.rotation }
                          }
                          animate={{
                            scale: 1,
                            opacity: 1,
                            rotate: item.rotation,
                          }}
                          exit={
                            reduceMotion
                              ? { opacity: 0 }
                              : { scale: 0.85, opacity: 0 }
                          }
                          transition={{ duration: reduceMotion ? 0 : 0.18 }}
                          onPointerDown={(e) => handleCardPointerDown(e, item)}
                          className={`cb-item cb-card-${item.type}${
                            isSelected ? ' is-selected' : ''
                          }${isLinkingSource ? ' is-linking-source' : ''}${
                            isDragging ? ' is-dragging' : ''
                          }`}
                          style={{
                            left: item.x,
                            top: item.y,
                            backgroundColor:
                              item.type === 'note'
                                ? item.color || '#fff4b8'
                                : undefined,
                            '--cb-tag-stripe':
                              item.type === 'pin'
                                ? item.color || '#c96442'
                                : undefined,
                            zIndex: isDragging ? 999 : item.z || 20,
                          }}
                        >
                          {/* Pushpin anchor */}
                          <span
                            className="cb-pin"
                            style={{ backgroundColor: pinBg }}
                            aria-hidden="true"
                          />

                          {item.type === 'header' && (
                            <>
                              <span className="cb-header-kicker">
                                {item.kicker || 'CASE FILE'}
                              </span>
                              <textarea
                                className="cb-header-input cb-live-field"
                                value={item.text}
                                rows={2}
                                aria-label="Case header text"
                                onChange={(e) =>
                                  updateItem(item.id, { text: e.target.value })
                                }
                              />
                              <div className="cb-header-input cb-export-mirror">
                                {item.text}
                              </div>
                            </>
                          )}

                          {item.type === 'note' && (
                            <>
                              <textarea
                                className="cb-note-input cb-live-field"
                                value={item.text}
                                rows={4}
                                placeholder="Write a lead..."
                                aria-label="Sticky note text"
                                onChange={(e) =>
                                  updateItem(item.id, { text: e.target.value })
                                }
                              />
                              <div className="cb-note-input cb-export-mirror">
                                {item.text}
                              </div>
                            </>
                          )}

                          {item.type === 'polaroid' && (
                            <>
                              <div className="cb-polaroid-frame">
                                {item.src ? (
                                  <img
                                    src={item.src}
                                    alt={item.caption || 'Pinned evidence photo'}
                                    className="cb-polaroid-img"
                                    draggable={false}
                                  />
                                ) : (
                                  <ArchivalPhotoSvg motif={item.motif} />
                                )}
                                <div className="cb-polaroid-vignette" />
                              </div>
                              <input
                                type="text"
                                className="cb-polaroid-caption cb-live-field"
                                value={item.caption || ''}
                                placeholder="FILE_ID..."
                                aria-label="Photo caption"
                                onChange={(e) =>
                                  updateItem(item.id, {
                                    caption: e.target.value,
                                  })
                                }
                              />
                              <div className="cb-polaroid-caption cb-export-mirror">
                                {item.caption || ''}
                              </div>
                            </>
                          )}

                          {item.type === 'pin' && (
                            <>
                              <span className="cb-pin-badge">
                                <PushPinIcon weight="fill" size={11} aria-hidden="true" />
                                {item.badge || 'CLUE'}
                              </span>
                              <input
                                type="text"
                                className="cb-pin-title-input cb-live-field"
                                value={item.title || ''}
                                placeholder="Lead title..."
                                aria-label="Pin card title"
                                onChange={(e) =>
                                  updateItem(item.id, { title: e.target.value })
                                }
                              />
                              <div className="cb-pin-title-input cb-export-mirror">
                                {item.title || ''}
                              </div>
                              <textarea
                                className="cb-pin-meta-input cb-live-field"
                                value={item.text || ''}
                                rows={3}
                                placeholder="Short clue details..."
                                aria-label="Pin card details"
                                onChange={(e) =>
                                  updateItem(item.id, { text: e.target.value })
                                }
                              />
                              <div className="cb-pin-meta-input cb-export-mirror">
                                {item.text || ''}
                              </div>
                            </>
                          )}

                          {/* Quick card actions */}
                          <div className="cb-card-actions">
                            <button
                              type="button"
                              className={`cb-action-btn${
                                isLinkingSource ? ' is-active' : ''
                              }`}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleLink(item.id);
                              }}
                              title={
                                isLinkingSource
                                  ? 'Cancel string'
                                  : linkingFrom
                                    ? 'Connect string here'
                                    : 'Tie red string from this card'
                              }
                              aria-label="Connect string"
                            >
                              {isLinkingSource ? (
                                <XIcon size={14} weight="bold" />
                              ) : (
                                <LinkBreakIcon size={14} weight="bold" />
                              )}
                            </button>

                            {item.type === 'polaroid' && (
                              <button
                                type="button"
                                className="cb-action-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedId(item.id);
                                  replaceFileInputRef.current?.click();
                                }}
                                title="Upload photo into this frame"
                                aria-label="Upload photo"
                              >
                                <UploadSimpleIcon size={14} weight="bold" />
                              </button>
                            )}

                            <button
                              type="button"
                              className="cb-action-btn is-danger"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteItem(item.id);
                                showNotice('Card removed');
                              }}
                              title="Remove card"
                              aria-label="Delete card"
                            >
                              <TrashIcon size={14} weight="bold" />
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>

                {/* Red String SVG Overlay (above pins, interactive hit paths for snipping) */}
                <svg
                  className="cb-strings-layer"
                  aria-label="Evidence connection strings"
                >
                  {connections.map((conn) => {
                    const from = items.find((it) => it.id === conn.from);
                    const to = items.find((it) => it.id === conn.to);
                    if (!from || !to) return null;
                    const a = getPinAnchor(from);
                    const b = getPinAnchor(to);
                    const { d, midX, midY } = getStringCurve(a, b);
                    return (
                      <g
                        key={`${conn.from}-${conn.to}`}
                        className="cb-string-group"
                      >
                        <path
                          d={d}
                          className="cb-string-shadow"
                          transform="translate(0, 3)"
                        />
                        <path
                          d={d}
                          className="cb-string-path"
                          stroke={stringColor}
                        />
                        <path
                          d={d}
                          className="cb-string-hit"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeConnection(conn.from, conn.to);
                          }}
                        >
                          <title>Click to snip string</title>
                        </path>
                        <g
                          className="cb-string-cut-badge"
                          transform={`translate(${midX}, ${midY})`}
                        >
                          <circle r="11" fill="#16130f" />
                          <line
                            x1="-4"
                            y1="-4"
                            x2="4"
                            y2="4"
                            stroke="#fff"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                          <line
                            x1="4"
                            y1="-4"
                            x2="-4"
                            y2="4"
                            stroke="#fff"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                        </g>
                      </g>
                    );
                  })}

                  {/* Live string preview while connecting */}
                  {linkingSourceItem && pointerPos && (
                    <path
                      className="cb-preview-line"
                      stroke={stringColor}
                      d={
                        getStringCurve(
                          getPinAnchor(linkingSourceItem),
                          pointerPos,
                        ).d
                      }
                    />
                  )}
                </svg>

                {/* Empty state hint */}
                {items.length === 0 && (
                  <div className="cb-empty-overlay">
                    <div className="cb-empty-pill">
                      <strong>Blank corkboard</strong>
                      <p>
                        Add a note, photo, or pin card above—or double-click
                        anywhere on the board to pin your first clue.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Studio Panels: Selected Card Inspector & Mystery Presets */}
        <div className="sapp-grid cb-panels">
          {/* Card Inspector / Board Overview */}
          <section
            className="sapp-card"
            aria-labelledby="cb-inspector-heading"
          >
            <div className="sapp-card-head">
              <h2 id="cb-inspector-heading">
                {selectedItem ? 'Selected card' : 'Board styling & stats'}
              </h2>
              {selectedItem ? (
                <span className="sapp-chip sapp-chip-brass">
                  <SlidersHorizontalIcon weight="bold" aria-hidden="true" />
                  {selectedItem.type === 'polaroid'
                    ? 'Photo card'
                    : selectedItem.type === 'pin'
                      ? 'Pin tag'
                      : selectedItem.type === 'header'
                        ? 'Case header'
                        : 'Sticky note'}
                </span>
              ) : (
                <span className="sapp-chip sapp-chip-neutral">
                  Click any card to customize
                </span>
              )}
            </div>

            {selectedItem ? (
              <>
                <div className="cb-inspector-grid">
                  {selectedItem.type === 'note' && (
                    <div>
                      <span className="sapp-label">Paper tint</span>
                      <div className="cb-swatch-row">
                        {NOTE_COLORS.map((swatch) => (
                          <button
                            key={swatch.id}
                            type="button"
                            className="cb-swatch"
                            style={{ backgroundColor: swatch.value }}
                            aria-label={swatch.label}
                            aria-pressed={selectedItem.color === swatch.value}
                            onClick={() =>
                              updateItem(selectedItem.id, {
                                color: swatch.value,
                              })
                            }
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedItem.type === 'pin' && (
                    <>
                      <div>
                        <span className="sapp-label">Tag accent</span>
                        <div className="cb-swatch-row">
                          {PIN_COLORS.map((swatch) => (
                            <button
                              key={swatch.id}
                              type="button"
                              className="cb-swatch"
                              style={{ backgroundColor: swatch.value }}
                              aria-label={swatch.label}
                              aria-pressed={selectedItem.color === swatch.value}
                              onClick={() =>
                                updateItem(selectedItem.id, {
                                  color: swatch.value,
                                })
                              }
                            />
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="sapp-label">Category label</span>
                        <div className="cb-swatch-row">
                          {PIN_TAGS.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              className="sapp-pill"
                              aria-pressed={selectedItem.badge === tag}
                              onClick={() =>
                                updateItem(selectedItem.id, { badge: tag })
                              }
                            >
                              {tag}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {selectedItem.type === 'header' && (
                    <div>
                      <label htmlFor="cb-kicker-input" className="sapp-label">
                        Case label
                      </label>
                      <input
                        id="cb-kicker-input"
                        type="text"
                        className="sapp-input"
                        value={selectedItem.kicker || ''}
                        placeholder="CASE FILE · 01"
                        onChange={(e) =>
                          updateItem(selectedItem.id, {
                            kicker: e.target.value,
                          })
                        }
                      />
                    </div>
                  )}

                  {selectedItem.type === 'polaroid' && (
                    <div>
                      <span className="sapp-label">Archival image</span>
                      <div className="cb-swatch-row">
                        {PHOTO_MOTIFS.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            className="sapp-pill"
                            aria-pressed={
                              !selectedItem.src && selectedItem.motif === m.id
                            }
                            onClick={() =>
                              updateItem(selectedItem.id, {
                                src: '',
                                motif: m.id,
                              })
                            }
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <span className="sapp-label">Pushpin color</span>
                    <div className="cb-swatch-row">
                      {PIN_COLORS.map((swatch) => (
                        <button
                          key={swatch.id}
                          type="button"
                          className="cb-swatch"
                          style={{ backgroundColor: swatch.value }}
                          aria-label={swatch.label}
                          aria-pressed={
                            (selectedItem.pinColor || '#c92a2a') ===
                            swatch.value
                          }
                          onClick={() =>
                            updateItem(selectedItem.id, {
                              pinColor: swatch.value,
                            })
                          }
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="cb-tilt-slider" className="sapp-label">
                      Pin tilt
                    </label>
                    <div className="cb-range-row">
                      <input
                        id="cb-tilt-slider"
                        type="range"
                        className="sapp-range"
                        min={-14}
                        max={14}
                        step={0.5}
                        value={selectedItem.rotation || 0}
                        onChange={(e) =>
                          updateItem(selectedItem.id, {
                            rotation: Number(e.target.value),
                          })
                        }
                      />
                      <span className="cb-range-val">
                        {selectedItem.rotation || 0}°
                      </span>
                    </div>
                  </div>
                </div>

                <div className="cb-inspector-actions">
                  <button
                    type="button"
                    className="sapp-btn-soft"
                    onClick={() => toggleLink(selectedItem.id)}
                  >
                    <LinkIcon weight="bold" aria-hidden="true" />
                    {linkingFrom === selectedItem.id
                      ? 'Cancel string'
                      : 'Tie string'}
                  </button>
                  {selectedItem.type === 'polaroid' && (
                    <button
                      type="button"
                      className="sapp-btn-soft"
                      onClick={() => replaceFileInputRef.current?.click()}
                    >
                      <UploadSimpleIcon weight="bold" aria-hidden="true" />
                      Upload photo
                    </button>
                  )}
                  <button
                    type="button"
                    className="sapp-btn-soft"
                    onClick={duplicateSelected}
                  >
                    <CopyIcon weight="bold" aria-hidden="true" />
                    Duplicate
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => updateItem(selectedItem.id, { rotation: 0 })}
                  >
                    Straighten
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => {
                      deleteItem(selectedItem.id);
                      showNotice('Card removed');
                    }}
                  >
                    <TrashIcon weight="bold" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </>
            ) : (
              <>
                <dl className="sapp-stats">
                  <div>
                    <dt>Pinned items</dt>
                    <dd>{items.length}</dd>
                  </div>
                  <div>
                    <dt>Red strings</dt>
                    <dd>{connections.length}</dd>
                  </div>
                  <div>
                    <dt>Linked cards</dt>
                    <dd>{connectedItemCount}</dd>
                  </div>
                </dl>

                <div className="cb-inspector-grid">
                  <div>
                    <span className="sapp-label">String color</span>
                    <div className="cb-swatch-row">
                      {STRING_COLORS.map((swatch) => (
                        <button
                          key={swatch.id}
                          type="button"
                          className="cb-swatch"
                          style={{ backgroundColor: swatch.value }}
                          aria-label={swatch.label}
                          aria-pressed={stringColor === swatch.value}
                          onClick={() => setStringColor(swatch.value)}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="sapp-label">Board surface</span>
                    <div className="cb-swatch-row">
                      {BOARD_THEMES.map((theme) => (
                        <button
                          key={theme.id}
                          type="button"
                          className="sapp-pill"
                          aria-pressed={boardTheme === theme.id}
                          onClick={() => setBoardTheme(theme.id)}
                        >
                          {theme.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <ul className="cb-tips-list">
                  <li>
                    <strong>Quick pin:</strong> double-click any open spot on
                    the corkboard to drop a sticky note.
                  </li>
                  <li>
                    <strong>Snip a string:</strong> hover any red thread and
                    click it to cut just that connection.
                  </li>
                  <li>
                    <strong>Shortcuts:</strong> press{' '}
                    <kbd className="sapp-kbd">Esc</kbd> to cancel linking or{' '}
                    <kbd className="sapp-kbd">Del</kbd> to remove a selected
                    card.
                  </li>
                </ul>
              </>
            )}
          </section>

          {/* Sample Mystery Presets & Maintenance */}
          <section className="sapp-card" aria-labelledby="cb-presets-heading">
            <div className="sapp-card-head">
              <h2 id="cb-presets-heading">Sample mysteries</h2>
              <span className="sapp-chip sapp-chip-sage">
                <SparkleIcon weight="fill" aria-hidden="true" />
                One-click boards
              </span>
            </div>

            <div className="cb-preset-list">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="cb-preset-btn"
                  aria-pressed={activePresetId === preset.id}
                  onClick={() => loadPreset(preset)}
                >
                  <div>
                    <span className="cb-preset-title">{preset.title}</span>
                    <span className="cb-preset-desc">{preset.description}</span>
                  </div>
                  <span className="cb-preset-count">
                    {preset.items.length} pins
                  </span>
                </button>
              ))}
            </div>

            <div className="cb-inspector-actions">
              <button
                type="button"
                className="sapp-btn-soft"
                onClick={handleClearStrings}
                disabled={connections.length === 0}
              >
                <ScissorsIcon weight="bold" aria-hidden="true" />
                Clear all strings
              </button>
              <button
                type="button"
                className="sapp-btn-soft"
                onClick={() =>
                  setPendingAction(
                    pendingAction === 'clear-board' ? null : 'clear-board',
                  )
                }
                disabled={items.length === 0}
              >
                <BroomIcon weight="bold" aria-hidden="true" />
                Blank board
              </button>
            </div>
          </section>
        </div>
      </div>
    </StudioSurface>
  );
};

export default ConspiracyBoardPage;

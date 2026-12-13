import React, {
  useRef,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowCounterClockwiseIcon,
  ArrowClockwiseIcon,
  CheckIcon,
  ClockIcon,
  CopySimpleIcon,
  CornersInIcon,
  CornersOutIcon,
  DownloadSimpleIcon,
  FileMdIcon,
  FileTextIcon,
  PaintBrushIcon,
  PenNibIcon,
  TrashIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './PaperInk.css';

const STORAGE_PREFS = 'fezcodex.paperInk.prefs.v1';
const STORAGE_WRITING = 'fezcodex.paperInk.writing.v1';
const STORAGE_CANVAS = 'fezcodex.paperInk.canvas.v1';
const MAX_HISTORY = 25;

const INK_SWATCHES = [
  { hex: '#1a1a1a', name: 'Sumi Black' },
  { hex: '#2c3e50', name: 'Indigo Slate' },
  { hex: '#c0392b', name: 'Vermilion Seal' },
  { hex: '#27ae60', name: 'Pine Ink' },
  { hex: '#2980b9', name: 'Cobalt Wash' },
  { hex: '#c96442', name: 'Studio Terracotta' },
  { hex: '#3f7a5c', name: 'Forest Sage' },
];

const PAPER_TINTS = [
  {
    id: 'rice',
    name: 'Rice paper',
    bg: '#f4f1ea',
    ink: '#1a1815',
    muted: '#6c655d',
    border: '#e2dcd0',
  },
  {
    id: 'cream',
    name: 'Warm cream',
    bg: '#faf5e8',
    ink: '#1f1a14',
    muted: '#73685a',
    border: '#e8ddc6',
  },
  {
    id: 'daylight',
    name: 'Daylight',
    bg: '#ffffff',
    ink: '#16130f',
    muted: '#6c655d',
    border: '#e5e2dc',
  },
  {
    id: 'parchment',
    name: 'Parchment',
    bg: '#ede3d0',
    ink: '#241c14',
    muted: '#6e604f',
    border: '#d9c9ad',
  },
  {
    id: 'mist',
    name: 'Sage mist',
    bg: '#eef3ee',
    ink: '#16211b',
    muted: '#57685e',
    border: '#d4e0d7',
  },
  {
    id: 'blush',
    name: 'Warm blush',
    bg: '#f8efe9',
    ink: '#211714',
    muted: '#756159',
    border: '#ead8ce',
  },
];

const BRUSH_SIZES = {
  fine: { label: 'Fine', maxWidth: 9 },
  classic: { label: 'Classic', maxWidth: 15 },
  broad: { label: 'Broad', maxWidth: 24 },
};

const FONT_SIZES = [
  { id: 'sm', label: 'S' },
  { id: 'md', label: 'M' },
  { id: 'lg', label: 'L' },
  { id: 'xl', label: 'XL' },
];

const FONT_FAMILIES = [
  { id: 'serif', label: 'Editorial' },
  { id: 'sans', label: 'Studio' },
  { id: 'mono', label: 'Mono' },
];

function safeReadJson(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function slugifyFilename(title, fallback = 'paper-and-ink') {
  const cleaned = (title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return cleaned || fallback;
}

function formatSavedTime(timestamp) {
  if (!timestamp) return null;
  try {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return null;
  }
}

function formatReadingTime(words) {
  if (words === 0) return '0 min';
  if (words < 100) return '< 1 min';
  const mins = Math.ceil(words / 200);
  return `${mins} min`;
}

const PaperInkPage = () => {
  const { addToast } = useToast();

  // Persisted preferences
  const initialPrefs = useMemo(
    () =>
      safeReadJson(STORAGE_PREFS, {
        mode: 'ink',
        paperTint: 'rice',
        paperGrain: true,
        brushColor: '#1a1a1a',
        brushSize: 'classic',
        inkBleed: true,
        exportWithPaper: true,
        fontSize: 'md',
        fontFamily: 'serif',
      }),
    [],
  );

  const initialWriting = useMemo(
    () =>
      safeReadJson(STORAGE_WRITING, {
        title: '',
        body: '',
        updatedAt: null,
      }),
    [],
  );

  const initialCanvas = useMemo(
    () =>
      safeReadJson(STORAGE_CANVAS, {
        dataUrl: null,
        width: 0,
        height: 0,
        strokes: 0,
        updatedAt: null,
      }),
    [],
  );

  const [mode, setMode] = useState(
    initialPrefs.mode === 'write' ? 'write' : 'ink',
  );
  const [focusMode, setFocusMode] = useState(false);
  const [paperTintId, setPaperTintId] = useState(
    PAPER_TINTS.some((t) => t.id === initialPrefs.paperTint)
      ? initialPrefs.paperTint
      : 'rice',
  );
  const [paperGrain, setPaperGrain] = useState(
    typeof initialPrefs.paperGrain === 'boolean'
      ? initialPrefs.paperGrain
      : true,
  );

  // Ink canvas state
  const [brushColor, setBrushColor] = useState(
    initialPrefs.brushColor || '#1a1a1a',
  );
  const [brushSize, setBrushSize] = useState(
    BRUSH_SIZES[initialPrefs.brushSize] ? initialPrefs.brushSize : 'classic',
  );
  const [inkBleed, setInkBleed] = useState(
    typeof initialPrefs.inkBleed === 'boolean' ? initialPrefs.inkBleed : true,
  );
  const [exportWithPaper, setExportWithPaper] = useState(
    typeof initialPrefs.exportWithPaper === 'boolean'
      ? initialPrefs.exportWithPaper
      : true,
  );
  const [strokeCount, setStrokeCount] = useState(initialCanvas.strokes || 0);
  const [canvasSavedAt, setCanvasSavedAt] = useState(
    initialCanvas.updatedAt || null,
  );
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // Writing sheet state
  const [docTitle, setDocTitle] = useState(initialWriting.title || '');
  const [docBody, setDocBody] = useState(initialWriting.body || '');
  const [writingSavedAt, setWritingSavedAt] = useState(
    initialWriting.updatedAt || null,
  );
  const [fontSize, setFontSize] = useState(
    FONT_SIZES.some((s) => s.id === initialPrefs.fontSize)
      ? initialPrefs.fontSize
      : 'md',
  );
  const [fontFamily, setFontFamily] = useState(
    FONT_FAMILIES.some((f) => f.id === initialPrefs.fontFamily)
      ? initialPrefs.fontFamily
      : 'serif',
  );

  // UI feedback states
  const [copiedKey, setCopiedKey] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);

  // Canvas & drawing refs
  const canvasRef = useRef(null);
  const canvasWrapRef = useRef(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef(null);
  const strokeCountRef = useRef(initialCanvas.strokes || 0);
  const canvasSnapshotRef = useRef(
    initialCanvas.dataUrl
      ? {
          dataUrl: initialCanvas.dataUrl,
          width: initialCanvas.width || 0,
          height: initialCanvas.height || 0,
        }
      : null,
  );
  const historyRef = useRef(
    initialCanvas.dataUrl
      ? [
          {
            dataUrl: initialCanvas.dataUrl,
            width: initialCanvas.width || 0,
            height: initialCanvas.height || 0,
            strokes: initialCanvas.strokes || 0,
          },
        ]
      : [{ dataUrl: null, width: 0, height: 0, strokes: 0 }],
  );
  const historyIndexRef = useRef(0);
  const copyTimerRef = useRef(null);
  const writingMountRef = useRef(true);

  const activeTint = useMemo(
    () => PAPER_TINTS.find((t) => t.id === paperTintId) || PAPER_TINTS[0],
    [paperTintId],
  );

  const sheetStyle = useMemo(
    () => ({
      '--pi-paper': activeTint.bg,
      '--pi-ink': activeTint.ink,
      '--pi-muted': activeTint.muted,
      '--pi-border': activeTint.border,
    }),
    [activeTint],
  );

  // Persist user preferences
  useEffect(() => {
    safeWriteJson(STORAGE_PREFS, {
      mode,
      paperTint: paperTintId,
      paperGrain,
      brushColor,
      brushSize,
      inkBleed,
      exportWithPaper,
      fontSize,
      fontFamily,
    });
  }, [
    mode,
    paperTintId,
    paperGrain,
    brushColor,
    brushSize,
    inkBleed,
    exportWithPaper,
    fontSize,
    fontFamily,
  ]);

  // Autosave writing sheet in localStorage
  useEffect(() => {
    if (writingMountRef.current) {
      writingMountRef.current = false;
      return undefined;
    }
    const timer = window.setTimeout(() => {
      const updatedAt = Date.now();
      safeWriteJson(STORAGE_WRITING, {
        title: docTitle,
        body: docBody,
        updatedAt,
      });
      setWritingSavedAt(updatedAt);
    }, 240);
    return () => window.clearTimeout(timer);
  }, [docTitle, docBody]);

  // Cleanup copy indicator timer
  useEffect(
    () => () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    },
    [],
  );

  const flashCopied = useCallback((key) => {
    setCopiedKey(key);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedKey(null), 1800);
  }, []);

  const syncHistoryFlags = useCallback(() => {
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
  }, []);

  // Draw a snapshot onto the current canvas without distorting strokes
  const restoreSnapshotToCanvas = useCallback((snapshot) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    if (!snapshot || !snapshot.dataUrl) return;

    const img = new Image();
    img.onload = () => {
      const currentCanvas = canvasRef.current;
      if (!currentCanvas) return;
      const drawCtx = currentCanvas.getContext('2d');
      const liveRect = currentCanvas.getBoundingClientRect();
      const liveDpr = Math.min(window.devicePixelRatio || 1, 2);
      drawCtx.setTransform(liveDpr, 0, 0, liveDpr, 0, 0);
      drawCtx.clearRect(0, 0, liveRect.width, liveRect.height);
      const drawW = snapshot.width || liveRect.width;
      const drawH = snapshot.height || liveRect.height;
      drawCtx.drawImage(img, 0, 0, drawW, drawH);
    };
    img.src = snapshot.dataUrl;
  }, []);

  const persistCanvasSnapshot = useCallback((snapshot, strokes) => {
    const updatedAt = Date.now();
    canvasSnapshotRef.current = snapshot;
    strokeCountRef.current = strokes;
    setStrokeCount(strokes);
    setCanvasSavedAt(updatedAt);
    safeWriteJson(STORAGE_CANVAS, {
      dataUrl: snapshot ? snapshot.dataUrl : null,
      width: snapshot ? snapshot.width : 0,
      height: snapshot ? snapshot.height : 0,
      strokes,
      updatedAt,
    });
  }, []);

  const captureCurrentCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    try {
      return {
        dataUrl: canvas.toDataURL('image/png'),
        width: rect.width,
        height: rect.height,
      };
    } catch {
      return null;
    }
  }, []);

  // Size canvas to container with DPR scaling and preserve drawing
  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = canvasWrapRef.current;
    if (!canvas || !wrap) return;

    const rect = wrap.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.floor(rect.width * dpr);
    const targetH = Math.floor(rect.height * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    restoreSnapshotToCanvas(canvasSnapshotRef.current);
  }, [restoreSnapshotToCanvas]);

  useEffect(() => {
    if (mode !== 'ink') return undefined;
    resizeCanvas();

    const wrap = canvasWrapRef.current;
    let observer = null;
    if (wrap && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => resizeCanvas());
      observer.observe(wrap);
    }
    window.addEventListener('resize', resizeCanvas);
    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [mode, focusMode, resizeCanvas]);

  const getPointerPoint = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore pointer capture errors on unsupported synthetic events
      }
    }

    const point = getPointerPoint(e);
    isDrawingRef.current = true;
    lastPointRef.current = point;

    // Initial sumi ink contact dot
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const maxWidth = BRUSH_SIZES[brushSize].maxWidth;
    const radius = Math.max(1, maxWidth * 0.28);

    ctx.save();
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = brushColor;
    ctx.shadowBlur = radius * 0.35;
    ctx.shadowColor = brushColor;
    ctx.fill();
    ctx.restore();
  };

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const currentPoint = getPointerPoint(e);
    const lastPoint = lastPointRef.current;

    if (lastPoint) {
      const ctx = canvas.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const dist = Math.hypot(
        currentPoint.x - lastPoint.x,
        currentPoint.y - lastPoint.y,
      );
      const speed = Math.max(0.1, Math.min(dist / 10, 10));
      const maxWidth = BRUSH_SIZES[brushSize].maxWidth;
      const scale = maxWidth / 15;
      const pressureFactor =
        e.pointerType === 'pen' && e.pressure > 0
          ? 0.55 + e.pressure * 0.75
          : 1;

      // Dynamic thickness based on speed: faster = thinner, slower = deeper
      const thickness = Math.max(
        1,
        (maxWidth - speed * scale) * pressureFactor,
      );

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(lastPoint.x, lastPoint.y);
      ctx.lineTo(currentPoint.x, currentPoint.y);
      ctx.strokeStyle = brushColor;
      ctx.lineWidth = thickness;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowBlur = thickness * 0.2;
      ctx.shadowColor = brushColor;
      ctx.stroke();

      // Organic bleed droplets when brushing slowly
      if (inkBleed && speed < 2 && Math.random() > 0.8) {
        ctx.beginPath();
        ctx.arc(
          currentPoint.x + (Math.random() - 0.5) * 5,
          currentPoint.y + (Math.random() - 0.5) * 5,
          Math.random() * 2,
          0,
          Math.PI * 2,
        );
        ctx.fillStyle = brushColor;
        ctx.fill();
      }
      ctx.restore();
    }

    lastPointRef.current = currentPoint;
  };

  const commitStroke = useCallback(() => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;

    const snap = captureCurrentCanvas();
    const nextStrokes = strokeCountRef.current + 1;
    const nextEntry = {
      dataUrl: snap ? snap.dataUrl : null,
      width: snap ? snap.width : 0,
      height: snap ? snap.height : 0,
      strokes: nextStrokes,
    };

    const trimmed = historyRef.current.slice(0, historyIndexRef.current + 1);
    trimmed.push(nextEntry);
    if (trimmed.length > MAX_HISTORY) trimmed.shift();
    historyRef.current = trimmed;
    historyIndexRef.current = trimmed.length - 1;
    syncHistoryFlags();
    persistCanvasSnapshot(snap, nextStrokes);
  }, [captureCurrentCanvas, persistCanvasSnapshot, syncHistoryFlags]);

  const handleUndo = useCallback(() => {
    if (historyIndexRef.current <= 0) return;
    historyIndexRef.current -= 1;
    const entry = historyRef.current[historyIndexRef.current];
    const snap = entry.dataUrl
      ? { dataUrl: entry.dataUrl, width: entry.width, height: entry.height }
      : null;
    restoreSnapshotToCanvas(snap);
    persistCanvasSnapshot(snap, entry.strokes);
    syncHistoryFlags();
  }, [persistCanvasSnapshot, restoreSnapshotToCanvas, syncHistoryFlags]);

  const handleRedo = useCallback(() => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current += 1;
    const entry = historyRef.current[historyIndexRef.current];
    const snap = entry.dataUrl
      ? { dataUrl: entry.dataUrl, width: entry.width, height: entry.height }
      : null;
    restoreSnapshotToCanvas(snap);
    persistCanvasSnapshot(snap, entry.strokes);
    syncHistoryFlags();
  }, [persistCanvasSnapshot, restoreSnapshotToCanvas, syncHistoryFlags]);

  const performClearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);
    }
    const emptyEntry = { dataUrl: null, width: 0, height: 0, strokes: 0 };
    const trimmed = historyRef.current.slice(0, historyIndexRef.current + 1);
    trimmed.push(emptyEntry);
    if (trimmed.length > MAX_HISTORY) trimmed.shift();
    historyRef.current = trimmed;
    historyIndexRef.current = trimmed.length - 1;
    syncHistoryFlags();
    persistCanvasSnapshot(null, 0);
    setConfirmClear(false);
    addToast({
      title: 'Canvas cleared',
      message: 'Fresh sheet ready for ink.',
      type: 'info',
    });
  }, [addToast, persistCanvasSnapshot, syncHistoryFlags]);

  const buildExportCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    if (!exportWithPaper) return canvas;

    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d');
    ctx.fillStyle = activeTint.bg;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    return out;
  }, [activeTint.bg, exportWithPaper]);

  const downloadImage = useCallback(() => {
    const out = buildExportCanvas();
    if (!out) return;
    const link = document.createElement('a');
    link.download = 'ink-sketch.png';
    link.href = out.toDataURL('image/png');
    link.click();
    addToast({
      title: 'Sketch downloaded',
      message: 'Saved as ink-sketch.png.',
      type: 'success',
    });
  }, [addToast, buildExportCanvas]);

  const copyCanvasPng = useCallback(async () => {
    const out = buildExportCanvas();
    if (!out) return;
    if (!navigator.clipboard || typeof window.ClipboardItem === 'undefined') {
      addToast({
        title: 'Clipboard PNG unavailable',
        message: 'Use Download PNG in this browser.',
        type: 'error',
      });
      return;
    }
    try {
      const blob = await new Promise((resolve) =>
        out.toBlob((b) => resolve(b), 'image/png'),
      );
      if (!blob) throw new Error('Empty image');
      await navigator.clipboard.write([
        new window.ClipboardItem({ 'image/png': blob }),
      ]);
      flashCopied('png');
      addToast({
        title: 'Sketch copied',
        message: 'PNG copied to your clipboard.',
        type: 'success',
      });
    } catch {
      addToast({
        title: 'Copy failed',
        message: 'Could not write image to clipboard.',
        type: 'error',
      });
    }
  }, [addToast, buildExportCanvas, flashCopied]);

  // Writing sheet metrics & export helpers
  const writingStats = useMemo(() => {
    const combined = [docTitle.trim(), docBody.trim()]
      .filter(Boolean)
      .join('\n\n');
    const words = combined ? combined.split(/\s+/).length : 0;
    const chars = docBody.length + (docTitle ? docTitle.length : 0);
    const charsNoSpaces = (docTitle + docBody).replace(/\s/g, '').length;
    const paragraphs = docBody.trim()
      ? docBody
          .trim()
          .split(/\n\s*\n/)
          .filter((p) => p.trim().length > 0).length
      : 0;
    return {
      words,
      chars,
      charsNoSpaces,
      paragraphs,
      readingTime: formatReadingTime(words),
      isEmpty: !docTitle.trim() && !docBody.trim(),
    };
  }, [docTitle, docBody]);

  const buildMarkdown = useCallback(() => {
    const cleanTitle = docTitle.trim();
    if (cleanTitle && docBody) return `# ${cleanTitle}\n\n${docBody}`;
    if (cleanTitle) return `# ${cleanTitle}\n`;
    return docBody;
  }, [docTitle, docBody]);

  const buildPlainText = useCallback(() => {
    const cleanTitle = docTitle.trim();
    if (cleanTitle && docBody) return `${cleanTitle}\n\n${docBody}`;
    if (cleanTitle) return cleanTitle;
    return docBody;
  }, [docTitle, docBody]);

  const copyMarkdown = useCallback(async () => {
    const md = buildMarkdown();
    if (!md.trim()) return;
    try {
      await navigator.clipboard.writeText(md);
      flashCopied('md');
      addToast({
        title: 'Markdown copied',
        message: 'Draft copied to your clipboard.',
        type: 'success',
      });
    } catch {
      addToast({
        title: 'Copy failed',
        message: 'Clipboard permission was denied.',
        type: 'error',
      });
    }
  }, [addToast, buildMarkdown, flashCopied]);

  const downloadTextFile = useCallback(
    (ext) => {
      const content = ext === 'md' ? buildMarkdown() : buildPlainText();
      if (!content.trim()) return;
      const filename = `${slugifyFilename(docTitle)}.${ext}`;
      const mime =
        ext === 'md'
          ? 'text/markdown;charset=utf-8'
          : 'text/plain;charset=utf-8';
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      addToast({
        title: `Downloaded .${ext}`,
        message: `Saved as ${filename}.`,
        type: 'success',
      });
    },
    [addToast, buildMarkdown, buildPlainText, docTitle],
  );

  const performClearWriting = useCallback(() => {
    setDocTitle('');
    setDocBody('');
    setConfirmClear(false);
    const updatedAt = Date.now();
    safeWriteJson(STORAGE_WRITING, { title: '', body: '', updatedAt });
    setWritingSavedAt(updatedAt);
    addToast({
      title: 'Sheet cleared',
      message: 'Ready for a new draft.',
      type: 'info',
    });
  }, [addToast]);

  // Global keyboard shortcuts (Escape exits focus/confirm, Cmd/Ctrl+Z undoes ink)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (confirmClear) {
          setConfirmClear(false);
          return;
        }
        if (focusMode) {
          setFocusMode(false);
          return;
        }
      }

      if (mode !== 'ink') return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmClear, focusMode, handleRedo, handleUndo, mode]);

  const handleSwitchMode = (nextMode) => {
    setMode(nextMode);
    setConfirmClear(false);
  };

  const hasInk = strokeCount > 0 || Boolean(canvasSnapshotRef.current?.dataUrl);
  const canClearActive = mode === 'ink' ? hasInk : !writingStats.isEmpty;
  const activeSavedTime =
    mode === 'ink'
      ? formatSavedTime(canvasSavedAt)
      : formatSavedTime(writingSavedAt);

  return (
    <StudioSurface>
      <Seo
        title="Paper & Ink | Fezcodex"
        description="A meditative ink drawing experience on digital rice paper, paired with a warm distraction-free Studio writing sheet."
        keywords={[
          'drawing',
          'ink',
          'calligraphy',
          'zen',
          'art',
          'canvas',
          'writing',
          'markdown',
          'distraction-free',
        ]}
      />

      <div
        className={`std-page sapp pi-app${focusMode ? ' is-focus' : ''}${mode === 'write' ? ' is-write' : ''}`}
      >
        {!focusMode ? (
          <>
            <Link to="/apps" className="sapp-back">
              <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
            </Link>

            <header className="sapp-head">
              <div>
                <p className="std-eyebrow">CREATIVE · PAPER & INK</p>
                <h1 className="std-title">Paper & ink</h1>
                <p className="std-intro">
                  Brush speed-sensitive sumi ink across digital rice paper, or
                  flip to a quiet editorial writing sheet with autosave, live
                  word counts, and Markdown export.
                </p>
              </div>

              <div className="sapp-head-actions">
                <div className="sapp-tabs" role="group" aria-label="Sheet mode">
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={mode === 'ink'}
                    onClick={() => handleSwitchMode('ink')}
                  >
                    <PaintBrushIcon weight="bold" aria-hidden="true" />
                    Ink canvas
                  </button>
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={mode === 'write'}
                    onClick={() => handleSwitchMode('write')}
                  >
                    <PenNibIcon weight="bold" aria-hidden="true" />
                    Writing sheet
                  </button>
                </div>

                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={() => setFocusMode(true)}
                  title="Enter distraction-free focus mode"
                >
                  <CornersOutIcon weight="bold" aria-hidden="true" />
                  Focus
                </button>
              </div>
            </header>
          </>
        ) : (
          <div className="pi-focus-bar">
            <div className="sapp-tabs" role="group" aria-label="Sheet mode">
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={mode === 'ink'}
                onClick={() => handleSwitchMode('ink')}
              >
                <PaintBrushIcon weight="bold" aria-hidden="true" />
                Ink canvas
              </button>
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={mode === 'write'}
                onClick={() => handleSwitchMode('write')}
              >
                <PenNibIcon weight="bold" aria-hidden="true" />
                Writing sheet
              </button>
            </div>

            <div className="pi-stage-actions">
              {mode === 'write' && (
                <>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    disabled={writingStats.isEmpty}
                    onClick={copyMarkdown}
                  >
                    {copiedKey === 'md' ? (
                      <CheckIcon weight="bold" aria-hidden="true" />
                    ) : (
                      <CopySimpleIcon weight="bold" aria-hidden="true" />
                    )}
                    {copiedKey === 'md' ? 'Copied' : 'Copy MD'}
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    disabled={writingStats.isEmpty}
                    onClick={() => downloadTextFile('md')}
                  >
                    <DownloadSimpleIcon weight="bold" aria-hidden="true" />
                    .md
                  </button>
                </>
              )}
              {mode === 'ink' && (
                <>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    disabled={!canUndo}
                    onClick={handleUndo}
                    aria-label="Undo stroke"
                  >
                    <ArrowCounterClockwiseIcon
                      weight="bold"
                      aria-hidden="true"
                    />
                    Undo
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={downloadImage}
                  >
                    <DownloadSimpleIcon weight="bold" aria-hidden="true" />
                    PNG
                  </button>
                </>
              )}
              <button
                type="button"
                className="sapp-btn-main"
                onClick={() => setFocusMode(false)}
              >
                <CornersInIcon weight="bold" aria-hidden="true" />
                Exit focus
              </button>
            </div>
          </div>
        )}

        <div className="pi-layout">
          {/* Focal Paper Stage */}
          <section
            className="sapp-stage std-flow pi-stage"
            aria-label={mode === 'ink' ? 'Ink drawing canvas' : 'Writing sheet'}
          >
            <StudioFlow />
            <StudioShapes />

            <div className="pi-stage-top">
              <p className="pi-stage-hint">
                {mode === 'ink'
                  ? 'Swift strokes are narrow; slow ones are deep.'
                  : `${activeTint.name} · ${FONT_FAMILIES.find((f) => f.id === fontFamily)?.label} ${fontSize.toUpperCase()}`}
              </p>

              <div className="pi-stage-actions">
                {mode === 'ink' && (
                  <>
                    <button
                      type="button"
                      className="sapp-btn-sm"
                      onClick={handleUndo}
                      disabled={!canUndo}
                      title="Undo (Ctrl+Z)"
                    >
                      <ArrowCounterClockwiseIcon
                        weight="bold"
                        aria-hidden="true"
                      />
                      Undo
                    </button>
                    <button
                      type="button"
                      className="sapp-btn-sm"
                      onClick={handleRedo}
                      disabled={!canRedo}
                      title="Redo (Ctrl+Shift+Z)"
                    >
                      <ArrowClockwiseIcon weight="bold" aria-hidden="true" />
                      Redo
                    </button>
                  </>
                )}

                {confirmClear ? (
                  <div className="pi-confirm-inline" role="alert">
                    <span>Clear {mode === 'ink' ? 'canvas' : 'sheet'}?</span>
                    <button
                      type="button"
                      className="pi-btn-danger-sm"
                      onClick={
                        mode === 'ink'
                          ? performClearCanvas
                          : performClearWriting
                      }
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      className="pi-btn-ghost-sm"
                      onClick={() => setConfirmClear(false)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="sapp-btn-sm pi-btn-clear"
                    disabled={!canClearActive}
                    onClick={() => setConfirmClear(true)}
                  >
                    <TrashIcon weight="bold" aria-hidden="true" />
                    Clear
                  </button>
                )}
              </div>
            </div>

            {mode === 'ink' ? (
              <div
                className={`pi-sheet${paperGrain ? ' has-grain' : ''}`}
                style={sheetStyle}
              >
                <div ref={canvasWrapRef} className="pi-canvas-wrap">
                  <canvas
                    ref={canvasRef}
                    className="pi-canvas"
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={commitStroke}
                    onPointerCancel={commitStroke}
                    onPointerLeave={commitStroke}
                  />
                  {!hasInk && (
                    <div className="pi-canvas-empty" aria-hidden="true">
                      <div className="pi-canvas-empty-inner">
                        <PaintBrushIcon size={28} weight="duotone" />
                        <p className="pi-canvas-empty-title">Paper & Ink</p>
                        <p className="pi-canvas-empty-sub">
                          Press and glide across the sheet to begin
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pi-sheet-foot">
                  <div className="pi-sheet-metrics">
                    <span>
                      {strokeCount} {strokeCount === 1 ? 'stroke' : 'strokes'}
                    </span>
                    <span>·</span>
                    <span>{BRUSH_SIZES[brushSize].label} brush</span>
                    <span>·</span>
                    <span>{activeTint.name}</span>
                  </div>
                  <div className="pi-sheet-save">
                    <span className="pi-save-dot" aria-hidden="true" />
                    <span>
                      {activeSavedTime
                        ? `Autosaved ${activeSavedTime}`
                        : 'Autosave ready'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div
                className={`pi-sheet pi-write-sheet pi-font-${fontFamily} pi-size-${fontSize}${paperGrain ? ' has-grain' : ''}`}
                style={sheetStyle}
              >
                <div className="pi-write-inner">
                  <label htmlFor="pi-doc-title" className="sapp-sr">
                    Document title
                  </label>
                  <input
                    id="pi-doc-title"
                    type="text"
                    className="pi-doc-title"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="Untitled sheet"
                  />

                  <label htmlFor="pi-doc-body" className="sapp-sr">
                    Writing sheet
                  </label>
                  <textarea
                    id="pi-doc-body"
                    className="pi-editor"
                    value={docBody}
                    onChange={(e) => setDocBody(e.target.value)}
                    placeholder="Begin writing on warm paper. Markdown syntax is welcome, and every word is autosaved locally..."
                    spellCheck
                  />
                </div>

                <div className="pi-sheet-foot">
                  <div className="pi-sheet-metrics" aria-live="polite">
                    <span>
                      {writingStats.words}{' '}
                      {writingStats.words === 1 ? 'word' : 'words'}
                    </span>
                    <span>·</span>
                    <span>{writingStats.chars} chars</span>
                    <span>·</span>
                    <span>{writingStats.readingTime} read</span>
                  </div>
                  <div className="pi-sheet-save">
                    <span className="pi-save-dot" aria-hidden="true" />
                    <span>
                      {activeSavedTime
                        ? `Autosaved ${activeSavedTime}`
                        : 'Autosave ready'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Studio Sidebar Controls (hidden in focus mode) */}
          {!focusMode && (
            <aside className="sapp-stack" aria-label="Studio controls">
              {mode === 'ink' ? (
                <>
                  <section
                    className="sapp-card"
                    aria-labelledby="pi-ink-card-title"
                  >
                    <div className="sapp-card-head">
                      <h2 id="pi-ink-card-title">Ink & brush</h2>
                      <span className="sapp-chip sapp-chip-neutral">
                        {brushColor.toUpperCase()}
                      </span>
                    </div>

                    <div>
                      <span className="sapp-label">Ink well</span>
                      <div
                        className="pi-swatches"
                        role="group"
                        aria-label="Ink color"
                      >
                        {INK_SWATCHES.map((swatch) => (
                          <button
                            key={swatch.hex}
                            type="button"
                            className="pi-swatch"
                            style={{ backgroundColor: swatch.hex }}
                            aria-label={swatch.name}
                            aria-pressed={
                              brushColor.toLowerCase() ===
                              swatch.hex.toLowerCase()
                            }
                            title={swatch.name}
                            onClick={() => setBrushColor(swatch.hex)}
                          />
                        ))}
                        <label
                          className="pi-swatch-custom"
                          title="Custom ink color"
                        >
                          <span className="sapp-sr">Custom ink color</span>
                          <input
                            type="color"
                            value={brushColor}
                            onChange={(e) => setBrushColor(e.target.value)}
                          />
                        </label>
                      </div>
                    </div>

                    <div>
                      <span className="sapp-label">Brush weight</span>
                      <div
                        className="pi-pill-row"
                        role="group"
                        aria-label="Brush weight"
                      >
                        {Object.entries(BRUSH_SIZES).map(([key, cfg]) => (
                          <button
                            key={key}
                            type="button"
                            className="sapp-pill"
                            aria-pressed={brushSize === key}
                            onClick={() => setBrushSize(key)}
                          >
                            {cfg.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      className="sapp-toggle"
                      aria-pressed={inkBleed}
                      onClick={() => setInkBleed((v) => !v)}
                    >
                      <span>Slow-stroke ink bleed</span>
                      <span className="sapp-switch" aria-hidden="true" />
                    </button>

                    <div className="pi-action-grid">
                      <button
                        type="button"
                        className="sapp-btn-soft"
                        disabled={!canUndo}
                        onClick={handleUndo}
                      >
                        <ArrowCounterClockwiseIcon
                          weight="bold"
                          aria-hidden="true"
                        />
                        Undo
                      </button>
                      <button
                        type="button"
                        className="sapp-btn-soft"
                        disabled={!canRedo}
                        onClick={handleRedo}
                      >
                        <ArrowClockwiseIcon weight="bold" aria-hidden="true" />
                        Redo
                      </button>
                    </div>
                  </section>

                  <section
                    className="sapp-card"
                    aria-labelledby="pi-paper-card-title"
                  >
                    <h2 id="pi-paper-card-title">Paper & export</h2>

                    <div>
                      <span className="sapp-label">Paper tint</span>
                      <div
                        className="pi-tint-grid"
                        role="group"
                        aria-label="Paper tint"
                      >
                        {PAPER_TINTS.map((tint) => (
                          <button
                            key={tint.id}
                            type="button"
                            className="pi-tint-btn"
                            aria-pressed={paperTintId === tint.id}
                            onClick={() => setPaperTintId(tint.id)}
                          >
                            <span
                              className="pi-tint-dot"
                              style={{ backgroundColor: tint.bg }}
                              aria-hidden="true"
                            />
                            <span>{tint.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      className="sapp-toggle"
                      aria-pressed={paperGrain}
                      onClick={() => setPaperGrain((v) => !v)}
                    >
                      <span>Rice paper grain</span>
                      <span className="sapp-switch" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      className="sapp-toggle"
                      aria-pressed={exportWithPaper}
                      onClick={() => setExportWithPaper((v) => !v)}
                    >
                      <span>Tint background on PNG</span>
                      <span className="sapp-switch" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      className="sapp-btn-main pi-action-full"
                      onClick={downloadImage}
                    >
                      <DownloadSimpleIcon weight="bold" aria-hidden="true" />
                      Download PNG
                    </button>

                    <button
                      type="button"
                      className="sapp-btn-soft pi-action-full"
                      onClick={copyCanvasPng}
                    >
                      {copiedKey === 'png' ? (
                        <CheckIcon weight="bold" aria-hidden="true" />
                      ) : (
                        <CopySimpleIcon weight="bold" aria-hidden="true" />
                      )}
                      {copiedKey === 'png' ? 'Copied PNG' : 'Copy PNG'}
                    </button>

                    {confirmClear ? (
                      <div className="pi-confirm" role="alert">
                        <div className="pi-confirm-head">
                          <WarningCircleIcon weight="bold" aria-hidden="true" />
                          <span>Clear this ink sketch?</span>
                        </div>
                        <div className="pi-confirm-btns">
                          <button
                            type="button"
                            className="pi-btn-danger-sm"
                            onClick={performClearCanvas}
                          >
                            Yes, clear
                          </button>
                          <button
                            type="button"
                            className="pi-btn-ghost-sm"
                            onClick={() => setConfirmClear(false)}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="sapp-btn-soft pi-action-full pi-btn-clear"
                        disabled={!hasInk}
                        onClick={() => setConfirmClear(true)}
                      >
                        <TrashIcon weight="bold" aria-hidden="true" />
                        Clear canvas
                      </button>
                    )}
                  </section>
                </>
              ) : (
                <>
                  <section
                    className="sapp-card"
                    aria-labelledby="pi-stats-card-title"
                  >
                    <div className="sapp-card-head">
                      <h2 id="pi-stats-card-title">Counters</h2>
                      <span className="sapp-chip sapp-chip-sage">
                        <ClockIcon weight="bold" aria-hidden="true" />
                        {writingStats.readingTime}
                      </span>
                    </div>

                    <dl className="sapp-stats">
                      <div>
                        <dt>Words</dt>
                        <dd>{writingStats.words}</dd>
                      </div>
                      <div>
                        <dt>Characters</dt>
                        <dd>{writingStats.chars}</dd>
                      </div>
                      <div>
                        <dt>No spaces</dt>
                        <dd>{writingStats.charsNoSpaces}</dd>
                      </div>
                      <div>
                        <dt>Paragraphs</dt>
                        <dd>{writingStats.paragraphs}</dd>
                      </div>
                    </dl>
                  </section>

                  <section
                    className="sapp-card"
                    aria-labelledby="pi-type-card-title"
                  >
                    <h2 id="pi-type-card-title">Paper & type</h2>

                    <div>
                      <span className="sapp-label">Paper tint</span>
                      <div
                        className="pi-tint-grid"
                        role="group"
                        aria-label="Paper tint"
                      >
                        {PAPER_TINTS.map((tint) => (
                          <button
                            key={tint.id}
                            type="button"
                            className="pi-tint-btn"
                            aria-pressed={paperTintId === tint.id}
                            onClick={() => setPaperTintId(tint.id)}
                          >
                            <span
                              className="pi-tint-dot"
                              style={{ backgroundColor: tint.bg }}
                              aria-hidden="true"
                            />
                            <span>{tint.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="sapp-label">Font size</span>
                      <div
                        className="pi-pill-row"
                        role="group"
                        aria-label="Font size"
                      >
                        {FONT_SIZES.map((sz) => (
                          <button
                            key={sz.id}
                            type="button"
                            className="sapp-pill"
                            aria-pressed={fontSize === sz.id}
                            onClick={() => setFontSize(sz.id)}
                          >
                            {sz.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="sapp-label">Typeface</span>
                      <div
                        className="pi-pill-row"
                        role="group"
                        aria-label="Typeface"
                      >
                        {FONT_FAMILIES.map((ff) => (
                          <button
                            key={ff.id}
                            type="button"
                            className="sapp-pill"
                            aria-pressed={fontFamily === ff.id}
                            onClick={() => setFontFamily(ff.id)}
                          >
                            {ff.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      className="sapp-toggle"
                      aria-pressed={paperGrain}
                      onClick={() => setPaperGrain((v) => !v)}
                    >
                      <span>Rice paper grain</span>
                      <span className="sapp-switch" aria-hidden="true" />
                    </button>
                  </section>

                  <section
                    className="sapp-card"
                    aria-labelledby="pi-export-card-title"
                  >
                    <div className="sapp-card-head">
                      <h2 id="pi-export-card-title">Draft & export</h2>
                      <span className="sapp-chip sapp-chip-neutral">
                        {activeSavedTime
                          ? `Saved ${activeSavedTime}`
                          : 'Autosave on'}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="sapp-btn-main pi-action-full"
                      disabled={writingStats.isEmpty}
                      onClick={copyMarkdown}
                    >
                      {copiedKey === 'md' ? (
                        <CheckIcon weight="bold" aria-hidden="true" />
                      ) : (
                        <CopySimpleIcon weight="bold" aria-hidden="true" />
                      )}
                      {copiedKey === 'md' ? 'Copied Markdown' : 'Copy Markdown'}
                    </button>

                    <div className="pi-action-grid">
                      <button
                        type="button"
                        className="sapp-btn-soft"
                        disabled={writingStats.isEmpty}
                        onClick={() => downloadTextFile('md')}
                      >
                        <FileMdIcon weight="bold" aria-hidden="true" />
                        Download .md
                      </button>
                      <button
                        type="button"
                        className="sapp-btn-soft"
                        disabled={writingStats.isEmpty}
                        onClick={() => downloadTextFile('txt')}
                      >
                        <FileTextIcon weight="bold" aria-hidden="true" />
                        Download .txt
                      </button>
                    </div>

                    {confirmClear ? (
                      <div className="pi-confirm" role="alert">
                        <div className="pi-confirm-head">
                          <WarningCircleIcon weight="bold" aria-hidden="true" />
                          <span>Clear your entire draft?</span>
                        </div>
                        <div className="pi-confirm-btns">
                          <button
                            type="button"
                            className="pi-btn-danger-sm"
                            onClick={performClearWriting}
                          >
                            Yes, clear
                          </button>
                          <button
                            type="button"
                            className="pi-btn-ghost-sm"
                            onClick={() => setConfirmClear(false)}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="sapp-btn-soft pi-action-full pi-btn-clear"
                        disabled={writingStats.isEmpty}
                        onClick={() => setConfirmClear(true)}
                      >
                        <TrashIcon weight="bold" aria-hidden="true" />
                        Clear sheet
                      </button>
                    )}

                    <p className="pi-meta-note">
                      Stored locally in your browser. Press{' '}
                      <kbd className="sapp-kbd">Esc</kbd> anytime to leave focus
                      mode.
                    </p>
                  </section>
                </>
              )}
            </aside>
          )}
        </div>
      </div>
    </StudioSurface>
  );
};

export default PaperInkPage;

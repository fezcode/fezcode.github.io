import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  CircleIcon,
  MoonIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  ShuffleIcon,
  SquareIcon,
  SunIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './QuadtreeSimulation.css';

// --- Spatial Indexing Primitives ---

const MAX_POINTS = 5000;
const INITIAL_POINTS = 180;
const MAX_TREE_DEPTH = 10;
const MIN_CELL_HALF = 3;

class Point {
  constructor(x, y, data = null) {
    this.x = x;
    this.y = y;
    this.data = data;
  }
}

class Rectangle {
  constructor(x, y, w, h) {
    this.x = x; // center x
    this.y = y; // center y
    this.w = w; // half-width
    this.h = h; // half-height
  }

  contains(point) {
    return (
      point.x >= this.x - this.w &&
      point.x <= this.x + this.w &&
      point.y >= this.y - this.h &&
      point.y <= this.y + this.h
    );
  }

  intersects(range) {
    return !(
      range.x - range.w > this.x + this.w ||
      range.x + range.w < this.x - this.w ||
      range.y - range.h > this.y + this.h ||
      range.y + range.h < this.y - this.h
    );
  }
}

class Circle {
  constructor(x, y, r) {
    this.x = x;
    this.y = y;
    this.r = r;
    this.rSquared = r * r;
  }

  contains(point) {
    const dx = point.x - this.x;
    const dy = point.y - this.y;
    return dx * dx + dy * dy <= this.rSquared;
  }

  intersects(range) {
    const xDist = Math.abs(range.x - this.x);
    const yDist = Math.abs(range.y - this.y);
    const r = this.r;
    const w = range.w;
    const h = range.h;

    if (xDist > r + w || yDist > r + h) return false;
    if (xDist <= w || yDist <= h) return true;

    const dx = xDist - w;
    const dy = yDist - h;
    return dx * dx + dy * dy <= this.rSquared;
  }
}

class QuadTree {
  constructor(boundary, capacity, depth = 0) {
    this.boundary = boundary;
    this.capacity = capacity;
    this.depth = depth;
    this.points = [];
    this.divided = false;
  }

  subdivide() {
    const { x, y } = this.boundary;
    const w = this.boundary.w / 2;
    const h = this.boundary.h / 2;
    const nextDepth = this.depth + 1;

    this.northeast = new QuadTree(
      new Rectangle(x + w, y - h, w, h),
      this.capacity,
      nextDepth,
    );
    this.northwest = new QuadTree(
      new Rectangle(x - w, y - h, w, h),
      this.capacity,
      nextDepth,
    );
    this.southeast = new QuadTree(
      new Rectangle(x + w, y + h, w, h),
      this.capacity,
      nextDepth,
    );
    this.southwest = new QuadTree(
      new Rectangle(x - w, y + h, w, h),
      this.capacity,
      nextDepth,
    );

    this.divided = true;
  }

  insert(point) {
    if (!this.boundary.contains(point)) return false;

    const canSubdivide =
      this.depth < MAX_TREE_DEPTH &&
      this.boundary.w >= MIN_CELL_HALF * 2 &&
      this.boundary.h >= MIN_CELL_HALF * 2;

    if (this.points.length < this.capacity || !canSubdivide) {
      this.points.push(point);
      return true;
    }

    if (!this.divided) this.subdivide();

    return (
      this.northeast.insert(point) ||
      this.northwest.insert(point) ||
      this.southeast.insert(point) ||
      this.southwest.insert(point)
    );
  }

  query(range, found = [], meta = null) {
    if (!range.intersects(this.boundary)) return found;

    if (meta) {
      meta.visitedNodes += 1;
      if (!this.divided) meta.visitedLeaves.push(this.boundary);
    }

    for (let i = 0; i < this.points.length; i += 1) {
      const p = this.points[i];
      if (meta) meta.checkedPoints += 1;
      if (range.contains(p)) found.push(p);
    }

    if (this.divided) {
      this.northwest.query(range, found, meta);
      this.northeast.query(range, found, meta);
      this.southwest.query(range, found, meta);
      this.southeast.query(range, found, meta);
    }

    return found;
  }

  collectStats(stats) {
    stats.nodes += 1;
    if (this.depth > stats.maxDepth) stats.maxDepth = this.depth;

    if (this.divided) {
      this.northwest.collectStats(stats);
      this.northeast.collectStats(stats);
      this.southwest.collectStats(stats);
      this.southeast.collectStats(stats);
    } else {
      stats.leaves += 1;
    }
  }

  draw(ctx, strokeColor, lineAlpha) {
    const x = this.boundary.x - this.boundary.w;
    const y = this.boundary.y - this.boundary.h;
    const w = this.boundary.w * 2;
    const h = this.boundary.h * 2;

    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = Math.min(1, lineAlpha + this.depth * 0.025);
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);

    if (this.divided) {
      this.northwest.draw(ctx, strokeColor, lineAlpha);
      this.northeast.draw(ctx, strokeColor, lineAlpha);
      this.southwest.draw(ctx, strokeColor, lineAlpha);
      this.southeast.draw(ctx, strokeColor, lineAlpha);
    }
  }
}

// --- Palette Definitions ---

const PALETTE_SWATCHES = {
  daylight: [
    { name: 'Sage', hex: '#3f7a5c', highlight: '#c96442' },
    { name: 'Terracotta', hex: '#c96442', highlight: '#3f7a5c' },
    { name: 'Cobalt', hex: '#365c97', highlight: '#c96442' },
    { name: 'Ink', hex: '#16130f', highlight: '#3f7a5c' },
  ],
  classic: [
    { name: 'Matrix green', hex: '#00ff41', highlight: '#ffffff' },
    { name: 'Phosphor cyan', hex: '#00e5ff', highlight: '#ffffff' },
    { name: 'Amber', hex: '#ffdf00', highlight: '#ffffff' },
    { name: 'Vermilion', hex: '#ff4500', highlight: '#ffffff' },
  ],
};

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function createParticle(width, height, x, y) {
  const pad = 8;
  const px =
    typeof x === 'number'
      ? Math.max(2, Math.min(width - 2, x))
      : pad + Math.random() * Math.max(1, width - pad * 2);
  const py =
    typeof y === 'number'
      ? Math.max(2, Math.min(height - 2, y))
      : pad + Math.random() * Math.max(1, height - pad * 2);
  const angle = Math.random() * Math.PI * 2;
  const speed = 0.45 + Math.random() * 1.1;
  return {
    x: px,
    y: py,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    highlighted: false,
  };
}

// --- Component ---

const QuadtreeSimulationPage = () => {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const sizeRef = useRef({ width: 760, height: 520 });
  const particlesRef = useRef([]);
  const hasSeededRef = useRef(false);
  const pointerRef = useRef({ x: -1, y: -1, active: false });
  const spawningRef = useRef({ active: false, lastSpawnTime: 0 });
  const lastStatsSyncRef = useRef(0);
  const rafRef = useRef(null);

  // Controls state
  const [palette, setPalette] = useState('daylight');
  const [accents, setAccents] = useState({
    daylight: PALETTE_SWATCHES.daylight[0].hex,
    classic: PALETTE_SWATCHES.classic[0].hex,
  });
  const [pointCount, setPointCount] = useState(INITIAL_POINTS);
  const [capacity, setCapacity] = useState(4);
  const [queryRange, setQueryRange] = useState(85);
  const [speedScale, setSpeedScale] = useState(1.0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showPoints, setShowPoints] = useState(true);
  const [showInspector, setShowInspector] = useState(true);
  const [queryShape, setQueryShape] = useState('circle');

  // Live telemetry state
  const [stats, setStats] = useState({
    points: INITIAL_POINTS,
    nodes: 1,
    leaves: 1,
    maxDepth: 0,
    inRange: 0,
    visitedNodes: 0,
    checkedPoints: 0,
    pointerX: null,
    pointerY: null,
  });

  // Mirror reactive controls into a ref so the rAF loop stays lean and fresh
  const configRef = useRef({});
  configRef.current = {
    palette,
    accentHex: accents[palette],
    swatch:
      PALETTE_SWATCHES[palette].find((s) => s.hex === accents[palette]) ||
      PALETTE_SWATCHES[palette][0],
    capacity,
    queryRange,
    speedScale,
    isPlaying,
    showGrid,
    showPoints,
    showInspector,
    queryShape,
  };

  const renderSimulation = useCallback((advance, forceStats = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = sizeRef.current;
    if (width <= 0 || height <= 0) return;

    const cfg = configRef.current;
    const list = particlesRef.current;

    // 1. Advance particles when running
    if (advance && cfg.speedScale > 0) {
      const s = cfg.speedScale;
      for (let i = 0; i < list.length; i += 1) {
        const p = list[i];
        p.x += p.vx * s;
        p.y += p.vy * s;

        if (p.x <= 2) {
          p.x = 2;
          p.vx = Math.abs(p.vx);
        } else if (p.x >= width - 2) {
          p.x = width - 2;
          p.vx = -Math.abs(p.vx);
        }

        if (p.y <= 2) {
          p.y = 2;
          p.vy = Math.abs(p.vy);
        } else if (p.y >= height - 2) {
          p.y = height - 2;
          p.vy = -Math.abs(p.vy);
        }
        p.highlighted = false;
      }
    } else {
      for (let i = 0; i < list.length; i += 1) {
        list[i].highlighted = false;
      }
    }

    // 2. Build QuadTree
    const boundary = new Rectangle(width / 2, height / 2, width / 2, height / 2);
    const qt = new QuadTree(boundary, cfg.capacity, 0);
    for (let i = 0; i < list.length; i += 1) {
      const p = list[i];
      qt.insert(new Point(p.x, p.y, p));
    }

    // 3. Execute Range Query if inspector is enabled and pointer is over canvas
    const ptr = pointerRef.current;
    const inspecting = cfg.showInspector && ptr.active;
    const queryMeta = { visitedNodes: 0, checkedPoints: 0, visitedLeaves: [] };
    let foundCount = 0;

    if (inspecting) {
      const range =
        cfg.queryShape === 'box'
          ? new Rectangle(ptr.x, ptr.y, cfg.queryRange, cfg.queryRange)
          : new Circle(ptr.x, ptr.y, cfg.queryRange);
      const found = qt.query(range, [], queryMeta);
      foundCount = found.length;
      for (let i = 0; i < found.length; i += 1) {
        found[i].data.highlighted = true;
      }
    }

    // 4. Draw scene
    const isClassic = cfg.palette === 'classic';
    const accent = cfg.swatch.hex;
    const highlight = cfg.swatch.highlight;

    ctx.save();
    if (isClassic) {
      ctx.fillStyle = advance ? 'rgba(7, 11, 8, 0.42)' : '#070b08';
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.fillStyle = '#faf8f3';
      ctx.fillRect(0, 0, width, height);
    }

    // Softly shade quadrants visited by the range query so spatial pruning is visible
    if (inspecting && cfg.showGrid && queryMeta.visitedLeaves.length > 0) {
      ctx.fillStyle = hexToRgba(accent, isClassic ? 0.1 : 0.085);
      for (let i = 0; i < queryMeta.visitedLeaves.length; i += 1) {
        const b = queryMeta.visitedLeaves[i];
        ctx.fillRect(b.x - b.w, b.y - b.h, b.w * 2, b.h * 2);
      }
    }

    // Draw subdivision boundaries
    if (cfg.showGrid) {
      const gridColor = isClassic ? accent : '#16130f';
      const baseAlpha = isClassic ? 0.18 : 0.14;
      qt.draw(ctx, gridColor, baseAlpha);
      ctx.globalAlpha = 1;
    }

    // Draw points
    if (cfg.showPoints) {
      const baseRadius = list.length > 1500 ? 1.6 : 2.3;
      const matchRadius = list.length > 1500 ? 2.8 : 4.0;

      // Unhighlighted points
      ctx.fillStyle = isClassic
        ? hexToRgba(accent, 0.65)
        : hexToRgba(accent, 0.72);
      ctx.beginPath();
      for (let i = 0; i < list.length; i += 1) {
        const p = list[i];
        if (!p.highlighted) {
          ctx.moveTo(p.x + baseRadius, p.y);
          ctx.arc(p.x, p.y, baseRadius, 0, Math.PI * 2);
        }
      }
      ctx.fill();

      // Highlighted query matches
      if (foundCount > 0) {
        if (isClassic) {
          ctx.shadowBlur = 10;
          ctx.shadowColor = accent;
        }
        ctx.fillStyle = highlight;
        ctx.beginPath();
        for (let i = 0; i < list.length; i += 1) {
          const p = list[i];
          if (p.highlighted) {
            ctx.moveTo(p.x + matchRadius, p.y);
            ctx.arc(p.x, p.y, matchRadius, 0, Math.PI * 2);
          }
        }
        ctx.fill();
        ctx.shadowBlur = 0;

        if (!isClassic) {
          ctx.strokeStyle = '#faf8f3';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          for (let i = 0; i < list.length; i += 1) {
            const p = list[i];
            if (p.highlighted) {
              ctx.moveTo(p.x + matchRadius, p.y);
              ctx.arc(p.x, p.y, matchRadius, 0, Math.PI * 2);
            }
          }
          ctx.stroke();
        }
      }
    }

    // Draw range-query lens & crosshair
    if (inspecting) {
      ctx.fillStyle = hexToRgba(accent, isClassic ? 0.08 : 0.07);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.75;
      ctx.setLineDash([6, 5]);

      if (cfg.queryShape === 'box') {
        const r = cfg.queryRange;
        ctx.fillRect(ptr.x - r, ptr.y - r, r * 2, r * 2);
        ctx.strokeRect(ptr.x - r, ptr.y - r, r * 2, r * 2);
      } else {
        ctx.beginPath();
        ctx.arc(ptr.x, ptr.y, cfg.queryRange, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Subtle center reticle
      ctx.beginPath();
      ctx.lineWidth = 1.25;
      ctx.moveTo(ptr.x - 8, ptr.y);
      ctx.lineTo(ptr.x + 8, ptr.y);
      ctx.moveTo(ptr.x, ptr.y - 8);
      ctx.lineTo(ptr.x, ptr.y + 8);
      ctx.stroke();
    }

    ctx.restore();

    // 5. Sync live subdivision stats to React at ~12Hz (or immediately on demand)
    const now = performance.now();
    if (forceStats || now - lastStatsSyncRef.current > 85) {
      lastStatsSyncRef.current = now;
      const treeStats = { nodes: 0, leaves: 0, maxDepth: 0 };
      qt.collectStats(treeStats);
      setStats({
        points: list.length,
        nodes: treeStats.nodes,
        leaves: treeStats.leaves,
        maxDepth: treeStats.maxDepth,
        inRange: foundCount,
        visitedNodes: queryMeta.visitedNodes,
        checkedPoints: queryMeta.checkedPoints,
        pointerX: ptr.active ? Math.round(ptr.x) : null,
        pointerY: ptr.active ? Math.round(ptr.y) : null,
      });
    }
  }, []);

  // Measure canvas & handle HiDPI scaling + resize
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;

    const syncCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(240, Math.floor(rect.width));
      const height = Math.max(360, Math.floor(canvas.clientHeight || 520));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      sizeRef.current = { width, height };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      // Seed initial particles once on first mount, otherwise clamp existing positions
      if (!hasSeededRef.current) {
        hasSeededRef.current = true;
        const seeded = [];
        for (let i = 0; i < INITIAL_POINTS; i += 1) {
          seeded.push(createParticle(width, height));
        }
        particlesRef.current = seeded;
      } else {
        for (let i = 0; i < particlesRef.current.length; i += 1) {
          const p = particlesRef.current[i];
          if (p.x > width - 2) p.x = Math.max(2, width - 2);
          if (p.y > height - 2) p.y = Math.max(2, height - 2);
        }
      }

      renderSimulation(false, true);
    };

    syncCanvasSize();

    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(syncCanvasSize);
      observer.observe(container);
    }
    window.addEventListener('resize', syncCanvasSize);

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('resize', syncCanvasSize);
    };
  }, [renderSimulation]);

  // Animation loop when playing
  useEffect(() => {
    if (!isPlaying) {
      renderSimulation(false, true);
      return undefined;
    }

    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      renderSimulation(true, false);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, renderSimulation]);

  // Trigger an immediate redraw whenever visual/tree settings change while paused
  useEffect(() => {
    if (!isPlaying) {
      renderSimulation(false, true);
    }
  }, [
    isPlaying,
    palette,
    accents,
    capacity,
    queryRange,
    showGrid,
    showPoints,
    showInspector,
    queryShape,
    renderSimulation,
  ]);

  // Spacebar Pause/Resume shortcut
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code !== 'Space' && e.key !== ' ') return;
      if (e.repeat) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        tag === 'button' ||
        tag === 'a' ||
        e.target.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      setIsPlaying((prev) => !prev);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // --- Point manipulation handlers ---

  const handleCountSliderChange = (nextCount) => {
    const clamped = Math.max(0, Math.min(MAX_POINTS, Number(nextCount)));
    const { width, height } = sizeRef.current;
    const list = particlesRef.current;

    if (clamped > list.length) {
      const toAdd = clamped - list.length;
      for (let i = 0; i < toAdd; i += 1) {
        list.push(createParticle(width, height));
      }
    } else if (clamped < list.length) {
      list.length = clamped;
    }

    setPointCount(clamped);
    renderSimulation(false, true);
  };

  const spawnAt = useCallback(
    (x, y, amount = 1) => {
      const { width, height } = sizeRef.current;
      const list = particlesRef.current;
      if (list.length >= MAX_POINTS) return;

      const countToAdd = Math.min(amount, MAX_POINTS - list.length);
      for (let i = 0; i < countToAdd; i += 1) {
        const jitterX = amount > 1 ? (Math.random() - 0.5) * 14 : (Math.random() - 0.5) * 4;
        const jitterY = amount > 1 ? (Math.random() - 0.5) * 14 : (Math.random() - 0.5) * 4;
        list.push(createParticle(width, height, x + jitterX, y + jitterY));
      }
      setPointCount(list.length);
      if (!configRef.current.isPlaying) {
        renderSimulation(false, true);
      }
    },
    [renderSimulation],
  );

  const handleAddBurst = () => {
    const { width, height } = sizeRef.current;
    const list = particlesRef.current;
    const toAdd = Math.min(50, MAX_POINTS - list.length);
    for (let i = 0; i < toAdd; i += 1) {
      list.push(createParticle(width, height));
    }
    setPointCount(list.length);
    renderSimulation(false, true);
  };

  const handleScatter = () => {
    const { width, height } = sizeRef.current;
    const target = particlesRef.current.length || INITIAL_POINTS;
    const fresh = [];
    for (let i = 0; i < target; i += 1) {
      fresh.push(createParticle(width, height));
    }
    particlesRef.current = fresh;
    setPointCount(fresh.length);
    renderSimulation(false, true);
  };

  const handleClear = () => {
    particlesRef.current = [];
    setPointCount(0);
    renderSimulation(false, true);
  };

  // --- Pointer events (click/drag to spawn + hover to inspect) ---

  const getPointerCoords = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(sizeRef.current.width, e.clientX - rect.left)),
      y: Math.max(0, Math.min(sizeRef.current.height, e.clientY - rect.top)),
    };
  };

  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const pos = getPointerCoords(e);
    if (!pos) return;

    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointerRef.current = { x: pos.x, y: pos.y, active: true };
    spawningRef.current = { active: true, lastSpawnTime: performance.now() };
    spawnAt(pos.x, pos.y, e.shiftKey ? 8 : 2);
  };

  const handlePointerMove = (e) => {
    const pos = getPointerCoords(e);
    if (!pos) return;
    pointerRef.current = { x: pos.x, y: pos.y, active: true };

    if (spawningRef.current.active) {
      const now = performance.now();
      if (now - spawningRef.current.lastSpawnTime >= 24) {
        spawningRef.current.lastSpawnTime = now;
        spawnAt(pos.x, pos.y, e.shiftKey ? 5 : 2);
      }
    } else if (!configRef.current.isPlaying) {
      renderSimulation(false, true);
    }
  };

  const handlePointerUp = () => {
    spawningRef.current.active = false;
  };

  const handlePointerLeave = () => {
    spawningRef.current.active = false;
    pointerRef.current = { x: -1, y: -1, active: false };
    if (!configRef.current.isPlaying) {
      renderSimulation(false, true);
    }
  };

  const swatches = PALETTE_SWATCHES[palette];
  const activeHex = accents[palette];
  const isInspecting = showInspector && stats.pointerX !== null;
  const prunedPct =
    isInspecting && stats.points > 0
      ? Math.max(0, Math.round((1 - stats.checkedPoints / stats.points) * 100))
      : null;

  return (
    <StudioSurface>
      <Seo
        title="Quadtree Simulation | Fezcodex"
        description="Interactive quadtree spatial indexing simulation. Watch space recursively subdivide, spawn points by clicking or dragging, and inspect live range queries."
        keywords={[
          'quadtree',
          'algorithms',
          'spatial indexing',
          'range query',
          'canvas',
          'visualization',
        ]}
      />

      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">ALGORITHMS · SPATIAL INDEXING</p>
            <h1 className="std-title">Quadtree simulation</h1>
            <p className="std-intro">
              Watch space split into quadrants as points drift and cluster. Click
              or drag across the canvas to spawn new points, and hover to trace
              a live range query.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-main"
              onClick={() => setIsPlaying((prev) => !prev)}
            >
              {isPlaying ? (
                <>
                  <PauseIcon weight="fill" aria-hidden="true" /> Pause
                </>
              ) : (
                <>
                  <PlayIcon weight="fill" aria-hidden="true" /> Resume
                </>
              )}
            </button>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={handleScatter}
            >
              <ShuffleIcon weight="bold" aria-hidden="true" /> Scatter
            </button>
          </div>
        </header>

        <div className="qt-layout">
          {/* Focal Stage & Telemetry */}
          <div className="qt-main">
            <section
              className="sapp-stage std-flow qt-stage"
              aria-labelledby="qt-stage-title"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="qt-stage-title" className="sapp-sr">
                Quadtree canvas
              </h2>

              <div className="qt-stage-bar">
                <div
                  className="sapp-tabs"
                  role="group"
                  aria-label="Canvas palette"
                >
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={palette === 'daylight'}
                    onClick={() => setPalette('daylight')}
                  >
                    <SunIcon weight="bold" aria-hidden="true" /> Daylight
                  </button>
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={palette === 'classic'}
                    onClick={() => setPalette('classic')}
                  >
                    <MoonIcon weight="bold" aria-hidden="true" /> Classic
                  </button>
                </div>

                <div className="qt-stage-right">
                  <div
                    className="qt-swatches"
                    role="group"
                    aria-label="Accent color"
                  >
                    {swatches.map((swatch) => (
                      <button
                        key={swatch.hex}
                        type="button"
                        className="qt-swatch"
                        style={{ backgroundColor: swatch.hex }}
                        aria-label={swatch.name}
                        title={swatch.name}
                        aria-pressed={activeHex === swatch.hex}
                        onClick={() =>
                          setAccents((prev) => ({
                            ...prev,
                            [palette]: swatch.hex,
                          }))
                        }
                      />
                    ))}
                  </div>

                  <span
                    className={`sapp-chip ${
                      isPlaying ? 'sapp-chip-sage' : 'sapp-chip-brass'
                    }`}
                  >
                    {isPlaying ? 'Running' : 'Paused'}
                  </span>
                </div>
              </div>

              <div
                ref={containerRef}
                className="qt-canvas-wrap"
                data-palette={palette}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onPointerLeave={handlePointerLeave}
              >
                <canvas ref={canvasRef} className="qt-canvas" />
                {palette === 'classic' && (
                  <div className="qt-scanlines" aria-hidden="true" />
                )}
              </div>

              <div className="qt-stage-foot">
                <span className="qt-hint-inline">
                  Click or drag to spawn (hold <kbd className="sapp-kbd">Shift</kbd>{' '}
                  for bursts) · <kbd className="sapp-kbd">Space</kbd> to{' '}
                  {isPlaying ? 'pause' : 'resume'}
                </span>
                <span className="qt-coords">
                  {isInspecting
                    ? `(${stats.pointerX}, ${stats.pointerY}) · ${stats.inRange} matched`
                    : showInspector
                      ? 'Hover canvas to query'
                      : 'Inspector off'}
                </span>
              </div>
            </section>

            {/* Live Subdivision Telemetry */}
            <section className="sapp-card" aria-labelledby="qt-stats-title">
              <div className="sapp-card-head">
                <h2 id="qt-stats-title">Live subdivision stats</h2>
                {prunedPct !== null ? (
                  <span className="sapp-chip sapp-chip-sage">
                    {prunedPct}% points pruned
                  </span>
                ) : (
                  <span className="sapp-chip sapp-chip-neutral">
                    Capacity {capacity} / node
                  </span>
                )}
              </div>

              <dl className="sapp-stats qt-stats">
                <div>
                  <dt>Active points</dt>
                  <dd>{stats.points.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Tree nodes</dt>
                  <dd>{stats.nodes.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Leaf quadrants</dt>
                  <dd>{stats.leaves.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Max depth</dt>
                  <dd>{stats.maxDepth}</dd>
                </div>
                <div>
                  <dt>In query</dt>
                  <dd>{isInspecting ? stats.inRange.toLocaleString() : '—'}</dd>
                </div>
                <div>
                  <dt>Nodes visited</dt>
                  <dd>
                    {isInspecting
                      ? `${stats.visitedNodes}/${stats.nodes}`
                      : '—'}
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          {/* Controls & Guide Sidebar */}
          <aside className="sapp-stack">
            <section className="sapp-card" aria-labelledby="qt-controls-title">
              <div className="sapp-card-head">
                <h2 id="qt-controls-title">Controls</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  {pointCount} pts
                </span>
              </div>

              <div className="qt-actions-row">
                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={handleAddBurst}
                  disabled={pointCount >= MAX_POINTS}
                >
                  <PlusIcon weight="bold" aria-hidden="true" /> +50 points
                </button>
                <button
                  type="button"
                  className="sapp-btn-soft qt-danger-btn"
                  onClick={handleClear}
                  disabled={pointCount === 0}
                >
                  <TrashIcon weight="bold" aria-hidden="true" /> Clear
                </button>
              </div>

              <div className="qt-slider-group">
                <div className="qt-slider-field">
                  <div className="qt-slider-head">
                    <label htmlFor="qt-count" className="sapp-label">
                      Point count
                    </label>
                    <span className="qt-slider-val">
                      {pointCount.toLocaleString()}
                    </span>
                  </div>
                  <input
                    id="qt-count"
                    type="range"
                    className="sapp-range"
                    min={0}
                    max={MAX_POINTS}
                    step={1}
                    value={pointCount}
                    onChange={(e) => handleCountSliderChange(e.target.value)}
                  />
                </div>

                <div className="qt-slider-field">
                  <div className="qt-slider-head">
                    <label htmlFor="qt-capacity" className="sapp-label">
                      Node capacity
                    </label>
                    <span className="qt-slider-val">{capacity}</span>
                  </div>
                  <input
                    id="qt-capacity"
                    type="range"
                    className="sapp-range"
                    min={1}
                    max={20}
                    step={1}
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                  />
                </div>

                <div className="qt-slider-field">
                  <div className="qt-slider-head">
                    <label htmlFor="qt-range" className="sapp-label">
                      Query radius
                    </label>
                    <span className="qt-slider-val">{queryRange} px</span>
                  </div>
                  <input
                    id="qt-range"
                    type="range"
                    className="sapp-range"
                    min={15}
                    max={260}
                    step={5}
                    value={queryRange}
                    onChange={(e) => setQueryRange(Number(e.target.value))}
                  />
                </div>

                <div className="qt-slider-field">
                  <div className="qt-slider-head">
                    <label htmlFor="qt-speed" className="sapp-label">
                      Drift speed
                    </label>
                    <span className="qt-slider-val">
                      {speedScale.toFixed(1)}×
                    </span>
                  </div>
                  <input
                    id="qt-speed"
                    type="range"
                    className="sapp-range"
                    min={0}
                    max={3}
                    step={0.1}
                    value={speedScale}
                    onChange={(e) => setSpeedScale(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="qt-divider" />

              <div className="qt-toggle-list">
                <button
                  type="button"
                  className="sapp-toggle"
                  aria-pressed={showInspector}
                  onClick={() => setShowInspector((prev) => !prev)}
                >
                  <span>Range-query inspector</span>
                  <span className="sapp-switch" aria-hidden="true" />
                </button>

                {showInspector && (
                  <div className="qt-shape-row">
                    <span className="qt-shape-label">Query lens</span>
                    <div
                      className="qt-shape-pills"
                      role="group"
                      aria-label="Query lens shape"
                    >
                      <button
                        type="button"
                        className="sapp-pill"
                        aria-pressed={queryShape === 'circle'}
                        onClick={() => setQueryShape('circle')}
                      >
                        <CircleIcon weight="bold" aria-hidden="true" /> Circle
                      </button>
                      <button
                        type="button"
                        className="sapp-pill"
                        aria-pressed={queryShape === 'box'}
                        onClick={() => setQueryShape('box')}
                      >
                        <SquareIcon weight="bold" aria-hidden="true" /> Box
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  className="sapp-toggle"
                  aria-pressed={showGrid}
                  onClick={() => setShowGrid((prev) => !prev)}
                >
                  <span>Subdivision grid</span>
                  <span className="sapp-switch" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  className="sapp-toggle"
                  aria-pressed={showPoints}
                  onClick={() => setShowPoints((prev) => !prev)}
                >
                  <span>Show points</span>
                  <span className="sapp-switch" aria-hidden="true" />
                </button>
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="qt-about-title">
              <h2 id="qt-about-title">How it works</h2>
              <p className="qt-doc-text">
                Whenever a region holds more points than its{' '}
                <strong>node capacity</strong>, the tree splits it into four
                equal quadrants. Range queries only descend into branches whose
                bounds intersect the lens—turning an <strong>O(N²)</strong>{' '}
                scan into roughly <strong>O(N log N)</strong>.
              </p>
              <Link
                to="/blog/quadtree-algorithm-spatial-indexing"
                className="qt-doc-link"
              >
                Read the spatial indexing guide{' '}
                <ArrowUpRightIcon weight="bold" aria-hidden="true" />
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </StudioSurface>
  );
};

export default QuadtreeSimulationPage;

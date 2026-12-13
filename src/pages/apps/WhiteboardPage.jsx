import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  PencilSimpleIcon,
  EraserIcon,
  TrashIcon,
  DownloadSimpleIcon,
  WavesIcon,
  ArrowUUpLeftIcon,
  ArrowUUpRightIcon,
  MinusIcon,
  SquareIcon,
  CircleIcon,
  ArrowUpRightIcon,
  GridFourIcon,
  DotsNineIcon,
  FileIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './Whiteboard.css';

const SWATCHES = [
  { id: 'charcoal', label: 'Ink Charcoal', value: '#16130f' },
  { id: 'terra', label: 'Terracotta', value: '#c96442' },
  { id: 'sage', label: 'Studio Sage', value: '#3f7a5c' },
  { id: 'brass', label: 'Warm Brass', value: '#c89223' },
  { id: 'slate', label: 'Slate Blue', value: '#365c97' },
  { id: 'plum', label: 'Muted Plum', value: '#77518b' },
];

const PAPER_MODES = [
  { id: 'plain', label: 'Plain', icon: FileIcon },
  { id: 'dots', label: 'Dot grid', icon: DotsNineIcon },
  { id: 'grid', label: 'Square grid', icon: GridFourIcon },
];

const SHAPE_TOOLS = ['line', 'arrow', 'rect', 'circle'];
const MAX_HISTORY = 30;

function drawShapeOnContext(ctx, tool, start, end, color, lineWidth) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();

  const dx = end.x - start.x;
  const dy = end.y - start.y;

  if (tool === 'line') {
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  } else if (tool === 'arrow') {
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();

    const angle = Math.atan2(dy, dx);
    const headLen = Math.max(12, lineWidth * 3.4);
    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(
      end.x - headLen * Math.cos(angle - Math.PI / 6),
      end.y - headLen * Math.sin(angle - Math.PI / 6),
    );
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(
      end.x - headLen * Math.cos(angle + Math.PI / 6),
      end.y - headLen * Math.sin(angle + Math.PI / 6),
    );
    ctx.stroke();
  } else if (tool === 'rect') {
    ctx.strokeRect(start.x, start.y, dx, dy);
  } else if (tool === 'circle') {
    const cx = start.x + dx / 2;
    const cy = start.y + dy / 2;
    const rx = Math.abs(dx) / 2;
    const ry = Math.abs(dy) / 2;
    ctx.ellipse(cx, cy, Math.max(rx, 0.5), Math.max(ry, 0.5), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function paintPaperBackground(ctx, width, height, paperMode) {
  ctx.save();
  ctx.fillStyle = paperMode === 'plain' ? '#ffffff' : '#fffefb';
  ctx.fillRect(0, 0, width, height);

  if (paperMode === 'dots') {
    ctx.fillStyle = 'rgba(22, 19, 15, 0.16)';
    const step = 24;
    for (let x = step / 2; x < width; x += step) {
      for (let y = step / 2; y < height; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (paperMode === 'grid') {
    ctx.strokeStyle = 'rgba(22, 19, 15, 0.08)';
    ctx.lineWidth = 1;
    const step = 28;
    ctx.beginPath();
    for (let x = 0; x <= width; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = 0; y <= height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();
  }
  ctx.restore();
}

const WhiteboardPage = () => {
  const canvasRef = useRef(null);
  const previewCanvasRef = useRef(null);
  const containerRef = useRef(null);
  const isDrawingRef = useRef(false);
  const startPosRef = useRef({ x: 0, y: 0 });
  const lastPosRef = useRef({ x: 0, y: 0 });
  const historyRef = useRef([]);
  const historyIndexRef = useRef(-1);

  const { addToast } = useToast();

  const [color, setColor] = useState(SWATCHES[0].value);
  const [lineWidth, setLineWidth] = useState(4);
  const [tool, setTool] = useState('pen'); // 'pen' | 'eraser' | 'line' | 'arrow' | 'rect' | 'circle'
  const [isSquiggly, setIsSquiggly] = useState(false);
  const [paperMode, setPaperMode] = useState('dots'); // 'plain' | 'dots' | 'grid'
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [strokeCount, setStrokeCount] = useState(0);

  const syncHistoryFlags = useCallback(() => {
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
  }, []);

  const pushSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || canvas.width === 0 || canvas.height === 0) return;
    const ctx = canvas.getContext('2d');
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);

    const nextStack = historyRef.current.slice(0, historyIndexRef.current + 1);
    nextStack.push(snap);
    if (nextStack.length > MAX_HISTORY) {
      nextStack.shift();
    }
    historyRef.current = nextStack;
    historyIndexRef.current = nextStack.length - 1;
    syncHistoryFlags();
  }, [syncHistoryFlags]);

  // Setup and preserve artwork across container resizes
  useEffect(() => {
    const canvas = canvasRef.current;
    const preview = previewCanvasRef.current;
    const container = containerRef.current;
    if (!canvas || !preview || !container) return undefined;

    const resizeCanvas = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));

      if (canvas.width === targetW && canvas.height === targetH) return;

      // Save existing drawing before resize
      let backup = null;
      if (canvas.width > 0 && canvas.height > 0) {
        backup = document.createElement('canvas');
        backup.width = canvas.width;
        backup.height = canvas.height;
        backup.getContext('2d').drawImage(canvas, 0, 0);
      }

      canvas.width = targetW;
      canvas.height = targetH;
      preview.width = targetW;
      preview.height = targetH;

      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const pCtx = preview.getContext('2d');
      pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pCtx.lineCap = 'round';
      pCtx.lineJoin = 'round';

      if (backup) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(backup, 0, 0);
        ctx.restore();
      }

      if (historyRef.current.length === 0) {
        pushSnapshot();
      }
    };

    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(container);
    return () => observer.disconnect();
  }, [pushSnapshot]);

  const getCoordinates = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };

  const clearPreview = () => {
    const preview = previewCanvasRef.current;
    if (!preview) return;
    const pCtx = preview.getContext('2d');
    pCtx.save();
    pCtx.setTransform(1, 0, 0, 1, 0, 0);
    pCtx.clearRect(0, 0, preview.width, preview.height);
    pCtx.restore();
  };

  const handlePointerDown = (event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.currentTarget.setPointerCapture(event.pointerId);

    const pos = getCoordinates(event);
    startPosRef.current = pos;
    lastPosRef.current = pos;
    isDrawingRef.current = true;

    if (!SHAPE_TOOLS.includes(tool)) {
      const ctx = canvasRef.current.getContext('2d');
      ctx.save();
      ctx.globalCompositeOperation =
        tool === 'eraser' ? 'destination-out' : 'source-over';
      ctx.strokeStyle = color;
      ctx.lineWidth = tool === 'eraser' ? Math.max(lineWidth * 2.2, 12) : lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.lineTo(pos.x + 0.01, pos.y + 0.01);
      ctx.stroke();
      ctx.restore();
    }
  };

  const handlePointerMove = (event) => {
    if (!isDrawingRef.current) return;
    const pos = getCoordinates(event);

    if (SHAPE_TOOLS.includes(tool)) {
      clearPreview();
      const pCtx = previewCanvasRef.current.getContext('2d');
      drawShapeOnContext(pCtx, tool, startPosRef.current, pos, color, lineWidth);
      lastPosRef.current = pos;
      return;
    }

    const ctx = canvasRef.current.getContext('2d');
    ctx.save();
    ctx.globalCompositeOperation =
      tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = color;
    ctx.lineWidth = tool === 'eraser' ? Math.max(lineWidth * 2.2, 12) : lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);

    if (isSquiggly && tool === 'pen') {
      const midX = (lastPosRef.current.x + pos.x) / 2;
      const midY = (lastPosRef.current.y + pos.y) / 2;
      const jitter = 14;
      const cx = midX + (Math.random() - 0.5) * jitter;
      const cy = midY + (Math.random() - 0.5) * jitter;
      ctx.quadraticCurveTo(cx, cy, pos.x, pos.y);
    } else {
      ctx.lineTo(pos.x, pos.y);
    }

    ctx.stroke();
    ctx.restore();
    lastPosRef.current = pos;
  };

  const finishStroke = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    if (SHAPE_TOOLS.includes(tool)) {
      clearPreview();
      const ctx = canvasRef.current.getContext('2d');
      drawShapeOnContext(
        ctx,
        tool,
        startPosRef.current,
        lastPosRef.current,
        color,
        lineWidth,
      );
    }

    setStrokeCount((c) => c + 1);
    pushSnapshot();
  };

  const handleUndo = useCallback(() => {
    if (historyIndexRef.current <= 0) return;
    historyIndexRef.current -= 1;
    const snap = historyRef.current[historyIndexRef.current];
    const canvas = canvasRef.current;
    if (canvas && snap) {
      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.putImageData(snap, 0, 0);
      ctx.restore();
    }
    syncHistoryFlags();
  }, [syncHistoryFlags]);

  const handleRedo = useCallback(() => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current += 1;
    const snap = historyRef.current[historyIndexRef.current];
    const canvas = canvasRef.current;
    if (canvas && snap) {
      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.putImageData(snap, 0, 0);
      ctx.restore();
    }
    syncHistoryFlags();
  }, [syncHistoryFlags]);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    pushSnapshot();
    addToast({
      title: 'Canvas cleared',
      message: 'Press Ctrl+Z if you want to restore your sketch.',
      duration: 2400,
    });
  }, [pushSnapshot, addToast]);

  const downloadCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const eCtx = exportCanvas.getContext('2d');
    eCtx.scale(dpr, dpr);

    paintPaperBackground(eCtx, width, height, paperMode);
    eCtx.save();
    eCtx.setTransform(1, 0, 0, 1, 0, 0);
    eCtx.drawImage(canvas, 0, 0);
    eCtx.restore();

    const link = document.createElement('a');
    link.href = exportCanvas.toDataURL('image/png');
    link.download = `whiteboard-sketch-${Date.now()}.png`;
    link.click();
    addToast({
      title: 'PNG saved',
      message: 'Your sketch was downloaded with the current paper style.',
      duration: 2200,
    });
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const k = e.key.toLowerCase();
      if (k === 'p') {
        setTool('pen');
      } else if (k === 'e') {
        setTool('eraser');
      } else if (k === 'g') {
        setPaperMode((prev) => {
          const idx = PAPER_MODES.findIndex((m) => m.id === prev);
          return PAPER_MODES[(idx + 1) % PAPER_MODES.length].id;
        });
      } else if (k === '[') {
        setLineWidth((w) => Math.max(1, w - 2));
      } else if (k === ']') {
        setLineWidth((w) => Math.min(28, w + 2));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const activeColorPreview = tool === 'eraser' ? '#9c948b' : color;
  const dotSize = Math.min(18, Math.max(4, lineWidth));

  return (
    <StudioSurface>
      <Seo
        title="Whiteboard | Fezcodex"
        description="A warm, distraction-free digital whiteboard for sketching, diagrams, and quick ideas."
        keywords={[
          'Fezcodex',
          'whiteboard',
          'drawing',
          'sketch',
          'canvas',
          'draw',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">CREATIVE · SKETCHING</p>
            <h1 className="std-title">Whiteboard</h1>
            <p className="std-intro">
              A clean daylight canvas for loose sketches, diagrams, and quick
              notes. Switch between plain, dotted, or grid paper and export as a
              crisp PNG.
            </p>
          </div>

          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={clearCanvas}
            >
              <TrashIcon weight="bold" size={16} aria-hidden="true" />
              Clear board
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={downloadCanvas}
            >
              <DownloadSimpleIcon weight="bold" size={17} aria-hidden="true" />
              Download PNG
            </button>
          </div>
        </header>

        <div className="wb-workspace">
          {/* Studio Daylight Floating Toolbar */}
          <div className="wb-toolbar" role="toolbar" aria-label="Drawing tools">
            {/* Drawing & Shape Tools */}
            <div className="wb-group" role="group" aria-label="Brushes and shapes">
              <button
                type="button"
                className="wb-tool-btn"
                aria-pressed={tool === 'pen'}
                onClick={() => setTool('pen')}
                title="Pen (P)"
                aria-label="Pen"
              >
                <PencilSimpleIcon size={19} weight="bold" />
              </button>
              <button
                type="button"
                className="wb-tool-btn is-accent"
                aria-pressed={isSquiggly && tool === 'pen'}
                onClick={() => {
                  setTool('pen');
                  setIsSquiggly((s) => !s);
                }}
                title="Squiggly pen"
                aria-label="Squiggly pen"
              >
                <WavesIcon size={19} weight="bold" />
              </button>
              <button
                type="button"
                className="wb-tool-btn"
                aria-pressed={tool === 'eraser'}
                onClick={() => setTool('eraser')}
                title="Eraser (E)"
                aria-label="Eraser"
              >
                <EraserIcon size={19} weight="bold" />
              </button>

              <span className="wb-divider" aria-hidden="true" />

              <button
                type="button"
                className="wb-tool-btn"
                aria-pressed={tool === 'line'}
                onClick={() => setTool('line')}
                title="Straight line"
                aria-label="Line"
              >
                <MinusIcon size={19} weight="bold" />
              </button>
              <button
                type="button"
                className="wb-tool-btn"
                aria-pressed={tool === 'arrow'}
                onClick={() => setTool('arrow')}
                title="Arrow"
                aria-label="Arrow"
              >
                <ArrowUpRightIcon size={19} weight="bold" />
              </button>
              <button
                type="button"
                className="wb-tool-btn"
                aria-pressed={tool === 'rect'}
                onClick={() => setTool('rect')}
                title="Rectangle"
                aria-label="Rectangle"
              >
                <SquareIcon size={19} weight="bold" />
              </button>
              <button
                type="button"
                className="wb-tool-btn"
                aria-pressed={tool === 'circle'}
                onClick={() => setTool('circle')}
                title="Circle / Ellipse"
                aria-label="Circle"
              >
                <CircleIcon size={19} weight="bold" />
              </button>
            </div>

            {/* Studio Daylight Color Swatches */}
            <div className="wb-swatches" role="group" aria-label="Ink color">
              {SWATCHES.map((swatch) => (
                <button
                  key={swatch.id}
                  type="button"
                  className="wb-swatch"
                  style={{ backgroundColor: swatch.value }}
                  aria-label={swatch.label}
                  aria-pressed={color === swatch.value && tool !== 'eraser'}
                  title={swatch.label}
                  onClick={() => {
                    setColor(swatch.value);
                    if (tool === 'eraser') setTool('pen');
                  }}
                />
              ))}
              <label
                className="wb-color-custom"
                title="Custom ink color"
                aria-label="Custom ink color"
              >
                <input
                  type="color"
                  value={color}
                  onChange={(e) => {
                    setColor(e.target.value);
                    if (tool === 'eraser') setTool('pen');
                  }}
                />
              </label>
            </div>

            {/* Stroke Size */}
            <div className="wb-size-wrap">
              <span className="wb-size-preview" aria-hidden="true">
                <span
                  className="wb-size-dot"
                  style={{
                    width: `${dotSize}px`,
                    height: `${dotSize}px`,
                    background: activeColorPreview,
                  }}
                />
              </span>
              <input
                type="range"
                min="1"
                max="28"
                value={lineWidth}
                onChange={(e) => setLineWidth(Number(e.target.value))}
                className="wb-size-slider"
                aria-label="Stroke width"
              />
              <span className="wb-size-num">{lineWidth}px</span>
            </div>

            {/* Paper Background + History */}
            <div className="wb-group">
              <div className="sapp-tabs" role="group" aria-label="Paper style">
                {PAPER_MODES.map((mode) => {
                  const Icon = mode.icon;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      className="sapp-tab"
                      aria-pressed={paperMode === mode.id}
                      onClick={() => setPaperMode(mode.id)}
                      title={`${mode.label} paper (G)`}
                    >
                      <Icon size={15} weight="bold" aria-hidden="true" />
                      <span>{mode.label}</span>
                    </button>
                  );
                })}
              </div>

              <span className="wb-divider" aria-hidden="true" />

              <button
                type="button"
                className="wb-tool-btn"
                onClick={handleUndo}
                disabled={!canUndo}
                title="Undo (Ctrl+Z)"
                aria-label="Undo"
              >
                <ArrowUUpLeftIcon size={19} weight="bold" />
              </button>
              <button
                type="button"
                className="wb-tool-btn"
                onClick={handleRedo}
                disabled={!canRedo}
                title="Redo (Ctrl+Shift+Z)"
                aria-label="Redo"
              >
                <ArrowUUpRightIcon size={19} weight="bold" />
              </button>
            </div>
          </div>

          {/* Drawing Canvas */}
          <div className="wb-canvas-card">
            <div
              ref={containerRef}
              className={`wb-canvas-wrap is-${paperMode}`}
            >
              <canvas
                ref={canvasRef}
                className="wb-canvas-layer"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
              />
              <canvas
                ref={previewCanvasRef}
                className="wb-canvas-layer wb-canvas-preview"
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="wb-footer">
            <div className="wb-shortcuts">
              <span>
                <kbd className="sapp-kbd">P</kbd> Pen
              </span>
              <span>
                <kbd className="sapp-kbd">E</kbd> Eraser
              </span>
              <span>
                <kbd className="sapp-kbd">[</kbd> /{' '}
                <kbd className="sapp-kbd">]</kbd> Size
              </span>
              <span>
                <kbd className="sapp-kbd">G</kbd> Paper
              </span>
              <span>
                <kbd className="sapp-kbd">Ctrl+Z</kbd> Undo
              </span>
            </div>

            <span>
              {strokeCount > 0
                ? `${strokeCount} ${strokeCount === 1 ? 'stroke' : 'strokes'} · Saved locally in memory`
                : 'Drawings stay private on your device.'}
            </span>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default WhiteboardPage;

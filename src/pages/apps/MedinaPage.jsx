import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  DownloadSimpleIcon,
  MagnifyingGlassMinusIcon,
  MagnifyingGlassPlusIcon,
  ShuffleIcon,
  SquaresFourIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import {
  DEFAULT_CITY,
  FORMATS,
  PLANS,
  SCALES,
  WATERS,
  citySvg,
  drawCity,
  generateCity,
} from './medina/cityEngine';
import { PALETTES } from './medina/palettes';
import { CitySurface, LIGHTS, paintCity } from './medina/surface';
import '../../styles/StudioApp.css';
import './Medina.css';

const ZOOMS = [1, 2, 4, 8];
const BUILD_MS = 1900;
const FINISHES = [
  { value: 'textured', label: 'Textured' },
  { value: 'flat', label: 'Flat' },
];
// Some phones refuse canvases much past 4096 pixels a side.
const exportScale = (city) =>
  Math.min(16, Math.floor(4096 / Math.max(city.width, city.height)));
const SWATCHES = ['street', 'roof0', 'roof1', 'roof2', 'roof3', 'water'];

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const newSeed = () => String(Math.floor(Math.random() * 1e6));
const fileName = (city, seed) =>
  `${city.name}-${seed}`
    .normalize('NFD')
    .replace(/[^\w-]+/g, '-')
    .replace(/-+/g, '-')
    .toLowerCase();

const Pills = ({ label, options, value, onChange }) => (
  <div>
    <span className="sapp-label">{label}</span>
    <div className="medina-pills" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="sapp-pill"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  </div>
);

const Range = ({ id, label, value, onChange }) => (
  <div>
    <label className="sapp-label" htmlFor={id}>
      {label}: {value}%
    </label>
    <input
      id={id}
      type="range"
      className="sapp-range"
      min={0}
      max={100}
      step={5}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  </div>
);

const Toggle = ({ label, pressed, onChange }) => (
  <button
    type="button"
    className="sapp-toggle"
    aria-pressed={pressed}
    onClick={() => onChange(!pressed)}
  >
    {label}
    <span className="sapp-switch" aria-hidden="true" />
  </button>
);

const MedinaPage = () => {
  const { addToast } = useToast();
  const canvasRef = useRef(null);
  const mapRef = useRef(null);
  const rendererRef = useRef(null);
  const viewRef = useRef(null);
  const builtRef = useRef(null);
  const frameJob = useRef(0);
  const [work, setWork] = useState(() => ({
    options: DEFAULT_CITY,
    seed: newSeed(),
  }));
  const [past, setPast] = useState([]);
  const [paletteKey, setPaletteKey] = useState('zellige');
  const [shadows, setShadows] = useState(true);
  const [finish, setFinish] = useState('textured');
  const [light, setLight] = useState('morning');
  const [dirt, setDirt] = useState(70);
  const [canTexture, setCanTexture] = useState(true);
  const [restored, setRestored] = useState(0);
  const [zoom, setZoom] = useState(1);
  const frameRef = useRef(null);
  const aimRef = useRef(null);
  const dragRef = useRef(null);

  const { options, seed } = work;
  const { colors } = PALETTES[paletteKey];
  const city = useMemo(() => generateCity(options, seed), [options, seed]);

  const textured = canTexture && finish === 'textured';

  // Paints what the frame shows right now, at the screen's own resolution.
  const paint = useCallback((moving = false, reveal = undefined) => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    const view = viewRef.current;
    if (!frame || !canvas || !view) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(frame.clientWidth * density);
    const height = Math.round(frame.clientHeight * density);
    if (!width || !height) return;
    const scale = (width * view.zoom) / view.city.width;
    const x = (frame.scrollLeft * density) / scale;
    const y = (frame.scrollTop * density) / scale;
    if (rendererRef.current) {
      rendererRef.current.draw({
        x,
        y,
        scale,
        width,
        height,
        reveal,
        dirt: view.dirt / 100,
        light: view.light,
        samples: moving ? 1 : scale < 5 ? 3 : 2,
      });
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = width;
    canvas.height = height;
    ctx.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
    drawCity(ctx, view.city, view.colors, 1, view.shadows);
  }, []);

  useLayoutEffect(() => {
    viewRef.current = { city, colors, shadows, zoom, dirt, light };
  }, [city, colors, shadows, zoom, dirt, light]);

  useEffect(() => {
    const canvas = canvasRef.current;
    rendererRef.current = CitySurface.create(canvas);
    setCanTexture(Boolean(rendererRef.current));
    const lost = (event) => {
      event.preventDefault();
      rendererRef.current = null;
    };
    const back = () => setRestored((count) => count + 1);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', back);
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', back);
      rendererRef.current?.destroy();
      rendererRef.current = null;
    };
  }, [restored]);

  // A new seed goes up from its centre over the surveyor's plan. Any other
  // change is simply repainted.
  useEffect(() => {
    const renderer = rendererRef.current;
    renderer?.setCity(city, colors, { lit: textured, shadows });
    const still = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const known = builtRef.current === seed;
    builtRef.current = seed;
    if (!renderer || still || known) {
      paint();
      return undefined;
    }
    const last = Math.max(city.width, city.height);
    let start = null;
    frameJob.current = requestAnimationFrame(function build(now) {
      start ??= now;
      const done = Math.min(1, (now - start) / BUILD_MS);
      if (done === 1) {
        paint();
        return;
      }
      paint(true, done * done * (3 - 2 * done) * last);
      frameJob.current = requestAnimationFrame(build);
    });
    return () => cancelAnimationFrame(frameJob.current);
  }, [city, colors, shadows, textured, seed, restored, paint]);

  useEffect(() => {
    cancelAnimationFrame(frameJob.current);
    frameJob.current = requestAnimationFrame(() => paint());
  }, [dirt, light, paint]);

  // While the map moves it is drawn quickly, then once more with care.
  useEffect(() => {
    const frame = frameRef.current;
    let job = 0;
    let settle = 0;
    const onScroll = () => {
      cancelAnimationFrame(job);
      cancelAnimationFrame(frameJob.current);
      clearTimeout(settle);
      job = requestAnimationFrame(() => paint(true));
      settle = setTimeout(() => paint(), 140);
    };
    frame.addEventListener('scroll', onScroll, { passive: true });
    const watcher =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            cancelAnimationFrame(job);
            job = requestAnimationFrame(() => paint());
          });
    watcher?.observe(frame);
    return () => {
      frame.removeEventListener('scroll', onScroll);
      watcher?.disconnect();
      cancelAnimationFrame(job);
      clearTimeout(settle);
    };
  }, [paint]);

  // Zooming keeps the spot that was aimed at where it was on screen.
  const zoomTo = (next, event) => {
    const frame = frameRef.current;
    const map = mapRef.current.getBoundingClientRect();
    const box = frame.getBoundingClientRect();
    const x = event ? event.clientX : box.left + box.width / 2;
    const y = event ? event.clientY : box.top + box.height / 2;
    aimRef.current = {
      u: (x - map.left) / map.width,
      v: (y - map.top) / map.height,
      left: x - box.left,
      top: y - box.top,
    };
    setZoom(next);
  };
  useLayoutEffect(() => {
    const aim = aimRef.current;
    if (!aim) return;
    aimRef.current = null;
    const map = mapRef.current;
    frameRef.current.scrollLeft = aim.u * map.offsetWidth - aim.left;
    frameRef.current.scrollTop = aim.v * map.offsetHeight - aim.top;
    cancelAnimationFrame(frameJob.current);
    paint();
  }, [zoom, paint]);

  // Touch scrolls the frame by itself; a mouse drags it, and a click zooms.
  const startDrag = (event) => {
    if (event.pointerType !== 'mouse' || event.button) return;
    const { scrollLeft, scrollTop } = frameRef.current;
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      scrollLeft,
      scrollTop,
      moved: false,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const drag = (event) => {
    const from = dragRef.current;
    if (!from) return;
    const [dx, dy] = [event.clientX - from.x, event.clientY - from.y];
    if (Math.abs(dx) + Math.abs(dy) > 4) from.moved = true;
    frameRef.current.scrollLeft = from.scrollLeft - dx;
    frameRef.current.scrollTop = from.scrollTop - dy;
  };
  const endDrag = (event) => {
    const from = dragRef.current;
    dragRef.current = null;
    if (!from || from.moved || event.type !== 'pointerup') return;
    zoomTo(zoom === ZOOMS[ZOOMS.length - 1] ? 1 : zoom * 2, event);
  };

  const go = useCallback(
    (next) => {
      setPast((previous) => [...previous.slice(-49), work]);
      setWork(next);
    },
    [work],
  );
  const change = (changes) =>
    setWork({ options: { ...options, ...changes }, seed });
  const another = useCallback(
    () => go({ options, seed: newSeed() }),
    [go, options],
  );
  const back = () => {
    setWork(past[past.length - 1]);
    setPast(past.slice(0, -1));
  };
  const surprise = () => {
    go({
      seed: newSeed(),
      options: {
        ...options,
        plan: pick(PLANS).value,
        water: pick(WATERS).value,
        scale: pick(SCALES).value,
        crooked: pick([0, 25, 50, 75, 100]),
        ornament: pick([20, 40, 60, 80, 100]),
        walls: Math.random() < 0.6,
      },
    });
    setPaletteKey(pick(Object.keys(PALETTES)));
    setLight(pick(LIGHTS).value);
  };

  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== ' ' || event.repeat || event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target.closest?.('input, textarea, select, button, a')) return;
      event.preventDefault();
      another();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [another]);

  const save = (blob, extension) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileName(city, seed)}.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
    addToast({
      title: `${city.name} saved`,
      message: `Downloaded as ${extension.toUpperCase()}.`,
      duration: 2000,
    });
  };
  const saveSvg = () =>
    save(
      new Blob([citySvg(city, colors, shadows)], { type: 'image/svg+xml' }),
      'svg',
    );
  const saveImage = () => {
    // Photographic texture makes enormous PNGs, so that finish is saved as JPG.
    const type = textured ? 'jpg' : 'png';
    const scale = exportScale(city);
    let canvas = null;
    if (textured)
      canvas = paintCity(city, colors, scale, { dirt: dirt / 100, light });
    else {
      canvas = document.createElement('canvas');
      canvas.width = city.width * scale;
      canvas.height = city.height * scale;
      drawCity(canvas.getContext('2d'), city, colors, scale, shadows);
    }
    const done = (blob) => {
      if (blob) save(blob, type);
      else
        addToast({
          title: 'Could not make the image',
          message: 'Try a smaller city, or save it as SVG.',
          type: 'error',
        });
    };
    if (canvas)
      canvas.toBlob(done, textured ? 'image/jpeg' : 'image/png', 0.92);
    else done(null);
  };

  const { counts } = city;
  const stats = [
    ['Houses', counts.houses],
    ['Patios', counts.patios],
    ['Landmarks', counts.landmarks],
    options.walls && ['Gates', counts.gates],
    options.water === 'river' && ['Bridges', counts.bridges],
  ].filter(Boolean);

  return (
    <StudioSurface>
      <Seo
        title="Medina | Fezcodex"
        description="Generative city maps in the spirit of al-Andalus, drawn only with right angles. Choose a street plan, water, walls and colours, then save the map as SVG or PNG."
        keywords={[
          'generative art',
          'city map generator',
          'medina',
          'andalusian pattern',
          'procedural city',
          'svg art',
        ]}
      />
      <div className="std-page sapp medina">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" />
          All apps
        </Link>

        <header className="sapp-head">
          <div>
            <span className="std-eyebrow">Generative art · City maps</span>
            <h1 className="std-title">Medina</h1>
            <p className="std-lede">
              Andalusian cities that never existed, drawn with nothing but right
              angles. The houses are packed the way{' '}
              <Link to="/projects/stroque" className="medina-link">
                Stroque
              </Link>{' '}
              packs its boxes.
            </p>
          </div>
          <div className="sapp-head-actions">
            <button type="button" className="sapp-btn-soft" onClick={surprise}>
              <ShuffleIcon weight="bold" size={17} aria-hidden="true" />
              Surprise me
            </button>
          </div>
        </header>

        <div className="sapp-grid-sidebar medina-grid">
          <section
            className="sapp-card medina-controls"
            aria-labelledby="medina-plan-title"
          >
            <div className="sapp-card-head">
              <h2 id="medina-plan-title">City plan</h2>
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={() => {
                  change(DEFAULT_CITY);
                  setPaletteKey('zellige');
                  setShadows(true);
                  setFinish('textured');
                  setLight('morning');
                  setDirt(70);
                }}
              >
                Reset
              </button>
            </div>

            <div>
              <span className="sapp-label">Colours</span>
              <div
                className="medina-palettes"
                role="group"
                aria-label="Colours"
              >
                {Object.entries(PALETTES).map(([key, palette]) => (
                  <button
                    key={key}
                    type="button"
                    className="medina-palette"
                    aria-pressed={key === paletteKey}
                    onClick={() => setPaletteKey(key)}
                  >
                    <span className="medina-swatches" aria-hidden="true">
                      {SWATCHES.map((token) => (
                        <i
                          key={token}
                          style={{ background: palette.colors[token] }}
                        />
                      ))}
                    </span>
                    {palette.label}
                  </button>
                ))}
              </div>
            </div>

            <Pills
              label="Streets"
              options={PLANS}
              value={options.plan}
              onChange={(plan) => change({ plan })}
            />
            <Pills
              label="Water"
              options={WATERS}
              value={options.water}
              onChange={(water) => change({ water })}
            />
            <Pills
              label="Size"
              options={SCALES}
              value={options.scale}
              onChange={(scale) => change({ scale })}
            />
            <Pills
              label="Shape"
              options={FORMATS}
              value={options.format}
              onChange={(format) => change({ format })}
            />
            {options.plan !== 'spiral' && (
              <Range
                id="medina-crooked"
                label="Crooked streets"
                value={options.crooked}
                onChange={(crooked) => change({ crooked })}
              />
            )}
            <Range
              id="medina-ornament"
              label="Patterned roofs"
              value={options.ornament}
              onChange={(ornament) => change({ ornament })}
            />
            <Toggle
              label="City walls and fields"
              pressed={options.walls}
              onChange={(walls) => change({ walls })}
            />
            <Toggle
              label="Tile border"
              pressed={options.border}
              onChange={(border) => change({ border })}
            />
            {canTexture && (
              <Pills
                label="Finish"
                options={FINISHES}
                value={finish}
                onChange={setFinish}
              />
            )}
            {textured ? (
              <>
                <Pills
                  label="Sunlight"
                  options={LIGHTS}
                  value={light}
                  onChange={setLight}
                />
                <Range
                  id="medina-dirt"
                  label="Dirt and wear"
                  value={dirt}
                  onChange={setDirt}
                />
              </>
            ) : (
              <Toggle label="Shadows" pressed={shadows} onChange={setShadows} />
            )}
            <div>
              <label className="sapp-label" htmlFor="medina-seed">
                Seed (the same seed and plan rebuild the same city)
              </label>
              <input
                id="medina-seed"
                className="sapp-input"
                value={seed}
                maxLength={32}
                autoComplete="off"
                onChange={(event) =>
                  setWork({ options, seed: event.target.value })
                }
              />
            </div>
          </section>

          <section className="medina-work" aria-labelledby="medina-name">
            <div className="medina-bar">
              <h2 id="medina-name">{city.name}</h2>
              <div className="medina-actions">
                <button
                  type="button"
                  className="sapp-btn-soft"
                  disabled={!past.length}
                  onClick={back}
                >
                  <ArrowCounterClockwiseIcon
                    weight="bold"
                    size={16}
                    aria-hidden="true"
                  />
                  Previous
                </button>
                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={another}
                >
                  <SquaresFourIcon weight="bold" size={18} aria-hidden="true" />
                  New city
                </button>
              </div>
            </div>
            <div className="medina-stage">
              <div
                ref={frameRef}
                className={`medina-frame${zoom > 1 ? ' is-zoomed' : ''}`}
                style={{ '--ratio': city.width / city.height }}
              >
                <div
                  ref={mapRef}
                  className="medina-map"
                  style={{ width: `${zoom * 100}%` }}
                >
                  <canvas
                    ref={canvasRef}
                    className="medina-canvas"
                    style={{ width: `${100 / zoom}%` }}
                    role="img"
                    aria-label={`Map of ${city.name}, ${counts.houses} houses`}
                    onPointerDown={startDrag}
                    onPointerMove={drag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                  />
                </div>
              </div>
              <div className="medina-zoom" role="group" aria-label="Zoom">
                <button
                  type="button"
                  aria-label="Zoom out"
                  disabled={zoom === ZOOMS[0]}
                  onClick={() => zoomTo(zoom / 2)}
                >
                  <MagnifyingGlassMinusIcon weight="bold" size={18} />
                </button>
                <span aria-live="polite">{zoom}×</span>
                <button
                  type="button"
                  aria-label="Zoom in"
                  disabled={zoom === ZOOMS[ZOOMS.length - 1]}
                  onClick={() => zoomTo(zoom * 2)}
                >
                  <MagnifyingGlassPlusIcon weight="bold" size={18} />
                </button>
              </div>
            </div>
            <div className="medina-bar">
              <dl className="medina-stats">
                {stats.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="medina-actions">
                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={saveSvg}
                  title="Vector drawing in flat colours"
                >
                  <DownloadSimpleIcon
                    weight="bold"
                    size={16}
                    aria-hidden="true"
                  />
                  Save SVG
                </button>
                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={saveImage}
                >
                  <DownloadSimpleIcon
                    weight="bold"
                    size={16}
                    aria-hidden="true"
                  />
                  Save {textured ? 'JPG' : 'PNG'}
                </button>
              </div>
            </div>
            <p className="medina-hint">
              Click the map to look closer and drag to move around.{' '}
              <kbd className="sapp-kbd">Space</kbd> builds another city.
            </p>
          </section>
        </div>
      </div>
    </StudioSurface>
  );
};

export default MedinaPage;

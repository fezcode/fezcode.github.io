import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowsLeftRightIcon,
  DownloadSimpleIcon,
  FilmStripIcon,
  ImageIcon,
  PauseIcon,
  PlayIcon,
  ShuffleIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useAnimation } from '../../context/AnimationContext';
import { useToast } from '../../hooks/useToast';
import { MELTS } from './gooey-melt/motion';
import { SAMPLES, readPhoto, thumbOf } from './gooey-melt/photos';
import { createMeltRenderer } from './gooey-melt/renderer';
import '../../styles/StudioApp.css';
import './GooeyMelt.css';

const SHAPES = [
  { id: 'square', label: 'Square', aspect: 1 },
  { id: 'portrait', label: 'Portrait', aspect: 4 / 5 },
  { id: 'story', label: 'Story', aspect: 9 / 16 },
  { id: 'wide', label: 'Wide', aspect: 16 / 9 },
  { id: 'photo', label: 'Photo 1', aspect: null },
];

const SLIDERS = [
  { key: 'stick', label: 'Stickiness' },
  { key: 'size', label: 'Blob size' },
  { key: 'bend', label: 'Lens bend' },
  { key: 'gloss', label: 'Shine' },
];

const LENGTHS = [4, 6, 10];
const HALF_MELTED = 0.25;
const PREVIEW_SIDE = 1080;
const STILL_SIDE = 2160;

// Even numbers only: video encoders refuse odd sizes.
export const frameSize = (aspect, side) => {
  const even = (v) => Math.max(2, Math.round(v / 2) * 2);
  return aspect >= 1
    ? [even(side), even(side / aspect)]
    : [even(side * aspect), even(side)];
};

const videoType = () =>
  typeof MediaRecorder === 'undefined'
    ? null
    : [
        'video/mp4;codecs=avc1.640028',
        'video/mp4',
        'video/webm;codecs=vp9',
        'video/webm',
      ].find((type) => MediaRecorder.isTypeSupported(type));

const save = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

const PhotoSlot = ({ index, photo, disabled, onFile }) => {
  const [over, setOver] = useState(false);
  return (
    <label
      className={`gm-slot${over ? ' is-over' : ''}${disabled ? ' is-off' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (!disabled) onFile(e.dataTransfer.files[0]);
      }}
    >
      <input
        type="file"
        accept="image/*"
        className="sapp-sr"
        disabled={disabled}
        aria-label={`Choose photo ${index + 1}`}
        onChange={(e) => {
          onFile(e.target.files[0]);
          // Let the same file be picked again.
          e.target.value = '';
        }}
      />
      <span className="gm-slot-pic">
        {photo?.thumb ? <img src={photo.thumb} alt="" /> : <ImageIcon />}
        <span className="gm-slot-no">{index + 1}</span>
      </span>
      <span className="gm-slot-name">{photo?.name || 'Loading'}</span>
      <span className="gm-slot-hint">Click or drop a photo</span>
    </label>
  );
};

const GooeyMeltPage = () => {
  const { addToast } = useToast();
  const { reduceMotion } = useAnimation();
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const phaseRef = useRef(HALF_MELTED);
  const scrubRef = useRef(null);
  const recorderRef = useRef(null);

  const [photos, setPhotos] = useState([null, null]);
  const [look, setLook] = useState({
    melt: 'drip',
    seed: 7,
    stick: 0.5,
    size: 0.5,
    bend: 0.5,
    gloss: 0.6,
  });
  const [shape, setShape] = useState('square');
  const [seconds, setSeconds] = useState(6);
  const [playing, setPlaying] = useState(
    () =>
      !reduceMotion &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  const [recording, setRecording] = useState(false);
  const [broken, setBroken] = useState(false);

  const first = photos[0]?.source;
  const aspect =
    SHAPES.find((s) => s.id === shape).aspect ??
    (first ? Math.min(2, Math.max(0.5, first.width / first.height)) : 1);
  const [width, height] = frameSize(aspect, PREVIEW_SIDE);

  const draw = useCallback(() => {
    rendererRef.current?.draw(phaseRef.current, look);
    if (scrubRef.current) scrubRef.current.value = phaseRef.current;
  }, [look]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const renderer = createMeltRenderer(canvas);
    if (!renderer) {
      setBroken(true);
      return undefined;
    }
    rendererRef.current = renderer;
    const lost = () => {
      setBroken(true);
      setPlaying(false);
    };
    canvas.addEventListener('webglcontextlost', lost);
    setPhotos(
      SAMPLES.map(({ name, make }) => {
        const source = make();
        return { name, source, thumb: thumbOf(source) };
      }),
    );
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      const recorder = recorderRef.current;
      if (recorder) {
        recorder.onstop = null;
        if (recorder.state !== 'inactive') recorder.stop();
        recorderRef.current = null;
      }
      renderer.destroy();
      rendererRef.current = null;
    };
  }, []);

  useEffect(() => {
    photos.forEach((photo, i) => {
      if (photo) rendererRef.current?.setPhoto(i, photo.source);
    });
  }, [photos]);

  // Changing the canvas size clears it, so this also covers a new shape.
  useEffect(() => {
    draw();
  }, [draw, photos, width, height]);

  useEffect(() => {
    if (!playing && !recording) return undefined;
    let raf = 0;
    let last = 0;
    const tick = (now) => {
      // A hidden tab stops the clock; don't jump ahead when it returns.
      const step = last ? Math.min(now - last, 100) / 1000 / seconds : 0;
      last = now;
      phaseRef.current += step;
      if (phaseRef.current >= 1) {
        phaseRef.current -= 1;
        if (recorderRef.current?.state === 'recording') {
          phaseRef.current = 0;
          recorderRef.current.stop();
        }
      }
      draw();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, recording, seconds, draw]);

  const pickPhoto = async (index, file) => {
    if (!file) return;
    try {
      const source = await readPhoto(file);
      const photo = { name: file.name, source, thumb: thumbOf(source) };
      setPhotos((prev) => prev.map((p, i) => (i === index ? photo : p)));
    } catch {
      addToast({
        title: 'Could not open that photo',
        message: 'This browser cannot read the file. Try a JPEG, PNG or WebP.',
        type: 'error',
      });
    }
  };

  const saveStill = () => {
    const canvas = canvasRef.current;
    const renderer = rendererRef.current;
    if (!renderer) return;
    // Draw one large frame, copy it out, then go back to the preview size.
    [canvas.width, canvas.height] = frameSize(
      aspect,
      Math.min(STILL_SIDE, renderer.maxSize),
    );
    const size = `${canvas.width} × ${canvas.height}`;
    draw();
    const copy = document.createElement('canvas');
    copy.width = canvas.width;
    copy.height = canvas.height;
    copy.getContext('2d').drawImage(canvas, 0, 0);
    canvas.width = width;
    canvas.height = height;
    draw();
    copy.toBlob((blob) => {
      if (!blob) {
        addToast({
          title: 'Could not save the image',
          message: 'The browser ran out of room for it. Try again.',
          type: 'error',
        });
        return;
      }
      save(blob, `gooey-melt-${Date.now()}.png`);
      addToast({
        title: 'Still saved',
        message: `PNG, ${size}.`,
        type: 'success',
      });
    }, 'image/png');
  };

  const saveVideo = () => {
    const canvas = canvasRef.current;
    const type = videoType();
    if (!type || !canvas.captureStream) {
      addToast({
        title: 'Video not supported',
        message: 'This browser cannot record a canvas. Save a still instead.',
        type: 'error',
      });
      return;
    }
    let recorder;
    const stream = canvas.captureStream(60);
    const fail = () => {
      stream.getTracks().forEach((track) => track.stop());
      recorderRef.current = null;
      setRecording(false);
      addToast({
        title: 'Recording failed',
        message: 'The browser stopped the video. Try a smaller shape.',
        type: 'error',
      });
    };
    try {
      recorder = new MediaRecorder(stream, {
        mimeType: type,
        videoBitsPerSecond: 12_000_000,
      });
      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => {
        recorder.onstop = null;
        fail();
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        recorderRef.current = null;
        setRecording(false);
        const kind = type.split(';')[0];
        const ext = kind === 'video/mp4' ? 'mp4' : 'webm';
        save(
          new Blob(chunks, { type: kind }),
          `gooey-melt-${Date.now()}.${ext}`,
        );
        addToast({
          title: 'Loop saved',
          message: `${seconds} seconds, ${ext.toUpperCase()}.`,
          type: 'success',
        });
      };
      phaseRef.current = 0;
      draw();
      recorder.start();
    } catch {
      fail();
      return;
    }
    recorderRef.current = recorder;
    setRecording(true);
  };

  const change = (patch) => setLook((prev) => ({ ...prev, ...patch }));
  const locked = recording || broken;

  return (
    <StudioSurface>
      <Seo
        title="Gooey Melt | Fezcodex"
        description="Melt one photo into another with sticky, glossy goo. Pick two photos, choose how they melt, and save a still or a looping video."
        keywords={[
          'Fezcodex',
          'gooey effect',
          'photo melt',
          'photo morph',
          'metaballs',
          'liquid transition',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">PHOTOS · LIQUID</p>
            <h1 className="std-title">Gooey melt</h1>
            <p className="std-intro">
              Two photos go in, and one melts into the other in thick, sticky
              goo. Stop it wherever it looks best and save that frame, or save
              the whole loop as a video. Your photos stay on your device.
            </p>
          </div>
        </header>

        <div className="sapp-grid gm-grid">
          <section
            className="sapp-stage std-flow gm-stage"
            aria-label="Preview"
          >
            <StudioFlow />
            <StudioShapes />

            <div className="gm-mat">
              {broken && (
                <p className="sapp-error" role="alert">
                  The melt needs WebGL, and this browser has it turned off or
                  ran out of graphics memory. Reload the page, or try another
                  browser.
                </p>
              )}
              <canvas
                ref={canvasRef}
                width={width}
                height={height}
                className="gm-canvas"
                hidden={broken}
                role="img"
                aria-label="Photo 1 and photo 2 melting into each other"
              />
            </div>

            <div className="gm-bar">
              <button
                type="button"
                className="gm-play"
                onClick={() => setPlaying((on) => !on)}
                disabled={locked}
                aria-label={playing ? 'Pause' : 'Play'}
              >
                {playing ? (
                  <PauseIcon weight="fill" aria-hidden="true" />
                ) : (
                  <PlayIcon weight="fill" aria-hidden="true" />
                )}
              </button>
              <div className="gm-scrub">
                <input
                  ref={scrubRef}
                  type="range"
                  min="0"
                  max="1"
                  step="0.001"
                  defaultValue={HALF_MELTED}
                  className="sapp-range"
                  aria-label="Position in the melt"
                  disabled={locked}
                  onChange={(e) => {
                    setPlaying(false);
                    phaseRef.current = Number(e.target.value);
                    draw();
                  }}
                />
                <div className="gm-ticks" aria-hidden="true">
                  <span>Photo 1</span>
                  <span>Photo 2</span>
                  <span>Photo 1</span>
                </div>
              </div>
            </div>

            <div className="gm-actions">
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={saveVideo}
                disabled={locked}
              >
                <FilmStripIcon weight="bold" aria-hidden="true" />{' '}
                {recording ? 'Recording…' : 'Save loop'}
              </button>
              <button
                type="button"
                className="sapp-btn-main"
                onClick={saveStill}
                disabled={locked}
              >
                <DownloadSimpleIcon weight="bold" aria-hidden="true" /> Save
                still
              </button>
            </div>
            <p className="sapp-sr" role="status">
              {recording ? `Recording a ${seconds} second loop` : ''}
            </p>
          </section>

          <div className="sapp-stack">
            <section className="sapp-card" aria-label="Photos">
              <div className="sapp-card-head">
                <h2>Photos</h2>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  disabled={locked}
                  onClick={() => setPhotos(([a, b]) => [b, a])}
                >
                  <ArrowsLeftRightIcon weight="bold" aria-hidden="true" /> Swap
                </button>
              </div>
              <div className="gm-slots">
                {photos.map((photo, i) => (
                  <PhotoSlot
                    // The slot is the thing here, not the photo inside it.
                    // eslint-disable-next-line react/no-array-index-key
                    key={i}
                    index={i}
                    photo={photo}
                    disabled={locked}
                    onFile={(file) => pickPhoto(i, file)}
                  />
                ))}
              </div>
            </section>

            <section className="sapp-card" aria-label="Melt">
              <div className="sapp-card-head">
                <h2>Melt</h2>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  disabled={locked}
                  onClick={() => change({ seed: (look.seed % 999) + 1 })}
                >
                  <ShuffleIcon weight="bold" aria-hidden="true" /> New shapes
                </button>
              </div>
              <div className="gm-melts" role="group" aria-label="Melt style">
                {MELTS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="gm-melt"
                    aria-pressed={look.melt === m.id}
                    disabled={locked}
                    onClick={() => change({ melt: m.id })}
                  >
                    <strong>{m.label}</strong>
                    <span>{m.hint}</span>
                  </button>
                ))}
              </div>
              {SLIDERS.map(({ key, label }) => (
                <label key={key} className="gm-slider">
                  <span>{label}</span>
                  <span aria-hidden="true">{Math.round(look[key] * 100)}</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    className="sapp-range"
                    aria-label={label}
                    value={look[key]}
                    disabled={locked}
                    onChange={(e) => change({ [key]: Number(e.target.value) })}
                  />
                </label>
              ))}
            </section>

            <section className="sapp-card" aria-label="Frame">
              <h2>Frame</h2>
              <div>
                <span className="sapp-label">Shape</span>
                <div className="gm-pills" role="group" aria-label="Shape">
                  {SHAPES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className="sapp-pill"
                      aria-pressed={shape === s.id}
                      disabled={locked}
                      onClick={() => setShape(s.id)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="sapp-label">Loop length</span>
                <div className="gm-pills" role="group" aria-label="Loop length">
                  {LENGTHS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className="sapp-pill"
                      aria-pressed={seconds === s}
                      disabled={locked}
                      onClick={() => setSeconds(s)}
                    >
                      {s} seconds
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default GooeyMeltPage;

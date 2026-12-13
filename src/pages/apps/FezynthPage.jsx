import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  RecordIcon,
  DownloadSimpleIcon,
  MinusIcon,
  PlusIcon,
  SpeakerSlashIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './Fezynth.css';

// Semitone offsets from C of the selected base octave (17 keys: C to E+1)
const WHITE_KEYS = [
  { key: 'a', note: 'C', semitone: 0, black: { key: 'w', note: 'C#', semitone: 1 } },
  { key: 's', note: 'D', semitone: 2, black: { key: 'e', note: 'D#', semitone: 3 } },
  { key: 'd', note: 'E', semitone: 4, black: null },
  { key: 'f', note: 'F', semitone: 5, black: { key: 't', note: 'F#', semitone: 6 } },
  { key: 'g', note: 'G', semitone: 7, black: { key: 'y', note: 'G#', semitone: 8 } },
  { key: 'h', note: 'A', semitone: 9, black: { key: 'u', note: 'A#', semitone: 10 } },
  { key: 'j', note: 'B', semitone: 11, black: null },
  { key: 'k', note: 'C', semitone: 12, black: { key: 'o', note: 'C#', semitone: 13 } },
  { key: 'l', note: 'D', semitone: 14, black: { key: 'p', note: 'D#', semitone: 15 } },
  { key: ';', note: 'E', semitone: 16, black: null },
];

const KEY_TO_SEMITONE = {};
WHITE_KEYS.forEach((wk) => {
  KEY_TO_SEMITONE[wk.key] = { note: wk.note, semitone: wk.semitone };
  if (wk.black) {
    KEY_TO_SEMITONE[wk.black.key] = {
      note: wk.black.note,
      semitone: wk.black.semitone,
    };
  }
});

const WAVEFORMS = [
  { id: 'sine', label: 'Sine', path: 'M1 6 Q5 1 9 6 T17 6' },
  { id: 'triangle', label: 'Triangle', path: 'M1 6 L5 1.5 L13 10.5 L17 6' },
  { id: 'sawtooth', label: 'Sawtooth', path: 'M1 9.5 L9 2 V9.5 L17 2' },
  { id: 'square', label: 'Square', path: 'M1 9.5 V2.5 H9 V9.5 H17' },
];

const PRESETS = [
  {
    id: 'warm-pad',
    name: 'Warm pad',
    waveform: 'sine',
    attack: 0.24,
    release: 1.1,
    filterFreq: 2600,
    isDistorted: false,
    octave: 4,
  },
  {
    id: 'glass-keys',
    name: 'Glass keys',
    waveform: 'triangle',
    attack: 0.02,
    release: 0.65,
    filterFreq: 5200,
    isDistorted: false,
    octave: 5,
  },
  {
    id: 'analog-brass',
    name: 'Analog brass',
    waveform: 'sawtooth',
    attack: 0.12,
    release: 0.45,
    filterFreq: 1850,
    isDistorted: false,
    octave: 4,
  },
  {
    id: 'chiptune',
    name: 'Chiptune lead',
    waveform: 'square',
    attack: 0.01,
    release: 0.2,
    filterFreq: 6800,
    isDistorted: false,
    octave: 4,
  },
  {
    id: 'grit-bass',
    name: 'Grit bass',
    waveform: 'sawtooth',
    attack: 0.02,
    release: 0.35,
    filterFreq: 1100,
    isDistorted: true,
    octave: 2,
  },
];

const MIN_OCTAVE = 2;
const MAX_OCTAVE = 6;

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function semitoneToMidi(baseOctave, semitone) {
  return (baseOctave + 1) * 12 + semitone;
}

function formatNoteLabel(note, baseOctave, semitone) {
  const oct = baseOctave + Math.floor(semitone / 12);
  return `${note}${oct}`;
}

function makeDistortionCurve(amount = 320) {
  const k = typeof amount === 'number' ? amount : 50;
  const samples = 44100;
  const curve = new Float32Array(samples);
  const deg = Math.PI / 180;
  for (let i = 0; i < samples; i += 1) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

const FezynthPage = () => {
  const { addToast } = useToast();

  const [volume, setVolume] = useState(0.5);
  const [waveform, setWaveform] = useState('sine');
  const [attack, setAttack] = useState(0.08);
  const [release, setRelease] = useState(0.5);
  const [filterFreq, setFilterFreq] = useState(4200);
  const [octave, setOctave] = useState(4);
  const [isDistorted, setIsDistorted] = useState(false);
  const [holdMode, setHoldMode] = useState(false);
  const [activePreset, setActivePreset] = useState('custom');
  const [isRecording, setIsRecording] = useState(false);
  const [activeNotes, setActiveNotes] = useState({});

  const activeNotesRef = useRef({});
  const canvasRef = useRef(null);
  const analyserRef = useRef(null);
  const animationRef = useRef(null);
  const audioContextRef = useRef(null);
  const masterGainRef = useRef(null);
  const filterNodeRef = useRef(null);
  const dryGainRef = useRef(null);
  const wetGainRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const mediaStreamDestRef = useRef(null);
  const audioChunksRef = useRef([]);

  // Build persistent Web Audio graph once on mount
  useEffect(() => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return undefined;

    const ctx = new AudioCtx();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 4200;
    filter.Q.value = 1.2;

    const distortion = ctx.createWaveShaper();
    distortion.curve = makeDistortionCurve(320);
    distortion.oversample = '4x';

    const dryGain = ctx.createGain();
    const wetGain = ctx.createGain();
    dryGain.gain.value = 1;
    wetGain.gain.value = 0;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.5;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.85;

    filter.connect(dryGain);
    filter.connect(distortion);
    distortion.connect(wetGain);
    dryGain.connect(masterGain);
    wetGain.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);

    audioContextRef.current = ctx;
    filterNodeRef.current = filter;
    dryGainRef.current = dryGain;
    wetGainRef.current = wetGain;
    masterGainRef.current = masterGain;
    analyserRef.current = analyser;

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      ctx.close();
    };
  }, []);

  // Sync audio parameters smoothly without resetting AudioContext
  useEffect(() => {
    const ctx = audioContextRef.current;
    if (!ctx || !masterGainRef.current) return;
    masterGainRef.current.gain.setTargetAtTime(volume, ctx.currentTime, 0.015);
  }, [volume]);

  useEffect(() => {
    const ctx = audioContextRef.current;
    if (!ctx || !filterNodeRef.current) return;
    filterNodeRef.current.frequency.setTargetAtTime(
      filterFreq,
      ctx.currentTime,
      0.02,
    );
  }, [filterFreq]);

  useEffect(() => {
    const ctx = audioContextRef.current;
    if (!ctx || !dryGainRef.current || !wetGainRef.current) return;
    dryGainRef.current.gain.setTargetAtTime(
      isDistorted ? 0.15 : 1,
      ctx.currentTime,
      0.02,
    );
    wetGainRef.current.gain.setTargetAtTime(
      isDistorted ? 0.65 : 0,
      ctx.currentTime,
      0.02,
    );
  }, [isDistorted]);

  // Live Studio Daylight Oscilloscope
  useEffect(() => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return undefined;

    const ctx = canvas.getContext('2d');
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);
      analyser.getByteTimeDomainData(dataArray);

      const { width, height } = canvas;
      ctx.fillStyle = '#fffefb';
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural grid
      ctx.strokeStyle = 'rgba(22, 19, 15, 0.06)';
      ctx.lineWidth = 1;
      for (let gx = 60; gx < width; gx += 60) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = 45; gy < height; gy += 45) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // Center zero-crossing reference line
      ctx.strokeStyle = 'rgba(22, 19, 15, 0.12)';
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      // Waveform path
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = isDistorted ? '#c96442' : '#3f7a5c';
      ctx.beginPath();

      const sliceWidth = width / bufferLength;
      let x = 0;
      for (let i = 0; i < bufferLength; i += 1) {
        const v = dataArray[i] / 128.0;
        const y = (v * height) / 2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth;
      }
      ctx.lineTo(width, height / 2);
      ctx.stroke();
    };

    draw();
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isDistorted]);

  const stopNote = useCallback(
    (noteId) => {
      const ctx = audioContextRef.current;
      const entry = activeNotesRef.current[noteId];
      if (!ctx || !entry) return;

      const { oscillator, gainNode } = entry;
      const now = ctx.currentTime;
      const rel = Math.max(0.02, release);
      const currentVal = Math.max(0.0005, gainNode.gain.value);

      gainNode.gain.cancelScheduledValues(now);
      gainNode.gain.setValueAtTime(currentVal, now);
      gainNode.gain.exponentialRampToValueAtTime(0.0005, now + rel);

      try {
        oscillator.stop(now + rel + 0.02);
      } catch {
        // Oscillator already stopped
      }

      delete activeNotesRef.current[noteId];
      setActiveNotes((prev) => {
        if (!prev[noteId]) return prev;
        const next = { ...prev };
        delete next[noteId];
        return next;
      });
    },
    [release],
  );

  const playNote = useCallback(
    (midi, label) => {
      const ctx = audioContextRef.current;
      const target = filterNodeRef.current;
      if (!ctx || !target) return;
      if (ctx.state === 'suspended') ctx.resume();

      const noteId = String(midi);
      if (activeNotesRef.current[noteId]) return;

      const freq = midiToFreq(midi);
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.type = waveform;
      oscillator.frequency.setValueAtTime(freq, ctx.currentTime);

      const atk = Math.max(0.005, attack);
      gainNode.gain.setValueAtTime(0.0005, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.35, ctx.currentTime + atk);

      oscillator.connect(gainNode);
      gainNode.connect(target);
      oscillator.start();

      activeNotesRef.current[noteId] = { oscillator, gainNode, label, freq };
      setActiveNotes((prev) => ({
        ...prev,
        [noteId]: { label, freq },
      }));
    },
    [waveform, attack],
  );

  const stopAllNotes = useCallback(() => {
    Object.keys(activeNotesRef.current).forEach((id) => stopNote(id));
  }, [stopNote]);

  const handleKeyPress = useCallback(
    (midi, label) => {
      if (holdMode) {
        const noteId = String(midi);
        if (activeNotesRef.current[noteId]) {
          stopNote(noteId);
        } else {
          playNote(midi, label);
        }
      } else {
        playNote(midi, label);
      }
    },
    [holdMode, playNote, stopNote],
  );

  const handleKeyRelease = useCallback(
    (midi) => {
      if (!holdMode) {
        stopNote(String(midi));
      }
    },
    [holdMode, stopNote],
  );

  const applyPreset = (preset) => {
    stopAllNotes();
    setWaveform(preset.waveform);
    setAttack(preset.attack);
    setRelease(preset.release);
    setFilterFreq(preset.filterFreq);
    setIsDistorted(preset.isDistorted);
    setOctave(preset.octave);
    setActivePreset(preset.id);
    addToast({
      title: preset.name,
      message: `${preset.waveform} voice loaded on octave ${preset.octave}.`,
      duration: 2000,
    });
  };

  const shiftOctave = useCallback(
    (delta) => {
      stopAllNotes();
      setOctave((prev) =>
        Math.min(MAX_OCTAVE, Math.max(MIN_OCTAVE, prev + delta)),
      );
    },
    [stopAllNotes],
  );

  const handleRecording = () => {
    const ctx = audioContextRef.current;
    if (!ctx || !analyserRef.current) return;

    if (!isRecording) {
      if (ctx.state === 'suspended') ctx.resume();
      if (!mediaStreamDestRef.current) {
        mediaStreamDestRef.current = ctx.createMediaStreamDestination();
        analyserRef.current.connect(mediaStreamDestRef.current);
      }
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(mediaStreamDestRef.current.stream);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `fezynth-recording-${Date.now()}.webm`;
        link.click();
        URL.revokeObjectURL(url);
        audioChunksRef.current = [];
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      addToast({
        title: 'Recording started',
        message: 'Play notes on the keyboard, then click Stop & save.',
        type: 'info',
      });
    } else {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
      addToast({
        title: 'Recording saved',
        message: 'Your synth take has been downloaded.',
        type: 'success',
      });
    }
  };

  // Computer keyboard playback + Z/X octave switching
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'z') {
        e.preventDefault();
        shiftOctave(-1);
        return;
      }
      if (key === 'x') {
        e.preventDefault();
        shiftOctave(1);
        return;
      }

      const mapped = KEY_TO_SEMITONE[key];
      if (mapped) {
        e.preventDefault();
        const midi = semitoneToMidi(octave, mapped.semitone);
        const label = formatNoteLabel(mapped.note, octave, mapped.semitone);
        handleKeyPress(midi, label);
      }
    };

    const onKeyUp = (e) => {
      const key = e.key.toLowerCase();
      const mapped = KEY_TO_SEMITONE[key];
      if (mapped) {
        const midi = semitoneToMidi(octave, mapped.semitone);
        handleKeyRelease(midi);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [octave, handleKeyPress, handleKeyRelease, shiftOctave]);

  const activeList = useMemo(() => Object.values(activeNotes), [activeNotes]);
  const primaryActive = activeList[activeList.length - 1] || null;
  const rangeLabel = `C${octave} – E${octave + 1}`;

  return (
    <StudioSurface>
      <Seo
        title="Fezynth | Fezcodex"
        description="A modular, browser-based synthesizer for sound design."
        keywords={[
          'synthesizer',
          'web audio',
          'music',
          'generative',
          'fezcodex',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">AUDIO · SYNTHESIZER</p>
            <h1 className="std-title">Fezynth</h1>
            <p className="std-intro">
              A warm polyphonic synthesizer right in your browser. Shape an
              oscillator, switch octaves, and play with your mouse or computer
              keyboard.
            </p>
          </div>

          <div className="sapp-head-actions">
            {activeList.length > 0 && (
              <button
                type="button"
                className="sapp-btn-soft"
                onClick={stopAllNotes}
              >
                <SpeakerSlashIcon weight="bold" size={16} aria-hidden="true" />
                Stop notes
              </button>
            )}
            <button
              type="button"
              onClick={handleRecording}
              className={isRecording ? 'sapp-btn-terra' : 'sapp-btn-main'}
            >
              {isRecording ? (
                <>
                  <span className="fzn-rec-dot" aria-hidden="true" />
                  <DownloadSimpleIcon
                    weight="bold"
                    size={16}
                    aria-hidden="true"
                  />
                  Stop &amp; save
                </>
              ) : (
                <>
                  <RecordIcon weight="fill" size={16} aria-hidden="true" />
                  Record audio
                </>
              )}
            </button>
          </div>
        </header>

        <div className="fzn-grid">
          {/* Left sidebar: Voice presets & synth controls */}
          <aside className="sapp-card fzn-controls-card" aria-label="Synth controls">
            <div className="fzn-section">
              <div className="fzn-label-row">
                <h2>Voice presets</h2>
                <SparkleIcon weight="duotone" size={18} aria-hidden="true" />
              </div>
              <div className="fzn-presets">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="sapp-pill"
                    aria-pressed={activePreset === preset.id}
                    onClick={() => applyPreset(preset)}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="fzn-section">
              <span className="sapp-label">Waveform</span>
              <div className="fzn-wave-grid" role="group" aria-label="Waveform">
                {WAVEFORMS.map((wf) => (
                  <button
                    key={wf.id}
                    type="button"
                    className="fzn-wave-btn"
                    aria-pressed={waveform === wf.id}
                    onClick={() => {
                      setWaveform(wf.id);
                      setActivePreset('custom');
                    }}
                  >
                    <svg
                      className="fzn-wave-icon"
                      viewBox="0 0 18 12"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d={wf.path} />
                    </svg>
                    {wf.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="fzn-section">
              <div className="fzn-slider-group">
                <div className="fzn-label-row">
                  <label htmlFor="fzn-volume" className="sapp-label">
                    Master volume
                  </label>
                  <span className="fzn-value">{Math.round(volume * 100)}%</span>
                </div>
                <input
                  id="fzn-volume"
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="sapp-range"
                />
              </div>

              <div className="fzn-slider-group">
                <div className="fzn-label-row">
                  <label htmlFor="fzn-filter" className="sapp-label">
                    Tone filter
                  </label>
                  <span className="fzn-value">
                    {filterFreq >= 1000
                      ? `${(filterFreq / 1000).toFixed(1)} kHz`
                      : `${filterFreq} Hz`}
                  </span>
                </div>
                <input
                  id="fzn-filter"
                  type="range"
                  min="250"
                  max="8000"
                  step="50"
                  value={filterFreq}
                  onChange={(e) => {
                    setFilterFreq(parseFloat(e.target.value));
                    setActivePreset('custom');
                  }}
                  className="sapp-range"
                />
              </div>

              <div className="fzn-slider-pair">
                <div className="fzn-slider-group">
                  <div className="fzn-label-row">
                    <label htmlFor="fzn-attack" className="sapp-label">
                      Attack
                    </label>
                    <span className="fzn-value">{attack.toFixed(2)}s</span>
                  </div>
                  <input
                    id="fzn-attack"
                    type="range"
                    min="0.01"
                    max="1.5"
                    step="0.01"
                    value={attack}
                    onChange={(e) => {
                      setAttack(parseFloat(e.target.value));
                      setActivePreset('custom');
                    }}
                    className="sapp-range"
                  />
                </div>

                <div className="fzn-slider-group">
                  <div className="fzn-label-row">
                    <label htmlFor="fzn-release" className="sapp-label">
                      Release
                    </label>
                    <span className="fzn-value">{release.toFixed(2)}s</span>
                  </div>
                  <input
                    id="fzn-release"
                    type="range"
                    min="0.05"
                    max="3"
                    step="0.05"
                    value={release}
                    onChange={(e) => {
                      setRelease(parseFloat(e.target.value));
                      setActivePreset('custom');
                    }}
                    className="sapp-range"
                  />
                </div>
              </div>
            </div>

            <div className="fzn-section">
              <button
                type="button"
                className="sapp-toggle"
                aria-pressed={isDistorted}
                onClick={() => {
                  setIsDistorted((v) => !v);
                  setActivePreset('custom');
                }}
              >
                <span>Warm overdrive</span>
                <span className="sapp-switch" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="sapp-toggle"
                aria-pressed={holdMode}
                onClick={() => {
                  if (holdMode) stopAllNotes();
                  setHoldMode((v) => !v);
                }}
              >
                <span>Hold notes (latch)</span>
                <span className="sapp-switch" aria-hidden="true" />
              </button>
            </div>
          </aside>

          {/* Right column: Visualizer stage & playable keyboard */}
          <div className="fzn-deck-stack">
            <section
              className="sapp-stage std-flow fzn-stage"
              aria-labelledby="fzn-scope-title"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="fzn-scope-title" className="sapp-sr">
                Live waveform visualizer
              </h2>

              <div className="fzn-stage-top">
                <div className="fzn-note-readout" aria-live="polite">
                  <span
                    className={`fzn-note-dot${
                      activeList.length > 0
                        ? isDistorted
                          ? ' is-grit'
                          : ' is-active'
                        : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {activeList.length > 0
                      ? activeList.map((n) => n.label).join(' · ')
                      : 'Ready to play'}
                  </span>
                  {primaryActive && (
                    <span className="fzn-note-hz">
                      {primaryActive.freq.toFixed(1)} Hz
                    </span>
                  )}
                </div>

                <span
                  className={`sapp-chip ${
                    isDistorted ? 'sapp-chip-terra' : 'sapp-chip-sage'
                  }`}
                >
                  {waveform.charAt(0).toUpperCase() + waveform.slice(1)} ·{' '}
                  {isDistorted ? 'Overdrive' : 'Clean'}
                </span>
              </div>

              <div className="fzn-scope-frame">
                <canvas
                  ref={canvasRef}
                  width="1200"
                  height="260"
                  className="fzn-scope-canvas"
                  aria-label="Live oscilloscope"
                />
                <span className="fzn-scope-badge">Live waveform</span>
              </div>
            </section>

            <section
              className="sapp-card fzn-kbd-card"
              aria-labelledby="fzn-kbd-title"
            >
              <div className="fzn-octave-bar">
                <div>
                  <h2 id="fzn-kbd-title">Keyboard</h2>
                  <p className="std-meta">Range {rangeLabel}</p>
                </div>

                <div
                  className="fzn-octave-ctrl"
                  role="group"
                  aria-label="Octave switcher"
                >
                  <button
                    type="button"
                    className="fzn-octave-btn"
                    onClick={() => shiftOctave(-1)}
                    disabled={octave <= MIN_OCTAVE}
                    aria-label="Lower octave"
                  >
                    <MinusIcon weight="bold" size={14} aria-hidden="true" />
                  </button>
                  <span className="fzn-octave-label">Octave {octave}</span>
                  <button
                    type="button"
                    className="fzn-octave-btn"
                    onClick={() => shiftOctave(1)}
                    disabled={octave >= MAX_OCTAVE}
                    aria-label="Raise octave"
                  >
                    <PlusIcon weight="bold" size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="fzn-keybed-wrap">
                <div className="fzn-keybed">
                  {WHITE_KEYS.map((wk) => {
                    const midi = semitoneToMidi(octave, wk.semitone);
                    const noteLabel = formatNoteLabel(
                      wk.note,
                      octave,
                      wk.semitone,
                    );
                    const isPressed = !!activeNotes[String(midi)];

                    const blackMidi = wk.black
                      ? semitoneToMidi(octave, wk.black.semitone)
                      : null;
                    const blackLabel = wk.black
                      ? formatNoteLabel(
                          wk.black.note,
                          octave,
                          wk.black.semitone,
                        )
                      : null;
                    const isBlackPressed =
                      blackMidi !== null && !!activeNotes[String(blackMidi)];

                    return (
                      <div key={wk.key} className="fzn-key-slot">
                        <button
                          type="button"
                          className={`fzn-white-key${isPressed ? ' is-pressed' : ''}`}
                          onPointerDown={(e) => {
                            e.preventDefault();
                            handleKeyPress(midi, noteLabel);
                          }}
                          onPointerUp={() => handleKeyRelease(midi)}
                          onPointerLeave={() => {
                            if (!holdMode) stopNote(String(midi));
                          }}
                          onPointerCancel={() => {
                            if (!holdMode) stopNote(String(midi));
                          }}
                          aria-label={`${noteLabel} (key ${wk.key.toUpperCase()})`}
                          aria-pressed={isPressed}
                        >
                          <span className="fzn-note-name">{noteLabel}</span>
                          <span className="fzn-key-cap">{wk.key}</span>
                        </button>

                        {wk.black && (
                          <button
                            type="button"
                            className={`fzn-black-key${isBlackPressed ? ' is-pressed' : ''}`}
                            onPointerDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleKeyPress(blackMidi, blackLabel);
                            }}
                            onPointerUp={(e) => {
                              e.stopPropagation();
                              handleKeyRelease(blackMidi);
                            }}
                            onPointerLeave={(e) => {
                              e.stopPropagation();
                              if (!holdMode) stopNote(String(blackMidi));
                            }}
                            onPointerCancel={(e) => {
                              e.stopPropagation();
                              if (!holdMode) stopNote(String(blackMidi));
                            }}
                            aria-label={`${blackLabel} (key ${wk.black.key.toUpperCase()})`}
                            aria-pressed={isBlackPressed}
                          >
                            <span className="fzn-black-note">{blackLabel}</span>
                            <span className="fzn-black-cap">
                              {wk.black.key}
                            </span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <p className="fzn-hints">
                <span>
                  <kbd className="sapp-kbd">A</kbd>–<kbd className="sapp-kbd">;</kbd>{' '}
                  White keys
                </span>
                <span>
                  <kbd className="sapp-kbd">W</kbd> <kbd className="sapp-kbd">E</kbd>{' '}
                  <kbd className="sapp-kbd">T</kbd> <kbd className="sapp-kbd">Y</kbd>{' '}
                  <kbd className="sapp-kbd">U</kbd> <kbd className="sapp-kbd">O</kbd>{' '}
                  <kbd className="sapp-kbd">P</kbd> Sharps
                </span>
                <span>
                  <kbd className="sapp-kbd">Z</kbd> / <kbd className="sapp-kbd">X</kbd>{' '}
                  Octave down / up
                </span>
              </p>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default FezynthPage;

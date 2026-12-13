import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  PlayIcon,
  StopIcon,
  CopySimpleIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useAchievements } from '../../context/AchievementContext';
import { useToast } from '../../hooks/useToast';
import './MorseCode.css';

// ---------------------------------------------------------------------------
// Morse Code Translator, Studio (Daylight) style: bilateral text/Morse
// translation, synchronized Web Audio + visual signal lamp playback with
// adjustable WPM & pitch, an interactive telegraph key, and a playable
// reference chart.
// ---------------------------------------------------------------------------

const MORSE_CODE_MAP = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  1: '.----',
  2: '..---',
  3: '...--',
  4: '....-',
  5: '.....',
  6: '-....',
  7: '--...',
  8: '---..',
  9: '----.',
  0: '-----',
  ' ': '/',
  ',': '--..--',
  '.': '.-.-.-',
  '?': '..--..',
  '/': '-..-.',
  '-': '-....-',
  '(': '-.--.',
  ')': '-.--.-',
};

const REVERSE_MORSE_CODE_MAP = Object.fromEntries(
  Object.entries(MORSE_CODE_MAP).map(([key, value]) => [value, key]),
);

const REFERENCE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('');
const QUICK_PHRASES = ['HELLO WORLD', 'SOS', 'CQ DX', 'FEZCODEX'];

function textToMorse(input) {
  return input
    .toUpperCase()
    .split('')
    .map((ch) => MORSE_CODE_MAP[ch] || '')
    .filter(Boolean)
    .join(' ');
}

function morseToText(input) {
  return input
    .trim()
    .split(/\s+/)
    .map((code) => REVERSE_MORSE_CODE_MAP[code] || '')
    .join('');
}

const MorseCodeTranslatorPage = () => {
  const { unlockAchievement } = useAchievements();
  const { addToast } = useToast();

  const [text, setText] = useState('HELLO WORLD');
  const [morseCode, setMorseCode] = useState(() => textToMorse('HELLO WORLD'));
  const [wpm, setWpm] = useState(16);
  const [frequency, setFrequency] = useState(620);
  const [isPlaying, setIsPlaying] = useState(false);
  const [lampOn, setLampOn] = useState(false);
  const [activeTokenIndex, setActiveTokenIndex] = useState(-1);

  const audioCtxRef = useRef(null);
  const timersRef = useRef([]);
  const keyOscRef = useRef(null);
  const keyGainRef = useRef(null);
  const keyDownAtRef = useRef(0);
  const keyGapTimerRef = useRef(null);
  const keyBufferRef = useRef('');

  const getAudioCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current?.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const stopPlayback = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
    setIsPlaying(false);
    setLampOn(false);
    setActiveTokenIndex(-1);
  }, []);

  useEffect(() => {
    return () => {
      stopPlayback();
      clearTimeout(keyGapTimerRef.current);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopPlayback]);

  const checkAchievement = useCallback(
    (candidate) => {
      if (candidate.trim().toUpperCase() === 'SOS') {
        unlockAchievement('sos_signal');
      }
    },
    [unlockAchievement],
  );

  const applyText = useCallback(
    (raw) => {
      const upper = raw.toUpperCase();
      setText(upper);
      setMorseCode(textToMorse(upper));
      checkAchievement(upper);
    },
    [checkAchievement],
  );

  const applyMorse = useCallback(
    (raw) => {
      setMorseCode(raw);
      const decoded = morseToText(raw);
      setText(decoded);
      checkAchievement(decoded);
    },
    [checkAchievement],
  );

  const playSequence = useCallback(
    (codeStr, trackTokens = true) => {
      stopPlayback();
      const tokens = codeStr.trim().split(/\s+/).filter(Boolean);
      if (tokens.length === 0) return;

      const ctx = getAudioCtx();
      const dotMs = Math.round(1200 / wpm);
      const dashMs = dotMs * 3;

      if (trackTokens) setIsPlaying(true);

      let offsetMs = 40;
      const startAudioTime = ctx ? ctx.currentTime + 0.04 : 0;

      const scheduleTone = (atMs, durMs) => {
        if (ctx) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const t0 = startAudioTime + (atMs - 40) / 1000;
          const durSec = durMs / 1000;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(frequency, t0);
          gain.gain.setValueAtTime(0.0001, t0);
          gain.gain.linearRampToValueAtTime(0.24, t0 + 0.008);
          gain.gain.setValueAtTime(0.24, Math.max(t0 + 0.009, t0 + durSec - 0.008));
          gain.gain.linearRampToValueAtTime(0.0001, t0 + durSec);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + durSec + 0.01);
        }
        timersRef.current.push(setTimeout(() => setLampOn(true), atMs));
        timersRef.current.push(setTimeout(() => setLampOn(false), atMs + durMs));
      };

      tokens.forEach((token, idx) => {
        if (trackTokens) {
          timersRef.current.push(
            setTimeout(() => setActiveTokenIndex(idx), offsetMs),
          );
        }
        if (token === '/') {
          offsetMs += dotMs * 4;
          return;
        }
        for (let i = 0; i < token.length; i++) {
          const sym = token[i];
          if (sym === '.' || sym === '-') {
            const dur = sym === '.' ? dotMs : dashMs;
            scheduleTone(offsetMs, dur);
            offsetMs += dur + dotMs;
          }
        }
        offsetMs += dotMs * 2;
      });

      timersRef.current.push(
        setTimeout(() => {
          setIsPlaying(false);
          setLampOn(false);
          setActiveTokenIndex(-1);
        }, offsetMs + 60),
      );
    },
    [wpm, frequency, getAudioCtx, stopPlayback],
  );

  // Interactive Telegraph Key: short press = dit, long press = dah
  const handleKeyDown = () => {
    stopPlayback();
    clearTimeout(keyGapTimerRef.current);
    keyDownAtRef.current = performance.now();
    setLampOn(true);

    const ctx = getAudioCtx();
    if (ctx) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.24, ctx.currentTime + 0.01);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      keyOscRef.current = osc;
      keyGainRef.current = gain;
    }
  };

  const handleKeyUp = () => {
    if (!keyDownAtRef.current) return;
    const heldMs = performance.now() - keyDownAtRef.current;
    keyDownAtRef.current = 0;
    setLampOn(false);

    if (keyOscRef.current && keyGainRef.current && audioCtxRef.current) {
      const t = audioCtxRef.current.currentTime;
      keyGainRef.current.gain.cancelScheduledValues(t);
      keyGainRef.current.gain.linearRampToValueAtTime(0.0001, t + 0.015);
      keyOscRef.current.stop(t + 0.02);
      keyOscRef.current = null;
      keyGainRef.current = null;
    }

    const threshold = Math.max(140, Math.round((1200 / wpm) * 2));
    const symbol = heldMs >= threshold ? '-' : '.';
    keyBufferRef.current += symbol;

    // Commit current symbol sequence after a short pause
    clearTimeout(keyGapTimerRef.current);
    keyGapTimerRef.current = setTimeout(() => {
      const letterCode = keyBufferRef.current;
      keyBufferRef.current = '';
      if (!letterCode) return;
      const nextMorse = morseCode.trim()
        ? `${morseCode.trim()} ${letterCode}`
        : letterCode;
      applyMorse(nextMorse);
    }, Math.max(360, Math.round((1200 / wpm) * 4.5)));
  };

  const handleRefClick = (ch) => {
    const code = MORSE_CODE_MAP[ch];
    if (!code) return;
    applyText(`${text}${ch}`);
    playSequence(code, false);
  };

  const copyValue = (val, label) => {
    if (!val) return;
    navigator.clipboard.writeText(val).then(() => {
      addToast({
        title: 'Copied',
        message: `${label} copied to clipboard.`,
        duration: 2000,
      });
    });
  };

  const tokens = useMemo(
    () => morseCode.trim().split(/\s+/).filter(Boolean),
    [morseCode],
  );

  return (
    <StudioSurface>
      <Seo
        title="Morse Code Translator | Fezcodex"
        description="Translate between text and Morse code with synchronized audio, visual signal lamp, and an interactive telegraph key."
        keywords={['Fezcodex', 'morse code', 'translator', 'telegraph', 'converter']}
      />
      <div className="std-page morse">
        <Link to="/apps" className="morse-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="morse-head">
          <p className="std-eyebrow">CONVERTERS · SIGNALING</p>
          <h1 className="std-title">Morse code</h1>
          <p className="std-intro">
            Type plain text, paste dots and dashes, or tap the telegraph key to
            transmit live audio and light pulses.
          </p>
        </header>

        <section
          className="morse-stage std-flow"
          aria-labelledby="morse-stage-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="morse-stage-title" className="morse-sr">
            Signal lamp and telegraph key
          </h2>

          <div className="morse-lamp-col">
            <div className="morse-key-wrap">
              <span
                className={`morse-lamp-ring${lampOn ? ' is-lit' : ''}`}
                aria-hidden="true"
              />
              <button
                type="button"
                className={`morse-key-btn${lampOn ? ' is-lit' : ''}`}
                onPointerDown={(e) => {
                  if (e.button === 0) handleKeyDown();
                }}
                onPointerUp={handleKeyUp}
                onPointerLeave={handleKeyUp}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                    e.preventDefault();
                    handleKeyDown();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleKeyUp();
                  }
                }}
              >
                <span>Key</span>
                <span className="morse-key-sub">tap · / hold −</span>
              </button>
            </div>
            <p className="morse-key-caption">
              {lampOn ? 'Signal active' : 'Tap to key Morse'}
            </p>
          </div>

          <div className="morse-controls-col">
            <div className="morse-play-row">
              <button
                type="button"
                className={`morse-btn-play${isPlaying ? ' is-playing' : ''}`}
                onClick={() =>
                  isPlaying ? stopPlayback() : playSequence(morseCode, true)
                }
                disabled={!morseCode.trim()}
              >
                {isPlaying ? (
                  <>
                    <StopIcon weight="fill" size={17} aria-hidden="true" />
                    Stop signal
                  </>
                ) : (
                  <>
                    <PlayIcon weight="fill" size={17} aria-hidden="true" />
                    Play audio &amp; lamp
                  </>
                )}
              </button>

              <div className="morse-presets" aria-label="Quick phrases">
                {QUICK_PHRASES.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    className="morse-preset-pill"
                    onClick={() => applyText(phrase)}
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            </div>

            <div className="morse-sliders">
              <div className="morse-slider-box">
                <div className="morse-slider-head">
                  <label htmlFor="morse-wpm">Speed</label>
                  <span>{wpm} WPM</span>
                </div>
                <input
                  id="morse-wpm"
                  type="range"
                  min="8"
                  max="30"
                  value={wpm}
                  onChange={(e) => setWpm(Number(e.target.value))}
                  className="morse-range"
                />
              </div>

              <div className="morse-slider-box">
                <div className="morse-slider-head">
                  <label htmlFor="morse-freq">Tone pitch</label>
                  <span>{frequency} Hz</span>
                </div>
                <input
                  id="morse-freq"
                  type="range"
                  min="400"
                  max="900"
                  step="10"
                  value={frequency}
                  onChange={(e) => setFrequency(Number(e.target.value))}
                  className="morse-range"
                />
              </div>
            </div>
          </div>
        </section>

        <div className="morse-grid">
          <section className="morse-card" aria-labelledby="morse-text-title">
            <div className="morse-card-head">
              <h2 id="morse-text-title">Plain text</h2>
              <div className="morse-card-actions">
                <button
                  type="button"
                  className="morse-mini-btn"
                  onClick={() => copyValue(text, 'Plain text')}
                  disabled={!text}
                >
                  <CopySimpleIcon weight="bold" size={14} aria-hidden="true" />
                  Copy
                </button>
                <button
                  type="button"
                  className="morse-mini-btn"
                  onClick={() => {
                    stopPlayback();
                    setText('');
                    setMorseCode('');
                  }}
                  disabled={!text && !morseCode}
                >
                  <TrashIcon weight="bold" size={14} aria-hidden="true" />
                  Clear
                </button>
              </div>
            </div>

            <textarea
              value={text}
              onChange={(e) => applyText(e.target.value)}
              className="morse-textarea"
              placeholder="Type a message to encode…"
              aria-label="Plain text input"
            />
          </section>

          <section className="morse-card" aria-labelledby="morse-code-title">
            <div className="morse-card-head">
              <h2 id="morse-code-title">Morse signal</h2>
              <div className="morse-card-actions">
                <button
                  type="button"
                  className="morse-mini-btn"
                  onClick={() => copyValue(morseCode, 'Morse code')}
                  disabled={!morseCode}
                >
                  <CopySimpleIcon weight="bold" size={14} aria-hidden="true" />
                  Copy
                </button>
              </div>
            </div>

            <textarea
              value={morseCode}
              onChange={(e) => applyMorse(e.target.value)}
              className="morse-textarea is-code"
              placeholder=".... . .-.. .-.. --- / .-- --- .-. .-.. -.."
              aria-label="Morse code input"
            />

            {tokens.length > 0 && (
              <div className="morse-tokens" aria-label="Signal breakdown">
                {tokens.slice(0, 28).map((tok, i) => (
                  <span
                    key={`${tok}-${i}`}
                    className={`morse-token${activeTokenIndex === i ? ' is-active' : ''}`}
                  >
                    {tok === '/' ? '· space ·' : tok}
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="morse-card" aria-labelledby="morse-ref-title">
          <div className="morse-card-head">
            <h2 id="morse-ref-title">Reference key</h2>
            <span className="std-label">Click any symbol to append &amp; hear</span>
          </div>
          <div className="morse-ref-grid">
            {REFERENCE_CHARS.map((ch) => (
              <button
                key={ch}
                type="button"
                className="morse-ref-btn"
                onClick={() => handleRefClick(ch)}
              >
                <span className="morse-ref-char">{ch}</span>
                <span className="morse-ref-code">{MORSE_CODE_MAP[ch]}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </StudioSurface>
  );
};

export default MorseCodeTranslatorPage;

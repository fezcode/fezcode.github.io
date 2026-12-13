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
  WavesIcon,
  BroadcastIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  PowerIcon,
  TerminalWindowIcon,
  ArrowCounterClockwiseIcon,
  TrashIcon,
  PaperPlaneRightIcon,
  CopyIcon,
  CheckIcon,
  SparkleIcon,
  CompassIcon,
  PlanetIcon,
  VinylRecordIcon,
  SlidersHorizontalIcon,
  TextAaIcon,
  MinusIcon,
  PlusIcon,
  InfoIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useAnimation } from '../../context/AnimationContext';
import '../../styles/StudioApp.css';
import './VoyagerTerminal.css';

// ---------------------------------------------------------------------------
// Voyager Terminal — Studio (Daylight) edition.
// Frames the analog 1970s JPL / Deep Space Network oscilloscope, Web Audio
// receiver, and interactive Voyager 1 telemetry console inside Studio Daylight
// cards and controls.
// ---------------------------------------------------------------------------

const FREQ_MIN = 100;
const FREQ_MAX = 2000;
const DEFAULT_FREQ = 440;
const AU_IN_KM = 149597870.7;
const SPEED_OF_LIGHT_KMS = 299792.458;
const VOYAGER_LAUNCH_MS = Date.UTC(1977, 8, 5, 12, 56, 0);
const VOYAGER_REF_MS = Date.UTC(2025, 0, 1, 0, 0, 0);
const VOYAGER_REF_KM = 24850000000; // ~166.11 AU on 2025-01-01
const VOYAGER_VELOCITY_KMS = 16.999;

const THEMES = {
  default: {
    label: 'Phosphor',
    color: '#0a1a0a',
    secondary: '#060c07',
    glow: '#38e56b',
    horizon: 'linear-gradient(to top, #060c07, #0e2812)',
  },
  genesis: {
    label: 'Genesis',
    color: '#ffd700',
    secondary: '#1a1002',
    glow: '#ffdf00',
    horizon: 'linear-gradient(to top, #9c6200, #ffdf00)',
  },
  biolume: {
    label: 'Biolume',
    color: '#00ff7f',
    secondary: '#081018',
    glow: '#00ff7f',
    horizon: 'linear-gradient(to top, #004d26, #00ff7f)',
  },
  void: {
    label: 'Void',
    color: '#9370db',
    secondary: '#0c0618',
    glow: '#b18cff',
    horizon: 'linear-gradient(to top, #120624, #6633cc)',
  },
  flare: {
    label: 'Flare',
    color: '#ff4500',
    secondary: '#1a0702',
    glow: '#ff6a33',
    horizon: 'linear-gradient(to top, #7a1400, #ff5722)',
  },
  nebula: {
    label: 'Nebula',
    color: '#00bfff',
    secondary: '#04101c',
    glow: '#38c8ff',
    horizon: 'linear-gradient(to top, #003366, #00bfff)',
  },
};

const ANOMALY_POOL = [
  {
    msg: 'NON-TERRESTRIAL HEARTBEAT DETECTED. BIOLOGICAL ORIGIN PROBABLE.',
    theme: 'biolume',
  },
  {
    msg: 'VOYAGER 1 PING RECEIVED. STATUS: BEYOND HELIOPAUSE.',
    theme: 'nebula',
  },
  {
    msg: 'REPEATING FAST RADIO BURST (FRB). FREQUENCY: 1.4 GHz.',
    theme: 'flare',
  },
  {
    msg: 'EXTRAGALACTIC NEUTRINO FLUX DETECTED. ORIGIN: BLAZAR.',
    theme: 'flare',
  },
  {
    msg: 'ENCRYPTED BINARY STREAM INTERCEPTED. DECRYPTING...',
    theme: 'void',
  },
  {
    msg: 'GRAVITATIONAL WAVE ANOMALY. SOURCE: BLACK HOLE MERGER.',
    theme: 'void',
  },
  {
    msg: 'SCHUMANN RESONANCE OSCILLATION. SOURCE: PLANETARY CORE.',
    theme: 'biolume',
  },
  {
    msg: 'HYPER-DIMENSIONAL BURST. SPATIAL RIFT SUSPECTED.',
    theme: 'void',
  },
  {
    msg: 'ANOMALOUS WHISTLER WAVE. ORIGIN: IONOSPHERIC DISCHARGE.',
    theme: 'nebula',
  },
  {
    msg: 'DISTANT PROBE RECOVERY PING. UNIT: PIONEER 10.',
    theme: 'nebula',
  },
  {
    msg: 'STELLAR NUCLEOSYNTHESIS HARMONIC. VECTOR: ANDROMEDA.',
    theme: 'genesis',
  },
  {
    msg: 'VOYAGER 2 DATA STREAM. STATUS: DEEP INTERSTELLAR SPACE.',
    theme: 'nebula',
  },
];

const QUICK_COMMANDS = [
  { cmd: 'help', label: 'help' },
  { cmd: 'status', label: 'status' },
  { cmd: 'distance', label: 'distance' },
  { cmd: 'golden-record', label: 'golden-record' },
  { cmd: 'anomalies', label: 'anomalies' },
  { cmd: 'instruments', label: 'instruments' },
  { cmd: 'ping', label: 'ping' },
  { cmd: 'scan', label: 'scan' },
];

const FONT_SIZES = [
  { id: 'sm', label: 'Sm' },
  { id: 'md', label: 'Md' },
  { id: 'lg', label: 'Lg' },
];

function createSessionTargets() {
  const firstIdx = Math.floor(Math.random() * ANOMALY_POOL.length);
  let secondIdx = Math.floor(Math.random() * ANOMALY_POOL.length);
  if (secondIdx === firstIdx) {
    secondIdx = (firstIdx + 1) % ANOMALY_POOL.length;
  }

  return [
    {
      id: 'band-1',
      band: 'Band 1',
      freq: Math.floor(Math.random() * 400) + 100,
      msg: 'CMB RADIATION PEAK. ECHO OF CREATION.',
      theme: 'genesis',
    },
    {
      id: 'band-2',
      band: 'Band 2',
      freq: Math.floor(Math.random() * 500) + 600,
      ...ANOMALY_POOL[firstIdx],
    },
    {
      id: 'band-3',
      band: 'Band 3',
      freq: Math.floor(Math.random() * 800) + 1200,
      ...ANOMALY_POOL[secondIdx],
    },
  ];
}

function formatUtcStamp(date = new Date()) {
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss} UTC`;
}

function formatDuration(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

function computeVoyagerMetrics(nowMs) {
  const elapsedRefSec = (nowMs - VOYAGER_REF_MS) / 1000;
  const distanceKm = VOYAGER_REF_KM + elapsedRefSec * VOYAGER_VELOCITY_KMS;
  const distanceAu = distanceKm / AU_IN_KM;
  const oneWayLightSec = distanceKm / SPEED_OF_LIGHT_KMS;
  const missionDays = Math.floor((nowMs - VOYAGER_LAUNCH_MS) / 86400000);
  const yearsSinceLaunch = (nowMs - VOYAGER_LAUNCH_MS) / (86400000 * 365.25);
  const rtgWatts = Math.max(185, 470 * Math.pow(0.984, yearsSinceLaunch));

  return {
    distanceKm,
    distanceAu,
    oneWayLightSec,
    missionDays,
    rtgWatts,
  };
}

function createBootEntries(targets) {
  const stamp = formatUtcStamp();
  const hints = targets
    .map((t) => `${Math.max(FREQ_MIN, t.freq - 25)}–${Math.min(FREQ_MAX, t.freq + 25)} MHz`)
    .join('  |  ');

  return [
    {
      id: `boot-1-${Date.now()}`,
      time: stamp,
      tone: 'system',
      tag: 'BOOT',
      text: 'JPL DEEP SPACE NETWORK // VOYAGER TERMINAL v2.4 ONLINE\nLINK: GOLDSTONE 70M DISH (DSS-14) · CARRIER STANDBY',
    },
    {
      id: `boot-2-${Date.now() + 1}`,
      time: stamp,
      tone: 'info',
      tag: 'SCAN',
      text: `3 INTERSTELLAR SIGNAL BANDS DETECTED THIS SESSION:\n${hints}\nPOWER ON RECEIVER OR RUN "help" / "scan" TO BEGIN.`,
    },
  ];
}

const VoyagerTerminalPage = () => {
  const { reduceMotion } = useAnimation();

  const [frequency, setFrequency] = useState(DEFAULT_FREQ);
  const [isPowerOn, setIsPowerOn] = useState(false);
  const [volume, setVolume] = useState(0.3);
  const [isMuted, setIsMuted] = useState(false);
  const [targets, setTargets] = useState(() => createSessionTargets());
  const [discoveredIds, setDiscoveredIds] = useState([]);
  const [fontSize, setFontSize] = useState('md');
  const [logEntries, setLogEntries] = useState(() => createBootEntries(targets));
  const [commandInput, setCommandInput] = useState('');
  const [commandHistory, setCommandHistory] = useState([]);
  const [historyCursor, setHistoryCursor] = useState(-1);
  const [copied, setCopied] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Audio Refs
  const audioCtxRef = useRef(null);
  const oscRef = useRef(null);
  const lfoRef = useRef(null);
  const gainRef = useRef(null);
  const noiseRef = useRef(null);

  // Canvas & UI Refs
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const logContainerRef = useRef(null);
  const lastLoggedLockIdRef = useRef(null);
  const nextEntryIdRef = useRef(1);

  const appendLog = useCallback((text, tone = 'info', tag = 'DSN') => {
    const id = `entry-${Date.now()}-${nextEntryIdRef.current++}`;
    setLogEntries((prev) => [
      ...prev.slice(-80),
      { id, time: formatUtcStamp(), tone, tag, text },
    ]);
  }, []);

  // Live 1-second Voyager ephemeris clock
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Cleanup Web Audio on unmount
  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Auto-scroll terminal log to bottom on new output
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logEntries]);

  const metrics = useMemo(() => computeVoyagerMetrics(nowMs), [nowMs]);

  // Derive signal strength & matched target cleanly from current state
  const receiverState = useMemo(() => {
    if (!isPowerOn) {
      return {
        signalStrength: 0,
        matchedTarget: null,
        signalLocked: false,
        activeTheme: 'default',
      };
    }

    let maxStrength = 0;
    let matchedTarget = null;

    targets.forEach((t) => {
      const diff = Math.abs(frequency - t.freq);
      const strength = Math.max(0, 100 - diff * 2);
      if (strength > maxStrength) {
        maxStrength = strength;
        if (strength > 90) matchedTarget = t;
      }
    });

    return {
      signalStrength: maxStrength,
      matchedTarget,
      signalLocked: Boolean(matchedTarget),
      activeTheme: matchedTarget ? matchedTarget.theme : 'default',
    };
  }, [frequency, isPowerOn, targets]);

  const { signalStrength, matchedTarget, signalLocked, activeTheme } =
    receiverState;

  const initAudio = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) return;

      const ctx = new AudioContextCtor();
      audioCtxRef.current = ctx;

      gainRef.current = ctx.createGain();
      gainRef.current.gain.value = 0;
      gainRef.current.connect(ctx.destination);

      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;

      noiseRef.current = ctx.createBufferSource();
      noiseRef.current.buffer = noiseBuffer;
      noiseRef.current.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1000;
      noiseRef.current.connect(filter);
      filter.connect(gainRef.current);
      noiseRef.current.start();

      oscRef.current = ctx.createOscillator();
      oscRef.current.type = 'sine';
      oscRef.current.frequency.value = frequency;

      lfoRef.current = ctx.createOscillator();
      lfoRef.current.frequency.value = 0;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.5;
      lfoRef.current.connect(lfoGain);
      lfoGain.connect(oscRef.current.frequency);
      lfoRef.current.start();

      oscRef.current.connect(gainRef.current);
      oscRef.current.start();
    } else if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
  }, [frequency]);

  const setPower = useCallback(
    (nextOn) => {
      if (nextOn) {
        initAudio();
        if (gainRef.current && audioCtxRef.current) {
          gainRef.current.gain.setTargetAtTime(
            isMuted ? 0 : volume,
            audioCtxRef.current.currentTime,
            0.1,
          );
        }
        setIsPowerOn(true);
        appendLog(
          `RECEIVER POWERED ON · TUNED TO ${frequency} MHz · CARRIER SEARCH ACTIVE.`,
          'system',
          'PWR',
        );
      } else {
        if (gainRef.current && audioCtxRef.current) {
          gainRef.current.gain.setTargetAtTime(
            0,
            audioCtxRef.current.currentTime,
            0.1,
          );
        }
        setIsPowerOn(false);
        lastLoggedLockIdRef.current = null;
        appendLog('RECEIVER SET TO STANDBY · AUDIO CARRIER MUTED.', 'warn', 'PWR');
      }
    },
    [appendLog, frequency, initAudio, isMuted, volume],
  );

  const togglePower = useCallback(() => {
    setPower(!isPowerOn);
  }, [isPowerOn, setPower]);

  // Sync audio oscillator & LFO with frequency and signal lock
  useEffect(() => {
    if (!oscRef.current || !audioCtxRef.current || !isPowerOn) return;
    oscRef.current.frequency.setTargetAtTime(
      frequency,
      audioCtxRef.current.currentTime,
      0.05,
    );
    if (lfoRef.current) {
      lfoRef.current.frequency.value = signalLocked ? 5 : 0;
    }
  }, [frequency, isPowerOn, signalLocked]);

  // Sync audio gain with volume/mute/power
  useEffect(() => {
    if (!gainRef.current || !audioCtxRef.current) return;
    const targetGain = isPowerOn && !isMuted ? volume : 0;
    gainRef.current.gain.setTargetAtTime(
      targetGain,
      audioCtxRef.current.currentTime,
      0.06,
    );
  }, [isMuted, isPowerOn, volume]);

  // Record newly locked anomalies into discovery list and terminal log
  useEffect(() => {
    if (matchedTarget && isPowerOn) {
      setDiscoveredIds((prev) =>
        prev.includes(matchedTarget.id) ? prev : [...prev, matchedTarget.id],
      );
      if (lastLoggedLockIdRef.current !== matchedTarget.id) {
        lastLoggedLockIdRef.current = matchedTarget.id;
        appendLog(
          `SIGNAL LOCKED [${matchedTarget.freq} MHz · ${THEMES[matchedTarget.theme].label.toUpperCase()}]\n${matchedTarget.msg}`,
          'locked',
          'LOCK',
        );
      }
    } else if (!matchedTarget) {
      lastLoggedLockIdRef.current = null;
    }
  }, [appendLog, isPowerOn, matchedTarget]);

  // Oscilloscope canvas render loop
  const drawScope = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);

    // Subtle phosphor graticule grid
    ctx.strokeStyle = 'rgba(136, 247, 164, 0.11)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Center axis reticle
    ctx.strokeStyle = 'rgba(136, 247, 164, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();

    const traceColor = isPowerOn
      ? THEMES[activeTheme]?.glow || '#38e56b'
      : 'rgba(136, 247, 164, 0.35)';

    ctx.beginPath();
    ctx.strokeStyle = traceColor;
    ctx.lineWidth = isPowerOn ? 2.6 : 1.5;
    ctx.shadowBlur = isPowerOn ? 10 : 0;
    ctx.shadowColor = traceColor;

    const samples = 110;
    const sliceWidth = width / samples;
    const phase = reduceMotion ? 0 : Date.now() / 55;

    for (let i = 0; i <= samples; i++) {
      const x = i * sliceWidth;
      let y = height / 2;
      if (isPowerOn) {
        const noiseAmp = reduceMotion ? 0 : signalLocked ? 5 : 34;
        const noise = (Math.random() - 0.5) * noiseAmp;
        const sineAmp = signalLocked ? 56 : 22;
        const sine = Math.sin(i * (frequency / 100) + phase) * sineAmp;
        y = height / 2 + sine + noise;
      }
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    if (!reduceMotion && isPowerOn) {
      animationRef.current = requestAnimationFrame(drawScope);
    }
  }, [activeTheme, frequency, isPowerOn, reduceMotion, signalLocked]);

  useEffect(() => {
    drawScope();
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [drawScope]);

  const tuneFrequency = useCallback((nextFreq) => {
    const clamped = Math.max(FREQ_MIN, Math.min(FREQ_MAX, Math.round(nextFreq)));
    setFrequency(clamped);
  }, []);

  const handleClearLog = useCallback(() => {
    setLogEntries([
      {
        id: `cleared-${Date.now()}`,
        time: formatUtcStamp(),
        tone: 'system',
        tag: 'CLR',
        text: 'TERMINAL BUFFER CLEARED. TYPE "help" OR USE QUICK COMMANDS BELOW.',
      },
    ]);
  }, []);

  const handleNewSector = useCallback(() => {
    const freshTargets = createSessionTargets();
    setTargets(freshTargets);
    setDiscoveredIds([]);
    lastLoggedLockIdRef.current = null;
    const hints = freshTargets
      .map(
        (t) =>
          `${t.band}: ~${Math.max(FREQ_MIN, t.freq - 25)}–${Math.min(FREQ_MAX, t.freq + 25)} MHz`,
      )
      .join('  |  ');
    appendLog(
      `NEW DEEP-SPACE SECTOR ACQUIRED.\nANOMALY BANDS: ${hints}`,
      'system',
      'SEC',
    );
  }, [appendLog]);

  const handleResetTerminal = useCallback(() => {
    if (gainRef.current && audioCtxRef.current) {
      gainRef.current.gain.setTargetAtTime(
        0,
        audioCtxRef.current.currentTime,
        0.08,
      );
    }
    const freshTargets = createSessionTargets();
    setIsPowerOn(false);
    setIsMuted(false);
    setVolume(0.3);
    setFrequency(DEFAULT_FREQ);
    setTargets(freshTargets);
    setDiscoveredIds([]);
    setCommandInput('');
    setHistoryCursor(-1);
    lastLoggedLockIdRef.current = null;
    setLogEntries(createBootEntries(freshTargets));
  }, []);

  const handleCopyLog = useCallback(() => {
    const text = logEntries
      .map((entry) => `[${entry.time}] [${entry.tag}] ${entry.text}`)
      .join('\n\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        })
        .catch(() => {});
    }
  }, [logEntries]);

  const scanToNextAnomaly = useCallback(() => {
    const nextUndiscovered = targets.find((t) => !discoveredIds.includes(t.id));
    const currentIdx = targets.findIndex((t) => t.id === matchedTarget?.id);
    const fallback = targets[(currentIdx + 1) % targets.length];
    const chosen = nextUndiscovered || fallback;

    if (!isPowerOn) {
      initAudio();
      if (gainRef.current && audioCtxRef.current) {
        gainRef.current.gain.setTargetAtTime(
          isMuted ? 0 : volume,
          audioCtxRef.current.currentTime,
          0.1,
        );
      }
      setIsPowerOn(true);
    }

    if (chosen) {
      setFrequency(chosen.freq);
      appendLog(
        `AUTO-SCAN SWEEPING TO ${chosen.band.toUpperCase()} (${chosen.freq} MHz)...`,
        'system',
        'SCAN',
      );
    }
  }, [
    appendLog,
    discoveredIds,
    initAudio,
    isMuted,
    isPowerOn,
    matchedTarget,
    targets,
    volume,
  ]);

  const executeCommand = useCallback(
    (rawCommand) => {
      const cleaned = rawCommand.trim();
      if (!cleaned) return;

      const lower = cleaned.toLowerCase();
      const [cmd, arg] = lower.split(/\s+/);

      setCommandHistory((prev) => [cleaned, ...prev.slice(0, 29)]);
      setHistoryCursor(-1);

      if (cmd === 'clear' || cmd === 'cls') {
        handleClearLog();
        return;
      }

      if (cmd === 'reset') {
        handleResetTerminal();
        return;
      }

      appendLog(`> ${cleaned}`, 'command', 'CMD');

      switch (cmd) {
        case 'help':
        case '?':
          appendLog(
            [
              'AVAILABLE VOYAGER DSN COMMANDS:',
              '  help           List supported telemetry commands',
              '  status         Spacecraft subsystems, RTG & receiver state',
              '  distance       Live distance from Earth, AU & light-time',
              '  golden-record  Inspect the Golden Record cultural archive',
              '  anomalies      Report active session signal bands',
              '  instruments    Science payload operational manifest',
              '  ping           Transmit simulated Goldstone 70m uplink ping',
              '  scan           Auto-tune receiver to next anomaly band',
              '  tune <MHz>     Tune receiver directly (100–2000 MHz)',
              '  power          Toggle analog receiver power',
              '  clear / reset  Clear log buffer or reboot terminal',
            ].join('\n'),
            'info',
            'HELP',
          );
          break;

        case 'status':
          appendLog(
            [
              'SPACECRAFT: VOYAGER 1 (INTERSTELLAR MISSION)',
              `MISSION ELAPSED : ${metrics.missionDays.toLocaleString()} DAYS (LAUNCH 1977-09-05)`,
              `HELIOCENTRIC VEL: ${VOYAGER_VELOCITY_KMS.toFixed(3)} KM/S`,
              `AMBIENT TEMP    : -270.45 C (2.7 K COSMIC BACKGROUND)`,
              `RTG POWER OUTPUT: ~${metrics.rtgWatts.toFixed(1)} W (3x MHW-RTG PLUTONIUM-238)`,
              `RECEIVER STATE  : ${isPowerOn ? `ONLINE · ${frequency} MHz · ${Math.round(signalStrength)}%` : 'STANDBY'}`,
              `LOCK STATUS     : ${signalLocked ? `LOCKED (${THEMES[activeTheme].label.toUpperCase()})` : 'SCANNING'}`,
              `ANOMALIES FOUND : ${discoveredIds.length} / ${targets.length} THIS SESSION`,
            ].join('\n'),
            'info',
            'STAT',
          );
          break;

        case 'distance':
        case 'dist':
          appendLog(
            [
              'EPHEMERIS TELEMETRY (LIVE COMPUTED):',
              `EARTH DISTANCE  : ${Math.round(metrics.distanceKm).toLocaleString()} KM`,
              `ASTRONOMICAL    : ${metrics.distanceAu.toFixed(4)} AU`,
              `ONE-WAY LIGHT   : ${formatDuration(metrics.oneWayLightSec)}`,
              `ROUND-TRIP LINK : ${formatDuration(metrics.oneWayLightSec * 2)}`,
              'REGION          : INTERSTELLAR MEDIUM (BEYOND HELIOPAUSE)',
            ].join('\n'),
            'info',
            'DIST',
          );
          break;

        case 'golden-record':
        case 'golden':
        case 'record':
          appendLog(
            [
              'VOYAGER GOLDEN RECORD // 12-INCH GOLD-PLATED COPPER DISC',
              '  GREETINGS  : 55 HUMAN LANGUAGES (AKKADIAN TO WU) + WHALE SONG',
              '  MUSIC      : 90 MIN — BACH, BEETHOVEN, MOZART, CHUCK BERRY, BLIND WILLIE JOHNSON',
              '  IMAGES     : 115 ANALOG ENCODED DIAGRAMS, EARTH LIFE & DNA',
              '  COVER MAP  : 14-PULSAR TRIANGULATION TO SOL + HYDROGEN SPIN TRANSITION',
              '  STYLUS     : INCLUDED IN CARTRIDGE · SHELF LIFE > 1 BILLION YEARS',
            ].join('\n'),
            'locked',
            'DISC',
          );
          break;

        case 'anomalies':
        case 'bands': {
          const lines = targets.map((t) => {
            const found = discoveredIds.includes(t.id);
            const lo = Math.max(FREQ_MIN, t.freq - 25);
            const hi = Math.min(FREQ_MAX, t.freq + 25);
            return found
              ? `  [LOCKED] ${t.band} · ${t.freq} MHz · ${THEMES[t.theme].label.toUpperCase()} — ${t.msg}`
              : `  [SEARCH] ${t.band} · ~${lo}–${hi} MHz · SIGNAL UNIDENTIFIED`;
          });
          appendLog(
            ['ACTIVE SESSION SIGNAL BANDS:', ...lines].join('\n'),
            'info',
            'BAND',
          );
          break;
        }

        case 'instruments':
        case 'payload':
          appendLog(
            [
              'SCIENCE PAYLOAD MANIFEST:',
              '  [ACTIVE]  CRS  — Cosmic Ray Subsystem',
              '  [ACTIVE]  LECP — Low-Energy Charged Particles',
              '  [ACTIVE]  MAG  — Triaxial Fluxgate Magnetometer',
              '  [ACTIVE]  PWS  — Plasma Wave Subsystem',
              '  [OFFLINE] ISS  — Imaging Science Subsystem (Pale Blue Dot, 1990)',
              '  [OFFLINE] IRIS — Infrared Interferometer Spectrometer',
              '  [OFFLINE] UVS  — Ultraviolet Spectrometer',
            ].join('\n'),
            'info',
            'INST',
          );
          break;

        case 'ping':
          appendLog(
            [
              'TX -> DSS-14 GOLDSTONE 70M ANTENNA (X-BAND 8.4 GHz)...',
              `ESTIMATED ONE-WAY PROPAGATION: ${formatDuration(metrics.oneWayLightSec)}`,
              `ESTIMATED ROUND-TRIP ECHO    : ${formatDuration(metrics.oneWayLightSec * 2)}`,
              'SIMULATED TELEMETRY ACK      : 160 BITS/SEC · CARRIER NOMINAL.',
            ].join('\n'),
            'system',
            'PING',
          );
          break;

        case 'scan':
          scanToNextAnomaly();
          break;

        case 'power':
          setPower(!isPowerOn);
          break;

        case 'tune': {
          const parsed = Number(arg);
          if (!Number.isFinite(parsed) || parsed < FREQ_MIN || parsed > FREQ_MAX) {
            appendLog(
              `USAGE: tune <${FREQ_MIN}-${FREQ_MAX}> (EXAMPLE: tune 720)`,
              'warn',
              'ERR',
            );
          } else {
            if (!isPowerOn) setPower(true);
            tuneFrequency(parsed);
            appendLog(`TUNER SET TO ${Math.round(parsed)} MHz.`, 'system', 'TUNE');
          }
          break;
        }

        default:
          appendLog(
            `UNKNOWN COMMAND "${cleaned}". TYPE "help" TO LIST SUPPORTED COMMANDS.`,
            'warn',
            'ERR',
          );
      }
    },
    [
      activeTheme,
      appendLog,
      discoveredIds,
      frequency,
      handleClearLog,
      handleResetTerminal,
      isPowerOn,
      metrics,
      scanToNextAnomaly,
      setPower,
      signalLocked,
      signalStrength,
      targets,
      tuneFrequency,
    ],
  );

  const handlePromptSubmit = (e) => {
    e.preventDefault();
    if (!commandInput.trim()) return;
    executeCommand(commandInput);
    setCommandInput('');
  };

  const handlePromptKeyDown = (e) => {
    if (e.key === 'ArrowUp') {
      if (commandHistory.length === 0) return;
      e.preventDefault();
      const nextCursor = Math.min(commandHistory.length - 1, historyCursor + 1);
      setHistoryCursor(nextCursor);
      setCommandInput(commandHistory[nextCursor]);
    } else if (e.key === 'ArrowDown') {
      if (historyCursor <= 0) {
        setHistoryCursor(-1);
        setCommandInput('');
      } else {
        e.preventDefault();
        const nextCursor = historyCursor - 1;
        setHistoryCursor(nextCursor);
        setCommandInput(commandHistory[nextCursor]);
      }
    }
  };

  const currentTheme = THEMES[activeTheme] || THEMES.default;

  const statusChipTone = signalLocked
    ? 'brass'
    : isPowerOn
      ? 'sage'
      : 'neutral';
  const statusChipLabel = signalLocked
    ? `Locked · ${currentTheme.label}`
    : isPowerOn
      ? 'Receiver online'
      : 'Standby';

  return (
    <StudioSurface>
      <Seo
        title="The Voyager Terminal | Fezcodex"
        description="Intercept deep space signals with this analog 1970s telemetry receiver and Voyager 1 mission console."
        keywords={[
          'voyager',
          'nasa',
          'space',
          'radio',
          'oscilloscope',
          'analog',
          'signals',
          'telemetry',
        ]}
      />

      <div className="std-page sapp voyager">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div className="voyager-head-copy">
            <p className="std-eyebrow">DEEP SPACE · TELEMETRY RECEIVER</p>
            <h1 className="std-title">Voyager terminal</h1>
            <p className="std-intro">
              Tune a 1970s Deep Space Network receiver to isolate interstellar
              anomalies, listen to live carrier waveforms, and query Voyager 1
              mission telemetry.
            </p>
          </div>
          <div className="sapp-head-actions">
            <span className={`sapp-chip sapp-chip-${statusChipTone}`}>
              <BroadcastIcon weight="bold" aria-hidden="true" />
              {statusChipLabel}
            </span>
            <button
              type="button"
              className={isPowerOn ? 'sapp-btn-terra' : 'sapp-btn-sage'}
              onClick={togglePower}
            >
              <PowerIcon weight="bold" aria-hidden="true" />
              {isPowerOn ? 'Power off' : 'Power on receiver'}
            </button>
          </div>
        </header>

        {/* Live Voyager Telemetry Stat Cards */}
        <section
          className="voyager-telemetry-strip"
          aria-label="Voyager 1 live telemetry"
        >
          <article className="voyager-stat-card">
            <div className="voyager-stat-label">
              <span>Distance from Earth</span>
              <CompassIcon weight="duotone" aria-hidden="true" />
            </div>
            <div className="voyager-stat-value">
              {metrics.distanceAu.toFixed(3)} AU
            </div>
            <div className="voyager-stat-sub">
              {(metrics.distanceKm / 1e9).toFixed(4)}B km · Day{' '}
              {metrics.missionDays.toLocaleString()}
            </div>
          </article>

          <article className="voyager-stat-card">
            <div className="voyager-stat-label">
              <span>One-way light time</span>
              <PlanetIcon weight="duotone" aria-hidden="true" />
            </div>
            <div className="voyager-stat-value">
              {formatDuration(metrics.oneWayLightSec)}
            </div>
            <div className="voyager-stat-sub">
              Round-trip: {formatDuration(metrics.oneWayLightSec * 2)}
            </div>
          </article>

          <article className="voyager-stat-card">
            <div className="voyager-stat-label">
              <span>Receiver carrier</span>
              <WavesIcon weight="duotone" aria-hidden="true" />
            </div>
            <div className="voyager-stat-value">{frequency} MHz</div>
            <div className="voyager-stat-sub">
              {isPowerOn
                ? `Signal ${Math.round(signalStrength)}% · ${signalLocked ? 'Lock stable' : 'Scanning'}`
                : 'Receiver in standby'}
            </div>
          </article>

          <article className="voyager-stat-card">
            <div className="voyager-stat-label">
              <span>Session intercepts</span>
              <VinylRecordIcon weight="duotone" aria-hidden="true" />
            </div>
            <div className="voyager-stat-value">
              {discoveredIds.length} / {targets.length} locked
            </div>
            <div className="voyager-stat-sub">
              {VOYAGER_VELOCITY_KMS.toFixed(2)} km/s · −270.45 °C · ~
              {metrics.rtgWatts.toFixed(0)} W RTG
            </div>
          </article>
        </section>

        <div className="voyager-layout">
          {/* Primary Stage: Framed Oscilloscope & Mission Terminal */}
          <section
            className="sapp-stage std-flow voyager-stage"
            aria-labelledby="voyager-stage-title"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="voyager-stage-title" className="sapp-sr">
              Voyager spacecraft telemetry terminal
            </h2>

            {/* Stage QoL Toolbar */}
            <div className="sapp-glass voyager-toolbar">
              <div className="voyager-toolbar-left">
                <span className="voyager-font-group">
                  <span className="voyager-font-label">
                    <TextAaIcon weight="bold" aria-hidden="true" />
                    Text
                  </span>
                  <span
                    className="sapp-tabs voyager-font-tabs"
                    role="group"
                    aria-label="Terminal font size"
                  >
                    {FONT_SIZES.map((size) => (
                      <button
                        key={size.id}
                        type="button"
                        className="sapp-tab"
                        aria-pressed={fontSize === size.id}
                        onClick={() => setFontSize(size.id)}
                      >
                        {size.label}
                      </button>
                    ))}
                  </span>
                </span>
              </div>

              <div className="voyager-toolbar-right">
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleCopyLog}
                >
                  {copied ? (
                    <CheckIcon weight="bold" aria-hidden="true" />
                  ) : (
                    <CopyIcon weight="bold" aria-hidden="true" />
                  )}
                  {copied ? 'Copied' : 'Copy log'}
                </button>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleClearLog}
                >
                  <TrashIcon weight="bold" aria-hidden="true" />
                  Clear
                </button>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleResetTerminal}
                >
                  <ArrowCounterClockwiseIcon weight="bold" aria-hidden="true" />
                  Reset
                </button>
              </div>
            </div>

            {/* Framed Nostalgic CRT Bezel */}
            <div className="voyager-bezel">
              <div className="voyager-bezel-head">
                <span className="voyager-bezel-id">
                  <span
                    className={`voyager-led${
                      signalLocked ? ' is-locked' : isPowerOn ? ' is-on' : ''
                    }`}
                    aria-hidden="true"
                  />
                  VOYAGER_TERML_V1 // DSN-14
                </span>
                <span className="voyager-bezel-meta">
                  <span>{frequency} MHz</span>
                  <span>
                    {signalLocked
                      ? `LOCK:${currentTheme.label.toUpperCase()}`
                      : isPowerOn
                        ? 'SCANNING'
                        : 'OFFLINE'}
                  </span>
                </span>
              </div>

              {/* Oscilloscope Viewport with Contained Planetary Horizon */}
              <div className="voyager-scope">
                <div
                  className="voyager-scope-sky"
                  style={{
                    background: isPowerOn
                      ? `linear-gradient(to bottom, ${currentTheme.secondary} 0%, ${currentTheme.color}44 100%)`
                      : '#070d08',
                  }}
                />
                <div
                  className={`voyager-scope-horizon${
                    isPowerOn && signalLocked ? ' is-locked' : ''
                  }`}
                  style={{
                    background: currentTheme.horizon,
                    boxShadow: `0 -18px 60px ${currentTheme.color}55`,
                  }}
                  aria-hidden="true"
                />
                <canvas
                  ref={canvasRef}
                  width={600}
                  height={240}
                  className="voyager-scope-canvas"
                  aria-label={`Oscilloscope waveform at ${frequency} megahertz`}
                />
                <div className="voyager-scope-scanlines" aria-hidden="true" />

                <div className="voyager-scope-hud" aria-hidden="true">
                  <div className="voyager-scope-top">
                    <span>
                      OSC // {isPowerOn ? `${frequency} MHz` : 'STANDBY'}
                    </span>
                    <span className="voyager-scope-icons">
                      <WavesIcon
                        weight="bold"
                        style={{ opacity: isPowerOn ? 1 : 0.35 }}
                      />
                      <BroadcastIcon
                        weight="bold"
                        style={{ opacity: isPowerOn ? 1 : 0.35 }}
                      />
                    </span>
                  </div>
                  <div className="voyager-scope-bottom">
                    <span>STRENGTH</span>
                    <div className="voyager-strength-track">
                      <div
                        className={`voyager-strength-fill${
                          signalLocked ? ' is-locked' : ''
                        }`}
                        style={{ width: `${Math.round(signalStrength)}%` }}
                      />
                    </div>
                    <span>{Math.round(signalStrength)}%</span>
                  </div>
                </div>
              </div>

              {/* Interactive Telemetry Console */}
              <div className={`voyager-console is-${fontSize}`}>
                <div
                  ref={logContainerRef}
                  className="voyager-console-log"
                  role="log"
                  aria-live="polite"
                  aria-label="Voyager telemetry log"
                >
                  {logEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className={`voyager-entry is-${entry.tone}`}
                    >
                      <div className="voyager-entry-meta">
                        <span>{entry.time}</span>
                        <span>[{entry.tag}]</span>
                      </div>
                      <pre className="voyager-entry-text">{entry.text}</pre>
                    </div>
                  ))}
                </div>

                <form
                  className="voyager-prompt-form"
                  onSubmit={handlePromptSubmit}
                >
                  <label
                    htmlFor="voyager-cmd-input"
                    className="voyager-prompt-prefix"
                  >
                    VGR-1&gt;
                  </label>
                  <input
                    id="voyager-cmd-input"
                    type="text"
                    className="voyager-prompt-input"
                    value={commandInput}
                    onChange={(e) => setCommandInput(e.target.value)}
                    onKeyDown={handlePromptKeyDown}
                    placeholder='Enter command (e.g. "status", "distance", "golden-record")...'
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <button type="submit" className="voyager-prompt-submit">
                    <PaperPlaneRightIcon weight="bold" aria-hidden="true" />
                    Send
                  </button>
                </form>
              </div>
            </div>

            {/* Quick Mission Command Chips */}
            <div className="sapp-glass voyager-commands">
              <div className="voyager-commands-head">
                <span className="voyager-commands-label">
                  <TerminalWindowIcon weight="bold" aria-hidden="true" />
                  Quick mission commands
                </span>
                <span className="voyager-commands-hint">
                  Use <kbd className="sapp-kbd">↑</kbd>{' '}
                  <kbd className="sapp-kbd">↓</kbd> for history
                </span>
              </div>
              <div className="voyager-chip-row">
                {QUICK_COMMANDS.map((item) => (
                  <button
                    key={item.cmd}
                    type="button"
                    className="sapp-pill voyager-cmd-chip"
                    onClick={() => executeCommand(item.cmd)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Right Sidebar: Receiver Controls & Session Intercepts */}
          <aside className="sapp-stack voyager-side">
            {/* Analog Receiver Deck */}
            <section className="sapp-card" aria-labelledby="voyager-deck-title">
              <div className="sapp-card-head">
                <h2 id="voyager-deck-title">Receiver deck</h2>
                <span
                  className={`sapp-chip sapp-chip-${
                    isPowerOn ? 'sage' : 'neutral'
                  }`}
                >
                  {isPowerOn ? 'Online' : 'Standby'}
                </span>
              </div>

              <div className="voyager-power-row">
                <button
                  type="button"
                  className={`${
                    isPowerOn ? 'sapp-btn-main' : 'sapp-btn-sage'
                  } voyager-power-btn`}
                  onClick={togglePower}
                >
                  <PowerIcon weight="bold" aria-hidden="true" />
                  {isPowerOn ? 'Switch to standby' : 'Engage receiver'}
                </button>
                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={scanToNextAnomaly}
                  title="Auto-tune to the next anomaly frequency"
                >
                  <SparkleIcon weight="bold" aria-hidden="true" />
                  Auto-scan
                </button>
              </div>

              {/* Frequency Tuner */}
              <div className="voyager-control-block">
                <div className="voyager-control-head">
                  <label
                    htmlFor="voyager-freq-slider"
                    className="voyager-control-title"
                  >
                    <SlidersHorizontalIcon weight="bold" aria-hidden="true" />
                    Frequency band
                  </label>
                  <span className="voyager-control-reading">
                    {frequency} MHz
                  </span>
                </div>

                <input
                  id="voyager-freq-slider"
                  type="range"
                  className="sapp-range"
                  min={FREQ_MIN}
                  max={FREQ_MAX}
                  step={1}
                  value={frequency}
                  onChange={(e) => tuneFrequency(Number(e.target.value))}
                />

                {/* Anomaly band marker track */}
                <div className="voyager-band-bar" aria-hidden="true">
                  {targets.map((t) => {
                    const pct =
                      ((t.freq - FREQ_MIN) / (FREQ_MAX - FREQ_MIN)) * 100;
                    const discovered = discoveredIds.includes(t.id);
                    const active = matchedTarget?.id === t.id;
                    return (
                      <span
                        key={t.id}
                        className={`voyager-band-marker${
                          active
                            ? ' is-active'
                            : discovered
                              ? ' is-discovered'
                              : ''
                        }`}
                        style={{ left: `${pct}%` }}
                      />
                    );
                  })}
                </div>
                <div className="voyager-band-scale" aria-hidden="true">
                  <span>100 MHz</span>
                  <span>1050 MHz</span>
                  <span>2000 MHz</span>
                </div>

                <div className="voyager-nudge-row">
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => tuneFrequency(frequency - 10)}
                    aria-label="Decrease frequency by 10 MHz"
                  >
                    <MinusIcon weight="bold" aria-hidden="true" />
                    10
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => tuneFrequency(frequency - 1)}
                    aria-label="Decrease frequency by 1 MHz"
                  >
                    <MinusIcon weight="bold" aria-hidden="true" />1
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => tuneFrequency(frequency + 1)}
                    aria-label="Increase frequency by 1 MHz"
                  >
                    <PlusIcon weight="bold" aria-hidden="true" />1
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => tuneFrequency(frequency + 10)}
                    aria-label="Increase frequency by 10 MHz"
                  >
                    <PlusIcon weight="bold" aria-hidden="true" />
                    10
                  </button>
                </div>
              </div>

              {/* Audio Gain Control */}
              <div className="voyager-control-block">
                <div className="voyager-control-head">
                  <label
                    htmlFor="voyager-gain-slider"
                    className="voyager-control-title"
                  >
                    {isMuted || volume === 0 ? (
                      <SpeakerSlashIcon weight="bold" aria-hidden="true" />
                    ) : (
                      <SpeakerHighIcon weight="bold" aria-hidden="true" />
                    )}
                    Audio gain
                  </label>
                  <span className="voyager-control-reading">
                    {isMuted ? 'Muted' : `${Math.round(volume * 100)}%`}
                  </span>
                </div>

                <input
                  id="voyager-gain-slider"
                  type="range"
                  className="sapp-range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={volume}
                  onChange={(e) => {
                    const nextVol = Number(e.target.value);
                    setVolume(nextVol);
                    if (nextVol > 0 && isMuted) setIsMuted(false);
                  }}
                />

                <button
                  type="button"
                  className="sapp-toggle"
                  aria-pressed={!isMuted}
                  onClick={() => setIsMuted((m) => !m)}
                >
                  <span>Carrier audio output</span>
                  <span className="sapp-switch" aria-hidden="true" />
                </button>
              </div>
            </section>

            {/* Session Intercepts */}
            <section
              className="sapp-card"
              aria-labelledby="voyager-intercepts-title"
            >
              <div className="sapp-card-head">
                <h2 id="voyager-intercepts-title">Session intercepts</h2>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleNewSector}
                >
                  <ArrowCounterClockwiseIcon weight="bold" aria-hidden="true" />
                  New sector
                </button>
              </div>

              <ul className="voyager-target-list">
                {targets.map((target) => {
                  const discovered = discoveredIds.includes(target.id);
                  const active = isPowerOn && matchedTarget?.id === target.id;
                  const hintLo = Math.max(FREQ_MIN, target.freq - 25);
                  const hintHi = Math.min(FREQ_MAX, target.freq + 25);

                  return (
                    <li
                      key={target.id}
                      className={`voyager-target-item${
                        active ? ' is-active' : ''
                      }`}
                    >
                      <div className="voyager-target-top">
                        <span className="voyager-target-freq">
                          {discovered
                            ? `${target.band} · ${target.freq} MHz`
                            : `${target.band} · ~${hintLo}–${hintHi} MHz`}
                        </span>
                        <span
                          className={`sapp-chip ${
                            active
                              ? 'sapp-chip-brass'
                              : discovered
                                ? 'sapp-chip-sage'
                                : 'sapp-chip-neutral'
                          }`}
                        >
                          {active
                            ? 'Locked'
                            : discovered
                              ? THEMES[target.theme].label
                              : 'Unidentified'}
                        </span>
                      </div>

                      <p className="voyager-target-msg">
                        {discovered
                          ? target.msg
                          : 'Sweep the frequency dial into this band with the receiver powered on to decode.'}
                      </p>

                      <div className="voyager-target-actions">
                        <button
                          type="button"
                          className="sapp-btn-sm"
                          onClick={() => {
                            if (!isPowerOn) setPower(true);
                            tuneFrequency(discovered ? target.freq : hintLo);
                          }}
                        >
                          {discovered ? 'Retune lock' : 'Jump near band'}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Operator Manual */}
            <section className="sapp-card" aria-labelledby="voyager-guide-title">
              <div className="sapp-card-head">
                <h3 id="voyager-guide-title">Operator notes</h3>
                <InfoIcon weight="duotone" size={18} aria-hidden="true" />
              </div>
              <p className="voyager-guide-copy">
                Engage the receiver to synthesize the carrier tone and deep-space
                static, then sweep the dial or click <strong>Auto-scan</strong>{' '}
                to lock onto all three session anomalies. Run mission commands in
                the terminal anytime to inspect Voyager 1&apos;s live distance,
                active instruments, or the Golden Record.
              </p>
            </section>
          </aside>
        </div>
      </div>
    </StudioSurface>
  );
};

export default VoyagerTerminalPage;

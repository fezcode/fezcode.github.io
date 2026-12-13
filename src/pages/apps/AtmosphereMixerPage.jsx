import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  CloudRainIcon,
  TreeIcon,
  CoffeeIcon,
  WindIcon,
  PlayIcon,
  PauseIcon,
  ShuffleIcon,
  ArrowCounterClockwiseIcon,
  TimerIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './AtmosphereMixer.css';

const SOUNDS = [
  {
    id: 'rain',
    label: 'Urban Rain',
    subtitle: 'Steady rain on glass & rooftops',
    icon: CloudRainIcon,
    url: '/sounds/rain.mp3',
    tone: '#365c97',
    toneSoft: '#dfe8f5',
  },
  {
    id: 'forest',
    label: 'Night Forest',
    subtitle: 'Dusk crickets & rustling canopy',
    icon: TreeIcon,
    url: '/sounds/forest.mp3',
    tone: '#3f7a5c',
    toneSoft: '#dcebe1',
  },
  {
    id: 'coffee',
    label: 'Warm Static',
    subtitle: 'Soft analog room murmur',
    icon: CoffeeIcon,
    url: '/sounds/static.mp3',
    tone: '#9e6b1b',
    toneSoft: '#f6e9cc',
  },
  {
    id: 'wind',
    label: 'Open Wind',
    subtitle: 'Airy breeze across open fields',
    icon: WindIcon,
    url: '/sounds/wind.mp3',
    tone: '#c96442',
    toneSoft: '#f7dfd3',
  },
];

const PRESETS = [
  {
    id: 'rainy-study',
    name: 'Rainy Study',
    description: 'Soft downpour with a hint of breeze and room warmth',
    volumes: { rain: 0.65, forest: 0, coffee: 0.15, wind: 0.2 },
  },
  {
    id: 'coffeehouse',
    name: 'Coffeehouse',
    description: 'Cozy analog hum layered over light drizzle outside',
    volumes: { rain: 0.25, forest: 0, coffee: 0.55, wind: 0.1 },
  },
  {
    id: 'night-forest',
    name: 'Night Forest',
    description: 'Evening woods and gentle wind through the pines',
    volumes: { rain: 0.1, forest: 0.7, coffee: 0, wind: 0.3 },
  },
  {
    id: 'storm-shelter',
    name: 'Storm Shelter',
    description: 'Heavy rain and gusty wind for deep, uninterrupted work',
    volumes: { rain: 0.85, forest: 0, coffee: 0.1, wind: 0.6 },
  },
  {
    id: 'quiet-breeze',
    name: 'Quiet Breeze',
    description: 'Light outdoor air with distant forest ambience',
    volumes: { rain: 0, forest: 0.25, coffee: 0, wind: 0.45 },
  },
];

const SLEEP_OPTIONS = [
  { label: 'Off', minutes: 0 },
  { label: '15m', minutes: 15 },
  { label: '30m', minutes: 30 },
  { label: '60m', minutes: 60 },
];

const DEFAULT_VOLUMES = {
  rain: 0.35,
  forest: 0,
  coffee: 0.1,
  wind: 0.15,
};

function formatCountdown(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const AtmosphereMixerPage = () => {
  const { addToast } = useToast();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [masterVolume, setMasterVolume] = useState(0.85);
  const [volumes, setVolumes] = useState(DEFAULT_VOLUMES);
  const [mutedSounds, setMutedSounds] = useState({});
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const audioRefs = useRef({});

  // Sync audio elements whenever playback, mute, master volume, or channel volumes change
  const syncAudioElements = useCallback(
    (nextPlaying, nextMuted, nextMaster, nextVolumes, nextMutedSounds) => {
      SOUNDS.forEach(({ id }) => {
        const audio = audioRefs.current[id];
        if (!audio) return;

        const rawVol = nextVolumes[id] || 0;
        const effectiveVol =
          !nextPlaying || nextMuted || nextMutedSounds[id]
            ? 0
            : Math.min(1, Math.max(0, rawVol * nextMaster));

        audio.volume = effectiveVol;

        if (nextPlaying && rawVol > 0 && !nextMuted && !nextMutedSounds[id]) {
          if (audio.paused) {
            audio.play().catch(() => {});
          }
        } else if (!audio.paused) {
          audio.pause();
        }
      });
    },
    [],
  );

  // Stop all audio cleanly on unmount
  useEffect(() => {
    const refs = audioRefs.current;
    return () => {
      Object.values(refs).forEach((audio) => {
        if (audio && !audio.paused) {
          audio.pause();
        }
      });
    };
  }, []);

  // Sleep timer countdown
  useEffect(() => {
    if (remainingSeconds <= 0 || !isPlaying) return undefined;

    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setIsPlaying(false);
          setSleepMinutes(0);
          syncAudioElements(false, isMuted, masterVolume, volumes, mutedSounds);
          addToast({
            title: 'Sleep timer finished',
            message: 'Soundscape paused gently.',
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    remainingSeconds,
    isPlaying,
    isMuted,
    masterVolume,
    volumes,
    mutedSounds,
    syncAudioElements,
    addToast,
  ]);

  const togglePlay = useCallback(() => {
    const nextPlaying = !isPlaying;
    let nextVolumes = volumes;

    // If user hits play while every channel is at 0, restore default mix
    if (nextPlaying && Object.values(volumes).every((v) => v === 0)) {
      nextVolumes = DEFAULT_VOLUMES;
      setVolumes(nextVolumes);
    }

    setIsPlaying(nextPlaying);
    syncAudioElements(
      nextPlaying,
      isMuted,
      masterVolume,
      nextVolumes,
      mutedSounds,
    );

    if (nextPlaying) {
      addToast({
        title: 'Soundscape active',
        message: 'Ambient layers are now playing.',
        duration: 2000,
      });
    }
  }, [
    isPlaying,
    volumes,
    isMuted,
    masterVolume,
    mutedSounds,
    syncAudioElements,
    addToast,
  ]);

  const toggleMuteAll = useCallback(() => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    syncAudioElements(isPlaying, nextMuted, masterVolume, volumes, mutedSounds);
  }, [isPlaying, isMuted, masterVolume, volumes, mutedSounds, syncAudioElements]);

  const handleMasterChange = useCallback(
    (value) => {
      const nextMaster = parseFloat(value);
      setMasterVolume(nextMaster);
      const nextMuted = nextMaster === 0 ? true : false;
      if (isMuted && nextMaster > 0) {
        setIsMuted(false);
      }
      syncAudioElements(
        isPlaying,
        nextMuted && nextMaster === 0 ? true : false,
        nextMaster,
        volumes,
        mutedSounds,
      );
    },
    [isPlaying, isMuted, volumes, mutedSounds, syncAudioElements],
  );

  const handleVolumeChange = useCallback(
    (id, value) => {
      const vol = parseFloat(value);
      const nextVolumes = { ...volumes, [id]: vol };
      const nextMutedSounds =
        vol > 0 && mutedSounds[id]
          ? { ...mutedSounds, [id]: false }
          : mutedSounds;

      // Auto-start playback on first slider drag so adjustments are heard immediately
      const nextPlaying = vol > 0 ? true : isPlaying;

      setVolumes(nextVolumes);
      if (nextMutedSounds !== mutedSounds) setMutedSounds(nextMutedSounds);
      if (nextPlaying !== isPlaying) setIsPlaying(nextPlaying);

      syncAudioElements(
        nextPlaying,
        isMuted,
        masterVolume,
        nextVolumes,
        nextMutedSounds,
      );
    },
    [volumes, mutedSounds, isPlaying, isMuted, masterVolume, syncAudioElements],
  );

  const toggleSoundMute = useCallback(
    (id) => {
      const nextMutedSounds = { ...mutedSounds, [id]: !mutedSounds[id] };
      setMutedSounds(nextMutedSounds);
      syncAudioElements(
        isPlaying,
        isMuted,
        masterVolume,
        volumes,
        nextMutedSounds,
      );
    },
    [mutedSounds, isPlaying, isMuted, masterVolume, volumes, syncAudioElements],
  );

  const applyPreset = useCallback(
    (preset) => {
      const nextVolumes = { ...preset.volumes };
      const nextMutedSounds = {};
      setVolumes(nextVolumes);
      setMutedSounds(nextMutedSounds);
      setIsMuted(false);
      setIsPlaying(true);
      syncAudioElements(true, false, masterVolume, nextVolumes, nextMutedSounds);
      addToast({
        title: preset.name,
        message: 'Soundscape preset loaded.',
        duration: 2000,
      });
    },
    [masterVolume, syncAudioElements, addToast],
  );

  const shuffleMix = useCallback(() => {
    const nextVolumes = {};
    let activeCount = 0;
    SOUNDS.forEach(({ id }) => {
      const active = Math.random() > 0.35;
      if (active) {
        activeCount += 1;
        nextVolumes[id] = Math.round((0.15 + Math.random() * 0.65) * 20) / 20;
      } else {
        nextVolumes[id] = 0;
      }
    });
    if (activeCount === 0) {
      nextVolumes.rain = 0.5;
      nextVolumes.wind = 0.25;
    }
    const nextMutedSounds = {};
    setVolumes(nextVolumes);
    setMutedSounds(nextMutedSounds);
    setIsMuted(false);
    setIsPlaying(true);
    syncAudioElements(true, false, masterVolume, nextVolumes, nextMutedSounds);
  }, [masterVolume, syncAudioElements]);

  const silenceAll = useCallback(() => {
    const zeroed = { rain: 0, forest: 0, coffee: 0, wind: 0 };
    setVolumes(zeroed);
    setMutedSounds({});
    setIsPlaying(false);
    setSleepMinutes(0);
    setRemainingSeconds(0);
    syncAudioElements(false, isMuted, masterVolume, zeroed, {});
  }, [isMuted, masterVolume, syncAudioElements]);

  const selectSleepTimer = (minutes) => {
    setSleepMinutes(minutes);
    setRemainingSeconds(minutes * 60);
    if (minutes > 0 && !isPlaying) {
      setIsPlaying(true);
      syncAudioElements(true, isMuted, masterVolume, volumes, mutedSounds);
    }
  };

  // Keyboard shortcuts: Space to play/pause, M to mute all
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable
      )
        return;

      if (e.code === 'Space' || e.key === ' ') {
        if (tag === 'button' || tag === 'a') return;
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        toggleMuteAll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePlay, toggleMuteAll]);

  const activeChannels = useMemo(
    () =>
      SOUNDS.filter(
        (s) => isPlaying && !isMuted && !mutedSounds[s.id] && volumes[s.id] > 0,
      ).length,
    [isPlaying, isMuted, mutedSounds, volumes],
  );

  const activePresetId = useMemo(() => {
    const match = PRESETS.find((preset) =>
      SOUNDS.every(
        ({ id }) => Math.abs((volumes[id] || 0) - preset.volumes[id]) < 0.015,
      ),
    );
    return match ? match.id : null;
  }, [volumes]);

  return (
    <StudioSurface>
      <Seo
        title="Atmosphere Mixer | Fezcodex"
        description="Blend rain, night forest, wind, and warm static to craft your ideal focus soundscape."
        keywords={[
          'Fezcodex',
          'ambient noise',
          'focus music',
          'white noise',
          'atmosphere mixer',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">AUDIO · AMBIENT MIXER</p>
            <h1 className="std-title">Atmosphere mixer</h1>
            <p className="std-intro">
              Layer rain, forest, wind, and warm room static into a calm
              background soundscape for reading, writing, or deep focus.
            </p>
          </div>

          <div className="sapp-head-actions">
            <button
              type="button"
              className={isPlaying ? 'sapp-btn-sage' : 'sapp-btn-main'}
              onClick={togglePlay}
            >
              {isPlaying ? (
                <>
                  <PauseIcon weight="fill" size={18} aria-hidden="true" />
                  Pause mix
                </>
              ) : (
                <>
                  <PlayIcon weight="fill" size={18} aria-hidden="true" />
                  Start soundscape
                </>
              )}
            </button>
            <button
              type="button"
              className={isMuted ? 'sapp-btn-terra' : 'sapp-btn-soft'}
              onClick={toggleMuteAll}
              aria-pressed={isMuted}
            >
              {isMuted ? (
                <>
                  <SpeakerSlashIcon weight="bold" size={17} aria-hidden="true" />
                  Muted
                </>
              ) : (
                <>
                  <SpeakerHighIcon weight="bold" size={17} aria-hidden="true" />
                  Mute all
                </>
              )}
            </button>
          </div>
        </header>

        {/* Main Mixer Stage */}
        <section
          className="sapp-stage std-flow am-stage"
          aria-labelledby="am-mixer-title"
        >
          <StudioFlow />
          <StudioShapes />
          <h2 id="am-mixer-title" className="sapp-sr">
            Soundscape channels
          </h2>

          <div className="am-stage-top">
            <span
              className={`sapp-chip ${
                activeChannels > 0 ? 'sapp-chip-sage' : 'sapp-chip-neutral'
              }`}
            >
              <span className="am-dot" aria-hidden="true" />
              {activeChannels > 0
                ? `${activeChannels} ${activeChannels === 1 ? 'layer' : 'layers'} playing`
                : isMuted
                  ? 'All channels muted'
                  : 'Paused'}
            </span>

            <div className="am-master-bar">
              <div className="am-master-slider-wrap">
                <label htmlFor="am-master" className="am-master-label">
                  Master
                </label>
                <input
                  id="am-master"
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={isMuted ? 0 : masterVolume}
                  onChange={(e) => handleMasterChange(e.target.value)}
                  className="am-slider"
                  aria-label="Master volume"
                />
                <span className="am-master-val">
                  {isMuted ? '0%' : `${Math.round(masterVolume * 100)}%`}
                </span>
              </div>

              <button
                type="button"
                className="sapp-btn-sm"
                onClick={shuffleMix}
                title="Create a random balanced mix"
              >
                <ShuffleIcon weight="bold" size={14} aria-hidden="true" />
                Shuffle
              </button>
              <button
                type="button"
                className="sapp-btn-sm"
                onClick={silenceAll}
                title="Zero all channels"
              >
                <ArrowCounterClockwiseIcon
                  weight="bold"
                  size={14}
                  aria-hidden="true"
                />
                Silence
              </button>
            </div>
          </div>

          <div className="am-channels">
            {SOUNDS.map((sound) => {
              const Icon = sound.icon;
              const vol = volumes[sound.id] || 0;
              const channelMuted = Boolean(mutedSounds[sound.id]);
              const isActive = isPlaying && !isMuted && !channelMuted && vol > 0;

              return (
                <div
                  key={sound.id}
                  className={`am-channel${isActive ? ' is-active' : ''}${
                    channelMuted || isMuted ? ' is-muted' : ''
                  }`}
                  style={{
                    '--am-tone': sound.tone,
                    '--am-tone-soft': sound.toneSoft,
                  }}
                >
                  <div className="am-channel-head">
                    <button
                      type="button"
                      className="am-channel-icon"
                      onClick={() => toggleSoundMute(sound.id)}
                      aria-pressed={channelMuted}
                      title={
                        channelMuted
                          ? `Unmute ${sound.label}`
                          : `Mute ${sound.label}`
                      }
                    >
                      <Icon
                        size={22}
                        weight={isActive ? 'fill' : 'regular'}
                        aria-hidden="true"
                      />
                    </button>

                    <span className="am-channel-status">
                      <span className="am-dot" aria-hidden="true" />
                      {channelMuted
                        ? 'Muted'
                        : isActive
                          ? 'Active'
                          : vol > 0
                            ? 'Ready'
                            : 'Off'}
                    </span>
                  </div>

                  <div className="am-channel-meta">
                    <h3 className="am-channel-name">{sound.label}</h3>
                    <p className="am-channel-sub">{sound.subtitle}</p>
                  </div>

                  <div className="am-fader-block">
                    <div className="am-meter-track" aria-hidden="true">
                      <div
                        className="am-meter-fill"
                        style={{
                          width: `${
                            channelMuted || isMuted ? 0 : Math.round(vol * 100)
                          }%`,
                        }}
                      />
                    </div>

                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={vol}
                      onChange={(e) =>
                        handleVolumeChange(sound.id, e.target.value)
                      }
                      className="am-slider"
                      aria-label={`${sound.label} volume`}
                    />

                    <div className="am-channel-foot">
                      <span
                        className={`am-pct${channelMuted ? ' is-muted' : ''}`}
                      >
                        {Math.round(vol * 100)}%
                      </span>
                      <button
                        type="button"
                        className="sapp-btn-sm"
                        onClick={() => toggleSoundMute(sound.id)}
                      >
                        {channelMuted ? 'Unmute' : 'Mute'}
                      </button>
                    </div>
                  </div>

                  <audio
                    ref={(el) => {
                      audioRefs.current[sound.id] = el;
                    }}
                    src={sound.url}
                    loop
                    preload="metadata"
                  />
                </div>
              );
            })}
          </div>

          <div className="am-hints">
            <span>
              <kbd className="sapp-kbd">Space</kbd> Play / Pause ·{' '}
              <kbd className="sapp-kbd">M</kbd> Mute all
            </span>
            <span>Drag any slider to start and shape your soundscape.</span>
          </div>
        </section>

        {/* Bottom Cards: Curated Presets + Sleep Timer */}
        <div className="sapp-grid">
          <section className="sapp-card" aria-labelledby="am-presets-title">
            <div className="sapp-card-head">
              <h2 id="am-presets-title">Curated soundscapes</h2>
              <span className="sapp-chip sapp-chip-neutral">
                {PRESETS.length} presets
              </span>
            </div>

            <div className="am-presets">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="am-preset"
                  aria-pressed={activePresetId === preset.id}
                  onClick={() => applyPreset(preset)}
                >
                  <span className="am-preset-top">
                    <span className="am-preset-name">{preset.name}</span>
                    <span className="am-preset-bars" aria-hidden="true">
                      {SOUNDS.map(({ id }) => (
                        <span
                          key={id}
                          style={{
                            height: `${Math.max(
                              20,
                              Math.round((preset.volumes[id] || 0) * 100),
                            )}%`,
                          }}
                        />
                      ))}
                    </span>
                  </span>
                  <span className="am-preset-desc">{preset.description}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="sapp-card" aria-labelledby="am-timer-title">
            <div className="sapp-card-head">
              <h2 id="am-timer-title">Session timer</h2>
              {remainingSeconds > 0 && (
                <span className="sapp-chip sapp-chip-brass">
                  <TimerIcon weight="bold" size={14} aria-hidden="true" />
                  {formatCountdown(remainingSeconds)}
                </span>
              )}
            </div>

            <p className="std-muted" style={{ margin: 0, fontSize: '0.9375rem' }}>
              Set an optional wind-down timer to automatically pause all ambient
              channels when your reading or focus block wraps up.
            </p>

            <div className="am-timer-row" role="group" aria-label="Sleep timer">
              {SLEEP_OPTIONS.map((opt) => (
                <button
                  key={opt.minutes}
                  type="button"
                  className="sapp-pill"
                  aria-pressed={sleepMinutes === opt.minutes}
                  onClick={() => selectSleepTimer(opt.minutes)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="sapp-sunken" style={{ marginTop: 'auto' }}>
              <dl className="sapp-stats">
                <div>
                  <dt>Active layers</dt>
                  <dd>{activeChannels} / 4</dd>
                </div>
                <div>
                  <dt>Master gain</dt>
                  <dd>{isMuted ? '0%' : `${Math.round(masterVolume * 100)}%`}</dd>
                </div>
              </dl>
            </div>
          </section>
        </div>
      </div>
    </StudioSurface>
  );
};

export default AtmosphereMixerPage;

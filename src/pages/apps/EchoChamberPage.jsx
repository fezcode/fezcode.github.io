import React, {
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  PaperPlaneRightIcon,
  HeartIcon,
  ChatCircleIcon,
  CopyIcon,
  CheckIcon,
  TrashIcon,
  SparkleIcon,
  ShuffleIcon,
  UserIcon,
  MegaphoneIcon,
  XIcon,
  FireIcon,
  CpuIcon,
  LeafIcon,
  BookOpenIcon,
  SpeakerHighIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useAnimation } from '../../context/AnimationContext';
import '../../styles/StudioApp.css';
import './EchoChamber.css';

const STORAGE_KEY = 'fezcodex_echo_chamber_v1';
const MAX_CHARS = 280;

const VOICE_STYLES = [
  {
    id: 'all',
    label: 'All voices',
    shortLabel: 'All',
    tone: 'neutral',
    dotTone: 'ink',
    icon: SparkleIcon,
    description:
      'A mixed chorus of hype fans, startup visionaries, warm reflectors, and glowing critics—every single one in your corner.',
  },
  {
    id: 'hype',
    label: 'Hype squad',
    shortLabel: 'Hype',
    tone: 'terra',
    dotTone: 'terra',
    icon: FireIcon,
    description:
      'Loud, instant, unfiltered enthusiasm. Every stray thought is treated like a cultural reset.',
  },
  {
    id: 'tech',
    label: 'Tech visionaries',
    shortLabel: 'Tech',
    tone: 'brass',
    dotTone: 'brass',
    icon: CpuIcon,
    description:
      'Founders, builders, and paradigm-shifters nodding furiously at your high-leverage take.',
  },
  {
    id: 'mindful',
    label: 'Warm & mindful',
    shortLabel: 'Mindful',
    tone: 'sage',
    dotTone: 'sage',
    icon: LeafIcon,
    description:
      'Gentle affirmation, cozy validation, and reflective agreement for quieter thoughts.',
  },
  {
    id: 'academic',
    label: 'Peer-reviewed',
    shortLabel: 'Academic',
    tone: 'neutral',
    dotTone: 'ink',
    icon: BookOpenIcon,
    description:
      'Lofty, overly formal praise treating your post as a landmark treatise of the decade.',
  },
];

const VOICE_MAP = VOICE_STYLES.reduce((acc, style) => {
  acc[style.id] = style;
  return acc;
}, {});

const BOT_POOLS = {
  hype: [
    { handle: 'Skylar_99', role: 'Day-one fan', avatarTone: 'terra' },
    { handle: 'NeonVibe', role: 'Hype captain', avatarTone: 'brass' },
    { handle: 'Bella_Rose', role: 'Front row', avatarTone: 'terra' },
    { handle: 'Influencer_01', role: 'Trend watcher', avatarTone: 'sage' },
    { handle: 'MainCharEnergy', role: 'Amplifier', avatarTone: 'brass' },
  ],
  tech: [
    { handle: 'TechGuru', role: '10x thinker', avatarTone: 'brass' },
    { handle: 'CryptoKing', role: 'Early adopter', avatarTone: 'ink' },
    { handle: 'PixelArtist', role: 'Design systems', avatarTone: 'sage' },
    { handle: 'ShipItDaily', role: 'Indie founder', avatarTone: 'terra' },
    { handle: 'LatencyZero', role: 'Staff architect', avatarTone: 'ink' },
  ],
  mindful: [
    { handle: 'ZenMaster', role: 'Calm listener', avatarTone: 'sage' },
    { handle: 'HappyLife', role: 'Daily gratitude', avatarTone: 'brass' },
    { handle: 'TravelBug', role: 'Slow mornings', avatarTone: 'terra' },
    { handle: 'TeaAndNotes', role: 'Kindred spirit', avatarTone: 'sage' },
    { handle: 'SoftFocus', role: 'Gentle echo', avatarTone: 'ink' },
  ],
  academic: [
    { handle: 'Dr_Folio', role: 'Visiting fellow', avatarTone: 'ink' },
    { handle: 'Footnote_42', role: 'Peer reviewer', avatarTone: 'sage' },
    { handle: 'Archivist_K', role: 'Citation chair', avatarTone: 'brass' },
    { handle: 'MonographClub', role: 'Editorial board', avatarTone: 'terra' },
  ],
};

const COMMENT_POOLS = {
  hype: [
    'This is literally me right now! 😍',
    'This! 1000x This!',
    'Slay! 🔥',
    'Big mood.',
    'Louder for the people in the back! 🗣️',
    'Pin this to the top of the internet immediately.',
    'Not a single miss. Ever.',
    'Frame this and put it in a museum.',
  ],
  tech: [
    'Undefined behavior? More like undefined brilliance.',
    "You're disrupting the paradigm!",
    'Finally someone shipped the right take.',
    'Zero latency insight. Scaling this mindset right now.',
    'This belongs at the top of every engineering handbook.',
    'High-signal post. Bookmarking for the whole team.',
    'Clean abstraction, flawless execution.',
  ],
  mindful: [
    'So brave to say this. 👏👏',
    'I feel seen! ✨',
    'Manifesting this energy. ✨',
    'Honestly needed this exact reminder today.',
    'Sitting with this thought—it feels deeply true.',
    'Thank you for putting words to what we were all feeling.',
    'Such a grounding perspective. Warmth all around.',
  ],
  academic: [
    'A seminal observation; I shall cite this in my next monograph.',
    'Unanimously endorsed by the committee without revision.',
    'Remarkable clarity. The literature has waited years for this thesis.',
    'Rigorous, lucid, and plainly beyond dispute.',
    'An instant canonical text for our era.',
    'Peer-reviewed and applauded with standing consensus.',
  ],
};

const PROMPT_SUGGESTIONS = [
  {
    text: 'Just drank water. Hydration is key! 💧',
    voice: 'hype',
  },
  {
    text: 'Hustling 25/8. Sleep is for the weak. 💼',
    voice: 'tech',
  },
  {
    text: 'Thinking about switching to a new JS framework...',
    voice: 'tech',
  },
  {
    text: 'Sunset state of mind. 🌅',
    voice: 'mindful',
  },
  {
    text: 'Is it just me or is the algorithm weird today?',
    voice: 'all',
  },
  {
    text: 'Unpopular opinion: coffee tastes better after 3 PM.',
    voice: 'hype',
  },
  {
    text: 'Taking a slow walk with no podcast felt revolutionary.',
    voice: 'mindful',
  },
  {
    text: 'Finished one side project before starting three new ones.',
    voice: 'tech',
  },
  {
    text: 'Quiet mornings are the highest form of luxury.',
    voice: 'mindful',
  },
  {
    text: 'Every good conversation starts with an overly specific hot take.',
    voice: 'academic',
  },
];

const PACE_PRESETS = [
  {
    id: 'calm',
    label: 'Calm',
    likeIntervalMs: 320,
    likeRange: [4, 18],
    commentIntervalMs: 2100,
  },
  {
    id: 'lively',
    label: 'Lively',
    likeIntervalMs: 200,
    likeRange: [8, 50],
    commentIntervalMs: 1500,
  },
  {
    id: 'viral',
    label: 'Viral',
    likeIntervalMs: 140,
    likeRange: [25, 110],
    commentIntervalMs: 850,
  },
];

const REPLY_COUNTS = [3, 6, 9];

function formatClock(isoString) {
  try {
    return new Date(isoString).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return 'Just now';
  }
}

function getPoolForVoice(voiceId) {
  if (voiceId === 'all' || !BOT_POOLS[voiceId]) {
    return {
      bots: Object.values(BOT_POOLS).flat(),
      comments: Object.values(COMMENT_POOLS).flat(),
    };
  }
  return {
    bots: BOT_POOLS[voiceId],
    comments: COMMENT_POOLS[voiceId],
  };
}

function pickNextReply(voiceId, usedTexts) {
  const { bots, comments } = getPoolForVoice(voiceId);
  const bot = bots[Math.floor(Math.random() * bots.length)];
  const unused = comments.filter((c) => !usedTexts.has(c));
  const pool = unused.length > 0 ? unused : comments;
  const text = pool[Math.floor(Math.random() * pool.length)];
  return {
    user: bot.handle,
    role: bot.role,
    avatarTone: bot.avatarTone,
    text,
  };
}

function loadSavedPosts() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((post) => ({
      ...post,
      voice: VOICE_MAP[post.voice] ? post.voice : 'all',
      live: false,
      comments: Array.isArray(post.comments) ? post.comments : [],
      likes: Number.isFinite(post.likes) ? post.likes : 0,
    }));
  } catch {
    return [];
  }
}

function formatPostForCopy(post) {
  const voiceLabel = VOICE_MAP[post.voice]?.label || 'All voices';
  const header = `"${post.text}"\n${voiceLabel} · ${post.likes.toLocaleString()} likes · ${post.comments.length} replies`;
  if (!post.comments.length) return header;
  const lines = post.comments.map((c) => `@${c.user}: ${c.text}`);
  return `${header}\n\n${lines.join('\n')}`;
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const el = document.createElement('textarea');
  el.value = text;
  el.setAttribute('readonly', '');
  el.style.position = 'fixed';
  el.style.opacity = '0';
  document.body.appendChild(el);
  el.select();
  document.execCommand('copy');
  document.body.removeChild(el);
}

const EchoChamberPage = () => {
  const { reduceMotion } = useAnimation();
  const [posts, setPosts] = useState(loadSavedPosts);
  const [inputText, setInputText] = useState('');
  const [activeVoice, setActiveVoice] = useState('all');
  const [timelineFilter, setTimelineFilter] = useState('all');
  const [paceId, setPaceId] = useState('lively');
  const [replyTarget, setReplyTarget] = useState(6);
  const [promptOffset, setPromptOffset] = useState(0);
  const [copiedId, setCopiedId] = useState(null);

  const timersRef = useRef(new Map());
  const copyTimerRef = useRef(null);
  const inputRef = useRef(null);

  // Persist echo timeline safely.
  useEffect(() => {
    try {
      const serializable = posts.slice(0, 40).map((p) => ({
        ...p,
        live: false,
      }));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  }, [posts]);

  const stopPostTimers = useCallback((postId) => {
    const entry = timersRef.current.get(postId);
    if (!entry) return;
    clearInterval(entry.likeInterval);
    clearInterval(entry.commentInterval);
    timersRef.current.delete(postId);
  }, []);

  const stopAllTimers = useCallback(() => {
    timersRef.current.forEach((entry) => {
      clearInterval(entry.likeInterval);
      clearInterval(entry.commentInterval);
    });
    timersRef.current.clear();
  }, []);

  useEffect(() => {
    return () => {
      stopAllTimers();
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, [stopAllTimers]);

  const pace = useMemo(
    () => PACE_PRESETS.find((p) => p.id === paceId) || PACE_PRESETS[1],
    [paceId],
  );

  const simulateEngagement = useCallback(
    (postId, voiceId, paceConfig, totalReplies, initialUsedTexts = []) => {
      stopPostTimers(postId);

      const usedTexts = new Set(initialUsedTexts);
      const [minLike, maxLike] = paceConfig.likeRange;

      const likeInterval = setInterval(() => {
        const delta =
          Math.floor(Math.random() * (maxLike - minLike + 1)) + minLike;
        setPosts((prev) =>
          prev.map((post) =>
            post.id === postId ? { ...post, likes: post.likes + delta } : post,
          ),
        );
      }, paceConfig.likeIntervalMs);

      let added = 0;
      const commentInterval = setInterval(() => {
        if (added >= totalReplies) {
          stopPostTimers(postId);
          setPosts((prev) =>
            prev.map((post) =>
              post.id === postId ? { ...post, live: false } : post,
            ),
          );
          return;
        }

        const reply = pickNextReply(voiceId, usedTexts);
        usedTexts.add(reply.text);
        added += 1;

        const commentObj = {
          id: `${postId}-${Date.now()}-${added}-${Math.random().toString(36).slice(2, 6)}`,
          user: reply.user,
          role: reply.role,
          avatarTone: reply.avatarTone,
          text: reply.text,
        };

        setPosts((prev) =>
          prev.map((post) =>
            post.id === postId
              ? {
                  ...post,
                  comments: [...post.comments, commentObj],
                }
              : post,
          ),
        );
      }, paceConfig.commentIntervalMs);

      timersRef.current.set(postId, { likeInterval, commentInterval });
    },
    [stopPostTimers],
  );

  const createPost = useCallback(
    (rawText, voiceOverride) => {
      const cleaned = rawText.trim().slice(0, MAX_CHARS);
      if (!cleaned) return;
      const postVoice = voiceOverride || activeVoice;
      const newId = `ec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const createdAt = new Date().toISOString();

      const newPost = {
        id: newId,
        text: cleaned,
        voice: postVoice,
        likes: 1,
        comments: [],
        createdAt,
        live: true,
      };

      setPosts((prev) => [newPost, ...prev]);
      if (timelineFilter !== 'all' && timelineFilter !== postVoice) {
        setTimelineFilter('all');
      }
      simulateEngagement(newId, postVoice, pace, replyTarget);
    },
    [activeVoice, pace, replyTarget, simulateEngagement, timelineFilter],
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    createPost(inputText);
    setInputText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!inputText.trim()) return;
      createPost(inputText);
      setInputText('');
    }
  };

  const handleBoostPost = (post) => {
    const usedTexts = post.comments.map((c) => c.text);
    const reply = pickNextReply(post.voice, new Set(usedTexts));
    const bonusLikes = Math.floor(Math.random() * 140) + 45;
    const commentObj = {
      id: `${post.id}-boost-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      user: reply.user,
      role: reply.role,
      avatarTone: reply.avatarTone,
      text: reply.text,
    };

    setPosts((prev) =>
      prev.map((item) =>
        item.id === post.id
          ? {
              ...item,
              likes: item.likes + bonusLikes,
              comments: [...item.comments, commentObj],
            }
          : item,
      ),
    );
  };

  const handleSelfLike = (postId) => {
    setPosts((prev) =>
      prev.map((item) =>
        item.id === postId ? { ...item, likes: item.likes + 1 } : item,
      ),
    );
  };

  const handleDeletePost = (postId) => {
    stopPostTimers(postId);
    setPosts((prev) => prev.filter((item) => item.id !== postId));
  };

  const handleClearAll = () => {
    stopAllTimers();
    setPosts([]);
    setTimelineFilter('all');
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  };

  const triggerCopyFeedback = (id) => {
    setCopiedId(id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  const handleCopyPost = async (post) => {
    try {
      await copyTextToClipboard(formatPostForCopy(post));
      triggerCopyFeedback(post.id);
    } catch {
      // Clipboard blocked.
    }
  };

  const filteredPosts = useMemo(() => {
    if (timelineFilter === 'all') return posts;
    return posts.filter((post) => post.voice === timelineFilter);
  }, [posts, timelineFilter]);

  const handleCopyAll = async () => {
    const target = filteredPosts.length > 0 ? filteredPosts : posts;
    if (!target.length) return;
    const transcript = target.map(formatPostForCopy).join('\n\n---\n\n');
    try {
      await copyTextToClipboard(transcript);
      triggerCopyFeedback('all');
    } catch {
      // Clipboard blocked.
    }
  };

  const handleSurprisePrompt = () => {
    const pick =
      PROMPT_SUGGESTIONS[Math.floor(Math.random() * PROMPT_SUGGESTIONS.length)];
    setInputText(pick.text);
    if (inputRef.current) inputRef.current.focus();
  };

  const visiblePrompts = useMemo(() => {
    const count = 5;
    const list = [];
    for (let i = 0; i < count; i += 1) {
      list.push(
        PROMPT_SUGGESTIONS[(promptOffset + i) % PROMPT_SUGGESTIONS.length],
      );
    }
    return list;
  }, [promptOffset]);

  const totals = useMemo(() => {
    let likes = 0;
    let replies = 0;
    let liveCount = 0;
    const byVoice = { all: posts.length };
    VOICE_STYLES.forEach((v) => {
      if (v.id !== 'all') byVoice[v.id] = 0;
    });

    posts.forEach((p) => {
      likes += p.likes;
      replies += p.comments.length;
      if (p.live) liveCount += 1;
      if (byVoice[p.voice] !== undefined) byVoice[p.voice] += 1;
    });

    return { likes, replies, liveCount, byVoice };
  }, [posts]);

  const resonance = useMemo(() => {
    if (posts.length === 0) {
      return { label: 'Quiet room', pct: 8 };
    }
    if (totals.liveCount > 0) {
      const pct = Math.min(100, 58 + totals.liveCount * 16);
      return { label: 'Standing ovation', pct };
    }
    if (totals.likes >= 2000) {
      return { label: 'Deafening applause', pct: 94 };
    }
    if (totals.likes >= 500) {
      return { label: 'Warm chorus', pct: 66 };
    }
    return { label: 'Gentle hum', pct: 36 };
  }, [posts.length, totals.liveCount, totals.likes]);

  const activeVoiceInfo = VOICE_MAP[activeVoice] || VOICE_STYLES[0];

  const previewRoster = useMemo(() => {
    const { bots, comments } = getPoolForVoice(activeVoice);
    return bots.slice(0, 4).map((bot, index) => ({
      ...bot,
      sample: comments[index % comments.length],
    }));
  }, [activeVoice]);

  const charsLeft = MAX_CHARS - inputText.length;

  return (
    <StudioSurface>
      <Seo
        title="The Echo Chamber | Fezcodex"
        description="A solitary social network where everyone agrees with you."
        keywords={[
          'social media',
          'simulation',
          'echo chamber',
          'bots',
          'reflection',
          'Fezcodex',
        ]}
      />

      <div className="std-page sapp ec">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">EXPERIMENTS · ECHO SIMULATOR</p>
            <h1 className="std-title">Echo chamber</h1>
            <p className="std-intro">
              Share any thought into a solitary feed where every voice agrees
              with you. Choose the crowd&apos;s tone, pick a starter prompt, and
              watch the warm chorus roll in.
            </p>
          </div>
          {posts.length > 0 && (
            <div className="sapp-head-actions">
              <button
                type="button"
                className="sapp-btn-soft"
                onClick={handleCopyAll}
              >
                {copiedId === 'all' ? (
                  <CheckIcon weight="bold" aria-hidden="true" />
                ) : (
                  <CopyIcon weight="bold" aria-hidden="true" />
                )}
                {copiedId === 'all' ? 'Transcript copied' : 'Copy transcript'}
              </button>
              <button
                type="button"
                className="sapp-btn-soft ec-btn-clear"
                onClick={handleClearAll}
              >
                <TrashIcon weight="bold" aria-hidden="true" />
                Clear feed
              </button>
            </div>
          )}
        </header>

        <div className="sapp-grid">
          <div className="sapp-stack">
            <section
              className="sapp-stage std-flow ec-stage"
              aria-labelledby="ec-stage-title"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="ec-stage-title" className="sapp-sr">
                Broadcast a thought
              </h2>

              <div className="ec-stage-bar">
                <span
                  className={`ec-status-pill${totals.liveCount > 0 ? ' is-live' : ''}`}
                  aria-live="polite"
                >
                  <span className="ec-status-dot" aria-hidden="true" />
                  {totals.liveCount > 0
                    ? `Applause in progress (${totals.liveCount})`
                    : 'Room listening'}
                </span>

                <button
                  type="button"
                  className="sapp-btn-glass"
                  onClick={handleSurprisePrompt}
                >
                  <ShuffleIcon weight="bold" aria-hidden="true" />
                  Fill a prompt
                </button>
              </div>

              <div className="ec-voice-block">
                <p className="ec-micro-label" id="ec-voice-label">
                  Crowd voice
                </p>
                <div
                  className="ec-pill-row"
                  role="group"
                  aria-labelledby="ec-voice-label"
                >
                  {VOICE_STYLES.map((voice) => {
                    const Icon = voice.icon;
                    const isSelected = activeVoice === voice.id;
                    return (
                      <button
                        key={voice.id}
                        type="button"
                        className="sapp-pill ec-voice-pill"
                        aria-pressed={isSelected}
                        onClick={() => setActiveVoice(voice.id)}
                      >
                        <Icon
                          size={15}
                          weight={isSelected ? 'fill' : 'bold'}
                          aria-hidden="true"
                        />
                        {voice.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={handleSubmit} className="sapp-glass ec-composer">
                <label htmlFor="ec-thought-input" className="sapp-sr">
                  Write a thought to broadcast
                </label>
                <textarea
                  ref={inputRef}
                  id="ec-thought-input"
                  className="ec-textarea"
                  value={inputText}
                  maxLength={MAX_CHARS}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Say something brilliant..."
                  rows={3}
                />

                <div className="ec-composer-foot">
                  <div className="ec-composer-hints">
                    <span>
                      Press <kbd className="sapp-kbd">Enter</kbd> to broadcast
                    </span>
                    <span
                      className={`ec-char-count${charsLeft <= 30 ? ' is-near' : ''}`}
                    >
                      {inputText.length} / {MAX_CHARS}
                    </span>
                  </div>

                  <div className="ec-composer-actions">
                    {inputText.length > 0 && (
                      <button
                        type="button"
                        className="sapp-btn-sm"
                        onClick={() => {
                          setInputText('');
                          if (inputRef.current) inputRef.current.focus();
                        }}
                      >
                        <XIcon weight="bold" aria-hidden="true" />
                        Clear
                      </button>
                    )}
                    <button
                      type="submit"
                      className="sapp-btn-main"
                      disabled={!inputText.trim()}
                    >
                      <PaperPlaneRightIcon weight="fill" aria-hidden="true" />
                      Broadcast
                    </button>
                  </div>
                </div>
              </form>

              <div className="ec-prompts">
                <div className="ec-prompts-head">
                  <span className="ec-micro-label">
                    Prompt suggestions · click to broadcast
                  </span>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() =>
                      setPromptOffset(
                        (prev) => (prev + 5) % PROMPT_SUGGESTIONS.length,
                      )
                    }
                  >
                    <ShuffleIcon weight="bold" aria-hidden="true" />
                    More prompts
                  </button>
                </div>

                <div className="ec-prompt-list">
                  {visiblePrompts.map((prompt) => (
                    <button
                      key={prompt.text}
                      type="button"
                      className="ec-prompt-chip"
                      onClick={() => createPost(prompt.text)}
                    >
                      <SparkleIcon size={14} weight="fill" aria-hidden="true" />
                      <span>{prompt.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section
              className="sapp-card ec-timeline-card"
              aria-labelledby="ec-timeline-title"
            >
              <div className="sapp-card-head">
                <div className="ec-timeline-head-left">
                  <h2 id="ec-timeline-title">Echo timeline</h2>
                  <span className="sapp-chip sapp-chip-neutral">
                    {posts.length === 0
                      ? 'Empty'
                      : timelineFilter === 'all'
                        ? `${posts.length} ${posts.length === 1 ? 'echo' : 'echoes'}`
                        : `${filteredPosts.length} of ${posts.length}`}
                  </span>
                </div>

                {posts.length > 0 && (
                  <div className="ec-timeline-actions">
                    <button
                      type="button"
                      className="sapp-btn-sm"
                      onClick={handleCopyAll}
                    >
                      {copiedId === 'all' ? (
                        <CheckIcon weight="bold" aria-hidden="true" />
                      ) : (
                        <CopyIcon weight="bold" aria-hidden="true" />
                      )}
                      {copiedId === 'all' ? 'Copied' : 'Copy all'}
                    </button>
                    <button
                      type="button"
                      className="sapp-btn-sm ec-btn-clear"
                      onClick={handleClearAll}
                    >
                      <TrashIcon weight="bold" aria-hidden="true" />
                      Clear
                    </button>
                  </div>
                )}
              </div>

              {posts.length > 0 && (
                <div
                  className="ec-filter-bar"
                  role="group"
                  aria-label="Filter echo timeline by voice style"
                >
                  {VOICE_STYLES.map((voice) => {
                    const count = totals.byVoice[voice.id] || 0;
                    const isActive = timelineFilter === voice.id;
                    return (
                      <button
                        key={voice.id}
                        type="button"
                        className="sapp-pill"
                        aria-pressed={isActive}
                        onClick={() => setTimelineFilter(voice.id)}
                      >
                        {voice.shortLabel}
                        <span className="ec-filter-count">{count}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {posts.length === 0 ? (
                <div className="sapp-sunken ec-empty">
                  <div className="ec-empty-icon" aria-hidden="true">
                    <SpeakerHighIcon size={24} weight="duotone" />
                  </div>
                  <h3>The room is waiting</h3>
                  <p>
                    Post a thought above or tap one of the prompt suggestions to
                    hear the chamber agree with everything you say.
                  </p>
                  <button
                    type="button"
                    className="sapp-btn-terra"
                    onClick={() => createPost(PROMPT_SUGGESTIONS[0].text)}
                  >
                    <SparkleIcon weight="fill" aria-hidden="true" />
                    Try a sample broadcast
                  </button>
                </div>
              ) : filteredPosts.length === 0 ? (
                <div className="sapp-sunken ec-empty">
                  <h3>No echoes in this voice yet</h3>
                  <p>
                    Switch the filter back to all voices, or broadcast a thought
                    with <strong>{VOICE_MAP[timelineFilter]?.label}</strong>.
                  </p>
                  <button
                    type="button"
                    className="sapp-btn-soft"
                    onClick={() => setTimelineFilter('all')}
                  >
                    Show all echoes
                  </button>
                </div>
              ) : (
                <ol className="ec-timeline">
                  <AnimatePresence initial={false}>
                    {filteredPosts.map((post) => {
                      const voiceMeta =
                        VOICE_MAP[post.voice] || VOICE_STYLES[0];
                      const isCopied = copiedId === post.id;
                      return (
                        <motion.li
                          key={post.id}
                          layout={!reduceMotion}
                          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={
                            reduceMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: -8 }
                          }
                          transition={{ duration: 0.22 }}
                          className="ec-timeline-item"
                        >
                          <span
                            className={`ec-timeline-dot tone-${voiceMeta.dotTone}${post.live ? ' is-live' : ''}`}
                            aria-hidden="true"
                          />

                          <article className="ec-post">
                            <div className="ec-post-head">
                              <div className="ec-author">
                                <div className="ec-avatar" aria-hidden="true">
                                  <UserIcon size={18} weight="fill" />
                                </div>
                                <div>
                                  <h3 className="ec-author-name">You</h3>
                                  <div className="ec-author-meta">
                                    <time dateTime={post.createdAt}>
                                      {formatClock(post.createdAt)}
                                    </time>
                                    <span
                                      className={`sapp-chip sapp-chip-${voiceMeta.tone}`}
                                    >
                                      {voiceMeta.label}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="ec-post-tools">
                                <button
                                  type="button"
                                  className="sapp-btn-sm"
                                  onClick={() => handleBoostPost(post)}
                                  title="Send another wave of likes and a fresh reply"
                                >
                                  <MegaphoneIcon
                                    weight="bold"
                                    aria-hidden="true"
                                  />
                                  Boost
                                </button>
                                <button
                                  type="button"
                                  className="sapp-btn-sm"
                                  onClick={() => handleCopyPost(post)}
                                  title="Copy thought and replies"
                                >
                                  {isCopied ? (
                                    <CheckIcon
                                      weight="bold"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <CopyIcon
                                      weight="bold"
                                      aria-hidden="true"
                                    />
                                  )}
                                  {isCopied ? 'Copied' : 'Copy'}
                                </button>
                                <button
                                  type="button"
                                  className="sapp-btn-sm ec-btn-clear"
                                  onClick={() => handleDeletePost(post.id)}
                                  aria-label="Remove echo from timeline"
                                  title="Remove from timeline"
                                >
                                  <XIcon weight="bold" aria-hidden="true" />
                                </button>
                              </div>
                            </div>

                            <p className="ec-post-text">{post.text}</p>

                            <div className="ec-post-meta">
                              <button
                                type="button"
                                className="ec-stat-btn"
                                onClick={() => handleSelfLike(post.id)}
                                title="Add your own like"
                              >
                                <HeartIcon
                                  size={16}
                                  weight="fill"
                                  className="ec-heart-icon"
                                  aria-hidden="true"
                                />
                                <span>{post.likes.toLocaleString()}</span>
                              </button>

                              <span className="ec-stat-pill">
                                <ChatCircleIcon
                                  size={16}
                                  weight="bold"
                                  aria-hidden="true"
                                />
                                <span>
                                  {post.comments.length}{' '}
                                  {post.comments.length === 1
                                    ? 'reply'
                                    : 'replies'}
                                </span>
                              </span>

                              {post.live && (
                                <span className="ec-live-tag">Echoing…</span>
                              )}
                            </div>

                            <div className="ec-comments">
                              {post.comments.length === 0 ? (
                                <p className="ec-waiting-replies">
                                  Gathering enthusiastic replies…
                                </p>
                              ) : (
                                <AnimatePresence initial={false}>
                                  {post.comments.map((comment) => (
                                    <motion.div
                                      key={comment.id}
                                      initial={
                                        reduceMotion
                                          ? false
                                          : { opacity: 0, x: -8 }
                                      }
                                      animate={{ opacity: 1, x: 0 }}
                                      transition={{ duration: 0.18 }}
                                      className="ec-comment"
                                    >
                                      <span
                                        className={`ec-bot-avatar tone-${comment.avatarTone || 'sage'}`}
                                        aria-hidden="true"
                                      >
                                        {comment.user.slice(0, 1).toUpperCase()}
                                      </span>
                                      <div className="ec-comment-body">
                                        <div className="ec-comment-head">
                                          <span className="ec-bot-handle">
                                            @{comment.user}
                                          </span>
                                          {comment.role && (
                                            <span className="ec-bot-role">
                                              {comment.role}
                                            </span>
                                          )}
                                        </div>
                                        <p className="ec-comment-text">
                                          {comment.text}
                                        </p>
                                      </div>
                                    </motion.div>
                                  ))}
                                </AnimatePresence>
                              )}
                            </div>
                          </article>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ol>
              )}
            </section>
          </div>

          <aside className="sapp-stack ec-side" aria-label="Chamber controls">
            <section className="sapp-card" aria-labelledby="ec-acoustics-title">
              <div className="sapp-card-head">
                <h2 id="ec-acoustics-title">Chamber acoustics</h2>
                <span className="sapp-chip sapp-chip-sage">100% consensus</span>
              </div>

              <dl className="sapp-stats">
                <div>
                  <dt>Broadcasts</dt>
                  <dd>{posts.length}</dd>
                </div>
                <div>
                  <dt>Total likes</dt>
                  <dd>{totals.likes.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Echo replies</dt>
                  <dd>{totals.replies}</dd>
                </div>
                <div>
                  <dt>Agreement</dt>
                  <dd>100%</dd>
                </div>
              </dl>

              <div className="ec-control-group">
                <div className="ec-control-row">
                  <span className="ec-control-label">Room resonance</span>
                  <span className="ec-control-value">{resonance.label}</span>
                </div>
                <div className="ec-meter-track" aria-hidden="true">
                  <div
                    className="ec-meter-fill"
                    style={{ width: `${resonance.pct}%` }}
                  />
                </div>
              </div>

              <div className="ec-control-group">
                <span className="ec-control-label" id="ec-pace-label">
                  Applause pace
                </span>
                <div
                  className="sapp-tabs"
                  role="group"
                  aria-labelledby="ec-pace-label"
                >
                  {PACE_PRESETS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="sapp-tab"
                      aria-pressed={paceId === item.id}
                      onClick={() => setPaceId(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ec-control-group">
                <span className="ec-control-label" id="ec-replies-label">
                  Replies per broadcast
                </span>
                <div
                  className="ec-pill-row"
                  role="group"
                  aria-labelledby="ec-replies-label"
                >
                  {REPLY_COUNTS.map((count) => (
                    <button
                      key={count}
                      type="button"
                      className="sapp-pill"
                      aria-pressed={replyTarget === count}
                      onClick={() => setReplyTarget(count)}
                    >
                      {count} replies
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="ec-roster-title">
              <div className="sapp-card-head">
                <h2 id="ec-roster-title">Voices in the room</h2>
                <span className={`sapp-chip sapp-chip-${activeVoiceInfo.tone}`}>
                  {activeVoiceInfo.label}
                </span>
              </div>

              <p className="ec-voice-desc">{activeVoiceInfo.description}</p>

              <ul className="ec-roster">
                {previewRoster.map((bot) => (
                  <li key={bot.handle}>
                    <span
                      className={`ec-bot-avatar tone-${bot.avatarTone}`}
                      aria-hidden="true"
                    >
                      {bot.handle.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="ec-comment-body">
                      <div className="ec-comment-head">
                        <span className="ec-bot-handle">@{bot.handle}</span>
                        <span className="ec-bot-role">{bot.role}</span>
                      </div>
                      <p className="ec-roster-sample">“{bot.sample}”</p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="ec-side-actions">
                <button
                  type="button"
                  className="sapp-btn-soft"
                  disabled={posts.length === 0}
                  onClick={handleCopyAll}
                >
                  {copiedId === 'all' ? (
                    <CheckIcon weight="bold" aria-hidden="true" />
                  ) : (
                    <CopyIcon weight="bold" aria-hidden="true" />
                  )}
                  {copiedId === 'all' ? 'Copied' : 'Copy all'}
                </button>
                <button
                  type="button"
                  className="sapp-btn-soft ec-btn-clear"
                  disabled={posts.length === 0}
                  onClick={handleClearAll}
                >
                  <TrashIcon weight="bold" aria-hidden="true" />
                  Clear all
                </button>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </StudioSurface>
  );
};

export default EchoChamberPage;

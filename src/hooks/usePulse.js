// Visit count and emoji reactions for a blog post, from fezcodex-pulse
// (https://pulse.fezcode.studio). Every theme's post footer uses this hook and
// draws the result its own way.
//
// The hook counts one visit when the post opens (the server ignores repeats
// from the same reader on the same day) and lets the reader turn reactions
// on and off. If the service can't be reached, status becomes 'off' and the
// footer should render nothing.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';

// VITE_PULSE_URL points development at a local server
// (PULSE_ORIGINS=http://localhost:5190 go run . serve in fezcodex-pulse).
export const PULSE_URL =
  import.meta.env.VITE_PULSE_URL || 'https://pulse.fezcode.studio';

// The handpicked set, in display order. Ids match the server's.
export const REACTIONS = [
  { id: 'like', emoji: '👍', label: 'Like' },
  { id: 'love', emoji: '❤️', label: 'Love' },
  { id: 'laugh', emoji: '😂', label: 'Funny' },
  { id: 'mindblown', emoji: '🤯', label: 'Mind-blown' },
  { id: 'think', emoji: '🤔', label: 'Made me think' },
  { id: 'sad', emoji: '😢', label: 'Sad' },
];

const TIMEOUT_MS = 6000;

// The post's id on the server: "slug", or "series/episode" for an episode.
export function pulsePostId(slug, seriesSlug) {
  if (!slug) return null;
  return seriesSlug ? `${seriesSlug}/${slug}` : slug;
}

// 1,284 · 12.4k · 1.2M
export function formatCount(n) {
  const v = Number(n) || 0;
  if (v < 10000) return v.toLocaleString('en-US');
  if (v < 1000000) return `${(v / 1000).toFixed(v < 100000 ? 1 : 0).replace(/\.0$/, '')}k`;
  return `${(v / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
}

const mineKey = (postId) => `pulse:mine:${postId}`;

// The reader's own reactions are also kept in the browser: the server
// forgets readers every day, but the page should still show what you picked.
function readMine(postId) {
  try {
    const raw = window.localStorage.getItem(mineKey(postId));
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((id) => REACTIONS.some((r) => r.id === id)) : [];
  } catch {
    return [];
  }
}

function writeMine(postId, mine) {
  try {
    if (mine.length) window.localStorage.setItem(mineKey(postId), JSON.stringify(mine));
    else window.localStorage.removeItem(mineKey(postId));
  } catch {
    /* private mode or full storage: the page still works */
  }
}

async function call(path, params, signal) {
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${PULSE_URL}${path}?${query}`, {
    method: 'POST',
    mode: 'cors',
    credentials: 'omit',
    cache: 'no-store',
    signal,
  });
  if (!res.ok) {
    const err = new Error(`pulse ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

function withTimeout(signal) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  signal?.addEventListener('abort', () => ctrl.abort(), { once: true });
  return { signal: ctrl.signal, done: () => clearTimeout(timer) };
}

const emptyCounts = () => Object.fromEntries(REACTIONS.map((r) => [r.id, 0]));

export default function usePulse(postId) {
  const [state, setState] = useState({
    status: 'loading', // 'loading' | 'ready' | 'off'
    visits: 0,
    reactions: emptyCounts(),
    mine: [],
  });
  const [pending, setPending] = useState({}); // reaction id -> true while saving
  const pendingRef = useRef({});

  useEffect(() => {
    if (!postId || typeof window === 'undefined') {
      setState((s) => ({ ...s, status: 'off' }));
      return undefined;
    }
    const outer = new AbortController();
    const t = withTimeout(outer.signal);
    setState({ status: 'loading', visits: 0, reactions: emptyCounts(), mine: readMine(postId) });
    call('/v1/visit', { post: postId }, t.signal)
      .then((data) => {
        // Server memory (today) and browser memory (any day) together.
        const mine = [...new Set([...(data.mine || []), ...readMine(postId)])];
        writeMine(postId, mine);
        setState({
          status: 'ready',
          visits: data.visits || 0,
          reactions: { ...emptyCounts(), ...(data.reactions || {}) },
          mine,
        });
      })
      .catch(() => {
        if (!outer.signal.aborted) setState((s) => ({ ...s, status: 'off' }));
      })
      .finally(t.done);
    return () => outer.abort();
  }, [postId]);

  const toggle = useCallback(
    (id) => {
      if (!postId || state.status !== 'ready' || pendingRef.current[id]) return;
      if (!REACTIONS.some((r) => r.id === id)) return;
      const on = !state.mine.includes(id);
      const before = state;

      // Show the change at once; the server's answer corrects it.
      const optimistic = {
        ...state,
        mine: on ? [...state.mine, id] : state.mine.filter((m) => m !== id),
        reactions: {
          ...state.reactions,
          [id]: Math.max(0, (state.reactions[id] || 0) + (on ? 1 : -1)),
        },
      };
      setState(optimistic);
      writeMine(postId, optimistic.mine);
      pendingRef.current[id] = true;
      setPending({ ...pendingRef.current });

      const t = withTimeout();
      call('/v1/react', { post: postId, r: id, on: on ? '1' : '0' }, t.signal)
        .then((data) => {
          setState((s) => ({
            ...s,
            visits: data.visits ?? s.visits,
            reactions: { ...emptyCounts(), ...(data.reactions || {}) },
            // Keep what the reader chose; the server may have forgotten
            // yesterday's picks, which is fine.
            mine: s.mine,
          }));
        })
        .catch(() => {
          setState(before);
          writeMine(postId, before.mine);
        })
        .finally(() => {
          t.done();
          delete pendingRef.current[id];
          setPending({ ...pendingRef.current });
        });
    },
    [postId, state],
  );

  return { ...state, pending, toggle };
}

// For post pages: reads the post from the route (/blog/:slug or
// /blog/series/:seriesSlug/:episodeSlug), so footers need no props.
export function usePulseFromRoute() {
  const { slug, seriesSlug, episodeSlug } = useParams();
  const id = episodeSlug ? pulsePostId(episodeSlug, seriesSlug) : pulsePostId(slug);
  return usePulse(id);
}

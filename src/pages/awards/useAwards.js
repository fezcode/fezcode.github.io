import { useEffect, useState } from 'react';
import { useAnimation } from '../../context/AnimationContext';
import { loadAwards } from './awardsData';

export function useAwards() {
  const [state, setState] = useState({ awards: null, error: false });
  useEffect(() => {
    const controller = new AbortController();
    loadAwards(controller.signal)
      .then((awards) => setState({ awards, error: false }))
      .catch((error) => {
        if (error.name === 'AbortError') return;
        console.error('Could not load the awards:', error);
        setState({ awards: null, error: true });
      });
    return () => controller.abort();
  }, []);
  return state;
}

/** True when either the site setting or the system asks for less motion. */
export function useStill() {
  const { reduceMotion } = useAnimation();
  const [system] = useState(
    () =>
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  );
  return reduceMotion || system;
}

/** Keeps the address on the category being looked at, so Back returns to it. */
export function rememberCategory(id) {
  const hash = id ? `#${id}` : '';
  if (window.location.hash === hash) return;
  window.history.replaceState(
    window.history.state,
    '',
    window.location.pathname + window.location.search + hash,
  );
}

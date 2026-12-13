import React, { useEffect, useReducer, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  BackspaceIcon,
  DownloadSimpleIcon,
  GameControllerIcon,
  GithubLogoIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import { useAnimation } from '../../context/AnimationContext';
import {
  useAppConfig,
  useThemeFonts,
  AppLoading,
  AppMissing,
  AppSeo,
} from './app-shell';
import '../../styles/project-showcases/XboardShowcase.css';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Unbounded:wght@600;700;800;900&family=Rubik:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap';

const MAX_TEXT = 140;
const MAX_SYMBOLS = 6;
/* Timings taken from the app: 225 ms is its dash tone, 0.75 s its auto-commit. */
const DASH_MS = 225;
const COMMIT_MS = 750;
const MODE_IDS = ['keyboard', 'dial', 'morse'];

/* ---------- Keyboard model: a 10-column grid ---------- */
const CHAR_ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl;', 'zxcvbnm,./'];
const KEYS = [
  ...CHAR_ROWS.flatMap((row, rowIndex) =>
    row.split('').map((char, col) => ({
      id: `char-${char}`,
      kind: 'char',
      char,
      row: rowIndex,
      col,
      span: 1,
    })),
  ),
  { id: 'caps', kind: 'caps', row: 4, col: 0, span: 2 },
  { id: 'space', kind: 'space', row: 4, col: 2, span: 5 },
  { id: 'back', kind: 'back', row: 4, col: 7, span: 3 },
];
const ARROWS = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};
const SPOKEN = {
  ';': 'semicolon',
  ',': 'comma',
  '.': 'period',
  '/': 'slash',
  "'": 'apostrophe',
  '!': 'exclamation mark',
  '?': 'question mark',
  '-': 'hyphen',
};
const speak = (char) => SPOKEN[char] || char;

function moveSel(index, dir) {
  const key = KEYS[index];
  if (dir === 'left' || dir === 'right') {
    const nextIndex = index + (dir === 'left' ? -1 : 1);
    const next = KEYS[nextIndex];
    return next && next.row === key.row ? nextIndex : index;
  }
  const row = key.row + (dir === 'up' ? -1 : 1);
  const centre = key.col + (key.span - 1) / 2;
  const target = KEYS.findIndex(
    (item) =>
      item.row === row && centre >= item.col && centre < item.col + item.span,
  );
  return target === -1 ? index : target;
}

/* ---------- Dial model: the app's eight groups, clockwise from the top ---------- */
const GROUPS = ['abcd', 'efgh', 'ijkl', 'mnop', 'qrst', 'uvwx', 'yz.,', "!?'-"];
const SLOT_NAMES = ['Up', 'Right', 'Down', 'Left'];
const SLOT_BY_KEY = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };
const polar = (degrees, radius) => {
  const angle = (degrees * Math.PI) / 180;
  return {
    '--xb-x': `${(50 + radius * Math.sin(angle)).toFixed(2)}%`,
    '--xb-y': `${(50 - radius * Math.cos(angle)).toFixed(2)}%`,
  };
};
const GROUP_SPOTS = GROUPS.map((_, index) => polar(index * 45, 37));
const SLOT_SPOTS = SLOT_NAMES.map((_, index) => polar(index * 90, 32));

/* ---------- Morse model ---------- */
const CODES = {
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
};
const CODE_LIST = [
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  ...'1234567890'.split(''),
].map((char) => [char, CODES[char]]);
const DECODE = Object.fromEntries(
  CODE_LIST.map(([char, code]) => [code, char]),
);

/* ---------- One reducer drives all three demos and the output line ---------- */
const INITIAL = {
  mode: 'keyboard',
  text: '',
  sel: KEYS.findIndex((key) => key.char === 'g'),
  caps: false,
  group: 0,
  slot: 0,
  morse: '',
};

const insertText = (state, value) =>
  state.text.length + value.length > MAX_TEXT
    ? state
    : { ...state, text: state.text + value };

const deleteChar = (state) =>
  state.text ? { ...state, text: state.text.slice(0, -1) } : state;

function pressKey(state, key) {
  if (key.kind === 'caps') return { ...state, caps: !state.caps };
  if (key.kind === 'space') return insertText(state, ' ');
  if (key.kind === 'back') return deleteChar(state);
  return insertText(state, state.caps ? key.char.toUpperCase() : key.char);
}

function reducer(state, action) {
  switch (action.type) {
    case 'mode':
      return state.mode === action.mode
        ? state
        : { ...state, mode: action.mode, morse: '' };
    case 'cycle': {
      const index = MODE_IDS.indexOf(state.mode);
      const next =
        MODE_IDS[(index + action.step + MODE_IDS.length) % MODE_IDS.length];
      return { ...state, mode: next, morse: '' };
    }
    case 'move':
      return state.mode === 'keyboard'
        ? { ...state, sel: moveSel(state.sel, action.dir) }
        : state;
    case 'select':
      return { ...state, sel: action.index };
    case 'press': {
      if (state.mode !== 'keyboard') return state;
      const index = action.index ?? state.sel;
      return pressKey({ ...state, sel: index }, KEYS[index]);
    }
    case 'insert':
      return insertText(state, action.text);
    case 'back':
      return state.morse ? { ...state, morse: '' } : deleteChar(state);
    case 'clear':
      return { ...state, text: '', morse: '' };
    case 'group':
      return { ...state, group: action.group };
    case 'flick':
      return insertText(
        { ...state, slot: action.slot },
        GROUPS[state.group][action.slot],
      );
    case 'symbol':
      return state.morse.length >= MAX_SYMBOLS
        ? state
        : { ...state, morse: state.morse + action.symbol };
    case 'commit': {
      if (!state.morse) return state;
      const char = DECODE[state.morse];
      const cleared = { ...state, morse: '' };
      return char ? insertText(cleared, char) : cleared;
    }
    default:
      return state;
  }
}

const hasModifier = (event) => event.altKey || event.ctrlKey || event.metaKey;
/* Space activates a button on keyup; the demos type on keydown instead. */
const swallowSpace = (event) => {
  if (event.key === ' ') event.preventDefault();
};

/* Standard-mapping gamepad buttons, named as the app's table names them. */
const PAD_ACTIONS = {
  0: { type: 'press' },
  1: { type: 'back' },
  2: { type: 'insert', text: ' ' },
  4: { type: 'cycle', step: -1 },
  5: { type: 'cycle', step: 1 },
  12: { type: 'move', dir: 'up' },
  13: { type: 'move', dir: 'down' },
  14: { type: 'move', dir: 'left' },
  15: { type: 'move', dir: 'right' },
};

function findPad() {
  try {
    const pads = navigator.getGamepads();
    return (
      Array.from(pads || []).find(
        (pad) => pad && pad.connected && pad.mapping === 'standard',
      ) || null
    );
  } catch {
    return null;
  }
}

/** Optional: let a connected controller drive the demo. Fails silently. */
function useGamepad(dispatch) {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof navigator === 'undefined' ||
      typeof navigator.getGamepads !== 'function'
    ) {
      return undefined;
    }
    let frame = 0;
    let running = false;
    let previous = {};

    const tick = () => {
      const pad = findPad();
      if (!pad) {
        running = false;
        previous = {};
        setConnected(false);
        return;
      }
      Object.keys(PAD_ACTIONS).forEach((index) => {
        const pressed = Boolean(pad.buttons[index]?.pressed);
        if (pressed && !previous[index]) dispatch(PAD_ACTIONS[index]);
        previous[index] = pressed;
      });
      frame = window.requestAnimationFrame(tick);
    };
    const start = () => {
      if (running || !findPad()) return;
      running = true;
      setConnected(true);
      frame = window.requestAnimationFrame(tick);
    };

    window.addEventListener('gamepadconnected', start);
    frame = window.requestAnimationFrame(start);
    return () => {
      window.removeEventListener('gamepadconnected', start);
      window.cancelAnimationFrame(frame);
    };
  }, [dispatch]);

  return connected;
}

function ThemeSwitch({ themes, value, onChange, label }) {
  return (
    <div className="xb-themes" role="group" aria-label={label}>
      <span className="xb-themes-label" aria-hidden="true">
        {label}
      </span>
      {themes.map((theme) => (
        <button
          type="button"
          key={theme.id}
          className="xb-theme-btn"
          data-swatch={theme.id}
          aria-pressed={value === theme.id}
          onClick={() => onChange(theme.id)}
        >
          <i aria-hidden="true" />
          {theme.name}
        </button>
      ))}
    </div>
  );
}

function KeyboardDemo({ sel, caps, dispatch }) {
  const keyRefs = useRef([]);

  const onKeyDown = (event) => {
    if (hasModifier(event)) return;
    const dir = ARROWS[event.key];
    if (dir) {
      event.preventDefault();
      const next = moveSel(sel, dir);
      dispatch({ type: 'select', index: next });
      keyRefs.current[next]?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      dispatch({ type: 'press' });
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      dispatch({ type: 'back' });
    }
  };

  return (
    <div
      className="xb-board"
      role="group"
      aria-label="On-screen keyboard. Arrow keys move, Enter or Space types."
      onKeyDown={onKeyDown}
      onKeyUp={swallowSpace}
    >
      {KEYS.map((key, index) => {
        const selected = index === sel;
        let label = caps ? key.char?.toUpperCase() : key.char;
        let aria = key.char ? speak(label) : undefined;
        if (key.kind === 'caps') label = 'Caps';
        if (key.kind === 'space') label = 'Space';
        if (key.kind === 'back') {
          label = <BackspaceIcon size={24} weight="bold" aria-hidden="true" />;
          aria = 'Backspace';
        }
        return (
          <button
            type="button"
            key={key.id}
            ref={(node) => {
              keyRefs.current[index] = node;
            }}
            className={`xb-key xb-key-${key.kind}${selected ? ' xb-key-selected' : ''}`}
            style={{ '--xb-span': key.span }}
            tabIndex={selected ? 0 : -1}
            aria-label={aria}
            aria-pressed={key.kind === 'caps' ? caps : undefined}
            onClick={() => dispatch({ type: 'press', index })}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function DialDemo({ group, slot, dispatch }) {
  const groupRefs = useRef([]);
  const slotRefs = useRef([]);
  const letters = GROUPS[group].split('');

  const onLeftKey = (event) => {
    if (hasModifier(event)) return;
    const dir = ARROWS[event.key];
    if (dir) {
      event.preventDefault();
      const step = dir === 'right' || dir === 'down' ? 1 : -1;
      const next = (group + step + GROUPS.length) % GROUPS.length;
      dispatch({ type: 'group', group: next });
      groupRefs.current[next]?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      slotRefs.current[slot]?.focus();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      dispatch({ type: 'back' });
    }
  };

  const onRightKey = (event) => {
    if (hasModifier(event)) return;
    const flicked = SLOT_BY_KEY[event.key];
    if (flicked !== undefined) {
      event.preventDefault();
      dispatch({ type: 'flick', slot: flicked });
      slotRefs.current[flicked]?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      dispatch({ type: 'flick', slot });
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      dispatch({ type: 'back' });
    }
  };

  return (
    <div className="xb-dials">
      <div className="xb-dial">
        <span className="xb-dial-tag">Left stick</span>
        <div
          className="xb-ring"
          role="group"
          aria-label="Left dial: choose one of eight groups with the arrow keys, Enter moves to the right dial"
          onKeyDown={onLeftKey}
          onKeyUp={swallowSpace}
        >
          {GROUPS.map((item, index) => (
            <button
              type="button"
              key={item}
              ref={(node) => {
                groupRefs.current[index] = node;
              }}
              className="xb-ring-btn xb-ring-group"
              style={GROUP_SPOTS[index]}
              tabIndex={index === group ? 0 : -1}
              aria-pressed={index === group}
              aria-label={`Group ${item.split('').map(speak).join(' ')}`}
              onClick={() => dispatch({ type: 'group', group: index })}
            >
              {item}
            </button>
          ))}
          <span className="xb-hub" aria-hidden="true">
            <small>Group</small>
            {GROUPS[group]}
          </span>
        </div>
        <span className="xb-dial-foot">Select group</span>
      </div>

      <ArrowRightIcon
        className="xb-dial-arrow"
        size={28}
        weight="bold"
        aria-hidden="true"
      />

      <div className="xb-dial">
        <span className="xb-dial-tag">Right stick</span>
        <div
          className="xb-ring"
          role="group"
          aria-label="Right dial: an arrow key flicks that direction and types its character"
          onKeyDown={onRightKey}
          onKeyUp={swallowSpace}
        >
          {letters.map((char, index) => (
            <button
              type="button"
              key={SLOT_NAMES[index]}
              ref={(node) => {
                slotRefs.current[index] = node;
              }}
              className="xb-ring-btn xb-ring-slot"
              style={SLOT_SPOTS[index]}
              tabIndex={index === slot ? 0 : -1}
              aria-label={`Type ${speak(char)} (${SLOT_NAMES[index]})`}
              onClick={() => dispatch({ type: 'flick', slot: index })}
            >
              {char}
              <small aria-hidden="true">{SLOT_NAMES[index]}</small>
            </button>
          ))}
          <span className="xb-hub" aria-hidden="true">
            <small>Flick</small>
            {letters.join(' ')}
          </span>
        </div>
        <span className="xb-dial-foot">Flick to type</span>
      </div>
    </div>
  );
}

function MorseDemo({ morse, dispatch }) {
  const [phase, setPhase] = useState('idle');
  const timers = useRef({ dash: 0, commit: 0, downAt: 0, held: false });

  useEffect(() => {
    const store = timers.current;
    return () => {
      window.clearTimeout(store.dash);
      window.clearTimeout(store.commit);
    };
  }, []);

  const scheduleCommit = () => {
    const store = timers.current;
    window.clearTimeout(store.commit);
    store.commit = window.setTimeout(
      () => dispatch({ type: 'commit' }),
      COMMIT_MS,
    );
  };
  const send = (symbol) => {
    dispatch({ type: 'symbol', symbol });
    scheduleCommit();
  };
  const begin = () => {
    const store = timers.current;
    if (store.held) return;
    store.held = true;
    store.downAt = performance.now();
    window.clearTimeout(store.commit);
    setPhase('dot');
    store.dash = window.setTimeout(() => setPhase('dash'), DASH_MS);
  };
  const end = (cancelled) => {
    const store = timers.current;
    if (!store.held) return;
    store.held = false;
    window.clearTimeout(store.dash);
    setPhase('idle');
    if (cancelled) scheduleCommit();
    else send(performance.now() - store.downAt >= DASH_MS ? '-' : '.');
  };
  const commitNow = () => {
    window.clearTimeout(timers.current.commit);
    dispatch({ type: 'commit' });
  };

  const onKeyDown = (event) => {
    if (hasModifier(event)) return;
    if (event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) begin();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      commitNow();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      window.clearTimeout(timers.current.commit);
      dispatch({ type: 'back' });
    }
  };
  const onKeyUp = (event) => {
    if (event.key !== ' ') return;
    event.preventDefault();
    end(false);
  };
  const onPointerDown = (event) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    begin();
  };

  const decoded = DECODE[morse] || '?';
  const spoken = morse
    ? morse
        .split('')
        .map((symbol) => (symbol === '.' ? 'dot' : 'dash'))
        .join(' ')
    : 'empty';
  const keyLabel = { idle: 'Tap / Hold', dot: 'Dot', dash: 'Dash' }[phase];

  return (
    <div className="xb-morse">
      <div className="xb-morse-top">
        <button
          type="button"
          className={`xb-morse-key xb-morse-${phase}`}
          aria-label="Morse key: short press for a dot, long press for a dash. Space works too, Enter commits."
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          onBlur={() => end(true)}
          onPointerDown={onPointerDown}
          onPointerUp={() => end(false)}
          onPointerCancel={() => end(true)}
          onContextMenu={(event) => event.preventDefault()}
        >
          <span className="xb-morse-key-label">{keyLabel}</span>
          <span className="xb-morse-key-sub" aria-hidden="true">
            . short &nbsp; - long
          </span>
        </button>

        <div className="xb-morse-read">
          <div className="xb-morse-cell">
            <span className="xb-morse-cap">Symbol</span>
            <p className="xb-morse-buffer">
              <span className="xb-sr">Symbol buffer: {spoken}</span>
              <span className="xb-morse-shapes" aria-hidden="true">
                {morse
                  ? morse
                      .split('')
                      .map((symbol, index) => (
                        <i
                          key={`${index}-${symbol}`}
                          className={symbol === '.' ? 'xb-dot' : 'xb-dash'}
                        />
                      ))
                  : ' '}
              </span>
            </p>
          </div>
          <div className="xb-morse-cell xb-morse-decoded">
            <span className="xb-morse-cap">Decoded</span>
            <strong aria-hidden="true">{decoded}</strong>
          </div>
          <div className="xb-morse-pads">
            <button type="button" className="xb-pad" onClick={() => send('.')}>
              Dit ( . )
            </button>
            <button type="button" className="xb-pad" onClick={() => send('-')}>
              Dah ( - )
            </button>
          </div>
        </div>
      </div>

      <ul className="xb-codes" aria-label="Morse alphabet reference">
        {CODE_LIST.map(([char, code]) => (
          <li key={char} className={code === morse ? 'xb-code-hit' : undefined}>
            <b>{char}</b>
            <span>{code}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function XboardProjectPage() {
  const { cfg, project, loading, failed } = useAppConfig();
  useThemeFonts(FONTS, 'xboard-showcase');
  const { reduceMotion } = useAnimation();
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const [themeId, setThemeId] = useState('studio');
  const padConnected = useGamepad(dispatch);
  const tabRefs = useRef([]);

  if (loading) return <AppLoading />;
  if (failed || !cfg)
    return <AppMissing background="#0b0e1e" color="#f4f6ff" />;

  const themes = cfg.themes || [];
  const theme = themes.find((item) => item.id === themeId) || themes[0];
  const listed = (cfg.modes || []).filter((item) => MODE_IDS.includes(item.id));
  const modes = listed.length
    ? listed
    : MODE_IDS.map((id) => ({ id, name: id }));
  const modeIndex = Math.max(
    0,
    modes.findIndex((item) => item.id === state.mode),
  );
  const mode = modes[modeIndex];
  const demo = cfg.demo || {};
  const mapping = cfg.mapping || {};
  const install = cfg.install || {};
  const themesSection = cfg.themesSection || {};

  const onTabKey = (event) => {
    const step =
      event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step || hasModifier(event)) return;
    event.preventDefault();
    const next = (modeIndex + step + modes.length) % modes.length;
    dispatch({ type: 'mode', mode: modes[next].id });
    tabRefs.current[next]?.focus();
  };

  return (
    <div
      className={`xb-root${reduceMotion ? ' xb-motion-off' : ''}`}
      data-theme={theme?.id || 'studio'}
    >
      <AppSeo cfg={cfg} project={project} />

      <header className="xb-top xb-wrap">
        <Link to="/projects" className="xb-back">
          <ArrowLeftIcon size={18} weight="bold" aria-hidden="true" />
          Projects
        </Link>
        <p className="xb-brand">
          {cfg.fullName || cfg.name}
          <span>v{cfg.version}</span>
        </p>
        <ThemeSwitch
          themes={themes}
          value={theme?.id}
          onChange={setThemeId}
          label={themesSection.label || 'Theme'}
        />
      </header>

      <main>
        <section className="xb-hero xb-wrap" aria-labelledby="xb-title">
          <div className="xb-hero-head">
            <ul className="xb-chips" aria-label="Platform and stack">
              {[...(cfg.platforms || []), ...(cfg.stack || [])].map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <h1 id="xb-title">{cfg.tagline}</h1>
            <p className="xb-sub">{cfg.subtitle}</p>
            <div className="xb-actions">
              <a
                className="xb-btn xb-btn-main"
                href={cfg.download}
                target="_blank"
                rel="noreferrer"
              >
                <DownloadSimpleIcon
                  size={22}
                  weight="bold"
                  aria-hidden="true"
                />
                {cfg.cta?.download || 'Download'}
              </a>
              <a
                className="xb-btn xb-btn-ghost"
                href={cfg.repo}
                target="_blank"
                rel="noreferrer"
              >
                <GithubLogoIcon size={22} weight="bold" aria-hidden="true" />
                {cfg.cta?.repo || 'GitHub'}
              </a>
            </div>
            <p className="xb-note">{demo.note}</p>
          </div>

          <div className="xb-console">
            <div className="xb-composer">
              <div className="xb-composer-bar">
                <span className="xb-composer-label">{demo.label}</span>
                <span className="xb-composer-count">
                  {state.text.length} {demo.countLabel}
                </span>
                <button
                  type="button"
                  className="xb-clear"
                  onClick={() => dispatch({ type: 'clear' })}
                >
                  <TrashIcon size={16} weight="bold" aria-hidden="true" />
                  {demo.clear || 'Clear'}
                </button>
              </div>
              <p className="xb-output">
                <span
                  className="xb-output-text"
                  role="status"
                  aria-live="polite"
                  aria-atomic="true"
                  aria-label="Typed output"
                >
                  {state.text}
                </span>
                <span className="xb-caret" aria-hidden="true" />
                {!state.text && (
                  <span className="xb-placeholder" aria-hidden="true">
                    {demo.placeholder}
                  </span>
                )}
              </p>
            </div>

            <div className="xb-tabbar">
              <span className="xb-bumper" aria-hidden="true">
                LB
              </span>
              <div
                className="xb-tabs"
                role="tablist"
                aria-label={demo.tabsLabel || 'Input mode'}
                onKeyDown={onTabKey}
              >
                {modes.map((item, index) => (
                  <button
                    type="button"
                    key={item.id}
                    ref={(node) => {
                      tabRefs.current[index] = node;
                    }}
                    role="tab"
                    id={`xb-tab-${item.id}`}
                    className="xb-tab"
                    aria-selected={item.id === mode.id}
                    aria-controls={
                      item.id === mode.id ? `xb-panel-${item.id}` : undefined
                    }
                    tabIndex={item.id === mode.id ? 0 : -1}
                    onClick={() => dispatch({ type: 'mode', mode: item.id })}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
              <span className="xb-bumper" aria-hidden="true">
                RB
              </span>
            </div>

            <div
              className="xb-stage"
              role="tabpanel"
              id={`xb-panel-${mode.id}`}
              aria-labelledby={`xb-tab-${mode.id}`}
            >
              {mode.id === 'keyboard' && (
                <KeyboardDemo
                  sel={state.sel}
                  caps={state.caps}
                  dispatch={dispatch}
                />
              )}
              {mode.id === 'dial' && (
                <DialDemo
                  group={state.group}
                  slot={state.slot}
                  dispatch={dispatch}
                />
              )}
              {mode.id === 'morse' && (
                <MorseDemo morse={state.morse} dispatch={dispatch} />
              )}

              <div className="xb-mode-notes">
                <div>
                  <h2>{mode.title}</h2>
                  <p>{mode.body}</p>
                </div>
                <dl className="xb-hints">
                  {(mode.hints || []).map((hint) => (
                    <div key={hint.keys}>
                      <dt>{hint.keys}</dt>
                      <dd>{hint.does}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              {padConnected && (
                <p className="xb-pad-on">
                  <GameControllerIcon
                    size={20}
                    weight="fill"
                    aria-hidden="true"
                  />
                  {demo.gamepad}
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="xb-facts xb-wrap" aria-label="xboard in numbers">
          {(cfg.facts || []).map((fact) => (
            <div className="xb-fact" key={fact.label}>
              <strong>{fact.value}</strong>
              <span>{fact.label}</span>
            </div>
          ))}
        </section>

        <section
          className="xb-mapping xb-wrap"
          aria-labelledby="xb-mapping-title"
        >
          <div className="xb-section-head">
            <h2 id="xb-mapping-title">{mapping.title}</h2>
            <p>{mapping.intro}</p>
          </div>
          <div className="xb-mapping-grid">
            <table className="xb-table">
              <caption className="xb-sr">Controller mapping</caption>
              <thead>
                <tr>
                  {(mapping.columns || []).map((column) => (
                    <th scope="col" key={column}>
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(mapping.rows || []).map((row) => (
                  <tr key={row.control}>
                    <th scope="row">{row.control}</th>
                    <td>{row.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {mapping.keyboard && (
              <aside className="xb-shortcuts">
                <h3>{mapping.keyboard.title}</h3>
                <dl>
                  {(mapping.keyboard.items || []).map((item) => (
                    <div key={item.keys}>
                      <dt>{item.keys}</dt>
                      <dd>{item.does}</dd>
                    </div>
                  ))}
                </dl>
                <p>{mapping.keyboard.note}</p>
              </aside>
            )}
          </div>
        </section>

        <section className="xb-looks xb-wrap" aria-labelledby="xb-looks-title">
          <div className="xb-section-head">
            <h2 id="xb-looks-title">{themesSection.title}</h2>
            <p>{themesSection.note}</p>
          </div>
          {theme && (
            <figure className="xb-feature">
              <img src={theme.shot} alt={theme.alt} width="1200" height="900" />
              <figcaption>
                <ThemeSwitch
                  themes={themes}
                  value={theme.id}
                  onChange={setThemeId}
                  label={themesSection.label || 'Theme'}
                />
              </figcaption>
            </figure>
          )}

          <h3 className="xb-shots-title">{cfg.shotsSection?.title}</h3>
          <div className="xb-shots">
            {(cfg.shots || []).map((shot) => (
              <figure key={shot.src}>
                <img
                  src={shot.src}
                  alt={shot.alt}
                  width="1200"
                  height="900"
                  loading="lazy"
                />
                <figcaption>
                  <strong>{shot.label}</strong>
                  {shot.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {cfg.composer && (
          <section
            className="xb-composer-facts xb-wrap"
            aria-labelledby="xb-composer-title"
          >
            <h2 id="xb-composer-title">{cfg.composer.title}</h2>
            <ol>
              {(cfg.composer.items || []).map((item) => (
                <li key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="xb-install" aria-labelledby="xb-install-title">
          <div className="xb-wrap xb-install-grid">
            <div className="xb-install-lead">
              <h2 id="xb-install-title">{install.title}</h2>
              <div className="xb-actions">
                <a
                  className="xb-btn xb-btn-dark"
                  href={cfg.download}
                  target="_blank"
                  rel="noreferrer"
                >
                  <DownloadSimpleIcon
                    size={22}
                    weight="bold"
                    aria-hidden="true"
                  />
                  {cfg.cta?.download || 'Download'}
                </a>
                <a
                  className="xb-btn xb-btn-line"
                  href={cfg.repo}
                  target="_blank"
                  rel="noreferrer"
                >
                  {cfg.cta?.repo || 'GitHub'}
                  <ArrowUpRightIcon
                    size={20}
                    weight="bold"
                    aria-hidden="true"
                  />
                </a>
              </div>
              <p className="xb-install-prefs">{install.prefs}</p>
            </div>
            <div className="xb-install-body">
              <ol className="xb-steps">
                {(install.steps || []).map((step) => (
                  <li key={step.title}>
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                  </li>
                ))}
              </ol>
              {install.source && (
                <div className="xb-source">
                  <h3>{install.source.title}</h3>
                  <pre>
                    <code>{install.source.command}</code>
                  </pre>
                  <p>{install.source.requires}</p>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="xb-footer xb-wrap">
        <Link to="/projects" className="xb-back">
          <ArrowLeftIcon size={18} weight="bold" aria-hidden="true" />
          All projects
        </Link>
        <span>
          {cfg.footer || cfg.name} / v{cfg.version}
        </span>
      </footer>
    </div>
  );
}

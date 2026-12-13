import React, {
  useState,
  useEffect,
  useRef,
  useContext,
  useCallback,
  useMemo,
} from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  LightbulbIcon,
  ArrowCounterClockwiseIcon,
  ArrowUUpLeftIcon,
  CheckCircleIcon,
  WarningCircleIcon,
  ShuffleIcon,
  TrophyIcon,
  EyeIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import { ToastContext } from '../../context/ToastContext';
import usePersistentState from '../../hooks/usePersistentState';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './WordLadder.css';

// Core 4-letter word dictionary
const DICTIONARY = new Set([
  'able',
  'acid',
  'aged',
  'ally',
  'also',
  'arch',
  'area',
  'arid',
  'army',
  'atom',
  'aunt',
  'aura',
  'auto',
  'away',
  'baby',
  'back',
  'ball',
  'band',
  'bank',
  'bare',
  'bark',
  'barn',
  'base',
  'bath',
  'bead',
  'beam',
  'bean',
  'bear',
  'beat',
  'beef',
  'beer',
  'bell',
  'belt',
  'bend',
  'best',
  'beta',
  'bike',
  'bill',
  'bind',
  'bird',
  'bite',
  'blow',
  'blue',
  'blur',
  'boar',
  'boat',
  'body',
  'boil',
  'bold',
  'bolt',
  'bomb',
  'bond',
  'bone',
  'book',
  'boom',
  'boon',
  'boot',
  'bore',
  'born',
  'boss',
  'both',
  'bout',
  'bowl',
  'boys',
  'bulk',
  'burn',
  'bush',
  'busy',
  'call',
  'calm',
  'came',
  'camp',
  'cane',
  'cant',
  'cape',
  'card',
  'care',
  'cart',
  'case',
  'cash',
  'cast',
  'cave',
  'cell',
  'cent',
  'chat',
  'chef',
  'chew',
  'chin',
  'chip',
  'chop',
  'cite',
  'city',
  'clan',
  'clap',
  'claw',
  'clay',
  'clip',
  'club',
  'clue',
  'coal',
  'coat',
  'code',
  'coin',
  'cold',
  'come',
  'comb',
  'cone',
  'cook',
  'cool',
  'coop',
  'cope',
  'copy',
  'cord',
  'core',
  'cork',
  'corn',
  'cost',
  'crab',
  'crew',
  'crop',
  'crow',
  'cube',
  'cure',
  'curl',
  'dark',
  'data',
  'date',
  'dawn',
  'dead',
  'deaf',
  'deal',
  'dean',
  'dear',
  'deck',
  'deed',
  'deep',
  'deer',
  'dent',
  'deny',
  'desk',
  'dial',
  'dice',
  'diet',
  'dirt',
  'disc',
  'dish',
  'disk',
  'dive',
  'dock',
  'does',
  'doll',
  'dome',
  'done',
  'doom',
  'door',
  'dope',
  'down',
  'drag',
  'draw',
  'drew',
  'drop',
  'drug',
  'drum',
  'duck',
  'duel',
  'duke',
  'dull',
  'dumb',
  'dump',
  'dune',
  'dust',
  'duty',
  'earn',
  'east',
  'easy',
  'edge',
  'else',
  'even',
  'ever',
  'face',
  'fact',
  'fail',
  'fair',
  'fall',
  'farm',
  'fast',
  'fear',
  'feed',
  'feel',
  'feet',
  'fell',
  'felt',
  'file',
  'fill',
  'film',
  'find',
  'fine',
  'fire',
  'firm',
  'fish',
  'five',
  'flat',
  'flex',
  'flow',
  'foot',
  'form',
  'fort',
  'four',
  'free',
  'from',
  'full',
  'fund',
  'gain',
  'game',
  'gate',
  'gave',
  'gear',
  'gene',
  'gift',
  'girl',
  'give',
  'glad',
  'goal',
  'goes',
  'gold',
  'gone',
  'good',
  'gray',
  'grow',
  'grew',
  'hair',
  'half',
  'hall',
  'hand',
  'hang',
  'hard',
  'have',
  'head',
  'hear',
  'heat',
  'held',
  'hell',
  'help',
  'here',
  'hero',
  'hide',
  'high',
  'hill',
  'hire',
  'hold',
  'hole',
  'home',
  'hope',
  'host',
  'hour',
  'huge',
  'hung',
  'hunt',
  'hurt',
  'idea',
  'inch',
  'into',
  'iron',
  'item',
  'join',
  'jump',
  'just',
  'keep',
  'kept',
  'kick',
  'kill',
  'kind',
  'king',
  'knee',
  'knew',
  'know',
  'lack',
  'lady',
  'laid',
  'land',
  'last',
  'late',
  'lead',
  'leak',
  'lean',
  'left',
  'lend',
  'less',
  'life',
  'lift',
  'like',
  'limp',
  'line',
  'link',
  'live',
  'load',
  'long',
  'look',
  'lost',
  'loud',
  'love',
  'lows',
  'luck',
  'made',
  'mail',
  'main',
  'make',
  'male',
  'many',
  'mark',
  'mass',
  'mean',
  'meet',
  'menu',
  'mere',
  'mike',
  'mile',
  'milk',
  'mill',
  'mind',
  'mine',
  'miss',
  'mode',
  'mood',
  'moon',
  'more',
  'most',
  'move',
  'much',
  'must',
  'name',
  'near',
  'neck',
  'need',
  'news',
  'next',
  'nice',
  'nine',
  'none',
  'nose',
  'note',
  'okay',
  'once',
  'only',
  'open',
  'onto',
  'oral',
  'over',
  'pace',
  'pack',
  'page',
  'paid',
  'pain',
  'pair',
  'pale',
  'palm',
  'park',
  'part',
  'pass',
  'past',
  'path',
  'peak',
  'pick',
  'pile',
  'pill',
  'pipe',
  'plan',
  'play',
  'plot',
  'plug',
  'plus',
  'poem',
  'poet',
  'pole',
  'poll',
  'pool',
  'poor',
  'port',
  'post',
  'pull',
  'pure',
  'push',
  'race',
  'raid',
  'rail',
  'rain',
  'rank',
  'rare',
  'rate',
  'read',
  'real',
  'rear',
  'rely',
  'rent',
  'rest',
  'rice',
  'rich',
  'ride',
  'ring',
  'rise',
  'risk',
  'road',
  'rock',
  'role',
  'roll',
  'roof',
  'room',
  'root',
  'rose',
  'rule',
  'runs',
  'rush',
  'safe',
  'said',
  'sail',
  'sale',
  'salt',
  'same',
  'sand',
  'save',
  'says',
  'scan',
  'seat',
  'seed',
  'seek',
  'seem',
  'seen',
  'self',
  'sell',
  'send',
  'sent',
  'sets',
  'ship',
  'shoe',
  'shop',
  'shot',
  'show',
  'shut',
  'sick',
  'side',
  'sign',
  'sing',
  'sink',
  'site',
  'size',
  'skin',
  'slip',
  'slow',
  'snap',
  'snow',
  'soft',
  'soil',
  'sold',
  'some',
  'song',
  'soon',
  'sort',
  'soul',
  'soup',
  'spot',
  'star',
  'stay',
  'step',
  'stop',
  'such',
  'suit',
  'sure',
  'take',
  'talk',
  'tall',
  'tape',
  'task',
  'team',
  'tear',
  'tell',
  'tend',
  'tens',
  'test',
  'text',
  'than',
  'that',
  'them',
  'then',
  'they',
  'thin',
  'this',
  'thus',
  'tied',
  'till',
  'time',
  'tiny',
  'tire',
  'told',
  'tone',
  'took',
  'tool',
  'toss',
  'tour',
  'town',
  'tree',
  'trip',
  'true',
  'turn',
  'type',
  'unit',
  'upon',
  'used',
  'user',
  'vary',
  'vast',
  'very',
  'view',
  'vote',
  'wage',
  'wait',
  'walk',
  'wall',
  'want',
  'warm',
  'warn',
  'wash',
  'wave',
  'ways',
  'weak',
  'wear',
  'week',
  'well',
  'went',
  'were',
  'west',
  'what',
  'when',
  'whom',
  'wide',
  'wife',
  'wild',
  'will',
  'wind',
  'wine',
  'wing',
  'wise',
  'wish',
  'with',
  'wood',
  'word',
  'wore',
  'work',
  'yard',
  'yeah',
  'year',
  'yell',
  'your',
  'zero',
  'zone',
]);

const WORDS_LIST = Array.from(DICTIONARY);

const countDiffLetters = (word1, word2) => {
  if (!word1 || !word2 || word1.length !== word2.length) return -1;
  let diff = 0;
  for (let i = 0; i < word1.length; i++) {
    if (word1[i] !== word2[i]) diff++;
  }
  return diff;
};

// Precompute 1-letter neighbor graph once for instant BFS hints & generation
const ADJACENCY = (() => {
  const map = new Map();
  for (const w of WORDS_LIST) map.set(w, []);
  for (let i = 0; i < WORDS_LIST.length; i++) {
    for (let j = i + 1; j < WORDS_LIST.length; j++) {
      if (countDiffLetters(WORDS_LIST[i], WORDS_LIST[j]) === 1) {
        map.get(WORDS_LIST[i]).push(WORDS_LIST[j]);
        map.get(WORDS_LIST[j]).push(WORDS_LIST[i]);
      }
    }
  }
  return map;
})();

const findShortestPath = (start, end, blocked = null) => {
  if (!DICTIONARY.has(start) || !DICTIONARY.has(end)) return null;
  if (start === end) return [start];
  const queue = [{ word: start, path: [start] }];
  const visited = new Set([start]);
  let head = 0;
  while (head < queue.length) {
    const { word, path } = queue[head++];
    const neighbors = ADJACENCY.get(word) || [];
    for (const next of neighbors) {
      if (visited.has(next)) continue;
      if (blocked && blocked.has(next) && next !== end) continue;
      if (next === end) return [...path, next];
      visited.add(next);
      queue.push({ word: next, path: [...path, next] });
    }
  }
  return null;
};

const DIFFICULTIES = [
  { id: 'easy', label: 'Easy', minSteps: 3, maxSteps: 4 },
  { id: 'medium', label: 'Medium', minSteps: 5, maxSteps: 6 },
  { id: 'hard', label: 'Hard', minSteps: 7, maxSteps: 9 },
];

const PRESET_LADDERS = [
  { id: 'fire-wind', start: 'fire', end: 'wind', difficulty: 'easy', par: 3 },
  { id: 'book-code', start: 'book', end: 'code', difficulty: 'easy', par: 4 },
  { id: 'wild-calm', start: 'wild', end: 'calm', difficulty: 'easy', par: 4 },
  { id: 'coal-gold', start: 'coal', end: 'gold', difficulty: 'medium', par: 5 },
  { id: 'east-west', start: 'east', end: 'west', difficulty: 'medium', par: 5 },
  { id: 'cold-warm', start: 'cold', end: 'warm', difficulty: 'medium', par: 6 },
  { id: 'hand-foot', start: 'hand', end: 'foot', difficulty: 'medium', par: 6 },
  { id: 'king-duke', start: 'king', end: 'duke', difficulty: 'hard', par: 7 },
  { id: 'rich-poor', start: 'rich', end: 'poor', difficulty: 'hard', par: 8 },
  { id: 'work-play', start: 'work', end: 'play', difficulty: 'hard', par: 9 },
];

const pickRandomPair = (difficultyId) => {
  const cfg =
    DIFFICULTIES.find((d) => d.id === difficultyId) || DIFFICULTIES[1];

  for (let attempt = 0; attempt < 250; attempt++) {
    const start = WORDS_LIST[Math.floor(Math.random() * WORDS_LIST.length)];
    const end = WORDS_LIST[Math.floor(Math.random() * WORDS_LIST.length)];
    if (start === end) continue;
    const path = findShortestPath(start, end);
    if (!path) continue;
    const steps = path.length - 1;
    if (steps >= cfg.minSteps && steps <= cfg.maxSteps) {
      return { start, end, path };
    }
  }

  // Safe fallback to a verified preset of the requested difficulty
  const fallback =
    PRESET_LADDERS.find((p) => p.difficulty === difficultyId) ||
    PRESET_LADDERS[0];
  return {
    start: fallback.start,
    end: fallback.end,
    path: findShortestPath(fallback.start, fallback.end),
  };
};

const WordLadderPage = () => {
  const { addToast } = useContext(ToastContext);
  const [difficulty, setDifficulty] = useState('medium');
  const [activePresetId, setActivePresetId] = useState('cold-warm');
  const [startWord, setStartWord] = useState('cold');
  const [endWord, setEndWord] = useState('warm');
  const [currentGuess, setCurrentGuess] = useState('');
  const [ladder, setLadder] = useState(['cold']);
  const [gameStatus, setGameStatus] = useState('playing');
  const [solution, setSolution] = useState(() =>
    findShortestPath('cold', 'warm'),
  );
  const [isRevealed, setIsRevealed] = useState(false);
  const [hintWord, setHintWord] = useState(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [records, setRecords] = usePersistentState('word-ladder-records', {
    solvedCount: 0,
    parMatches: 0,
    bestByPuzzle: {},
  });

  const inputRef = useRef(null);

  const loadPuzzle = useCallback((start, end, presetId = null, diff = null) => {
    const path = findShortestPath(start, end);
    setStartWord(start);
    setEndWord(end);
    setActivePresetId(presetId);
    if (diff) setDifficulty(diff);
    setLadder([start]);
    setGameStatus('playing');
    setCurrentGuess('');
    setSolution(path);
    setIsRevealed(false);
    setHintWord(null);
    setHintsUsed(0);
    setTimeout(() => inputRef.current?.focus(), 10);
  }, []);

  const startRandomPuzzle = useCallback(
    (diffId = difficulty) => {
      const { start, end, path } = pickRandomPair(diffId);
      setStartWord(start);
      setEndWord(end);
      setActivePresetId(null);
      setDifficulty(diffId);
      setLadder([start]);
      setGameStatus('playing');
      setCurrentGuess('');
      setSolution(path);
      setIsRevealed(false);
      setHintWord(null);
      setHintsUsed(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    },
    [difficulty],
  );

  const puzzleKey = `${startWord}-${endWord}`;
  const currentWord = ladder[ladder.length - 1] || startWord;
  const moves = Math.max(0, ladder.length - 1);
  const par = solution ? solution.length - 1 : null;
  const bestForPuzzle = records.bestByPuzzle?.[puzzleKey] ?? null;

  // Live validation feedback as the player types
  const liveStatus = useMemo(() => {
    const clean = currentGuess.toLowerCase().trim();
    if (!clean) {
      return {
        tone: 'neutral',
        valid: false,
        text: `Change one letter from ${currentWord.toUpperCase()}`,
      };
    }
    if (clean.length < startWord.length) {
      const remaining = startWord.length - clean.length;
      return {
        tone: 'neutral',
        valid: false,
        text: `${remaining} more ${remaining === 1 ? 'letter' : 'letters'} needed`,
      };
    }
    if (clean === currentWord) {
      return {
        tone: 'error',
        valid: false,
        text: 'Change one letter to move forward',
      };
    }
    if (ladder.includes(clean)) {
      return {
        tone: 'warn',
        valid: false,
        text: 'Already used in this ladder',
      };
    }
    const diff = countDiffLetters(currentWord, clean);
    if (diff !== 1) {
      return {
        tone: 'error',
        valid: false,
        text: `${diff} letters changed — change exactly 1`,
      };
    }
    if (!DICTIONARY.has(clean)) {
      return {
        tone: 'error',
        valid: false,
        text: 'Not in the word list',
      };
    }
    return {
      tone: 'valid',
      valid: true,
      text:
        clean === endWord
          ? 'Target reached — submit to win!'
          : 'Valid word · Ready to submit',
    };
  }, [currentGuess, currentWord, startWord.length, ladder, endWord]);

  const commitWord = useCallback(
    (rawWord) => {
      const guess = rawWord.toLowerCase().trim();
      if (!guess || gameStatus === 'won') return;

      if (guess.length !== startWord.length) {
        addToast({
          message: `Word must be ${startWord.length} letters.`,
          type: 'error',
        });
        return;
      }
      if (ladder.includes(guess)) {
        addToast({ message: 'Word already used in ladder.', type: 'warning' });
        return;
      }
      if (countDiffLetters(currentWord, guess) !== 1) {
        addToast({
          message: 'Must differ by exactly one letter.',
          type: 'error',
        });
        return;
      }
      if (!DICTIONARY.has(guess)) {
        addToast({ message: 'Not a valid word.', type: 'error' });
        return;
      }

      const newLadder = [...ladder, guess];
      setLadder(newLadder);
      setCurrentGuess('');
      setHintWord(null);

      if (guess === endWord) {
        const finalMoves = newLadder.length - 1;
        setGameStatus('won');
        const hitPar = par !== null && finalMoves <= par;

        setRecords((prev) => {
          const prevBest = prev.bestByPuzzle?.[puzzleKey];
          const nextBest =
            prevBest === undefined
              ? finalMoves
              : Math.min(prevBest, finalMoves);
          return {
            solvedCount: (prev.solvedCount || 0) + 1,
            parMatches: (prev.parMatches || 0) + (hitPar ? 1 : 0),
            bestByPuzzle: {
              ...(prev.bestByPuzzle || {}),
              [puzzleKey]: nextBest,
            },
          };
        });

        addToast({
          title: hitPar ? 'Optimal par!' : 'Puzzle solved',
          message: `Reached ${endWord.toUpperCase()} in ${finalMoves} ${finalMoves === 1 ? 'step' : 'steps'}.`,
          type: 'success',
        });
      }
    },
    [
      gameStatus,
      startWord.length,
      ladder,
      currentWord,
      endWord,
      par,
      puzzleKey,
      setRecords,
      addToast,
    ],
  );

  const handleGuessSubmit = (e) => {
    e.preventDefault();
    commitWord(currentGuess);
  };

  const handleUndo = useCallback(() => {
    if (ladder.length <= 1 || gameStatus === 'won') return;
    setLadder((prev) => prev.slice(0, -1));
    setHintWord(null);
    setCurrentGuess('');
    setTimeout(() => inputRef.current?.focus(), 10);
  }, [ladder.length, gameStatus]);

  const handleRestartCurrent = useCallback(() => {
    setLadder([startWord]);
    setGameStatus('playing');
    setCurrentGuess('');
    setHintWord(null);
    setIsRevealed(false);
    setTimeout(() => inputRef.current?.focus(), 10);
  }, [startWord]);

  const handleHint = useCallback(() => {
    if (gameStatus === 'won') return;
    const usedSet = new Set(ladder.slice(0, -1));
    const pathFromHere =
      findShortestPath(currentWord, endWord, usedSet) ||
      findShortestPath(currentWord, endWord);

    if (pathFromHere && pathFromHere.length >= 2) {
      const nextStep = pathFromHere[1];
      setHintWord(nextStep);
      setHintsUsed((n) => n + 1);
    } else {
      addToast({
        message: 'Try undoing a step to open a new path.',
        type: 'info',
      });
    }
  }, [gameStatus, ladder, currentWord, endWord, addToast]);

  // Ctrl+Z / Cmd+Z shortcut for Undo
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (ladder.length > 1 && gameStatus === 'playing') {
          e.preventDefault();
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, ladder.length, gameStatus]);

  const parDelta = par !== null ? moves - par : null;

  return (
    <StudioSurface>
      <Seo
        title="Word Ladder | Fezcodex"
        description="Transform words one letter at a time in this logic puzzle."
        keywords={['Fezcodex', 'word ladder', 'word game', 'puzzle', 'logic']}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">GAMES · WORD PUZZLE</p>
            <h1 className="std-title">Word ladder</h1>
            <p className="std-intro">
              Bridge the start word to the target word one letter at a time.
              Every rung must be a valid word, and fewer steps beat par.
            </p>
          </div>
          <div className="sapp-head-actions">
            <div className="sapp-tabs" role="group" aria-label="Difficulty">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className="sapp-tab"
                  aria-pressed={difficulty === d.id}
                  onClick={() => startRandomPuzzle(d.id)}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={() => startRandomPuzzle(difficulty)}
            >
              <ShuffleIcon weight="bold" size={16} aria-hidden="true" />
              New puzzle
            </button>
          </div>
        </header>

        <div className="sapp-grid">
          {/* Primary Puzzle Stage */}
          <div className="sapp-stack">
            <section
              className="sapp-stage std-flow wl-stage"
              aria-labelledby="wl-stage-title"
            >
              <StudioFlow />
              <StudioShapes />
              <h2 id="wl-stage-title" className="sapp-sr">
                Active word ladder
              </h2>

              <div className="wl-stage-top">
                <span className="wl-badge">
                  {activePresetId ? 'Preset ladder' : `Random · ${difficulty}`}
                </span>
                <div className="wl-stage-chips">
                  {par !== null && (
                    <span className="sapp-chip sapp-chip-sage">
                      Par {par}
                    </span>
                  )}
                  <span className="sapp-chip sapp-chip-brass">
                    Best {bestForPuzzle !== null ? bestForPuzzle : '—'}
                  </span>
                </div>
              </div>

              <div className="wl-bridge">
                <div className="wl-word-block">
                  <span className="wl-word-label">Current word</span>
                  <div
                    className="wl-tiles"
                    aria-label={`Current word: ${currentWord}`}
                  >
                    {currentWord.split('').map((ch, idx) => (
                      <span
                        key={idx}
                        className={`wl-tile${ch === endWord[idx] ? ' is-match' : ''}`}
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                </div>

                <span className="wl-bridge-arrow" aria-hidden="true">
                  <ArrowRightIcon weight="bold" size={18} />
                </span>

                <div className="wl-word-block">
                  <span className="wl-word-label">Target word</span>
                  <div
                    className="wl-tiles"
                    aria-label={`Target word: ${endWord}`}
                  >
                    {endWord.split('').map((ch, idx) => (
                      <span
                        key={idx}
                        className={`wl-tile is-target${currentWord[idx] === ch ? ' is-match' : ''}`}
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {gameStatus === 'playing' ? (
                <>
                  <form onSubmit={handleGuessSubmit} className="wl-form">
                    <div className="wl-input-row">
                      <label htmlFor="wl-guess-input" className="sapp-sr">
                        Next 4-letter word
                      </label>
                      <input
                        id="wl-guess-input"
                        ref={inputRef}
                        type="text"
                        value={currentGuess}
                        onChange={(e) =>
                          setCurrentGuess(
                            e.target.value.replace(/[^a-zA-Z]/g, ''),
                          )
                        }
                        maxLength={startWord.length}
                        className={`wl-word-input${
                          currentGuess.length === startWord.length
                            ? liveStatus.valid
                              ? ' is-valid'
                              : ' is-invalid'
                            : ''
                        }`}
                        placeholder={currentWord}
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <span
                        className={`wl-live-pill is-${liveStatus.tone}`}
                        aria-live="polite"
                      >
                        {liveStatus.tone === 'valid' ? (
                          <CheckCircleIcon
                            weight="fill"
                            size={15}
                            aria-hidden="true"
                          />
                        ) : liveStatus.tone === 'error' ||
                          liveStatus.tone === 'warn' ? (
                          <WarningCircleIcon
                            weight="fill"
                            size={15}
                            aria-hidden="true"
                          />
                        ) : null}
                        {liveStatus.text}
                      </span>
                    </div>

                    <div className="wl-form-actions">
                      <button
                        type="submit"
                        className="sapp-btn-main"
                        disabled={!liveStatus.valid}
                      >
                        Submit step
                      </button>
                      <button
                        type="button"
                        className="sapp-btn-soft"
                        onClick={handleUndo}
                        disabled={ladder.length <= 1}
                      >
                        <ArrowUUpLeftIcon
                          weight="bold"
                          size={16}
                          aria-hidden="true"
                        />
                        Undo
                      </button>
                      <button
                        type="button"
                        className="sapp-btn-soft"
                        onClick={handleHint}
                      >
                        <LightbulbIcon
                          weight="bold"
                          size={16}
                          aria-hidden="true"
                        />
                        Hint
                      </button>
                    </div>
                  </form>

                  {hintWord && (
                    <div className="wl-hint-bar" aria-live="polite">
                      <span className="wl-hint-msg">
                        <LightbulbIcon
                          weight="fill"
                          size={18}
                          aria-hidden="true"
                        />
                        <span>
                          Suggested next rung:{' '}
                          <strong>{hintWord.toUpperCase()}</strong>
                        </span>
                      </span>
                      <button
                        type="button"
                        className="sapp-btn-sm"
                        onClick={() => commitWord(hintWord)}
                      >
                        Apply step
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="wl-win-box" aria-live="polite">
                  <span className="sapp-chip sapp-chip-sage">
                    <TrophyIcon weight="fill" size={14} aria-hidden="true" />
                    {parDelta !== null && parDelta <= 0
                      ? 'Matched optimal par'
                      : `+${parDelta} over par`}
                  </span>
                  <h3>
                    Solved in {moves} {moves === 1 ? 'step' : 'steps'}
                  </h3>
                  <p>
                    {startWord.toUpperCase()} → {endWord.toUpperCase()}
                    {hintsUsed > 0
                      ? ` · ${hintsUsed} ${hintsUsed === 1 ? 'hint' : 'hints'} used`
                      : ' · No hints used'}
                  </p>
                  <div className="wl-form-actions">
                    <button
                      type="button"
                      className="sapp-btn-sage"
                      onClick={() => startRandomPuzzle(difficulty)}
                    >
                      <SparkleIcon weight="fill" size={16} aria-hidden="true" />
                      Next puzzle
                    </button>
                    <button
                      type="button"
                      className="sapp-btn-soft"
                      onClick={handleRestartCurrent}
                    >
                      Replay
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Preset Ladders Card */}
            <section className="sapp-card" aria-labelledby="wl-presets-title">
              <div className="sapp-card-head">
                <h2 id="wl-presets-title">Preset ladders</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  {PRESET_LADDERS.length} curated pairs
                </span>
              </div>

              <div className="wl-presets">
                {PRESET_LADDERS.map((preset) => {
                  const key = `${preset.start}-${preset.end}`;
                  const best = records.bestByPuzzle?.[key];
                  const isActive =
                    startWord === preset.start && endWord === preset.end;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className={`wl-preset-btn${isActive ? ' is-active' : ''}`}
                      onClick={() =>
                        loadPuzzle(
                          preset.start,
                          preset.end,
                          preset.id,
                          preset.difficulty,
                        )
                      }
                    >
                      <span className="wl-preset-pair">
                        <span>{preset.start}</span>
                        <ArrowRightIcon
                          size={12}
                          weight="bold"
                          aria-hidden="true"
                        />
                        <span>{preset.end}</span>
                        {best !== undefined && (
                          <CheckCircleIcon
                            weight="fill"
                            size={15}
                            className="wl-preset-done"
                            aria-label="Solved"
                          />
                        )}
                      </span>
                      <span className="wl-preset-meta">
                        <span>Par {preset.par}</span>
                        <span>
                          {best !== undefined ? `Best ${best}` : preset.difficulty}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Column: Stats & Ladder Rungs */}
          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="wl-stats-title">
              <div className="sapp-card-head">
                <h2 id="wl-stats-title">Scoreboard</h2>
                <span
                  className={`sapp-chip ${gameStatus === 'won' ? 'sapp-chip-sage' : 'sapp-chip-neutral'}`}
                >
                  {gameStatus === 'won' ? 'Solved' : 'In progress'}
                </span>
              </div>

              <dl className="sapp-stats">
                <div>
                  <dt>Moves</dt>
                  <dd>{moves}</dd>
                </div>
                <div>
                  <dt>Par</dt>
                  <dd>{par !== null ? par : '—'}</dd>
                </div>
                <div>
                  <dt>Best here</dt>
                  <dd>{bestForPuzzle !== null ? bestForPuzzle : '—'}</dd>
                </div>
                <div>
                  <dt>Solved</dt>
                  <dd>{records.solvedCount || 0}</dd>
                </div>
              </dl>

              <div className="wl-card-actions">
                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={handleRestartCurrent}
                  disabled={ladder.length <= 1 && gameStatus !== 'won'}
                >
                  <ArrowCounterClockwiseIcon
                    weight="bold"
                    size={15}
                    aria-hidden="true"
                  />
                  Restart
                </button>
                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={() => setIsRevealed(true)}
                  disabled={isRevealed || !solution}
                >
                  <EyeIcon weight="bold" size={15} aria-hidden="true" />
                  Reveal solution
                </button>
              </div>

              {isRevealed && solution && (
                <div className="wl-solution">
                  <span className="wl-solution-title">
                    <LightbulbIcon weight="fill" size={15} aria-hidden="true" />
                    Shortest path ({solution.length - 1} steps)
                  </span>
                  <div className="wl-solution-chain">
                    {solution.map((word, idx) => (
                      <React.Fragment key={`${word}-${idx}`}>
                        <span
                          className={`wl-solution-word${idx === 0 || idx === solution.length - 1 ? ' is-end' : ''}`}
                        >
                          {word}
                        </span>
                        {idx < solution.length - 1 && (
                          <span aria-hidden="true">→</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <section className="sapp-card" aria-labelledby="wl-path-title">
              <div className="sapp-card-head">
                <h2 id="wl-path-title">Your ladder</h2>
                <span className="sapp-chip sapp-chip-neutral">
                  {moves} {moves === 1 ? 'step' : 'steps'}
                </span>
              </div>

              <ol className="wl-rungs">
                {ladder.map((word, index) => {
                  const prevWord = index > 0 ? ladder[index - 1] : null;
                  const isWonRung =
                    index === ladder.length - 1 && gameStatus === 'won';
                  return (
                    <li
                      key={`${word}-${index}`}
                      className={`wl-rung${index === 0 ? ' is-start' : ''}${isWonRung ? ' is-won' : ''}`}
                    >
                      <span className="wl-rung-idx">
                        {index === 0 ? 'Start' : `Step ${index}`}
                      </span>
                      <span className="wl-rung-letters">
                        {word.split('').map((ch, charIdx) => {
                          const changed = prevWord && prevWord[charIdx] !== ch;
                          return (
                            <span
                              key={charIdx}
                              className={`wl-rung-char${changed ? ' is-changed' : ''}`}
                            >
                              {ch}
                            </span>
                          );
                        })}
                      </span>
                      <span className="wl-rung-tag">
                        {isWonRung
                          ? 'Target'
                          : index === 0
                            ? 'Base'
                            : 'Changed'}
                      </span>
                    </li>
                  );
                })}

                {gameStatus === 'playing' && (
                  <li className="wl-rung is-goal-ghost">
                    <span className="wl-rung-idx">Goal</span>
                    <span className="wl-rung-letters">
                      {endWord.split('').map((ch, idx) => (
                        <span key={idx} className="wl-rung-char is-ghost">
                          {ch}
                        </span>
                      ))}
                    </span>
                    <span className="wl-rung-tag">Target</span>
                  </li>
                )}
              </ol>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default WordLadderPage;

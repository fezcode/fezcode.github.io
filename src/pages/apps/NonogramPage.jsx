import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  XIcon,
  EraserIcon,
  LightbulbIcon,
  PaintBrushBroadIcon,
  CheckCircleIcon,
  CheckIcon,
  ShuffleIcon,
  TrophyIcon,
  ArrowRightIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './Nonogram.css';

// ---------------------------------------------------------------------------
// Nonogram, in the Studio (Daylight) style: handcrafted 5x5, 7x7, and 10x10
// picture logic puzzles with click-and-drag painting, Fill vs X-mark toggle,
// right-click marking, mistake checking, single-cell hints, live clue completion
// highlights, progress tracking, and solved puzzle persistence.
// ---------------------------------------------------------------------------

const SOLVED_STORAGE_KEY = 'fezcodex_nonogram_solved_v1';

const PUZZLE_PACKS = {
  5: [
    {
      id: '5-heart',
      name: 'Heart',
      grid: [
        [0, 1, 0, 1, 0],
        [1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1],
        [0, 1, 1, 1, 0],
        [0, 0, 1, 0, 0],
      ],
    },
    {
      id: '5-fez',
      name: 'Fez',
      grid: [
        [1, 1, 1, 1, 1],
        [1, 0, 0, 0, 0],
        [1, 1, 1, 0, 0],
        [1, 0, 0, 0, 0],
        [1, 0, 0, 0, 0],
      ],
    },
    {
      id: '5-diamond',
      name: 'Diamond',
      grid: [
        [0, 0, 1, 0, 0],
        [0, 1, 1, 1, 0],
        [1, 1, 1, 1, 1],
        [0, 1, 1, 1, 0],
        [0, 0, 1, 0, 0],
      ],
    },
    {
      id: '5-cross',
      name: 'Cross',
      grid: [
        [0, 1, 0, 1, 0],
        [1, 1, 1, 1, 1],
        [0, 1, 0, 1, 0],
        [1, 1, 1, 1, 1],
        [0, 1, 0, 1, 0],
      ],
    },
    {
      id: '5-house',
      name: 'House',
      grid: [
        [0, 0, 1, 0, 0],
        [0, 1, 1, 1, 0],
        [1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1],
      ],
    },
    {
      id: '5-smile',
      name: 'Smile',
      grid: [
        [0, 1, 1, 1, 0],
        [1, 0, 1, 0, 1],
        [1, 0, 0, 0, 1],
        [0, 1, 1, 1, 0],
        [0, 0, 0, 0, 0],
      ],
    },
    {
      id: '5-letter-n',
      name: 'Letter N',
      grid: [
        [1, 0, 0, 0, 1],
        [1, 1, 0, 0, 1],
        [1, 0, 1, 0, 1],
        [1, 0, 0, 1, 1],
        [1, 0, 0, 0, 1],
      ],
    },
    {
      id: '5-checker',
      name: 'Checker',
      grid: [
        [1, 0, 1, 0, 1],
        [0, 1, 0, 1, 0],
        [1, 0, 1, 0, 1],
        [0, 1, 0, 1, 0],
        [1, 0, 1, 0, 1],
      ],
    },
    {
      id: '5-plus',
      name: 'Plus',
      grid: [
        [0, 0, 1, 0, 0],
        [0, 0, 1, 0, 0],
        [1, 1, 1, 1, 1],
        [0, 0, 1, 0, 0],
        [0, 0, 1, 0, 0],
      ],
    },
    {
      id: '5-arrow',
      name: 'Arrow',
      grid: [
        [0, 0, 1, 0, 0],
        [0, 1, 1, 1, 0],
        [1, 1, 1, 1, 1],
        [0, 0, 1, 0, 0],
        [0, 0, 1, 0, 0],
      ],
    },
    {
      id: '5-tree',
      name: 'Tree',
      grid: [
        [0, 0, 1, 0, 0],
        [0, 1, 1, 1, 0],
        [0, 1, 1, 1, 0],
        [1, 1, 1, 1, 1],
        [0, 0, 1, 0, 0],
      ],
    },
    {
      id: '5-fish',
      name: 'Fish',
      grid: [
        [0, 0, 1, 1, 0],
        [0, 1, 1, 0, 0],
        [1, 1, 1, 1, 1],
        [0, 1, 1, 0, 0],
        [0, 0, 1, 1, 0],
      ],
    },
    {
      id: '5-letter-u',
      name: 'Letter U',
      grid: [
        [1, 0, 0, 0, 1],
        [1, 0, 0, 0, 1],
        [1, 0, 0, 0, 1],
        [1, 0, 0, 0, 1],
        [0, 1, 1, 1, 0],
      ],
    },
    {
      id: '5-target',
      name: 'Target',
      grid: [
        [1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1],
        [1, 0, 1, 0, 1],
        [1, 0, 0, 0, 1],
        [1, 1, 1, 1, 1],
      ],
    },
    {
      id: '5-stairs',
      name: 'Stairs',
      grid: [
        [1, 0, 0, 0, 0],
        [1, 1, 0, 0, 0],
        [0, 1, 1, 0, 0],
        [0, 0, 1, 1, 0],
        [0, 0, 0, 1, 1],
      ],
    },
    {
      id: '5-face',
      name: 'Face',
      grid: [
        [0, 0, 0, 0, 0],
        [0, 1, 0, 1, 0],
        [0, 0, 1, 0, 0],
        [0, 1, 1, 1, 0],
        [0, 1, 0, 1, 0],
      ],
    },
    {
      id: '5-letter-a',
      name: 'Letter A',
      grid: [
        [0, 1, 1, 1, 0],
        [1, 0, 0, 0, 1],
        [1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1],
        [1, 0, 0, 0, 1],
      ],
    },
    {
      id: '5-star',
      name: 'Star',
      grid: [
        [0, 0, 1, 0, 0],
        [0, 1, 1, 1, 0],
        [1, 1, 1, 1, 1],
        [0, 1, 0, 1, 0],
        [1, 0, 0, 0, 1],
      ],
    },
    {
      id: '5-spiral',
      name: 'Spiral',
      grid: [
        [1, 1, 1, 1, 1],
        [0, 0, 0, 0, 1],
        [1, 1, 1, 0, 1],
        [1, 0, 0, 0, 1],
        [1, 1, 1, 1, 1],
      ],
    },
    {
      id: '5-mushroom',
      name: 'Mushroom',
      grid: [
        [0, 1, 1, 1, 0],
        [1, 1, 1, 1, 1],
        [0, 0, 1, 0, 0],
        [0, 0, 1, 0, 0],
        [0, 0, 1, 0, 0],
      ],
    },
    {
      id: '5-rook',
      name: 'Rook',
      grid: [
        [1, 1, 1, 1, 1],
        [0, 1, 1, 1, 0],
        [0, 1, 1, 1, 0],
        [0, 1, 1, 1, 0],
        [1, 1, 1, 1, 1],
      ],
    },
    {
      id: '5-hollow',
      name: 'Hollow',
      grid: [
        [0, 0, 1, 0, 0],
        [0, 1, 0, 1, 0],
        [1, 0, 0, 0, 1],
        [0, 1, 0, 1, 0],
        [0, 0, 1, 0, 0],
      ],
    },
    {
      id: '5-boat',
      name: 'Boat',
      grid: [
        [0, 0, 0, 0, 0],
        [0, 1, 0, 1, 0],
        [1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1],
        [0, 1, 1, 1, 0],
      ],
    },
  ],
  7: [
    {
      id: '7-crown',
      name: 'Crown',
      grid: [
        [0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 1, 0, 0, 1],
        [1, 1, 0, 1, 0, 1, 1],
        [1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1],
        [0, 1, 1, 1, 1, 1, 0],
        [0, 1, 1, 1, 1, 1, 0],
      ],
    },
    {
      id: '7-anchor',
      name: 'Anchor',
      grid: [
        [0, 0, 1, 1, 1, 0, 0],
        [0, 0, 1, 0, 1, 0, 0],
        [0, 0, 0, 1, 0, 0, 0],
        [0, 1, 1, 1, 1, 1, 0],
        [1, 0, 0, 1, 0, 0, 1],
        [1, 1, 0, 1, 0, 1, 1],
        [0, 1, 1, 1, 1, 1, 0],
      ],
    },
    {
      id: '7-mug',
      name: 'Coffee mug',
      grid: [
        [0, 1, 0, 1, 0, 0, 0],
        [0, 0, 1, 0, 1, 0, 0],
        [1, 1, 1, 1, 1, 1, 0],
        [1, 1, 1, 1, 1, 0, 1],
        [1, 1, 1, 1, 1, 0, 1],
        [1, 1, 1, 1, 1, 1, 0],
        [0, 1, 1, 1, 0, 0, 0],
      ],
    },
    {
      id: '7-rocket',
      name: 'Rocket',
      grid: [
        [0, 0, 0, 1, 0, 0, 0],
        [0, 0, 1, 1, 1, 0, 0],
        [0, 0, 1, 0, 1, 0, 0],
        [0, 0, 1, 1, 1, 0, 0],
        [0, 1, 1, 1, 1, 1, 0],
        [1, 1, 0, 1, 0, 1, 1],
        [1, 0, 0, 1, 0, 0, 1],
      ],
    },
    {
      id: '7-cat',
      name: 'Cat',
      grid: [
        [1, 0, 0, 0, 0, 0, 1],
        [1, 1, 0, 0, 0, 1, 1],
        [1, 1, 1, 1, 1, 1, 1],
        [1, 0, 1, 1, 1, 0, 1],
        [1, 1, 1, 0, 1, 1, 1],
        [0, 1, 1, 1, 1, 1, 0],
        [0, 0, 1, 1, 1, 0, 0],
      ],
    },
    {
      id: '7-hourglass',
      name: 'Hourglass',
      grid: [
        [1, 1, 1, 1, 1, 1, 1],
        [0, 1, 1, 1, 1, 1, 0],
        [0, 0, 1, 1, 1, 0, 0],
        [0, 0, 0, 1, 0, 0, 0],
        [0, 0, 1, 0, 1, 0, 0],
        [0, 1, 1, 1, 1, 1, 0],
        [1, 1, 1, 1, 1, 1, 1],
      ],
    },
  ],
  10: [
    {
      id: '10-heart',
      name: 'Big heart',
      grid: [
        [0, 1, 1, 1, 0, 0, 1, 1, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 0, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
        [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
        [0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
      ],
    },
    {
      id: '10-sailboat',
      name: 'Sailboat',
      grid: [
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
        [0, 0, 0, 1, 1, 0, 0, 0, 0, 0],
        [0, 0, 1, 1, 1, 1, 0, 0, 0, 0],
        [0, 1, 1, 1, 1, 1, 1, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      ],
    },
    {
      id: '10-ghost',
      name: 'Ghost',
      grid: [
        [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
        [1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 0, 0, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 0, 1, 1, 1, 1, 0, 1, 1],
        [1, 0, 0, 0, 1, 1, 0, 0, 0, 1],
      ],
    },
    {
      id: '10-cottage',
      name: 'Cottage',
      grid: [
        [0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
        [0, 0, 0, 1, 1, 1, 1, 1, 0, 0],
        [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
        [0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
        [0, 1, 1, 1, 0, 0, 1, 1, 1, 0],
        [0, 1, 1, 1, 0, 0, 1, 1, 1, 0],
      ],
    },
    {
      id: '10-butterfly',
      name: 'Butterfly',
      grid: [
        [1, 1, 0, 0, 0, 0, 0, 0, 1, 1],
        [1, 1, 1, 0, 1, 1, 0, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 1, 1, 1, 1, 1, 1, 0, 1],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
        [0, 1, 1, 0, 1, 1, 0, 1, 1, 0],
        [1, 1, 1, 0, 1, 1, 0, 1, 1, 1],
        [1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
        [0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
      ],
    },
  ],
};

const SIZES = [5, 7, 10];

const getLineRuns = (cells) => {
  const runs = [];
  let run = 0;
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] === 1) {
      run++;
    } else if (run > 0) {
      runs.push(run);
      run = 0;
    }
  }
  if (run > 0) runs.push(run);
  return runs.length > 0 ? runs : [0];
};

const arraysEqual = (a, b) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

const generateClues = (puzzle) => {
  const rows = puzzle.length;
  const cols = puzzle[0].length;
  const rowClues = puzzle.map((row) => getLineRuns(row));
  const colClues = Array.from({ length: cols }, (_, c) => {
    const colArr = Array.from({ length: rows }, (__, r) => puzzle[r][c]);
    return getLineRuns(colArr);
  });
  return { rowClues, colClues };
};

const createEmptyGrid = (size) =>
  Array.from({ length: size }, () => Array(size).fill(0));

const loadSolvedIds = () => {
  try {
    const raw = localStorage.getItem(SOLVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const CELL_SIZING = {
  5: { cell: '50px', radius: '10px', clue: '0.88rem' },
  7: { cell: '40px', radius: '8px', clue: '0.82rem' },
  10: { cell: '31px', radius: '6px', clue: '0.74rem' },
};

const NonogramPage = () => {
  const { addToast } = useToast();

  const [gridSize, setGridSize] = useState(5);
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [playerGrid, setPlayerGrid] = useState(() => createEmptyGrid(5));
  const [tool, setTool] = useState('fill'); // 'fill' | 'mark'
  const [gameWon, setGameWon] = useState(false);
  const [mistakes, setMistakes] = useState(() => new Set());
  const [hintCell, setHintCell] = useState(null); // "r-c"
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hoverPos, setHoverPos] = useState(null); // { r, c }
  const [solvedIds, setSolvedIds] = useState(loadSolvedIds);

  const dragRef = useRef({ active: false, value: 0 });
  const hintTimerRef = useRef(null);

  const puzzlesForSize = PUZZLE_PACKS[gridSize];
  const currentPuzzle = puzzlesForSize[puzzleIdx] || puzzlesForSize[0];
  const solvedGrid = currentPuzzle.grid;

  const { rowClues, colClues } = useMemo(
    () => generateClues(solvedGrid),
    [solvedGrid],
  );

  useEffect(() => {
    try {
      localStorage.setItem(SOLVED_STORAGE_KEY, JSON.stringify(solvedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [solvedIds]);

  useEffect(() => () => clearTimeout(hintTimerRef.current), []);

  useEffect(() => {
    const stopDrag = () => {
      dragRef.current.active = false;
    };
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
    return () => {
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
    };
  }, []);

  const loadPuzzle = useCallback((nextSize, nextIndex) => {
    setGridSize(nextSize);
    setPuzzleIdx(nextIndex);
    setPlayerGrid(createEmptyGrid(nextSize));
    setGameWon(false);
    setMistakes(new Set());
    setHintCell(null);
    setHintsUsed(0);
    setHoverPos(null);
  }, []);

  const handleSizeChange = (nextSize) => {
    if (nextSize === gridSize) return;
    loadPuzzle(nextSize, 0);
  };

  const handleRandomPuzzle = () => {
    const list = PUZZLE_PACKS[gridSize];
    if (list.length <= 1) {
      loadPuzzle(gridSize, 0);
      return;
    }
    let next = puzzleIdx;
    while (next === puzzleIdx) {
      next = Math.floor(Math.random() * list.length);
    }
    loadPuzzle(gridSize, next);
  };

  const handleNextPuzzle = () => {
    const list = PUZZLE_PACKS[gridSize];
    const nextIdx = (puzzleIdx + 1) % list.length;
    loadPuzzle(gridSize, nextIdx);
  };

  const handleClear = () => {
    setPlayerGrid(createEmptyGrid(gridSize));
    setGameWon(false);
    setMistakes(new Set());
    setHintCell(null);
  };

  const checkSolved = useCallback(
    (grid) => {
      if (grid.length !== solvedGrid.length) return false;
      for (let r = 0; r < solvedGrid.length; r++) {
        for (let c = 0; c < solvedGrid[0].length; c++) {
          const isFilled = grid[r][c] === 1;
          const shouldBeFilled = solvedGrid[r][c] === 1;
          if (isFilled !== shouldBeFilled) return false;
        }
      }
      return true;
    },
    [solvedGrid],
  );

  const applyCellValue = useCallback(
    (r, c, value) => {
      if (gameWon) return;
      setPlayerGrid((prev) => {
        if (prev[r][c] === value) return prev;
        const next = prev.map((row) => [...row]);
        next[r][c] = value;

        if (checkSolved(next)) {
          setGameWon(true);
          setMistakes(new Set());
          setSolvedIds((ids) =>
            ids.includes(currentPuzzle.id) ? ids : [...ids, currentPuzzle.id],
          );
          addToast({
            message: `Puzzle solved — ${currentPuzzle.name}!`,
            type: 'success',
          });
        }
        return next;
      });
      setMistakes((prev) => {
        const key = `${r}-${c}`;
        if (!prev.has(key)) return prev;
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    },
    [gameWon, checkSolved, currentPuzzle.id, currentPuzzle.name, addToast],
  );

  const handleCellPointerDown = (r, c, e) => {
    if (gameWon) return;
    if (e.button !== 0 && e.button !== 2) return;
    e.preventDefault();

    const current = playerGrid[r][c];
    let nextValue;
    if (e.button === 2) {
      nextValue = current === 2 ? 0 : 2;
    } else if (tool === 'fill') {
      nextValue = current === 1 ? 0 : 1;
    } else {
      nextValue = current === 2 ? 0 : 2;
    }

    dragRef.current = { active: true, value: nextValue };
    applyCellValue(r, c, nextValue);
  };

  const handleCellPointerEnter = (r, c) => {
    setHoverPos({ r, c });
    if (dragRef.current.active && !gameWon) {
      applyCellValue(r, c, dragRef.current.value);
    }
  };

  const handleCellKeyDown = (r, c, e) => {
    if (gameWon) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      const current = playerGrid[r][c];
      const nextValue =
        tool === 'fill' ? (current === 1 ? 0 : 1) : current === 2 ? 0 : 2;
      applyCellValue(r, c, nextValue);
    }
  };

  const handleCheckMistakes = useCallback(() => {
    if (gameWon) return;
    const found = new Set();
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        if (playerGrid[r][c] === 1 && solvedGrid[r][c] !== 1) {
          found.add(`${r}-${c}`);
        }
      }
    }
    setMistakes(found);
    if (found.size === 0) {
      addToast({ message: 'No mistakes so far — keep going!', type: 'success' });
    } else {
      addToast({
        message: `Highlighted ${found.size} ${found.size === 1 ? 'cell that should be empty' : 'cells that should be empty'}.`,
        type: 'warning',
      });
    }
  }, [gameWon, gridSize, playerGrid, solvedGrid, addToast]);

  const handleHint = useCallback(() => {
    if (gameWon) return;

    // First look for incorrectly filled cells, otherwise missing filled cells
    const wrongFilled = [];
    const missingFilled = [];

    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        if (playerGrid[r][c] === 1 && solvedGrid[r][c] === 0) {
          wrongFilled.push([r, c]);
        } else if (playerGrid[r][c] !== 1 && solvedGrid[r][c] === 1) {
          missingFilled.push([r, c]);
        }
      }
    }

    let target = null;
    let targetVal = 1;
    if (wrongFilled.length > 0) {
      target = wrongFilled[Math.floor(Math.random() * wrongFilled.length)];
      targetVal = 2; // mark as X
    } else if (missingFilled.length > 0) {
      target = missingFilled[Math.floor(Math.random() * missingFilled.length)];
      targetVal = 1; // fill
    }

    if (!target) return;

    const [r, c] = target;
    applyCellValue(r, c, targetVal);
    setHintsUsed((n) => n + 1);
    setHintCell(`${r}-${c}`);
    clearTimeout(hintTimerRef.current);
    hintTimerRef.current = setTimeout(() => setHintCell(null), 1300);
  }, [gameWon, gridSize, playerGrid, solvedGrid, applyCellValue]);

  // Keyboard shortcuts: F/1 = Fill, X/2 = Mark, H = Hint, C = Check
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable
      )
        return;

      if (e.key === 'f' || e.key === 'F' || e.key === '1') {
        setTool('fill');
      } else if (e.key === 'x' || e.key === 'X' || e.key === '2') {
        setTool('mark');
      } else if (e.key === 'h' || e.key === 'H') {
        handleHint();
      } else if (e.key === 'c' || e.key === 'C') {
        handleCheckMistakes();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleHint, handleCheckMistakes]);

  // Progress & clue satisfaction stats
  const progress = useMemo(() => {
    let targetTotal = 0;
    let correctFilled = 0;
    let totalFilled = 0;
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        if (solvedGrid[r][c] === 1) targetTotal++;
        if (playerGrid[r]?.[c] === 1) {
          totalFilled++;
          if (solvedGrid[r][c] === 1) correctFilled++;
        }
      }
    }
    const pct =
      targetTotal > 0 ? Math.round((correctFilled / targetTotal) * 100) : 0;
    return { targetTotal, correctFilled, totalFilled, pct };
  }, [gridSize, playerGrid, solvedGrid]);

  const rowDone = useMemo(
    () =>
      rowClues.map((clue, r) =>
        arraysEqual(getLineRuns(playerGrid[r] || []), clue),
      ),
    [rowClues, playerGrid],
  );

  const colDone = useMemo(
    () =>
      colClues.map((clue, c) => {
        const colCells = Array.from(
          { length: gridSize },
          (_, r) => playerGrid[r]?.[c] || 0,
        );
        return arraysEqual(getLineRuns(colCells), clue);
      }),
    [colClues, playerGrid, gridSize],
  );

  const solvedInSize = useMemo(
    () => puzzlesForSize.filter((p) => solvedIds.includes(p.id)).length,
    [puzzlesForSize, solvedIds],
  );

  const sizing = CELL_SIZING[gridSize];
  const isCurrentSolvedBefore = solvedIds.includes(currentPuzzle.id);

  return (
    <StudioSurface>
      <Seo
        title="Nonogram | Fezcodex"
        description="Solve handcrafted 5x5, 7x7, and 10x10 Nonogram picture logic puzzles with fill/mark tools, hints, and mistake checking."
        keywords={[
          'Fezcodex',
          'nonogram',
          'picross',
          'picture logic',
          'puzzle game',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">GAMES · PICTURE LOGIC</p>
            <h1 className="std-title">Nonogram</h1>
            <p className="std-intro">
              Use the row and column numbers to reveal the hidden picture. Each
              number marks a run of consecutive filled squares.
            </p>
          </div>

          <div className="sapp-head-actions">
            <div className="sapp-tabs" role="group" aria-label="Grid size">
              {SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className="sapp-tab"
                  aria-pressed={gridSize === sz}
                  onClick={() => handleSizeChange(sz)}
                >
                  {sz}×{sz}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="sapp-grid">
          {/* Puzzle Stage */}
          <section
            className="sapp-stage std-flow ng-stage"
            aria-labelledby="ng-stage-heading"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="ng-stage-heading" className="sapp-sr">
              Nonogram board
            </h2>

            <div className="ng-toolbar">
              <div className="sapp-tabs" role="group" aria-label="Drawing tool">
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={tool === 'fill'}
                  onClick={() => setTool('fill')}
                >
                  <PaintBrushBroadIcon weight="bold" aria-hidden="true" /> Fill
                </button>
                <button
                  type="button"
                  className="sapp-tab"
                  aria-pressed={tool === 'mark'}
                  onClick={() => setTool('mark')}
                >
                  <XIcon weight="bold" aria-hidden="true" /> Mark X
                </button>
              </div>

              <div className="ng-tool-actions">
                <button
                  type="button"
                  className="sapp-btn-glass"
                  onClick={handleCheckMistakes}
                  disabled={gameWon}
                >
                  <CheckCircleIcon weight="bold" aria-hidden="true" /> Check
                </button>
                <button
                  type="button"
                  className="sapp-btn-glass"
                  onClick={handleHint}
                  disabled={gameWon}
                >
                  <LightbulbIcon weight="bold" aria-hidden="true" /> Hint
                </button>
                <button
                  type="button"
                  className="sapp-btn-glass"
                  onClick={handleClear}
                  disabled={progress.totalFilled === 0 && !gameWon}
                >
                  <EraserIcon weight="bold" aria-hidden="true" /> Clear
                </button>
              </div>
            </div>

            {/* Interactive Nonogram Grid */}
            <div
              className="ng-board-card"
              style={{
                '--ng-cell': sizing.cell,
                '--ng-radius': sizing.radius,
                '--ng-clue-size': sizing.clue,
              }}
              onMouseLeave={() => setHoverPos(null)}
            >
              <div
                className="ng-board-grid"
                style={{
                  gridTemplateColumns: 'auto auto',
                  gridTemplateRows: 'auto auto',
                }}
              >
                <div className="ng-corner" aria-hidden="true">
                  #{String(puzzleIdx + 1).padStart(2, '0')}
                </div>

                {/* Column clues */}
                <div
                  className="ng-col-clues"
                  style={{
                    gridTemplateColumns: `repeat(${gridSize}, auto)`,
                  }}
                >
                  {colClues.map((clues, c) => (
                    <div
                      key={`col-${c}`}
                      style={{ width: sizing.cell }}
                      className={`ng-col-clue${
                        hoverPos?.c === c ? ' is-hover' : ''
                      }${colDone[c] ? ' is-done' : ''}${
                        gridSize === 10 && c === 4 ? ' is-sep-right' : ''
                      }`}
                    >
                      {clues.map((n, idx) => (
                        <span key={idx}>{n}</span>
                      ))}
                    </div>
                  ))}
                </div>

                {/* Row clues */}
                <div
                  className="ng-row-clues"
                  style={{
                    gridTemplateRows: `repeat(${gridSize}, auto)`,
                  }}
                >
                  {rowClues.map((clues, r) => (
                    <div
                      key={`row-${r}`}
                      style={{ height: sizing.cell }}
                      className={`ng-row-clue${
                        hoverPos?.r === r ? ' is-hover' : ''
                      }${rowDone[r] ? ' is-done' : ''}${
                        gridSize === 10 && r === 4 ? ' is-sep-bottom' : ''
                      }`}
                    >
                      {clues.map((n, idx) => (
                        <span key={idx}>{n}</span>
                      ))}
                    </div>
                  ))}
                </div>

                {/* Cell grid */}
                <div
                  className="ng-cells"
                  role="grid"
                  aria-label={`${gridSize} by ${gridSize} Nonogram puzzle`}
                  style={{
                    gridTemplateColumns: `repeat(${gridSize}, auto)`,
                  }}
                >
                  {playerGrid.map((row, r) =>
                    row.map((cell, c) => {
                      const key = `${r}-${c}`;
                      const isMistake = mistakes.has(key);
                      const isHint = hintCell === key;
                      const isCrosshair =
                        !gameWon && (hoverPos?.r === r || hoverPos?.c === c);
                      const isSepRight = gridSize === 10 && c === 4;
                      const isSepBottom = gridSize === 10 && r === 4;

                      return (
                        <button
                          key={key}
                          type="button"
                          disabled={gameWon}
                          aria-label={`Row ${r + 1}, Column ${c + 1}, ${
                            cell === 1
                              ? 'filled'
                              : cell === 2
                                ? 'marked empty'
                                : 'blank'
                          }`}
                          onPointerDown={(e) => handleCellPointerDown(r, c, e)}
                          onPointerEnter={() => handleCellPointerEnter(r, c)}
                          onContextMenu={(e) => e.preventDefault()}
                          onKeyDown={(e) => handleCellKeyDown(r, c, e)}
                          className={`ng-cell${
                            gameWon
                              ? solvedGrid[r][c] === 1
                                ? ' is-won-filled'
                                : ' is-won-empty'
                              : cell === 1
                                ? ' is-filled'
                                : cell === 2
                                  ? ' is-marked'
                                  : ''
                          }${isCrosshair ? ' is-crosshair' : ''}${
                            isMistake ? ' is-mistake' : ''
                          }${isHint ? ' is-hint' : ''}${
                            isSepRight ? ' is-sep-right' : ''
                          }${isSepBottom ? ' is-sep-bottom' : ''}`}
                        >
                          {!gameWon && cell === 2 && (
                            <XIcon
                              size={gridSize === 10 ? 14 : 18}
                              weight="bold"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    }),
                  )}
                </div>
              </div>
            </div>

            {gameWon ? (
              <div className="ng-win-banner" role="status">
                <div className="ng-win-copy">
                  <TrophyIcon
                    size={28}
                    weight="fill"
                    style={{ color: 'var(--std-accent)' }}
                    aria-hidden="true"
                  />
                  <div>
                    <strong>{currentPuzzle.name}</strong>
                    <span>
                      Revealed in {gridSize}×{gridSize}
                      {hintsUsed > 0
                        ? ` · ${hintsUsed} ${hintsUsed === 1 ? 'hint' : 'hints'} used`
                        : ' · No hints used'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={handleNextPuzzle}
                >
                  Next puzzle <ArrowRightIcon weight="bold" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="ng-stage-foot">
                <span className="sapp-chip sapp-chip-neutral">
                  {isCurrentSolvedBefore
                    ? `Puzzle #${puzzleIdx + 1} · ${currentPuzzle.name}`
                    : `Puzzle #${puzzleIdx + 1} · Hidden picture`}
                </span>
                <button
                  type="button"
                  className="sapp-btn-glass"
                  onClick={handleRandomPuzzle}
                >
                  <ShuffleIcon weight="bold" aria-hidden="true" /> Random
                </button>
              </div>
            )}
          </section>

          {/* Sidebar */}
          <div className="sapp-stack">
            {/* Progress Card */}
            <section className="sapp-card" aria-labelledby="ng-progress-heading">
              <div className="sapp-card-head">
                <h2 id="ng-progress-heading">Progress</h2>
                <span
                  className={`sapp-chip ${gameWon ? 'sapp-chip-sage' : 'sapp-chip-neutral'}`}
                >
                  {gameWon ? 'Solved' : `${progress.pct}%`}
                </span>
              </div>

              <div className="ng-progress-wrap">
                <div className="ng-progress-head">
                  <span>
                    {progress.correctFilled} / {progress.targetTotal} target
                    squares
                  </span>
                  <span>{progress.pct}%</span>
                </div>
                <div
                  className="ng-progress-track"
                  role="progressbar"
                  aria-valuenow={progress.pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="ng-progress-fill"
                    style={{ width: `${progress.pct}%` }}
                  />
                </div>
              </div>

              <dl className="sapp-stats">
                <div>
                  <dt>Filled cells</dt>
                  <dd>
                    {progress.totalFilled}/{progress.targetTotal}
                  </dd>
                </div>
                <div>
                  <dt>Hints used</dt>
                  <dd>{hintsUsed}</dd>
                </div>
                <div>
                  <dt>{gridSize}×{gridSize} solved</dt>
                  <dd>
                    {solvedInSize}/{puzzlesForSize.length}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Puzzle Selector Card */}
            <section className="sapp-card" aria-labelledby="ng-picker-heading">
              <div className="sapp-card-head">
                <h2 id="ng-picker-heading">Puzzles ({gridSize}×{gridSize})</h2>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleRandomPuzzle}
                >
                  <ShuffleIcon weight="bold" aria-hidden="true" /> Surprise me
                </button>
              </div>

              <div
                className="ng-picker-grid"
                role="listbox"
                aria-label={`${gridSize} by ${gridSize} puzzles`}
              >
                {puzzlesForSize.map((p, idx) => {
                  const isSolved = solvedIds.includes(p.id);
                  const isSelected = idx === puzzleIdx;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => loadPuzzle(gridSize, idx)}
                      className={`ng-puzzle-btn${isSelected ? ' is-selected' : ''}${
                        isSolved ? ' is-solved' : ''
                      }`}
                    >
                      <span className="ng-puzzle-label">
                        {isSolved ? p.name : `Puzzle #${idx + 1}`}
                      </span>
                      {isSolved && <CheckIcon weight="bold" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Rules & Shortcuts */}
            <section className="sapp-card" aria-labelledby="ng-help-heading">
              <h2 id="ng-help-heading">How to play</h2>
              <ul className="ng-rules">
                <li>
                  Left-click (or drag) to paint with the active tool; right-click
                  always toggles an <strong>X</strong> mark.
                </li>
                <li>
                  Numbers show consecutive filled blocks in that row or column.
                  Satisfied clues turn sage automatically.
                </li>
                <li>
                  Shortcuts: <kbd className="sapp-kbd">F</kbd> Fill,{' '}
                  <kbd className="sapp-kbd">X</kbd> Mark,{' '}
                  <kbd className="sapp-kbd">C</kbd> Check,{' '}
                  <kbd className="sapp-kbd">H</kbd> Hint.
                </li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default NonogramPage;

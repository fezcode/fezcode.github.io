import React, {
  useState,
  useEffect,
  useContext,
  useCallback,
  useMemo,
} from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowCounterClockwiseIcon,
  ArrowUUpLeftIcon,
  LightbulbIcon,
  LightbulbFilamentIcon,
  SparkleIcon,
  TrophyIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { ToastContext } from '../../context/ToastContext';
import '../../styles/StudioApp.css';
import './LightsOut.css';

const GRID_SIZES = [3, 5, 7];
const BEST_STORAGE_KEY = 'fez_lights_out_best';

function loadBestMoves() {
  try {
    const raw = localStorage.getItem(BEST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function saveBestMoves(bestMap) {
  try {
    localStorage.setItem(BEST_STORAGE_KEY, JSON.stringify(bestMap));
  } catch {
    // Ignore storage quota errors
  }
}

function cloneGrid(grid) {
  return grid.map((row) => [...row]);
}

function applyToggle(grid, row, col) {
  const size = grid.length;
  const next = cloneGrid(grid);
  const coords = [
    [row, col],
    [row - 1, col],
    [row + 1, col],
    [row, col - 1],
    [row, col + 1],
  ];
  for (const [r, c] of coords) {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      next[r][c] = !next[r][c];
    }
  }
  return next;
}

function countLit(grid) {
  let count = 0;
  for (const row of grid) {
    for (const cell of row) {
      if (cell) count += 1;
    }
  }
  return count;
}

function generateSolvableBoard(size) {
  const empty = Array.from({ length: size }, () => Array(size).fill(false));
  const minPresses = size === 3 ? 3 : size === 5 ? 6 : 10;
  const maxPresses = size === 3 ? 6 : size === 5 ? 12 : 20;
  const targetPresses =
    minPresses + Math.floor(Math.random() * (maxPresses - minPresses + 1));

  // Pick distinct random cells to toggle so the puzzle is always solvable.
  const indices = Array.from({ length: size * size }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  let board = empty;
  for (let k = 0; k < targetPresses; k += 1) {
    const idx = indices[k];
    board = applyToggle(board, Math.floor(idx / size), idx % size);
  }

  // Ensure the resulting board has at least one lit lamp.
  if (countLit(board) === 0) {
    const mid = Math.floor(size / 2);
    board = applyToggle(board, mid, mid);
  }

  return board;
}

/**
 * Exact GF(2) solver for an N×N Lights Out grid (N <= 7).
 * Returns the shortest list of { r, c } presses to turn off all lights, or null.
 */
function solveLightsOut(grid) {
  const size = grid.length;
  const n = size * size;
  if (n === 0) return null;

  const rows = Array.from({ length: n }, () => new Uint8Array(n + 1));

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const idx = r * size + c;
      const row = rows[idx];
      row[idx] = 1;
      if (r > 0) row[(r - 1) * size + c] = 1;
      if (r < size - 1) row[(r + 1) * size + c] = 1;
      if (c > 0) row[r * size + (c - 1)] = 1;
      if (c < size - 1) row[r * size + (c + 1)] = 1;
      row[n] = grid[r][c] ? 1 : 0;
    }
  }

  const pivotCol = [];
  const isPivotCol = new Uint8Array(n);
  let pivotRow = 0;

  for (let col = 0; col < n && pivotRow < n; col += 1) {
    let found = -1;
    for (let r = pivotRow; r < n; r += 1) {
      if (rows[r][col] === 1) {
        found = r;
        break;
      }
    }
    if (found === -1) continue;

    if (found !== pivotRow) {
      const tmp = rows[pivotRow];
      rows[pivotRow] = rows[found];
      rows[found] = tmp;
    }

    const pRow = rows[pivotRow];
    for (let r = 0; r < n; r += 1) {
      if (r !== pivotRow && rows[r][col] === 1) {
        const target = rows[r];
        for (let k = col; k <= n; k += 1) {
          target[k] ^= pRow[k];
        }
      }
    }

    pivotCol[pivotRow] = col;
    isPivotCol[col] = 1;
    pivotRow += 1;
  }

  for (let r = pivotRow; r < n; r += 1) {
    if (rows[r][n] === 1) return null;
  }

  const particular = new Uint8Array(n);
  for (let r = 0; r < pivotRow; r += 1) {
    if (rows[r][n] === 1) {
      particular[pivotCol[r]] = 1;
    }
  }

  const freeCols = [];
  for (let col = 0; col < n; col += 1) {
    if (!isPivotCol[col]) freeCols.push(col);
  }

  const nullBasis = freeCols.map((fCol) => {
    const vec = new Uint8Array(n);
    vec[fCol] = 1;
    for (let r = 0; r < pivotRow; r += 1) {
      if (rows[r][fCol] === 1) {
        vec[pivotCol[r]] = 1;
      }
    }
    return vec;
  });

  const countOnes = (arr) => {
    let sum = 0;
    for (let i = 0; i < arr.length; i += 1) sum += arr[i];
    return sum;
  };

  // Search nullspace combinations (0 for 3×3/7×7, 4 for 5×5) for minimum moves.
  const comboLimit = 1 << Math.min(nullBasis.length, 6);
  let bestVec = particular;
  let bestCount = countOnes(particular);

  for (let c = 1; c < comboLimit; c += 1) {
    const candidate = new Uint8Array(particular);
    for (let b = 0; b < nullBasis.length; b += 1) {
      if ((c & (1 << b)) !== 0) {
        const basis = nullBasis[b];
        for (let i = 0; i < n; i += 1) candidate[i] ^= basis[i];
      }
    }
    const cnt = countOnes(candidate);
    if (cnt < bestCount) {
      bestCount = cnt;
      bestVec = candidate;
    }
  }

  const moves = [];
  for (let idx = 0; idx < n; idx += 1) {
    if (bestVec[idx] === 1) {
      moves.push({ r: Math.floor(idx / size), c: idx % size });
    }
  }
  return moves;
}

const LightsOutPage = () => {
  const { addToast } = useContext(ToastContext);

  const [gridSize, setGridSize] = useState(5);
  const [initialGrid, setInitialGrid] = useState(() =>
    generateSolvableBoard(5),
  );
  const [grid, setGrid] = useState(() => cloneGrid(initialGrid));
  const [history, setHistory] = useState([]);
  const [solved, setSolved] = useState(false);
  const [hintTile, setHintTile] = useState(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const [bestMoves, setBestMoves] = useState(loadBestMoves);

  const moves = history.length;
  const litCount = useMemo(() => countLit(grid), [grid]);
  const currentBest = bestMoves[gridSize] ?? null;

  const startNewPuzzle = useCallback((size) => {
    const nextBoard = generateSolvableBoard(size);
    setInitialGrid(nextBoard);
    setGrid(cloneGrid(nextBoard));
    setHistory([]);
    setSolved(false);
    setHintTile(null);
    setHintsUsed(0);
    setIsNewBest(false);
  }, []);

  const handleSizeChange = (size) => {
    if (size === gridSize) return;
    setGridSize(size);
    startNewPuzzle(size);
  };

  const handleResetSame = useCallback(() => {
    setGrid(cloneGrid(initialGrid));
    setHistory([]);
    setSolved(false);
    setHintTile(null);
    setHintsUsed(0);
    setIsNewBest(false);
  }, [initialGrid]);

  const handleTileClick = useCallback(
    (row, col) => {
      if (solved) return;
      const nextGrid = applyToggle(grid, row, col);
      const nextMoves = history.length + 1;

      setHistory((prev) => [...prev, { row, col }]);
      setGrid(nextGrid);
      setHintTile(null);

      if (countLit(nextGrid) === 0) {
        setSolved(true);
        const prevBest = bestMoves[gridSize];
        const beatBest = prevBest === undefined || nextMoves < prevBest;
        if (beatBest) {
          const updated = { ...bestMoves, [gridSize]: nextMoves };
          setBestMoves(updated);
          saveBestMoves(updated);
          setIsNewBest(true);
        }
        addToast({
          message: beatBest
            ? `Solved in ${nextMoves} moves — new ${gridSize}×${gridSize} best!`
            : `Puzzle solved in ${nextMoves} moves!`,
          type: 'success',
        });
      }
    },
    [solved, grid, history.length, bestMoves, gridSize, addToast],
  );

  const handleUndo = useCallback(() => {
    if (solved || history.length === 0) return;
    const last = history[history.length - 1];
    setGrid((prev) => applyToggle(prev, last.row, last.col));
    setHistory((prev) => prev.slice(0, -1));
    setHintTile(null);
  }, [solved, history]);

  const handleHint = useCallback(() => {
    if (solved) return;
    const solution = solveLightsOut(grid);
    if (!solution || solution.length === 0) return;
    setHintTile(solution[0]);
    setHintsUsed((prev) => prev + 1);
  }, [solved, grid]);

  // Keyboard shortcuts: Z to undo, H for hint, R to reset current puzzle.
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable
      )
        return;

      if (
        (e.key === 'z' || e.key === 'Z') &&
        (e.ctrlKey || (!e.ctrlKey && !e.shiftKey))
      ) {
        if (!solved && history.length > 0) {
          e.preventDefault();
          handleUndo();
        }
      } else if (!e.ctrlKey && (e.key === 'h' || e.key === 'H')) {
        if (!solved) {
          e.preventDefault();
          handleHint();
        }
      } else if (!e.ctrlKey && (e.key === 'r' || e.key === 'R')) {
        if (history.length > 0) {
          e.preventDefault();
          handleResetSame();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [solved, history.length, handleUndo, handleHint, handleResetSame]);

  const iconSize = gridSize === 7 ? 20 : gridSize === 5 ? 26 : 34;

  return (
    <StudioSurface>
      <Seo
        title="Lights Out | Fezcodex"
        description="Turn off every lamp on the board in this classic logic puzzle with 3x3, 5x5, and 7x7 grids, undo history, and built-in hints."
        keywords={['Fezcodex', 'lights out', 'puzzle', 'logic', 'game']}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">PUZZLE · LOGIC</p>
            <h1 className="std-title">Lights out</h1>
            <p className="std-intro">
              Switch off every lamp on the board. Tapping a tile flips its own
              light along with the four neighbors directly touching it.
            </p>
          </div>
          <div className="sapp-head-actions">
            <div className="sapp-tabs" role="group" aria-label="Grid size">
              {GRID_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  className="sapp-tab"
                  aria-pressed={gridSize === size}
                  onClick={() => handleSizeChange(size)}
                >
                  {size}×{size}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="sapp-grid">
          <section
            className="sapp-stage std-flow lo-stage"
            aria-labelledby="lo-board-heading"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="lo-board-heading" className="sapp-sr">
              Puzzle board
            </h2>

            <div className="lo-stage-bar">
              <span
                className={`sapp-chip ${solved ? 'sapp-chip-sage' : 'sapp-chip-brass'}`}
              >
                <LightbulbIcon weight="fill" size={14} aria-hidden="true" />
                {solved
                  ? 'All lights off'
                  : `${litCount} ${litCount === 1 ? 'light' : 'lights'} left`}
              </span>
              <span className="sapp-chip sapp-chip-neutral">
                Moves: {moves}
              </span>
            </div>

            <div className="lo-board-shell">
              <div
                className={`lo-board is-${gridSize}`}
                style={{
                  gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                }}
                role="grid"
                aria-label={`${gridSize} by ${gridSize} lights out board`}
              >
                {grid.map((row, r) =>
                  row.map((isLit, c) => {
                    const isHint =
                      hintTile && hintTile.r === r && hintTile.c === c;
                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        onClick={() => handleTileClick(r, c)}
                        disabled={solved}
                        aria-label={`Row ${r + 1} column ${c + 1}, ${isLit ? 'lit' : 'off'}${isHint ? ', suggested move' : ''}`}
                        aria-pressed={isLit}
                        className={`lo-tile${isLit ? ' is-lit' : ''}${isHint ? ' is-hint' : ''}`}
                      >
                        {isLit ? (
                          <LightbulbFilamentIcon
                            size={iconSize}
                            weight="fill"
                            aria-hidden="true"
                          />
                        ) : (
                          <span className="lo-tile-dot" aria-hidden="true" />
                        )}
                        {isHint && (
                          <span className="lo-tile-badge" aria-hidden="true" />
                        )}
                      </button>
                    );
                  }),
                )}
              </div>

              {solved && (
                <div className="lo-victory" role="status" aria-live="polite">
                  <div className="lo-victory-copy">
                    <p className="lo-victory-title">
                      Board cleared in {moves}{' '}
                      {moves === 1 ? 'move' : 'moves'}
                    </p>
                    <p className="lo-victory-sub">
                      {isNewBest
                        ? `New personal best for ${gridSize}×${gridSize}.`
                        : hintsUsed > 0
                          ? `Solved with ${hintsUsed} ${hintsUsed === 1 ? 'hint' : 'hints'}.`
                          : 'Clean solve with zero hints.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="sapp-btn-sage"
                    onClick={() => startNewPuzzle(gridSize)}
                  >
                    <ArrowCounterClockwiseIcon
                      weight="bold"
                      size={16}
                      aria-hidden="true"
                    />
                    Next puzzle
                  </button>
                </div>
              )}
            </div>

            <div className="lo-stage-actions">
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={handleUndo}
                disabled={solved || history.length === 0}
              >
                <ArrowUUpLeftIcon weight="bold" size={16} aria-hidden="true" />
                Undo
              </button>
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={handleHint}
                disabled={solved}
              >
                <SparkleIcon weight="fill" size={16} aria-hidden="true" />
                Hint
              </button>
              <button
                type="button"
                className="sapp-btn-glass"
                onClick={handleResetSame}
                disabled={history.length === 0}
              >
                <ArrowCounterClockwiseIcon
                  weight="bold"
                  size={16}
                  aria-hidden="true"
                />
                Restart
              </button>
              <button
                type="button"
                className="sapp-btn-main"
                onClick={() => startNewPuzzle(gridSize)}
              >
                New puzzle
              </button>
            </div>
          </section>

          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="lo-stats-heading">
              <div className="sapp-card-head">
                <h2 id="lo-stats-heading">Scoreboard</h2>
                {currentBest !== null && (
                  <span className="sapp-chip sapp-chip-sage">
                    <TrophyIcon weight="fill" size={14} aria-hidden="true" />
                    Best {gridSize}×{gridSize}: {currentBest}
                  </span>
                )}
              </div>

              <dl className="sapp-stats">
                <div>
                  <dt>Moves</dt>
                  <dd>{moves}</dd>
                </div>
                <div>
                  <dt>Lights on</dt>
                  <dd>{litCount}</dd>
                </div>
                <div>
                  <dt>Best ({gridSize}×{gridSize})</dt>
                  <dd>{currentBest !== null ? currentBest : '—'}</dd>
                </div>
                <div>
                  <dt>Hints used</dt>
                  <dd>{hintsUsed}</dd>
                </div>
              </dl>

              <div className="sapp-sunken">
                <span className="sapp-label">Personal bests by board</span>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '8px',
                    marginTop: '6px',
                  }}
                >
                  {GRID_SIZES.map((size) => (
                    <span
                      key={size}
                      className={`sapp-chip ${size === gridSize ? 'sapp-chip-brass' : 'sapp-chip-neutral'}`}
                    >
                      {size}×{size}:{' '}
                      {bestMoves[size] !== undefined
                        ? `${bestMoves[size]} moves`
                        : '—'}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="lo-how-heading">
              <h2 id="lo-how-heading">How to play</h2>
              <ul className="lo-rules">
                <li>
                  <span className="lo-rule-num">1</span>
                  <span>
                    Turn off every glowing lamp on the grid to complete the
                    puzzle.
                  </span>
                </li>
                <li>
                  <span className="lo-rule-num">2</span>
                  <span>
                    Clicking a tile toggles itself and its four orthogonal
                    neighbors (up, down, left, right).
                  </span>
                </li>
                <li>
                  <span className="lo-rule-num">3</span>
                  <span>
                    Every generated puzzle is guaranteed solvable. Use{' '}
                    <strong>Hint</strong> if you get stuck, or{' '}
                    <strong>Restart</strong> to retry the same layout in fewer
                    moves.
                  </span>
                </li>
              </ul>

              <div className="lo-keys">
                <span>
                  <kbd className="sapp-kbd">Z</kbd> Undo
                </span>
                <span>
                  <kbd className="sapp-kbd">H</kbd> Hint
                </span>
                <span>
                  <kbd className="sapp-kbd">R</kbd> Restart
                </span>
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default LightsOutPage;

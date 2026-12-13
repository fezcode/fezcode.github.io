import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowCounterClockwiseIcon,
  ArrowUUpLeftIcon,
  TrophyIcon,
  UsersIcon,
  RobotIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import { useAnimation } from '../../context/AnimationContext';
import '../../styles/StudioApp.css';
import './ConnectFour.css';

// ---------------------------------------------------------------------------
// Connect Four, in the Studio (Daylight) style: sage vs terracotta discs on a
// tactile ivory board set over the Studio colour-field stage. Supports Pass &
// Play or 3-tier AI (Easy / Medium / Hard alpha-beta minimax), hover column
// previews, undo history, win-line highlighting, keyboard controls, and a
// persistent scoreboard.
// ---------------------------------------------------------------------------

const ROWS = 6;
const COLS = 7;
const COL_ORDER = [3, 2, 4, 1, 5, 0, 6];
const STORAGE_KEY = 'fezcodex_c4_scores_v1';

const DIFFICULTIES = [
  {
    id: 'easy',
    label: 'Easy',
    desc: 'Relaxed opponent that occasionally misses blocks.',
  },
  {
    id: 'medium',
    label: 'Medium',
    desc: 'Spots immediate threats and looks a couple of moves ahead.',
  },
  {
    id: 'hard',
    label: 'Hard',
    desc: 'Deep lookahead with center control and fork detection.',
  },
];

const createEmptyBoard = () =>
  Array.from({ length: ROWS }, () => Array(COLS).fill(0));

const cloneBoard = (board) => board.map((row) => [...row]);

const getLandingRow = (board, col) => {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) return r;
  }
  return -1;
};

const checkWin = (board, row, col, player) => {
  const directions = [
    [0, 1], // horizontal
    [1, 0], // vertical
    [1, 1], // diagonal down-right
    [1, -1], // diagonal down-left
  ];

  for (const [dr, dc] of directions) {
    const cells = [[row, col]];

    for (let i = 1; i < 4; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r][c] === player) {
        cells.push([r, c]);
      } else {
        break;
      }
    }

    for (let i = 1; i < 4; i++) {
      const r = row - dr * i;
      const c = col - dc * i;
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r][c] === player) {
        cells.push([r, c]);
      } else {
        break;
      }
    }

    if (cells.length >= 4) {
      cells.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      return cells;
    }
  }
  return null;
};

const isBoardFull = (board) =>
  board[0].every((cell) => cell !== 0);

const hasAnyWin = (board, player) => {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== player) continue;
      if (
        c + 3 < COLS &&
        board[r][c + 1] === player &&
        board[r][c + 2] === player &&
        board[r][c + 3] === player
      )
        return true;
      if (
        r + 3 < ROWS &&
        board[r + 1][c] === player &&
        board[r + 2][c] === player &&
        board[r + 3][c] === player
      )
        return true;
      if (
        r + 3 < ROWS &&
        c + 3 < COLS &&
        board[r + 1][c + 1] === player &&
        board[r + 2][c + 2] === player &&
        board[r + 3][c + 3] === player
      )
        return true;
      if (
        r + 3 < ROWS &&
        c - 3 >= 0 &&
        board[r + 1][c - 1] === player &&
        board[r + 2][c - 2] === player &&
        board[r + 3][c - 3] === player
      )
        return true;
    }
  }
  return false;
};

const scoreWindow = (w, aiPlayer, humanPlayer) => {
  let aiCount = 0;
  let humanCount = 0;
  let emptyCount = 0;
  for (let i = 0; i < 4; i++) {
    if (w[i] === aiPlayer) aiCount++;
    else if (w[i] === humanPlayer) humanCount++;
    else emptyCount++;
  }
  if (aiCount === 4) return 1000;
  if (aiCount === 3 && emptyCount === 1) return 12;
  if (aiCount === 2 && emptyCount === 2) return 3;
  if (humanCount === 3 && emptyCount === 1) return -14;
  if (humanCount === 2 && emptyCount === 2) return -3;
  return 0;
};

const evaluateBoard = (board, aiPlayer, humanPlayer) => {
  let score = 0;
  const centerCol = Math.floor(COLS / 2);
  let centerCount = 0;
  for (let r = 0; r < ROWS; r++) {
    if (board[r][centerCol] === aiPlayer) centerCount++;
  }
  score += centerCount * 4;

  // Horizontal
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS - 3; c++) {
      score += scoreWindow(
        [board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]],
        aiPlayer,
        humanPlayer,
      );
    }
  }
  // Vertical
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS - 3; r++) {
      score += scoreWindow(
        [board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]],
        aiPlayer,
        humanPlayer,
      );
    }
  }
  // Positive diagonal
  for (let r = 0; r < ROWS - 3; r++) {
    for (let c = 0; c < COLS - 3; c++) {
      score += scoreWindow(
        [
          board[r][c],
          board[r + 1][c + 1],
          board[r + 2][c + 2],
          board[r + 3][c + 3],
        ],
        aiPlayer,
        humanPlayer,
      );
    }
  }
  // Negative diagonal
  for (let r = 0; r < ROWS - 3; r++) {
    for (let c = 3; c < COLS; c++) {
      score += scoreWindow(
        [
          board[r][c],
          board[r + 1][c - 1],
          board[r + 2][c - 2],
          board[r + 3][c - 3],
        ],
        aiPlayer,
        humanPlayer,
      );
    }
  }
  return score;
};

const getValidColumns = (board) =>
  COL_ORDER.filter((col) => board[0][col] === 0);

const minimax = (
  board,
  depth,
  alpha,
  beta,
  maximizing,
  aiPlayer,
  humanPlayer,
) => {
  const validCols = getValidColumns(board);
  const aiWon = hasAnyWin(board, aiPlayer);
  const humanWon = hasAnyWin(board, humanPlayer);

  if (aiWon) return { col: null, score: 100000 + depth };
  if (humanWon) return { col: null, score: -100000 - depth };
  if (validCols.length === 0) return { col: null, score: 0 };
  if (depth === 0) {
    return { col: null, score: evaluateBoard(board, aiPlayer, humanPlayer) };
  }

  let a = alpha;
  let b = beta;

  if (maximizing) {
    let bestScore = -Infinity;
    let bestCol = validCols[0];
    for (const col of validCols) {
      const row = getLandingRow(board, col);
      board[row][col] = aiPlayer;
      const { score } = minimax(
        board,
        depth - 1,
        a,
        b,
        false,
        aiPlayer,
        humanPlayer,
      );
      board[row][col] = 0;
      if (score > bestScore) {
        bestScore = score;
        bestCol = col;
      }
      a = Math.max(a, bestScore);
      if (a >= b) break;
    }
    return { col: bestCol, score: bestScore };
  }

  let bestScore = Infinity;
  let bestCol = validCols[0];
  for (const col of validCols) {
    const row = getLandingRow(board, col);
    board[row][col] = humanPlayer;
    const { score } = minimax(
      board,
      depth - 1,
      a,
      b,
      true,
      aiPlayer,
      humanPlayer,
    );
    board[row][col] = 0;
    if (score < bestScore) {
      bestScore = score;
      bestCol = col;
    }
    b = Math.min(b, bestScore);
    if (a >= b) break;
  }
  return { col: bestCol, score: bestScore };
};

const pickAiMove = (board, difficulty) => {
  const validCols = getValidColumns(board);
  if (validCols.length === 0) return -1;

  const work = cloneBoard(board);
  const aiPlayer = 2;
  const humanPlayer = 1;

  // Immediate winning move check for Medium and Hard (and sometimes Easy)
  if (difficulty !== 'easy' || Math.random() > 0.35) {
    for (const col of validCols) {
      const r = getLandingRow(work, col);
      work[r][col] = aiPlayer;
      const wins = checkWin(work, r, col, aiPlayer);
      work[r][col] = 0;
      if (wins) return col;
    }
  }

  // Immediate block check
  if (difficulty !== 'easy' || Math.random() > 0.5) {
    for (const col of validCols) {
      const r = getLandingRow(work, col);
      work[r][col] = humanPlayer;
      const blocks = checkWin(work, r, col, humanPlayer);
      work[r][col] = 0;
      if (blocks) return col;
    }
  }

  if (difficulty === 'easy') {
    return validCols[Math.floor(Math.random() * validCols.length)];
  }

  const depth = difficulty === 'medium' ? 2 : 5;
  const { col } = minimax(
    work,
    depth,
    -Infinity,
    Infinity,
    true,
    aiPlayer,
    humanPlayer,
  );
  return col ?? validCols[0];
};

const DEFAULT_SCORES = {
  pvp: { p1: 0, p2: 0, draws: 0 },
  ai: { p1: 0, p2: 0, draws: 0 },
};

const loadScores = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SCORES;
    const parsed = JSON.parse(raw);
    return {
      pvp: { ...DEFAULT_SCORES.pvp, ...(parsed.pvp || {}) },
      ai: { ...DEFAULT_SCORES.ai, ...(parsed.ai || {}) },
    };
  } catch {
    return DEFAULT_SCORES;
  }
};

const ConnectFourPage = () => {
  const { addToast } = useToast();
  const { reduceMotion } = useAnimation();

  const [mode, setMode] = useState('ai'); // 'ai' | 'pvp'
  const [difficulty, setDifficulty] = useState('medium'); // 'easy' | 'medium' | 'hard'
  const [board, setBoard] = useState(createEmptyBoard);
  const [history, setHistory] = useState([]); // [{ row, col, player }]
  const [currentPlayer, setCurrentPlayer] = useState(1); // 1 = Sage, 2 = Terracotta / AI
  const [winner, setWinner] = useState(null); // null | 1 | 2 | 'Draw'
  const [winningCells, setWinningCells] = useState([]);
  const [hoverCol, setHoverCol] = useState(3);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [scores, setScores] = useState(loadScores);

  const aiTimerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
    } catch {
      // Ignore storage quota errors
    }
  }, [scores]);

  const clearAiTimer = useCallback(() => {
    if (aiTimerRef.current) {
      clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearAiTimer, [clearAiTimer]);

  const startNewGame = useCallback(() => {
    clearAiTimer();
    setBoard(createEmptyBoard());
    setHistory([]);
    setCurrentPlayer(1);
    setWinner(null);
    setWinningCells([]);
    setIsAiThinking(false);
  }, [clearAiTimer]);

  const handleModeChange = (nextMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    startNewGame();
  };

  const handleDifficultyChange = (nextDiff) => {
    if (nextDiff === difficulty) return;
    setDifficulty(nextDiff);
    if (history.length > 0 || winner) {
      startNewGame();
    }
  };

  const p1Name = mode === 'ai' ? 'You' : 'Player 1';
  const p2Name =
    mode === 'ai'
      ? `AI (${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)})`
      : 'Player 2';

  const commitMove = useCallback(
    (colIndex, actingPlayer, currentBoard) => {
      const rowIndex = getLandingRow(currentBoard, colIndex);
      if (rowIndex === -1) return false;

      const nextBoard = cloneBoard(currentBoard);
      nextBoard[rowIndex][colIndex] = actingPlayer;
      setBoard(nextBoard);
      setHistory((prev) => [
        ...prev,
        { row: rowIndex, col: colIndex, player: actingPlayer },
      ]);

      const winCells = checkWin(nextBoard, rowIndex, colIndex, actingPlayer);
      if (winCells) {
        setWinner(actingPlayer);
        setWinningCells(winCells);
        setScores((prev) => ({
          ...prev,
          [mode]: {
            ...prev[mode],
            [actingPlayer === 1 ? 'p1' : 'p2']:
              prev[mode][actingPlayer === 1 ? 'p1' : 'p2'] + 1,
          },
        }));
        const winnerLabel =
          actingPlayer === 1 ? p1Name : mode === 'ai' ? 'AI' : 'Player 2';
        addToast({
          message:
            winnerLabel === 'You'
              ? 'You win — four in a row!'
              : `${winnerLabel} wins!`,
          type: 'success',
        });
      } else if (isBoardFull(nextBoard)) {
        setWinner('Draw');
        setScores((prev) => ({
          ...prev,
          [mode]: {
            ...prev[mode],
            draws: prev[mode].draws + 1,
          },
        }));
        addToast({ message: "It's a draw!", type: 'info' });
      } else {
        setCurrentPlayer(actingPlayer === 1 ? 2 : 1);
      }
      return true;
    },
    [addToast, mode, p1Name],
  );

  const handleColumnClick = useCallback(
    (colIndex) => {
      if (winner || isAiThinking) return;
      if (mode === 'ai' && currentPlayer === 2) return;

      const rowIndex = getLandingRow(board, colIndex);
      if (rowIndex === -1) {
        addToast({ message: 'That column is full.', type: 'warning' });
        return;
      }

      commitMove(colIndex, currentPlayer, board);
    },
    [winner, isAiThinking, mode, currentPlayer, board, addToast, commitMove],
  );

  // Trigger AI move when it is player 2's turn in AI mode
  useEffect(() => {
    if (mode !== 'ai' || currentPlayer !== 2 || winner) return undefined;

    setIsAiThinking(true);
    aiTimerRef.current = setTimeout(() => {
      const col = pickAiMove(board, difficulty);
      setIsAiThinking(false);
      if (col !== -1) {
        commitMove(col, 2, board);
      }
    }, 360);

    return () => clearAiTimer();
  }, [mode, currentPlayer, winner, board, difficulty, commitMove, clearAiTimer]);

  const handleUndo = useCallback(() => {
    if (history.length === 0 || isAiThinking) return;
    clearAiTimer();

    const stepsToUndo =
      mode === 'ai' && currentPlayer === 1 && !winner && history.length >= 2
        ? 2
        : mode === 'ai' && winner === 2 && history.length >= 2
          ? 2
          : 1;

    // If undoing a completed game, revert the awarded scoreboard tally
    if (winner) {
      setScores((prev) => ({
        ...prev,
        [mode]: {
          ...prev[mode],
          p1: winner === 1 ? Math.max(0, prev[mode].p1 - 1) : prev[mode].p1,
          p2: winner === 2 ? Math.max(0, prev[mode].p2 - 1) : prev[mode].p2,
          draws:
            winner === 'Draw'
              ? Math.max(0, prev[mode].draws - 1)
              : prev[mode].draws,
        },
      }));
    }

    const nextHistory = history.slice(0, history.length - stepsToUndo);
    const nextBoard = createEmptyBoard();
    for (const move of nextHistory) {
      nextBoard[move.row][move.col] = move.player;
    }

    const lastPlayer =
      nextHistory.length > 0 ? nextHistory[nextHistory.length - 1].player : 2;
    setBoard(nextBoard);
    setHistory(nextHistory);
    setWinner(null);
    setWinningCells([]);
    setCurrentPlayer(lastPlayer === 1 ? 2 : 1);
  }, [history, isAiThinking, clearAiTimer, mode, currentPlayer, winner]);

  const handleResetScores = () => {
    setScores((prev) => ({
      ...prev,
      [mode]: { p1: 0, p2: 0, draws: 0 },
    }));
    addToast({ message: 'Scoreboard cleared.', type: 'info' });
  };

  // Keyboard support: 1-7 drop, Left/Right move preview, Enter/Space drop, Z undo
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable
      )
        return;

      if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || !e.shiftKey)) {
        if (history.length > 0 && !isAiThinking) {
          e.preventDefault();
          handleUndo();
        }
        return;
      }

      if (e.ctrlKey) return;

      if (e.key >= '1' && e.key <= '7') {
        const col = Number(e.key) - 1;
        setHoverCol(col);
        handleColumnClick(col);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setHoverCol((c) => (c - 1 + COLS) % COLS);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setHoverCol((c) => (c + 1) % COLS);
      } else if (e.key === 'Enter' || e.code === 'Space') {
        if (tag === 'button' || tag === 'a') return;
        if (!winner) {
          e.preventDefault();
          handleColumnClick(hoverCol);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleColumnClick, handleUndo, hoverCol, history.length, isAiThinking, winner]);

  const winningSet = useMemo(
    () => new Set(winningCells.map(([r, c]) => `${r}-${c}`)),
    [winningCells],
  );

  const lastMove = history.length > 0 ? history[history.length - 1] : null;
  const canInteract = !winner && !isAiThinking && !(mode === 'ai' && currentPlayer === 2);
  const previewLandingRow =
    canInteract && hoverCol !== null ? getLandingRow(board, hoverCol) : -1;

  const activeScores = scores[mode];
  const activeDiffInfo =
    DIFFICULTIES.find((d) => d.id === difficulty) || DIFFICULTIES[1];

  // SVG line coordinates across the 7x6 grid in 0..100 viewBox space
  const winLineCoords = useMemo(() => {
    if (winningCells.length < 4) return null;
    const first = winningCells[0];
    const last = winningCells[winningCells.length - 1];
    return {
      x1: ((first[1] + 0.5) / COLS) * 100,
      y1: ((first[0] + 0.5) / ROWS) * 100,
      x2: ((last[1] + 0.5) / COLS) * 100,
      y2: ((last[0] + 0.5) / ROWS) * 100,
    };
  }, [winningCells]);

  const statusText = winner
    ? winner === 'Draw'
      ? 'Draw game'
      : winner === 1
        ? mode === 'ai'
          ? 'You win!'
          : 'Player 1 wins!'
        : mode === 'ai'
          ? 'AI wins'
          : 'Player 2 wins!'
    : isAiThinking
      ? 'AI is thinking…'
      : currentPlayer === 1
        ? mode === 'ai'
          ? 'Your turn'
          : "Player 1's turn"
        : "Player 2's turn";

  return (
    <StudioSurface>
      <Seo
        title="Connect Four | Fezcodex"
        description="Play classic Connect Four in your browser against a friend or an adjustable AI."
        keywords={[
          'Connect Four',
          'Fezcodex',
          'board game',
          'strategy',
          'AI game',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">GAMES · STRATEGY</p>
            <h1 className="std-title">Connect Four</h1>
            <p className="std-intro">
              Drop discs into the grid and line up four in a row—horizontally,
              vertically, or diagonally—before your opponent does.
            </p>
          </div>

          <div className="sapp-head-actions">
            <div className="sapp-tabs" role="group" aria-label="Game mode">
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={mode === 'ai'}
                onClick={() => handleModeChange('ai')}
              >
                <RobotIcon weight="bold" aria-hidden="true" /> vs AI
              </button>
              <button
                type="button"
                className="sapp-tab"
                aria-pressed={mode === 'pvp'}
                onClick={() => handleModeChange('pvp')}
              >
                <UsersIcon weight="bold" aria-hidden="true" /> Pass &amp; play
              </button>
            </div>
          </div>
        </header>

        <div className="sapp-grid">
          {/* Board Stage */}
          <section
            className="sapp-stage std-flow c4-stage"
            aria-labelledby="c4-stage-heading"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="c4-stage-heading" className="sapp-sr">
              Game board
            </h2>

            <div className="c4-stage-bar">
              <div
                className={`c4-turn-pill${winner ? ' is-win' : ''}`}
                aria-live="polite"
              >
                {winner ? (
                  <TrophyIcon weight="fill" aria-hidden="true" />
                ) : (
                  <span
                    className={`c4-dot ${currentPlayer === 1 ? 'is-p1' : 'is-p2'}`}
                    aria-hidden="true"
                  />
                )}
                <span>{statusText}</span>
              </div>

              <span className="c4-move-badge">
                Move {history.length} / {ROWS * COLS}
              </span>
            </div>

            <div
              className="c4-board-shell"
              onMouseLeave={() => {
                // Keep hoverCol for keyboard focus, no jarring jump
              }}
            >
              {/* Column preview rail */}
              <div className="c4-preview-rail" aria-hidden="true">
                {Array.from({ length: COLS }, (_, colIdx) => {
                  const isFull = board[0][colIdx] !== 0;
                  const showPreview =
                    canInteract && !isFull && hoverCol === colIdx;
                  return (
                    <button
                      key={`preview-${colIdx}`}
                      type="button"
                      tabIndex={-1}
                      disabled={!canInteract || isFull}
                      className={`c4-preview-slot${showPreview ? ' is-active' : ''}`}
                      onMouseEnter={() => setHoverCol(colIdx)}
                      onClick={() => handleColumnClick(colIdx)}
                    >
                      <span className="c4-preview-col-num">{colIdx + 1}</span>
                      <span
                        className={`c4-preview-disc ${currentPlayer === 1 ? 'is-p1' : 'is-p2'}${showPreview ? ' is-visible' : ''}`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Tactile board grid */}
              <div className="c4-board-frame">
                <div
                  className="c4-grid"
                  role="grid"
                  aria-label="Connect Four 7 by 6 grid"
                >
                  {board.map((row, rowIndex) =>
                    row.map((cell, colIndex) => {
                      const key = `${rowIndex}-${colIndex}`;
                      const isWinnerCell = winningSet.has(key);
                      const isLast =
                        lastMove &&
                        lastMove.row === rowIndex &&
                        lastMove.col === colIndex;
                      const isColHover =
                        canInteract &&
                        hoverCol === colIndex &&
                        board[0][colIndex] === 0;
                      const isLanding =
                        isColHover && previewLandingRow === rowIndex;
                      const isFull = board[0][colIndex] !== 0;

                      return (
                        <button
                          key={key}
                          type="button"
                          disabled={!canInteract || isFull}
                          aria-label={`Column ${colIndex + 1}, row ${rowIndex + 1}${
                            cell === 1
                              ? `, ${p1Name} disc`
                              : cell === 2
                                ? `, ${p2Name} disc`
                                : ', empty'
                          }`}
                          onMouseEnter={() => setHoverCol(colIndex)}
                          onFocus={() => setHoverCol(colIndex)}
                          onClick={() => handleColumnClick(colIndex)}
                          className={`c4-cell${isColHover && cell === 0 ? ' is-col-hover' : ''}${
                            isLanding
                              ? currentPlayer === 1
                                ? ' is-landing-p1'
                                : ' is-landing-p2'
                              : ''
                          }`}
                        >
                          {cell !== 0 && (
                            <motion.span
                              initial={
                                reduceMotion
                                  ? false
                                  : { y: -(rowIndex + 1) * 44, opacity: 0.5 }
                              }
                              animate={{ y: 0, opacity: 1 }}
                              transition={
                                reduceMotion
                                  ? { duration: 0 }
                                  : {
                                      type: 'spring',
                                      damping: 22,
                                      stiffness: 260,
                                    }
                              }
                              className={`c4-disc ${cell === 1 ? 'is-p1' : 'is-p2'}${
                                winner && winner !== 'Draw'
                                  ? isWinnerCell
                                    ? ' is-winner'
                                    : ' is-dimmed'
                                  : ''
                              }`}
                            >
                              {isLast && !winner && (
                                <span
                                  className="c4-last-pip"
                                  aria-hidden="true"
                                />
                              )}
                            </motion.span>
                          )}
                        </button>
                      );
                    }),
                  )}

                  {winLineCoords && (
                    <svg
                      className="c4-win-svg"
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <line
                        className="c4-win-line"
                        x1={winLineCoords.x1}
                        y1={winLineCoords.y1}
                        x2={winLineCoords.x2}
                        y2={winLineCoords.y2}
                      />
                    </svg>
                  )}
                </div>
              </div>
            </div>

            <div className="c4-stage-foot">
              <div className="c4-stage-actions">
                <button
                  type="button"
                  className="sapp-btn-glass"
                  onClick={handleUndo}
                  disabled={history.length === 0 || isAiThinking}
                >
                  <ArrowUUpLeftIcon weight="bold" aria-hidden="true" /> Undo
                </button>
                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={startNewGame}
                >
                  <ArrowCounterClockwiseIcon
                    weight="bold"
                    aria-hidden="true"
                  />{' '}
                  {winner ? 'Play again' : 'New game'}
                </button>
              </div>
            </div>
          </section>

          {/* Sidebar */}
          <div className="sapp-stack">
            {/* Scoreboard */}
            <section className="sapp-card" aria-labelledby="c4-score-heading">
              <div className="sapp-card-head">
                <h2 id="c4-score-heading">Scoreboard</h2>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleResetScores}
                  disabled={
                    activeScores.p1 === 0 &&
                    activeScores.p2 === 0 &&
                    activeScores.draws === 0
                  }
                >
                  <TrashIcon weight="bold" aria-hidden="true" /> Reset
                </button>
              </div>

              <div className="c4-players">
                <div
                  className={`c4-player-box${!winner && currentPlayer === 1 ? ' is-turn-p1' : ''}`}
                >
                  <div className="c4-player-head">
                    <span>{p1Name}</span>
                    <span className="c4-dot is-p1" aria-hidden="true" />
                  </div>
                  <div className="c4-player-score">{activeScores.p1}</div>
                  <span className="c4-player-sub">Sage discs</span>
                </div>

                <div
                  className={`c4-player-box${!winner && currentPlayer === 2 ? ' is-turn-p2' : ''}`}
                >
                  <div className="c4-player-head">
                    <span>{p2Name}</span>
                    <span className="c4-dot is-p2" aria-hidden="true" />
                  </div>
                  <div className="c4-player-score">{activeScores.p2}</div>
                  <span className="c4-player-sub">Terracotta discs</span>
                </div>
              </div>

              <dl className="sapp-stats">
                <div>
                  <dt>Draws</dt>
                  <dd>{activeScores.draws}</dd>
                </div>
                <div>
                  <dt>Games played</dt>
                  <dd>
                    {activeScores.p1 + activeScores.p2 + activeScores.draws}
                  </dd>
                </div>
              </dl>
            </section>

            {/* AI Difficulty Card */}
            {mode === 'ai' && (
              <section className="sapp-card" aria-labelledby="c4-ai-heading">
                <div className="sapp-card-head">
                  <h2 id="c4-ai-heading">AI difficulty</h2>
                  <span className="sapp-chip sapp-chip-sage">
                    {activeDiffInfo.label}
                  </span>
                </div>

                <div className="c4-difficulty-block">
                  <div
                    className="sapp-tabs"
                    role="group"
                    aria-label="AI difficulty level"
                  >
                    {DIFFICULTIES.map((level) => (
                      <button
                        key={level.id}
                        type="button"
                        className="sapp-tab"
                        aria-pressed={difficulty === level.id}
                        onClick={() => handleDifficultyChange(level.id)}
                      >
                        {level.label}
                      </button>
                    ))}
                  </div>
                  <p className="c4-difficulty-desc">{activeDiffInfo.desc}</p>
                </div>
              </section>
            )}

            {/* Controls & Shortcuts */}
            <section className="sapp-card" aria-labelledby="c4-help-heading">
              <h2 id="c4-help-heading">Shortcuts &amp; rules</h2>
              <ul className="c4-rules">
                <li>
                  <span>Drop into a column directly</span>
                  <span className="c4-kbd-group">
                    <kbd className="sapp-kbd">1</kbd>–
                    <kbd className="sapp-kbd">7</kbd>
                  </span>
                </li>
                <li>
                  <span>Aim &amp; drop with arrows</span>
                  <span className="c4-kbd-group">
                    <kbd className="sapp-kbd">←</kbd>
                    <kbd className="sapp-kbd">→</kbd>
                    <kbd className="sapp-kbd">Enter</kbd>
                  </span>
                </li>
                <li>
                  <span>Take back last move</span>
                  <span className="c4-kbd-group">
                    <kbd className="sapp-kbd">Z</kbd>
                  </span>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default ConnectFourPage;

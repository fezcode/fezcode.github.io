import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  TrophyIcon,
  PlusIcon,
  TrashIcon,
  PencilSimpleIcon,
  ArrowCounterClockwiseIcon,
  PlayIcon,
  RowsIcon,
  SquaresFourIcon,
  ShuffleIcon,
  CopySimpleIcon,
  CheckIcon,
  DownloadSimpleIcon,
  ListNumbersIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import { useToast } from '../../hooks/useToast';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './TournamentBracket.css';

const TEMPLATES = {
  4: ['Falcon', 'Heron', 'Cedar', 'Flint'],
  8: [
    'Falcon',
    'Heron',
    'Cedar',
    'Flint',
    'Alder',
    'Osprey',
    'Quartz',
    'Bramble',
  ],
  16: [
    'Falcon',
    'Heron',
    'Cedar',
    'Flint',
    'Alder',
    'Osprey',
    'Quartz',
    'Bramble',
    'Kestrel',
    'Linden',
    'Slate',
    'Thistle',
    'Wren',
    'Juniper',
    'Cobalt',
    'Sorrel',
  ],
};

// Standard bracket seed order (e.g. for 8: [0,7,3,4,1,6,2,5] => 1v8, 4v5, 2v7, 3v6)
function buildStandardSeedSlots(size) {
  let order = [0];
  while (order.length < size) {
    const nextSize = order.length * 2;
    const expanded = [];
    for (const seed of order) {
      expanded.push(seed, nextSize - 1 - seed);
    }
    order = expanded;
  }
  return order;
}

function shuffleArray(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getRoundLabel(roundIndex, totalRounds) {
  const remaining = totalRounds - roundIndex;
  if (remaining === 1) return 'Final';
  if (remaining === 2) return 'Semifinals';
  if (remaining === 3) return 'Quarterfinals';
  return `Round ${roundIndex + 1}`;
}

function TournamentBracketPage() {
  const { addToast } = useToast();

  const [competitors, setCompetitors] = useState(TEMPLATES[8]);
  const [newCompetitor, setNewCompetitor] = useState('');
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [seedingMode, setSeedingMode] = useState('seeded'); // 'seeded' | 'random'
  const [tournamentStarted, setTournamentStarted] = useState(false);
  const [bracket, setBracket] = useState(null);
  const [advancedMatches, setAdvancedMatches] = useState({});
  const [scores, setScores] = useState({});
  const [champion, setChampion] = useState(null);
  const [currentRoundIndex, setCurrentRoundIndex] = useState(0);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
  const [compactLayout, setCompactLayout] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const newCompetitorInputRef = useRef(null);
  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const addCompetitor = () => {
    const trimmed = newCompetitor.trim();
    if (!trimmed) return;

    if (trimmed.length > 24) {
      addToast({
        title: 'Name too long',
        message: 'Team names can be up to 24 characters.',
        type: 'error',
      });
      return;
    }
    if (
      competitors.some((c) => c.toLowerCase() === trimmed.toLowerCase())
    ) {
      addToast({
        title: 'Duplicate name',
        message: 'Each participant needs a unique name.',
        type: 'error',
      });
      return;
    }
    if (competitors.length >= 64) {
      addToast({
        title: 'Roster full',
        message: 'Maximum of 64 participants reached.',
        type: 'error',
      });
      return;
    }

    setCompetitors((prev) => [...prev, trimmed]);
    setNewCompetitor('');
    newCompetitorInputRef.current?.focus();
  };

  const handleNewCompetitorKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addCompetitor();
    }
  };

  const deleteCompetitor = (index) => {
    setCompetitors((prev) => prev.filter((_, i) => i !== index));
    if (editingIndex === index) {
      setEditingIndex(null);
      setEditingText('');
    }
  };

  const startEditing = (index, text) => {
    setEditingIndex(index);
    setEditingText(text);
  };

  const saveEdit = (index) => {
    const trimmedName = editingText.trim();
    if (!trimmedName) {
      setEditingIndex(null);
      setEditingText('');
      return;
    }
    if (trimmedName.length > 24) {
      addToast({
        title: 'Name too long',
        message: 'Keep names to 24 characters or fewer.',
        type: 'error',
      });
      return;
    }
    if (
      competitors.some(
        (c, i) => i !== index && c.toLowerCase() === trimmedName.toLowerCase(),
      )
    ) {
      addToast({
        title: 'Duplicate name',
        message: 'Each participant needs a unique name.',
        type: 'error',
      });
      return;
    }
    setCompetitors((prev) => {
      const next = [...prev];
      next[index] = trimmedName;
      return next;
    });
    setEditingIndex(null);
    setEditingText('');
  };

  const applyTemplate = (count) => {
    const list = TEMPLATES[count];
    if (!list) return;
    setCompetitors([...list]);
    setEditingIndex(null);
    addToast({
      title: `${count}-team template loaded`,
      message: 'Edit any name or start the bracket right away.',
      duration: 2200,
    });
  };

  const handleShuffleRoster = () => {
    if (competitors.length < 2) return;
    setCompetitors((prev) => shuffleArray(prev));
    addToast({
      title: 'Roster shuffled',
      message: 'Seed order randomized.',
      duration: 1800,
    });
  };

  // Track the next unresolved match for gentle visual highlighting
  useEffect(() => {
    if (!bracket) return;

    for (let r = 0; r < bracket.length; r++) {
      for (let m = 0; m < bracket[r].length; m++) {
        if (!advancedMatches[`${r}-${m}`]) {
          setCurrentRoundIndex(r);
          setCurrentMatchIndex(m);
          return;
        }
      }
    }
    setCurrentRoundIndex(-1);
    setCurrentMatchIndex(-1);
  }, [bracket, advancedMatches]);

  const generateBracket = useCallback((list, mode) => {
    const numCompetitors = list.length;
    const rounds = Math.ceil(Math.log2(numCompetitors));
    const bracketSize = Math.pow(2, rounds);

    const ordered = mode === 'random' ? shuffleArray(list) : [...list];
    const seedSlots = buildStandardSeedSlots(bracketSize);

    const initialRound = [];
    for (let i = 0; i < bracketSize; i += 2) {
      const a = ordered[seedSlots[i]] ?? null;
      const b = ordered[seedSlots[i + 1]] ?? null;
      // Ensure any BYE always sits in slot 1 so display stays clean
      if (!a && b) {
        initialRound.push([b, null]);
      } else {
        initialRound.push([a, b]);
      }
    }

    const newBracket = [initialRound];
    for (let i = 1; i < rounds; i++) {
      const prevLen = newBracket[i - 1].length;
      const nextRound = Array.from({ length: prevLen / 2 }, () => [null, null]);
      newBracket.push(nextRound);
    }

    // Automatically advance round-1 BYEs
    const initialAdvanced = {};
    newBracket[0].forEach((match, matchIndex) => {
      if (match[0] && match[1] === null) {
        const winner = match[0];
        initialAdvanced[`0-${matchIndex}`] = { winner, loser: 'BYE' };
        if (newBracket.length > 1) {
          const nextMatchIndex = Math.floor(matchIndex / 2);
          if (matchIndex % 2 === 0) newBracket[1][nextMatchIndex][0] = winner;
          else newBracket[1][nextMatchIndex][1] = winner;
        }
      }
    });

    setBracket(newBracket);
    setAdvancedMatches(initialAdvanced);
    setScores({});
    setChampion(null);
  }, []);

  const startTournament = () => {
    if (competitors.length < 2) return;
    setTournamentStarted(true);
    generateBracket(competitors, seedingMode);
  };

  const advanceWinner = (winner, loser, roundIndex, matchIndex) => {
    if (!bracket || !winner) return;

    setAdvancedMatches((prev) => ({
      ...prev,
      [`${roundIndex}-${matchIndex}`]: { winner, loser },
    }));

    if (roundIndex === bracket.length - 1) {
      setChampion(winner);
      addToast({
        title: 'Champion crowned',
        message: `${winner} won the tournament!`,
        type: 'success',
      });
      return;
    }

    setBracket((prev) => {
      const next = prev.map((round) => round.map((m) => [...m]));
      const nextRoundIndex = roundIndex + 1;
      const nextMatchIndex = Math.floor(matchIndex / 2);
      if (matchIndex % 2 === 0) {
        next[nextRoundIndex][nextMatchIndex][0] = winner;
      } else {
        next[nextRoundIndex][nextMatchIndex][1] = winner;
      }
      return next;
    });
  };

  const handleScoreChange = (
    roundIndex,
    matchIndex,
    competitorIndex,
    value,
  ) => {
    const cleaned = value.replace(/\D/g, '').slice(0, 4);
    setScores((prev) => {
      const roundScores = { ...(prev[roundIndex] || {}) };
      const matchScores = [...(roundScores[matchIndex] || ['', ''])];
      matchScores[competitorIndex] = cleaned;
      roundScores[matchIndex] = matchScores;
      return { ...prev, [roundIndex]: roundScores };
    });
  };

  const handleBackToSetup = () => {
    setTournamentStarted(false);
    setBracket(null);
    setChampion(null);
    setScores({});
    setAdvancedMatches({});
  };

  const resetTournament = () => {
    handleBackToSetup();
    setCompetitors([]);
  };

  const totalMatches = useMemo(() => {
    if (!bracket) return 0;
    return bracket.reduce((acc, r) => acc + r.length, 0);
  }, [bracket]);

  const completedMatches = useMemo(
    () => Object.keys(advancedMatches).length,
    [advancedMatches],
  );

  const buildSummaryText = useCallback(() => {
    if (!bracket) return '';
    const lines = [
      `Tournament Bracket (${competitors.length} participants)`,
      champion ? `Champion: ${champion}` : 'Status: In progress',
      '',
    ];

    bracket.forEach((round, rIdx) => {
      lines.push(`## ${getRoundLabel(rIdx, bracket.length)}`);
      round.forEach((match, mIdx) => {
        const res = advancedMatches[`${rIdx}-${mIdx}`];
        const s0 = scores[rIdx]?.[mIdx]?.[0];
        const s1 = scores[rIdx]?.[mIdx]?.[1];
        const name0 = match[0] || 'TBD';
        const isBye = rIdx === 0 && match[0] && match[1] === null;
        const name1 = isBye ? 'BYE' : match[1] || 'TBD';
        const scorePart =
          s0 !== undefined && s0 !== '' && s1 !== undefined && s1 !== ''
            ? ` (${s0}–${s1})`
            : '';
        const winnerPart = res ? ` -> Winner: ${res.winner}` : '';
        lines.push(`- ${name0} vs ${name1}${scorePart}${winnerPart}`);
      });
      lines.push('');
    });

    return lines.join('\n').trim();
  }, [bracket, competitors.length, champion, advancedMatches, scores]);

  const handleCopySummary = () => {
    const text = buildSummaryText();
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedSummary(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedSummary(false), 1800);
      addToast({
        title: 'Summary copied',
        message: 'Bracket results copied to your clipboard.',
        duration: 2200,
      });
    });
  };

  const handleDownloadSummary = () => {
    const text = buildSummaryText();
    if (!text) return;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tournament-bracket.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <StudioSurface>
      <Seo
        title="Tournament Bracket | Fezcodex"
        description="Create and manage single-elimination tournament brackets."
        keywords={[
          'Fezcodex',
          'tournament bracket',
          'bracket generator',
          'single elimination',
          'tournament manager',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">UTILITIES · COMPETITIONS</p>
            <h1 className="std-title">Tournament bracket</h1>
            <p className="std-intro">
              Build a clean single-elimination bracket from scratch or a quick
              template. Seed or shuffle teams, log scores, crown a champion, and
              export the summary.
            </p>
          </div>
          {tournamentStarted && (
            <div className="sapp-head-actions">
              <button
                type="button"
                className="sapp-btn-soft"
                onClick={handleBackToSetup}
              >
                Edit roster
              </button>
              <button
                type="button"
                className="sapp-btn-soft"
                onClick={resetTournament}
              >
                <ArrowCounterClockwiseIcon
                  weight="bold"
                  size={15}
                  aria-hidden="true"
                />
                Reset all
              </button>
            </div>
          )}
        </header>

        {!tournamentStarted ? (
          <div className="sapp-grid">
            {/* Setup Controls */}
            <div className="sapp-stack">
              <section className="sapp-card" aria-labelledby="tb-setup-title">
                <div className="sapp-card-head">
                  <h2 id="tb-setup-title">Build roster</h2>
                  <span className="sapp-chip sapp-chip-sage">
                    {competitors.length} / 64 teams
                  </span>
                </div>

                <div>
                  <span className="sapp-label">Quick templates</span>
                  <div className="tb-template-row">
                    {[4, 8, 16].map((size) => (
                      <button
                        key={size}
                        type="button"
                        className="sapp-pill"
                        aria-pressed={competitors.length === size}
                        onClick={() => applyTemplate(size)}
                      >
                        <UsersThreeIcon
                          weight="bold"
                          size={14}
                          aria-hidden="true"
                        />
                        {size} teams
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="tb-new-team" className="sapp-label">
                    Add a participant
                  </label>
                  <div className="tb-add-row">
                    <input
                      id="tb-new-team"
                      ref={newCompetitorInputRef}
                      type="text"
                      value={newCompetitor}
                      onChange={(e) => setNewCompetitor(e.target.value)}
                      onKeyDown={handleNewCompetitorKeyDown}
                      placeholder="Team or player name…"
                      maxLength={24}
                      className="sapp-input"
                    />
                    <button
                      type="button"
                      onClick={addCompetitor}
                      disabled={
                        competitors.length >= 64 || !newCompetitor.trim()
                      }
                      className="sapp-btn-main"
                    >
                      <PlusIcon weight="bold" size={16} aria-hidden="true" />
                      Add
                    </button>
                  </div>
                </div>

                <div>
                  <span className="sapp-label">Bracket draw</span>
                  <div
                    className="sapp-tabs"
                    role="group"
                    aria-label="Seeding method"
                  >
                    <button
                      type="button"
                      className="sapp-tab"
                      aria-pressed={seedingMode === 'seeded'}
                      onClick={() => setSeedingMode('seeded')}
                    >
                      <ListNumbersIcon
                        weight="bold"
                        size={15}
                        aria-hidden="true"
                      />
                      Standard seeding
                    </button>
                    <button
                      type="button"
                      className="sapp-tab"
                      aria-pressed={seedingMode === 'random'}
                      onClick={() => setSeedingMode('random')}
                    >
                      <ShuffleIcon
                        weight="bold"
                        size={15}
                        aria-hidden="true"
                      />
                      Random draw
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startTournament}
                  disabled={competitors.length < 2}
                  className="sapp-btn-sage"
                >
                  <PlayIcon weight="fill" size={17} aria-hidden="true" />
                  Start {competitors.length}-team tournament
                </button>
              </section>

              <section className="sapp-card" aria-labelledby="tb-how-title">
                <h2 id="tb-how-title">How it works</h2>
                <ul className="tb-rules-list">
                  <li>
                    <strong>Automatic BYEs</strong>
                    Odd team counts advance top seeds cleanly into Round 2.
                  </li>
                  <li>
                    <strong>Score or quick-pick</strong>
                    Log match scores or click a team’s trophy icon to advance
                    immediately.
                  </li>
                  <li>
                    <strong>Shareable summary</strong>
                    Copy or download the full round-by-round breakdown anytime.
                  </li>
                </ul>
              </section>
            </div>

            {/* Participants List */}
            <section className="sapp-card" aria-labelledby="tb-roster-title">
              <div className="sapp-card-head">
                <h2 id="tb-roster-title">Participants</h2>
                <div className="tb-toolbar-group">
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={handleShuffleRoster}
                    disabled={competitors.length < 2}
                  >
                    <ShuffleIcon weight="bold" size={14} aria-hidden="true" />
                    Shuffle
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-sm"
                    onClick={() => setCompetitors([])}
                    disabled={competitors.length === 0}
                  >
                    Clear
                  </button>
                </div>
              </div>

              {competitors.length > 0 ? (
                <div className="tb-roster-list">
                  {competitors.map((competitor, index) => (
                    <div key={`${competitor}-${index}`} className="tb-roster-item">
                      {editingIndex === index ? (
                        <input
                          autoFocus
                          type="text"
                          value={editingText}
                          maxLength={24}
                          onChange={(e) => setEditingText(e.target.value)}
                          onBlur={() => saveEdit(index)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEdit(index);
                            if (e.key === 'Escape') {
                              setEditingIndex(null);
                              setEditingText('');
                            }
                          }}
                          className="sapp-input tb-edit-input"
                          aria-label={`Edit participant ${index + 1}`}
                        />
                      ) : (
                        <>
                          <div className="tb-roster-left">
                            <span className="tb-seed-num">#{index + 1}</span>
                            <span className="tb-roster-name">{competitor}</span>
                          </div>
                          <div className="tb-roster-actions">
                            <button
                              type="button"
                              className="tb-icon-btn"
                              onClick={() => startEditing(index, competitor)}
                              aria-label={`Rename ${competitor}`}
                            >
                              <PencilSimpleIcon size={14} weight="bold" />
                            </button>
                            <button
                              type="button"
                              className="tb-icon-btn is-danger"
                              onClick={() => deleteCompetitor(index)}
                              aria-label={`Remove ${competitor}`}
                            >
                              <TrashIcon size={14} weight="bold" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="tb-empty">
                  Add at least 2 participants or pick a 4, 8, or 16 team
                  template to generate your bracket.
                </div>
              )}
            </section>
          </div>
        ) : (
          <div>
            {/* Champion Winner Banner */}
            {champion && (
              <section
                className="sapp-stage std-flow tb-winner-stage"
                aria-labelledby="tb-champion-heading"
              >
                <StudioFlow />
                <StudioShapes />
                <div className="tb-winner-crest" aria-hidden="true">
                  <TrophyIcon weight="fill" size={34} />
                </div>
                <div className="tb-winner-copy">
                  <span className="sapp-chip sapp-chip-sage">
                    Tournament champion
                  </span>
                  <h2 id="tb-champion-heading" className="tb-winner-name">
                    {champion}
                  </h2>
                  <p className="tb-winner-sub">
                    Winner of the {competitors.length}-team bracket across{' '}
                    {bracket?.length || 0}{' '}
                    {bracket?.length === 1 ? 'round' : 'rounds'}.
                  </p>
                </div>
                <div className="tb-winner-actions">
                  <button
                    type="button"
                    className="sapp-btn-main"
                    onClick={handleCopySummary}
                  >
                    {copiedSummary ? (
                      <>
                        <CheckIcon weight="bold" size={16} aria-hidden="true" />
                        Summary copied
                      </>
                    ) : (
                      <>
                        <CopySimpleIcon
                          weight="bold"
                          size={16}
                          aria-hidden="true"
                        />
                        Copy summary
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={handleDownloadSummary}
                  >
                    <DownloadSimpleIcon
                      weight="bold"
                      size={16}
                      aria-hidden="true"
                    />
                    Download .txt
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-glass"
                    onClick={() => generateBracket(competitors, 'random')}
                  >
                    <ShuffleIcon weight="bold" size={16} aria-hidden="true" />
                    Reshuffle rematch
                  </button>
                </div>
              </section>
            )}

            {/* Bracket Toolbar */}
            <div className="sapp-bar tb-toolbar">
              <div className="tb-toolbar-group">
                <span className="sapp-chip sapp-chip-sage">
                  {completedMatches} / {totalMatches} matches decided
                </span>
                <span className="sapp-chip sapp-chip-neutral">
                  {competitors.length} teams · {bracket?.length || 0} rounds
                </span>
              </div>

              <div className="tb-toolbar-group">
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={() => setCompactLayout((v) => !v)}
                >
                  {compactLayout ? (
                    <SquaresFourIcon weight="bold" size={14} aria-hidden="true" />
                  ) : (
                    <RowsIcon weight="bold" size={14} aria-hidden="true" />
                  )}
                  {compactLayout ? 'Compact view' : 'Standard view'}
                </button>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleCopySummary}
                >
                  {copiedSummary ? (
                    <>
                      <CheckIcon weight="bold" size={14} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <CopySimpleIcon
                        weight="bold"
                        size={14}
                        aria-hidden="true"
                      />
                      Copy summary
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleDownloadSummary}
                >
                  <DownloadSimpleIcon
                    weight="bold"
                    size={14}
                    aria-hidden="true"
                  />
                  Export
                </button>
              </div>
            </div>

            {/* Bracket Tree */}
            <section
              className="sapp-card tb-bracket-card"
              aria-labelledby="tb-live-title"
            >
              <h2 id="tb-live-title" className="sapp-sr">
                Live tournament bracket
              </h2>
              <div className="tb-scroll">
                <div
                  className={`tb-tree${compactLayout ? ' is-compact' : ''}`}
                >
                  {bracket &&
                    bracket.map((round, roundIndex) => (
                      <div key={roundIndex} className="tb-round">
                        <div className="tb-round-head">
                          <h3 className="tb-round-title">
                            {getRoundLabel(roundIndex, bracket.length)}
                          </h3>
                          <span className="sapp-chip sapp-chip-neutral">
                            {round.length}{' '}
                            {round.length === 1 ? 'match' : 'matches'}
                          </span>
                        </div>

                        <div className="tb-round-matches">
                          {round.map((match, matchIndex) => {
                            const matchId = `${roundIndex}-${matchIndex}`;
                            const isCurrent =
                              roundIndex === currentRoundIndex &&
                              matchIndex === currentMatchIndex;
                            const result = advancedMatches[matchId];
                            const canPlay =
                              Boolean(match[0] && match[1]) && !result;

                            return (
                              <div key={matchIndex} className="tb-match-wrap">
                                <div
                                  className={`tb-match${isCurrent ? ' is-current' : ''}${result ? ' is-done' : ''}`}
                                >
                                  <div className="tb-match-meta">
                                    <span>Match {matchIndex + 1}</span>
                                    <span>
                                      {result
                                        ? 'Complete'
                                        : isCurrent
                                          ? 'Up next'
                                          : canPlay
                                            ? 'Ready'
                                            : 'Waiting'}
                                    </span>
                                  </div>

                                  {[0, 1].map((idx) => {
                                    const name = match[idx];
                                    const opponent = match[idx === 0 ? 1 : 0];
                                    const isWinner =
                                      result?.winner === name && name !== null;
                                    const isLoser =
                                      result?.loser === name && name !== null;
                                    const isBye =
                                      idx === 1 &&
                                      Boolean(match[0]) &&
                                      match[1] === null &&
                                      roundIndex === 0;
                                    const isEmpty = !name && !isBye;

                                    return (
                                      <div
                                        key={idx}
                                        className={`tb-slot${isWinner ? ' is-winner' : ''}${isLoser ? ' is-loser' : ''}${isEmpty || isBye ? ' is-empty' : ''}`}
                                      >
                                        <input
                                          type="text"
                                          inputMode="numeric"
                                          placeholder="—"
                                          aria-label={`Score for ${name || 'TBD'}`}
                                          value={
                                            scores[roundIndex]?.[matchIndex]?.[
                                              idx
                                            ] ?? ''
                                          }
                                          onChange={(e) =>
                                            handleScoreChange(
                                              roundIndex,
                                              matchIndex,
                                              idx,
                                              e.target.value,
                                            )
                                          }
                                          disabled={!canPlay}
                                          className="tb-score-input"
                                        />
                                        <span className="tb-slot-name">
                                          {isBye ? 'BYE' : name || 'TBD'}
                                        </span>
                                        {isWinner && (
                                          <TrophyIcon
                                            weight="fill"
                                            size={15}
                                            className="tb-win-trophy"
                                            aria-label="Winner"
                                          />
                                        )}
                                        {canPlay && (
                                          <button
                                            type="button"
                                            className="tb-quick-win"
                                            title={`Advance ${name}`}
                                            aria-label={`Advance ${name}`}
                                            onClick={() =>
                                              advanceWinner(
                                                name,
                                                opponent,
                                                roundIndex,
                                                matchIndex,
                                              )
                                            }
                                          >
                                            <TrophyIcon
                                              weight="bold"
                                              size={13}
                                              aria-hidden="true"
                                            />
                                          </button>
                                        )}
                                      </div>
                                    );
                                  })}

                                  {canPlay && (
                                    <button
                                      type="button"
                                      className="sapp-btn-soft tb-advance-btn"
                                      onClick={() => {
                                        const s1 = parseInt(
                                          scores[roundIndex]?.[matchIndex]?.[0],
                                          10,
                                        );
                                        const s2 = parseInt(
                                          scores[roundIndex]?.[matchIndex]?.[1],
                                          10,
                                        );
                                        if (
                                          Number.isNaN(s1) ||
                                          Number.isNaN(s2) ||
                                          s1 === s2
                                        ) {
                                          addToast({
                                            title: 'Enter distinct scores',
                                            message:
                                              'Provide two different scores, or click a team’s trophy icon to advance directly.',
                                            type: 'error',
                                          });
                                          return;
                                        }
                                        const winner =
                                          s1 > s2 ? match[0] : match[1];
                                        const loser =
                                          s1 > s2 ? match[1] : match[0];
                                        advanceWinner(
                                          winner,
                                          loser,
                                          roundIndex,
                                          matchIndex,
                                        );
                                      }}
                                    >
                                      Advance by score
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </StudioSurface>
  );
}

export default TournamentBracketPage;

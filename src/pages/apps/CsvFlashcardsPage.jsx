import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowCounterClockwiseIcon,
  ShuffleIcon,
  CardsIcon,
  UploadSimpleIcon,
  DownloadSimpleIcon,
  RepeatIcon,
  ArrowsLeftRightIcon,
  ClipboardTextIcon,
  BooksIcon,
  PlusIcon,
  TrashIcon,
  EyeIcon,
  EyeSlashIcon,
  FlipHorizontalIcon,
  CheckIcon,
  CheckCircleIcon,
} from '@phosphor-icons/react';
import { useToast } from '../../hooks/useToast';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import '../../styles/StudioApp.css';
import './CsvFlashcards.css';

// ---------------------------------------------------------------------------
// Starter decks — ready to study in a single click.
// ---------------------------------------------------------------------------

const STARTER_DECKS = [
  {
    id: 'spanish-basics',
    name: 'Spanish Basics',
    fileName: 'spanish-basics.csv',
    description: 'Everyday greetings, travel phrases, and polite essentials.',
    cards: [
      ['Buenos días', 'Good morning'],
      ['¿Cómo estás?', 'How are you?'],
      ['Muchas gracias', 'Thank you very much'],
      ['Por favor', 'Please'],
      ['Lo siento', "I'm sorry"],
      ['¿Dónde está la estación?', 'Where is the station?'],
      ['La cuenta, por favor', 'The bill, please'],
      ['No entiendo', "I don't understand"],
      ['Hasta mañana', 'See you tomorrow'],
      ['Con permiso', 'Excuse me (passing by)'],
    ],
  },
  {
    id: 'web-dev',
    name: 'Web Dev',
    fileName: 'web-dev.csv',
    description: 'HTTP, JavaScript, CSS layout, and accessibility fundamentals.',
    cards: [
      [
        'What does HTTP 304 mean?',
        'Not Modified — the browser cache is still fresh',
      ],
      [
        'Difference between == and === in JS',
        '== coerces types before comparing; === checks value and type strictly',
      ],
      [
        'What does box-sizing: border-box do?',
        'Includes padding and border inside the declared width and height',
      ],
      [
        'Purpose of aria-live="polite"',
        'Announces dynamic updates to screen readers at the next natural pause',
      ],
      [
        'What is CORS?',
        'Cross-Origin Resource Sharing — browser rules for cross-origin HTTP requests',
      ],
      [
        'Flexbox vs. CSS Grid',
        'Flexbox aligns items along one axis; Grid coordinates rows and columns together',
      ],
      [
        'What does defer do on a <script> tag?',
        'Downloads in parallel and executes in order after HTML parsing finishes',
      ],
      [
        'Which HTTP methods are idempotent?',
        'GET, PUT, DELETE, HEAD, and OPTIONS',
      ],
      [
        'What is the JavaScript Event Loop?',
        'Moves queued async callbacks onto the call stack once it clears',
      ],
      [
        'Why prefer semantic HTML elements?',
        'Gives built-in keyboard behavior, landmarks, and clearer document structure',
      ],
    ],
  },
  {
    id: 'world-capitals',
    name: 'World Capitals',
    fileName: 'world-capitals.csv',
    description: 'Ten capitals around the globe, including a few tricky ones.',
    cards: [
      ['Australia', 'Canberra'],
      ['Canada', 'Ottawa'],
      ['Brazil', 'Brasília'],
      ['Switzerland', 'Bern'],
      ['Morocco', 'Rabat'],
      ['New Zealand', 'Wellington'],
      ['Turkey', 'Ankara'],
      ['Japan', 'Tokyo'],
      ['Norway', 'Oslo'],
      ['South Korea', 'Seoul'],
    ],
  },
];

// ---------------------------------------------------------------------------
// CSV parsing & serialization (RFC-4180 aware with comma/semicolon/tab fallback)
// ---------------------------------------------------------------------------

function detectDelimiter(text) {
  const firstLine =
    text.split(/\r?\n/).find((line) => line.trim().length > 0) || '';
  let inQuotes = false;
  let commas = 0;
  let semicolons = 0;
  let tabs = 0;

  for (let i = 0; i < firstLine.length; i += 1) {
    const ch = firstLine[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes) {
      if (ch === ',') commas += 1;
      else if (ch === ';') semicolons += 1;
      else if (ch === '\t') tabs += 1;
    }
  }

  if (commas > 0) return ',';
  if (tabs > 0) return '\t';
  if (semicolons > 0) return ';';
  return ',';
}

function parseCsvRows(text) {
  const delimiter = detectDelimiter(text);
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

function escapeCsvField(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function serializeDeckToCsv(cards) {
  return cards
    .map(
      (card) =>
        `${escapeCsvField(card.question)},${escapeCsvField(card.answer)}`,
    )
    .join('\n');
}

function sanitizeFileName(name) {
  const base = (name || 'flashcards')
    .replace(/\.csv$/i, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${base || 'flashcards'}.csv`;
}

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const PASTE_PLACEHOLDER = `Buenos días,Good morning
"La cuenta, por favor","The bill, please"
Hasta mañana,See you tomorrow`;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function CsvFlashcardsPage() {
  const [cards, setCards] = useState([]);
  const [deckName, setDeckName] = useState('');
  const [activeStarterId, setActiveStarterId] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [cardMotionKey, setCardMotionKey] = useState(0);

  const [studyFilter, setStudyFilter] = useState('all'); // 'all' | 'review'
  const [swapSides, setSwapSides] = useState(false);
  const [sourceTab, setSourceTab] = useState('starters'); // 'starters' | 'upload' | 'paste'
  const [skipHeader, setSkipHeader] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteTitle, setPasteTitle] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [revealAnswers, setRevealAnswers] = useState(true);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');

  const fileInputRef = useRef(null);
  const nextIdRef = useRef(1);
  const { addToast } = useToast();

  const makeCard = useCallback((question, answer) => {
    const id = `card-${nextIdRef.current}`;
    nextIdRef.current += 1;
    return { id, question, answer, status: 'unseen' };
  }, []);

  // Derived counters & active study queue
  const counts = useMemo(() => {
    let mastered = 0;
    let review = 0;
    let unseen = 0;
    for (const card of cards) {
      if (card.status === 'mastered') mastered += 1;
      else if (card.status === 'review') review += 1;
      else unseen += 1;
    }
    return { mastered, review, unseen, total: cards.length };
  }, [cards]);

  const studyQueue = useMemo(() => {
    if (studyFilter === 'review') {
      return cards.filter((c) => c.status === 'review');
    }
    return cards;
  }, [cards, studyFilter]);

  const safeIndex =
    studyQueue.length > 0 ? Math.min(currentIndex, studyQueue.length - 1) : 0;
  const currentCard = studyQueue[safeIndex] || null;

  const masteredPct = counts.total
    ? Math.round((counts.mastered / counts.total) * 100)
    : 0;
  const reviewPct = counts.total
    ? Math.round((counts.review / counts.total) * 100)
    : 0;

  // Load parsed card pairs into state
  const loadDeck = useCallback(
    (pairs, name, starterId = null) => {
      const nextCards = pairs.map(([q, a]) => makeCard(q, a));
      setCards(nextCards);
      setDeckName(name);
      setActiveStarterId(starterId);
      setStudyFilter('all');
      setCurrentIndex(0);
      setIsFlipped(false);
      setCardMotionKey((k) => k + 1);
      addToast({
        title: 'Deck ready',
        message: `Loaded ${nextCards.length} cards from ${name}.`,
        type: 'success',
      });
    },
    [addToast, makeCard],
  );

  const loadStarterDeck = useCallback(
    (deck) => {
      loadDeck(deck.cards, deck.name, deck.id);
    },
    [loadDeck],
  );

  const parseAndLoadCsv = useCallback(
    (text, name) => {
      try {
        const rows = parseCsvRows(text);
        const dataRows = skipHeader ? rows.slice(1) : rows;

        if (dataRows.length === 0) {
          throw new Error('No rows found');
        }

        const pairs = dataRows
          .map((cols) => {
            if (cols.length < 2) return null;
            const question = cols[0].trim();
            const answer = cols.slice(1).join(', ').trim();
            if (!question || !answer) return null;
            return [question, answer];
          })
          .filter(Boolean);

        if (pairs.length === 0) {
          throw new Error('No valid Question,Answer rows');
        }

        loadDeck(pairs, name, null);
        return true;
      } catch {
        addToast({
          title: 'Could not parse CSV',
          message: 'Use two columns per row: Question,Answer',
          type: 'error',
        });
        return false;
      }
    },
    [addToast, loadDeck, skipHeader],
  );

  const processFile = useCallback(
    (file) => {
      if (!file) return;
      const lower = file.name.toLowerCase();
      if (
        file.type !== 'text/csv' &&
        file.type !== 'text/plain' &&
        !lower.endsWith('.csv') &&
        !lower.endsWith('.txt')
      ) {
        addToast({
          title: 'Invalid file',
          message: 'Please choose a .csv or .txt file.',
          type: 'error',
        });
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const text = String(e.target?.result || '');
        const cleanName = file.name.replace(/\.(csv|txt)$/i, '');
        parseAndLoadCsv(text, cleanName || 'Uploaded deck');
      };
      reader.readAsText(file);
    },
    [addToast, parseAndLoadCsv],
  );

  const handleFileUpload = (event) => {
    const file = event.target.files?.[0];
    processFile(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    processFile(file);
  };

  const handlePasteSubmit = (event) => {
    event.preventDefault();
    if (!pasteText.trim()) {
      addToast({
        title: 'Nothing to load',
        message: 'Paste at least one Question,Answer row first.',
        type: 'error',
      });
      return;
    }
    const label = pasteTitle.trim() || 'Pasted deck';
    parseAndLoadCsv(pasteText, label);
  };

  const handleCopyCurrentToEditor = () => {
    if (cards.length === 0) return;
    setPasteText(serializeDeckToCsv(cards));
    setPasteTitle(deckName);
    setSourceTab('paste');
  };

  // Study navigation & actions
  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => !prev);
  }, []);

  const handleNext = useCallback(() => {
    if (studyQueue.length <= 1) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % studyQueue.length);
    setCardMotionKey((k) => k + 1);
  }, [studyQueue.length]);

  const handlePrev = useCallback(() => {
    if (studyQueue.length <= 1) return;
    setIsFlipped(false);
    setCurrentIndex(
      (prev) => (prev - 1 + studyQueue.length) % studyQueue.length,
    );
    setCardMotionKey((k) => k + 1);
  }, [studyQueue.length]);

  const handleJumpToCard = useCallback(
    (cardId) => {
      const idxInQueue = studyQueue.findIndex((c) => c.id === cardId);
      if (idxInQueue !== -1) {
        setCurrentIndex(idxInQueue);
      } else {
        setStudyFilter('all');
        const idxAll = cards.findIndex((c) => c.id === cardId);
        setCurrentIndex(idxAll >= 0 ? idxAll : 0);
      }
      setIsFlipped(false);
      setCardMotionKey((k) => k + 1);
    },
    [cards, studyQueue],
  );

  const handleRate = useCallback(
    (nextStatus) => {
      if (!currentCard) return;
      const targetId = currentCard.id;

      setCards((prev) =>
        prev.map((c) => (c.id === targetId ? { ...c, status: nextStatus } : c)),
      );
      setIsFlipped(false);
      setCardMotionKey((k) => k + 1);

      if (studyFilter === 'review' && nextStatus === 'mastered') {
        // Card leaves the review queue, so keep the same index (clamped automatically)
        setCurrentIndex((prev) =>
          Math.min(prev, Math.max(0, studyQueue.length - 2)),
        );
      } else if (studyQueue.length > 1) {
        setCurrentIndex((prev) => (prev + 1) % studyQueue.length);
      }
    },
    [currentCard, studyFilter, studyQueue.length],
  );

  const handleShuffle = useCallback(() => {
    if (cards.length < 2) return;
    setCards((prev) => shuffleArray(prev));
    setCurrentIndex(0);
    setIsFlipped(false);
    setCardMotionKey((k) => k + 1);
    addToast({
      title: 'Shuffled',
      message: 'Deck order randomized.',
      duration: 2000,
    });
  }, [addToast, cards.length]);

  const handleResetProgress = useCallback(() => {
    if (cards.length === 0) return;
    setCards((prev) => prev.map((c) => ({ ...c, status: 'unseen' })));
    setStudyFilter('all');
    setCurrentIndex(0);
    setIsFlipped(false);
    setCardMotionKey((k) => k + 1);
    addToast({
      title: 'Progress reset',
      message: 'All cards marked unseen.',
      duration: 2000,
    });
  }, [addToast, cards.length]);

  const handleUnloadDeck = useCallback(() => {
    setCards([]);
    setDeckName('');
    setActiveStarterId(null);
    setStudyFilter('all');
    setCurrentIndex(0);
    setIsFlipped(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const handleExportCsv = useCallback(() => {
    if (cards.length === 0) return;
    const csvContent = serializeDeckToCsv(cards);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = sanitizeFileName(deckName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast({
      title: 'Exported CSV',
      message: `Saved ${cards.length} cards to ${sanitizeFileName(deckName)}.`,
      type: 'success',
    });
  }, [addToast, cards, deckName]);

  const handleAddCard = (event) => {
    event.preventDefault();
    const q = newQuestion.trim();
    const a = newAnswer.trim();
    if (!q || !a) {
      addToast({
        title: 'Both sides required',
        message: 'Enter a question and an answer to add a card.',
        type: 'error',
      });
      return;
    }
    const created = makeCard(q, a);
    setCards((prev) => [...prev, created]);
    setNewQuestion('');
    setNewAnswer('');
    addToast({
      title: 'Card added',
      message: 'Added to the end of your deck.',
      type: 'success',
      duration: 2000,
    });
  };

  const handleRemoveCard = (cardId) => {
    setCards((prev) => {
      const next = prev.filter((c) => c.id !== cardId);
      if (next.length === 0) {
        setDeckName('');
        setActiveStarterId(null);
        setStudyFilter('all');
      }
      return next;
    });
    setIsFlipped(false);
  };

  // Keyboard shortcuts: Space flip, Left/Right nav, 1 review again, 2 mastered
  useEffect(() => {
    if (!currentCard) return undefined;

    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target;
      const tag = (target?.tagName || '').toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.code === 'Space' || e.key === ' ') {
        if (
          (tag === 'button' || tag === 'a') &&
          !target.classList.contains('cf-scene')
        ) {
          return;
        }
        if (e.repeat) return;
        e.preventDefault();
        handleFlip();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === '1' && !e.repeat) {
        e.preventDefault();
        handleRate('review');
      } else if (e.key === '2' && !e.repeat) {
        e.preventDefault();
        handleRate('mastered');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentCard, handleFlip, handleNext, handlePrev, handleRate]);

  const frontText = currentCard
    ? swapSides
      ? currentCard.answer
      : currentCard.question
    : '';
  const backText = currentCard
    ? swapSides
      ? currentCard.question
      : currentCard.answer
    : '';
  const frontLabel = swapSides ? 'Answer' : 'Question';
  const backLabel = swapSides ? 'Question' : 'Answer';
  const allMastered = counts.total > 0 && counts.mastered === counts.total;

  return (
    <StudioSurface>
      <Seo
        title="CSV Flashcards | Fezcodex"
        description="Study with custom CSV flashcards or starter decks. Flip, shuffle, track mastery, and export decks in a calm Daylight workspace."
        keywords={[
          'Fezcodex',
          'Flashcards',
          'CSV',
          'Study',
          'Memory',
          'Spaced Repetition',
        ]}
      />
      <div className="std-page sapp cf">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">STUDY · FLASHCARDS</p>
            <h1 className="std-title">CSV flashcards</h1>
            <p className="std-intro">
              Turn any comma-separated list into a study deck. Pick a starter
              pack, drop in a CSV file, or paste rows directly, then flip and
              rate your recall.
            </p>
          </div>
          {cards.length > 0 && (
            <div className="sapp-head-actions">
              <button
                type="button"
                className="sapp-btn-soft"
                onClick={handleExportCsv}
              >
                <DownloadSimpleIcon weight="bold" aria-hidden="true" /> Export
                CSV
              </button>
              <button
                type="button"
                className="sapp-btn-soft"
                onClick={handleUnloadDeck}
              >
                <ArrowCounterClockwiseIcon weight="bold" aria-hidden="true" />{' '}
                Unload deck
              </button>
            </div>
          )}
        </header>

        <div className="sapp-grid cf-grid">
          {/* Primary Stage */}
          <section
            className="sapp-stage std-flow cf-stage"
            aria-labelledby="cf-stage-title"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="cf-stage-title" className="sapp-sr">
              Flashcard study stage
            </h2>

            {cards.length === 0 ? (
              <div className="cf-empty">
                <div className="cf-empty-icon" aria-hidden="true">
                  <CardsIcon size={28} weight="duotone" />
                </div>
                <h2>Start a study session</h2>
                <p>
                  Choose one of the starter decks below, or upload and paste
                  your own CSV in the panel alongside.
                </p>
                <div className="cf-empty-starters">
                  {STARTER_DECKS.map((deck) => (
                    <button
                      key={deck.id}
                      type="button"
                      className="cf-empty-starter"
                      onClick={() => loadStarterDeck(deck)}
                    >
                      <span className="cf-empty-starter-title">
                        {deck.name}
                      </span>
                      <span className="cf-empty-starter-desc">
                        {deck.description}
                      </span>
                      <span className="cf-empty-starter-count">
                        {deck.cards.length} cards →
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : studyQueue.length === 0 ? (
              <div className="cf-done-panel">
                <div className="cf-done-icon" aria-hidden="true">
                  <CheckCircleIcon size={30} weight="fill" />
                </div>
                <h2>Review queue cleared</h2>
                <p>
                  Every card you flagged for another look has been mastered.
                  Switch back to the full deck or reset progress for another
                  pass.
                </p>
                <div className="cf-done-actions">
                  <button
                    type="button"
                    className="sapp-btn-main"
                    onClick={() => {
                      setStudyFilter('all');
                      setCurrentIndex(0);
                      setIsFlipped(false);
                    }}
                  >
                    Back to all cards
                  </button>
                  <button
                    type="button"
                    className="sapp-btn-soft"
                    onClick={handleResetProgress}
                  >
                    <ArrowCounterClockwiseIcon
                      weight="bold"
                      aria-hidden="true"
                    />{' '}
                    Reset progress
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="cf-stage-top">
                  <div className="cf-stage-meta">
                    <span className="cf-stage-pill">
                      <CardsIcon weight="bold" aria-hidden="true" />
                      {deckName}
                    </span>
                    <span className="cf-stage-pill">
                      Card {safeIndex + 1}
                      <span className="cf-stage-pill-muted">
                        / {studyQueue.length}
                      </span>
                    </span>
                    {allMastered && (
                      <span className="sapp-chip sapp-chip-sage">
                        <CheckCircleIcon weight="fill" aria-hidden="true" /> All
                        mastered
                      </span>
                    )}
                  </div>

                  {counts.review > 0 && (
                    <div
                      className="sapp-tabs"
                      role="group"
                      aria-label="Study filter"
                    >
                      <button
                        type="button"
                        className="sapp-tab"
                        aria-pressed={studyFilter === 'all'}
                        onClick={() => {
                          setStudyFilter('all');
                          setCurrentIndex(0);
                          setIsFlipped(false);
                        }}
                      >
                        All ({counts.total})
                      </button>
                      <button
                        type="button"
                        className="sapp-tab"
                        aria-pressed={studyFilter === 'review'}
                        onClick={() => {
                          setStudyFilter('review');
                          setCurrentIndex(0);
                          setIsFlipped(false);
                        }}
                      >
                        Review ({counts.review})
                      </button>
                    </div>
                  )}
                </div>

                <div
                  key={`${currentCard.id}-${cardMotionKey}`}
                  className="cf-scene-wrap"
                >
                  <button
                    type="button"
                    className="cf-scene"
                    onClick={handleFlip}
                    aria-pressed={isFlipped}
                    aria-label={
                      isFlipped
                        ? `${backLabel}: ${backText}. Activate to flip back.`
                        : `${frontLabel}: ${frontText}. Activate to reveal ${backLabel.toLowerCase()}.`
                    }
                  >
                    <span
                      className={`cf-card-3d${isFlipped ? ' is-flipped' : ''}`}
                    >
                      <span className="cf-face cf-face-front">
                        <span className="cf-face-top">
                          <span className="cf-face-tag cf-face-tag-front">
                            {frontLabel}
                          </span>
                          {currentCard.status === 'mastered' && (
                            <span className="sapp-chip sapp-chip-sage">
                              Mastered
                            </span>
                          )}
                          {currentCard.status === 'review' && (
                            <span className="sapp-chip sapp-chip-terra">
                              Review again
                            </span>
                          )}
                        </span>

                        <span className="cf-face-body">
                          <span
                            className={`cf-face-text${frontText.length > 72 ? ' is-long' : ''}`}
                          >
                            {frontText}
                          </span>
                        </span>

                        <span className="cf-face-hint">
                          Click card or press{' '}
                          <kbd className="sapp-kbd">Space</kbd> to flip
                        </span>
                      </span>

                      <span className="cf-face cf-face-back">
                        <span className="cf-face-top">
                          <span className="cf-face-tag cf-face-tag-back">
                            {backLabel}
                          </span>
                          {currentCard.status === 'mastered' && (
                            <span className="sapp-chip sapp-chip-sage">
                              Mastered
                            </span>
                          )}
                          {currentCard.status === 'review' && (
                            <span className="sapp-chip sapp-chip-terra">
                              Review again
                            </span>
                          )}
                        </span>

                        <span className="cf-face-body">
                          <span
                            className={`cf-face-text${backText.length > 72 ? ' is-long' : ''}`}
                          >
                            {backText}
                          </span>
                        </span>

                        <span className="cf-face-hint">
                          Press <kbd className="sapp-kbd">1</kbd> to review
                          again or <kbd className="sapp-kbd">2</kbd> if mastered
                        </span>
                      </span>
                    </span>
                  </button>
                </div>

                <div className="cf-controls">
                  <div className="cf-rate-row">
                    <button
                      type="button"
                      className={`cf-btn-again${currentCard.status === 'review' ? ' is-selected' : ''}`}
                      onClick={() => handleRate('review')}
                    >
                      <RepeatIcon weight="bold" aria-hidden="true" />
                      Review again
                      <kbd className="sapp-kbd">1</kbd>
                    </button>

                    <button
                      type="button"
                      className="sapp-btn-glass"
                      onClick={handleFlip}
                    >
                      <FlipHorizontalIcon weight="bold" aria-hidden="true" />
                      Flip
                      <kbd className="sapp-kbd">Space</kbd>
                    </button>

                    <button
                      type="button"
                      className={`cf-btn-mastered${currentCard.status === 'mastered' ? ' is-selected' : ''}`}
                      onClick={() => handleRate('mastered')}
                    >
                      <CheckIcon weight="bold" aria-hidden="true" />
                      Mastered
                      <kbd className="sapp-kbd">2</kbd>
                    </button>
                  </div>

                  <div className="cf-nav-row">
                    <button
                      type="button"
                      className="sapp-btn-glass"
                      onClick={handlePrev}
                      disabled={studyQueue.length <= 1}
                    >
                      <ArrowLeftIcon weight="bold" aria-hidden="true" /> Prev
                    </button>

                    {studyQueue.length <= 24 ? (
                      <div
                        className="cf-dots"
                        role="group"
                        aria-label="Cards in queue"
                      >
                        {studyQueue.map((card, index) => (
                          <button
                            key={card.id}
                            type="button"
                            className={`cf-dot${index === safeIndex ? ' is-current' : ''}${
                              card.status === 'mastered'
                                ? ' is-mastered'
                                : card.status === 'review'
                                  ? ' is-review'
                                  : ''
                            }`}
                            aria-label={`Card ${index + 1}`}
                            aria-current={
                              index === safeIndex ? 'true' : undefined
                            }
                            onClick={() => {
                              setCurrentIndex(index);
                              setIsFlipped(false);
                              setCardMotionKey((k) => k + 1);
                            }}
                          />
                        ))}
                      </div>
                    ) : (
                      <span className="cf-stage-pill">
                        {safeIndex + 1} / {studyQueue.length}
                      </span>
                    )}

                    <button
                      type="button"
                      className="sapp-btn-glass"
                      onClick={handleNext}
                      disabled={studyQueue.length <= 1}
                    >
                      Next <ArrowRightIcon weight="bold" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>

          {/* Right Sidebar */}
          <div className="sapp-stack">
            {/* Study Progress & Deck Controls */}
            <section className="sapp-card" aria-labelledby="cf-progress-title">
              <div className="sapp-card-head">
                <h2 id="cf-progress-title">Study progress</h2>
                {counts.total === 0 ? (
                  <span className="sapp-chip sapp-chip-neutral">No deck</span>
                ) : allMastered ? (
                  <span className="sapp-chip sapp-chip-sage">Complete</span>
                ) : (
                  <span className="cf-progress-pct">{masteredPct}%</span>
                )}
              </div>

              <div
                className="cf-progress-track"
                role="progressbar"
                aria-label="Mastered percentage"
                aria-valuenow={masteredPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span
                  className="cf-progress-seg cf-progress-mastered"
                  style={{ width: `${masteredPct}%` }}
                />
                <span
                  className="cf-progress-seg cf-progress-review"
                  style={{ width: `${reviewPct}%` }}
                />
              </div>

              <dl className="sapp-stats">
                <div className="cf-stat-mastered">
                  <dt>Mastered</dt>
                  <dd>{counts.mastered}</dd>
                </div>
                <div className="cf-stat-review">
                  <dt>Review again</dt>
                  <dd>{counts.review}</dd>
                </div>
                <div>
                  <dt>Unseen</dt>
                  <dd>{counts.unseen}</dd>
                </div>
              </dl>

              <div className="cf-actions-grid">
                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={handleShuffle}
                  disabled={cards.length < 2}
                >
                  <ShuffleIcon weight="bold" aria-hidden="true" /> Shuffle
                </button>
                <button
                  type="button"
                  className={`sapp-pill${swapSides ? ' is-active' : ''}`}
                  aria-pressed={swapSides}
                  disabled={cards.length === 0}
                  onClick={() => {
                    setSwapSides((s) => !s);
                    setIsFlipped(false);
                  }}
                >
                  <ArrowsLeftRightIcon weight="bold" aria-hidden="true" /> Swap
                  sides
                </button>
                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={handleResetProgress}
                  disabled={
                    cards.length === 0 ||
                    (counts.mastered === 0 && counts.review === 0)
                  }
                >
                  <ArrowCounterClockwiseIcon weight="bold" aria-hidden="true" />{' '}
                  Reset
                </button>
                <button
                  type="button"
                  className="sapp-btn-soft"
                  onClick={handleExportCsv}
                  disabled={cards.length === 0}
                >
                  <DownloadSimpleIcon weight="bold" aria-hidden="true" /> Export
                </button>
              </div>

              <div className="cf-shortcuts" aria-label="Keyboard shortcuts">
                <span className="cf-shortcut-item">
                  <kbd className="sapp-kbd">Space</kbd> Flip
                </span>
                <span className="cf-shortcut-item">
                  <kbd className="sapp-kbd">←</kbd>
                  <kbd className="sapp-kbd">→</kbd> Nav
                </span>
                <span className="cf-shortcut-item">
                  <kbd className="sapp-kbd">1</kbd> Review
                </span>
                <span className="cf-shortcut-item">
                  <kbd className="sapp-kbd">2</kbd> Mastered
                </span>
              </div>
            </section>

            {/* Deck Source: Starters / Upload / Paste */}
            <section className="sapp-card" aria-labelledby="cf-source-title">
              <div className="sapp-card-head">
                <h2 id="cf-source-title">Deck source</h2>
                <div
                  className="sapp-tabs"
                  role="tablist"
                  aria-label="Deck import mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={sourceTab === 'starters'}
                    className={`sapp-tab${sourceTab === 'starters' ? ' is-active' : ''}`}
                    onClick={() => setSourceTab('starters')}
                  >
                    <BooksIcon weight="bold" aria-hidden="true" /> Starters
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={sourceTab === 'upload'}
                    className={`sapp-tab${sourceTab === 'upload' ? ' is-active' : ''}`}
                    onClick={() => setSourceTab('upload')}
                  >
                    <UploadSimpleIcon weight="bold" aria-hidden="true" /> Upload
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={sourceTab === 'paste'}
                    className={`sapp-tab${sourceTab === 'paste' ? ' is-active' : ''}`}
                    onClick={() => setSourceTab('paste')}
                  >
                    <ClipboardTextIcon weight="bold" aria-hidden="true" /> Paste
                  </button>
                </div>
              </div>

              {sourceTab === 'starters' && (
                <div className="cf-starter-list">
                  {STARTER_DECKS.map((deck) => (
                    <button
                      key={deck.id}
                      type="button"
                      className={`cf-starter-btn${activeStarterId === deck.id ? ' is-active' : ''}`}
                      onClick={() => loadStarterDeck(deck)}
                    >
                      <span>
                        <span className="cf-starter-name">{deck.name}</span>
                        <span className="cf-starter-meta">
                          {deck.description}
                        </span>
                      </span>
                      <span className="sapp-chip sapp-chip-neutral">
                        {deck.cards.length}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {sourceTab === 'upload' && (
                <div className="cf-paste-form">
                  <input
                    type="file"
                    accept=".csv,text/csv,.txt"
                    className="sapp-sr"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                  />
                  <button
                    type="button"
                    className={`cf-dropzone${isDragging ? ' is-dragging' : ''}`}
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                  >
                    <span className="cf-dropzone-icon" aria-hidden="true">
                      <UploadSimpleIcon size={22} weight="bold" />
                    </span>
                    <span className="cf-dropzone-title">
                      Drop a CSV file here or click to browse
                    </span>
                    <span className="cf-dropzone-hint">
                      Two columns per row: <code>Question,Answer</code> (quotes
                      supported)
                    </span>
                  </button>

                  <button
                    type="button"
                    className="sapp-toggle"
                    aria-pressed={skipHeader}
                    onClick={() => setSkipHeader((v) => !v)}
                  >
                    <span>Skip first row (header)</span>
                    <span className="sapp-switch" aria-hidden="true" />
                  </button>
                </div>
              )}

              {sourceTab === 'paste' && (
                <form className="cf-paste-form" onSubmit={handlePasteSubmit}>
                  <div>
                    <label htmlFor="cf-deck-name" className="sapp-label">
                      Deck title
                    </label>
                    <input
                      id="cf-deck-name"
                      type="text"
                      className="sapp-input"
                      value={pasteTitle}
                      onChange={(e) => setPasteTitle(e.target.value)}
                      placeholder="e.g. Biology Chapter 4"
                    />
                  </div>

                  <div>
                    <label htmlFor="cf-csv-paste" className="sapp-label">
                      CSV rows (Question,Answer)
                    </label>
                    <textarea
                      id="cf-csv-paste"
                      className="sapp-textarea is-mono"
                      rows={5}
                      value={pasteText}
                      onChange={(e) => setPasteText(e.target.value)}
                      placeholder={PASTE_PLACEHOLDER}
                    />
                  </div>

                  <button
                    type="button"
                    className="sapp-toggle"
                    aria-pressed={skipHeader}
                    onClick={() => setSkipHeader((v) => !v)}
                  >
                    <span>Skip first row (header)</span>
                    <span className="sapp-switch" aria-hidden="true" />
                  </button>

                  <div className="cf-paste-actions">
                    <button type="submit" className="sapp-btn-main">
                      Load deck
                    </button>
                    {cards.length > 0 && (
                      <button
                        type="button"
                        className="sapp-btn-soft"
                        onClick={handleCopyCurrentToEditor}
                      >
                        Pull current deck
                      </button>
                    )}
                  </div>
                </form>
              )}
            </section>
          </div>
        </div>

        {/* Bottom Card Browser & Quick Add */}
        {cards.length > 0 && (
          <section
            className="sapp-card cf-deck-section"
            aria-labelledby="cf-cards-title"
          >
            <div className="sapp-card-head">
              <div>
                <h2 id="cf-cards-title">Cards in this deck ({cards.length})</h2>
              </div>
              <div className="sapp-head-actions">
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={() => setRevealAnswers((v) => !v)}
                >
                  {revealAnswers ? (
                    <>
                      <EyeSlashIcon weight="bold" aria-hidden="true" /> Hide
                      answers
                    </>
                  ) : (
                    <>
                      <EyeIcon weight="bold" aria-hidden="true" /> Reveal
                      answers
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleCopyCurrentToEditor}
                >
                  <ClipboardTextIcon weight="bold" aria-hidden="true" /> Edit as
                  CSV
                </button>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleExportCsv}
                >
                  <DownloadSimpleIcon weight="bold" aria-hidden="true" /> Export
                  CSV
                </button>
              </div>
            </div>

            <form className="cf-add-form" onSubmit={handleAddCard}>
              <div>
                <label htmlFor="cf-add-q" className="sapp-label">
                  Add question
                </label>
                <input
                  id="cf-add-q"
                  type="text"
                  className="sapp-input"
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="Front of card"
                />
              </div>
              <div>
                <label htmlFor="cf-add-a" className="sapp-label">
                  Add answer
                </label>
                <input
                  id="cf-add-a"
                  type="text"
                  className="sapp-input"
                  value={newAnswer}
                  onChange={(e) => setNewAnswer(e.target.value)}
                  placeholder="Back of card"
                />
              </div>
              <button type="submit" className="sapp-btn-main">
                <PlusIcon weight="bold" aria-hidden="true" /> Add card
              </button>
            </form>

            <ul className="cf-card-list">
              {cards.map((card, index) => {
                const isCurrent = currentCard?.id === card.id;
                return (
                  <li
                    key={card.id}
                    className={`cf-card-row${isCurrent ? ' is-current' : ''}`}
                  >
                    <button
                      type="button"
                      className="cf-card-row-btn"
                      onClick={() => handleJumpToCard(card.id)}
                    >
                      <span className="cf-card-row-head">
                        <span className="cf-card-row-num">#{index + 1}</span>
                        {card.status === 'mastered' && (
                          <span className="sapp-chip sapp-chip-sage">
                            Mastered
                          </span>
                        )}
                        {card.status === 'review' && (
                          <span className="sapp-chip sapp-chip-terra">
                            Review again
                          </span>
                        )}
                      </span>
                      <span className="cf-card-row-q">{card.question}</span>
                      <span
                        className={`cf-card-row-a${revealAnswers ? '' : ' is-masked'}`}
                      >
                        {card.answer}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="cf-card-remove"
                      onClick={() => handleRemoveCard(card.id)}
                      aria-label={`Remove card ${index + 1}`}
                      title="Remove card"
                    >
                      <TrashIcon size={16} weight="bold" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </StudioSurface>
  );
}

export default CsvFlashcardsPage;

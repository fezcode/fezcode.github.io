import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  AnchorIcon,
  CopySimpleIcon,
  CheckIcon,
  SpeakerHighIcon,
  StopCircleIcon,
  ShuffleIcon,
  TrashIcon,
  SlidersHorizontalIcon,
  MagnifyingGlassIcon,
  BookOpenIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './PirateTranslator.css';

const pirateDictionary = {
  hello: 'ahoy',
  hi: 'ahoy',
  hey: 'ahoy',
  my: 'me',
  friend: 'matey',
  friends: 'hearties',
  is: 'be',
  are: 'be',
  am: 'be',
  you: 'ye',
  your: 'yer',
  yours: 'yers',
  where: 'whar',
  to: "t'",
  the: "th'",
  of: "o'",
  for: 'fer',
  stop: 'avast',
  yes: 'aye',
  no: 'nay',
  girl: 'lass',
  girls: 'lassies',
  boy: 'lad',
  boys: 'laddies',
  guy: 'lubber',
  man: 'scallywag',
  woman: 'wench',
  money: 'booty',
  cash: 'doubloons',
  quickly: 'smartly',
  fast: 'smartly',
  captain: "cap'n",
  beer: 'grog',
  alcohol: 'rum',
  water: 'brine',
  wine: 'grog',
  drink: 'swig',
  happy: 'jolly',
  good: 'grand',
  bad: 'scurvy',
  very: 'mighty',
  wow: 'blimey',
  there: 'thar',
  mad: 'addled',
  crazy: 'mad as a hatter',
  boss: 'admiral',
  food: 'grub',
  hotel: 'inn',
  house: 'shack',
  home: 'port',
  kill: 'keelhaul',
  died: 'walked the plank',
  dead: 'feeding the fish',
  old: 'barnacle-covered',
  bathroom: 'head',
  restroom: 'head',
  toilet: 'head',
  wife: 'ball and chain',
  husband: 'old man',
  song: 'shanty',
  music: 'shanty',
  cheat: 'hornswaggle',
  rob: 'pillage',
  steal: 'plunder',
  take: 'seize',
  gun: 'pistol',
  sword: 'cutlass',
  knife: 'dagger',
  ship: 'vessel',
  boat: 'dinghy',
  sea: 'big blue wet thing',
  ocean: 'seven seas',
  treasure: 'treasure',
  chest: 'coffer',
  talk: 'parley',
  speak: 'parley',
  look: 'spy',
  saw: 'spied',
  find: 'come across',
  run: 'scamper',
  leave: 'weigh anchor',
  after: 'aft',
  forward: 'fore',
};

// Light-mode subset: skips tiny function-word contractions ("to", "the", "of")
// so Deckhand level reads gently.
const LIGHT_SKIP = new Set(['to', 'the', 'of', 'for', 'is', 'are', 'am']);

const pirateOpeners = [
  'Ahoy! ',
  'Avast ye! ',
  'Blimey, ',
  'Hark now, ',
  "By Blackbeard's beard, ",
  'Arrr, ',
];

const piratePhrases = [
  ' Arrr!',
  ' Shiver me timbers!',
  ' Walk the plank!',
  ' Yo ho ho!',
  ' Avast ye!',
  ' Dead men tell no tales.',
  " By Blackbeard's ghost!",
  ' Blow me down!',
  ' Savvy?',
  ' ...and a bottle of rum!',
  ' Weigh anchor!',
  ' Batten down the hatches!',
];

const INTENSITY_LEVELS = [
  {
    level: 1,
    name: 'Deckhand',
    desc: 'Gentle vocabulary swaps only — readable nautical flavor without sign-offs.',
  },
  {
    level: 2,
    name: 'Quartermaster',
    desc: 'Full dictionary, dropped "-in\'" endings, and a classic pirate sign-off.',
  },
  {
    level: 3,
    name: 'Blackbeard',
    desc: 'Opening hail, full slang, "-in\'" endings, and an extra-hearty closing roar.',
  },
];

const SAMPLE_PHRASES = [
  'Hello my friend, where is the treasure chest?',
  'Captain, stop the ship! I am going to steal the money and drink beer.',
  'My boss is crazy, so I want to leave home quickly and sail the ocean.',
  'Yes, the food and music at this hotel are very good!',
  'Look! The old boat is moving forward across the sea.',
];

const FEATURED_HIGHLIGHTS = [
  'hello',
  'friend',
  'money',
  'beer',
  'stop',
  'captain',
  'cheat',
  'steal',
  'song',
  'talk',
  'bathroom',
  'leave',
  'old',
  'ocean',
  'good',
  'bad',
];

function matchCase(source, replacement) {
  if (!source) return replacement;
  if (source === source.toUpperCase() && source.length > 1) {
    return replacement.toUpperCase();
  }
  if (source[0] === source[0].toUpperCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function translateToPirate(input, intensity, flairSeed) {
  if (!input.trim()) {
    return { plain: '', segments: [], matches: [], wordCount: 0 };
  }

  const tokens = input.split(/(\b[A-Za-z']+\b)/g);
  const segments = [];
  const matchesMap = new Map();
  let wordCount = 0;

  if (intensity === 3) {
    const opener = pirateOpeners[flairSeed % pirateOpeners.length];
    segments.push({ text: opener, kind: 'flair' });
  }

  for (const token of tokens) {
    if (!token) continue;
    const isWord = /^[A-Za-z']+$/.test(token);
    if (!isWord) {
      segments.push({ text: token, kind: 'plain' });
      continue;
    }

    wordCount += 1;
    const lower = token.toLowerCase();
    const dictHit = pirateDictionary[lower];

    if (dictHit && !(intensity === 1 && LIGHT_SKIP.has(lower))) {
      const swapped = matchCase(token, dictHit);
      segments.push({ text: swapped, kind: 'swap', source: lower });
      if (!matchesMap.has(lower)) {
        matchesMap.set(lower, dictHit);
      }
      continue;
    }

    if (intensity >= 2 && lower.length > 4 && lower.endsWith('ing')) {
      const clipped = `${token.slice(0, -1)}'`;
      segments.push({ text: clipped, kind: 'swap', source: lower });
      if (!matchesMap.has(lower)) {
        matchesMap.set(lower, clipped.toLowerCase());
      }
      continue;
    }

    segments.push({ text: token, kind: 'plain' });
  }

  if (intensity >= 2) {
    const phrase =
      piratePhrases[(flairSeed + (intensity === 3 ? 3 : 0)) % piratePhrases.length];
    segments.push({ text: phrase, kind: 'flair' });
  }

  const plain = segments.map((s) => s.text).join('');
  const matches = Array.from(matchesMap.entries()).map(([from, to]) => ({
    from,
    to,
  }));

  return { plain, segments, matches, wordCount };
}

const PirateTranslatorPage = () => {
  const { addToast } = useToast();
  const [inputText, setInputText] = useState(SAMPLE_PHRASES[0]);
  const [intensity, setIntensity] = useState(2);
  const [flairSeed, setFlairSeed] = useState(0);
  const [highlightSwaps, setHighlightSwaps] = useState(true);
  const [glossaryTab, setGlossaryTab] = useState('matched'); // 'matched' | 'all'
  const [glossarySearch, setGlossarySearch] = useState('');
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const copyTimerRef = useRef(null);
  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  useEffect(() => {
    return () => {
      clearTimeout(copyTimerRef.current);
      if (speechSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechSupported]);

  const translation = useMemo(
    () => translateToPirate(inputText, intensity, flairSeed),
    [inputText, intensity, flairSeed],
  );

  const activeLevel =
    INTENSITY_LEVELS.find((l) => l.level === intensity) || INTENSITY_LEVELS[1];

  const pirateScore = useMemo(() => {
    if (translation.wordCount === 0) return 0;
    const base = Math.round(
      (translation.matches.length / translation.wordCount) * 100,
    );
    const bonus = intensity === 3 ? 20 : intensity === 2 ? 10 : 0;
    return Math.min(100, base + bonus);
  }, [translation.matches.length, translation.wordCount, intensity]);

  const glossaryEntries = useMemo(() => {
    const query = glossarySearch.trim().toLowerCase();
    const entries = Object.entries(pirateDictionary);
    if (!query) {
      // Show curated highlights first, then the rest alphabetically.
      const featuredSet = new Set(FEATURED_HIGHLIGHTS);
      const featured = FEATURED_HIGHLIGHTS.filter((k) => pirateDictionary[k]).map(
        (k) => [k, pirateDictionary[k]],
      );
      const rest = entries
        .filter(([k]) => !featuredSet.has(k))
        .sort(([a], [b]) => a.localeCompare(b));
      return [...featured, ...rest];
    }
    return entries.filter(
      ([en, pir]) =>
        en.includes(query) || pir.toLowerCase().includes(query),
    );
  }, [glossarySearch]);

  const handleCopy = () => {
    if (!translation.plain) return;
    navigator.clipboard.writeText(translation.plain).then(() => {
      setCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
      addToast({
        title: 'Copied',
        message: 'Pirate translation copied to clipboard.',
        duration: 2000,
      });
    });
  };

  const handleSpeak = () => {
    if (!speechSupported || !translation.plain) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(translation.plain);
    utterance.rate = 0.94;
    utterance.pitch = 0.78;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleRerollFlair = () => {
    setFlairSeed((s) => (s + 1) % piratePhrases.length);
  };

  const handleClear = () => {
    if (speechSupported && isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
    setInputText('');
  };

  const handleInsertWord = (word) => {
    setInputText((prev) => {
      const trimmed = prev.trimEnd();
      return trimmed ? `${trimmed} ${word}` : word;
    });
  };

  return (
    <StudioSurface>
      <Seo
        title="Pirate Translator | Fezcodex"
        description="Translate everyday English into classic pirate speak with adjustable intensity, live dictionary highlights, sample phrases, and speech playback."
        keywords={[
          'Fezcodex',
          'pirate translator',
          'pirate speak',
          'fun',
          'converter',
        ]}
      />
      <div className="std-page sapp pir">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">LANGUAGE · MARITIME VERNACULAR</p>
            <h1 className="std-title">Pirate translator</h1>
            <p className="std-intro">
              Turn plain English into high-seas chatter. Dial the pirate
              intensity up or down, see every swapped word in context, and let
              the captain read your message aloud.
            </p>
          </div>
          <div className="sapp-head-actions">
            <span className="sapp-chip sapp-chip-brass">
              <AnchorIcon weight="bold" size={14} aria-hidden="true" />
              {Object.keys(pirateDictionary).length} nautical terms
            </span>
          </div>
        </header>

        <div className="sapp-grid">
          {/* Left column: Stage output + Input & controls */}
          <div className="sapp-stack">
            <section
              className="sapp-stage std-flow pir-stage"
              aria-labelledby="pir-output-title"
            >
              <StudioFlow />
              <StudioShapes />

              <div className="pir-stage-top">
                <h2 id="pir-output-title" className="sapp-sr">
                  Pirate translation
                </h2>
                <span className="sapp-chip sapp-chip-terra">
                  {activeLevel.name} mode
                </span>
                <button
                  type="button"
                  className="sapp-btn-glass"
                  aria-pressed={highlightSwaps}
                  onClick={() => setHighlightSwaps((v) => !v)}
                >
                  {highlightSwaps ? 'Highlights: On' : 'Highlights: Off'}
                </button>
              </div>

              <div className="pir-output-glass" aria-live="polite">
                {translation.plain ? (
                  <p className="pir-quote">
                    “
                    {translation.segments.map((seg, idx) => {
                      if (!highlightSwaps || seg.kind === 'plain') {
                        return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
                      }
                      if (seg.kind === 'swap') {
                        return (
                          <mark
                            key={idx}
                            className="pir-swap-mark"
                            title={`Swapped from "${seg.source}"`}
                          >
                            {seg.text}
                          </mark>
                        );
                      }
                      return (
                        <span key={idx} className="pir-flair-mark">
                          {seg.text}
                        </span>
                      );
                    })}
                    ”
                  </p>
                ) : (
                  <p className="pir-quote is-empty">
                    Type a sentence below or pick a sample phrase to translate it
                    into pirate speech.
                  </p>
                )}
              </div>

              <div className="pir-stage-actions">
                <div className="pir-btn-row">
                  {speechSupported && (
                    <button
                      type="button"
                      className={isSpeaking ? 'sapp-btn-terra' : 'sapp-btn-glass'}
                      onClick={handleSpeak}
                      disabled={!translation.plain}
                    >
                      {isSpeaking ? (
                        <>
                          <StopCircleIcon
                            weight="fill"
                            size={17}
                            aria-hidden="true"
                          />
                          Stop voice
                        </>
                      ) : (
                        <>
                          <SpeakerHighIcon
                            weight="bold"
                            size={17}
                            aria-hidden="true"
                          />
                          Speak aloud
                        </>
                      )}
                    </button>
                  )}

                  {intensity >= 2 && (
                    <button
                      type="button"
                      className="sapp-btn-glass"
                      onClick={handleRerollFlair}
                      disabled={!translation.plain}
                    >
                      <ShuffleIcon weight="bold" size={16} aria-hidden="true" />
                      New sign-off
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  className="sapp-btn-main"
                  onClick={handleCopy}
                  disabled={!translation.plain}
                >
                  {copied ? (
                    <>
                      <CheckIcon weight="bold" size={16} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <CopySimpleIcon
                        weight="bold"
                        size={16}
                        aria-hidden="true"
                      />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* Input & Intensity Card */}
            <section className="sapp-card" aria-labelledby="pir-input-title">
              <div className="sapp-card-head">
                <h2 id="pir-input-title">Your message</h2>
                <button
                  type="button"
                  className="sapp-btn-sm"
                  onClick={handleClear}
                  disabled={!inputText}
                >
                  <TrashIcon weight="bold" size={14} aria-hidden="true" />
                  Clear
                </button>
              </div>

              <div>
                <label htmlFor="pir-input" className="sapp-label">
                  English text (updates live)
                </label>
                <textarea
                  id="pir-input"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Write a message for the crew…"
                  className="sapp-textarea"
                />
              </div>

              {/* Pirate intensity slider */}
              <div className="pir-intensity-box">
                <div className="pir-intensity-head">
                  <label
                    htmlFor="pir-intensity-range"
                    className="pir-intensity-title"
                  >
                    <SlidersHorizontalIcon
                      weight="bold"
                      size={16}
                      aria-hidden="true"
                    />
                    Pirate intensity
                  </label>
                  <span className="sapp-chip sapp-chip-sage">
                    Level {intensity} · {activeLevel.name}
                  </span>
                </div>

                <input
                  id="pir-intensity-range"
                  type="range"
                  min={1}
                  max={3}
                  step={1}
                  value={intensity}
                  onChange={(e) => setIntensity(Number(e.target.value))}
                  className="sapp-range"
                />

                <div className="pir-intensity-stops" role="group" aria-label="Intensity presets">
                  {INTENSITY_LEVELS.map((lvl) => (
                    <button
                      key={lvl.level}
                      type="button"
                      className={`pir-stop-btn${intensity === lvl.level ? ' is-active' : ''}`}
                      aria-pressed={intensity === lvl.level}
                      onClick={() => setIntensity(lvl.level)}
                    >
                      {lvl.level}. {lvl.name}
                    </button>
                  ))}
                </div>

                <p className="pir-intensity-desc">{activeLevel.desc}</p>
              </div>

              <div>
                <p className="sapp-label">Sample phrases</p>
                <div className="pir-samples">
                  {SAMPLE_PHRASES.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      className="pir-sample-pill"
                      onClick={() => setInputText(sample)}
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Right column: Dictionary highlights & stats */}
          <div className="sapp-stack">
            <section className="sapp-card" aria-labelledby="pir-stats-title">
              <h2 id="pir-stats-title">Voyage readout</h2>
              <dl className="sapp-stats">
                <div>
                  <dt>Swapped terms</dt>
                  <dd>{translation.matches.length}</dd>
                </div>
                <div>
                  <dt>Pirate score</dt>
                  <dd>{pirateScore}%</dd>
                </div>
                <div>
                  <dt>Words</dt>
                  <dd>{translation.wordCount}</dd>
                </div>
              </dl>
            </section>

            <section className="sapp-card" aria-labelledby="pir-dict-title">
              <div className="sapp-card-head">
                <h2 id="pir-dict-title">Pirate dictionary</h2>
                <div className="sapp-tabs" role="group" aria-label="Dictionary view">
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={glossaryTab === 'matched'}
                    onClick={() => setGlossaryTab('matched')}
                  >
                    Matched ({translation.matches.length})
                  </button>
                  <button
                    type="button"
                    className="sapp-tab"
                    aria-pressed={glossaryTab === 'all'}
                    onClick={() => setGlossaryTab('all')}
                  >
                    Glossary
                  </button>
                </div>
              </div>

              {glossaryTab === 'matched' ? (
                translation.matches.length > 0 ? (
                  <>
                    <p className="pir-note">
                      Words transformed in your current message:
                    </p>
                    <div className="pir-match-list">
                      {translation.matches.map((item) => (
                        <span key={item.from} className="pir-match-tag">
                          <span className="pir-match-src">{item.from}</span>→{' '}
                          {item.to}
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="pir-note">
                    No dictionary words matched yet. Try words like{' '}
                    <strong>friend</strong>, <strong>money</strong>,{' '}
                    <strong>ship</strong>, or switch to the Glossary tab to tap
                    terms right into your message.
                  </p>
                )
              ) : (
                <>
                  <div className="pir-search-wrap">
                    <MagnifyingGlassIcon
                      size={16}
                      weight="bold"
                      className="pir-search-icon"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={glossarySearch}
                      onChange={(e) => setGlossarySearch(e.target.value)}
                      placeholder="Search English or pirate words…"
                      className="sapp-input pir-search-input"
                      aria-label="Search pirate dictionary"
                    />
                  </div>
                  <p className="pir-note">
                    Tap any entry to append the English word to your message.
                  </p>
                  <ul className="pir-glossary-list">
                    {glossaryEntries.map(([en, pir]) => (
                      <li key={en}>
                        <button
                          type="button"
                          className="pir-glossary-btn"
                          onClick={() => handleInsertWord(en)}
                        >
                          <span className="pir-glossary-en">{en}</span>
                          <span className="pir-glossary-pir">{pir}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <div className="sapp-sunken">
                <p className="pir-note">
                  <BookOpenIcon
                    size={15}
                    weight="bold"
                    style={{
                      display: 'inline',
                      verticalAlign: '-2px',
                      marginRight: '6px',
                    }}
                    aria-hidden="true"
                  />
                  Tip: Words ending in <strong>-ing</strong> automatically drop
                  their final “g” at Quartermaster and Blackbeard intensity.
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudioSurface>
  );
};

export default PirateTranslatorPage;

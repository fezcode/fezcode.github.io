import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { XIcon } from '@phosphor-icons/react';
import useSearchableData from '../../hooks/useSearchableData';
import { useAnimation } from '../../context/AnimationContext';
import { SKINS } from './skins';
import { lineUp } from './lineup';
import '../../styles/LineupSearch.css';

const MotionLink = motion.create(Link);
const CLOSE_ROOM = 60; // kept free at the right for the close button
const EASE = [0.22, 1, 0.36, 1];

// Search as a column: the query sits in a strip that runs down the page, and
// every result is shifted sideways until the letters it matched fall inside.
const LineupSearch = ({ theme, toggleSearch }) => {
  const skin = SKINS[theme] || SKINS.brutalist;
  const { items, isLoading } = useSearchableData();
  const { reduceMotion = false } = useAnimation() || {};
  const navigate = useNavigate();
  const listId = useId();
  const rootRef = useRef(null);
  const innerRef = useRef(null);
  const measureRef = useRef(null);
  const inputRef = useRef(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(true);
  const [active, setActive] = useState(0);
  const [column, setColumn] = useState({ strip: 0, pivot: 0 });

  const { rows, lined, total } = useMemo(
    () => lineUp(items, query),
    [items, query],
  );
  const searching = open && query.trim() !== '' && !isLoading;
  const shown = searching ? rows : [];
  const linedShown = searching ? lined : 0;
  const current = shown[Math.min(active, shown.length - 1)];

  // Every string that has to fit the strip; "Lan" is wider than "lan".
  const samples = [
    ...new Set([query || skin.placeholder, ...rows.map((row) => row.hit)]),
  ].filter(Boolean);
  const sampleKey = samples.join('\n');

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useLayoutEffect(() => {
    const measure = () => {
      if (!innerRef.current || !measureRef.current) return;
      const width = innerRef.current.clientWidth;
      const size = parseFloat(getComputedStyle(measureRef.current).fontSize);
      const widest = Math.max(
        0,
        ...[...measureRef.current.children].map(
          (node) => node.getBoundingClientRect().width,
        ),
      );
      const room = Math.max(width - CLOSE_ROOM, 0);
      const strip = Math.min(
        Math.ceil(widest + (Number.isFinite(size) ? size : 0) * 0.6),
        room,
      );
      const pivot = Math.min(
        Math.round(width * (width < 640 ? 0.3 : 0.36)),
        room - strip,
      );
      setColumn((old) =>
        old.strip === strip && old.pivot === pivot ? old : { strip, pivot },
      );
    };
    measure();
    let live = true;
    document.fonts?.ready.then(() => live && measure());
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(measure);
    if (innerRef.current) observer?.observe(innerRef.current);
    return () => {
      live = false;
      observer?.disconnect();
    };
  }, [sampleKey, theme]);

  useEffect(() => {
    const collapse = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', collapse);
    return () => document.removeEventListener('pointerdown', collapse);
  }, []);

  const onKeyDown = (event) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      toggleSearch?.();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (!current) return;
      navigate(current.item.path);
      toggleSearch?.();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      if (!shown.length) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((index) => (index + step + shown.length) % shown.length);
    }
  };

  const status = isLoading
    ? skin.loading
    : query.trim()
      ? skin.count(total)
      : '';
  const style = {
    '--strip': `${column.strip}px`,
    '--pivot': `${column.pivot}px`,
    '--lined': linedShown,
    '--rows': shown.length,
  };

  return (
    <div
      ref={rootRef}
      role="search"
      className={`ls ls-${theme} ${skin.chrome || ''} ${skin.ground || ''} ${
        searching ? 'is-open' : ''
      } ${linedShown ? 'is-lined' : ''} ${reduceMotion ? 'is-still' : ''}`}
      style={style}
    >
      <div className={`ls-ground ${skin.ground || ''}`} aria-hidden="true">
        {skin.ornament && <div className="ls-ornament">{skin.ornament}</div>}
      </div>
      <div className="ls-line" aria-hidden="true" />
      <div ref={innerRef} className="ls-inner">
        <div className="ls-strip" aria-hidden="true" />
        <div ref={measureRef} className="ls-measure ls-big" aria-hidden="true">
          {samples.map((sample) => (
            <span key={sample}>{sample}</span>
          ))}
        </div>

        <div className="ls-head">
          <label htmlFor={`${listId}-input`} className="ls-label">
            {skin.label}
          </label>
          <div className="ls-slot">
            <input
              id={`${listId}-input`}
              ref={inputRef}
              type="text"
              role="combobox"
              aria-label="Search the site"
              aria-expanded={shown.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={
                current ? `${listId}-${shown.indexOf(current)}` : undefined
              }
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="ls-input ls-big"
              placeholder={skin.placeholder}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              onKeyDown={onKeyDown}
            />
          </div>
          <span className="ls-count" role="status">
            {status}
          </span>
          <button
            type="button"
            className="ls-close"
            aria-label="Close search"
            onClick={() => toggleSearch?.()}
          >
            <XIcon size={20} weight="bold" aria-hidden="true" />
          </button>
        </div>

        <div className="ls-panel">
          <div
            id={listId}
            role="listbox"
            aria-label="Search results"
            className="ls-list"
          >
            {shown.map((row, index) => (
              <MotionLink
                key={row.item.path}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={row === current}
                aria-label={`${row.item.title}, ${row.item.type}`}
                tabIndex={-1}
                to={row.item.path}
                className={`ls-row ${row.hit ? '' : 'is-also'} ${
                  row === current ? 'is-active' : ''
                }`}
                layout={reduceMotion ? false : 'position'}
                initial={reduceMotion ? false : { opacity: 0, y: -14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.32,
                  ease: EASE,
                  opacity: {
                    duration: reduceMotion ? 0 : 0.2,
                    delay: reduceMotion ? 0 : index * 0.025,
                  },
                }}
                onMouseMove={() => setActive(index)}
                onClick={() => toggleSearch?.()}
              >
                <span className="ls-pre ls-big">
                  <span>{row.pre}</span>
                </span>
                <span className="ls-hit ls-big">{row.hit}</span>
                <span className="ls-post ls-big">{row.post}</span>
                <span className="ls-type">{row.item.type}</span>
              </MotionLink>
            ))}
          </div>
          {searching && (
            <p className="ls-foot">
              {current ? (
                <>
                  <strong>{current.item.title}</strong>
                  {current.item.description && (
                    <span> · {current.item.description}</span>
                  )}
                </>
              ) : (
                skin.empty
              )}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default LineupSearch;

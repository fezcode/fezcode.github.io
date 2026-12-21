import React, { useEffect, useId, useRef, useState } from 'react';
import { CaretDownIcon, CheckIcon } from '@phosphor-icons/react';

const MENU_HEIGHT = 340;

// A select drawn by the site instead of the browser. Focus stays on the
// trigger; the active option is announced through aria-activedescendant.
const StudioSelect = ({
  id,
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}) => {
  const listId = useId();
  const rootRef = useRef(null);
  const menuRef = useRef(null);
  const typed = useRef({ text: '', at: 0 });
  const [open, setOpen] = useState(false);
  const [above, setAbove] = useState(false);
  const [active, setActive] = useState(0);
  const selected = options.findIndex((option) => option.value === value);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  // Keep the active option in view by scrolling the menu, never the page.
  useEffect(() => {
    const menu = menuRef.current;
    const row = menu?.children[active];
    if (!open || !row) return;
    if (row.offsetTop < menu.scrollTop) menu.scrollTop = row.offsetTop - 6;
    else if (
      row.offsetTop + row.offsetHeight >
      menu.scrollTop + menu.clientHeight
    )
      menu.scrollTop = row.offsetTop + row.offsetHeight - menu.clientHeight + 6;
  }, [open, active]);

  const show = (index = Math.max(selected, 0)) => {
    const box = rootRef.current.getBoundingClientRect();
    const below = window.innerHeight - box.bottom;
    setAbove(below < MENU_HEIGHT && box.top > below);
    setActive(index);
    setOpen(true);
  };
  const choose = (index) => {
    setOpen(false);
    if (options[index] && index !== selected) onChange(options[index].value);
  };

  const typeahead = (key) => {
    const now = Date.now();
    const fresh = now - typed.current.at > 700;
    const text = (fresh ? '' : typed.current.text) + key.toLowerCase();
    typed.current = { text, at: now };
    const from = open ? active : Math.max(selected, 0);
    // A new search starts after the current option, so repeating a letter cycles.
    const start = text.length === 1 ? from + 1 : from;
    for (let i = 0; i < options.length; i++) {
      const index = (start + i) % options.length;
      if (options[index].label.toLowerCase().startsWith(text)) {
        if (open) setActive(index);
        else show(index);
        return;
      }
    }
  };

  const onKeyDown = (event) => {
    const { key } = event;
    if (event.ctrlKey || event.metaKey || (event.altKey && key.length === 1))
      return;
    const last = options.length - 1;
    const typing = Date.now() - typed.current.at <= 700;
    if (key === 'Tab') {
      if (open) choose(active);
      return;
    }
    if (key === 'Escape') {
      if (!open) return;
      setOpen(false);
    } else if (key === 'Enter' || (key === ' ' && !typing)) {
      if (open) choose(active);
      else show();
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      if (!open) show();
      else
        setActive((index) =>
          Math.min(last, Math.max(0, index + (key === 'ArrowDown' ? 1 : -1))),
        );
    } else if (key === 'Home' || key === 'End') {
      const index = key === 'Home' ? 0 : last;
      if (open) setActive(index);
      else show(index);
    } else if (open && (key === 'PageDown' || key === 'PageUp')) {
      setActive((index) =>
        Math.min(last, Math.max(0, index + (key === 'PageDown' ? 8 : -8))),
      );
    } else if (key.length === 1) {
      typeahead(key);
    } else {
      return;
    }
    event.preventDefault();
  };

  return (
    <div ref={rootRef} className={`std-select ${className}`}>
      <button
        type="button"
        id={id}
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        className="std-input std-select-trigger"
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      >
        <span>{options[selected]?.label}</span>
        <CaretDownIcon size={16} weight="bold" aria-hidden="true" />
      </button>
      {open && (
        <ul
          ref={menuRef}
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className={`std-select-menu ${above ? 'is-above' : ''}`}
          // Keep focus on the trigger while clicking or dragging the scrollbar.
          onMouseDown={(event) => event.preventDefault()}
        >
          {options.map((option, index) => (
            // Keyboard input is handled by the trigger, which keeps focus.
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events
            <li
              key={option.value}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === selected}
              className={index === active ? 'is-active' : undefined}
              onMouseMove={() => setActive(index)}
              onClick={() => choose(index)}
            >
              <span>{option.label}</span>
              {index === selected && (
                <CheckIcon size={16} weight="bold" aria-hidden="true" />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default StudioSelect;

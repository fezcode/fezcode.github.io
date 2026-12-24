import React from 'react';
import { useVisualSettings } from '../context/VisualSettingsContext';
import '../styles/Vocab.css';

// Themes whose side panel is dark; the rest show entries on paper.
const DARK_PANELS = ['brutalist', 'kilim'];

/** Wraps a vocabulary definition so its colours suit whichever panel it is in. */
export default function VocabEntry({ children }) {
  const { fezcodexTheme } = useVisualSettings();
  const dark = DARK_PANELS.includes(fezcodexTheme);
  return (
    <div className={`vocab-entry${dark ? ' vocab-entry-dark' : ''}`}>
      {children}
    </div>
  );
}

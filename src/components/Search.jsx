import React from 'react';
import { useVisualSettings } from '../context/VisualSettingsContext';
import LineupSearch from './lineup/LineupSearch';
import { SKINS } from './lineup/skins';

// The search behind the button at the top of the page. One component serves
// every theme; Ctrl+K has its own palettes.
const Search = ({ isVisible, toggleSearch }) => {
  const { fezcodexTheme } = useVisualSettings();
  if (!isVisible) return null;
  return (
    <LineupSearch
      theme={SKINS[fezcodexTheme] ? fezcodexTheme : 'brutalist'}
      toggleSearch={toggleSearch}
    />
  );
};

export default Search;

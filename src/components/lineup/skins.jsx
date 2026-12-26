import React from 'react';
import { KnitBand, YARN } from '../knit';
import { KilimStripe } from '../kilim';

// Each theme's words, wrapper class and ornament. Colours and type live in
// styles/LineupSearch.css under .ls-<theme>.
const count = (one, many) => (n) => `${n} ${n === 1 ? one : many}`;

export const SKINS = {
  brutalist: {
    label: 'Find',
    placeholder: 'type_here',
    loading: 'Syncing',
    count: count('match', 'matches'),
    empty: 'No results found',
  },
  studio: {
    chrome: 'std-chrome',
    label: 'Find',
    placeholder: 'anything',
    loading: 'Opening the index…',
    count: count('match', 'matches'),
    empty: 'Nothing here. Try a shorter word.',
  },
  luxe: {
    label: 'Seek',
    placeholder: 'the archive',
    loading: 'Opening the archive…',
    count: count('entry', 'entries'),
    empty: 'The archive holds no such record.',
  },
  terracotta: {
    label: 'Find',
    placeholder: 'anything',
    loading: 'Loading the index…',
    count: count('match', 'matches'),
    empty: 'Nothing hangs on this line.',
  },
  mist: {
    label: 'look for',
    placeholder: 'something',
    loading: 'condensing…',
    count: (n) => `${n} surfaced`,
    empty: 'nothing surfaced',
  },
  ledger: {
    chrome: 'ldg-chrome',
    label: 'Lookup',
    placeholder: 'entry',
    loading: 'Binding the index…',
    count: count('entry', 'entries'),
    empty: 'No entry filed under this name',
  },
  orbit: {
    chrome: 'orb-chrome',
    label: 'Find',
    placeholder: 'anything',
    loading: 'Opening the index…',
    count: count('match', 'matches'),
    empty: 'Nothing in range. Try a shorter word.',
  },
  knit: {
    chrome: 'knt-chrome',
    ground: 'knt-wool-bark',
    label: 'Find',
    placeholder: 'a thread',
    loading: 'Winding the index…',
    count: count('match', 'matches'),
    empty: 'No such thread. Try a shorter word.',
    ornament: (
      <KnitBand pattern="zigzag" colors={{ bg: YARN.bark, fg: YARN.gold }} />
    ),
  },
  kilim: {
    chrome: 'klm-chrome',
    ground: 'klm-wool-walnut',
    label: 'Find',
    placeholder: 'a knot',
    loading: 'Winding the yarn…',
    count: count('match', 'matches'),
    empty: 'No such knot. Try a shorter word.',
    ornament: <KilimStripe />,
  },
  bliss: {
    chrome: 'bl-chrome',
    label: 'Search for:',
    placeholder: 'files or folders',
    loading: 'Loading the index…',
    count: count('object', 'objects'),
    empty: 'Search is complete. There are no results to display.',
  },
};

import React, { Suspense, lazy } from 'react';
import { useParams } from 'react-router-dom';
import { AwardsMessage } from './AwardsFrame';
import { useAwards } from './useAwards';
import PlainYear from './PlainYear';

// One look per year, named by (style) in public/awards/awards.piml.
const STYLES = {
  hall: lazy(() => import('./hall/HallYear')),
  dunes: lazy(() => import('./dunes/DunesYear')),
  'sunlit-walls': lazy(() => import('./walls/WallsYear')),
};

export default function AwardsYearPage() {
  const { year } = useParams();
  const { awards, error } = useAwards();
  if (error) return <AwardsMessage error />;
  if (!awards) return <AwardsMessage />;
  const award = awards.find((entry) => String(entry.year) === year);
  if (!award) return <AwardsMessage year={year} />;
  if (award.locked) return <AwardsMessage year={year} locked />;
  const View = STYLES[award.style] || PlainYear;
  const years = awards
    .filter((entry) => !entry.locked)
    .map((entry) => entry.year)
    .sort((a, b) => a - b);
  return (
    <Suspense fallback={<AwardsMessage />}>
      <View award={award} years={years} />
    </Suspense>
  );
}

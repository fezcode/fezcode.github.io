import React, { useEffect } from 'react';
import StudioAboutPage from './studio-views/StudioAboutPage';
import { useAchievements } from '../context/AchievementContext';

/** The one About page. Older per-style links (/about/orbit and so on) redirect here. */
const AboutPage = () => {
  const { unlockAchievement } = useAchievements();

  useEffect(() => {
    unlockAchievement('curious_soul');
  }, [unlockAchievement]);

  return <StudioAboutPage />;
};

export default AboutPage;

import React, { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import Loading from '../../components/Loading';
import '../../styles/StudioApp.css';

const TierForge = lazy(() => import('../../app/apps/TierForge/TierForge'));

function TierForgePage() {
  return (
    <StudioSurface>
      <Seo
        title="Tier Forge | Fezcodex"
        description="Build custom tier lists with images or text labels, customize rows, save locally, and export as PNG."
        keywords={[
          'Fezcodex',
          'Tier List',
          'Ranker',
          'Tier List Maker',
          'Visual Ranking',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">CREATIVE · VISUAL RANKING</p>
            <h1 className="std-title">Tier forge</h1>
            <p className="std-intro">
              Organize favorites, ideas, or images into ranked tiers. Drag cards
              across rows, customize colors and labels, and capture a clean PNG
              when you are ready to share.
            </p>
          </div>
        </header>

        <Suspense fallback={<Loading />}>
          <TierForge />
        </Suspense>
      </div>
    </StudioSurface>
  );
}

export default TierForgePage;

import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import PickerWheel from '../../components/PickerWheel';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import '../../styles/StudioApp.css';

function PickerWheelPage() {
  return (
    <StudioSurface>
      <Seo
        title="Picker Wheel | Fezcodex"
        description="Make decisions or pick random items from a custom spinning wheel with quick presets, winner removal, and spin history."
        keywords={[
          'Fezcodex',
          'picker wheel',
          'decision maker',
          'random selector',
          'wheel spinner',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">DECISIONS · RANDOMIZER</p>
            <h1 className="std-title">Picker wheel</h1>
            <p className="std-intro">
              Add your own choices or load a quick preset, then spin the wheel
              for a fair random pick. Great for lunch spots, team turns, and
              tie-breakers.
            </p>
          </div>
        </header>

        <PickerWheel />
      </div>
    </StudioSurface>
  );
}

export default PickerWheelPage;

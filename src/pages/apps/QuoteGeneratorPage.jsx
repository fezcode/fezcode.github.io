import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import QuoteGeneratorApp from '../../app/QuoteGenerator/QuoteGeneratorApp';
import '../../styles/StudioApp.css';
import './QuoteGenerator.css';

// Quote generator, in the Studio (Daylight) style: the quote on a colour-field
// stage with size and export controls around it, and a tabbed panel beside
// it for looks, words, type and canvas.
const QuoteGeneratorPage = () => (
  <StudioSurface>
    <Seo
      title="Quote Generator | Fezcodex"
      description="Turn a quote into an image: pick a look, set the type, and download it as PNG, JPEG or WebP."
      keywords={[
        'Fezcodex',
        'quote generator',
        'quote image',
        'typography',
        'image maker',
      ]}
    />
    <div className="std-page sapp">
      <Link to="/apps" className="sapp-back">
        <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
      </Link>

      <header className="sapp-head">
        <div>
          <p className="std-eyebrow">WORDS · IMAGE MAKER</p>
          <h1 className="std-title">Quote generator</h1>
          <p className="std-intro">
            Put a quote on a card worth sharing. Pick one of the looks, tune the
            type and colours, then download it or copy it straight to your
            clipboard.
          </p>
        </div>
      </header>

      <QuoteGeneratorApp />
    </div>
  </StudioSurface>
);

export default QuoteGeneratorPage;

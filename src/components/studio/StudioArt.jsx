import React, { useEffect, useRef, useState } from 'react';
import { appIcons } from '../../utils/appIcons';
import { ShapesIcon } from '@phosphor-icons/react';
import { useAnimation } from '../../context/AnimationContext';
import { FLOW_PALETTES, registerFlowTile } from './flowField';

const heights = [
  18, 23, 15, 30, 39, 28, 45, 50, 37, 29, 43, 53, 41, 26, 20, 33, 45, 32, 40,
  21, 26, 37, 18, 29, 39, 27, 16, 23,
];

const PALETTE_NAMES = Object.keys(FLOW_PALETTES);
const paletteFor = (slug) =>
  PALETTE_NAMES[
    [...slug].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381) %
      PALETTE_NAMES.length
  ];

// The CSS washes under the water: also the whole look without WebGL.
const washFor = (palette) => {
  const [base, a, b, c] = FLOW_PALETTES[palette];
  return {
    backgroundColor: base,
    backgroundImage: `radial-gradient(120% 90% at 15% 10%, ${a}, transparent 60%), radial-gradient(90% 80% at 90% 30%, ${b}, transparent 65%), radial-gradient(80% 90% at 55% 100%, ${c}, transparent 60%)`,
  };
};

// A project cover: the thumbnail floats, framed, on its own moving Flow field.
const StudioProjectCover = ({ item }) => {
  const [failedSource, setFailedSource] = useState(null);
  const hostRef = useRef(null);
  const canvasRef = useRef(null);
  const { reduceMotion = false } = useAnimation() || {};
  const slug = item.slug || item.title || 'project';
  const palette = paletteFor(slug);
  const hasImage = item.image && failedSource !== item.image;
  const monogram = (item.title || item.slug || 'Project')
    .split(/[\s.-]+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toLowerCase();

  useEffect(() => {
    if (!hostRef.current || !canvasRef.current) return undefined;
    const cleanup = registerFlowTile({
      host: hostRef.current,
      canvas: canvasRef.current,
      palette,
      seed: slug,
      still: reduceMotion,
    });
    return cleanup || undefined;
  }, [palette, slug, reduceMotion]);

  return (
    <div
      ref={hostRef}
      className="std-pool"
      data-palette={palette}
      style={washFor(palette)}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="std-pool-water" />
      {hasImage ? (
        <span className="std-pool-shot">
          <img
            src={item.image}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setFailedSource(item.image)}
          />
        </span>
      ) : (
        <span className="std-pool-mark">{monogram}.</span>
      )}
    </div>
  );
};

const StudioArt = ({ item, compact = false, project = false }) => {
  const slug = item.slug || '';
  const isAudio = /fezynth|timp|music|audio|bpm/.test(slug);
  const isPiml = /piml/.test(slug);
  const isMarble = /ebru|vitray/.test(slug);
  const isPattern = /morphogenesis|pattern|spirograph|chladni/.test(slug);
  const Icon =
    appIcons[item.icon] || appIcons[`${item.icon}Icon`] || ShapesIcon;
  if (project) return <StudioProjectCover item={item} />;
  return (
    <div
      className={`std-cover ${isPiml ? 'std-cover-code' : isMarble ? 'std-art-marble' : isPattern ? 'std-art-pattern' : ''}`}
      aria-hidden="true"
    >
      {isPiml ? (
        compact ? (
          <span>(p)</span>
        ) : (
          <span>
            (codex)
            <br />
            &nbsp; (author) Samil
            <br />
            &nbsp; (status) curious
          </span>
        )
      ) : isAudio ? (
        <div className="std-waveform">
          {heights.slice(0, compact ? 8 : heights.length).map((height, i) => (
            <span key={i} style={{ height: compact ? height / 2 : height }} />
          ))}
        </div>
      ) : isMarble || isPattern ? null : item.image ? (
        <img
          src={item.image}
          alt=""
          loading="lazy"
          onError={(event) => {
            event.currentTarget.style.display = 'none';
          }}
        />
      ) : (
        <Icon size={compact ? 23 : 44} weight="light" />
      )}
    </div>
  );
};

export default StudioArt;

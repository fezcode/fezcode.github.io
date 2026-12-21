import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRightIcon } from '@phosphor-icons/react';
import { useAnimation } from '../../context/AnimationContext';
import StudioArt from './StudioArt';
import { FLOW_PALETTES, registerFlowTile } from './flowField';

const PALETTE_NAMES = Object.keys(FLOW_PALETTES);

// The same project always gets the same water.
export const paletteFor = (slug) =>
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

// A project card that is all water: a moving Flow field fills the whole card,
// and the thumbnail and text float on it.
const StudioProjectCard = ({ project }) => {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);
  const { reduceMotion = false } = useAnimation() || {};
  const slug = project.slug || project.title || 'project';
  const palette = paletteFor(slug);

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
    <Link
      ref={hostRef}
      to={`/projects/${project.slug}`}
      className="std-project-card std-pcard"
      data-palette={palette}
      style={washFor(palette)}
    >
      <canvas ref={canvasRef} className="std-pool-water" aria-hidden="true" />
      <StudioArt item={project} project />
      <h3>
        {project.title}
        <ArrowUpRightIcon size={20} className="shrink-0" aria-hidden="true" />
      </h3>
      {project.shortDescription && <p>{project.shortDescription}</p>}
      <span className="std-label">
        {(project.technologies || []).slice(0, 3).join(' · ')}
      </span>
    </Link>
  );
};

export default StudioProjectCard;

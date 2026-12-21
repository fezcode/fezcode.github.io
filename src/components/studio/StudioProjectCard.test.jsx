import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import StudioProjectCard from './StudioProjectCard';
import { FLOW_PALETTES } from './flowField';

const renderCard = (project) =>
  render(
    <MemoryRouter>
      <StudioProjectCard project={project} />
    </MemoryRouter>,
  );

describe('StudioProjectCard', () => {
  it('fills the whole card with Flow water, with washes when WebGL is missing', () => {
    renderCard({
      slug: 'gobake',
      title: 'gobake',
      image: '/images/projects/gobake/gobake-thumbnail.webp',
      technologies: ['Go'],
    });
    const link = screen.getByRole('link', { name: /gobake/ });
    expect(Object.keys(FLOW_PALETTES)).toContain(link.dataset.palette);
    expect(link.style.backgroundImage).toContain('radial-gradient');
    // eslint-disable-next-line testing-library/no-node-access
    expect(link.querySelector('canvas.std-pool-water')).toBeInTheDocument();
    // eslint-disable-next-line testing-library/no-node-access
    expect(link.querySelector('.std-pool-shot img')).toHaveAttribute(
      'src',
      '/images/projects/gobake/gobake-thumbnail.webp',
    );
  });

  it('shows a monogram on the water when there is no image', () => {
    renderCard({ slug: 'open-tab', title: 'Open Tab' });
    expect(screen.getByText('ot.')).toBeInTheDocument();
  });

  it('gives the same project the same palette every time', () => {
    const { unmount } = renderCard({ slug: 'tivi', title: 'tivi' });
    // eslint-disable-next-line testing-library/no-node-access
    const first = document.querySelector('.std-pcard').dataset.palette;
    unmount();
    renderCard({ slug: 'tivi', title: 'tivi' });
    // eslint-disable-next-line testing-library/no-node-access
    expect(document.querySelector('.std-pcard').dataset.palette).toBe(first);
  });
});

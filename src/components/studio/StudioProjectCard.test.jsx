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
  it('floats the thumbnail on a Flow pool, with washes when WebGL is missing', () => {
    renderCard({
      slug: 'gobake',
      title: 'gobake',
      image: '/images/projects/gobake/gobake-thumbnail.webp',
      technologies: ['Go'],
    });
    const link = screen.getByRole('link', { name: /gobake/ });
    // eslint-disable-next-line testing-library/no-node-access
    const pool = link.querySelector('.std-pool');
    expect(Object.keys(FLOW_PALETTES)).toContain(pool.dataset.palette);
    expect(pool.style.backgroundImage).toContain('radial-gradient');
    // eslint-disable-next-line testing-library/no-node-access
    expect(pool.querySelector('.std-pool-shot img')).toHaveAttribute(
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
    const first = document.querySelector('.std-pool').dataset.palette;
    unmount();
    renderCard({ slug: 'tivi', title: 'tivi' });
    // eslint-disable-next-line testing-library/no-node-access
    expect(document.querySelector('.std-pool').dataset.palette).toBe(first);
  });
});

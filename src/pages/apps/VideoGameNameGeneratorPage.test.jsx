import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ToastContext } from '../../context/ToastContext';
import VideoGameNameGeneratorPage from './VideoGameNameGeneratorPage';

vi.mock('../../components/studio/StudioSurface', () => ({
  default: ({ children }) => <div>{children}</div>,
}));
vi.mock('../../components/studio/StudioFlow', () => ({ default: () => null }));
vi.mock('../../components/studio/StudioShapes', () => ({
  default: () => null,
}));
vi.mock('../../components/Seo', () => ({ default: () => null }));

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

const renderPage = () =>
  render(
    <ToastContext.Provider value={{ addToast: vi.fn() }}>
      <MemoryRouter>
        <VideoGameNameGeneratorPage />
      </MemoryRouter>
    </ToastContext.Provider>,
  );
const title = () => screen.getByTestId('spotlight').textContent;
const button = (name) => screen.getByRole('button', { name });

describe('VideoGameNameGeneratorPage', () => {
  it('rerolls the batch for the chosen word count', async () => {
    renderPage();
    await userEvent.click(button('3'));
    expect(button('3')).toHaveAttribute('aria-pressed', 'true');
    expect(title().split(' ')).toHaveLength(3);
    const saves = within(screen.getByTestId('batch')).getAllByRole('button', {
      name: /^Save /,
    });
    expect(saves).toHaveLength(12);
  });

  it('keeps a locked word while rolling', async () => {
    renderPage();
    await userEvent.click(button('4'));
    const [word] = within(screen.getByTestId('spotlight')).getAllByRole(
      'button',
    );
    const kept = word.textContent;
    await userEvent.click(word);
    const before = title();
    await userEvent.click(button('Reroll the rest'));
    expect(title()).not.toBe(before);
    expect(title()).toContain(kept);
  });

  it('rules out word counts that cannot work and explains a dead end', async () => {
    renderPage();
    await userEvent.click(button('1'));
    await userEvent.click(button('Always'));
    expect(screen.getByRole('status')).toHaveTextContent(
      'No title pattern fits',
    );
    expect(button('Roll name')).toBeDisabled();
    await userEvent.click(button('2'));
    expect(button('1')).toBeDisabled();
    expect(title()).toMatch(/^The /);
  });

  it('puts your own word in and remembers saved names', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText('Must include'), 'goat');
    expect(title()).toContain('Goat');
    const saved = title();
    await userEvent.click(button('Save'));
    cleanup();
    renderPage();
    await userEvent.click(button(/^Shortlist/));
    expect(
      within(screen.getByRole('dialog')).getByText(saved),
    ).toBeInTheDocument();
  });
});

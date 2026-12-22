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
    // Some bold titles have a single word to change, and nothing left to roll.
    await userEvent.click(button('Classic'));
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

  it('offers how strange to be until a style is chosen', async () => {
    renderPage();
    await userEvent.click(button('Wild'));
    expect(button('Wild')).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(
      screen.getByRole('combobox', { name: 'Naming style' }),
    );
    await userEvent.click(
      screen.getByRole('option', { name: /Papers, Please/ }),
    );
    expect(screen.queryByRole('button', { name: 'Wild' })).toBeNull();
    expect(screen.getAllByText(/^Strange sentence ·/)).toHaveLength(12);
  });

  it('shows the whole title, punctuation included', async () => {
    renderPage();
    await userEvent.click(button('Add a subtitle'));
    await userEvent.click(button('24 names per batch'));
    const rows = within(screen.getByTestId('batch')).getAllByTitle(
      'Show in spotlight',
    );
    for (const row of rows) {
      await userEvent.click(row);
      expect(row.textContent.startsWith(title())).toBe(true);
    }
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

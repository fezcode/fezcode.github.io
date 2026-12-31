import React from 'react';
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ToastContext } from '../../context/ToastContext';
import { createMeltRenderer } from './gooey-melt/renderer';
import { readPhoto } from './gooey-melt/photos';
import GooeyMeltPage, { frameSize } from './GooeyMeltPage';

vi.mock('../../components/studio/StudioSurface', () => ({
  default: ({ children }) => <div>{children}</div>,
}));
vi.mock('../../components/studio/StudioFlow', () => ({ default: () => null }));
vi.mock('../../components/studio/StudioShapes', () => ({
  default: () => null,
}));
vi.mock('../../components/Seo', () => ({ default: () => null }));
// Reduced motion: the page opens paused, so no frame loop runs here.
vi.mock('../../context/AnimationContext', () => ({
  useAnimation: () => ({ reduceMotion: true }),
}));
vi.mock('./gooey-melt/renderer', () => ({ createMeltRenderer: vi.fn() }));
vi.mock('./gooey-melt/photos', () => ({
  SAMPLES: ['dusk', 'tide'].map((name) => ({
    name,
    make: () => ({ name, width: 100, height: 100 }),
  })),
  readPhoto: vi.fn(),
  thumbOf: () => '',
}));

const renderer = {
  maxSize: 4096,
  setPhoto: vi.fn(),
  draw: vi.fn(),
  destroy: vi.fn(),
};
const addToast = vi.fn();

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = () => ({ drawImage: vi.fn() });
  HTMLCanvasElement.prototype.toBlob = (done) => done(new Blob(['png']));
  URL.createObjectURL = () => 'blob:melt';
  URL.revokeObjectURL = () => {};
});
beforeEach(() => {
  vi.clearAllMocks();
  createMeltRenderer.mockReturnValue(renderer);
});
afterEach(cleanup);

const renderPage = () =>
  render(
    <ToastContext.Provider value={{ addToast }}>
      <MemoryRouter>
        <GooeyMeltPage />
      </MemoryRouter>
    </ToastContext.Provider>,
  );
const canvas = () => screen.getByRole('img', { name: /melting into/ });

describe('GooeyMeltPage', () => {
  it('opens half melted with two sample photos, paused for reduced motion', () => {
    renderPage();
    expect(screen.getByText('dusk')).toBeInTheDocument();
    expect(screen.getByText('tide')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled();
    expect(renderer.draw).toHaveBeenLastCalledWith(
      0.25,
      expect.objectContaining({ melt: 'drip' }),
    );
  });

  it('puts a picked photo in its own slot', async () => {
    readPhoto.mockResolvedValue({ name: 'cat', width: 300, height: 200 });
    renderPage();
    await userEvent.upload(
      screen.getByLabelText('Choose photo 2'),
      new File(['x'], 'cat.png', { type: 'image/png' }),
    );
    expect(await screen.findByText('cat.png')).toBeInTheDocument();
    expect(screen.getByText('dusk')).toBeInTheDocument();
    expect(renderer.setPhoto).toHaveBeenLastCalledWith(
      1,
      expect.objectContaining({ name: 'cat' }),
    );
  });

  it('keeps the old photo and says so when a file cannot be read', async () => {
    readPhoto.mockRejectedValue(new Error('nope'));
    renderPage();
    await userEvent.upload(
      screen.getByLabelText('Choose photo 1'),
      new File(['x'], 'bad.png', { type: 'image/png' }),
    );
    await waitFor(() =>
      expect(addToast).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'error' }),
      ),
    );
    expect(screen.getByText('dusk')).toBeInTheDocument();
  });

  it('swaps the photos', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: /Swap/ }));
    expect(renderer.setPhoto).toHaveBeenNthCalledWith(
      3,
      0,
      expect.objectContaining({ name: 'tide' }),
    );
  });

  it('redraws for a new style, a scrub and a new shape', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: /Lava/ }));
    fireEvent.change(screen.getByLabelText('Position in the melt'), {
      target: { value: '0.4' },
    });
    expect(renderer.draw).toHaveBeenLastCalledWith(
      0.4,
      expect.objectContaining({ melt: 'lava' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Story' }));
    expect(canvas()).toHaveAttribute('width', '608');
    expect(canvas()).toHaveAttribute('height', '1080');
  });

  it('saves a large still, then returns to the preview size', async () => {
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: /Save still/ }));
    expect(click).toHaveBeenCalled();
    expect(addToast).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'PNG, 2160 × 2160.' }),
    );
    expect(canvas()).toHaveAttribute('width', '1080');
    click.mockRestore();
  });

  it('says so when the browser cannot record video', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: /Save loop/ }));
    expect(addToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Video not supported' }),
    );
  });

  it('explains itself without WebGL', () => {
    createMeltRenderer.mockReturnValue(null);
    renderPage();
    expect(screen.getByRole('alert')).toHaveTextContent('needs WebGL');
    expect(screen.getByRole('button', { name: /Save still/ })).toBeDisabled();
  });

  it('always uses even frame sizes, for video encoders', () => {
    [1, 4 / 5, 9 / 16, 16 / 9, 1.337].forEach((aspect) => {
      frameSize(aspect, 1080).forEach((side) => expect(side % 2).toBe(0));
    });
  });
});

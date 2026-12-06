import { renderHook, act, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import usePulse, { formatCount, pulsePostId, PULSE_URL } from './usePulse';

const stats = (over = {}) => ({
  visits: 10,
  reactions: { like: 1, love: 2, laugh: 0, mindblown: 0, think: 0, sad: 0 },
  mine: [],
  ...over,
});

function respond(body, ok = true, status = 200) {
  return Promise.resolve({ ok, status, json: () => Promise.resolve(body) });
}

describe('usePulse', () => {
  beforeEach(() => {
    window.localStorage.clear();
    global.fetch = vi.fn();
  });
  afterEach(() => vi.restoreAllMocks());

  it('counts a visit and loads the numbers', async () => {
    fetch.mockReturnValueOnce(respond(stats()));
    const { result } = renderHook(() => usePulse('hello'));
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.visits).toBe(10);
    expect(fetch.mock.calls[0][0]).toBe(`${PULSE_URL}/v1/visit?post=hello`);
    expect(fetch.mock.calls[0][1]).toMatchObject({ method: 'POST', credentials: 'omit' });
  });

  it('turns off quietly when the service fails', async () => {
    fetch.mockReturnValueOnce(respond({ error: 'unknown post' }, false, 404));
    const { result } = renderHook(() => usePulse('hello'));
    await waitFor(() => expect(result.current.status).toBe('off'));
  });

  it('toggles a reaction optimistically and sends an explicit state', async () => {
    fetch.mockReturnValueOnce(respond(stats()));
    const { result } = renderHook(() => usePulse('hello'));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    fetch.mockReturnValueOnce(respond(stats({ reactions: { ...stats().reactions, love: 3 }, mine: ['love'] })));
    act(() => result.current.toggle('love'));
    expect(result.current.mine).toEqual(['love']);
    expect(result.current.reactions.love).toBe(3);
    expect(fetch.mock.calls[1][0]).toBe(`${PULSE_URL}/v1/react?post=hello&r=love&on=1`);
    await waitFor(() => expect(result.current.pending.love).toBeUndefined());
    expect(JSON.parse(window.localStorage.getItem('pulse:mine:hello'))).toEqual(['love']);

    fetch.mockReturnValueOnce(respond(stats()));
    act(() => result.current.toggle('love'));
    expect(fetch.mock.calls[2][0]).toContain('r=love&on=0');
    await waitFor(() => expect(result.current.mine).toEqual([]));
  });

  it('reverts when saving a reaction fails', async () => {
    fetch.mockReturnValueOnce(respond(stats()));
    const { result } = renderHook(() => usePulse('hello'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    fetch.mockReturnValueOnce(respond({ error: 'slow down' }, false, 429));
    act(() => result.current.toggle('sad'));
    expect(result.current.mine).toEqual(['sad']);
    await waitFor(() => expect(result.current.mine).toEqual([]));
    expect(result.current.reactions.sad).toBe(0);
  });

  it('remembers picks from earlier days in the browser', async () => {
    window.localStorage.setItem('pulse:mine:hello', JSON.stringify(['think', 'bogus']));
    fetch.mockReturnValueOnce(respond(stats({ mine: [] })));
    const { result } = renderHook(() => usePulse('hello'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.mine).toEqual(['think']);
  });
});

describe('helpers', () => {
  it('formats counts', () => {
    expect(formatCount(0)).toBe('0');
    expect(formatCount(1284)).toBe('1,284');
    expect(formatCount(12400)).toBe('12.4k');
    expect(formatCount(250000)).toBe('250k');
    expect(formatCount(1200000)).toBe('1.2M');
  });
  it('builds post ids', () => {
    expect(pulsePostId('attention', 'how-llms-work')).toBe('how-llms-work/attention');
    expect(pulsePostId('tl-lgtm')).toBe('tl-lgtm');
    expect(pulsePostId(undefined)).toBeNull();
  });
});

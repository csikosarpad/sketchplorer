import { afterEach, describe, expect, it, vi } from 'vitest';

import { loadValidatedJson } from './loadValidatedJson';
import { testRoomSchema } from '@/types/roomGeometry';
import testRoom from '../../public/levels/test-room.json';

afterEach(() => vi.unstubAllGlobals());

describe('loadValidatedJson', () => {
  it('loads and validates level data without a browser-cache fallback', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(testRoom)));
    vi.stubGlobal('fetch', fetch);
    const controller = new AbortController();
    await expect(loadValidatedJson('levels/test-room.json', testRoomSchema, controller.signal))
      .resolves.toEqual(testRoom);
    expect(fetch).toHaveBeenCalledWith('levels/test-room.json', {
      signal: controller.signal, cache: 'no-store',
    });
  });

  it('rejects an HTTP error with the requested file and status', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
    await expect(loadValidatedJson('levels/test-room.json', testRoomSchema, new AbortController().signal))
      .rejects.toThrow('JSON request failed (levels/test-room.json): 404');
  });

  it.each([
    ['malformed JSON', 'not JSON'],
    ['invalid geometry', JSON.stringify({ ...testRoom, spawn: { x: 0, y: 0 } })],
  ])('rejects %s instead of substituting the built-in room', async (_name, body) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body)));
    await expect(loadValidatedJson('levels/test-room.json', testRoomSchema, new AbortController().signal))
      .rejects.toThrow();
  });

  it('propagates network failures', async () => {
    const error = new TypeError('Network unavailable');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(error));
    await expect(loadValidatedJson('levels/test-room.json', testRoomSchema, new AbortController().signal))
      .rejects.toBe(error);
  });

  it('does not request data for an already aborted load', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const controller = new AbortController();
    controller.abort();
    await expect(loadValidatedJson('levels/test-room.json', testRoomSchema, controller.signal))
      .rejects.toMatchObject({ name: 'AbortError' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('does not validate a late response after cancellation', async () => {
    const controller = new AbortController();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => {
        controller.abort();
        return testRoom;
      },
    }));
    const parse = vi.spyOn(testRoomSchema, 'parse');
    await expect(loadValidatedJson('levels/test-room.json', testRoomSchema, controller.signal))
      .rejects.toMatchObject({ name: 'AbortError' });
    expect(parse).not.toHaveBeenCalled();
    parse.mockRestore();
  });
});

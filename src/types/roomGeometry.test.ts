import { describe, expect, it } from 'vitest';

import { testRoomSchema } from './roomGeometry';
import testRoom from '../../public/levels/test-room.json';

describe('test-room geometry', () => {
  it.each([
    ['unknown fields', { ...testRoom, speed: 200 }],
    ['missing obstacles', { ...testRoom, rectangles: undefined }],
    ['out-of-bounds spawn', { ...testRoom, spawn: { x: 57, y: 360 } }],
    ['invalid rectangle size', { ...testRoom, rectangles: [{ x: 100, y: 100, width: 0, height: 10 }] }],
    ['rectangle outside room', { ...testRoom, rectangles: [{ x: 1200, y: 100, width: 32, height: 10 }] }],
    ['circle outside room', { ...testRoom, circles: [{ x: 60, y: 100, radius: 12 }] }],
    ['spawn touching a wall', { ...testRoom, spawn: { x: 344, y: 400 } }],
    ['spawn inside a circle', { ...testRoom, spawn: { x: 450, y: 120 } }],
  ])('rejects %s', (_name, data) => {
    expect(testRoomSchema.safeParse(data).success).toBe(false);
  });
});

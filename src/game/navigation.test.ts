import { describe, expect, it } from 'vitest';

import type { Point2D } from '@/types';
import { RoomNavigator } from './navigation';
import { ROOM_BOUNDS, testRoomSchema } from '@/types/roomGeometry';
import testRoomData from '../../public/levels/test-room.json';

const { rectangles: ROOM_RECTANGLES, circles: ROOM_CIRCLES } = testRoomSchema.parse(testRoomData);

const radius = 9;
const navigator = new RoomNavigator({
  bounds: ROOM_BOUNDS,
  rectangles: ROOM_RECTANGLES,
  circles: ROOM_CIRCLES,
}, radius);

function expectSafePath(start: Point2D, path: Point2D[]): void {
  let previous = start;
  for (const point of path) {
    const steps = Math.ceil(Math.hypot(point.x - previous.x, point.y - previous.y));
    for (let step = 0; step <= steps; step += 1) {
      const t = steps === 0 ? 1 : step / steps;
      const x = previous.x + (point.x - previous.x) * t;
      const y = previous.y + (point.y - previous.y) * t;
      expect(x).toBeGreaterThanOrEqual(ROOM_BOUNDS.x + radius - 0.1);
      expect(x).toBeLessThanOrEqual(ROOM_BOUNDS.x + ROOM_BOUNDS.width - radius + 0.1);
      expect(y).toBeGreaterThanOrEqual(ROOM_BOUNDS.y + radius - 0.1);
      expect(y).toBeLessThanOrEqual(ROOM_BOUNDS.y + ROOM_BOUNDS.height - radius + 0.1);
      for (const rect of ROOM_RECTANGLES) {
        const closestX = Math.max(rect.x, Math.min(rect.x + rect.width, x));
        const closestY = Math.max(rect.y, Math.min(rect.y + rect.height, y));
        expect(Math.hypot(x - closestX, y - closestY)).toBeGreaterThanOrEqual(radius - 0.1);
      }
      for (const circle of ROOM_CIRCLES) {
        expect(Math.hypot(x - circle.x, y - circle.y))
          .toBeGreaterThanOrEqual(circle.radius + radius - 0.1);
      }
    }
    previous = point;
  }
}

describe('RoomNavigator', () => {
  it('uses a direct route through unobstructed space', () => {
    expect(navigator.findPath({ x: 640, y: 360 }, { x: 700, y: 360 }))
      .toEqual([{ x: 700, y: 360 }]);
  });

  it.each([
    { x: 150, y: 120 },
    { x: 390, y: 100 },
    { x: 650, y: 120 },
    { x: 1100, y: 130 },
    { x: 1100, y: 350 },
    { x: 1100, y: 625 },
    { x: 650, y: 625 },
    { x: 200, y: 600 },
  ])('reaches the maze region at %o without crossing walls', (goal) => {
    const start = { x: 640, y: 360 };
    const path = navigator.findPath(start, goal);
    if (!path) throw new Error('Expected a route through the maze');
    expect(path[path.length - 1]).toEqual(goal);
    expectSafePath(start, path);
  });

  it('routes through the left passage rather than crossing its walls', () => {
    const start = { x: 640, y: 360 };
    const goal = { x: 200, y: 250 };
    const path = navigator.findPath(start, goal);
    if (!path) throw new Error('Expected a route through the passage');
    expect(path.length).toBeGreaterThan(1);
    expectSafePath(start, path);
  });

  it('projects wall, circular obstacle, and outside clicks to safe points', () => {
    const start = { x: 640, y: 360 };
    const wall = navigator.findPath(start, { x: 809, y: 300 });
    const circle = navigator.findPath({ x: 390, y: 120 }, { x: 450, y: 120 });
    const outside = navigator.findPath(start, { x: 0, y: 330 });
    if (!wall || !circle || !outside) throw new Error('Expected projected routes');
    expect(wall[wall.length - 1].x).toBeCloseTo(784.9);
    expect(circle[circle.length - 1].x).toBeCloseTo(408.9);
    expect(outside[outside.length - 1].x).toBeCloseTo(64.1);
    expectSafePath(start, wall);
    expectSafePath({ x: 390, y: 120 }, circle);
    expectSafePath(start, outside);
  });

  it('can plan from contact with a wall and reports disconnected regions', () => {
    const start = { x: 791, y: 300 };
    const path = navigator.findPath(start, { x: 700, y: 340 });
    if (!path) throw new Error('Expected a route away from the wall');
    expectSafePath(start, path);
    const divided = new RoomNavigator({
      bounds: { x: 0, y: 0, width: 400, height: 300 },
      rectangles: [{ x: 190, y: 0, width: 20, height: 300 }],
      circles: [],
    }, radius);
    expect(divided.findPath({ x: 100, y: 150 }, { x: 300, y: 150 })).toBeNull();
  });
});

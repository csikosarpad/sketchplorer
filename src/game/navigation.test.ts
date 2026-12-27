import { describe, expect, it } from 'vitest';

import type { Point2D } from '../types';
import { RoomNavigator } from './navigation';
import { ROOM_BOUNDS, ROOM_CIRCLES, ROOM_RECTANGLES } from './roomGeometry';

const navigator = new RoomNavigator({
  bounds: ROOM_BOUNDS,
  rectangles: ROOM_RECTANGLES,
  circles: ROOM_CIRCLES,
}, 14);

function expectSafePath(start: Point2D, path: Point2D[]): void {
  let previous = start;
  for (const point of path) {
    const steps = Math.ceil(Math.hypot(point.x - previous.x, point.y - previous.y));
    for (let step = 0; step <= steps; step += 1) {
      const t = steps === 0 ? 1 : step / steps;
      const x = previous.x + (point.x - previous.x) * t;
      const y = previous.y + (point.y - previous.y) * t;
      expect(x).toBeGreaterThanOrEqual(59);
      expect(x).toBeLessThanOrEqual(1221);
      expect(y).toBeGreaterThanOrEqual(59);
      expect(y).toBeLessThanOrEqual(661);
      for (const rect of ROOM_RECTANGLES) {
        const closestX = Math.max(rect.x, Math.min(rect.x + rect.width, x));
        const closestY = Math.max(rect.y, Math.min(rect.y + rect.height, y));
        expect(Math.hypot(x - closestX, y - closestY)).toBeGreaterThan(13);
      }
      for (const circle of ROOM_CIRCLES) {
        expect(Math.hypot(x - circle.x, y - circle.y)).toBeGreaterThan(circle.radius + 13);
      }
    }
    previous = point;
  }
}

describe('RoomNavigator', () => {
  it('uses a direct route through unobstructed space', () => {
    expect(navigator.findPath({ x: 640, y: 360 }, { x: 700, y: 360 }))
      .toEqual([{ x: 700, y: 360 }]);
    expect(navigator.findPath({ x: 640, y: 360 }, { x: 61, y: 360 }))
      .toEqual([{ x: 61, y: 360 }]);
  });

  it('routes around obstacles while keeping the explorer clear', () => {
    const start = { x: 640, y: 360 };
    const goal = { x: 1000, y: 600 };
    const path = navigator.findPath(start, goal);
    expect(path).not.toBeNull();
    if (!path) throw new Error('Expected a route');
    expect(path.length).toBeGreaterThan(1);
    expect(path[path.length - 1]).toEqual(goal);
    expectSafePath(start, path);
  });

  it('can route from below an obstacle to its projected upper edge', () => {
    const start = { x: 1000, y: 600 };
    const path = navigator.findPath(start, { x: 1000, y: 500 });
    if (!path) throw new Error('Expected a route around the obstacle');
    expect(path[path.length - 1].y).toBeCloseTo(449.9);
    expectSafePath(start, path);
  });

  it('projects obstacle and wall clicks to a nearby safe position', () => {
    const start = { x: 640, y: 360 };
    const insideRectangle = navigator.findPath(start, { x: 900, y: 500 });
    const insideCircle = navigator.findPath(start, { x: 934, y: 178 });
    const outsideRoom = navigator.findPath(start, { x: 0, y: 360 });
    if (!insideRectangle || !insideCircle || !outsideRoom) throw new Error('Expected routes');
    expect(insideRectangle[insideRectangle.length - 1].x).toBeCloseTo(900);
    expect(insideRectangle[insideRectangle.length - 1].y).toBeCloseTo(449.9);
    expect(Math.hypot(
      insideCircle[insideCircle.length - 1].x - 934,
      insideCircle[insideCircle.length - 1].y - 178,
    )).toBeCloseTo(66.1);
    expect(outsideRoom[outsideRoom.length - 1].x).toBeCloseTo(66.1);
    expectSafePath(start, insideRectangle);
    expectSafePath(start, insideCircle);
    expectSafePath(start, outsideRoom);
  });

  it('can plan from contact with an obstacle and reports disconnected regions', () => {
    expect(navigator.findPath({ x: 394, y: 160 }, { x: 500, y: 300 })).not.toBeNull();
    const divided = new RoomNavigator({
      bounds: { x: 0, y: 0, width: 400, height: 300 },
      rectangles: [{ x: 190, y: 0, width: 20, height: 300 }],
      circles: [],
    }, 14);
    expect(divided.findPath({ x: 100, y: 150 }, { x: 300, y: 150 })).toBeNull();
  });

  it.each([
    [{ x: 394, y: 160 }, { x: 150, y: 300 }],
    [{ x: 934, y: 238 }, { x: 1000, y: 80 }],
    [{ x: 60, y: 660 }, { x: 1220, y: 60 }],
    [{ x: 846, y: 500 }, { x: 1000, y: 600 }],
    [{ x: 1134, y: 500 }, { x: 1000, y: 360 }],
  ])('plans around geometry from contact at %o', (start, goal) => {
    const path = navigator.findPath(start, goal);
    if (!path) throw new Error('Expected a route');
    expectSafePath(start, path);
  });
});

import type { Point2D } from '../types';

interface Rectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface Circle extends Point2D {
  readonly radius: number;
}

export interface NavigationGeometry {
  readonly bounds: Rectangle;
  readonly rectangles: readonly Rectangle[];
  readonly circles: readonly Circle[];
}

const GRID_SIZE = 24;
const PATH_MARGIN = 6;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function segmentNearPoint(from: Point2D, to: Point2D, point: Point2D, radius: number): boolean {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : clamp(
    ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared, 0, 1,
  );
  return Math.hypot(from.x + t * dx - point.x, from.y + t * dy - point.y) < radius;
}

function segmentIntersectsRectangle(from: Point2D, to: Point2D, rect: Rectangle): boolean {
  const epsilon = 0.000001;
  let lower = 0;
  let upper = 1;
  for (const [position, direction, min, max] of [
    [from.x, to.x - from.x, rect.x + epsilon, rect.x + rect.width - epsilon],
    [from.y, to.y - from.y, rect.y + epsilon, rect.y + rect.height - epsilon],
  ]) {
    if (direction === 0) {
      if (position < min || position > max) return false;
    } else {
      const first = (min - position) / direction;
      const second = (max - position) / direction;
      lower = Math.max(lower, Math.min(first, second));
      upper = Math.min(upper, Math.max(first, second));
      if (lower > upper) return false;
    }
  }
  return true;
}

export class RoomNavigator {
  private readonly clearance: number;
  private readonly columns: number;
  private readonly rows: number;
  private readonly nodes: (Point2D | null)[];

  public constructor(
    private readonly room: NavigationGeometry,
    private readonly radius: number,
  ) {
    this.clearance = radius + PATH_MARGIN;
    this.columns = Math.floor((room.bounds.width - 2 * this.clearance) / GRID_SIZE) + 1;
    this.rows = Math.floor((room.bounds.height - 2 * this.clearance) / GRID_SIZE) + 1;
    this.nodes = [];
    for (let y = 0; y < this.rows; y += 1) {
      for (let x = 0; x < this.columns; x += 1) {
        const point = {
          x: room.bounds.x + this.clearance + x * GRID_SIZE,
          y: room.bounds.y + this.clearance + y * GRID_SIZE,
        };
        this.nodes.push(this.isClear(point, this.clearance) ? point : null);
      }
    }
  }

  public findPath(start: Point2D, requested: Point2D): Point2D[] | null {
    if (Math.hypot(requested.x - start.x, requested.y - start.y) <= 4) {
      return [start];
    }
    const goal = this.nearestSafePoint(requested, start);
    if (!goal) {
      return null;
    }
    if (this.segmentClear(start, goal, this.radius - 0.1)) {
      return [goal];
    }

    const first = this.nearestVisibleNode(start);
    const last = this.nearestVisibleNode(goal);
    if (first === -1 || last === -1) {
      return null;
    }

    const costs = new Float64Array(this.nodes.length).fill(Infinity);
    const parents = new Int32Array(this.nodes.length).fill(-1);
    const open = new Set<number>([first]);
    const closed = new Set<number>();
    costs[first] = 0;
    const destination = this.nodes[last];
    if (!destination) {
      return null;
    }

    while (open.size > 0) {
      let current = -1;
      let best = Infinity;
      for (const index of open) {
        const point = this.nodes[index];
        if (!point) continue;
        const score = costs[index] + Math.hypot(point.x - destination.x, point.y - destination.y);
        if (score < best) {
          best = score;
          current = index;
        }
      }
      if (current === -1) break;
      if (current === last) {
        const path: Point2D[] = [goal];
        for (let index = current; index !== -1; index = parents[index]) {
          const point = this.nodes[index];
          if (point) path.push(point);
        }
        return path.reverse();
      }

      open.delete(current);
      closed.add(current);
      const currentPoint = this.nodes[current];
      if (!currentPoint) continue;
      const column = current % this.columns;
      const row = Math.floor(current / this.columns);
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const x = column + dx;
          const y = row + dy;
          if ((dx === 0 && dy === 0) || x < 0 || y < 0 || x >= this.columns || y >= this.rows) continue;
          const neighbor = y * this.columns + x;
          const point = this.nodes[neighbor];
          if (!point || closed.has(neighbor) || !this.segmentClear(currentPoint, point, this.clearance)) continue;
          const cost = costs[current] + Math.hypot(point.x - currentPoint.x, point.y - currentPoint.y);
          if (cost < costs[neighbor]) {
            costs[neighbor] = cost;
            parents[neighbor] = current;
            open.add(neighbor);
          }
        }
      }
    }
    return null;
  }

  private nearestSafePoint(requested: Point2D, start: Point2D): Point2D | null {
    if (!Number.isFinite(requested.x) || !Number.isFinite(requested.y)) return null;
    if (this.isClear(requested, this.radius + 0.5)) {
      return { x: requested.x, y: requested.y };
    }
    const bounds = this.room.bounds;
    const padding = this.clearance + 0.1;
    const point = {
      x: clamp(requested.x, bounds.x + padding, bounds.x + bounds.width - padding),
      y: clamp(requested.y, bounds.y + padding, bounds.y + bounds.height - padding),
    };

    for (let iteration = 0; iteration < 12; iteration += 1) {
      for (const rect of this.room.rectangles) {
        const nearestX = clamp(point.x, rect.x, rect.x + rect.width);
        const nearestY = clamp(point.y, rect.y, rect.y + rect.height);
        const dx = point.x - nearestX;
        const dy = point.y - nearestY;
        const distance = Math.hypot(dx, dy);
        if (distance > 0 && distance < padding) {
          point.x = nearestX + dx * padding / distance;
          point.y = nearestY + dy * padding / distance;
        } else if (distance === 0) {
          const options = [
            { x: rect.x - padding, y: point.y },
            { x: rect.x + rect.width + padding, y: point.y },
            { x: point.x, y: rect.y - padding },
            { x: point.x, y: rect.y + rect.height + padding },
          ];
          options.sort((a, b) => {
            const da = Math.hypot(a.x - point.x, a.y - point.y);
            const db = Math.hypot(b.x - point.x, b.y - point.y);
            return da - db || Math.hypot(a.x - start.x, a.y - start.y) - Math.hypot(b.x - start.x, b.y - start.y);
          });
          point.x = options[0].x;
          point.y = options[0].y;
        }
      }
      for (const circle of this.room.circles) {
        let dx = point.x - circle.x;
        let dy = point.y - circle.y;
        let distance = Math.hypot(dx, dy);
        if (distance < circle.radius + padding) {
          if (distance === 0) {
            dx = start.x - circle.x;
            dy = start.y - circle.y;
            distance = Math.hypot(dx, dy);
            if (distance === 0) {
              dx = 1;
              dy = 0;
              distance = 1;
            }
          }
          point.x = circle.x + dx * (circle.radius + padding) / distance;
          point.y = circle.y + dy * (circle.radius + padding) / distance;
        }
      }
      point.x = clamp(point.x, bounds.x + padding, bounds.x + bounds.width - padding);
      point.y = clamp(point.y, bounds.y + padding, bounds.y + bounds.height - padding);
      if (this.isClear(point, this.clearance)) return point;
    }
    return null;
  }

  private nearestVisibleNode(point: Point2D): number {
    const candidates = this.nodes.flatMap((node, index) => node
      ? [{ index, distance: Math.hypot(node.x - point.x, node.y - point.y) }]
      : []);
    candidates.sort((a, b) => a.distance - b.distance);
    for (const candidate of candidates) {
      const node = this.nodes[candidate.index];
      if (node && this.segmentClear(point, node, this.radius - 0.1)) return candidate.index;
    }
    return -1;
  }

  private segmentClear(from: Point2D, to: Point2D, clearance: number): boolean {
    const { bounds } = this.room;
    const insideBounds = (point: Point2D) =>
      point.x >= bounds.x + clearance && point.x <= bounds.x + bounds.width - clearance
      && point.y >= bounds.y + clearance && point.y <= bounds.y + bounds.height - clearance;
    if (!insideBounds(from) || !insideBounds(to)) return false;
    for (const rect of this.room.rectangles) {
      if (segmentIntersectsRectangle(from, to, {
        x: rect.x - clearance, y: rect.y,
        width: rect.width + 2 * clearance, height: rect.height,
      }) || segmentIntersectsRectangle(from, to, {
        x: rect.x, y: rect.y - clearance,
        width: rect.width, height: rect.height + 2 * clearance,
      })) return false;
      for (const x of [rect.x, rect.x + rect.width]) {
        for (const y of [rect.y, rect.y + rect.height]) {
          if (segmentNearPoint(from, to, { x, y }, clearance)) return false;
        }
      }
    }
    return this.room.circles.every((circle) =>
      !segmentNearPoint(from, to, circle, circle.radius + clearance));
  }

  private isClear(point: Point2D, clearance: number): boolean {
    const { bounds } = this.room;
    if (point.x < bounds.x + clearance || point.x > bounds.x + bounds.width - clearance
      || point.y < bounds.y + clearance || point.y > bounds.y + bounds.height - clearance) return false;
    for (const rect of this.room.rectangles) {
      const x = clamp(point.x, rect.x, rect.x + rect.width);
      const y = clamp(point.y, rect.y, rect.y + rect.height);
      if (Math.hypot(point.x - x, point.y - y) < clearance) return false;
    }
    return this.room.circles.every((circle) =>
      Math.hypot(point.x - circle.x, point.y - circle.y) >= circle.radius + clearance);
  }
}

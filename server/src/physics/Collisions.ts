import { Obstacle, Vector2 } from '@haba/shared';

export interface CollisionResult {
  collided: boolean;
  normal: Vector2;
  depth: number;
}

export class Physics {
  /**
   * Distance between two points
   */
  static distance(a: Vector2, b: Vector2): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Normalize a vector
   */
  static normalize(v: Vector2): Vector2 {
    const len = Math.sqrt(v.x * v.x + v.y * v.y);
    if (len === 0) return { x: 0, y: 0 };
    return { x: v.x / len, y: v.y / len };
  }

  /**
   * Clamp a value between min and max
   */
  static clamp(val: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, val));
  }

  /**
   * Check and resolve collision between a circle (e.g. player) and a solid box obstacle.
   * Returns corrected position if collided.
   */
  static resolveCircleBoxCollision(
    circlePos: Vector2,
    radius: number,
    obstacle: Obstacle
  ): Vector2 {
    if (obstacle.isWalkable) return circlePos;

    // Obstacle bounds
    const minX = obstacle.x - obstacle.width / 2;
    const maxX = obstacle.x + obstacle.width / 2;
    const minY = obstacle.y - obstacle.height / 2;
    const maxY = obstacle.y + obstacle.height / 2;

    // Closest point on the AABB to the circle center
    const closestX = this.clamp(circlePos.x, minX, maxX);
    const closestY = this.clamp(circlePos.y, minY, maxY);

    const distX = circlePos.x - closestX;
    const distY = circlePos.y - closestY;
    const distSq = distX * distX + distY * distY;

    if (distSq < radius * radius && distSq > 0.0001) {
      const dist = Math.sqrt(distSq);
      const overlap = radius - dist;
      const nx = distX / dist;
      const ny = distY / dist;

      return {
        x: circlePos.x + nx * overlap,
        y: circlePos.y + ny * overlap
      };
    } else if (distSq <= 0.0001) {
      // Center inside box: push out to nearest edge
      const dl = Math.abs(circlePos.x - minX);
      const dr = Math.abs(maxX - circlePos.x);
      const dt = Math.abs(circlePos.y - minY);
      const db = Math.abs(maxY - circlePos.y);
      const minD = Math.min(dl, dr, dt, db);

      if (minD === dl) return { x: minX - radius, y: circlePos.y };
      if (minD === dr) return { x: maxX + radius, y: circlePos.y };
      if (minD === dt) return { x: circlePos.x, y: minY - radius };
      return { x: circlePos.x, y: maxY + radius };
    }

    return circlePos;
  }

  /**
   * Test ball bouncing against an obstacle.
   * Modifies ball position and reflects velocity if collided.
   */
  static checkBallObstacleBounce(
    ballPos: Vector2,
    ballVel: Vector2,
    radius: number,
    obstacle: Obstacle
  ): { bounced: boolean; newPos: Vector2; newVel: Vector2 } {
    if (obstacle.isWalkable) {
      return { bounced: false, newPos: ballPos, newVel: ballVel };
    }

    const minX = obstacle.x - obstacle.width / 2;
    const maxX = obstacle.x + obstacle.width / 2;
    const minY = obstacle.y - obstacle.height / 2;
    const maxY = obstacle.y + obstacle.height / 2;

    const closestX = this.clamp(ballPos.x, minX, maxX);
    const closestY = this.clamp(ballPos.y, minY, maxY);

    const distX = ballPos.x - closestX;
    const distY = ballPos.y - closestY;
    const distSq = distX * distX + distY * distY;

    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq) || 0.001;
      const nx = distX / dist;
      const ny = distY / dist;

      // Reflect velocity: v' = v - 2 * (v . n) * n
      const dot = ballVel.x * nx + ballVel.y * ny;
      if (dot < 0) {
        // Moving towards the obstacle
        const damping = 0.85;
        const rx = (ballVel.x - 2 * dot * nx) * damping;
        const ry = (ballVel.y - 2 * dot * ny) * damping;

        return {
          bounced: true,
          newPos: {
            x: closestX + nx * (radius + 2),
            y: closestY + ny * (radius + 2)
          },
          newVel: { x: rx, y: ry }
        };
      }
    }

    return { bounced: false, newPos: ballPos, newVel: ballVel };
  }

  /**
   * Circle vs Circle intersection check
   */
  static circlesIntersect(
    posA: Vector2,
    radiusA: number,
    posB: Vector2,
    radiusB: number
  ): boolean {
    const dx = posB.x - posA.x;
    const dy = posB.y - posA.y;
    const radSum = radiusA + radiusB;
    return dx * dx + dy * dy <= radSum * radSum;
  }

  /**
   * Raycast check against box obstacles to verify line-of-sight
   */
  static hasLineOfSight(
    start: Vector2,
    end: Vector2,
    obstacles: Obstacle[]
  ): boolean {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist === 0) return true;

    const steps = Math.ceil(dist / 20); // sample every 20px
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = start.x + dx * t;
      const py = start.y + dy * t;

      for (const obs of obstacles) {
        if (obs.isWalkable) continue;
        const minX = obs.x - obs.width / 2;
        const maxX = obs.x + obs.width / 2;
        const minY = obs.y - obs.height / 2;
        const maxY = obs.y + obs.height / 2;

        if (px >= minX && px <= maxX && py >= minY && py <= maxY) {
          return false; // ray hit an obstacle
        }
      }
    }

    return true;
  }
}

import {
  ArenaMap,
  BotDifficulty,
  EmoteType,
  GAME_CONFIG,
  Obstacle,
  Player,
  PowerUp,
  Vector2
} from '@haba/shared';
import { Physics } from '../physics/Collisions';
import { BallEngine } from './BallEngine';

export interface BotDecision {
  movement: Vector2;
  facingAngle: number;
  throwBall?: boolean;
  dash?: boolean;
  emote?: EmoteType;
}

export class BotController {
  private lastThrowAttempt: Map<string, number> = new Map();
  private lastDashAttempt: Map<string, number> = new Map();
  private lastEmoteTime: Map<string, number> = new Map();
  private targetPositions: Map<string, Vector2> = new Map();
  private changeTargetTime: Map<string, number> = new Map();

  constructor(private map: ArenaMap, private ballEngine: BallEngine) {}

  public updateBot(
    bot: Player,
    players: Record<string, Player>,
    powerUps: PowerUp[],
    difficulty: BotDifficulty = 'NORMAL',
    now: number,
    dt: number,
    timer: number = 15
  ): BotDecision {
    if (bot.state === 'ELIMINATED' || bot.state === 'SPECTATING') {
      return { movement: { x: 0, y: 0 }, facingAngle: 0 };
    }

    const ball = this.ballEngine.getBall();
    const hasBall = ball.ownerId === bot.id;
    const isChaser = hasBall || bot.state === 'INFECTED';

    // Filter valid targets (not eliminated/spectating, and not on same team)
    const validTargets = Object.values(players).filter(p => {
      if (p.id === bot.id) return false;
      if (p.state === 'ELIMINATED' || p.state === 'SPECTATING') return false;
      if (bot.team !== 'NONE' && p.team === bot.team) return false; // No friendly fire
      if (bot.state === 'INFECTED' && p.state === 'INFECTED') return false; // Infected don't target infected
      return true;
    });

    // 1. Check for incoming ball danger & emergency tactical dodge
    const dodgeDecision = this.checkBallDodge(bot, difficulty, now);
    if (dodgeDecision) {
      return dodgeDecision;
    }

    // 2. Moroccan Personality Emote checks
    const emote = this.checkPersonalityEmote(bot, isChaser, timer, now);

    // 3. Chaser AI vs Runner AI
    let decision: BotDecision;
    if (isChaser) {
      decision = this.updateChaserBot(bot, validTargets, difficulty, now, dt);
    } else {
      const ballOwner = ball.ownerId ? players[ball.ownerId] : null;
      decision = this.updateRunnerBot(bot, ballOwner || null, powerUps, difficulty, now, dt);
    }

    if (emote) {
      decision.emote = emote;
    }

    return decision;
  }

  /**
   * Detects if a flying ball is heading directly towards the bot and triggers a tactical dodge/dash
   */
  private checkBallDodge(bot: Player, difficulty: BotDifficulty, now: number): BotDecision | null {
    const ball = this.ballEngine.getBall();
    if (ball.state !== 'FLYING' || ball.lastThrowerId === bot.id) return null;

    const distToBall = Physics.distance(bot.position, ball.position);
    if (distToBall > 420) return null;

    // Check if ball velocity points towards bot
    const toBot = { x: bot.position.x - ball.position.x, y: bot.position.y - ball.position.y };
    const ballSpeed = Math.sqrt(ball.velocity.x * ball.velocity.x + ball.velocity.y * ball.velocity.y);
    if (ballSpeed < 50) return null;

    const dot = (ball.velocity.x * toBot.x + ball.velocity.y * toBot.y) / (ballSpeed * distToBall);

    // Dot product > 0.7 means ball is flying directly at bot!
    if (dot > 0.7) {
      const dodgeProb =
        difficulty === 'LEGEND' ? 0.98 : difficulty === 'HARD' ? 0.85 : difficulty === 'NORMAL' ? 0.5 : 0.2;

      if (Math.random() < dodgeProb) {
        // Calculate perpendicular dodge direction
        const perpX = -ball.velocity.y / ballSpeed;
        const perpY = ball.velocity.x / ballSpeed;

        // Choose the side with more open space (avoid dodging into a wall)
        const leftCandidate = { x: bot.position.x + perpX * 80, y: bot.position.y + perpY * 80 };
        const rightCandidate = { x: bot.position.x - perpX * 80, y: bot.position.y - perpY * 80 };

        const leftBlocked = this.isPositionBlocked(leftCandidate);
        const dodgeDir: Vector2 = leftBlocked ? { x: -perpX, y: -perpY } : { x: perpX, y: perpY };

        const lastDash = this.lastDashAttempt.get(bot.id) || 0;
        const shouldDash =
          bot.dash.canDash &&
          bot.dash.stamina >= 35 &&
          now - lastDash > 1000 &&
          (difficulty === 'LEGEND' || difficulty === 'HARD' || Math.random() < 0.6);

        if (shouldDash) {
          this.lastDashAttempt.set(bot.id, now);
        }

        const dodgeAngle = Math.atan2(dodgeDir.y, dodgeDir.x);
        return {
          movement: dodgeDir,
          facingAngle: dodgeAngle,
          dash: shouldDash
        };
      }
    }

    return null;
  }

  /**
   * Smart Chaser logic with obstacle steering, predictive aiming, trick shots, and dash closing
   */
  private updateChaserBot(
    bot: Player,
    targets: Player[],
    difficulty: BotDifficulty,
    now: number,
    dt: number
  ): BotDecision {
    if (targets.length === 0) {
      return { movement: { x: 0, y: 0 }, facingAngle: bot.facingAngle };
    }

    // 1. Target Evaluation
    let bestTarget: Player | null = null;
    let bestScore = Infinity;

    for (const target of targets) {
      const dist = Physics.distance(bot.position, target.position);
      const hasLOS = Physics.hasLineOfSight(bot.position, target.position, this.map.obstacles);
      let score = dist;

      if (!hasLOS) score += 350;
      if (target.hasShield) score += 200; // Prefer unshielded targets
      if (target.speedMultiplier > 1.2) score += 100; // Harder to hit fast targets

      if (score < bestScore) {
        bestScore = score;
        bestTarget = target;
      }
    }

    if (!bestTarget) {
      return { movement: { x: 0, y: 0 }, facingAngle: bot.facingAngle };
    }

    const dist = Physics.distance(bot.position, bestTarget.position);
    const hasLOS = Physics.hasLineOfSight(bot.position, bestTarget.position, this.map.obstacles);

    // 2. Lead Prediction & Aim Angle
    const leadMultiplier =
      difficulty === 'LEGEND' ? 1.0 : difficulty === 'HARD' ? 0.9 : difficulty === 'NORMAL' ? 0.7 : 0.3;

    const targetVel = bestTarget.velocity || { x: 0, y: 0 };
    const travelTime = Math.min(dist / GAME_CONFIG.BALL_BASE_SPEED, 0.45) * leadMultiplier;
    const predictedPos: Vector2 = {
      x: bestTarget.position.x + targetVel.x * travelTime,
      y: bestTarget.position.y + targetVel.y * travelTime
    };

    let aimAngle = Math.atan2(predictedPos.y - bot.position.y, predictedPos.x - bot.position.x);

    // Hard/Legend bots: Trick-shot bank angles if direct LOS is obstructed
    if (!hasLOS && (difficulty === 'HARD' || difficulty === 'LEGEND')) {
      const trickAngle = this.findBankShotAngle(bot.position, bestTarget.position);
      if (trickAngle !== null) {
        aimAngle = trickAngle;
      }
    }

    // 3. Movement with Obstacle Steering
    const directDir = Physics.normalize({
      x: bestTarget.position.x - bot.position.x,
      y: bestTarget.position.y - bot.position.y
    });

    const steerDir = this.steerAroundObstacles(bot.position, directDir);

    // 4. Dash to close distance or secure the tag
    let shouldDash = false;
    const lastDash = this.lastDashAttempt.get(bot.id) || 0;
    const dashCooldown = difficulty === 'LEGEND' ? 1300 : difficulty === 'HARD' ? 1800 : 2500;

    if (
      bot.dash.canDash &&
      bot.dash.stamina >= 35 &&
      now - lastDash > dashCooldown &&
      dist > 180 &&
      dist < 480 &&
      hasLOS
    ) {
      const dashChance = difficulty === 'LEGEND' ? 0.85 : difficulty === 'HARD' ? 0.65 : 0.3;
      if (Math.random() < dashChance) {
        shouldDash = true;
        this.lastDashAttempt.set(bot.id, now);
      }
    }

    // 5. Throw Timing & Accuracy
    let shouldThrow = false;
    const lastThrow = this.lastThrowAttempt.get(bot.id) || 0;
    const throwDelay =
      difficulty === 'LEGEND' ? 350 : difficulty === 'HARD' ? 500 : difficulty === 'NORMAL' ? 750 : 1100;

    if (now - lastThrow > throwDelay) {
      if (hasLOS && dist < 500) {
        shouldThrow = true;
        this.lastThrowAttempt.set(bot.id, now);
      } else if (dist < 260) {
        shouldThrow = true;
        this.lastThrowAttempt.set(bot.id, now);
      }
    }

    return {
      movement: steerDir,
      facingAngle: aimAngle,
      throwBall: shouldThrow,
      dash: shouldDash
    };
  }

  /**
   * Smart Runner logic: seeks cover behind obstacles, grabs nearby power-ups, and avoids corners
   */
  private updateRunnerBot(
    bot: Player,
    ballOwner: Player | null,
    powerUps: PowerUp[],
    difficulty: BotDifficulty,
    now: number,
    dt: number
  ): BotDecision {
    let desiredDir: Vector2 = { x: 0, y: 0 };
    let shouldDash = false;

    // 1. Power-Up Opportunism: If advantageous power-up is nearby, detour to grab it!
    if (powerUps.length > 0 && difficulty !== 'EASY') {
      let nearestPU: PowerUp | null = null;
      let minPUDist = 450;

      for (const pu of powerUps) {
        const d = Physics.distance(bot.position, pu.position);
        if (d < minPUDist) {
          minPUDist = d;
          nearestPU = pu;
        }
      }

      if (nearestPU && (!ballOwner || Physics.distance(nearestPU.position, ballOwner.position) > 200)) {
        desiredDir = Physics.normalize({
          x: nearestPU.position.x - bot.position.x,
          y: nearestPU.position.y - bot.position.y
        });
      }
    }

    // 2. Flee / Cover Logic against Ball Owner
    if (ballOwner && ballOwner.id !== bot.id) {
      const distToOwner = Physics.distance(bot.position, ballOwner.position);

      if (distToOwner < 650) {
        // Find cover point behind nearest obstacle to break LOS
        if (difficulty === 'HARD' || difficulty === 'LEGEND') {
          const coverDir = this.findCoverDirection(bot.position, ballOwner.position);
          if (coverDir) {
            desiredDir = coverDir;
          }
        }

        if (desiredDir.x === 0 && desiredDir.y === 0) {
          // Standard flee direction + lateral evasion
          const awayDir = Physics.normalize({
            x: bot.position.x - ballOwner.position.x,
            y: bot.position.y - ballOwner.position.y
          });

          const perp: Vector2 = { x: -awayDir.y * 0.5, y: awayDir.x * 0.5 };
          desiredDir = Physics.normalize({
            x: awayDir.x + perp.x,
            y: awayDir.y + perp.y
          });
        }

        // Emergency sprint dash if chaser gets dangerously close
        const lastDash = this.lastDashAttempt.get(bot.id) || 0;
        if (
          distToOwner < 280 &&
          bot.dash.canDash &&
          bot.dash.stamina >= 35 &&
          now - lastDash > 1500
        ) {
          shouldDash = true;
          this.lastDashAttempt.set(bot.id, now);
        }
      } else if (desiredDir.x === 0 && desiredDir.y === 0) {
        desiredDir = this.getWanderingDirection(bot, now);
      }
    } else if (desiredDir.x === 0 && desiredDir.y === 0) {
      desiredDir = this.getWanderingDirection(bot, now);
    }

    // Apply obstacle steering
    const steerDir = this.steerAroundObstacles(bot.position, desiredDir);
    const facingAngle =
      steerDir.x !== 0 || steerDir.y !== 0 ? Math.atan2(steerDir.y, steerDir.x) : bot.facingAngle;

    return {
      movement: steerDir,
      facingAngle,
      dash: shouldDash
    };
  }

  /**
   * Steering behavior: casts feeler rays and deflects movement around obstacle geometry
   */
  private steerAroundObstacles(position: Vector2, desiredDir: Vector2): Vector2 {
    const feelerDist = 65;
    const ahead = {
      x: position.x + desiredDir.x * feelerDist,
      y: position.y + desiredDir.y * feelerDist
    };

    let avoidanceForce = { x: 0, y: 0 };
    let hasObstacle = false;

    for (const obs of this.map.obstacles) {
      if (obs.isWalkable) continue;

      const buffer = GAME_CONFIG.PLAYER_RADIUS + 15;
      const insideBox =
        ahead.x >= obs.x - obs.width / 2 - buffer &&
        ahead.x <= obs.x + obs.width / 2 + buffer &&
        ahead.y >= obs.y - obs.height / 2 - buffer &&
        ahead.y <= obs.y + obs.height / 2 + buffer;

      if (insideBox) {
        hasObstacle = true;
        const pushX = position.x - obs.x;
        const pushY = position.y - obs.y;
        const len = Math.sqrt(pushX * pushX + pushY * pushY) || 1;
        avoidanceForce.x += (pushX / len) * 1.8;
        avoidanceForce.y += (pushY / len) * 1.8;
      }
    }

    if (hasObstacle) {
      return Physics.normalize({
        x: desiredDir.x + avoidanceForce.x,
        y: desiredDir.y + avoidanceForce.y
      });
    }

    return desiredDir;
  }

  /**
   * Finds a direction towards cover to block LOS from the chaser
   */
  private findCoverDirection(botPos: Vector2, chaserPos: Vector2): Vector2 | null {
    let bestCoverDir: Vector2 | null = null;
    let minCoverDist = Infinity;

    for (const obs of this.map.obstacles) {
      if (obs.isWalkable) continue;

      // Cover point is on the opposite side of the obstacle relative to the chaser
      const toObs = Physics.normalize({ x: obs.x - chaserPos.x, y: obs.y - chaserPos.y });
      const coverPoint: Vector2 = {
        x: obs.x + toObs.x * (obs.width / 2 + 50),
        y: obs.y + toObs.y * (obs.height / 2 + 50)
      };

      const distToCover = Physics.distance(botPos, coverPoint);
      if (distToCover < 380 && distToCover < minCoverDist) {
        minCoverDist = distToCover;
        bestCoverDir = Physics.normalize({
          x: coverPoint.x - botPos.x,
          y: coverPoint.y - botPos.y
        });
      }
    }

    return bestCoverDir;
  }

  /**
   * Tests wall reflection angles for trick-shots (bank shots around corners)
   */
  private findBankShotAngle(from: Vector2, target: Vector2): number | null {
    const horizontalWalls: number[] = [60, this.map.height - 60];
    for (const wallY of horizontalWalls) {
      const mirroredY = 2 * wallY - target.y;
      const bounceAngle = Math.atan2(mirroredY - from.y, target.x - from.x);
      return bounceAngle;
    }
    return null;
  }

  private isPositionBlocked(pos: Vector2): boolean {
    const r = GAME_CONFIG.PLAYER_RADIUS;
    if (pos.x < r || pos.x > this.map.width - r || pos.y < r || pos.y > this.map.height - r) {
      return true;
    }
    for (const obs of this.map.obstacles) {
      if (obs.isWalkable) continue;
      if (
        pos.x >= obs.x - obs.width / 2 - r &&
        pos.x <= obs.x + obs.width / 2 + r &&
        pos.y >= obs.y - obs.height / 2 - r &&
        pos.y <= obs.y + obs.height / 2 + r
      ) {
        return true;
      }
    }
    return false;
  }

  private checkPersonalityEmote(
    bot: Player,
    isChaser: boolean,
    timer: number,
    now: number
  ): EmoteType | null {
    const lastEmote = this.lastEmoteTime.get(bot.id) || 0;
    if (now - lastEmote < 5000) return null;

    // Low timer panic
    if (isChaser && timer <= 3) {
      this.lastEmoteTime.set(bot.id, now);
      return 'WAYLI';
    }

    // Occasional taunts
    if (Math.random() < 0.008) {
      this.lastEmoteTime.set(bot.id, now);
      return isChaser ? 'HABA' : 'ZID';
    }

    return null;
  }

  private getWanderingDirection(bot: Player, now: number): Vector2 {
    let target = this.targetPositions.get(bot.id);
    const lastChange = this.changeTargetTime.get(bot.id) || 0;

    if (!target || now - lastChange > 3500 || Physics.distance(bot.position, target) < 70) {
      const spawn = this.map.spawnPoints[Math.floor(Math.random() * this.map.spawnPoints.length)];
      target = { ...spawn };
      this.targetPositions.set(bot.id, target);
      this.changeTargetTime.set(bot.id, now);
    }

    return Physics.normalize({
      x: target.x - bot.position.x,
      y: target.y - bot.position.y
    });
  }
}

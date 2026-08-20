import {
  ArenaMap,
  Ball,
  GAME_CONFIG,
  Player,
  Vector2
} from '@haba/shared';
import { Physics } from '../physics/Collisions';

export interface BallHitEvent {
  victim: Player;
  attacker: Player | null;
  shieldBlocked: boolean;
  isBomb: boolean;
  position: Vector2;
  splashVictims?: Player[];
}

export class BallEngine {
  private ball: Ball;
  private throwCooldowns: Map<string, number> = new Map();
  private throwCooldownOverride: number | null = null;
  private maxBouncesOverride: number | null = null;

  constructor(private map: ArenaMap) {
    this.ball = this.createInitialBall();
  }

  getBall(): Ball {
    return this.ball;
  }

  reset(ownerId?: string, position?: Vector2) {
    this.ball = {
      position: position || { x: this.map.width / 2, y: this.map.height / 2 },
      velocity: { x: 0, y: 0 },
      state: ownerId ? 'HELD' : 'FREE',
      ownerId: ownerId || null,
      lastThrowerId: null,
      radius: GAME_CONFIG.BALL_RADIUS,
      speed: GAME_CONFIG.BALL_BASE_SPEED,
      bouncesLeft: GAME_CONFIG.BALL_MAX_BOUNCES,
      isBomb: false
    };
    this.throwCooldowns.clear();
  }

  private createInitialBall(): Ball {
    return {
      position: { x: this.map.width / 2, y: this.map.height / 2 },
      velocity: { x: 0, y: 0 },
      state: 'FREE',
      ownerId: null,
      lastThrowerId: null,
      radius: GAME_CONFIG.BALL_RADIUS,
      speed: GAME_CONFIG.BALL_BASE_SPEED,
      bouncesLeft: GAME_CONFIG.BALL_MAX_BOUNCES,
      isBomb: false
    };
  }

  setOwner(ownerId: string | null) {
    this.ball.ownerId = ownerId;
    this.ball.state = ownerId ? 'HELD' : 'FREE';
    this.ball.velocity = { x: 0, y: 0 };
    this.ball.bouncesLeft = GAME_CONFIG.BALL_MAX_BOUNCES;
    this.ball.isBomb = false;
  }

  throwBall(
    player: Player,
    angle: number,
    now: number,
    speedPct: number = 1.0
  ): boolean {
    if (this.ball.ownerId !== player.id || this.ball.state !== 'HELD') {
      return false;
    }

    const throwCooldown = this.throwCooldownOverride ?? GAME_CONFIG.BALL_THROW_COOLDOWN;
    const lastThrow = this.throwCooldowns.get(player.id) || 0;
    if (now - lastThrow < throwCooldown) {
      return false;
    }

    this.throwCooldowns.set(player.id, now);

    const isBomb = !!player.activePowerUps['BOMB_BALL'];
    if (isBomb) {
      delete player.activePowerUps['BOMB_BALL'];
    }

    this.ball.state = 'FLYING';
    this.ball.ownerId = null;
    this.ball.lastThrowerId = player.id;
    this.ball.isBomb = isBomb;
    this.ball.bouncesLeft = this.maxBouncesOverride ?? GAME_CONFIG.BALL_MAX_BOUNCES;

    const speed = GAME_CONFIG.BALL_BASE_SPEED * speedPct;
    this.ball.velocity = {
      x: Math.cos(angle) * speed,
      y: Math.sin(angle) * speed
    };

    const offset = GAME_CONFIG.BALL_HOLD_OFFSET;
    this.ball.position = {
      x: player.position.x + Math.cos(angle) * offset,
      y: player.position.y + Math.sin(angle) * offset
    };

    return true;
  }

  setConfig(throwCooldown: number, maxBounces: number) {
    this.throwCooldownOverride = throwCooldown;
    this.maxBouncesOverride = maxBounces;
  }

  update(
    dt: number,
    players: Record<string, Player>,
    now: number
  ): BallHitEvent | null {
    // 1. If ball is held, anchor it to the owner
    if (this.ball.state === 'HELD' && this.ball.ownerId) {
      const owner = players[this.ball.ownerId];
      if (owner && (owner.state === 'ALIVE' || owner.state === 'HAS_BALL')) {
        const offset = GAME_CONFIG.BALL_HOLD_OFFSET;
        this.ball.position = {
          x: owner.position.x + Math.cos(owner.facingAngle) * offset,
          y: owner.position.y + Math.sin(owner.facingAngle) * offset
        };
        this.ball.velocity = { x: 0, y: 0 };
        return null;
      } else {
        // Owner disconnected or eliminated, drop ball
        this.ball.state = 'FREE';
        this.ball.ownerId = null;
      }
    }

    // 2. If ball is flying
    if (this.ball.state === 'FLYING') {
      const thrower = this.ball.lastThrowerId ? players[this.ball.lastThrowerId] : null;

      // Magnet effect if thrower had magnet active
      if (thrower && thrower.isMagnetized) {
        let closestPlayer: Player | null = null;
        let closestDist = 350; // max magnet reach

        for (const p of Object.values(players)) {
          if (p.id === thrower.id || p.state === 'ELIMINATED' || p.state === 'SPECTATING') continue;
          const dist = Physics.distance(this.ball.position, p.position);
          if (dist < closestDist) {
            closestDist = dist;
            closestPlayer = p;
          }
        }

        if (closestPlayer) {
          const targetDir = Physics.normalize({
            x: closestPlayer.position.x - this.ball.position.x,
            y: closestPlayer.position.y - this.ball.position.y
          });

          // Blend velocity smoothly toward target
          const currentSpeed = Math.sqrt(
            this.ball.velocity.x * this.ball.velocity.x + this.ball.velocity.y * this.ball.velocity.y
          ) || GAME_CONFIG.BALL_BASE_SPEED;

          const turnRate = 4.0 * dt;
          const currentDir = Physics.normalize(this.ball.velocity);
          const blendedDir = Physics.normalize({
            x: currentDir.x + targetDir.x * turnRate,
            y: currentDir.y + targetDir.y * turnRate
          });

          this.ball.velocity = {
            x: blendedDir.x * currentSpeed,
            y: blendedDir.y * currentSpeed
          };
        }
      }

      // Step position
      this.ball.position.x += this.ball.velocity.x * dt;
      this.ball.position.y += this.ball.velocity.y * dt;

      // Apply air friction
      this.ball.velocity.x *= Math.pow(GAME_CONFIG.BALL_FRICTION, dt * 60);
      this.ball.velocity.y *= Math.pow(GAME_CONFIG.BALL_FRICTION, dt * 60);

      // 3. Obstacle Bounces
      for (const obs of this.map.obstacles) {
        const bounce = Physics.checkBallObstacleBounce(
          this.ball.position,
          this.ball.velocity,
          this.ball.radius,
          obs
        );

        if (bounce.bounced) {
          this.ball.position = bounce.newPos;
          this.ball.velocity = bounce.newVel;
          this.ball.bouncesLeft--;

          if (this.ball.bouncesLeft <= 0) {
            this.ball.state = 'FREE';
            this.ball.velocity = { x: 0, y: 0 };
          }
          break;
        }
      }

      // 4. Hit Detection against players
      for (const victim of Object.values(players)) {
        if (victim.state === 'ELIMINATED' || victim.state === 'SPECTATING') continue;

        // Prevent hitting the thrower immediately after launch
        if (
          victim.id === this.ball.lastThrowerId &&
          this.ball.bouncesLeft === GAME_CONFIG.BALL_MAX_BOUNCES
        ) {
          continue;
        }

        if (
          Physics.circlesIntersect(
            this.ball.position,
            this.ball.radius,
            victim.position,
            GAME_CONFIG.PLAYER_RADIUS
          )
        ) {
          // HIT!
          const attacker = this.ball.lastThrowerId ? players[this.ball.lastThrowerId] || null : null;
          const isBomb = this.ball.isBomb;

          if (victim.hasShield) {
            // Shield blocks hit!
            victim.hasShield = false;
            delete victim.activePowerUps['SHIELD'];

            // Deflect ball
            this.ball.velocity.x = -this.ball.velocity.x * 0.5;
            this.ball.velocity.y = -this.ball.velocity.y * 0.5;
            this.ball.state = 'FREE';

            return {
              victim,
              attacker,
              shieldBlocked: true,
              isBomb: false,
              position: { ...this.ball.position }
            };
          }

          // Successful Tag
          if (attacker) {
            attacker.stats.hits++;
          }

          let splashVictims: Player[] = [];
          if (isBomb) {
            // Splash damage tags or knocks nearby enemies
            for (const other of Object.values(players)) {
              if (
                other.id !== victim.id &&
                other.id !== this.ball.lastThrowerId &&
                other.state === 'ALIVE'
              ) {
                if (Physics.distance(this.ball.position, other.position) < 180) {
                  splashVictims.push(other);
                }
              }
            }
          }

          // Transfer ball to victim
          this.setOwner(victim.id);

          return {
            victim,
            attacker,
            shieldBlocked: false,
            isBomb,
            position: { ...this.ball.position },
            splashVictims
          };
        }
      }

      // Check if ball slowed down to near stop
      const currentSpeedSq =
        this.ball.velocity.x * this.ball.velocity.x + this.ball.velocity.y * this.ball.velocity.y;
      if (currentSpeedSq < 900) {
        // under 30px/s
        this.ball.state = 'FREE';
        this.ball.velocity = { x: 0, y: 0 };
      }
    }

    // 5. If ball is FREE on ground, first player to touch picks it up
    if (this.ball.state === 'FREE') {
      for (const player of Object.values(players)) {
        if (player.state === 'ELIMINATED' || player.state === 'SPECTATING') continue;

        if (
          Physics.circlesIntersect(
            this.ball.position,
            this.ball.radius + 6,
            player.position,
            GAME_CONFIG.PLAYER_RADIUS
          )
        ) {
          this.setOwner(player.id);
          return {
            victim: player,
            attacker: null,
            shieldBlocked: false,
            isBomb: false,
            position: { ...this.ball.position }
          };
        }
      }
    }

    return null;
  }
}

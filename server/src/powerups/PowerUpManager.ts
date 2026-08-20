import {
  ArenaMap,
  GAME_CONFIG,
  Player,
  PowerUp,
  PowerUpType,
  Vector2
} from '@haba/shared';
import { Physics } from '../physics/Collisions';

const POWERUP_TYPES: PowerUpType[] = ['SPEED', 'SHIELD', 'MAGNET', 'TELEPORT', 'BOMB_BALL'];

export class PowerUpManager {
  private powerUps: Map<string, PowerUp> = new Map();
  private lastSpawnTime: number = 0;
  private idCounter: number = 0;

  constructor(private map: ArenaMap) {}

  reset() {
    this.powerUps.clear();
    this.lastSpawnTime = Date.now();
  }

  getPowerUps(): PowerUp[] {
    return Array.from(this.powerUps.values());
  }

  update(
    now: number,
    players: Record<string, Player>,
    onCollect: (player: Player, powerUp: PowerUp) => void
  ) {
    // 1. Check expiration of player active buffs
    for (const player of Object.values(players)) {
      if (player.state === 'ELIMINATED' || player.state === 'SPECTATING') continue;

      let speedActive = false;
      let magnetActive = false;

      for (const [typeStr, expiresAt] of Object.entries(player.activePowerUps)) {
        const type = typeStr as PowerUpType;
        if (expiresAt && now > expiresAt) {
          delete player.activePowerUps[type];
        } else if (expiresAt) {
          if (type === 'SPEED') speedActive = true;
          if (type === 'MAGNET') magnetActive = true;
        }
      }

      player.speedMultiplier = speedActive ? GAME_CONFIG.PLAYER_SPEED_BOOST_MULTIPLIER : 1.0;
      player.isMagnetized = magnetActive;
    }

    // 2. Periodic spawn check
    if (
      this.powerUps.size < GAME_CONFIG.MAX_ACTIVE_POWERUPS &&
      now - this.lastSpawnTime >= GAME_CONFIG.POWERUP_SPAWN_INTERVAL_MS
    ) {
      this.spawnRandomPowerUp(now);
      this.lastSpawnTime = now;
    }

    // 3. Collision with living players
    for (const player of Object.values(players)) {
      if (player.state !== 'ALIVE' && player.state !== 'HAS_BALL') continue;

      for (const [id, powerUp] of this.powerUps.entries()) {
        if (
          Physics.circlesIntersect(
            player.position,
            GAME_CONFIG.PLAYER_RADIUS,
            powerUp.position,
            20 // powerup radius
          )
        ) {
          // Player collected powerup!
          this.applyPowerUp(player, powerUp, now);
          this.powerUps.delete(id);
          onCollect(player, powerUp);
          break;
        }
      }
    }
  }

  private spawnRandomPowerUp(now: number) {
    const spawnPoints = this.map.powerUpSpawnPoints;
    if (!spawnPoints || spawnPoints.length === 0) return;

    // Filter points that don't already have a powerup nearby
    const availablePoints = spawnPoints.filter(pt => {
      for (const pu of this.powerUps.values()) {
        if (Physics.distance(pt, pu.position) < 50) return false;
      }
      return true;
    });

    if (availablePoints.length === 0) return;

    const chosenPoint = availablePoints[Math.floor(Math.random() * availablePoints.length)];
    const chosenType = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];

    const id = `pu_${++this.idCounter}_${Date.now()}`;
    const powerUp: PowerUp = {
      id,
      type: chosenType,
      position: { ...chosenPoint },
      spawnTime: now,
      duration: GAME_CONFIG.POWERUP_DURATION_MS
    };

    this.powerUps.set(id, powerUp);
  }

  private applyPowerUp(player: Player, powerUp: PowerUp, now: number) {
    player.stats.powerupsUsed++;

    switch (powerUp.type) {
      case 'SPEED':
        player.activePowerUps['SPEED'] = now + GAME_CONFIG.POWERUP_DURATION_MS;
        player.speedMultiplier = GAME_CONFIG.PLAYER_SPEED_BOOST_MULTIPLIER;
        break;

      case 'SHIELD':
        player.hasShield = true;
        player.activePowerUps['SHIELD'] = now + 999999; // stays until hit
        break;

      case 'MAGNET':
        player.activePowerUps['MAGNET'] = now + GAME_CONFIG.POWERUP_DURATION_MS;
        player.isMagnetized = true;
        break;

      case 'TELEPORT': {
        const randomSpawn =
          this.map.spawnPoints[Math.floor(Math.random() * this.map.spawnPoints.length)];
        player.position = { ...randomSpawn };
        break;
      }

      case 'BOMB_BALL':
        player.activePowerUps['BOMB_BALL'] = now + 999999;
        break;
    }
  }
}

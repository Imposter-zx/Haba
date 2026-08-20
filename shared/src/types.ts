export interface Vector2 {
  x: number;
  y: number;
}

export type PlayerState =
  | 'LOBBY'
  | 'ALIVE'
  | 'HAS_BALL'
  | 'BALL_IN_AIR'
  | 'INFECTED'        // Infection mode: has the ball-virus
  | 'ELIMINATED'
  | 'SPECTATING'
  | 'WINNER';

export type GameMode = 'CLASSIC' | 'CHAOS' | 'TEAM_HABA' | 'INFECTION';

export type RoomStatus = 'WAITING' | 'COUNTDOWN' | 'PLAYING' | 'FINISHED';

export type PowerUpType = 'SPEED' | 'SHIELD' | 'MAGNET' | 'TELEPORT' | 'BOMB_BALL';

export type EmoteType = 'HABA' | 'WAYLI' | 'ZID' | 'SAFI' | 'MABROUK' | 'CATCH';

export type HatType = 'NONE' | 'FEZ' | 'TURBAN' | 'CROWN' | 'HOOD' | 'BERBER_BAND';

export type BallSkinType = 'CLASSIC' | 'FIRE' | 'ATLAS_STAR' | 'ENERGY_ORB' | 'GOLDEN_AMULET';

export interface EmoteEvent {
  playerId: string;
  emote: EmoteType;
  timestamp: number;
}

export interface PlayerStats {
  hits: number;
  timeSurvived: number;   // seconds
  powerupsUsed: number;
  eliminations: number;
  dashes: number;
}

export interface DashState {
  canDash: boolean;
  cooldownEndsAt: number;
  stamina: number;        // 0-100
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  color: string;
  position: Vector2;
  velocity: Vector2;
  facingAngle: number;
  state: PlayerState;
  isBot: boolean;
  isHost: boolean;
  isReady: boolean;
  score: number;
  stats: PlayerStats;
  speedMultiplier: number;
  hasShield: boolean;
  isMagnetized: boolean;
  activePowerUps: Partial<Record<PowerUpType, number>>; // expiresAt timestamp
  team: 'RED' | 'BLUE' | 'NONE';
  dash: DashState;
  isDashing: boolean;
  dashVelocity: Vector2;
  emote?: EmoteType;
  emoteExpiry?: number;
  hat?: HatType;
  ballSkin?: BallSkinType;
}

export type BallState = 'HELD' | 'FLYING' | 'FREE';

export interface Ball {
  position: Vector2;
  velocity: Vector2;
  state: BallState;
  ownerId: string | null;
  lastThrowerId: string | null;
  radius: number;
  speed: number;
  bouncesLeft: number;
  isBomb: boolean;
  skin?: BallSkinType;
}

export interface PowerUp {
  id: string;
  type: PowerUpType;
  position: Vector2;
  spawnTime: number;
  duration?: number;
}

export type ObstacleType = 'wall' | 'crate' | 'barrel' | 'fountain' | 'carpet' | 'stall' | 'arch';

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  type: ObstacleType;
  isWalkable?: boolean;
}

export interface ArenaMap {
  id: string;
  name: string;
  description?: string;
  theme?: 'medina' | 'desert' | 'kasbah' | 'blue';
  width: number;
  height: number;
  obstacles: Obstacle[];
  spawnPoints: Vector2[];
  powerUpSpawnPoints: Vector2[];
}

export type BotDifficulty = 'EASY' | 'NORMAL' | 'HARD' | 'LEGEND';

export interface RoomConfig {
  maxPlayers: number;
  minPlayers: number;
  startingTimer: number;       // seconds ball holder has
  mode: GameMode;
  mapId: string;
  // Tunable Parameters
  botDifficulty: BotDifficulty;
  ballSpeed: number;            // % of base speed (100 = default)
  playerSpeed: number;          // % of base player speed
  powerUpsEnabled: boolean;
  dashEnabled: boolean;
  infectionTimeLimitSeconds: number; // for Infection mode total match clock
  teamSize: number;             // for Team HaBa
  allowFriendlyFire: boolean;
  maxBallBounces: number;
  throwCooldownMs: number;
}

export interface GameSnapshot {
  timestamp: number;
  tick: number;
  status: RoomStatus;
  timer: number;               // ball holder countdown
  matchTimer?: number;         // overall match clock (Infection mode)
  ball: Ball;
  players: Record<string, Player>;
  powerUps: PowerUp[];
  livingPlayerCount: number;
  infectedCount?: number;
  winnerId: string | null;
  winnerTeam?: 'RED' | 'BLUE' | null;
}

export interface KillFeedEntry {
  id: string;
  timestamp: number;
  message: string;
  type: 'HIT' | 'ELIMINATION' | 'POWERUP' | 'JOIN' | 'LEAVE' | 'EMOTE' | 'INFECTION' | 'TEAM';
  playerId?: string;
  targetId?: string;
}

// Floating popup types for VFX
export type PopupType = 'TAG' | 'SHIELD_BREAK' | 'DODGED' | 'ELIMINATED' | 'POWER_UP' | 'INFECTED' | 'TEAM_SCORE';

export interface FloatingPopup {
  id: string;
  type: PopupType;
  text: string;
  position: Vector2;
  createdAt: number;
}

export interface MatchAward {
  type: 'MVP' | 'SNIPER' | 'PHANTOM' | 'SPEED_DEMON' | 'SURVIVOR';
  title: string;
  playerId: string;
  playerName: string;
  playerAvatar: string;
  description: string;
  icon: string;
}

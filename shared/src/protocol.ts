import {
  BallSkinType,
  BotDifficulty,
  EmoteType,
  GameMode,
  GameSnapshot,
  HatType,
  KillFeedEntry,
  MatchAward,
  Player,
  PowerUpType,
  RoomConfig,
  Vector2
} from './types';

// Protocol Message Types (Client -> Server)
export enum ClientOpCode {
  JOIN_ROOM = 'JOIN_ROOM',
  CREATE_ROOM = 'CREATE_ROOM',
  SET_READY = 'SET_READY',
  START_GAME = 'START_GAME',
  ADD_BOT = 'ADD_BOT',
  REMOVE_BOT = 'REMOVE_BOT',
  PLAYER_INPUT = 'PLAYER_INPUT',
  THROW_BALL = 'THROW_BALL',
  DASH = 'DASH',
  EMOTE = 'EMOTE',
  USE_POWERUP = 'USE_POWERUP',
  SPECTATE_TARGET = 'SPECTATE_TARGET',
  SET_CONFIG = 'SET_CONFIG',
  SET_COSMETICS = 'SET_COSMETICS',
  PING = 'PING'
}

// Protocol Message Types (Server -> Client)
export enum ServerOpCode {
  ROOM_JOINED = 'ROOM_JOINED',
  ROOM_STATE = 'ROOM_STATE',
  GAME_COUNTDOWN = 'GAME_COUNTDOWN',
  GAME_START = 'GAME_START',
  SNAPSHOT = 'SNAPSHOT',
  BALL_TRANSFERRED = 'BALL_TRANSFERRED',
  BALL_THROWN = 'BALL_THROWN',
  PLAYER_HIT = 'PLAYER_HIT',
  PLAYER_ELIMINATED = 'PLAYER_ELIMINATED',
  PLAYER_INFECTED = 'PLAYER_INFECTED',
  PLAYER_EMOTE = 'PLAYER_EMOTE',
  PLAYER_DASHED = 'PLAYER_DASHED',
  POWERUP_COLLECTED = 'POWERUP_COLLECTED',
  GAME_OVER = 'GAME_OVER',
  KILL_FEED = 'KILL_FEED',
  ERROR = 'ERROR',
  PONG = 'PONG'
}

// Client Payloads
export interface JoinRoomPayload {
  roomId: string;
  playerName: string;
  avatarUrl?: string;
  discordId?: string;
  hat?: HatType;
  ballSkin?: BallSkinType;
}

export interface CreateRoomPayload {
  playerName: string;
  avatarUrl?: string;
  discordId?: string;
  mode?: GameMode;
  maxPlayers?: number;
  mapId?: string;
  hat?: HatType;
  ballSkin?: BallSkinType;
}

export interface SetCosmeticsPayload {
  hat?: HatType;
  ballSkin?: BallSkinType;
}

export interface PlayerInputPayload {
  movement: Vector2;
  facingAngle: number;
  sequenceNumber: number;
}

export interface ThrowBallPayload {
  angle: number;
  power?: number;
}

export interface DashPayload {
  angle: number;
}

export interface EmotePayload {
  emote: EmoteType;
}

export interface SetConfigPayload {
  mode?: GameMode;
  mapId?: string;
  botDifficulty?: BotDifficulty;
  startingTimer?: number;
  maxPlayers?: number;
  ballSpeed?: number;
  playerSpeed?: number;
  powerUpsEnabled?: boolean;
  dashEnabled?: boolean;
  infectionTimeLimitSeconds?: number;
  teamSize?: number;
  allowFriendlyFire?: boolean;
  maxBallBounces?: number;
  throwCooldownMs?: number;
}

// Server Payloads
export interface RoomJoinedPayload {
  roomId: string;
  playerId: string;
  isHost: boolean;
  players: Record<string, Player>;
  config: RoomConfig;
}

export interface CountdownPayload {
  count: number;
}

export interface BallTransferredPayload {
  fromPlayerId: string | null;
  toPlayerId: string;
  resetTimer: number;
}

export interface PlayerHitPayload {
  attackerId: string;
  victimId: string;
  position: Vector2;
  shieldBlocked?: boolean;
}

export interface PlayerEliminatedPayload {
  playerId: string;
  playerName: string;
  reason: 'TIMEOUT' | 'BOMB' | 'INFECTION';
  remainingCount: number;
}

export interface PlayerInfectedPayload {
  playerId: string;
  attackerId: string;
}

export interface PlayerEmotePayload {
  playerId: string;
  emote: EmoteType;
}

export interface PlayerDashedPayload {
  playerId: string;
  angle: number;
}

export interface PowerUpCollectedPayload {
  playerId: string;
  powerUpId: string;
  type: PowerUpType;
}

export interface GameOverPayload {
  winnerId: string | null;
  winnerName: string;
  winnerAvatar: string;
  winnerTeam?: 'RED' | 'BLUE' | null;
  stats: Record<string, Player['stats']>;
  awards?: MatchAward[];
}

export interface ServerMessage<T = any> {
  op: ServerOpCode;
  data: T;
}

export interface ClientMessage<T = any> {
  op: ClientOpCode;
  data: T;
}

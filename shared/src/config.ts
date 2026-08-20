import { RoomConfig } from './types';

export const GAME_CONFIG = {
  // Tick rates
  SERVER_TICK_RATE: 60,
  STATE_BROADCAST_RATE: 30,

  // Arena dimensions
  ARENA_WIDTH: 1800,
  ARENA_HEIGHT: 1200,

  // Player physics
  PLAYER_RADIUS: 24,
  PLAYER_BASE_SPEED: 260,
  PLAYER_SPEED_BOOST_MULTIPLIER: 1.45,

  // Dash mechanic
  DASH_SPEED_MULTIPLIER: 3.8,       // burst speed
  DASH_DURATION_MS: 180,            // dash lasts 180ms
  DASH_COOLDOWN_MS: 1200,           // 1.2s before next dash
  DASH_STAMINA_COST: 35,            // stamina per dash (0-100)
  DASH_STAMINA_REGEN_RATE: 22,      // stamina per second regen
  DASH_INVINCIBILITY_MS: 120,       // brief i-frames during dash

  // Ball physics
  BALL_RADIUS: 14,
  BALL_BASE_SPEED: 700,
  BALL_MAX_BOUNCES: 3,
  BALL_FRICTION: 0.985,
  BALL_HOLD_OFFSET: 30,
  BALL_THROW_COOLDOWN: 400,

  // Timings per mode
  DEFAULT_TIMER_SECONDS: 15,        // Classic
  CHAOS_TIMER_SECONDS: 8,           // Chaos - much faster
  INFECTION_MATCH_SECONDS: 120,     // 2 minutes total match clock
  URGENT_TIMER_THRESHOLD: 5,
  POWERUP_SPAWN_INTERVAL_MS: 10000,
  CHAOS_POWERUP_INTERVAL_MS: 5000,  // Chaos spawns powerups faster
  MAX_ACTIVE_POWERUPS: 4,
  CHAOS_MAX_ACTIVE_POWERUPS: 7,
  POWERUP_DURATION_MS: 6000,

  // Countdown
  COUNTDOWN_DURATION_SECONDS: 3,

  // Emote duration
  EMOTE_DURATION_MS: 2200,

  // Room limits
  MIN_PLAYERS: 2,
  MAX_PLAYERS: 20,
  DEFAULT_MAX_PLAYERS: 12,

  // Chaos mode ball speed boost
  CHAOS_BALL_SPEED_MULTIPLIER: 1.35,

  // Colors & Themes
  PLAYER_COLORS: [
    '#E76F51',  // Terracotta Red
    '#2A9D8F',  // Moroccan Teal
    '#E9C46A',  // Saffron Yellow
    '#F4A261',  // Sand Dune Orange
    '#264653',  // Deep Indigo
    '#9B5DE5',  // Moroccan Violet
    '#00BBF9',  // Chefchaouen Blue
    '#00F5D4',  // Mint Oasis
    '#FF0054',  // Hibiscus Pink
    '#38B000',  // Olive Oasis
    '#FB5607',  // Sunset Orange
    '#8338EC'   // Royal Majorelle
  ],

  TEAM_RED_COLOR: '#E63946',
  TEAM_BLUE_COLOR: '#00BBF9'
};

export const DEFAULT_ROOM_CONFIG: RoomConfig = {
  maxPlayers: GAME_CONFIG.DEFAULT_MAX_PLAYERS,
  minPlayers: GAME_CONFIG.MIN_PLAYERS,
  startingTimer: GAME_CONFIG.DEFAULT_TIMER_SECONDS,
  mode: 'CLASSIC',
  mapId: 'derb_haba',
  botDifficulty: 'NORMAL',
  ballSpeed: 100,
  playerSpeed: 100,
  powerUpsEnabled: true,
  dashEnabled: true,
  infectionTimeLimitSeconds: GAME_CONFIG.INFECTION_MATCH_SECONDS,
  teamSize: 4,
  allowFriendlyFire: false,
  maxBallBounces: GAME_CONFIG.BALL_MAX_BOUNCES,
  throwCooldownMs: GAME_CONFIG.BALL_THROW_COOLDOWN
};

export const MODE_PRESETS: Record<string, Partial<RoomConfig>> = {
  CLASSIC: {
    startingTimer: 15,
    ballSpeed: 100,
    playerSpeed: 100,
    powerUpsEnabled: true,
    dashEnabled: true,
    maxBallBounces: 3,
    throwCooldownMs: 400
  },
  CHAOS: {
    startingTimer: 8,
    ballSpeed: 135,
    playerSpeed: 115,
    powerUpsEnabled: true,
    dashEnabled: true,
    maxBallBounces: 5,
    throwCooldownMs: 250
  },
  INFECTION: {
    startingTimer: 20,
    ballSpeed: 100,
    playerSpeed: 100,
    powerUpsEnabled: true,
    dashEnabled: true,
    infectionTimeLimitSeconds: 120,
    maxBallBounces: 3,
    throwCooldownMs: 400
  },
  TEAM_HABA: {
    startingTimer: 15,
    ballSpeed: 100,
    playerSpeed: 100,
    powerUpsEnabled: true,
    dashEnabled: true,
    allowFriendlyFire: false,
    maxBallBounces: 3,
    throwCooldownMs: 400
  }
};

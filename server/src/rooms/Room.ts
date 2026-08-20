import { WebSocket } from 'ws';
import {
  ArenaMap,
  ClientMessage,
  ClientOpCode,
  DEFAULT_ROOM_CONFIG,
  DERB_HABA_MAP,
  GAME_CONFIG,
  GameMode,
  MAPS,
  Player,
  RoomConfig,
  ServerMessage,
  ServerOpCode
} from '@haba/shared';
import { GameState } from '../game/GameState';
import { BallEngine } from '../game/BallEngine';
import { BotController } from '../game/BotController';
import { PowerUpManager } from '../powerups/PowerUpManager';

export interface RoomClient {
  ws: WebSocket;
  playerId: string;
  isHost: boolean;
}

export class Room {
  public id: string;
  public config: RoomConfig;
  public map: ArenaMap;
  public gameState: GameState;
  private clients: Map<string, RoomClient> = new Map();

  private tickInterval: NodeJS.Timeout | null = null;
  private broadcastInterval: NodeJS.Timeout | null = null;
  private isDestroyed: boolean = false;

  constructor(
    id: string,
    config: Partial<RoomConfig> = {},
    map: ArenaMap = DERB_HABA_MAP
  ) {
    this.id = id;
    this.config = { ...DEFAULT_ROOM_CONFIG, ...config };
    this.map = map;

    this.gameState = new GameState(this.map, this.config, {
      onCountdown: count => {
        this.broadcast({
          op: ServerOpCode.GAME_COUNTDOWN,
          data: { count }
        });
      },
      onGameStart: () => {
        this.broadcast({
          op: ServerOpCode.GAME_START,
          data: {}
        });
      },
      onBallTransferred: (fromId, toId, resetTimer) => {
        this.broadcast({
          op: ServerOpCode.BALL_TRANSFERRED,
          data: { fromPlayerId: fromId, toPlayerId: toId, resetTimer }
        });
      },
      onPlayerHit: payload => {
        this.broadcast({
          op: ServerOpCode.PLAYER_HIT,
          data: payload
        });
      },
      onPlayerEliminated: payload => {
        this.broadcast({ op: ServerOpCode.PLAYER_ELIMINATED, data: payload });
      },
      onPlayerInfected: payload => {
        this.broadcast({ op: ServerOpCode.PLAYER_INFECTED, data: payload });
      },
      onPlayerDashed: (playerId, angle) => {
        this.broadcast({ op: ServerOpCode.PLAYER_DASHED, data: { playerId, angle } });
      },
      onPlayerEmote: (playerId, emote) => {
        this.broadcast({ op: ServerOpCode.PLAYER_EMOTE, data: { playerId, emote } });
      },
      onPowerUpCollected: (playerId, powerUp) => {
        this.broadcast({
          op: ServerOpCode.POWERUP_COLLECTED,
          data: { playerId, powerUpId: powerUp.id, type: powerUp.type }
        });
      },
      onGameOver: payload => {
        this.broadcast({ op: ServerOpCode.GAME_OVER, data: payload });
        // Stop the physics loop immediately – no more processing needed
        setTimeout(() => this.stopLoops(), 500);
      },
      onKillFeed: entry => {
        this.broadcast({ op: ServerOpCode.KILL_FEED, data: entry });
      }
    });

    this.startLoops();
  }

  private startLoops() {
    // 60Hz physics and game logic loop
    const tickMs = 1000 / GAME_CONFIG.SERVER_TICK_RATE;
    this.tickInterval = setInterval(() => {
      if (this.isDestroyed) return;
      // Stop physics processing once game is finished
      if (this.gameState.status === 'FINISHED') return;
      this.gameState.update();
    }, tickMs);

    // 30Hz network snapshot broadcast (slows to 2Hz when FINISHED)
    const broadcastMs = 1000 / GAME_CONFIG.STATE_BROADCAST_RATE;
    let finishedBroadcastCount = 0;
    this.broadcastInterval = setInterval(() => {
      if (this.isDestroyed) return;
      if (this.clients.size === 0 && Object.keys(this.gameState.players).length === 0) return;

      // After game over, only send a few final snapshots then stop
      if (this.gameState.status === 'FINISHED') {
        finishedBroadcastCount++;
        // Send 3 final snapshots (covering ~100ms) then go silent
        if (finishedBroadcastCount > 3) return;
      }

      const snapshot = this.gameState.getSnapshot();
      this.broadcast({
        op: ServerOpCode.SNAPSHOT,
        data: snapshot
      });
    }, broadcastMs);
  }

  private stopLoops() {
    if (this.tickInterval !== null) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
    if (this.broadcastInterval !== null) {
      clearInterval(this.broadcastInterval);
      this.broadcastInterval = null;
    }
  }

  addClient(
    ws: WebSocket,
    playerId: string,
    playerName: string,
    avatarUrl?: string
  ): Player {
    const isHost = this.clients.size === 0;
    const avatar =
      avatarUrl ||
      `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(playerName)}`;

    const player = this.gameState.addPlayer(playerId, playerName, avatar, isHost, false);
    this.clients.set(playerId, { ws, playerId, isHost });

    // Send ROOM_JOINED to new player
    this.sendTo(playerId, {
      op: ServerOpCode.ROOM_JOINED,
      data: {
        roomId: this.id,
        playerId,
        isHost,
        players: this.gameState.players,
        config: this.config
      }
    });

    this.broadcastRoomState();
    return player;
  }

  removeClient(playerId: string) {
    const client = this.clients.get(playerId);
    if (!client) return;

    this.clients.delete(playerId);
    this.gameState.removePlayer(playerId);

    // If host left, reassign host to next player
    if (client.isHost && this.clients.size > 0) {
      const nextClient = this.clients.values().next().value;
      if (nextClient) {
        nextClient.isHost = true;
        const p = this.gameState.players[nextClient.playerId];
        if (p) p.isHost = true;
      }
    }

    this.broadcastRoomState();
  }

  handleMessage(playerId: string, msg: ClientMessage) {
    const client = this.clients.get(playerId);
    if (!client) return;

    switch (msg.op) {
      case ClientOpCode.SET_READY: {
        const player = this.gameState.players[playerId];
        if (player) {
          player.isReady = !!msg.data?.ready;
          this.broadcastRoomState();
        }
        break;
      }

      case ClientOpCode.START_GAME: {
        if (!client.isHost) return;
        const total = Object.keys(this.gameState.players).length;
        if (total >= this.config.minPlayers || total >= 2) {
          this.gameState.startCountdown();
        }
        break;
      }

      case ClientOpCode.ADD_BOT: {
        if (!client.isHost) return;
        if (Object.keys(this.gameState.players).length < this.config.maxPlayers) {
          this.gameState.addBot();
          this.broadcastRoomState();
        }
        break;
      }

      case ClientOpCode.REMOVE_BOT: {
        if (!client.isHost) return;
        this.gameState.removeBot();
        this.broadcastRoomState();
        break;
      }

      case ClientOpCode.PLAYER_INPUT: {
        if (this.gameState.status === 'PLAYING') {
          const { movement, facingAngle } = msg.data;
          this.gameState.handlePlayerInput(playerId, movement, facingAngle);
        }
        break;
      }

      case ClientOpCode.THROW_BALL: {
        if (this.gameState.status === 'PLAYING') {
          const { angle } = msg.data;
          const thrown = this.gameState.handleThrowBall(playerId, angle);
          if (thrown) {
            this.broadcast({
              op: ServerOpCode.BALL_THROWN,
              data: { playerId, angle }
            });
          }
        }
        break;
      }

      case ClientOpCode.DASH: {
        if (this.gameState.status === 'PLAYING') {
          const { angle } = msg.data;
          this.gameState.handleDash(playerId, angle, Date.now());
        }
        break;
      }

      case ClientOpCode.EMOTE: {
        const { emote } = msg.data;
        if (emote) {
          this.gameState.handleEmote(playerId, emote);
        }
        break;
      }

      case ClientOpCode.SET_COSMETICS: {
        const player = this.gameState.players[playerId];
        if (player) {
          if (msg.data.hat !== undefined) player.hat = msg.data.hat;
          if (msg.data.ballSkin !== undefined) player.ballSkin = msg.data.ballSkin;
          this.broadcastRoomState();
        }
        break;
      }

      case ClientOpCode.SET_CONFIG: {
        if (!client.isHost) return;
        const d = msg.data ?? {};
        if (d.mode !== undefined) this.config.mode = d.mode;
        if (d.mapId !== undefined && MAPS[d.mapId]) {
          this.config.mapId = d.mapId;
          const newMap = MAPS[d.mapId];
          this.gameState.map = newMap;
          this.gameState.ballEngine = new BallEngine(newMap);
          this.gameState.powerUpManager = new PowerUpManager(newMap);
          this.gameState.botController = new BotController(newMap, this.gameState.ballEngine);
        }
        if (d.botDifficulty !== undefined) this.config.botDifficulty = d.botDifficulty;
        if (d.startingTimer !== undefined) this.config.startingTimer = d.startingTimer;
        if (d.maxPlayers !== undefined) this.config.maxPlayers = d.maxPlayers;
        if (d.ballSpeed !== undefined) this.config.ballSpeed = d.ballSpeed;
        if (d.playerSpeed !== undefined) this.config.playerSpeed = d.playerSpeed;
        if (d.powerUpsEnabled !== undefined) this.config.powerUpsEnabled = d.powerUpsEnabled;
        if (d.dashEnabled !== undefined) this.config.dashEnabled = d.dashEnabled;
        if (d.infectionTimeLimitSeconds !== undefined) this.config.infectionTimeLimitSeconds = d.infectionTimeLimitSeconds;
        if (d.teamSize !== undefined) this.config.teamSize = d.teamSize;
        if (d.allowFriendlyFire !== undefined) this.config.allowFriendlyFire = d.allowFriendlyFire;
        if (d.maxBallBounces !== undefined) this.config.maxBallBounces = d.maxBallBounces;
        if (d.throwCooldownMs !== undefined) this.config.throwCooldownMs = d.throwCooldownMs;
        // Propagate ball-specific config to engine
        this.gameState.ballEngine.setConfig(
          this.config.throwCooldownMs ?? GAME_CONFIG.BALL_THROW_COOLDOWN,
          this.config.maxBallBounces ?? GAME_CONFIG.BALL_MAX_BOUNCES
        );
        this.gameState.config = this.config;
        this.broadcastRoomState();
        break;
      }

      case ClientOpCode.PING: {
        this.sendTo(playerId, { op: ServerOpCode.PONG, data: { time: Date.now() } });
        break;
      }
    }
  }

  broadcastRoomState() {
    this.broadcast({
      op: ServerOpCode.ROOM_STATE,
      data: {
        roomId: this.id,
        players: this.gameState.players,
        status: this.gameState.status,
        config: this.config
      }
    });
  }

  sendTo(playerId: string, msg: ServerMessage) {
    const client = this.clients.get(playerId);
    if (client && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(JSON.stringify(msg));
    }
  }

  broadcast(msg: ServerMessage) {
    const payload = JSON.stringify(msg);
    for (const client of this.clients.values()) {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(payload);
      }
    }
  }

  getClientCount(): number {
    return this.clients.size;
  }

  destroy() {
    this.isDestroyed = true;
    if (this.tickInterval) clearInterval(this.tickInterval);
    if (this.broadcastInterval) clearInterval(this.broadcastInterval);
    this.clients.clear();
  }
}

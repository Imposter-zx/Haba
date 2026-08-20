import {
  BallSkinType,
  ClientMessage,
  ClientOpCode,
  EmoteType,
  GameMode,
  GameOverPayload,
  GameSnapshot,
  HatType,
  KillFeedEntry,
  Player,
  PlayerDashedPayload,
  PlayerEliminatedPayload,
  PlayerEmotePayload,
  PlayerHitPayload,
  PlayerInfectedPayload,
  PowerUpType,
  RoomConfig,
  RoomJoinedPayload,
  RoomStatus,
  ServerMessage,
  ServerOpCode,
  Vector2
} from '@haba/shared';
import { soundManager } from '../audio/SoundManager';

export type StateListener = (snapshot: GameSnapshot) => void;
export type RoomListener = (roomData: {
  roomId: string;
  players: Record<string, Player>;
  status: RoomStatus;
  config: RoomConfig;
}) => void;

export class NetworkClient {
  private ws: WebSocket | null = null;
  public playerId: string | null = null;
  public roomId: string | null = null;
  public isHost: boolean = false;
  public isConnected: boolean = false;

  private stateListeners: Set<StateListener> = new Set();
  private roomListeners: Set<RoomListener> = new Set();
  private killFeedListeners: Set<(entry: KillFeedEntry) => void> = new Set();
  private gameOverListeners: Set<(payload: GameOverPayload) => void> = new Set();
  private countdownListeners: Set<(count: number) => void> = new Set();
  private emoteListeners: Set<(payload: PlayerEmotePayload) => void> = new Set();
  private dashListeners: Set<(payload: PlayerDashedPayload) => void> = new Set();
  private infectedListeners: Set<(payload: PlayerInfectedPayload) => void> = new Set();
  private hitListeners: Set<(payload: PlayerHitPayload) => void> = new Set();
  private eliminatedListeners: Set<(payload: PlayerEliminatedPayload) => void> = new Set();

  private inputSequence: number = 0;

  connect(wsUrl?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const url =
        wsUrl ||
        (window.location.protocol === 'https:' ? 'wss://' : 'ws://') +
          window.location.host +
          '/ws';

      try {
        this.ws = new WebSocket(url);
      } catch (err) {
        console.error('[NetworkClient] Failed to open WebSocket:', err);
        return reject(err);
      }

      this.ws.onopen = () => {
        console.log('[NetworkClient] Connected to server!');
        this.isConnected = true;
        resolve();
      };

      this.ws.onmessage = event => {
        this.handleMessage(event.data);
      };

      this.ws.onclose = () => {
        console.log('[NetworkClient] Connection closed.');
        this.isConnected = false;
      };

      this.ws.onerror = err => {
        console.error('[NetworkClient] Error:', err);
      };
    });
  }

  private handleMessage(raw: string) {
    try {
      const msg: ServerMessage = JSON.parse(raw);

      switch (msg.op) {
        case ServerOpCode.ROOM_JOINED: {
          const data: RoomJoinedPayload = msg.data;
          this.roomId = data.roomId;
          this.playerId = data.playerId;
          this.isHost = data.isHost;
          break;
        }

        case ServerOpCode.ROOM_STATE: {
          this.roomListeners.forEach(listener => listener(msg.data));
          break;
        }

        case ServerOpCode.SNAPSHOT: {
          const snapshot: GameSnapshot = msg.data;
          this.stateListeners.forEach(listener => listener(snapshot));
          break;
        }

        case ServerOpCode.GAME_COUNTDOWN: {
          const count = msg.data.count;
          if (count > 0) {
            soundManager.playCountdownTick();
          }
          this.countdownListeners.forEach(listener => listener(count));
          break;
        }

        case ServerOpCode.GAME_START: {
          soundManager.playStartFanfare();
          soundManager.startBGM();
          this.countdownListeners.forEach(listener => listener(0));
          break;
        }

        case ServerOpCode.BALL_THROWN: {
          soundManager.playThrow();
          break;
        }

        case ServerOpCode.PLAYER_HIT: {
          const hit: PlayerHitPayload = msg.data;
          if (hit.shieldBlocked) {
            soundManager.playBounce();
          } else {
            soundManager.playHit();
          }
          this.hitListeners.forEach(l => l(hit));
          break;
        }

        case ServerOpCode.PLAYER_DASHED: {
          soundManager.playDash();
          this.dashListeners.forEach(l => l(msg.data));
          break;
        }

        case ServerOpCode.PLAYER_EMOTE: {
          soundManager.playEmote();
          this.emoteListeners.forEach(l => l(msg.data));
          break;
        }

        case ServerOpCode.PLAYER_INFECTED: {
          soundManager.playInfection();
          this.infectedListeners.forEach(l => l(msg.data));
          break;
        }

        case ServerOpCode.PLAYER_ELIMINATED: {
          soundManager.playElimination();
          this.eliminatedListeners.forEach(l => l(msg.data));
          break;
        }

        case ServerOpCode.POWERUP_COLLECTED: {
          soundManager.playPowerUp();
          break;
        }

        case ServerOpCode.GAME_OVER: {
          soundManager.stopBGM();
          soundManager.stopHeartbeat();
          soundManager.playVictory();
          this.gameOverListeners.forEach(listener => listener(msg.data));
          break;
        }

        case ServerOpCode.KILL_FEED: {
          this.killFeedListeners.forEach(listener => listener(msg.data));
          break;
        }
      }
    } catch (err) {
      console.error('[NetworkClient] Parse message error:', err);
    }
  }

  // --- ACTIONS ---

  createRoom(playerName: string, avatarUrl?: string, mode?: GameMode, maxPlayers?: number) {
    this.send({
      op: ClientOpCode.CREATE_ROOM,
      data: { playerName, avatarUrl, mode, maxPlayers }
    });
  }

  joinRoom(roomId: string, playerName: string, avatarUrl?: string) {
    this.send({
      op: ClientOpCode.JOIN_ROOM,
      data: { roomId, playerName, avatarUrl }
    });
  }

  setReady(ready: boolean) {
    this.send({
      op: ClientOpCode.SET_READY,
      data: { ready }
    });
  }

  startGame() {
    this.send({
      op: ClientOpCode.START_GAME,
      data: {}
    });
  }

  addBot() {
    this.send({
      op: ClientOpCode.ADD_BOT,
      data: {}
    });
  }

  removeBot() {
    this.send({
      op: ClientOpCode.REMOVE_BOT,
      data: {}
    });
  }

  sendInput(movement: Vector2, facingAngle: number) {
    this.send({
      op: ClientOpCode.PLAYER_INPUT,
      data: {
        movement,
        facingAngle,
        sequenceNumber: ++this.inputSequence
      }
    });
  }

  throwBall(angle: number) {
    this.send({
      op: ClientOpCode.THROW_BALL,
      data: { angle }
    });
  }

  dash(angle: number) {
    this.send({
      op: ClientOpCode.DASH,
      data: { angle }
    });
  }

  sendEmote(emote: EmoteType) {
    this.send({
      op: ClientOpCode.EMOTE,
      data: { emote }
    });
  }

  setConfig(config: Partial<RoomConfig>) {
    this.send({
      op: ClientOpCode.SET_CONFIG,
      data: config
    });
  }

  setCosmetics(hat?: HatType, ballSkin?: BallSkinType) {
    this.send({
      op: ClientOpCode.SET_COSMETICS,
      data: { hat, ballSkin }
    });
  }

  private send(msg: ClientMessage) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  // --- SUBSCRIPTIONS ---

  onSnapshot(listener: StateListener) {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  onRoomState(listener: RoomListener) {
    this.roomListeners.add(listener);
    return () => this.roomListeners.delete(listener);
  }

  onKillFeed(listener: (entry: KillFeedEntry) => void) {
    this.killFeedListeners.add(listener);
    return () => this.killFeedListeners.delete(listener);
  }

  onGameOver(listener: (payload: GameOverPayload) => void) {
    this.gameOverListeners.add(listener);
    return () => this.gameOverListeners.delete(listener);
  }

  onCountdown(listener: (count: number) => void) {
    this.countdownListeners.add(listener);
    return () => this.countdownListeners.delete(listener);
  }

  onEmote(listener: (payload: PlayerEmotePayload) => void) {
    this.emoteListeners.add(listener);
    return () => this.emoteListeners.delete(listener);
  }

  onDash(listener: (payload: PlayerDashedPayload) => void) {
    this.dashListeners.add(listener);
    return () => this.dashListeners.delete(listener);
  }

  onInfected(listener: (payload: PlayerInfectedPayload) => void) {
    this.infectedListeners.add(listener);
    return () => this.infectedListeners.delete(listener);
  }

  onPlayerHit(listener: (payload: PlayerHitPayload) => void) {
    this.hitListeners.add(listener);
    return () => this.hitListeners.delete(listener);
  }

  onPlayerEliminated(listener: (payload: PlayerEliminatedPayload) => void) {
    this.eliminatedListeners.add(listener);
    return () => this.eliminatedListeners.delete(listener);
  }
}

export const networkClient = new NetworkClient();

import {
  ArenaMap,
  DashState,
  GAME_CONFIG,
  GameMode,
  GameOverPayload,
  GameSnapshot,
  KillFeedEntry,
  MatchAward,
  Player,
  PlayerEliminatedPayload,
  PlayerHitPayload,
  PlayerInfectedPayload,
  PowerUp,
  RoomConfig,
  RoomStatus,
  Vector2,
  EmoteType,
  MODE_PRESETS
} from '@haba/shared';
import { Physics } from '../physics/Collisions';
import { BallEngine, BallHitEvent } from './BallEngine';
import { BotController } from './BotController';
import { PowerUpManager } from '../powerups/PowerUpManager';

export interface GameEvents {
  onCountdown: (count: number) => void;
  onGameStart: () => void;
  onBallTransferred: (fromId: string | null, toId: string, timer: number) => void;
  onPlayerHit: (payload: PlayerHitPayload) => void;
  onPlayerEliminated: (payload: PlayerEliminatedPayload) => void;
  onPlayerInfected: (payload: PlayerInfectedPayload) => void;
  onPlayerDashed: (playerId: string, angle: number) => void;
  onPlayerEmote: (playerId: string, emote: EmoteType) => void;
  onPowerUpCollected: (playerId: string, powerUp: PowerUp) => void;
  onGameOver: (payload: GameOverPayload) => void;
  onKillFeed: (entry: KillFeedEntry) => void;
}

function createDashState(): DashState {
  return { canDash: true, cooldownEndsAt: 0, stamina: 100 };
}

export class GameState {
  public status: RoomStatus = 'WAITING';
  public players: Record<string, Player> = {};
  public ballEngine: BallEngine;
  public powerUpManager: PowerUpManager;
  public botController: BotController;

  public timer: number;
  public matchTimer: number;     // For infection mode global countdown
  public countdown: number = GAME_CONFIG.COUNTDOWN_DURATION_SECONDS;
  private lastTickTime: number = Date.now();
  private tickCount: number = 0;
  private matchStartTime: number = 0;
  private botCounter: number = 0;
  private lastSentCountdown: number = -1;

  // Team scores
  public teamScores: Record<'RED' | 'BLUE', number> = { RED: 0, BLUE: 0 };

  constructor(
    public map: ArenaMap,
    public config: RoomConfig,
    private events: GameEvents
  ) {
    this.ballEngine = new BallEngine(map);
    this.powerUpManager = new PowerUpManager(map);
    this.botController = new BotController(map, this.ballEngine);
    this.timer = config.startingTimer;
    this.matchTimer = config.infectionTimeLimitSeconds;
  }

  addPlayer(id: string, name: string, avatar: string, isHost = false, isBot = false): Player {
    const colorIndex = Object.keys(this.players).length % GAME_CONFIG.PLAYER_COLORS.length;
    const spawnIndex = Object.keys(this.players).length % this.map.spawnPoints.length;
    const spawnPos = this.map.spawnPoints[spawnIndex];

    const player: Player = {
      id, name, avatar,
      color: GAME_CONFIG.PLAYER_COLORS[colorIndex],
      position: { ...spawnPos },
      velocity: { x: 0, y: 0 },
      facingAngle: 0,
      state: 'LOBBY',
      isBot, isHost,
      isReady: isBot,
      score: 0,
      stats: { hits: 0, timeSurvived: 0, powerupsUsed: 0, eliminations: 0, dashes: 0 },
      speedMultiplier: 1.0,
      hasShield: false,
      isMagnetized: false,
      activePowerUps: {},
      team: 'NONE',
      dash: createDashState(),
      isDashing: false,
      dashVelocity: { x: 0, y: 0 }
    };

    this.players[id] = player;
    return player;
  }

  removePlayer(id: string) {
    const player = this.players[id];
    if (!player) return;
    if (this.ballEngine.getBall().ownerId === id && this.status === 'PLAYING') {
      delete this.players[id];
      this.transferBallToRandomLivingPlayer();
    } else {
      delete this.players[id];
    }
    if (this.status === 'PLAYING') this.checkWinCondition();
  }

  addBot(): Player {
    const botNum = ++this.botCounter;
    const botNames = [
      'Amine ⚡', 'Youssef 🎯', 'Khadija 🛡️', 'Hamza 💨',
      'Salma 🌟', 'Tarik 💥', 'Zineb 🔮', 'Mehdi 🌪️'
    ];
    const name = botNames[(botNum - 1) % botNames.length];
    const avatar = `https://api.dicebear.com/7.x/bottts/svg?seed=haba_bot_${botNum}`;
    return this.addPlayer(`bot_${botNum}_${Date.now()}`, name, avatar, false, true);
  }

  removeBot(): string | null {
    const bot = Object.values(this.players).find(p => p.isBot);
    if (bot) { this.removePlayer(bot.id); return bot.id; }
    return null;
  }

  startCountdown() {
    this.status = 'COUNTDOWN';
    this.countdown = GAME_CONFIG.COUNTDOWN_DURATION_SECONDS;
    this.lastSentCountdown = GAME_CONFIG.COUNTDOWN_DURATION_SECONDS;
    this.events.onCountdown(this.countdown);
  }

  startMatch() {
    this.status = 'PLAYING';
    this.matchStartTime = Date.now();
    this.timer = this.config.startingTimer;
    this.matchTimer = this.config.infectionTimeLimitSeconds;
    this.teamScores = { RED: 0, BLUE: 0 };

    const living = Object.values(this.players);

    // Assign teams for Team HaBa
    if (this.config.mode === 'TEAM_HABA') {
      living.forEach((p, idx) => {
        p.team = idx % 2 === 0 ? 'RED' : 'BLUE';
        p.color = p.team === 'RED' ? GAME_CONFIG.TEAM_RED_COLOR : GAME_CONFIG.TEAM_BLUE_COLOR;
      });
    } else {
      living.forEach(p => { p.team = 'NONE'; });
    }

    living.forEach((p, idx) => {
      p.state = 'ALIVE';
      p.hasShield = false;
      p.isMagnetized = false;
      p.speedMultiplier = 1.0;
      p.activePowerUps = {};
      p.dash = createDashState();
      p.isDashing = false;
      p.dashVelocity = { x: 0, y: 0 };
      const spawn = this.map.spawnPoints[idx % this.map.spawnPoints.length];
      p.position = { ...spawn };
      p.velocity = { x: 0, y: 0 };
    });

    this.powerUpManager.reset();

    // Infection mode: assign 1 initial infected player
    if (this.config.mode === 'INFECTION') {
      const firstInfected = living[Math.floor(Math.random() * living.length)];
      if (firstInfected) {
        firstInfected.state = 'INFECTED';
        this.ballEngine.reset(firstInfected.id, firstInfected.position);
        this.events.onBallTransferred(null, firstInfected.id, this.timer);
      }
    } else {
      const randomPlayer = living[Math.floor(Math.random() * living.length)];
      if (randomPlayer) {
        randomPlayer.state = 'HAS_BALL';
        this.ballEngine.reset(randomPlayer.id, randomPlayer.position);
        this.events.onBallTransferred(null, randomPlayer.id, this.timer);
      }
    }

    this.events.onGameStart();
  }

  handlePlayerInput(playerId: string, movement: Vector2, facingAngle: number) {
    const player = this.players[playerId];
    if (!player) return;
    const isActive = ['ALIVE', 'HAS_BALL', 'INFECTED'].includes(player.state);
    if (!isActive) return;

    player.facingAngle = facingAngle;

    const len = Math.sqrt(movement.x * movement.x + movement.y * movement.y);
    if (len > 1.0) { movement.x /= len; movement.y /= len; }

    const speedPct = (this.config.playerSpeed ?? 100) / 100;
    const speed = GAME_CONFIG.PLAYER_BASE_SPEED * player.speedMultiplier * speedPct;
    player.velocity = { x: movement.x * speed, y: movement.y * speed };
  }

  handleDash(playerId: string, angle: number, now: number): boolean {
    if (!this.config.dashEnabled) return false;
    const player = this.players[playerId];
    if (!player) return false;
    const isActive = ['ALIVE', 'HAS_BALL', 'INFECTED'].includes(player.state);
    if (!isActive) return false;
    if (!player.dash.canDash || player.dash.stamina < GAME_CONFIG.DASH_STAMINA_COST) return false;

    player.isDashing = true;
    player.dash.canDash = false;
    player.dash.stamina = Math.max(0, player.dash.stamina - GAME_CONFIG.DASH_STAMINA_COST);
    player.dash.cooldownEndsAt = now + GAME_CONFIG.DASH_COOLDOWN_MS;
    player.stats.dashes++;

    const dashSpeed = GAME_CONFIG.PLAYER_BASE_SPEED * GAME_CONFIG.DASH_SPEED_MULTIPLIER;
    player.dashVelocity = {
      x: Math.cos(angle) * dashSpeed,
      y: Math.sin(angle) * dashSpeed
    };

    // Stop dash after duration
    setTimeout(() => {
      if (this.players[playerId]) {
        this.players[playerId].isDashing = false;
        this.players[playerId].dashVelocity = { x: 0, y: 0 };
      }
    }, GAME_CONFIG.DASH_DURATION_MS);

    this.events.onPlayerDashed(playerId, angle);
    return true;
  }

  handleThrowBall(playerId: string, angle: number): boolean {
    const player = this.players[playerId];
    if (!player) return false;
    const isActive = ['ALIVE', 'HAS_BALL', 'INFECTED'].includes(player.state);
    if (!isActive) return false;

    // Apply ball speed multiplier from config
    const speedPct = (this.config.ballSpeed ?? 100) / 100;
    return this.ballEngine.throwBall(player, angle, Date.now(), speedPct);
  }

  handleEmote(playerId: string, emote: EmoteType) {
    const player = this.players[playerId];
    if (!player) return;
    player.emote = emote;
    player.emoteExpiry = Date.now() + GAME_CONFIG.EMOTE_DURATION_MS;
    this.events.onPlayerEmote(playerId, emote);
  }

  update() {
    const now = Date.now();
    const dt = Math.min((now - this.lastTickTime) / 1000, 0.1);
    this.lastTickTime = now;
    this.tickCount++;

    if (this.status === 'COUNTDOWN') {
      this.countdown -= dt;
      const currentWhole = Math.ceil(this.countdown);
      if (this.countdown <= 0) {
        this.events.onCountdown(0);
        this.startMatch();
      } else if (currentWhole !== this.lastSentCountdown && currentWhole > 0) {
        this.lastSentCountdown = currentWhole;
        this.events.onCountdown(currentWhole);
      }
      return;
    }

    if (this.status !== 'PLAYING') return;

    // --- Update AI Bots ---
    for (const player of Object.values(this.players)) {
      if (player.isBot && ['ALIVE', 'HAS_BALL', 'INFECTED'].includes(player.state)) {
        const botInput = this.botController.updateBot(
          player,
          this.players,
          this.powerUpManager.getPowerUps(),
          this.config.botDifficulty ?? 'NORMAL',
          now,
          dt,
          this.timer
        );
        this.handlePlayerInput(player.id, botInput.movement, botInput.facingAngle);
        if (botInput.throwBall) this.handleThrowBall(player.id, botInput.facingAngle);
        if (botInput.dash && this.config.dashEnabled) {
          this.handleDash(player.id, botInput.facingAngle, now);
        }
        if (botInput.emote) {
          this.handleEmote(player.id, botInput.emote);
        }
      }
    }

    // --- Step Players ---
    for (const player of Object.values(this.players)) {
      if (['ELIMINATED', 'SPECTATING'].includes(player.state)) continue;

      player.stats.timeSurvived = Math.floor((now - this.matchStartTime) / 1000);

      // Clear emotes
      if (player.emote && player.emoteExpiry && now > player.emoteExpiry) {
        player.emote = undefined;
        player.emoteExpiry = undefined;
      }

      // Stamina regeneration
      if (player.dash.stamina < 100) {
        player.dash.stamina = Math.min(100,
          player.dash.stamina + GAME_CONFIG.DASH_STAMINA_REGEN_RATE * dt
        );
      }

      // Dash cooldown reset
      if (!player.dash.canDash && now >= player.dash.cooldownEndsAt) {
        player.dash.canDash = true;
      }

      // Move: use dash velocity if dashing, else normal velocity
      const vel = player.isDashing ? player.dashVelocity : player.velocity;
      player.position.x += vel.x * dt;
      player.position.y += vel.y * dt;

      // Obstacle collision
      for (const obs of this.map.obstacles) {
        player.position = Physics.resolveCircleBoxCollision(
          player.position, GAME_CONFIG.PLAYER_RADIUS, obs
        );
      }

      // Arena boundary clamping
      const r = GAME_CONFIG.PLAYER_RADIUS;
      player.position.x = Physics.clamp(player.position.x, r, this.map.width - r);
      player.position.y = Physics.clamp(player.position.y, r, this.map.height - r);
    }

    // --- Update PowerUps ---
    if (this.config.powerUpsEnabled) {
      this.powerUpManager.update(now, this.players, (p, pu) => {
        this.events.onPowerUpCollected(p.id, pu);
        this.events.onKillFeed({
          id: `feed_${now}_${Math.random()}`,
          timestamp: now,
          message: `${p.name} picked up ${pu.type}!`,
          type: 'POWERUP', playerId: p.id
        });
      });
    }

    // --- Ball Physics ---
    const hitEvent = this.ballEngine.update(dt, this.players, now);
    if (hitEvent) {
      this.handleBallHit(hitEvent, now);
    }

    // --- Ball Timer (Classic, Chaos, Team HaBa) ---
    if (this.config.mode !== 'INFECTION') {
      const ball = this.ballEngine.getBall();
      if (ball.ownerId) {
        const owner = this.players[ball.ownerId];
        if (owner) owner.state = 'HAS_BALL';
        this.timer -= dt;
        if (this.timer <= 0) {
          this.eliminatePlayer(ball.ownerId, 'TIMEOUT', now);
        }
      }
    }

    // --- Infection mode: Global match timer ---
    if (this.config.mode === 'INFECTION') {
      this.matchTimer -= dt;
      if (this.matchTimer <= 0) {
        // Survivors win!
        this.endInfectionMatch(now, 'SURVIVORS');
      }
    }

    this.checkWinCondition();
  }

  private handleBallHit(hit: BallHitEvent, now: number) {
    if (hit.shieldBlocked) {
      this.events.onPlayerHit({
        attackerId: hit.attacker?.id ?? '',
        victimId: hit.victim.id,
        position: hit.position,
        shieldBlocked: true
      });
      return;
    }

    const attackerName = hit.attacker?.name ?? 'The Arena';

    // Infection mode: tag spreads infection
    if (this.config.mode === 'INFECTION') {
      hit.victim.state = 'INFECTED';
      this.events.onPlayerInfected({ playerId: hit.victim.id, attackerId: hit.attacker?.id ?? '' });
      this.events.onKillFeed({
        id: `feed_${now}`, timestamp: now,
        message: `🦠 ${attackerName} infected ${hit.victim.name}!`,
        type: 'INFECTION', playerId: hit.attacker?.id, targetId: hit.victim.id
      });

      const infected = Object.values(this.players).filter(p => p.state === 'INFECTED');
      const survivors = Object.values(this.players).filter(p => p.state === 'ALIVE');
      if (survivors.length === 0) this.endInfectionMatch(now, 'INFECTED');
      return;
    }

    // Normal hit logic
    this.events.onPlayerHit({
      attackerId: hit.attacker?.id ?? '',
      victimId: hit.victim.id,
      position: hit.position,
      shieldBlocked: false
    });

    if (hit.attacker) {
      hit.attacker.stats.hits++;
      // Team HaBa: score point for the attacker's team when they tag an enemy
      if (this.config.mode === 'TEAM_HABA' && hit.attacker.team !== 'NONE') {
        if (hit.attacker.team !== hit.victim.team) {
          this.teamScores[hit.attacker.team]++;
          this.events.onKillFeed({
            id: `feed_${now}`, timestamp: now,
            message: `🏅 ${hit.attacker.team} TEAM scored! (${this.teamScores['RED']} vs ${this.teamScores['BLUE']})`,
            type: 'TEAM'
          });
        }
      }
      hit.attacker.state = 'ALIVE';
    }

    const newTimer = this.config.mode === 'CHAOS'
      ? GAME_CONFIG.CHAOS_TIMER_SECONDS
      : this.config.startingTimer;

    this.timer = newTimer;
    hit.victim.state = 'HAS_BALL';
    this.events.onBallTransferred(hit.attacker?.id ?? null, hit.victim.id, this.timer);

    this.events.onKillFeed({
      id: `feed_${now}`, timestamp: now,
      message: `${attackerName} tagged ${hit.victim.name}!`,
      type: 'HIT', playerId: hit.attacker?.id, targetId: hit.victim.id
    });
  }

  private eliminatePlayer(playerId: string, reason: 'TIMEOUT' | 'BOMB' | 'INFECTION', now: number) {
    const player = this.players[playerId];
    if (!player) return;
    player.state = 'ELIMINATED';

    const living = this.getLivingPlayers();
    this.events.onPlayerEliminated({ playerId, playerName: player.name, reason, remainingCount: living.length });
    this.events.onKillFeed({
      id: `feed_${now}`, timestamp: now,
      message: `⏰ ${player.name} ran out of time — ELIMINATED!`,
      type: 'ELIMINATION', playerId
    });

    if (living.length > 1) this.transferBallToRandomLivingPlayer();
    else this.checkWinCondition();
  }

  private transferBallToRandomLivingPlayer() {
    const living = this.getLivingPlayers();
    if (living.length === 0) return;
    const next = living[Math.floor(Math.random() * living.length)];
    next.state = 'HAS_BALL';
    this.ballEngine.reset(next.id, next.position);
    this.timer = this.config.mode === 'CHAOS'
      ? GAME_CONFIG.CHAOS_TIMER_SECONDS
      : this.config.startingTimer;
    this.events.onBallTransferred(null, next.id, this.timer);
  }

  private endInfectionMatch(now: number, winner: 'SURVIVORS' | 'INFECTED') {
    this.status = 'FINISHED';
    const survivors = Object.values(this.players).filter(p => p.state === 'ALIVE');
    const infected = Object.values(this.players).filter(p => p.state === 'INFECTED');

    const stats: Record<string, Player['stats']> = {};
    for (const [id, p] of Object.entries(this.players)) stats[id] = { ...p.stats };

    const awards = this.calculateMatchAwards();

    if (winner === 'SURVIVORS' && survivors.length > 0) {
      survivors.forEach(p => p.state = 'WINNER');
      this.events.onGameOver({
        winnerId: survivors[0].id,
        winnerName: `Survivors (${survivors.length} left)`,
        winnerAvatar: survivors[0].avatar,
        stats,
        awards
      });
    } else {
      infected.forEach(p => p.state = 'WINNER');
      this.events.onGameOver({
        winnerId: infected[0]?.id ?? null,
        winnerName: 'The Infected 🦠',
        winnerAvatar: infected[0]?.avatar ?? '',
        stats,
        awards
      });
    }
  }

  public getLivingPlayers(): Player[] {
    return Object.values(this.players).filter(p =>
      p.state === 'ALIVE' || p.state === 'HAS_BALL'
    );
  }

  public getInfectedPlayers(): Player[] {
    return Object.values(this.players).filter(p => p.state === 'INFECTED');
  }

  public getSurvivorPlayers(): Player[] {
    return Object.values(this.players).filter(p => p.state === 'ALIVE');
  }

  private calculateMatchAwards(): MatchAward[] {
    const playerList = Object.values(this.players);
    if (playerList.length === 0) return [];

    const awards: MatchAward[] = [];

    // 1. MVP (highest score / hits + survival balance)
    const mvpCandidate = [...playerList].sort((a, b) => {
      const scoreA = a.stats.hits * 3 + a.stats.timeSurvived + (a.state === 'WINNER' ? 10 : 0);
      const scoreB = b.stats.hits * 3 + b.stats.timeSurvived + (b.state === 'WINNER' ? 10 : 0);
      return scoreB - scoreA;
    })[0];

    if (mvpCandidate) {
      awards.push({
        type: 'MVP',
        title: 'Match MVP 👑',
        playerId: mvpCandidate.id,
        playerName: mvpCandidate.name,
        playerAvatar: mvpCandidate.avatar,
        description: `${mvpCandidate.stats.hits} tags & ${mvpCandidate.stats.timeSurvived}s survived`,
        icon: '👑'
      });
    }

    // 2. Sniper (most hits)
    const sniperCandidate = [...playerList].sort((a, b) => b.stats.hits - a.stats.hits)[0];
    if (sniperCandidate && sniperCandidate.stats.hits > 0) {
      awards.push({
        type: 'SNIPER',
        title: 'Sharp Shooter 🎯',
        playerId: sniperCandidate.id,
        playerName: sniperCandidate.name,
        playerAvatar: sniperCandidate.avatar,
        description: `Landed ${sniperCandidate.stats.hits} direct tags`,
        icon: '🎯'
      });
    }

    // 3. Phantom (most dashes used)
    const phantomCandidate = [...playerList].sort((a, b) => b.stats.dashes - a.stats.dashes)[0];
    if (phantomCandidate && phantomCandidate.stats.dashes > 0) {
      awards.push({
        type: 'PHANTOM',
        title: 'Phantom Dodger 💨',
        playerId: phantomCandidate.id,
        playerName: phantomCandidate.name,
        playerAvatar: phantomCandidate.avatar,
        description: `Executed ${phantomCandidate.stats.dashes} tactical dashes`,
        icon: '💨'
      });
    }

    // 4. Speed Demon (most powerups)
    const powerupCandidate = [...playerList].sort((a, b) => b.stats.powerupsUsed - a.stats.powerupsUsed)[0];
    if (powerupCandidate && powerupCandidate.stats.powerupsUsed > 0) {
      awards.push({
        type: 'SPEED_DEMON',
        title: 'Power-Up Master ⚡',
        playerId: powerupCandidate.id,
        playerName: powerupCandidate.name,
        playerAvatar: powerupCandidate.avatar,
        description: `Grabbed ${powerupCandidate.stats.powerupsUsed} power-ups`,
        icon: '⚡'
      });
    }

    return awards;
  }

  private checkWinCondition() {
    if (this.status !== 'PLAYING') return;

    const totalPlayers = Object.keys(this.players).length;
    if (totalPlayers < 2) return;

    const stats: Record<string, Player['stats']> = {};
    for (const [id, p] of Object.entries(this.players)) stats[id] = { ...p.stats };
    const awards = this.calculateMatchAwards();

    // Team HaBa: win by elimination of all opponents
    if (this.config.mode === 'TEAM_HABA') {
      const redAlive = Object.values(this.players).filter(p =>
        p.team === 'RED' && (p.state === 'ALIVE' || p.state === 'HAS_BALL')
      );
      const blueAlive = Object.values(this.players).filter(p =>
        p.team === 'BLUE' && (p.state === 'ALIVE' || p.state === 'HAS_BALL')
      );

      if (redAlive.length === 0 || blueAlive.length === 0) {
        const winTeam = redAlive.length > 0 ? 'RED' : 'BLUE';
        const winPlayers = winTeam === 'RED' ? redAlive : blueAlive;
        this.status = 'FINISHED';
        winPlayers.forEach(p => p.state = 'WINNER');
        this.events.onGameOver({
          winnerId: winPlayers[0]?.id ?? null,
          winnerName: `${winTeam} TEAM`,
          winnerAvatar: winPlayers[0]?.avatar ?? '',
          winnerTeam: winTeam,
          stats,
          awards
        });
      }
      return;
    }

    // Classic / Chaos: last player wins
    if (this.config.mode !== 'INFECTION') {
      const living = this.getLivingPlayers();
      if (living.length <= 1) {
        const winner = living[0] ?? null;
        this.status = 'FINISHED';
        if (winner) winner.state = 'WINNER';
        this.events.onGameOver({
          winnerId: winner?.id ?? null,
          winnerName: winner?.name ?? 'Nobody',
          winnerAvatar: winner?.avatar ?? '',
          stats,
          awards
        });
      }
    }
  }

  getSnapshot(): GameSnapshot {
    return {
      timestamp: Date.now(),
      tick: this.tickCount,
      status: this.status,
      timer: Math.max(0, Math.ceil(this.timer)),
      matchTimer: this.config.mode === 'INFECTION' ? Math.max(0, Math.ceil(this.matchTimer)) : undefined,
      ball: this.ballEngine.getBall(),
      players: this.players,
      powerUps: this.powerUpManager.getPowerUps(),
      livingPlayerCount: this.getLivingPlayers().length,
      infectedCount: this.config.mode === 'INFECTION' ? this.getInfectedPlayers().length : undefined,
      winnerId: Object.values(this.players).find(p => p.state === 'WINNER')?.id ?? null
    };
  }
}

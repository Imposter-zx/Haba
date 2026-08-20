import Phaser from 'phaser';
import {
  ArenaMap,
  BallSkinType,
  DERB_HABA_MAP,
  GAME_CONFIG,
  GameSnapshot,
  HatType,
  MAPS,
  Obstacle,
  Player,
  PowerUp,
  Vector2,
  EmoteType
} from '@haba/shared';
import { networkClient } from '../../services/network/NetworkClient';

interface PlayerVisual {
  container: Phaser.GameObjects.Container;
  bodySprite: Phaser.GameObjects.Sprite;
  nameText: Phaser.GameObjects.Text;
  hatText?: Phaser.GameObjects.Text;
  shieldGraphic: Phaser.GameObjects.Graphics;
  glowGraphic: Phaser.GameObjects.Graphics;
  emoteContainer: Phaser.GameObjects.Container;
  emoteText: Phaser.GameObjects.Text;
  targetX: number;
  targetY: number;
  targetAngle: number;
  lastEmote?: EmoteType;
}

export class ArenaScene extends Phaser.Scene {
  private map: ArenaMap = DERB_HABA_MAP;
  private playerVisuals: Map<string, PlayerVisual> = new Map();
  private ballSprite!: Phaser.GameObjects.Sprite;
  private ballGlow!: Phaser.GameObjects.Graphics;
  private aimGraphic!: Phaser.GameObjects.Graphics;
  private powerUpSprites: Map<string, Phaser.GameObjects.Container> = new Map();

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
    SHIFT: Phaser.Input.Keyboard.Key;
    E: Phaser.Input.Keyboard.Key;
  };

  private spectateTargetId: string | null = null;
  private lastInputSendTime: number = 0;
  private unsubscribeSnapshot?: () => void;
  private unsubscribeEmote?: () => void;
  private onOpenEmotesCallback?: () => void;

  constructor() {
    super({ key: 'ArenaScene' });
  }

  public setOnOpenEmotes(cb: () => void) {
    this.onOpenEmotesCallback = cb;
  }

  create() {
    // 1. World Bounds
    this.cameras.main.setBounds(0, 0, this.map.width, this.map.height);
    this.physics.world.setBounds(0, 0, this.map.width, this.map.height);

    // 2. Render Medina Derb Floor & Obstacles & Lanterns
    this.renderMap();

    // 3. Aim Graphic Layer
    this.aimGraphic = this.add.graphics();
    this.aimGraphic.setDepth(15);

    // 4. Ball Visuals
    this.ballGlow = this.add.graphics();
    this.ballGlow.setDepth(20);
    this.ballSprite = this.add.sprite(this.map.width / 2, this.map.height / 2, 'ball_texture');
    this.ballSprite.setDepth(25);
    this.ballSprite.setScale(1.1);

    // 5. Input Setup
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        SPACE: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        SHIFT: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
        E: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E)
      };
    }

    // Mouse click / touch throw handler
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.triggerThrow(pointer);
    });

    // 6. Subscribe to Authoritative Network Snapshots
    this.unsubscribeSnapshot = networkClient.onSnapshot(snapshot => {
      this.handleServerSnapshot(snapshot);
    });

    // 7. Subscribe to Emote Broadcasts
    this.unsubscribeEmote = networkClient.onEmote(payload => {
      this.displayFloatingEmote(payload.playerId, payload.emote);
    });
  }

  private renderMap() {
    // 1. Tiled Floor
    const cols = Math.ceil(this.map.width / 64);
    const rows = Math.ceil(this.map.height / 64);
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        this.add.image(x * 64 + 32, y * 64 + 32, 'tile_floor').setDepth(0);
      }
    }

    // 2. Walkable Carpets
    this.map.obstacles
      .filter(obs => obs.type === 'carpet')
      .forEach(obs => {
        const carpet = this.add.image(obs.x, obs.y, 'carpet_texture');
        carpet.setDisplaySize(obs.width, obs.height);
        carpet.setDepth(1);
      });

    // 3. Central Fountain
    this.map.obstacles
      .filter(obs => obs.type === 'fountain')
      .forEach(obs => {
        const fountain = this.add.image(obs.x, obs.y, 'fountain_texture');
        fountain.setDisplaySize(obs.width, obs.height);
        fountain.setDepth(5);
      });

    // 4. Solid Obstacles (Walls, Crates, Barrels, Stalls)
    this.map.obstacles
      .filter(obs => obs.type !== 'carpet' && obs.type !== 'fountain')
      .forEach(obs => {
        if (obs.type === 'wall') {
          const wall = this.add.tileSprite(obs.x, obs.y, obs.width, obs.height, 'wall_texture');
          wall.setDepth(10);
        } else if (obs.type === 'crate') {
          const crate = this.add.image(obs.x, obs.y, 'crate_texture');
          crate.setDisplaySize(obs.width, obs.height);
          crate.setDepth(10);
        } else if (obs.type === 'barrel') {
          const barrel = this.add.image(obs.x, obs.y, 'barrel_texture');
          barrel.setDisplaySize(obs.width, obs.height);
          barrel.setDepth(10);
        } else if (obs.type === 'stall') {
          const stall = this.add.image(obs.x, obs.y, 'stall_texture');
          stall.setDisplaySize(obs.width, obs.height);
          stall.setDepth(10);
        }
      });

    // 5. Moroccan Hanging Brass Lanterns & Warm Light Glows
    const lanternPositions = [
      { x: 380, y: 300 },
      { x: this.map.width - 380, y: 300 },
      { x: 380, y: this.map.height - 300 },
      { x: this.map.width - 380, y: this.map.height - 300 },
      { x: this.map.width / 2, y: 220 },
      { x: this.map.width / 2, y: this.map.height - 220 }
    ];

    lanternPositions.forEach(pos => {
      // Warm golden glow circle
      const light = this.add.graphics();
      light.fillStyle(0xffbe0b, 0.12);
      light.fillCircle(pos.x, pos.y, 110);
      light.fillStyle(0xf4a261, 0.22);
      light.fillCircle(pos.x, pos.y, 45);
      light.setDepth(2);

      // Lantern icon
      const text = this.add.text(pos.x, pos.y, '🏮', { fontSize: '20px' });
      text.setOrigin(0.5);
      text.setDepth(11);
    });
  }

  private handleServerSnapshot(snapshot: GameSnapshot) {
    // 1. Update Ball Position
    this.ballSprite.setPosition(snapshot.ball.position.x, snapshot.ball.position.y);

    // Ball visual pulsating aura
    this.ballGlow.clear();
    const isBomb = snapshot.ball.isBomb;
    this.ballGlow.fillStyle(isBomb ? 0xfb5607 : 0xe63946, 0.35);
    this.ballGlow.fillCircle(
      snapshot.ball.position.x,
      snapshot.ball.position.y,
      isBomb ? 28 : 22
    );

    // 2. Update Players
    const currentServerIds = new Set(Object.keys(snapshot.players));

    // Remove deleted visuals
    for (const [id, visual] of this.playerVisuals.entries()) {
      if (!currentServerIds.has(id)) {
        visual.container.destroy();
        this.playerVisuals.delete(id);
      }
    }

    // Update or add players
    for (const [id, p] of Object.entries(snapshot.players)) {
      let visual = this.playerVisuals.get(id);

      if (!visual) {
        visual = this.createPlayerVisual(p);
        this.playerVisuals.set(id, visual);
      }

      visual.targetX = p.position.x;
      visual.targetY = p.position.y;
      visual.targetAngle = p.facingAngle;

      // Visual state effects
      const isAlive = ['ALIVE', 'HAS_BALL', 'INFECTED'].includes(p.state);
      visual.container.setVisible(isAlive);

      // Shield effect
      visual.shieldGraphic.clear();
      if (p.hasShield) {
        visual.shieldGraphic.lineStyle(3, 0x00bbf9, 0.8);
        visual.shieldGraphic.strokeCircle(0, 0, GAME_CONFIG.PLAYER_RADIUS + 6);
        visual.shieldGraphic.fillStyle(0x00bbf9, 0.15);
        visual.shieldGraphic.fillCircle(0, 0, GAME_CONFIG.PLAYER_RADIUS + 6);
      }

      // Ball holder warning halo / Infection purple halo
      visual.glowGraphic.clear();
      if (p.state === 'HAS_BALL') {
        visual.glowGraphic.lineStyle(3, 0xe63946, 0.9);
        visual.glowGraphic.strokeCircle(0, 0, GAME_CONFIG.PLAYER_RADIUS + 4);
        visual.glowGraphic.fillStyle(0xe63946, 0.2);
        visual.glowGraphic.fillCircle(0, 0, GAME_CONFIG.PLAYER_RADIUS + 4);
      } else if (p.state === 'INFECTED') {
        visual.glowGraphic.lineStyle(3, 0x9b5de5, 0.9);
        visual.glowGraphic.strokeCircle(0, 0, GAME_CONFIG.PLAYER_RADIUS + 4);
        visual.glowGraphic.fillStyle(0x9b5de5, 0.25);
        visual.glowGraphic.fillCircle(0, 0, GAME_CONFIG.PLAYER_RADIUS + 4);
      }

      // Dashing ghost trail effect
      if (p.isDashing) {
        this.spawnDashGhost(visual.container.x, visual.container.y, p.color);
      }
    }

    // 3. Update Collectible Power-ups
    const serverPowerUpIds = new Set(snapshot.powerUps.map(pu => pu.id));
    for (const [id, sprite] of this.powerUpSprites.entries()) {
      if (!serverPowerUpIds.has(id)) {
        sprite.destroy();
        this.powerUpSprites.delete(id);
      }
    }

    snapshot.powerUps.forEach(pu => {
      if (!this.powerUpSprites.has(pu.id)) {
        const container = this.add.container(pu.position.x, pu.position.y);
        container.setDepth(12);

        const img = this.add.image(0, 0, `pu_${pu.type}`);
        container.add(img);

        this.tweens.add({
          targets: img,
          y: -8,
          duration: 900,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut'
        });

        this.powerUpSprites.set(pu.id, container);
      }
    });

    // 4. Camera target
    this.updateCameraFollow(snapshot);
  }

  private spawnDashGhost(x: number, y: number, color: string) {
    const ghost = this.add.circle(x, y, GAME_CONFIG.PLAYER_RADIUS, parseInt(color.replace('#', '0x'), 16), 0.5);
    ghost.setDepth(19);
    this.tweens.add({
      targets: ghost,
      alpha: 0,
      scale: 1.3,
      duration: 220,
      onComplete: () => ghost.destroy()
    });
  }

  public displayFloatingEmote(playerId: string, emote: EmoteType) {
    const visual = this.playerVisuals.get(playerId);
    if (!visual) return;

    const emoteMap: Record<EmoteType, string> = {
      HABA: '🔥 HA BA!',
      WAYLI: '😱 WAYLI!',
      ZID: '⚡ ZID ZID!',
      SAFI: '💀 SAFI!',
      MABROUK: '🏆 MABROUK!',
      CATCH: '🔴 CATCH!'
    };

    visual.emoteText.setText(emoteMap[emote] || emote);
    visual.emoteContainer.setVisible(true);
    visual.emoteContainer.setAlpha(1);

    this.tweens.add({
      targets: visual.emoteContainer,
      y: -65,
      alpha: 0,
      duration: 2000,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        visual.emoteContainer.setVisible(false);
        visual.emoteContainer.setY(-50);
      }
    });
  }

  private createPlayerVisual(p: Player): PlayerVisual {
    const container = this.add.container(p.position.x, p.position.y);
    container.setDepth(20);

    const glowGraphic = this.add.graphics();
    const shieldGraphic = this.add.graphics();

    // Body sprite
    const bodySprite = this.add.sprite(0, 0, 'player_base');
    const colorNum = parseInt(p.color.replace('#', '0x'), 16);
    bodySprite.setTint(colorNum);

    // Name text above player
    const nameText = this.add.text(0, -34, p.name, {
      fontFamily: 'Montserrat',
      fontSize: '13px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
      align: 'center'
    });
    nameText.setOrigin(0.5);

    // Floating Emote Speech Bubble Container
    const emoteContainer = this.add.container(0, -50);
    emoteContainer.setVisible(false);

    const bubbleBg = this.add.graphics();
    bubbleBg.fillStyle(0x0f172a, 0.95);
    bubbleBg.fillRoundedRect(-50, -14, 100, 28, 8);
    bubbleBg.lineStyle(2, 0xf59e0b, 0.8);
    bubbleBg.strokeRoundedRect(-50, -14, 100, 28, 8);

    const emoteText = this.add.text(0, 0, '', {
      fontFamily: 'Montserrat',
      fontSize: '11px',
      color: '#fbbf24',
      fontStyle: 'bold',
      align: 'center'
    });
    emoteText.setOrigin(0.5);

    // Hat icon overlay
    const hatIcons: Record<HatType, string> = {
      NONE: '',
      FEZ: '🔴',
      TURBAN: '👳',
      CROWN: '👑',
      BERBER_BAND: '🎗️',
      HOOD: '🥷'
    };

    const hatIcon = p.hat ? hatIcons[p.hat] || '' : '';
    const hatText = this.add.text(0, -18, hatIcon, {
      fontSize: '14px',
      align: 'center'
    });
    hatText.setOrigin(0.5);

    emoteContainer.add([bubbleBg, emoteText]);
    container.add([glowGraphic, shieldGraphic, bodySprite, hatText, nameText, emoteContainer]);

    return {
      container,
      bodySprite,
      nameText,
      hatText,
      shieldGraphic,
      glowGraphic,
      emoteContainer,
      emoteText,
      targetX: p.position.x,
      targetY: p.position.y,
      targetAngle: p.facingAngle
    };
  }

  private updateCameraFollow(snapshot: GameSnapshot) {
    const localPlayer = networkClient.playerId ? snapshot.players[networkClient.playerId] : null;

    if (localPlayer && ['ALIVE', 'HAS_BALL', 'INFECTED'].includes(localPlayer.state)) {
      const visual = this.playerVisuals.get(localPlayer.id);
      if (visual) {
        this.cameras.main.startFollow(visual.container, true, 0.1, 0.1);
      }
    } else {
      // Spectator mode
      const living = Object.values(snapshot.players).filter(
        p => ['ALIVE', 'HAS_BALL', 'INFECTED'].includes(p.state)
      );
      if (living.length > 0) {
        const target = living.find(p => p.id === this.spectateTargetId) || living[0];
        const visual = this.playerVisuals.get(target.id);
        if (visual) {
          this.cameras.main.startFollow(visual.container, true, 0.08, 0.08);
        }
      }
    }
  }

  public setSpectateTarget(playerId: string) {
    this.spectateTargetId = playerId;
  }

  private triggerThrow(pointer: Phaser.Input.Pointer) {
    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const localVisual = networkClient.playerId
      ? this.playerVisuals.get(networkClient.playerId)
      : null;

    if (!localVisual) return;

    const angle = Phaser.Math.Angle.Between(
      localVisual.container.x,
      localVisual.container.y,
      worldPoint.x,
      worldPoint.y
    );

    networkClient.throwBall(angle);
  }

  public triggerDashFromInput() {
    const localVisual = networkClient.playerId
      ? this.playerVisuals.get(networkClient.playerId)
      : null;

    if (!localVisual) return;

    const pointer = this.input.activePointer;
    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const angle = Phaser.Math.Angle.Between(
      localVisual.container.x,
      localVisual.container.y,
      worldPoint.x,
      worldPoint.y
    );

    networkClient.dash(angle);
  }

  override update(time: number, delta: number) {
    const dt = delta / 1000;

    // 1. Smooth interpolation
    for (const visual of this.playerVisuals.values()) {
      visual.container.x = Phaser.Math.Linear(visual.container.x, visual.targetX, 0.25);
      visual.container.y = Phaser.Math.Linear(visual.container.y, visual.targetY, 0.25);
      visual.bodySprite.rotation = Phaser.Math.Angle.RotateTo(
        visual.bodySprite.rotation,
        visual.targetAngle,
        0.3
      );
    }

    // 2. Local Player Keyboard Input
    const localVisual = networkClient.playerId
      ? this.playerVisuals.get(networkClient.playerId)
      : null;

    if (localVisual && this.input.keyboard) {
      let moveX = 0;
      let moveY = 0;

      if (this.wasd.A.isDown || this.cursors.left.isDown) moveX -= 1;
      if (this.wasd.D.isDown || this.cursors.right.isDown) moveX += 1;
      if (this.wasd.W.isDown || this.cursors.up.isDown) moveY -= 1;
      if (this.wasd.S.isDown || this.cursors.down.isDown) moveY += 1;

      const mag = Math.sqrt(moveX * moveX + moveY * moveY);
      if (mag > 0) {
        moveX /= mag;
        moveY /= mag;
      }

      const pointer = this.input.activePointer;
      const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const aimAngle = Phaser.Math.Angle.Between(
        localVisual.container.x,
        localVisual.container.y,
        worldPoint.x,
        worldPoint.y
      );

      // Throw
      if (Phaser.Input.Keyboard.JustDown(this.wasd.SPACE)) {
        networkClient.throwBall(aimAngle);
      }

      // Tactical Dash
      if (Phaser.Input.Keyboard.JustDown(this.wasd.SHIFT)) {
        const moveAngle = moveX !== 0 || moveY !== 0 ? Math.atan2(moveY, moveX) : aimAngle;
        networkClient.dash(moveAngle);
      }

      // Open Emote Wheel
      if (Phaser.Input.Keyboard.JustDown(this.wasd.E)) {
        if (this.onOpenEmotesCallback) {
          this.onOpenEmotesCallback();
        }
      }

      // Send to server rate-limited
      if (time - this.lastInputSendTime >= 33) {
        networkClient.sendInput({ x: moveX, y: moveY }, aimAngle);
        this.lastInputSendTime = time;
      }

      // Render aim reticle line with wall-bounce bank shot preview
      this.aimGraphic.clear();
      const isBallHolder =
        Math.abs(this.ballSprite.x - localVisual.container.x) < 45 &&
        Math.abs(this.ballSprite.y - localVisual.container.y) < 45;

      if (isBallHolder) {
        this.aimGraphic.lineStyle(2, 0xffd166, 0.8);
        const aimDist = 280;
        const endX = localVisual.container.x + Math.cos(aimAngle) * aimDist;
        const endY = localVisual.container.y + Math.sin(aimAngle) * aimDist;

        // Primary aim line
        this.aimGraphic.lineBetween(
          localVisual.container.x,
          localVisual.container.y,
          endX,
          endY
        );

        // Aim target dot
        this.aimGraphic.fillStyle(0xffd166, 0.9);
        this.aimGraphic.fillCircle(endX, endY, 5);

        // Bank shot bounce indicator preview
        if (endX <= 40 || endX >= this.map.width - 40 || endY <= 40 || endY >= this.map.height - 40) {
          const reflectAngle =
            endX <= 40 || endX >= this.map.width - 40 ? Math.PI - aimAngle : -aimAngle;
          const bounceEndX = endX + Math.cos(reflectAngle) * 140;
          const bounceEndY = endY + Math.sin(reflectAngle) * 140;

          this.aimGraphic.lineStyle(1.5, 0xf4a261, 0.5);
          this.aimGraphic.lineBetween(endX, endY, bounceEndX, bounceEndY);
          this.aimGraphic.fillStyle(0xf4a261, 0.6);
          this.aimGraphic.fillCircle(bounceEndX, bounceEndY, 3.5);
        }
      }
    }
  }

  public displayCombatPopup(x: number, y: number, text: string, color: string = '#ffd166') {
    const popup = this.add.text(x, y - 20, text, {
      fontFamily: 'Montserrat',
      fontSize: '15px',
      fontStyle: 'bold',
      color,
      stroke: '#000000',
      strokeThickness: 3
    });
    popup.setOrigin(0.5);
    popup.setDepth(35);

    this.tweens.add({
      targets: popup,
      y: y - 55,
      alpha: 0,
      scale: 1.25,
      duration: 1000,
      ease: 'Cubic.easeOut',
      onComplete: () => popup.destroy()
    });
  }

  public triggerScreenShake(intensity: number = 0.008, duration: number = 180) {
    this.cameras.main.shake(duration, intensity);
  }

  destroy() {
    if (this.unsubscribeSnapshot) this.unsubscribeSnapshot();
    if (this.unsubscribeEmote) this.unsubscribeEmote();
  }
}

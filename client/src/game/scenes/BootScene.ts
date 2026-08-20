import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // Generate procedural textures dynamically in memory
    this.createFloorTileTexture();
    this.createWallTexture();
    this.createFountainTexture();
    this.createCarpetTexture();
    this.createCrateTexture();
    this.createBarrelTexture();
    this.createStallTexture();
    this.createBallTexture();
    this.createPowerUpTextures();
    this.createPlayerTexture();
    this.createAimArrowTexture();
  }

  create() {
    this.scene.start('ArenaScene');
  }

  private createFloorTileTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;

    // Warm sand/terracotta tile
    ctx.fillStyle = '#1c2430';
    ctx.fillRect(0, 0, 64, 64);

    // Tile seams
    ctx.strokeStyle = '#151b24';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 64, 64);

    // Subtle Moroccan diamond accent in center
    ctx.fillStyle = '#222d3d';
    ctx.beginPath();
    ctx.moveTo(32, 24);
    ctx.lineTo(40, 32);
    ctx.lineTo(32, 40);
    ctx.lineTo(24, 32);
    ctx.closePath();
    ctx.fill();

    this.textures.addCanvas('tile_floor', canvas);
  }

  private createWallTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;

    // Warm Terracotta Wall
    ctx.fillStyle = '#b2533e';
    ctx.fillRect(0, 0, 64, 64);

    // Brick / plaster details
    ctx.fillStyle = '#943d2c';
    ctx.fillRect(0, 0, 64, 6);
    ctx.fillRect(0, 58, 64, 6);
    ctx.fillRect(0, 28, 64, 4);

    // Gold trim highlights
    ctx.fillStyle = '#e9c46a';
    ctx.fillRect(0, 6, 64, 2);

    this.textures.addCanvas('wall_texture', canvas);
  }

  private createFountainTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 120;
    canvas.height = 120;
    const ctx = canvas.getContext('2d')!;

    // Outer Moroccan 8-point star / octagon basin
    ctx.fillStyle = '#2a9d8f';
    ctx.beginPath();
    ctx.arc(60, 60, 55, 0, Math.PI * 2);
    ctx.fill();

    // Saffron rim
    ctx.strokeStyle = '#e9c46a';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Water pool
    ctx.fillStyle = '#00bbf9';
    ctx.beginPath();
    ctx.arc(60, 60, 42, 0, Math.PI * 2);
    ctx.fill();

    // Water ripple center
    ctx.fillStyle = '#e0fbfc';
    ctx.beginPath();
    ctx.arc(60, 60, 16, 0, Math.PI * 2);
    ctx.fill();

    this.textures.addCanvas('fountain_texture', canvas);
  }

  private createCarpetTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 140;
    canvas.height = 140;
    const ctx = canvas.getContext('2d')!;

    // Traditional Berber Red Carpet
    ctx.fillStyle = '#800e13';
    ctx.fillRect(0, 0, 140, 140);

    // Intricate gold & teal geometric border
    ctx.strokeStyle = '#e9c46a';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, 124, 124);

    ctx.strokeStyle = '#2a9d8f';
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 16, 108, 108);

    // Central Berber diamond
    ctx.fillStyle = '#e9c46a';
    ctx.beginPath();
    ctx.moveTo(70, 35);
    ctx.lineTo(105, 70);
    ctx.lineTo(70, 105);
    ctx.lineTo(35, 70);
    ctx.closePath();
    ctx.fill();

    // Inner diamond
    ctx.fillStyle = '#2a9d8f';
    ctx.beginPath();
    ctx.moveTo(70, 50);
    ctx.lineTo(90, 70);
    ctx.lineTo(70, 90);
    ctx.lineTo(50, 70);
    ctx.closePath();
    ctx.fill();

    this.textures.addCanvas('carpet_texture', canvas);
  }

  private createCrateTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 50;
    canvas.height = 50;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#8c5e34';
    ctx.fillRect(0, 0, 50, 50);
    ctx.strokeStyle = '#583618';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 46, 46);

    // Cross planks
    ctx.beginPath();
    ctx.moveTo(4, 4);
    ctx.lineTo(46, 46);
    ctx.moveTo(46, 4);
    ctx.lineTo(4, 46);
    ctx.stroke();

    this.textures.addCanvas('crate_texture', canvas);
  }

  private createBarrelTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 40;
    canvas.height = 40;
    const ctx = canvas.getContext('2d')!;

    // Round clay/wood pot
    ctx.fillStyle = '#c76a3e';
    ctx.beginPath();
    ctx.arc(20, 20, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#7f3614';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Opening
    ctx.fillStyle = '#4a1e0b';
    ctx.beginPath();
    ctx.arc(20, 20, 9, 0, Math.PI * 2);
    ctx.fill();

    this.textures.addCanvas('barrel_texture', canvas);
  }

  private createStallTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 90;
    canvas.height = 60;
    const ctx = canvas.getContext('2d')!;

    // Wooden table
    ctx.fillStyle = '#6a4028';
    ctx.fillRect(0, 0, 90, 60);

    // Striped market canopy (Red & Gold)
    const stripeW = 15;
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#e63946' : '#f4a261';
      ctx.fillRect(i * stripeW, 0, stripeW, 25);
    }

    // Spice bowls on stall
    const bowlColors = ['#f77f00', '#d62828', '#fcbf49', '#007f5f'];
    bowlColors.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(16 + i * 20, 42, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    this.textures.addCanvas('stall_texture', canvas);
  }

  private createBallTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 36;
    canvas.height = 36;
    const ctx = canvas.getContext('2d')!;

    // Radiant glowing energy core
    const radGrd = ctx.createRadialGradient(18, 18, 2, 18, 18, 17);
    radGrd.addColorStop(0, '#ffffff');
    radGrd.addColorStop(0.3, '#ff0054');
    radGrd.addColorStop(0.7, '#e63946');
    radGrd.addColorStop(1, '#ffbe0b');

    ctx.fillStyle = radGrd;
    ctx.beginPath();
    ctx.arc(18, 18, 15, 0, Math.PI * 2);
    ctx.fill();

    // Hot rim
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    this.textures.addCanvas('ball_texture', canvas);
  }

  private createPowerUpTextures() {
    const types = [
      { key: 'pu_SPEED', icon: '⚡', color: '#ffbe0b' },
      { key: 'pu_SHIELD', icon: '🛡️', color: '#00bbf9' },
      { key: 'pu_MAGNET', icon: '🧲', color: '#e63946' },
      { key: 'pu_TELEPORT', icon: '🔄', color: '#9b5de5' },
      { key: 'pu_BOMB_BALL', icon: '💣', color: '#fb5607' }
    ];

    types.forEach(pu => {
      const canvas = document.createElement('canvas');
      canvas.width = 44;
      canvas.height = 44;
      const ctx = canvas.getContext('2d')!;

      // Hexagonal / Circular glowing gem
      ctx.fillStyle = pu.color;
      ctx.beginPath();
      ctx.arc(22, 22, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Icon text
      ctx.font = '20px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pu.icon, 22, 24);

      this.textures.addCanvas(pu.key, canvas);
    });
  }

  private createPlayerTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 56;
    canvas.height = 56;
    const ctx = canvas.getContext('2d')!;

    // Player base body circle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(28, 28, 22, 0, Math.PI * 2);
    ctx.fill();

    // Directional visor / sunglasses / nose
    ctx.fillStyle = '#111721';
    ctx.beginPath();
    ctx.arc(42, 28, 6, 0, Math.PI * 2);
    ctx.fill();

    this.textures.addCanvas('player_base', canvas);
  }

  private createAimArrowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 30;
    canvas.height = 14;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#ffbe0b';
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(20, 2);
    ctx.lineTo(20, 0);
    ctx.lineTo(30, 7);
    ctx.lineTo(20, 14);
    ctx.lineTo(20, 12);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();

    this.textures.addCanvas('aim_arrow', canvas);
  }
}

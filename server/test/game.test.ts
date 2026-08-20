import { Physics } from '../src/physics/Collisions';
import { BallEngine } from '../src/game/BallEngine';
import { GameState } from '../src/game/GameState';
import { PowerUpManager } from '../src/powerups/PowerUpManager';
import { DERB_HABA_MAP, GAME_CONFIG, DEFAULT_ROOM_CONFIG, MODE_PRESETS } from '@haba/shared';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`[Assertion Failed] ${message}`);
  }
  console.log(`  ✓ ${message}`);
}

async function runTests() {
  console.log('==============================================');
  console.log('  Running HaBa Full Test Suite (All Modes)');
  console.log('==============================================\n');

  // TEST 1: Physics & Collisions
  console.log('--- TEST 1: Physics & Collisions ---');
  {
    const dist = Physics.distance({ x: 0, y: 0 }, { x: 3, y: 4 });
    assert(dist === 5, 'Distance calculation correct');

    const norm = Physics.normalize({ x: 10, y: 0 });
    assert(norm.x === 1 && norm.y === 0, 'Vector normalization correct');

    const intersects = Physics.circlesIntersect({ x: 100, y: 100 }, 20, { x: 130, y: 100 }, 20);
    assert(intersects === true, 'Circle intersection test passed');

    const obs = { id: 'w1', x: 200, y: 200, width: 100, height: 100, type: 'wall' as const };
    const resolved = Physics.resolveCircleBoxCollision({ x: 140, y: 200 }, 24, obs);
    assert(resolved.x <= 126, 'Player wall collision resolved properly');
  }

  // TEST 2: Tactical Dash Mechanic
  console.log('\n--- TEST 2: Tactical Dash Mechanic ---');
  {
    const gameState = new GameState(DERB_HABA_MAP, DEFAULT_ROOM_CONFIG, {
      onCountdown: () => {},
      onGameStart: () => {},
      onBallTransferred: () => {},
      onPlayerHit: () => {},
      onPlayerEliminated: () => {},
      onPlayerInfected: () => {},
      onPlayerDashed: () => {},
      onPlayerEmote: () => {},
      onPowerUpCollected: () => {},
      onGameOver: () => {},
      onKillFeed: () => {}
    });

    const player = gameState.addPlayer('p_dash', 'Dasher', '', true, false);
    gameState.status = 'PLAYING';
    player.state = 'ALIVE';

    assert(player.dash.stamina === 100, 'Initial stamina is 100');
    assert(player.dash.canDash === true, 'Can dash initially');

    const dashed = gameState.handleDash('p_dash', 0, Date.now());
    assert(dashed === true, 'Dash executed successfully');
    assert(player.dash.stamina === 65, 'Stamina reduced by DASH_STAMINA_COST (35)');
    assert(player.isDashing === true, 'Player state is isDashing');
    assert(player.dashVelocity.x > 0, 'Dash velocity applied');
  }

  // TEST 3: Chaos Mode Tuning
  console.log('\n--- TEST 3: Chaos Mode ---');
  {
    const chaosConfig = { ...DEFAULT_ROOM_CONFIG, mode: 'CHAOS' as const, startingTimer: 8, ballSpeed: 135 };
    const gameState = new GameState(DERB_HABA_MAP, chaosConfig, {
      onCountdown: () => {},
      onGameStart: () => {},
      onBallTransferred: () => {},
      onPlayerHit: () => {},
      onPlayerEliminated: () => {},
      onPlayerInfected: () => {},
      onPlayerDashed: () => {},
      onPlayerEmote: () => {},
      onPowerUpCollected: () => {},
      onGameOver: () => {},
      onKillFeed: () => {}
    });

    gameState.addPlayer('p1', 'Player 1', '', true);
    gameState.addPlayer('p2', 'Player 2', '', false);

    gameState.startMatch();
    assert(gameState.config.mode === 'CHAOS', 'Game mode is CHAOS');
    assert(gameState.timer === 8, 'Chaos starting timer is 8s');
  }

  // TEST 4: Infection Mode
  console.log('\n--- TEST 4: Infection Mode ---');
  {
    let infectedEventFired = false;
    const infectionConfig = { ...DEFAULT_ROOM_CONFIG, mode: 'INFECTION' as const, infectionTimeLimitSeconds: 120 };

    const gameState = new GameState(DERB_HABA_MAP, infectionConfig, {
      onCountdown: () => {},
      onGameStart: () => {},
      onBallTransferred: () => {},
      onPlayerHit: () => {},
      onPlayerEliminated: () => {},
      onPlayerInfected: () => { infectedEventFired = true; },
      onPlayerDashed: () => {},
      onPlayerEmote: () => {},
      onPowerUpCollected: () => {},
      onGameOver: () => {},
      onKillFeed: () => {}
    });

    const p1 = gameState.addPlayer('p1', 'Patient Zero', '', true);
    const p2 = gameState.addPlayer('p2', 'Survivor', '', false);

    gameState.startMatch();

    const infected = gameState.getInfectedPlayers();
    assert(infected.length === 1, '1 initial infected player spawned');

    const survivors = gameState.getSurvivorPlayers();
    assert(survivors.length === 1, '1 initial survivor player spawned');
  }

  // TEST 5: Team HaBa Mode
  console.log('\n--- TEST 5: Team HaBa Mode ---');
  {
    const teamConfig = { ...DEFAULT_ROOM_CONFIG, mode: 'TEAM_HABA' as const };
    const gameState = new GameState(DERB_HABA_MAP, teamConfig, {
      onCountdown: () => {},
      onGameStart: () => {},
      onBallTransferred: () => {},
      onPlayerHit: () => {},
      onPlayerEliminated: () => {},
      onPlayerInfected: () => {},
      onPlayerDashed: () => {},
      onPlayerEmote: () => {},
      onPowerUpCollected: () => {},
      onGameOver: () => {},
      onKillFeed: () => {}
    });

    gameState.addPlayer('p1', 'Red Leader', '', true);
    gameState.addPlayer('p2', 'Blue Leader', '', false);

    gameState.startMatch();

    assert(gameState.players['p1'].team === 'RED', 'Player 1 assigned to RED team');
    assert(gameState.players['p2'].team === 'BLUE', 'Player 2 assigned to BLUE team');
  }

  // TEST 6: Advanced Bot AI & Difficulty
  console.log('\n--- TEST 6: Advanced Bot AI & Difficulty ---');
  {
    const ballEngine = new BallEngine(DERB_HABA_MAP);
    const gameState = new GameState(DERB_HABA_MAP, DEFAULT_ROOM_CONFIG, {
      onCountdown: () => {},
      onGameStart: () => {},
      onBallTransferred: () => {},
      onPlayerHit: () => {},
      onPlayerEliminated: () => {},
      onPlayerInfected: () => {},
      onPlayerDashed: () => {},
      onPlayerEmote: () => {},
      onPowerUpCollected: () => {},
      onGameOver: () => {},
      onKillFeed: () => {}
    });

    const bot = gameState.addPlayer('b1', 'Moroccan Pro Bot ⚡', '', false, true);
    const target = gameState.addPlayer('t1', 'Human Player', '', true, false);
    gameState.status = 'PLAYING';
    bot.state = 'HAS_BALL';
    target.state = 'ALIVE';

    bot.position = { x: 160, y: 160 };
    target.position = { x: 360, y: 160 };
    gameState.ballEngine.reset(bot.id, bot.position);

    const decision = gameState.botController.updateBot(
      bot,
      gameState.players,
      [],
      'LEGEND',
      Date.now(),
      0.016,
      15
    );

    assert(decision.movement.x !== 0 || decision.movement.y !== 0, 'Bot produces valid movement vector');
    assert(Math.abs(decision.facingAngle) < 0.5, 'Bot aims towards target position');
    console.log('  ✓ Bot AI decision loop & predictive targeting operational');
  }

  console.log('\n==============================================');
  console.log('  🎉 ALL AUTOMATED TESTS PASSED (100%)!');
  console.log('==============================================\n');
}

runTests().catch(err => {
  console.error('[TEST SUITE ERROR]', err);
  process.exit(1);
});

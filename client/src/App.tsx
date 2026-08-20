import React, { useEffect, useState, useCallback } from 'react';
import {
  DEFAULT_ROOM_CONFIG,
  GameOverPayload,
  GameSnapshot,
  KillFeedEntry,
  Player,
  RoomConfig,
  RoomStatus,
  Vector2
} from '@haba/shared';
import { discordService, UserProfile } from './services/discord/DiscordService';
import { networkClient } from './services/network/NetworkClient';
import { PhaserGame } from './game/PhaserGame';
import { ArenaScene } from './game/scenes/ArenaScene';
import { LobbyView } from './components/LobbyView';
import { HUD } from './components/HUD';
import { SpectatorControls } from './components/SpectatorControls';
import { WinnerModal } from './components/WinnerModal';
import { SoundToggle } from './components/SoundToggle';
import { EmoteWheel } from './components/EmoteWheel';
import { VirtualJoystick } from './components/VirtualJoystick';

export const App: React.FC = () => {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [roomStatus, setRoomStatus] = useState<RoomStatus>('WAITING');
  const [players, setPlayers] = useState<Record<string, Player>>({});
  const [roomConfig, setRoomConfig] = useState<RoomConfig>(DEFAULT_ROOM_CONFIG);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [killFeed, setKillFeed] = useState<KillFeedEntry[]>([]);
  const [gameOverData, setGameOverData] = useState<GameOverPayload | null>(null);
  const [arenaScene, setArenaScene] = useState<ArenaScene | null>(null);
  const [spectateTargetId, setSpectateTargetId] = useState<string | null>(null);
  const [isEmoteWheelOpen, setIsEmoteWheelOpen] = useState<boolean>(false);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(false);

  // 1. Check touch capability
  useEffect(() => {
    const hasTouch =
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches;
    setIsTouchDevice(hasTouch);
  }, []);

  // 2. Initialize Discord / Web Profile & Connect to WS
  useEffect(() => {
    async function init() {
      const profile = await discordService.initialize();
      setUserProfile(profile);

      try {
        await networkClient.connect();
        setIsConnected(true);
      } catch (err) {
        console.error('[App] Failed to connect WebSocket:', err);
      }
    }
    init();
  }, []);

  // 3. Network Client Subscriptions
  useEffect(() => {
    const unsubRoom = networkClient.onRoomState(data => {
      setRoomId(data.roomId);
      setPlayers(data.players);
      setRoomStatus(data.status);
      setRoomConfig(data.config);
    });

    const unsubCountdown = networkClient.onCountdown(count => {
      setCountdown(count);
      if (count === 0) {
        setTimeout(() => setCountdown(null), 1000);
      }
    });

    const unsubSnapshot = networkClient.onSnapshot(snap => {
      setSnapshot(snap);
      setRoomStatus(snap.status);
      setPlayers(snap.players);
      if (snap.status === 'PLAYING' && snap.timer < 14) {
        setCountdown(null);
      }
    });

    const unsubFeed = networkClient.onKillFeed(entry => {
      setKillFeed(prev => [...prev.slice(-8), entry]);
    });

    const unsubGameOver = networkClient.onGameOver(payload => {
      setGameOverData(payload);
    });

    const unsubHit = networkClient.onPlayerHit(hit => {
      if (arenaScene) {
        if (hit.shieldBlocked) {
          arenaScene.displayCombatPopup(hit.position.x, hit.position.y, '🛡️ SHIELD BLOCKED!', '#00bbf9');
        } else {
          arenaScene.displayCombatPopup(hit.position.x, hit.position.y, '💥 TAGGED!', '#ff0054');
          arenaScene.triggerScreenShake(0.007, 140);
        }
      }
    });

    const unsubElim = networkClient.onPlayerEliminated(payload => {
      if (arenaScene) {
        arenaScene.triggerScreenShake(0.015, 250);
      }
    });

    return () => {
      unsubRoom();
      unsubSnapshot();
      unsubCountdown();
      unsubFeed();
      unsubGameOver();
      unsubHit();
      unsubElim();
    };
  }, [arenaScene]);

  const handleUpdateProfile = (name: string, avatarUrl: string) => {
    discordService.updateWebProfile(name, avatarUrl);
    setUserProfile({ ...discordService.getProfile() });
  };

  const handleStartGame = () => {
    networkClient.startGame();
  };

  const handlePlayAgain = () => {
    setGameOverData(null);
    setRoomStatus('WAITING');
  };

  const handleSceneReady = useCallback((scene: ArenaScene) => {
    setArenaScene(scene);
    scene.setOnOpenEmotes(() => setIsEmoteWheelOpen(true));
  }, []);

  const handleSelectSpectateTarget = (targetId: string) => {
    setSpectateTargetId(targetId);
    if (arenaScene) {
      arenaScene.setSpectateTarget(targetId);
    }
  };

  // Virtual Joystick touch handlers
  const handleTouchMove = (movement: Vector2) => {
    const facingAngle =
      movement.x !== 0 || movement.y !== 0
        ? Math.atan2(movement.y, movement.x)
        : (localPlayer?.facingAngle ?? 0);
    networkClient.sendInput(movement, facingAngle);
  };

  const handleTouchThrow = () => {
    const angle = localPlayer?.facingAngle ?? 0;
    networkClient.throwBall(angle);
  };

  const handleTouchDash = () => {
    const angle = localPlayer?.facingAngle ?? 0;
    networkClient.dash(angle);
  };

  const localPlayer = networkClient.playerId ? players[networkClient.playerId] : null;
  const isEliminated =
    roomStatus === 'PLAYING' &&
    localPlayer &&
    (localPlayer.state === 'ELIMINATED' || localPlayer.state === 'SPECTATING');

  if (!userProfile) {
    return (
      <div className="w-screen h-screen flex items-center justify-center bg-[#111721] text-amber-400 font-bold">
        Loading HaBa Arena...
      </div>
    );
  }

  return (
    <main className="w-screen h-screen relative overflow-hidden bg-[#111721] select-none">
      {/* Top-Right Sound & Info Controls */}
      <div className="absolute top-4 right-4 z-40 flex items-center gap-2">
        <SoundToggle />
      </div>

      {/* Lobby Screen */}
      {roomStatus === 'WAITING' && (
        <LobbyView
          userProfile={userProfile}
          roomId={roomId}
          players={players}
          isHost={networkClient.isHost}
          config={roomConfig}
          onUpdateProfile={handleUpdateProfile}
          onStartGame={handleStartGame}
        />
      )}

      {/* Active Game Arena & In-Game UI */}
      {roomStatus !== 'WAITING' && (
        <>
          <PhaserGame onSceneReady={handleSceneReady} />

          <HUD
            snapshot={snapshot}
            config={roomConfig}
            countdown={countdown}
            killFeed={killFeed}
            onOpenEmotes={() => setIsEmoteWheelOpen(true)}
          />

          {/* Virtual Joystick for Touch / Mobile / Discord Mobile */}
          {isTouchDevice && roomStatus === 'PLAYING' && !isEliminated && (
            <VirtualJoystick
              onMove={handleTouchMove}
              onThrow={handleTouchThrow}
              onDash={handleTouchDash}
              onOpenEmotes={() => setIsEmoteWheelOpen(true)}
              stamina={localPlayer?.dash?.stamina ?? 100}
              canDash={localPlayer?.dash?.canDash ?? true}
            />
          )}

          {isEliminated && (
            <SpectatorControls
              snapshot={snapshot}
              currentTargetId={spectateTargetId}
              onSelectTarget={handleSelectSpectateTarget}
            />
          )}

          {/* Emote Wheel Modal */}
          <EmoteWheel
            isOpen={isEmoteWheelOpen}
            onClose={() => setIsEmoteWheelOpen(false)}
          />

          {gameOverData && (
            <WinnerModal
              gameOverData={gameOverData}
              players={players}
              isHost={networkClient.isHost}
              onPlayAgain={handlePlayAgain}
            />
          )}
        </>
      )}
    </main>
  );
};

export default App;

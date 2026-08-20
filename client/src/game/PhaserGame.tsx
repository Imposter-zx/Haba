import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { ArenaScene } from './scenes/ArenaScene';
import { networkClient } from '../services/network/NetworkClient';

export interface PhaserGameRef {
  game: Phaser.Game | null;
  scene: ArenaScene | null;
}

interface PhaserGameProps {
  onSceneReady?: (scene: ArenaScene) => void;
}

export const PhaserGame: React.FC<PhaserGameProps> = ({ onSceneReady }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: '100%',
      height: '100%',
      backgroundColor: '#141c26',
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false
        }
      },
      scene: [BootScene, ArenaScene],
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      // Lock framerate to 60fps max
      fps: {
        target: 60,
        forceSetTimeOut: false
      }
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;

    game.events.on('ready', () => {
      const arenaScene = game.scene.getScene('ArenaScene') as ArenaScene;
      if (onSceneReady && arenaScene) {
        onSceneReady(arenaScene);
      }
    });

    // Pause Phaser rendering when game status becomes FINISHED
    const unsubSnapshot = networkClient.onSnapshot(snap => {
      if (snap.status === 'FINISHED' && gameRef.current) {
        // Give 800ms for the final frame to render, then pause the Phaser loop
        setTimeout(() => {
          try { gameRef.current?.scene.pause('ArenaScene'); } catch (_) {}
        }, 800);
      } else if (snap.status === 'PLAYING') {
        try { gameRef.current?.scene.resume('ArenaScene'); } catch (_) {}
      }
    });

    return () => {
      unsubSnapshot();
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, [onSceneReady]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full absolute inset-0 overflow-hidden"
      style={{ touchAction: 'none' }}
    />
  );
};

import React, { useEffect } from 'react';
import { GameSnapshot, KillFeedEntry, RoomConfig } from '@haba/shared';
import { networkClient } from '../services/network/NetworkClient';
import { soundManager } from '../services/audio/SoundManager';
import { Users, Shield, Zap, Flame, Skull, MessageSquare } from 'lucide-react';

interface HUDProps {
  snapshot: GameSnapshot | null;
  config: RoomConfig;
  countdown: number | null;
  killFeed: KillFeedEntry[];
  onOpenEmotes: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  snapshot,
  config,
  countdown,
  killFeed,
  onOpenEmotes
}) => {
  const localPlayerId = networkClient.playerId;
  const localPlayer = localPlayerId && snapshot?.players ? snapshot.players[localPlayerId] : null;
  const ball = snapshot?.ball;
  const timer = snapshot?.timer ?? 15;

  const isBallHolder = ball?.ownerId === localPlayerId;
  const ballOwner = ball?.ownerId && snapshot?.players ? snapshot.players[ball.ownerId] : null;

  const isUrgent = timer <= 5 && snapshot?.status === 'PLAYING' && config.mode !== 'INFECTION';

  useEffect(() => {
    if (isUrgent) {
      soundManager.startHeartbeat();
    } else {
      soundManager.stopHeartbeat();
    }
  }, [isUrgent]);

  const isInfected = localPlayer?.state === 'INFECTED';
  const stamina = localPlayer?.dash?.stamina ?? 100;
  const canDash = localPlayer?.dash?.canDash ?? true;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 md:p-6 z-30 font-game">
      {/* 1. Countdown Overlay (3, 2, 1, HA BA!) */}
      {countdown !== null && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm z-50 animate-fade-in pointer-events-none">
          <div className="text-center pointer-events-none">
            <h1 className="text-7xl md:text-9xl font-black font-display text-amber-400 drop-shadow-[0_10px_25px_rgba(244,162,97,0.8)] tracking-wider animate-bounce">
              {countdown === 0 ? 'HA BA!' : countdown}
            </h1>
            <p className="text-xl md:text-2xl text-amber-100 font-semibold tracking-widest uppercase mt-3">
              {countdown === 0 ? 'RUN & THROW!' : 'GET READY...'}
            </p>
          </div>
        </div>
      )}

      {/* 2. Top Bar: Mode badge, Timer & Status */}
      <div className="flex items-center justify-between w-full max-w-5xl mx-auto">
        {/* Left: Players Alive & Mode Badge */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 bg-slate-900/80 border border-amber-500/30 px-3.5 py-2 rounded-xl backdrop-blur-md shadow-lg">
            <Users className="w-4 h-4 text-amber-400" />
            <span className="text-xs md:text-sm font-bold text-slate-200">
              {snapshot?.livingPlayerCount ?? 0} ALIVE
            </span>
          </div>

          {config.mode === 'INFECTION' && (
            <div className="flex items-center gap-1.5 bg-purple-950/85 border border-purple-500/40 px-3 py-2 rounded-xl backdrop-blur-md text-xs font-bold text-purple-300">
              <Skull className="w-4 h-4 text-purple-400" />
              <span>{snapshot?.infectedCount ?? 0} INFECTED</span>
            </div>
          )}

          {config.mode === 'CHAOS' && (
            <div className="bg-red-950/85 border border-red-500/40 px-3 py-2 rounded-xl backdrop-blur-md text-xs font-black text-red-300 tracking-wider animate-pulse">
              ⚡ CHAOS (8s)
            </div>
          )}
        </div>

        {/* Center: Countdown Timer */}
        {snapshot?.status === 'PLAYING' && (
          <div
            className={`flex flex-col items-center px-6 py-2 rounded-2xl backdrop-blur-md border transition-all duration-300 ${
              isUrgent
                ? 'bg-red-950/90 border-red-500 ruby-glow animate-heartbeat'
                : 'bg-slate-900/85 border-amber-500/40 shadow-xl'
            }`}
          >
            <span className="text-[10px] font-bold tracking-widest uppercase text-amber-300/80">
              {config.mode === 'INFECTION' ? 'TIME REMAINING' : 'BALL TIMER'}
            </span>
            <span
              className={`text-3xl md:text-5xl font-black font-display tracking-wider ${
                isUrgent ? 'text-red-400 drop-shadow-[0_0_15px_rgba(230,57,70,0.9)]' : 'text-amber-400'
              }`}
            >
              {config.mode === 'INFECTION' ? `${snapshot.matchTimer ?? 0}s` : `${timer}s`}
            </span>
          </div>
        )}

        {/* Right: Ball Possession Indicator */}
        {snapshot?.status === 'PLAYING' && (
          <div
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl backdrop-blur-md border transition-all ${
              isBallHolder || isInfected
                ? 'bg-red-900/90 border-red-500 text-red-200 ruby-glow animate-pulse'
                : 'bg-slate-900/80 border-amber-500/30 text-amber-100'
            }`}
          >
            <Flame className={`w-4 h-4 ${isBallHolder || isInfected ? 'text-red-400 animate-bounce' : 'text-amber-400'}`} />
            <div className="text-xs md:text-sm font-bold leading-tight">
              {isBallHolder ? (
                <span className="text-red-300 font-extrabold uppercase">YOU HAVE THE BALL! 🔴</span>
              ) : isInfected ? (
                <span className="text-purple-300 font-extrabold uppercase">INFECTED HUNTER! 🦠</span>
              ) : ballOwner ? (
                <span>BALL: {ballOwner.name}</span>
              ) : (
                <span>BALL FREE!</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. Bottom Controls & Status Bar */}
      <div className="flex items-end justify-between w-full">
        {/* Local Player Info & Stamina Bar */}
        {localPlayer && (
          <div className="flex flex-col gap-2 bg-slate-900/85 border border-slate-700/60 p-3.5 rounded-2xl backdrop-blur-md text-xs md:text-sm max-w-sm pointer-events-auto">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-bold text-amber-300">{localPlayer.name}</span>
                {localPlayer.team !== 'NONE' && (
                  <span
                    className={`text-[10px] font-black px-1.5 py-0.5 rounded border uppercase ${
                      localPlayer.team === 'RED'
                        ? 'bg-red-950 border-red-500 text-red-300'
                        : 'bg-blue-950 border-blue-500 text-blue-300'
                    }`}
                  >
                    {localPlayer.team}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {localPlayer.hasShield && (
                  <span className="flex items-center gap-1 bg-cyan-950 text-cyan-400 border border-cyan-500/40 px-1.5 py-0.5 rounded text-[10px] font-bold">
                    <Shield className="w-3 h-3" /> SHIELD
                  </span>
                )}
                {localPlayer.speedMultiplier > 1 && (
                  <span className="flex items-center gap-1 bg-amber-950 text-amber-400 border border-amber-500/40 px-1.5 py-0.5 rounded text-[10px] font-bold">
                    <Zap className="w-3 h-3" /> SPEED
                  </span>
                )}
              </div>
            </div>

            {/* Stamina Meter for Dash */}
            {config.dashEnabled && (
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-slate-400 font-bold">
                  <span className="flex items-center gap-1">
                    <Zap className="w-3 h-3 text-amber-400" /> DASH STAMINA
                  </span>
                  <span className={canDash && stamina >= 35 ? 'text-amber-400' : 'text-slate-500'}>
                    {Math.round(stamina)}%
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden border border-slate-700/60">
                  <div
                    className={`h-full transition-all duration-100 ${
                      canDash && stamina >= 35
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                        : 'bg-slate-600'
                    }`}
                    style={{ width: `${stamina}%` }}
                  />
                </div>
              </div>
            )}

            {/* Keyboard Guide & Emote Trigger */}
            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-700/40">
              <span>
                Move: <kbd className="bg-slate-800 px-1 py-0.5 rounded text-slate-200">WASD</kbd> | Dash:{' '}
                <kbd className="bg-slate-800 px-1 py-0.5 rounded text-slate-200">Shift</kbd>
              </span>
              <button
                onClick={onOpenEmotes}
                className="flex items-center gap-1 text-amber-400 hover:text-amber-300 font-bold cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" /> <kbd className="bg-slate-800 px-1 py-0.5 rounded">E</kbd>
              </button>
            </div>
          </div>
        )}

        {/* Kill / Event Feed */}
        <div className="flex flex-col gap-1.5 max-w-sm w-full">
          {killFeed.slice(-4).map(feed => (
            <div
              key={feed.id}
              className="bg-slate-900/85 border border-slate-700/60 px-3 py-1.5 rounded-lg text-xs font-medium backdrop-blur-md text-slate-200 shadow-md animate-fade-in"
            >
              {feed.message}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

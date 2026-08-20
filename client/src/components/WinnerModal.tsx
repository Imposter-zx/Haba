import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { GameOverPayload, Player } from '@haba/shared';
import { Trophy, Zap, Target, Clock, RotateCcw, Award } from 'lucide-react';
import { networkClient } from '../services/network/NetworkClient';

interface WinnerModalProps {
  gameOverData: GameOverPayload;
  players: Record<string, Player>;
  isHost: boolean;
  onPlayAgain: () => void;
}

export const WinnerModal: React.FC<WinnerModalProps> = ({
  gameOverData,
  players,
  isHost,
  onPlayAgain
}) => {
  useEffect(() => {
    // Confetti celebration burst
    const end = Date.now() + 3000;
    const colors = ['#e76f51', '#f4a261', '#e9c46a', '#2a9d8f', '#ff0054', '#00bbf9'];

    const frame = () => {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  }, []);

  const winner = gameOverData.winnerId ? players[gameOverData.winnerId] : null;
  const awards = gameOverData.awards || [];

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in font-game overflow-y-auto">
      <div className="bg-slate-900/95 border-2 border-amber-500/60 rounded-3xl p-6 md:p-8 max-w-lg w-full text-center shadow-[0_0_50px_rgba(233,196,106,0.3)] relative overflow-hidden my-auto max-h-[95vh] overflow-y-auto">
        {/* Moroccan background arches glow */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-red-500/10 rounded-full blur-3xl" />

        {/* Crown & Trophy */}
        <div className="inline-flex p-4 bg-amber-500/20 rounded-full border border-amber-500/40 text-amber-400 mb-2 animate-bounce">
          <Trophy className="w-10 h-10" />
        </div>

        <h3 className="text-xs font-bold tracking-widest text-amber-400 uppercase">
          HA BA MATCH CHAMPION
        </h3>
        <h1 className="text-2xl md:text-3xl font-black font-display text-white mt-0.5 mb-3">
          {gameOverData.winnerName}
        </h1>

        {/* Avatar */}
        {gameOverData.winnerAvatar && (
          <img
            src={gameOverData.winnerAvatar}
            alt={gameOverData.winnerName}
            className="w-16 h-16 mx-auto rounded-full border-3 border-amber-400 shadow-xl mb-4 bg-slate-800"
          />
        )}

        {/* Match Awards & Accolades */}
        {awards.length > 0 && (
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-3.5 mb-4 text-left">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2.5 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" /> Match Accolades & Awards
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {awards.map(award => (
                <div
                  key={award.type}
                  className="bg-slate-900/90 p-2.5 rounded-xl border border-amber-500/20 flex items-center gap-2"
                >
                  <span className="text-xl">{award.icon}</span>
                  <div className="text-left overflow-hidden">
                    <div className="font-extrabold text-xs text-white truncate">{award.title}</div>
                    <div className="text-[10px] text-amber-300 font-bold truncate">{award.playerName}</div>
                    <div className="text-[9px] text-slate-400 truncate">{award.description}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Match Statistics Table */}
        <div className="bg-slate-800/70 border border-slate-700/60 rounded-2xl p-3.5 mb-5 text-left">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
            Champion Stats
          </h4>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-700/40">
              <Target className="w-4 h-4 text-emerald-400 mx-auto mb-0.5" />
              <div className="text-base font-black text-white">
                {winner?.stats.hits ?? 0}
              </div>
              <div className="text-[9px] text-slate-400 font-bold uppercase">Hits</div>
            </div>

            <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-700/40">
              <Clock className="w-4 h-4 text-cyan-400 mx-auto mb-0.5" />
              <div className="text-base font-black text-white">
                {winner?.stats.timeSurvived ?? 0}s
              </div>
              <div className="text-[9px] text-slate-400 font-bold uppercase">Survived</div>
            </div>

            <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-700/40">
              <Zap className="w-4 h-4 text-amber-400 mx-auto mb-0.5" />
              <div className="text-base font-black text-white">
                {winner?.stats.powerupsUsed ?? 0}
              </div>
              <div className="text-[9px] text-slate-400 font-bold uppercase">Power-ups</div>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={onPlayAgain}
          className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-500 to-red-600 hover:from-amber-400 hover:to-red-500 text-slate-950 font-black font-display text-base tracking-wider transition-all shadow-lg hover:shadow-amber-500/25 flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-5 h-5" />
          {isHost ? 'PLAY NEXT MATCH' : 'RETURN TO LOBBY'}
        </button>
      </div>
    </div>
  );
};

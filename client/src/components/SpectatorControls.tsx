import React from 'react';
import { GameSnapshot, Player } from '@haba/shared';
import { ChevronLeft, ChevronRight, Eye } from 'lucide-react';

interface SpectatorControlsProps {
  snapshot: GameSnapshot | null;
  currentTargetId: string | null;
  onSelectTarget: (id: string) => void;
}

export const SpectatorControls: React.FC<SpectatorControlsProps> = ({
  snapshot,
  currentTargetId,
  onSelectTarget
}) => {
  const livingPlayers = Object.values(snapshot?.players || {}).filter(
    p => p.state === 'ALIVE' || p.state === 'HAS_BALL'
  );

  if (livingPlayers.length === 0) return null;

  const currentIndex = livingPlayers.findIndex(p => p.id === currentTargetId);
  const currentTarget = livingPlayers[currentIndex >= 0 ? currentIndex : 0];

  const handlePrev = () => {
    const nextIdx = (currentIndex - 1 + livingPlayers.length) % livingPlayers.length;
    onSelectTarget(livingPlayers[nextIdx].id);
  };

  const handleNext = () => {
    const nextIdx = (currentIndex + 1) % livingPlayers.length;
    onSelectTarget(livingPlayers[nextIdx].id);
  };

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-2">
      <div className="bg-red-950/80 border border-red-500/40 px-4 py-1 rounded-full text-xs font-bold text-red-300 backdrop-blur-md uppercase tracking-wider shadow-lg animate-pulse">
        YOU ARE ELIMINATED — SPECTATING
      </div>

      <div className="flex items-center gap-3 bg-slate-900/90 border border-amber-500/40 px-4 py-2 rounded-2xl backdrop-blur-md shadow-2xl">
        <button
          onClick={handlePrev}
          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 transition-colors"
          title="Previous Player"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 px-3 min-w-[160px] justify-center">
          <Eye className="w-4 h-4 text-amber-400" />
          <span className="font-bold text-sm text-slate-100">{currentTarget?.name}</span>
        </div>

        <button
          onClick={handleNext}
          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 transition-colors"
          title="Next Player"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

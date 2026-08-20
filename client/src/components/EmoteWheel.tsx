import React, { useEffect, useState } from 'react';
import { EmoteType } from '@haba/shared';
import { networkClient } from '../services/network/NetworkClient';
import { MessageSquare, X } from 'lucide-react';

interface EmoteItem {
  type: EmoteType;
  label: string;
  sub: string;
  icon: string;
  color: string;
}

const EMOTES: EmoteItem[] = [
  { type: 'HABA', label: 'HA BA!', sub: 'Fiery Strike', icon: '🔥', color: 'from-orange-500 to-red-600' },
  { type: 'WAYLI', label: 'WAYLI!', sub: 'Panic / Run', icon: '😱', color: 'from-amber-400 to-orange-500' },
  { type: 'ZID', label: 'ZID ZID!', sub: 'Faster!', icon: '⚡', color: 'from-yellow-400 to-amber-500' },
  { type: 'SAFI', label: 'SAFI!', sub: 'Game Over', icon: '💀', color: 'from-red-600 to-rose-900' },
  { type: 'MABROUK', label: 'MABROUK!', sub: 'Champion', icon: '🏆', color: 'from-emerald-400 to-teal-600' },
  { type: 'CATCH', label: 'CATCH THIS!', sub: 'Throw incoming', icon: '🔴', color: 'from-purple-500 to-indigo-600' }
];

interface EmoteWheelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EmoteWheel: React.FC<EmoteWheelProps> = ({ isOpen, onClose }) => {
  const handleSelect = (emote: EmoteType) => {
    networkClient.sendEmote(emote);
    onClose();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in font-game">
      <div className="bg-slate-900/95 border-2 border-amber-500/60 rounded-3xl p-6 max-w-sm w-full shadow-[0_0_50px_rgba(233,196,106,0.3)] relative">
        <div className="flex items-center justify-between mb-4 border-b border-slate-700/60 pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-amber-400" />
            <h3 className="font-display font-black text-lg text-white tracking-wider">
              MOROCCAN TAUNTS
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {EMOTES.map(item => (
            <button
              key={item.type}
              onClick={() => handleSelect(item.type)}
              className={`p-3 rounded-2xl bg-gradient-to-br ${item.color} text-white font-bold flex flex-col items-center gap-1 shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer border border-white/20`}
            >
              <span className="text-3xl filter drop-shadow">{item.icon}</span>
              <span className="font-display text-sm font-black tracking-wide">{item.label}</span>
              <span className="text-[10px] text-white/80 uppercase font-semibold">{item.sub}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 text-center text-xs text-slate-400">
          Press <kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-amber-300 font-bold">E</kbd> in-game for quick taunt
        </div>
      </div>
    </div>
  );
};

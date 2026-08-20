import React, { useState } from 'react';
import { BallSkinType, HatType } from '@haba/shared';
import { networkClient } from '../services/network/NetworkClient';
import { Sparkles, X, Crown, Flame, Shield, Check } from 'lucide-react';

interface CosmeticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentHat?: HatType;
  currentBallSkin?: BallSkinType;
  onSave: (hat: HatType, ballSkin: BallSkinType) => void;
}

interface HatItem {
  id: HatType;
  name: string;
  sub: string;
  icon: string;
  color: string;
}

interface BallSkinItem {
  id: BallSkinType;
  name: string;
  sub: string;
  icon: string;
  color: string;
}

const HATS: HatItem[] = [
  { id: 'NONE', name: 'No Hat', sub: 'Standard Look', icon: '👤', color: 'from-slate-700 to-slate-800' },
  { id: 'FEZ', name: 'Moroccan Fez', sub: 'Iconic Tarboosh 🇲🇦', icon: '🔴', color: 'from-red-600 to-rose-900' },
  { id: 'TURBAN', name: 'Sahara Turban', sub: 'Nomad Cheche 👳', icon: '👳', color: 'from-indigo-600 to-blue-900' },
  { id: 'CROWN', name: 'Sultan Crown', sub: 'Royal Gold 👑', icon: '👑', color: 'from-amber-400 to-yellow-600' },
  { id: 'BERBER_BAND', name: 'Atlas Headband', sub: 'Tribal Colors ⚡', icon: '🎗️', color: 'from-emerald-500 to-teal-800' },
  { id: 'HOOD', name: 'Medina Hood', sub: 'Mystic Rogue 🥷', icon: '🥷', color: 'from-purple-600 to-slate-900' }
];

const BALL_SKINS: BallSkinItem[] = [
  { id: 'CLASSIC', name: 'Classic Red', sub: 'Original HaBa 🔴', icon: '🔴', color: 'from-red-600 to-rose-700' },
  { id: 'FIRE', name: 'Atlas Fireball', sub: 'Blazing Sun 🔥', icon: '🔥', color: 'from-orange-500 to-amber-600' },
  { id: 'ATLAS_STAR', name: 'Morocco Star', sub: 'Emerald Pentagram 🇲🇦', icon: '⭐', color: 'from-emerald-500 to-red-600' },
  { id: 'ENERGY_ORB', name: 'Majorelle Orb', sub: 'Electric Mystic 🔮', icon: '🔮', color: 'from-blue-500 to-cyan-400' },
  { id: 'GOLDEN_AMULET', name: 'Nazar Amulet', sub: 'Lucky Charm 🧿', icon: '🧿', color: 'from-teal-400 to-indigo-700' }
];

export const CosmeticsModal: React.FC<CosmeticsModalProps> = ({
  isOpen,
  onClose,
  currentHat = 'NONE',
  currentBallSkin = 'CLASSIC',
  onSave
}) => {
  const [selectedHat, setSelectedHat] = useState<HatType>(currentHat);
  const [selectedBallSkin, setSelectedBallSkin] = useState<BallSkinType>(currentBallSkin);

  if (!isOpen) return null;

  const handleApply = () => {
    networkClient.setCosmetics(selectedHat, selectedBallSkin);
    onSave(selectedHat, selectedBallSkin);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-fade-in font-game">
      <div className="bg-slate-900/95 border-2 border-amber-500/60 rounded-3xl p-6 max-w-lg w-full text-white shadow-[0_0_60px_rgba(0,0,0,0.8)] relative max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-4 mb-5">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-amber-400" />
            <h2 className="text-xl font-black font-display tracking-wider text-amber-300">
              MOROCCAN WARDROBE & SKINS
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Moroccan Hats / Headwear */}
        <div className="mb-6">
          <label className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5 mb-2.5">
            <Crown className="w-4 h-4" /> Headwear & Hats
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {HATS.map(hat => (
              <button
                key={hat.id}
                type="button"
                onClick={() => setSelectedHat(hat.id)}
                className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 cursor-pointer ${
                  selectedHat === hat.id
                    ? 'bg-gradient-to-b from-amber-500/25 to-slate-900 border-amber-400 shadow-md shadow-amber-500/30 scale-105'
                    : 'bg-slate-800/60 border-slate-700/60 hover:bg-slate-800 text-slate-300'
                }`}
              >
                <span className="text-2xl filter drop-shadow">{hat.icon}</span>
                <span className="font-bold text-xs leading-tight text-white">{hat.name}</span>
                <span className="text-[9px] text-slate-400">{hat.sub}</span>
                {selectedHat === hat.id && <Check className="w-3.5 h-3.5 text-amber-400 mt-0.5" />}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Ball Skins */}
        <div className="mb-6">
          <label className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5 mb-2.5">
            <Flame className="w-4 h-4" /> Ball Skins & Effects
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {BALL_SKINS.map(skin => (
              <button
                key={skin.id}
                type="button"
                onClick={() => setSelectedBallSkin(skin.id)}
                className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 cursor-pointer ${
                  selectedBallSkin === skin.id
                    ? 'bg-gradient-to-b from-red-500/25 to-slate-900 border-red-400 shadow-md shadow-red-500/30 scale-105'
                    : 'bg-slate-800/60 border-slate-700/60 hover:bg-slate-800 text-slate-300'
                }`}
              >
                <span className="text-2xl filter drop-shadow">{skin.icon}</span>
                <span className="font-bold text-xs leading-tight text-white">{skin.name}</span>
                <span className="text-[9px] text-slate-400">{skin.sub}</span>
                {selectedBallSkin === skin.id && <Check className="w-3.5 h-3.5 text-red-400 mt-0.5" />}
              </button>
            ))}
          </div>
        </div>

        {/* Save & Apply Button */}
        <button
          onClick={handleApply}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-red-600 hover:from-amber-400 hover:to-red-500 text-slate-950 font-black font-display text-sm tracking-wider transition-all shadow-lg cursor-pointer"
        >
          EQUIP & SAVE
        </button>
      </div>
    </div>
  );
};

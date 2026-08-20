import React from 'react';
import { GameMode, MODE_PRESETS, RoomConfig } from '@haba/shared';
import { networkClient } from '../services/network/NetworkClient';
import { Sliders, X, Sparkles, Zap, Shield, Flame, Users, Skull, Clock, Bot } from 'lucide-react';

interface GameSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: RoomConfig;
  isHost: boolean;
}

export const GameSettingsModal: React.FC<GameSettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  isHost
}) => {
  if (!isOpen) return null;

  const handleModeSelect = (mode: GameMode) => {
    if (!isHost) return;
    const preset = MODE_PRESETS[mode] || {};
    networkClient.setConfig({
      mode,
      ...preset
    });
  };

  const handleConfigChange = (key: keyof RoomConfig, value: any) => {
    if (!isHost) return;
    networkClient.setConfig({
      [key]: value
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-fade-in font-game">
      <div className="bg-slate-900/95 border-2 border-amber-500/60 rounded-3xl p-6 max-w-xl w-full text-white shadow-[0_0_60px_rgba(0,0,0,0.8)] relative max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-4 mb-6">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-6 h-6 text-amber-400" />
            <h2 className="text-xl font-black font-display tracking-wider text-amber-300">
              GAME MODES & PARAMETERS
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Game Mode Selector Cards */}
        <div className="mb-6">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
            Select Game Mode
          </label>
          <div className="grid grid-cols-2 gap-3">
            {/* Classic */}
            <button
              onClick={() => handleModeSelect('CLASSIC')}
              disabled={!isHost}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                config.mode === 'CLASSIC'
                  ? 'bg-amber-500/20 border-amber-400 shadow-lg shadow-amber-500/20'
                  : 'bg-slate-800/60 border-slate-700/60 hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Flame className="w-5 h-5 text-amber-400" />
                <span className="font-bold text-sm text-white">Classic HaBa</span>
              </div>
              <p className="text-[11px] text-slate-300">
                15s timer. Tag players before time runs out. Last survivor wins!
              </p>
            </button>

            {/* Chaos */}
            <button
              onClick={() => handleModeSelect('CHAOS')}
              disabled={!isHost}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                config.mode === 'CHAOS'
                  ? 'bg-red-500/20 border-red-400 shadow-lg shadow-red-500/20'
                  : 'bg-slate-800/60 border-slate-700/60 hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Zap className="w-5 h-5 text-red-400" />
                <span className="font-bold text-sm text-white">Chaos Mode</span>
              </div>
              <p className="text-[11px] text-slate-300">
                Rapid 8s timer, fast speed, high powerup spawns & bomb balls!
              </p>
            </button>

            {/* Infection */}
            <button
              onClick={() => handleModeSelect('INFECTION')}
              disabled={!isHost}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                config.mode === 'INFECTION'
                  ? 'bg-purple-500/20 border-purple-400 shadow-lg shadow-purple-500/20'
                  : 'bg-slate-800/60 border-slate-700/60 hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Skull className="w-5 h-5 text-purple-400" />
                <span className="font-bold text-sm text-white">Infection</span>
              </div>
              <p className="text-[11px] text-slate-300">
                1 infected hunter tags survivors. Everyone tagged joins infected!
              </p>
            </button>

            {/* Team HaBa */}
            <button
              onClick={() => handleModeSelect('TEAM_HABA')}
              disabled={!isHost}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                config.mode === 'TEAM_HABA'
                  ? 'bg-blue-500/20 border-blue-400 shadow-lg shadow-blue-500/20'
                  : 'bg-slate-800/60 border-slate-700/60 hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Users className="w-5 h-5 text-blue-400" />
                <span className="font-bold text-sm text-white">Team HaBa</span>
              </div>
              <p className="text-[11px] text-slate-300">
                Red vs Blue team deathmatch with team scoring.
              </p>
            </button>
          </div>
        </div>

        {/* 2. Arena Map Selection */}
        <div className="mb-6">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
            Select Arena Map
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { id: 'derb_haba', name: 'Derb HaBa', sub: 'Medina Quarter 🕌', icon: '🏛️' },
              { id: 'kasbah_royale', name: 'Kasbah Royale', sub: 'Fortress Citadel 🏰', icon: '🏰' },
              { id: 'sahara_oasis', name: 'Sahara Oasis', sub: 'Desert Outpost 🌴', icon: '🌴' },
              { id: 'chefchaouen_maze', name: 'Chefchaouen Maze', sub: 'The Blue City 💙', icon: '🌀' }
            ].map(mapItem => (
              <button
                key={mapItem.id}
                type="button"
                disabled={!isHost}
                onClick={() => handleConfigChange('mapId', mapItem.id)}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                  (config.mapId ?? 'derb_haba') === mapItem.id
                    ? 'bg-amber-500/25 border-amber-400 shadow-md shadow-amber-500/20'
                    : 'bg-slate-800/60 border-slate-700/60 hover:bg-slate-800'
                }`}
              >
                <span className="text-2xl">{mapItem.icon}</span>
                <div>
                  <div className="font-bold text-xs text-white">{mapItem.name}</div>
                  <div className="text-[10px] text-slate-300">{mapItem.sub}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 3. Custom Match Parameters */}
        <div className="space-y-4 bg-slate-800/60 border border-slate-700/60 p-4 rounded-2xl mb-6">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Custom Parameters {isHost ? '(Host Only)' : '(View Only)'}
          </h4>

          {/* Bot AI Difficulty */}
          <div>
            <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mb-2">
              <Bot className="w-4 h-4 text-emerald-400" /> Bot AI Difficulty
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['EASY', 'NORMAL', 'HARD', 'LEGEND'] as const).map(diff => (
                <button
                  key={diff}
                  type="button"
                  disabled={!isHost}
                  onClick={() => handleConfigChange('botDifficulty', diff)}
                  className={`py-2 px-1 rounded-xl text-center font-bold text-xs transition-all border cursor-pointer ${
                    (config.botDifficulty ?? 'NORMAL') === diff
                      ? diff === 'LEGEND'
                        ? 'bg-purple-950/80 border-purple-400 text-purple-200 shadow-md shadow-purple-500/30'
                        : diff === 'HARD'
                        ? 'bg-red-950/80 border-red-400 text-red-200 shadow-md shadow-red-500/30'
                        : diff === 'NORMAL'
                        ? 'bg-amber-950/80 border-amber-400 text-amber-200 shadow-md shadow-amber-500/30'
                        : 'bg-emerald-950/80 border-emerald-400 text-emerald-200 shadow-md shadow-emerald-500/30'
                      : 'bg-slate-900/60 border-slate-700/60 text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  <div className="font-extrabold">{diff}</div>
                  <div className="text-[9px] opacity-75 font-normal">
                    {diff === 'EASY' ? 'Casual' : diff === 'NORMAL' ? 'Standard' : diff === 'HARD' ? 'Pro' : 'Moroccan 🔥'}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Starting Timer */}
          <div>
            <div className="flex justify-between text-xs font-bold mb-1">
              <span className="text-slate-300 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-400" /> Ball Timer
              </span>
              <span className="text-amber-400 font-mono">{config.startingTimer}s</span>
            </div>
            <input
              type="range"
              min="5"
              max="25"
              step="1"
              disabled={!isHost}
              value={config.startingTimer}
              onChange={e => handleConfigChange('startingTimer', parseInt(e.target.value, 10))}
              className="w-full accent-amber-500 cursor-pointer disabled:opacity-50"
            />
          </div>

          {/* Ball Speed % */}
          <div>
            <div className="flex justify-between text-xs font-bold mb-1">
              <span className="text-slate-300 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-red-400" /> Ball Speed
              </span>
              <span className="text-amber-400 font-mono">{config.ballSpeed ?? 100}%</span>
            </div>
            <input
              type="range"
              min="70"
              max="160"
              step="5"
              disabled={!isHost}
              value={config.ballSpeed ?? 100}
              onChange={e => handleConfigChange('ballSpeed', parseInt(e.target.value, 10))}
              className="w-full accent-amber-500 cursor-pointer disabled:opacity-50"
            />
          </div>

          {/* Player Speed % */}
          <div>
            <div className="flex justify-between text-xs font-bold mb-1">
              <span className="text-slate-300 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-yellow-400" /> Player Speed
              </span>
              <span className="text-amber-400 font-mono">{config.playerSpeed ?? 100}%</span>
            </div>
            <input
              type="range"
              min="80"
              max="140"
              step="5"
              disabled={!isHost}
              value={config.playerSpeed ?? 100}
              onChange={e => handleConfigChange('playerSpeed', parseInt(e.target.value, 10))}
              className="w-full accent-amber-500 cursor-pointer disabled:opacity-50"
            />
          </div>

          {/* Feature Toggles */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900 border border-slate-700/60 cursor-pointer">
              <input
                type="checkbox"
                disabled={!isHost}
                checked={config.powerUpsEnabled ?? true}
                onChange={e => handleConfigChange('powerUpsEnabled', e.target.checked)}
                className="w-4 h-4 accent-amber-500"
              />
              <span className="text-xs font-bold text-slate-200">Power-Ups</span>
            </label>

            <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900 border border-slate-700/60 cursor-pointer">
              <input
                type="checkbox"
                disabled={!isHost}
                checked={config.dashEnabled ?? true}
                onChange={e => handleConfigChange('dashEnabled', e.target.checked)}
                className="w-4 h-4 accent-amber-500"
              />
              <span className="text-xs font-bold text-slate-200">Tactical Dash</span>
            </label>
          </div>
        </div>

        {/* Done Button */}
        <button
          onClick={onClose}
          className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black font-display text-sm tracking-wider transition-colors shadow-lg cursor-pointer"
        >
          SAVE & CLOSE
        </button>
      </div>
    </div>
  );
};

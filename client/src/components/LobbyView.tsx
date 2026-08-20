import React, { useState } from 'react';
import { BallSkinType, GameMode, HatType, Player, RoomConfig } from '@haba/shared';
import { networkClient } from '../services/network/NetworkClient';
import { UserProfile, discordService } from '../services/discord/DiscordService';
import { GameSettingsModal } from './GameSettingsModal';
import { CosmeticsModal } from './CosmeticsModal';
import {
  Users,
  Bot,
  Play,
  Copy,
  Check,
  RefreshCw,
  Flame,
  Shield,
  Sparkles,
  Zap,
  Sliders,
  Crown,
  Compass
} from 'lucide-react';

interface LobbyViewProps {
  userProfile: UserProfile;
  roomId: string | null;
  players: Record<string, Player>;
  isHost: boolean;
  config: RoomConfig;
  onUpdateProfile: (name: string, avatarUrl: string) => void;
  onStartGame: () => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  userProfile,
  roomId,
  players,
  isHost,
  config,
  onUpdateProfile,
  onStartGame
}) => {
  const [name, setName] = useState(userProfile.name);
  const [avatarSeed, setAvatarSeed] = useState(userProfile.name);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showCosmetics, setShowCosmetics] = useState(false);
  const [equippedHat, setEquippedHat] = useState<HatType>('FEZ');
  const [equippedBallSkin, setEquippedBallSkin] = useState<BallSkinType>('CLASSIC');

  const playerList = Object.values(players);
  const totalPlayers = playerList.length;

  const handleRandomizeAvatar = () => {
    const seed = `haba_${Math.random().toString(36).substring(2, 7)}`;
    setAvatarSeed(seed);
    const newAvatar = `https://api.dicebear.com/7.x/bottts/svg?seed=${seed}`;
    onUpdateProfile(name, newAvatar);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newName = e.target.value;
    setName(newName);
    onUpdateProfile(newName, userProfile.avatarUrl);
  };

  const handleCreateRoom = () => {
    networkClient.createRoom(name, userProfile.avatarUrl, config.mode, config.maxPlayers);
  };

  const handlePlaySoloVsBots = () => {
    networkClient.createRoom(name, userProfile.avatarUrl, config.mode, config.maxPlayers);
    setTimeout(() => {
      networkClient.addBot();
      networkClient.addBot();
      networkClient.addBot();
      setTimeout(() => {
        networkClient.startGame();
      }, 500);
    }, 400);
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinCodeInput.trim()) {
      networkClient.joinRoom(joinCodeInput.trim().toUpperCase(), name, userProfile.avatarUrl);
    }
  };

  const handleCopyRoomCode = () => {
    if (roomId) {
      navigator.clipboard.writeText(roomId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-4 md:p-6 overflow-y-auto font-game text-slate-100">
      {/* Background Decorative Arches */}
      <div className="absolute inset-0 bg-[#0c121d] z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-amber-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-red-600/10 rounded-full blur-3xl" />
      </div>

      <div className="z-10 max-w-4xl w-full flex flex-col gap-6">
        {/* Title Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold uppercase tracking-widest mb-2 shadow-inner">
            <span>🇲🇦</span> Moroccan Multiplayer Tag
          </div>
          <h1 className="text-4xl md:text-6xl font-black font-display text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 tracking-wider filter drop-shadow-md">
            HA BA!
          </h1>
          <p className="text-slate-400 text-sm md:text-base max-w-md mx-auto mt-1 font-medium">
            Pass the burning ball before time runs out. Fast-paced party action!
          </p>
        </div>

        {/* If Not in Room yet: Join, Create, or Solo Screen */}
        {!roomId ? (
          <div className="grid md:grid-cols-2 gap-8 items-center max-w-2xl mx-auto">
            {/* Player Customization */}
            <div className="bg-slate-800/80 border border-slate-700/80 p-6 rounded-2xl flex flex-col items-center gap-4 shadow-xl">
              <div className="relative">
                <img
                  src={userProfile.avatarUrl}
                  alt="Avatar"
                  className="w-24 h-24 rounded-full border-4 border-amber-400 bg-slate-900 shadow-xl"
                />
                <button
                  onClick={handleRandomizeAvatar}
                  className="absolute bottom-0 right-0 p-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-full shadow-lg transition-transform hover:rotate-180 duration-300 cursor-pointer"
                  title="Randomize Avatar"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              <div className="w-full">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Your Nickname
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={handleNameChange}
                  maxLength={16}
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl font-bold text-white focus:outline-none focus:border-amber-400 transition-colors"
                />
              </div>

              {/* Wardrobe & Skins Button */}
              <button
                onClick={() => setShowCosmetics(true)}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-700/80 border border-amber-500/40 text-amber-300 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Crown className="w-4 h-4 text-amber-400" /> Wardrobe & Ball Skins
              </button>
            </div>

            {/* Room Actions */}
            <div className="flex flex-col gap-3">
              {/* Solo Practice vs Bots */}
              <button
                onClick={handlePlaySoloVsBots}
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black font-display text-base tracking-wider transition-all shadow-lg hover:shadow-emerald-500/25 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Bot className="w-5 h-5" /> ⚡ PLAY SOLO VS BOTS
              </button>

              <button
                onClick={handleCreateRoom}
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-500 to-red-600 hover:from-amber-400 hover:to-red-500 text-slate-950 font-black font-display text-base tracking-wider transition-all shadow-lg hover:shadow-amber-500/25 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-5 h-5" /> CREATE MULTIPLAYER ROOM
              </button>

              <div className="relative flex items-center justify-center my-1">
                <div className="border-t border-slate-700 w-full" />
                <span className="bg-slate-900 px-3 text-xs font-bold text-slate-400 uppercase">OR</span>
                <div className="border-t border-slate-700 w-full" />
              </div>

              <form onSubmit={handleJoinRoom} className="flex gap-2">
                <input
                  type="text"
                  placeholder="ENTER ROOM CODE"
                  value={joinCodeInput}
                  onChange={e => setJoinCodeInput(e.target.value.toUpperCase())}
                  className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl font-mono font-bold text-center tracking-widest text-amber-300 focus:outline-none focus:border-amber-400 text-sm"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold rounded-xl border border-amber-500/30 transition-colors text-sm cursor-pointer"
                >
                  JOIN
                </button>
              </form>
            </div>
          </div>
        ) : (
          /* Inside Room Lobby */
          <div className="grid md:grid-cols-3 gap-6">
            {/* Left Column: Room Info & Settings */}
            <div className="bg-slate-800/70 border border-slate-700/80 p-5 rounded-2xl flex flex-col gap-3.5">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Room Code
                </label>
                <div className="flex items-center justify-between bg-slate-900 px-4 py-2.5 rounded-xl border border-amber-500/40">
                  <span className="font-mono text-xl font-black text-amber-400 tracking-wider">
                    {roomId}
                  </span>
                  <button
                    onClick={handleCopyRoomCode}
                    className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-300 transition-colors cursor-pointer"
                    title="Copy Code"
                  >
                    {copied ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Game Mode */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Game Mode & Rules
                </label>
                <div className="flex items-center justify-between bg-slate-900 px-3.5 py-2 rounded-xl border border-slate-700">
                  <span className="text-xs font-bold text-amber-300">
                    {config.mode === 'CLASSIC' ? 'Classic (15s)' : config.mode === 'CHAOS' ? '⚡ Chaos (8s)' : config.mode === 'INFECTION' ? '🦠 Infection' : '👥 Team HaBa'}
                  </span>
                  <button
                    onClick={() => setShowSettings(true)}
                    className="p-1 px-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold border border-amber-500/40 transition-colors cursor-pointer"
                  >
                    {isHost ? 'Edit' : 'View'}
                  </button>
                </div>
              </div>

              {/* Arena Map */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Arena Map
                </label>
                <div className="flex items-center justify-between bg-slate-900 px-3.5 py-2 rounded-xl border border-slate-700 text-xs font-bold text-slate-200">
                  <span className="flex items-center gap-1.5 truncate">
                    <Compass className="w-3.5 h-3.5 text-amber-400" />
                    {config.mapId === 'kasbah_royale'
                      ? 'Kasbah Royale'
                      : config.mapId === 'sahara_oasis'
                      ? 'Sahara Oasis'
                      : config.mapId === 'chefchaouen_maze'
                      ? 'Chefchaouen Maze'
                      : 'Derb HaBa'}
                  </span>
                </div>
              </div>

              {/* Host Controls: Add / Remove Bots */}
              {isHost && (
                <div className="pt-2 border-t border-slate-700/60 flex flex-col gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Host Tools
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => networkClient.addBot()}
                      className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-emerald-400 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Bot className="w-4 h-4" /> + Add Bot
                    </button>
                    <button
                      onClick={() => networkClient.removeBot()}
                      className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-red-400 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      - Remove
                    </button>
                  </div>

                  <button
                    onClick={() => setShowSettings(true)}
                    className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-xs font-bold text-amber-300 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    ⚙️ Parameters & Rules
                  </button>
                </div>
              )}

              {/* Wardrobe Button inside Room */}
              <button
                onClick={() => setShowCosmetics(true)}
                className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-amber-300 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5 text-amber-400" /> Wardrobe & Skins
              </button>
            </div>

            {/* Middle & Right: Player Grid */}
            <div className="md:col-span-2 bg-slate-800/70 border border-slate-700/80 p-5 rounded-2xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-amber-400" />
                    <h3 className="font-bold text-base text-white">
                      Connected Players ({totalPlayers}/{config.maxPlayers})
                    </h3>
                  </div>
                  {totalPlayers < 2 && (
                    <span className="text-xs text-amber-300/80 font-semibold">
                      Need at least 2 players (or bots) to start
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-72 overflow-y-auto pr-1">
                  {playerList.map(p => (
                    <div
                      key={p.id}
                      className="bg-slate-900/90 border border-slate-700/70 rounded-xl p-3 flex flex-col items-center text-center gap-2 relative shadow-md"
                    >
                      {p.isHost && (
                        <span className="absolute top-2 left-2 bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-black px-1.5 py-0.5 rounded">
                          HOST
                        </span>
                      )}
                      {p.isBot && (
                        <span className="absolute top-2 right-2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[9px] font-black px-1.5 py-0.5 rounded">
                          BOT
                        </span>
                      )}

                      <img
                        src={p.avatar}
                        alt={p.name}
                        className="w-12 h-12 rounded-full border-2 bg-slate-800 mt-2"
                        style={{ borderColor: p.color }}
                      />

                      <div className="w-full">
                        <div className="font-bold text-xs truncate text-white">{p.name}</div>
                        <div
                          className="text-[10px] font-bold uppercase mt-0.5"
                          style={{ color: p.color }}
                        >
                          {p.team !== 'NONE' ? `${p.team} TEAM` : 'READY'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Start Button */}
              <div className="mt-6">
                {isHost ? (
                  <button
                    onClick={onStartGame}
                    disabled={totalPlayers < 2}
                    className={`w-full py-4 px-6 rounded-2xl font-black font-display text-lg tracking-widest transition-all flex items-center justify-center gap-2 ${
                      totalPlayers >= 2
                        ? 'bg-gradient-to-r from-amber-500 to-red-600 hover:from-amber-400 hover:to-red-500 text-slate-950 shadow-xl hover:shadow-amber-500/30 cursor-pointer animate-pulse-glow'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                    }`}
                  >
                    <Play className="w-5 h-5 fill-current" /> START HA BA!
                  </button>
                ) : (
                  <div className="text-center py-3 bg-slate-900 rounded-xl border border-slate-700 text-sm font-bold text-amber-300/90 animate-pulse">
                    Waiting for host to start the match...
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Game Settings Modal */}
        <GameSettingsModal
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          config={config}
          isHost={isHost}
        />

        {/* Cosmetics Modal */}
        <CosmeticsModal
          isOpen={showCosmetics}
          onClose={() => setShowCosmetics(false)}
          currentHat={equippedHat}
          currentBallSkin={equippedBallSkin}
          onSave={(hat, skin) => {
            setEquippedHat(hat);
            setEquippedBallSkin(skin);
          }}
        />
      </div>
    </div>
  );
};

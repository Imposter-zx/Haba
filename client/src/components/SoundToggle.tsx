import React, { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { soundManager } from '../services/audio/SoundManager';

export const SoundToggle: React.FC = () => {
  const [isMuted, setIsMuted] = useState(soundManager.getIsMuted());

  const handleToggle = () => {
    const next = soundManager.toggleMute();
    setIsMuted(next);
  };

  return (
    <button
      onClick={handleToggle}
      className="p-2.5 rounded-full bg-slate-800/80 hover:bg-slate-700/90 text-amber-300 border border-amber-500/30 transition-all backdrop-blur-md shadow-lg"
      title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
    >
      {isMuted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5" />}
    </button>
  );
};

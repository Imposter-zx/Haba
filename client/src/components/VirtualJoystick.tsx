import React, { useRef, useState, useEffect } from 'react';
import { Vector2 } from '@haba/shared';
import { Flame, Zap, MessageSquare } from 'lucide-react';

interface VirtualJoystickProps {
  onMove: (movement: Vector2) => void;
  onThrow: () => void;
  onDash: () => void;
  onOpenEmotes: () => void;
  stamina: number; // 0 to 100
  canDash: boolean;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  onMove,
  onThrow,
  onDash,
  onOpenEmotes,
  stamina,
  canDash
}) => {
  const joystickBaseRef = useRef<HTMLDivElement>(null);
  const [knobPos, setKnobPos] = useState<Vector2>({ x: 0, y: 0 });
  const [touching, setTouching] = useState<boolean>(false);
  const touchIdRef = useRef<number | null>(null);

  const maxRadius = 45;

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    touchIdRef.current = touch.identifier;
    setTouching(true);
    updateJoystick(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === touchIdRef.current) {
        updateJoystick(touch.clientX, touch.clientY);
        break;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === touchIdRef.current) {
        touchIdRef.current = null;
        setTouching(false);
        setKnobPos({ x: 0, y: 0 });
        onMove({ x: 0, y: 0 });
        break;
      }
    }
  };

  const updateJoystick = (clientX: number, clientY: number) => {
    if (!joystickBaseRef.current) return;
    const rect = joystickBaseRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    let normX = 0;
    let normY = 0;

    if (dist > 0) {
      const clampedDist = Math.min(dist, maxRadius);
      const angle = Math.atan2(dy, dx);
      normX = (Math.cos(angle) * clampedDist) / maxRadius;
      normY = (Math.sin(angle) * clampedDist) / maxRadius;
      setKnobPos({ x: Math.cos(angle) * clampedDist, y: Math.sin(angle) * clampedDist });
    } else {
      setKnobPos({ x: 0, y: 0 });
    }

    onMove({ x: normX, y: normY });
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-30 font-game select-none">
      {/* 1. Left Analog Stick */}
      <div className="absolute bottom-8 left-8 pointer-events-auto">
        <div
          ref={joystickBaseRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          className={`w-32 h-32 rounded-full border-2 transition-colors flex items-center justify-center backdrop-blur-md shadow-2xl ${
            touching
              ? 'bg-slate-900/80 border-amber-400'
              : 'bg-slate-900/50 border-amber-500/30'
          }`}
          style={{ touchAction: 'none' }}
        >
          {/* Knob */}
          <div
            className="w-14 h-14 rounded-full bg-gradient-to-tr from-amber-500 to-red-500 border-2 border-white/80 shadow-lg"
            style={{
              transform: `translate(${knobPos.x}px, ${knobPos.y}px)`
            }}
          />
        </div>
      </div>

      {/* 2. Right Action Buttons */}
      <div className="absolute bottom-8 right-8 pointer-events-auto flex flex-col items-end gap-3">
        {/* Emote Button */}
        <button
          onTouchStart={e => { e.preventDefault(); onOpenEmotes(); }}
          onClick={onOpenEmotes}
          className="p-3 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-amber-500/40 text-amber-300 backdrop-blur-md shadow-lg active:scale-95 transition-transform"
          title="Emotes"
        >
          <MessageSquare className="w-6 h-6" />
        </button>

        <div className="flex items-center gap-3">
          {/* Dash Button with Stamina Ring */}
          <div className="relative">
            <button
              onTouchStart={e => { e.preventDefault(); onDash(); }}
              onClick={onDash}
              disabled={!canDash || stamina < 35}
              className={`w-16 h-16 rounded-full flex flex-col items-center justify-center font-bold text-xs shadow-xl active:scale-95 transition-all border-2 ${
                canDash && stamina >= 35
                  ? 'bg-gradient-to-tr from-yellow-500 to-amber-600 border-amber-300 text-slate-950 cursor-pointer animate-pulse'
                  : 'bg-slate-800/80 border-slate-700 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Zap className="w-6 h-6 fill-current" />
              <span className="text-[10px] font-black uppercase">DASH</span>
            </button>

            {/* Stamina Mini Progress Bar */}
            <div className="absolute -bottom-2 left-0 right-0 h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
              <div
                className="h-full bg-amber-400 transition-all duration-150"
                style={{ width: `${stamina}%` }}
              />
            </div>
          </div>

          {/* Primary Throw Button */}
          <button
            onTouchStart={e => { e.preventDefault(); onThrow(); }}
            onClick={onThrow}
            className="w-20 h-20 rounded-full bg-gradient-to-tr from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 border-3 border-white text-white font-display font-black text-sm tracking-wider flex flex-col items-center justify-center shadow-[0_0_25px_rgba(230,57,70,0.6)] active:scale-90 transition-transform cursor-pointer"
          >
            <Flame className="w-7 h-7 animate-bounce" />
            <span className="text-[11px] font-black tracking-widest uppercase">THROW</span>
          </button>
        </div>
      </div>
    </div>
  );
};

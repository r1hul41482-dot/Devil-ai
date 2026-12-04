import React from 'react';
import { Mic } from 'lucide-react';
import type { OrbStyle } from '../types/ruqaiya';

interface RuqaiyaOrbProps {
  styleName: OrbStyle;
  mode?: 'idle' | 'listening' | 'speaking';
  size?: 'sm' | 'md' | 'lg';
  reduceMotion?: boolean;
  onClick?: () => void;
  label?: string;
}

const ORB_PALETTES: Record<
  OrbStyle,
  {
    idle: string;
    listening: string;
    speaking: string;
    ring: string;
  }
> = {
  'Neon ring': {
    idle: 'from-violet-600/35 via-indigo-950 to-fuchsia-600/30',
    listening: 'from-cyan-400/50 via-sky-900 to-violet-500/50',
    speaking: 'from-amber-400/50 via-violet-800 to-pink-500/50',
    ring: 'border-violet-400/70 shadow-[0_0_40px_rgba(139,92,246,0.45)]',
  },
  Classic: {
    idle: 'from-slate-700 via-slate-900 to-slate-800',
    listening: 'from-cyan-600 via-slate-900 to-sky-700',
    speaking: 'from-indigo-500 via-slate-900 to-violet-600',
    ring: 'border-slate-400/40 shadow-[0_0_24px_rgba(148,163,184,0.25)]',
  },
  Galaxy: {
    idle: 'from-indigo-900 via-purple-950 to-fuchsia-900',
    listening: 'from-cyan-500 via-indigo-950 to-purple-600',
    speaking: 'from-fuchsia-500 via-violet-950 to-amber-500',
    ring: 'border-fuchsia-400/60 shadow-[0_0_44px_rgba(192,38,211,0.4)]',
  },
  Solar: {
    idle: 'from-amber-500/40 via-orange-950 to-yellow-600/30',
    listening: 'from-amber-400/60 via-orange-900 to-cyan-400/40',
    speaking: 'from-yellow-400/65 via-red-900 to-amber-500/60',
    ring: 'border-amber-400/70 shadow-[0_0_38px_rgba(245,158,11,0.45)]',
  },
  Crystal: {
    idle: 'from-sky-200/20 via-slate-900 to-indigo-300/20',
    listening: 'from-cyan-300/45 via-sky-950 to-white/25',
    speaking: 'from-violet-300/45 via-indigo-950 to-cyan-200/30',
    ring: 'border-sky-200/60 shadow-[0_0_32px_rgba(186,230,253,0.35)]',
  },
  Ocean: {
    idle: 'from-teal-600/40 via-cyan-950 to-blue-900/50',
    listening: 'from-cyan-400/60 via-teal-900 to-emerald-400/40',
    speaking: 'from-blue-400/60 via-cyan-900 to-teal-300/50',
    ring: 'border-cyan-400/65 shadow-[0_0_36px_rgba(6,182,212,0.45)]',
  },
  Lava: {
    idle: 'from-rose-700/45 via-stone-950 to-orange-700/45',
    listening: 'from-orange-500/65 via-red-950 to-amber-400/45',
    speaking: 'from-red-500/70 via-rose-950 to-yellow-500/55',
    ring: 'border-orange-500/70 shadow-[0_0_40px_rgba(249,115,22,0.45)]',
  },
  Aurora: {
    idle: 'from-emerald-500/35 via-slate-950 to-violet-600/35',
    listening: 'from-emerald-400/55 via-teal-950 to-cyan-400/55',
    speaking: 'from-green-400/55 via-indigo-950 to-purple-500/55',
    ring: 'border-emerald-400/60 shadow-[0_0_38px_rgba(16,185,129,0.4)]',
  },
  Plasma: {
    idle: 'from-purple-600/45 via-zinc-950 to-pink-600/45',
    listening: 'from-cyan-400/60 via-purple-950 to-fuchsia-500/60',
    speaking: 'from-pink-500/65 via-indigo-950 to-amber-400/55',
    ring: 'border-pink-400/65 shadow-[0_0_42px_rgba(236,72,153,0.45)]',
  },
  Glass: {
    idle: 'from-white/15 via-slate-900/70 to-white/5',
    listening: 'from-cyan-300/25 via-slate-900/75 to-white/15',
    speaking: 'from-violet-300/25 via-slate-900/75 to-amber-200/15',
    ring: 'border-white/35 shadow-[0_8px_32px_rgba(255,255,255,0.12)] backdrop-blur-xl',
  },
  Pulse: {
    idle: 'from-violet-500/40 via-slate-950 to-indigo-600/40',
    listening: 'from-cyan-400/60 via-slate-950 to-blue-500/60',
    speaking: 'from-amber-400/60 via-slate-950 to-violet-500/60',
    ring: 'border-indigo-400/70 shadow-[0_0_36px_rgba(99,102,241,0.5)]',
  },
  Minimal: {
    idle: 'from-zinc-800 via-zinc-950 to-zinc-900',
    listening: 'from-cyan-900/60 via-zinc-950 to-zinc-900',
    speaking: 'from-violet-900/60 via-zinc-950 to-zinc-900',
    ring: 'border-white/15 shadow-none',
  },
  Archer: {
    idle: 'from-emerald-700/30 via-slate-950 to-amber-700/25',
    listening: 'from-cyan-500/45 via-slate-950 to-emerald-500/45',
    speaking: 'from-amber-500/50 via-slate-950 to-emerald-500/45',
    ring: 'border-emerald-300/50 shadow-[0_0_30px_rgba(52,211,153,0.3)]',
  },
};

export const RuqaiyaOrb: React.FC<RuqaiyaOrbProps> = ({
  styleName,
  mode = 'idle',
  size = 'md',
  reduceMotion = false,
  onClick,
  label = 'Tap to Talk',
}) => {
  const palette = ORB_PALETTES[styleName] || ORB_PALETTES['Neon ring'];
  const bgClass =
    mode === 'listening'
      ? palette.listening
      : mode === 'speaking'
      ? palette.speaking
      : palette.idle;

  const sizeClasses =
    size === 'sm'
      ? 'w-14 h-14'
      : size === 'lg'
      ? 'w-44 h-44 sm:w-52 sm:h-52'
      : 'w-28 h-28 sm:w-32 sm:h-32';

  const activeAnim =
    reduceMotion || mode === 'idle' ? '' : 'animate-orb-pulse';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`group relative flex items-center justify-center rounded-full border-2 bg-gradient-to-br transition-transform duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400 ${sizeClasses} ${bgClass} ${palette.ring} ${activeAnim}`}
    >
      {/* Inner spinning concentric aura */}
      {!reduceMotion && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-1.5 rounded-full border border-dashed border-white/20 ${
            mode !== 'idle' ? 'animate-orb-spin' : ''
          }`}
        />
      )}

      {mode === 'idle' ? (
        <div className="relative z-10 flex flex-col items-center gap-1 text-center">
          <Mic className={size === 'lg' ? 'h-9 w-9 text-white' : 'h-6 w-6 text-white'} />
          {size !== 'sm' && (
            <span className="text-[11px] font-medium tracking-wide text-white/90 whitespace-nowrap">
              {label}
            </span>
          )}
        </div>
      ) : (
        <div className="relative z-10 flex items-center gap-1.5" aria-hidden="true">
          {[0.45, 0.9, 1, 0.75, 0.5].map((scale, idx) => (
            <span
              key={idx}
              style={{
                height: size === 'lg' ? `${Math.round(scale * 44)}px` : `${Math.round(scale * 26)}px`,
                animation: reduceMotion
                  ? 'none'
                  : `voiceWave ${0.55 + idx * 0.12}s ease-in-out infinite`,
              }}
              className={`w-1.5 rounded-full ${
                mode === 'listening' ? 'bg-cyan-300' : 'bg-amber-300'
              }`}
            />
          ))}
        </div>
      )}
    </button>
  );
};

export const GoogleFourColorMicIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"
    />
    <path fill="#34A853" d="M11 18.92h2V22h-2z" />
    <path
      fill="#FBBC05"
      d="M7.05 16.87C5.8 15.63 5 13.92 5 12h2c0 1.38.56 2.63 1.47 3.54l-1.42 1.33z"
    />
    <path
      fill="#EA4335"
      d="M12 17c-1.38 0-2.63-.56-3.54-1.47l-1.41 1.41C8.32 18.21 10.07 19 12 19c3.87 0 7-3.13 7-7h-2c0 2.76-2.24 5-5 5z"
    />
  </svg>
);

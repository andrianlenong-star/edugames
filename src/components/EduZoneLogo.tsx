import React from 'react';

interface Props {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export const EduZoneLogo: React.FC<Props> = ({ size = 'md', showText = true }) => {
  const iconDimensions = {
    sm: 'w-8 h-8',
    md: 'w-11 h-11',
    lg: 'w-16 h-16',
  }[size];

  const titleSizes = {
    sm: 'text-lg',
    md: 'text-2xl',
    lg: 'text-4xl',
  }[size];

  const subSizes = {
    sm: 'text-[9px]',
    md: 'text-[11px]',
    lg: 'text-xs',
  }[size];

  return (
    <div className="flex items-center gap-3 select-none">
      {/* EduZone Brand Logo */}
      <div className={`relative ${iconDimensions} shrink-0 group`}>
        {/* Ambient glow */}
        <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-500 via-fuchsia-500 to-amber-400 rounded-2xl blur-sm opacity-60 group-hover:opacity-100 transition-opacity duration-300" />
        <img
          src="/assets/aistudio/Logo_EduZone_6696d678.png"
          alt="Logo EduZone"
          className="relative w-full h-full rounded-2xl object-cover shadow-xl ring-1 ring-white/15"
        />
      </div>

      {/* Brand Typography */}
      {showText && (
        <div className="flex flex-col">
          <div className="flex items-center leading-none">
            <span className={`font-fun font-black tracking-tight ${titleSizes}`}>
              <span className="text-white">Edu</span>
              <span className="bg-gradient-to-r from-amber-400 via-rose-400 to-cyan-300 bg-clip-text text-transparent drop-shadow-sm">Zone</span>
            </span>
            <span className="hidden sm:inline-block text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-300 border border-emerald-500/30 ml-2">
              Interactive
            </span>
          </div>
          <span className={`text-slate-400 font-bold tracking-wide mt-0.5 ${subSizes}`}>
            Game Edukasi & Bank Soal
          </span>
        </div>
      )}
    </div>
  );
};

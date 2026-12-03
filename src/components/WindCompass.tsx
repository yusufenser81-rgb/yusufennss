import React from 'react';
import { Navigation } from 'lucide-react';
import { WindState } from '../game/types';

interface WindCompassProps {
  wind: WindState;
}

export const WindCompass: React.FC<WindCompassProps> = ({ wind }) => {
  // angleDeg: 0 = away (-Z, top of compass), 90 = right (+X), 180 = toward archer (+Z, bottom), 270 = left (-X)
  // Lucide Navigation icon points top-right (45deg) by default, so subtract 45deg
  const rotation = wind.angleDeg - 45;

  return (
    <div className="flex items-center gap-2.5 bg-stone-950/75 border border-white/12 rounded-xl px-3 py-1.5 text-stone-100 shadow-lg">
      <div className="relative w-8 h-8 rounded-full bg-stone-900 border border-white/15 flex items-center justify-center shrink-0">
        <Navigation
          className="w-4 h-4 text-amber-400 transition-transform duration-300"
          style={{ transform: `rotate(${rotation}deg)` }}
          fill="currentColor"
        />
      </div>
      <div className="min-w-0 leading-tight">
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono-num text-sm font-bold text-amber-300">
            {wind.speedKmh.toFixed(1)}
          </span>
          <span className="text-[11px] text-stone-300">km/sa</span>
          <span className="text-stone-500">·</span>
          <span className="text-[11px] font-medium text-stone-200 truncate">
            {wind.strengthLabel}
          </span>
        </div>
        <div className="text-[11px] text-stone-400 truncate">
          {wind.label}
        </div>
      </div>
    </div>
  );
};

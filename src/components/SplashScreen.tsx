import React, { useEffect, useState } from 'react';

interface SplashScreenProps {
  onDone: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDone }) => {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 950);
    const doneTimer = window.setTimeout(onDone, 1300);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      className={`absolute inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-[#021D4F] via-[#02133B] to-[#020B24] px-6 transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="w-36 h-36 rounded-3xl overflow-hidden shadow-2xl border border-amber-400/35 bg-[#02133B]">
        <img
          src="/icons/icon-512x512.png"
          alt="Wind Archer: Archery Battle"
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="mt-6 text-center">
        <h1 className="font-display text-4xl font-extrabold tracking-wider text-white leading-none">
          WIND ARCHER
        </h1>
        <p className="font-display text-lg font-semibold tracking-[0.22em] text-amber-400 mt-1">
          ARCHERY BATTLE
        </p>
      </div>
    </div>
  );
};

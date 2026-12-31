import React, { useEffect } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  useEffect(() => {
    const timer = window.setTimeout(onFinish, 1000);
    return () => window.clearTimeout(timer);
  }, [onFinish]);

  return (
    <div
      className="fixed inset-0 z-[100] bg-[#0A0A0A] flex flex-col items-center justify-between py-14 px-6 select-none"
      aria-label="Cargando IdeaSearch"
    >
      <div />

      <div className="flex flex-col items-center text-center">
        <img
          src="/logo-lg.webp"
          alt="IdeaSearch"
          className="w-28 h-28 rounded-[26px] object-cover mb-5 shadow-[0_12px_45px_rgba(212,175,55,0.28)]"
        />
        <h1 className="font-display text-4xl font-bold tracking-tight text-gold-gradient">
          IdeaSearch
        </h1>
        <p className="text-sm text-white/70 mt-2">
          Busca ideas, guarda tu inspiración
        </p>

        {/* Golden loading dots */}
        <div className="flex items-center gap-2 mt-7" aria-hidden="true">
          <span className="w-2 h-2 rounded-full bg-[#D4AF37] gold-dot" />
          <span
            className="w-2 h-2 rounded-full bg-[#D4AF37] gold-dot"
            style={{ animationDelay: '0.2s' }}
          />
          <span
            className="w-2 h-2 rounded-full bg-[#D4AF37] gold-dot"
            style={{ animationDelay: '0.4s' }}
          />
        </div>
      </div>

      <p className="text-xs tracking-wide text-[#D4AF37]/80">
        Bata • Guinea Ecuatorial
      </p>
    </div>
  );
};

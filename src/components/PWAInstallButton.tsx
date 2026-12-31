import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { useIdeas } from '../contexts/IdeasContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'banner' | 'profile';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { canShowInstallBanner } = useIdeas();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (isInstalled || dismissed) return null;
  if (!isInstallable && !isIOS) return null;
  // Banner appears ONLY after 20s in feed or after first save
  if (variant === 'banner' && !canShowInstallBanner) return null;

  const handleClick = async () => {
    if (isInstallable) await install();
    else if (isIOS) setShowIOSGuide(true);
  };

  return (
    <>
      {variant === 'banner' ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#1A1A1A] border border-[#D4AF37]/35 px-3.5 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo-sm.webp"
              alt="IdeaSearch"
              width={40}
              height={40}
              className="w-10 h-10 rounded-xl shrink-0 object-cover"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                Instalar IdeaSearch
              </p>
              <p className="text-xs text-[#A3A3A3] truncate">
                Acceso rápido y sin conexión
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleClick}
              className="bg-gold-gradient text-[#0A0A0A] text-xs font-semibold px-3.5 py-2 rounded-xl whitespace-nowrap active:scale-[0.98] transition-transform min-h-[38px]"
            >
              Instalar
            </button>
            <button
              onClick={() => setDismissed(true)}
              aria-label="Cerrar aviso"
              className="w-8 h-8 rounded-full flex items-center justify-center text-white/50 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={handleClick}
          className={
            variant === 'profile'
              ? 'w-full flex items-center justify-center gap-2 bg-gold-gradient text-[#0A0A0A] font-semibold text-sm py-3 px-4 rounded-2xl active:scale-[0.98] transition-transform min-h-[46px]'
              : 'flex items-center gap-1.5 bg-gold-gradient text-[#0A0A0A] text-xs font-semibold px-3 py-2 rounded-full whitespace-nowrap shrink-0 min-h-[36px]'
          }
        >
          <Download className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">Instalar IdeaSearch</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#1A1A1A] border border-white/10 p-6 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-[#D4AF37]">
                Instalar en iPhone / iPad
              </h3>
              <button
                onClick={() => setShowIOSGuide(false)}
                aria-label="Cerrar"
                className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center text-white/70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm text-white/80 leading-relaxed">
              <p className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#D4AF37]/20 text-[#D4AF37] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Toca <strong className="text-white inline-flex items-center gap-1">Compartir <Share className="w-3.5 h-3.5 text-[#D4AF37]" /></strong> en Safari.
                </span>
              </p>
              <p className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#D4AF37]/20 text-[#D4AF37] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  Pulsa <strong className="text-white">Añadir a pantalla de inicio</strong>.
                </span>
              </p>
            </div>
            <button
              onClick={() => setShowIOSGuide(false)}
              className="mt-6 w-full py-3 rounded-2xl bg-white/10 text-sm font-medium text-white"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};

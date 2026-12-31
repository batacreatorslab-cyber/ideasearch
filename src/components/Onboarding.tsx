import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface OnboardingProps {
  onComplete: () => void;
  onGoToLogin: () => void;
}

const SLIDES = [
  {
    key: 'descubre',
    image: '/onboarding/descubre.webp',
    title: 'Descubre ideas de Bata y África',
    body: 'Moda, trenzas, comida, decoración y negocios cerca de ti.',
    cta: 'Siguiente',
  },
  {
    key: 'guarda',
    image: '/onboarding/guarda.webp',
    title: 'Guarda en tus tableros',
    body: 'Crea tableros para tu boda, tu casa, tu negocio o tu próximo peinado.',
    cta: 'Siguiente',
  },
  {
    key: 'publica',
    image: '/onboarding/publica.webp',
    title: 'Publica y sigue a creadores',
    body: 'Comparte tus ideas y sigue a peluquerías, boutiques y creadores de Guinea Ecuatorial.',
    cta: 'Empezar',
  },
];

export const Onboarding: React.FC<OnboardingProps> = ({
  onComplete,
  onGoToLogin,
}) => {
  const [step, setStep] = useState(0);
  const slide = SLIDES[step];
  const isLast = step === SLIDES.length - 1;

  const handleNext = () => {
    if (isLast) {
      onComplete();
    } else {
      setStep((s) => s + 1);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] bg-[#0A0A0A] flex flex-col justify-between overflow-hidden">
      {/* Background editorial image with rich bottom scrim */}
      <img
        src={slide.image}
        alt={slide.title}
        className="absolute inset-0 w-full h-[72%] object-cover object-top transition-opacity duration-300"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/80 via-[45%] to-black/25"
      />

      {/* Skip button top right */}
      <div className="relative z-10 flex justify-end px-5 pt-6 pt-safe">
        <button
          onClick={onComplete}
          className="text-xs font-semibold text-white/85 hover:text-[#D4AF37] px-3.5 py-2 rounded-full bg-black/45 backdrop-blur-md transition-colors"
        >
          Saltar
        </button>
      </div>

      {/* Bottom copy + controls */}
      <div className="relative z-10 px-6 pb-10 pb-safe max-w-md mx-auto w-full text-center">
        <img
          src="/logo-lg.webp"
          alt="IdeaSearch"
          className="w-16 h-16 rounded-2xl mx-auto mb-4 object-cover border border-[#D4AF37]/40"
        />

        <h1 className="font-display text-3xl sm:text-[34px] font-bold text-white leading-tight mb-3 text-balance">
          {slide.title}
        </h1>
        <p className="text-sm text-white/75 leading-relaxed mb-7 max-w-xs mx-auto">
          {slide.body}
        </p>

        <button
          onClick={handleNext}
          className="w-full h-13 rounded-2xl bg-gold-gradient text-[#0A0A0A] font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_8px_28px_rgba(212,175,55,0.28)] active:scale-[0.98] transition-transform"
        >
          <span>{slide.cta}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        {isLast && (
          <button
            onClick={onGoToLogin}
            className="mt-4 text-xs font-medium text-white/80 underline underline-offset-4 hover:text-[#D4AF37]"
          >
            Ya tengo cuenta
          </button>
        )}

        {/* Golden pagination dots */}
        <div className="flex items-center justify-center gap-2 mt-6">
          {SLIDES.map((s, idx) => (
            <button
              key={s.key}
              aria-label={`Ir al paso ${idx + 1}`}
              onClick={() => setStep(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx === step ? 'w-7 bg-[#D4AF37]' : 'w-1.5 bg-white/25'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

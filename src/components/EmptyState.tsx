import React from 'react';
import { Bell, Bookmark, Compass, MessageCircle, Search, Users, WifiOff } from 'lucide-react';
import { Link } from 'react-router-dom';

type EmptyVariant =
  | 'saved'
  | 'search'
  | 'comments'
  | 'notifications'
  | 'followers'
  | 'offline';

interface EmptyStateProps {
  variant: EmptyVariant;
  title?: string;
  description?: string;
  ctaLabel?: string;
  ctaTo?: string;
  onCtaClick?: () => void;
}

const DEFAULTS: Record<
  EmptyVariant,
  { title: string; description: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  saved: {
    title: 'Aún no has guardado ideas',
    description: 'Explora y guarda las ideas que más te gusten para verlas aquí.',
    Icon: Bookmark,
  },
  search: {
    title: 'Sin resultados',
    description: 'Prueba con otras palabras como pagne, trenzas, decoración o Bata.',
    Icon: Search,
  },
  comments: {
    title: 'Aún no hay comentarios',
    description: 'Sé la primera persona en compartir tu opinión sobre esta idea.',
    Icon: MessageCircle,
  },
  notifications: {
    title: 'Sin notificaciones nuevas',
    description: 'Cuando alguien guarde, comente o te siga, aparecerá aquí.',
    Icon: Bell,
  },
  followers: {
    title: 'Aún sin seguidores',
    description: 'Publica ideas de calidad para conectar con la comunidad.',
    Icon: Users,
  },
  offline: {
    title: 'Sin conexión',
    description: 'Sin conexión, viendo ideas guardadas.',
    Icon: WifiOff,
  },
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  variant,
  title,
  description,
  ctaLabel,
  ctaTo,
  onCtaClick,
}) => {
  const def = DEFAULTS[variant];
  const Icon = def.Icon;

  return (
    <div className="rounded-3xl border border-dashed border-[#D4AF37]/25 bg-[#111111] py-12 px-6 text-center max-w-md mx-auto">
      <div className="w-20 h-20 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/[0.06] flex items-center justify-center mx-auto mb-5 relative">
        <Icon className="w-8 h-8 text-[#D4AF37]" />
        <span
          aria-hidden="true"
          className="absolute -top-1 right-2 w-1.5 h-1.5 rounded-full bg-[#D4AF37]/70"
        />
        <span
          aria-hidden="true"
          className="absolute bottom-2 -left-1 w-1 h-1 rounded-full bg-[#D4AF37]/50"
        />
      </div>
      <h3 className="font-heading text-lg font-semibold text-white mb-2">
        {title || def.title}
      </h3>
      <p className="text-sm text-[#A3A3A3] leading-relaxed mb-6 max-w-xs mx-auto">
        {description || def.description}
      </p>

      {ctaLabel && ctaTo && (
        <Link
          to={ctaTo}
          className="inline-flex items-center justify-center gap-2 bg-gold-gradient text-[#0A0A0A] text-sm font-semibold px-6 py-3 rounded-2xl active:scale-[0.98] transition-transform"
        >
          <Compass className="w-4 h-4" />
          <span>{ctaLabel}</span>
        </Link>
      )}
      {ctaLabel && !ctaTo && onCtaClick && (
        <button
          onClick={onCtaClick}
          className="inline-flex items-center justify-center gap-2 bg-gold-gradient text-[#0A0A0A] text-sm font-semibold px-6 py-3 rounded-2xl active:scale-[0.98] transition-transform"
        >
          <span>{ctaLabel}</span>
        </button>
      )}
    </div>
  );
};

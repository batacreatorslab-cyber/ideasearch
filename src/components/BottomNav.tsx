import React from 'react';
import { Bookmark, Home, Plus, Search, User } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';

export const BottomNav: React.FC = () => {
  const { t } = useLanguage();

  return (
    <nav
      aria-label="Navegación principal"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0A0A0A]/92 backdrop-blur-md border-t border-white/10 pb-safe"
    >
      <div className="grid grid-cols-5 items-center h-16 max-w-lg mx-auto px-1">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center min-h-[48px] transition-colors ${
              isActive ? 'text-[#D4AF37]' : 'text-white/60 hover:text-white'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Home className="w-5 h-5" strokeWidth={isActive ? 2.4 : 1.8} />
              <span className="text-[11px] font-medium mt-1 leading-none whitespace-nowrap">
                {t('nav.home')}
              </span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/buscar"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center min-h-[48px] transition-colors ${
              isActive ? 'text-[#D4AF37]' : 'text-white/60 hover:text-white'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Search className="w-5 h-5" strokeWidth={isActive ? 2.4 : 1.8} />
              <span className="text-[11px] font-medium mt-1 leading-none whitespace-nowrap">
                {t('nav.search')}
              </span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/crear"
          aria-label={t('nav.create')}
          className="flex flex-col items-center justify-center -mt-4"
        >
          <span className="w-12 h-12 rounded-full bg-gold-gradient text-[#0A0A0A] flex items-center justify-center shadow-[0_6px_22px_rgba(212,175,55,0.35)] active:scale-95 transition-transform">
            <Plus className="w-6 h-6" strokeWidth={2.5} />
          </span>
        </NavLink>

        <NavLink
          to="/guardados"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center min-h-[48px] transition-colors ${
              isActive ? 'text-[#D4AF37]' : 'text-white/60 hover:text-white'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Bookmark
                className="w-5 h-5"
                strokeWidth={isActive ? 2.4 : 1.8}
                fill={isActive ? 'currentColor' : 'none'}
              />
              <span className="text-[11px] font-medium mt-1 leading-none whitespace-nowrap">
                {t('nav.saved')}
              </span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/perfil"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center min-h-[48px] transition-colors ${
              isActive ? 'text-[#D4AF37]' : 'text-white/60 hover:text-white'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <User className="w-5 h-5" strokeWidth={isActive ? 2.4 : 1.8} />
              <span className="text-[11px] font-medium mt-1 leading-none whitespace-nowrap">
                {t('nav.profile')}
              </span>
            </>
          )}
        </NavLink>
      </div>
    </nav>
  );
};

import React, { useState } from 'react';
import { Bell, Globe, Shield } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useIdeas } from '../contexts/IdeasContext';
import { LANGUAGE_OPTIONS, useLanguage } from '../contexts/LanguageContext';

export const TopHeader: React.FC = () => {
  const { isAdmin } = useAuth();
  const { unreadCount } = useIdeas();
  const { lang, setLang, t } = useLanguage();
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-[#0A0A0A]/94 backdrop-blur-md border-b border-white/[0.06] pt-safe">
      <div className="max-w-7xl mx-auto px-3.5 md:px-6 h-14 flex items-center justify-between gap-2 md:gap-6">
        <Link
          to="/"
          className="flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded-lg"
        >
          <img
            src="/logo-sm.webp"
            alt="IdeaSearch"
            width={32}
            height={32}
            className="w-8 h-8 rounded-lg object-cover shrink-0"
          />
          <span className="font-display text-lg font-bold tracking-tight text-gold-gradient">
            IdeaSearch
          </span>
        </Link>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `whitespace-nowrap shrink-0 transition-colors ${
                isActive ? 'text-[#D4AF37]' : 'text-white/70 hover:text-white'
              }`
            }
          >
            {t('nav.home')}
          </NavLink>
          <NavLink
            to="/buscar"
            className={({ isActive }) =>
              `whitespace-nowrap shrink-0 transition-colors ${
                isActive ? 'text-[#D4AF37]' : 'text-white/70 hover:text-white'
              }`
            }
          >
            {t('nav.search')}
          </NavLink>
          <NavLink
            to="/guardados"
            className={({ isActive }) =>
              `whitespace-nowrap shrink-0 transition-colors ${
                isActive ? 'text-[#D4AF37]' : 'text-white/70 hover:text-white'
              }`
            }
          >
            {t('nav.saved')}
          </NavLink>
          <NavLink
            to="/perfil"
            className={({ isActive }) =>
              `whitespace-nowrap shrink-0 transition-colors ${
                isActive ? 'text-[#D4AF37]' : 'text-white/70 hover:text-white'
              }`
            }
          >
            {t('nav.profile')}
          </NavLink>
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                  isActive ? 'text-[#D4AF37]' : 'text-white/70 hover:text-white'
                }`
              }
            >
              <Shield className="w-3.5 h-3.5" />
              <span>{t('nav.admin')}</span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
          {/* Desktop / Tablet inline pill switcher */}
          <div
            role="group"
            aria-label={t('profile.language')}
            className="hidden sm:flex items-center gap-0.5 rounded-full bg-[#161616] border border-[#D4AF37]/30 p-0.5"
          >
            <Globe className="w-3.5 h-3.5 text-[#D4AF37] ml-2 mr-0.5 shrink-0" />
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLang(opt.code)}
                className={`px-2 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                  lang === opt.code
                    ? 'bg-gold-gradient text-[#0A0A0A]'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                {opt.short}
              </button>
            ))}
          </div>

          {/* Mobile compact dropdown switcher */}
          <div className="relative sm:hidden">
            <button
              type="button"
              onClick={() => setLangMenuOpen((v) => !v)}
              aria-label={t('profile.language')}
              aria-expanded={langMenuOpen}
              className="h-9 px-2.5 rounded-full bg-[#161616] border border-[#D4AF37]/35 inline-flex items-center gap-1 text-[11px] font-semibold text-[#F5E09B]"
            >
              <Globe className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{lang.toUpperCase()}</span>
            </button>
            {langMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setLangMenuOpen(false)}
                />
                <div className="absolute right-0 mt-2 z-50 w-36 rounded-2xl bg-[#1A1A1A] border border-[#D4AF37]/30 p-1.5 shadow-2xl">
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        setLang(opt.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                        lang === opt.code
                          ? 'bg-gold-gradient text-[#0A0A0A] font-semibold'
                          : 'text-white/85 hover:bg-white/[0.06]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span className="text-[10px] opacity-80">{opt.short}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <Link
            to="/notificaciones"
            aria-label={t('nav.notifications')}
            className="relative w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center text-white/80 hover:text-[#D4AF37] hover:bg-white/[0.06] transition-colors"
          >
            <Bell className="w-5 h-5" strokeWidth={1.9} />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#D4AF37]" />
            )}
          </Link>
          <Link
            to="/crear"
            className="hidden md:inline-flex items-center justify-center bg-gold-gradient text-[#0A0A0A] text-xs font-semibold px-4 py-2 rounded-full whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity"
          >
            {t('nav.create')}
          </Link>
        </div>
      </div>
    </header>
  );
};

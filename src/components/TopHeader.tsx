import React from 'react';
import { Bell, Shield } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useIdeas } from '../contexts/IdeasContext';

export const TopHeader: React.FC = () => {
  const { isAdmin } = useAuth();
  const { unreadCount } = useIdeas();

  return (
    <header className="sticky top-0 z-30 bg-[#0A0A0A]/94 backdrop-blur-md border-b border-white/[0.06] pt-safe">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-14 flex items-center justify-between gap-4 md:gap-8">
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
            Inicio
          </NavLink>
          <NavLink
            to="/buscar"
            className={({ isActive }) =>
              `whitespace-nowrap shrink-0 transition-colors ${
                isActive ? 'text-[#D4AF37]' : 'text-white/70 hover:text-white'
              }`
            }
          >
            Buscar
          </NavLink>
          <NavLink
            to="/guardados"
            className={({ isActive }) =>
              `whitespace-nowrap shrink-0 transition-colors ${
                isActive ? 'text-[#D4AF37]' : 'text-white/70 hover:text-white'
              }`
            }
          >
            Guardados
          </NavLink>
          <NavLink
            to="/perfil"
            className={({ isActive }) =>
              `whitespace-nowrap shrink-0 transition-colors ${
                isActive ? 'text-[#D4AF37]' : 'text-white/70 hover:text-white'
              }`
            }
          >
            Perfil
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
              <span>Admin</span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/notificaciones"
            aria-label="Notificaciones"
            className="relative w-10 h-10 rounded-full flex items-center justify-center text-white/80 hover:text-[#D4AF37] hover:bg-white/[0.06] transition-colors"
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
            Crear idea
          </Link>
        </div>
      </div>
    </header>
  );
};

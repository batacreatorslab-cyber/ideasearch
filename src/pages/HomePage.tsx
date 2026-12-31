import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { IdeaCard } from '../components/IdeaCard';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useIdeas } from '../contexts/IdeasContext';
import { CATEGORY_META } from '../types';
import { matchesSearch } from '../utils/search';

export const HomePage: React.FC = () => {
  const { ideas, loadingIdeas } = useIdeas();
  const [selectedCategory, setSelectedCategory] = useState<string>('Para ti');
  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'popular'>('featured');
  const [showFilters, setShowFilters] = useState(false);
  const navigate = useNavigate();

  const filteredIdeas = useMemo(() => {
    const base = ideas.filter((idea) => {
      const matchesCat =
        selectedCategory === 'Para ti' || idea.category === selectedCategory;
      return matchesCat && matchesSearch(idea, searchText);
    });
    if (sortBy === 'popular') {
      return [...base].sort((a, b) => (b.savesCount || 0) - (a.savesCount || 0));
    }
    return base;
  }, [ideas, selectedCategory, searchText, sortBy]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchText.trim()) {
      navigate(`/buscar?q=${encodeURIComponent(searchText.trim())}`);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-3.5 md:px-6 pt-3 pb-24 md:pb-12">
      {/* Search bar matching Lámina 01 */}
      <form onSubmit={handleSearchSubmit} className="relative mb-4">
        <Search
          className="w-4 h-4 text-[#D4AF37] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          strokeWidth={2.2}
        />
        <input
          type="search"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Busca ideas..."
          aria-label="Buscar ideas"
          className="w-full h-11 rounded-full bg-[#1A1A1A] border border-[#D4AF37]/25 pl-11 pr-20 text-sm text-white placeholder:text-[#A3A3A3] focus:outline-none focus:border-[#D4AF37] transition-colors"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {searchText && (
            <button
              type="button"
              onClick={() => setSearchText('')}
              aria-label="Limpiar búsqueda"
              className="w-8 h-8 rounded-full flex items-center justify-center text-white/60 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-label="Filtros"
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
              showFilters ? 'bg-[#D4AF37] text-[#0A0A0A]' : 'text-[#D4AF37] hover:bg-white/5'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </form>

      {showFilters && (
        <div className="flex items-center gap-2 mb-3.5 text-xs">
          <button
            onClick={() => setSortBy('featured')}
            className={`px-3.5 py-2 rounded-full font-semibold transition-colors ${
              sortBy === 'featured'
                ? 'bg-gold-gradient text-[#0A0A0A]'
                : 'bg-[#1A1A1A] text-white/70 border border-white/10'
            }`}
          >
            Destacadas
          </button>
          <button
            onClick={() => setSortBy('popular')}
            className={`px-3.5 py-2 rounded-full font-semibold transition-colors ${
              sortBy === 'popular'
                ? 'bg-gold-gradient text-[#0A0A0A]'
                : 'bg-[#1A1A1A] text-white/70 border border-white/10'
            }`}
          >
            Más guardadas
          </button>
        </div>
      )}

      {/* Circular photo categories matching Lámina 01 + Categorías sheet */}
      <div
        role="tablist"
        aria-label="Categorías circulares"
        className="flex items-start gap-3.5 overflow-x-auto no-scrollbar pb-3 mb-2 -mx-3.5 px-3.5 md:mx-0 md:px-0"
      >
        <button
          role="tab"
          aria-selected={selectedCategory === 'Para ti'}
          onClick={() => setSelectedCategory('Para ti')}
          className="flex flex-col items-center gap-1.5 shrink-0 w-16 group"
        >
          <span
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all border-2 ${
              selectedCategory === 'Para ti'
                ? 'bg-gold-gradient border-[#E8C766] text-[#0A0A0A] scale-[1.03]'
                : 'bg-[#1A1A1A] border-[#D4AF37]/30 text-[#D4AF37]'
            }`}
          >
            <Sparkles className="w-6 h-6" strokeWidth={2} />
          </span>
          <span
            className={`text-[11px] font-medium whitespace-nowrap ${
              selectedCategory === 'Para ti' ? 'text-[#D4AF37]' : 'text-white/75'
            }`}
          >
            Para ti
          </span>
        </button>

        {CATEGORY_META.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat.id)}
              className="flex flex-col items-center gap-1.5 shrink-0 w-16 group"
            >
              <span
                className={`w-14 h-14 rounded-full overflow-hidden border-2 transition-all ${
                  active
                    ? 'border-[#D4AF37] scale-[1.04]'
                    : 'border-white/15 group-hover:border-[#D4AF37]/60'
                }`}
              >
                <img
                  src={cat.image}
                  alt={cat.shortLabel}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </span>
              <span
                className={`text-[11px] font-medium text-center leading-tight line-clamp-1 max-w-[68px] ${
                  active ? 'text-[#D4AF37]' : 'text-white/75'
                }`}
              >
                {cat.shortLabel === 'Negocios de Bata' ? 'Negocios' : cat.shortLabel === 'Guinea Ecuatorial' ? 'Guinea Ec.' : cat.shortLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Delayed PWA install banner (20s or after first save) */}
      <div className="mb-4 empty:hidden">
        <PWAInstallButton variant="banner" />
      </div>

      {loadingIdeas && ideas.length === 0 ? (
        <div className="masonry-grid">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="masonry-item rounded-[20px] bg-[#1A1A1A] animate-pulse"
              style={{ height: idx % 2 === 0 ? 260 : 210 }}
            />
          ))}
        </div>
      ) : filteredIdeas.length === 0 ? (
        <div className="py-8">
          <EmptyState
            variant="search"
            ctaLabel="Ver todas las ideas"
            onCtaClick={() => {
              setSearchText('');
              setSelectedCategory('Para ti');
            }}
          />
        </div>
      ) : (
        <div className="masonry-grid">
          {filteredIdeas.map((idea) => (
            <IdeaCard key={idea.id} idea={idea} />
          ))}
        </div>
      )}
    </main>
  );
};

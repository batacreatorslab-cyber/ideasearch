import React, { useMemo, useState } from 'react';
import { Globe, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { IdeaCard } from '../components/IdeaCard';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useIdeas } from '../contexts/IdeasContext';
import { useLanguage } from '../contexts/LanguageContext';
import { CATEGORY_META, CONTINENTS, ContinentFilter } from '../types';
import { matchesSearch } from '../utils/search';

export const HomePage: React.FC = () => {
  const { ideas, loadingIdeas } = useIdeas();
  const { t, translateContinent, translateIdea } = useLanguage();
  const [selectedContinent, setSelectedContinent] = useState<ContinentFilter>('Todas');
  const [selectedCategory, setSelectedCategory] = useState<string>('Para ti');
  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'popular'>('featured');
  const [showFilters, setShowFilters] = useState(false);
  const navigate = useNavigate();

  const filteredIdeas = useMemo(() => {
    const base = ideas.filter((raw) => {
      const translated = translateIdea(raw);
      const matchesContinent =
        selectedContinent === 'Todas' || (raw.continent || 'África') === selectedContinent;
      const matchesCat =
        selectedCategory === 'Para ti' || raw.category === selectedCategory;
      const extraSearch = `${translated.title} ${translated.description} ${translated.country || ''} ${translated.subcategory || ''}`;
      return matchesContinent && matchesCat && matchesSearch(raw, searchText, extraSearch);
    });
    if (sortBy === 'popular') {
      return [...base].sort((a, b) => (b.savesCount || 0) - (a.savesCount || 0));
    }
    return base;
  }, [ideas, selectedContinent, selectedCategory, searchText, sortBy, translateIdea]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchText.trim()) {
      navigate(`/buscar?q=${encodeURIComponent(searchText.trim())}`);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-3.5 md:px-6 pt-3 pb-24 md:pb-12">
      {/* Compact global headline matching attached reference */}
      <div className="mb-3">
        <p className="text-[10px] font-semibold tracking-[0.22em] text-[#D4AF37] uppercase">
          {t('home.eyebrow')}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight mt-0.5">
          {t('home.title')}
        </h1>
        <p className="text-xs sm:text-sm text-[#A3A3A3] mt-0.5">
          {t('home.subtitle')}
        </p>
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearchSubmit} className="relative mb-3">
        <Search
          className="w-4 h-4 text-[#D4AF37] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          strokeWidth={2.2}
        />
        <input
          id="home-search"
          name="q"
          type="search"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder={t('home.searchPlaceholder')}
          aria-label={t('home.searchPlaceholder')}
          className="w-full h-11 rounded-full bg-[#1A1A1A] border border-[#D4AF37]/25 pl-11 pr-20 text-sm text-white placeholder:text-[#A3A3A3] focus:outline-none focus:border-[#D4AF37] transition-colors"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {searchText && (
            <button
              type="button"
              onClick={() => setSearchText('')}
              aria-label={t('home.clearSearch')}
              className="w-8 h-8 rounded-full flex items-center justify-center text-white/60 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-label={t('home.filters')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
              showFilters ? 'bg-[#D4AF37] text-[#0A0A0A]' : 'text-[#D4AF37] hover:bg-white/5'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Continent filter chips (Todas, África, Europa, Asia, América) */}
      <div
        role="tablist"
        aria-label={t('create.continent')}
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2.5 mb-1.5 -mx-3.5 px-3.5 md:mx-0 md:px-0"
      >
        {CONTINENTS.map((cont) => {
          const active = selectedContinent === cont;
          return (
            <button
              key={cont}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedContinent(cont)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                active
                  ? 'bg-gold-gradient text-[#0A0A0A] shadow-[0_4px_16px_rgba(212,175,55,0.28)]'
                  : 'bg-[#161616] border border-white/10 text-white/75 hover:border-[#D4AF37]/45 hover:text-white'
              }`}
            >
              {cont === 'Todas' && <Globe className="w-3.5 h-3.5" />}
              <span>{translateContinent(cont)}</span>
            </button>
          );
        })}
      </div>

      {showFilters && (
        <div className="flex items-center gap-2 mb-3 text-xs">
          <button
            onClick={() => setSortBy('featured')}
            className={`px-3.5 py-2 rounded-full font-semibold transition-colors ${
              sortBy === 'featured'
                ? 'bg-gold-gradient text-[#0A0A0A]'
                : 'bg-[#1A1A1A] text-white/70 border border-white/10'
            }`}
          >
            {t('home.sortFeatured')}
          </button>
          <button
            onClick={() => setSortBy('popular')}
            className={`px-3.5 py-2 rounded-full font-semibold transition-colors ${
              sortBy === 'popular'
                ? 'bg-gold-gradient text-[#0A0A0A]'
                : 'bg-[#1A1A1A] text-white/70 border border-white/10'
            }`}
          >
            {t('home.sortPopular')}
          </button>
        </div>
      )}

      {/* Circular photo categories */}
      <div
        role="tablist"
        aria-label={t('search.categories')}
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
            {t('cat.forYou')}
          </span>
        </button>

        {CATEGORY_META.map((cat) => {
          const active = selectedCategory === cat.id;
          const catLabel = t(`cat.${cat.id}`);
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
                  alt={catLabel}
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
                {catLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Delayed PWA install banner */}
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
            ctaLabel={t('home.allIdeas')}
            onCtaClick={() => {
              setSearchText('');
              setSelectedCategory('Para ti');
              setSelectedContinent('Todas');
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

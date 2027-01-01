import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Flame, Search, SlidersHorizontal, TrendingUp, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { IdeaCard } from '../components/IdeaCard';
import { SmartImage } from '../components/SmartImage';
import { useIdeas } from '../contexts/IdeasContext';
import { useLanguage } from '../contexts/LanguageContext';
import { CATEGORY_META } from '../types';
import { formatCompactNumber } from '../utils/format';
import { matchesSearch } from '../utils/search';

const DEFAULT_RECENTS = ['Kioto', 'safari', 'ramen', 'tecnología'];

export const SearchPage: React.FC = () => {
  const { ideas } = useIdeas();
  const { lang, t, translateIdea } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [queryText, setQueryText] = useState(searchParams.get('q') || '');
  const [activeCat, setActiveCat] = useState(searchParams.get('cat') || '');
  const [recents, setRecents] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('ideasearch_recents');
      return saved ? JSON.parse(saved) : DEFAULT_RECENTS;
    } catch {
      return DEFAULT_RECENTS;
    }
  });

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setQueryText(q);
  }, [searchParams]);

  const saveRecent = (term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    const next = [clean, ...recents.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    setRecents(next);
    try {
      localStorage.setItem('ideasearch_recents', JSON.stringify(next));
    } catch {
      // Ignore storage quota
    }
  };

  const trending = useMemo(
    () =>
      [...ideas]
        .sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0))
        .slice(0, 4)
        .map(translateIdea),
    [ideas, translateIdea]
  );

  const filteredIdeas = useMemo(() => {
    return ideas.filter((raw) => {
      const tr = translateIdea(raw);
      const catOk = !activeCat || raw.category === activeCat;
      const extra = `${tr.title} ${tr.description} ${tr.country || ''} ${tr.subcategory || ''}`;
      return catOk && matchesSearch(raw, queryText, extra);
    });
  }, [ideas, queryText, activeCat, translateIdea]);

  const applyQuery = (val: string) => {
    setQueryText(val);
    const next = new URLSearchParams(searchParams);
    if (val.trim()) next.set('q', val);
    else next.delete('q');
    setSearchParams(next, { replace: true });
  };

  const selectCategory = (cat: string) => {
    const nextCat = activeCat === cat ? '' : cat;
    setActiveCat(nextCat);
    const next = new URLSearchParams(searchParams);
    if (nextCat) next.set('cat', nextCat);
    else next.delete('cat');
    setSearchParams(next, { replace: true });
  };

  const clearAll = () => {
    setQueryText('');
    setActiveCat('');
    setSearchParams({}, { replace: true });
  };

  const isFiltering = Boolean(queryText.trim() || activeCat);

  return (
    <main className="max-w-7xl mx-auto px-4 md:px-6 pt-4 pb-24 md:pb-12">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveRecent(queryText);
        }}
        className="relative mb-5"
      >
        <Search className="w-5 h-5 text-[#D4AF37] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={queryText}
          onChange={(e) => applyQuery(e.target.value)}
          placeholder={t('home.searchPlaceholder')}
          className="w-full h-12 rounded-2xl bg-[#1A1A1A] border border-[#D4AF37]/30 pl-12 pr-12 text-sm text-white placeholder:text-[#A3A3A3] focus:outline-none focus:border-[#D4AF37]"
        />
        {isFiltering ? (
          <button
            type="button"
            onClick={clearAll}
            aria-label={t('home.clearSearch')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-white/70 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <SlidersHorizontal className="w-4 h-4 text-[#D4AF37]/80 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        )}
      </form>

      {recents.length > 0 && (
        <section className="mb-6">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-sm font-semibold text-white">{t('search.recent')}</h2>
            <button
              onClick={() => {
                setRecents([]);
                localStorage.removeItem('ideasearch_recents');
              }}
              className="text-xs font-medium text-[#D4AF37] hover:underline"
            >
              {t('search.clear')}
            </button>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {recents.map((term) => (
              <button
                key={term}
                onClick={() => applyQuery(term)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1A1A1A] border border-white/10 hover:border-[#D4AF37]/50 text-xs text-white/85 whitespace-nowrap shrink-0 transition-colors"
              >
                <Clock className="w-3 h-3 text-[#D4AF37]" />
                <span>{term}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {!isFiltering ? (
        <>
          <section className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-white">{t('search.categories')}</h2>
              <span className="text-xs text-[#D4AF37]">{t('search.explore')}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {CATEGORY_META.slice(0, 6).map((cat) => {
                const label = t(`cat.${cat.id}`);
                return (
                  <button
                    key={cat.id}
                    onClick={() => selectCategory(cat.id)}
                    className="relative rounded-2xl overflow-hidden aspect-[4/3] text-left group border border-white/10 hover:border-[#D4AF37]/60 transition-colors"
                  >
                    <SmartImage
                      src={cat.image}
                      alt={label}
                      containerClassName="absolute inset-0 w-full h-full"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                    <span className="relative z-10 h-full flex items-end p-2.5 text-xs font-semibold text-white leading-tight">
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-white flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-[#D4AF37]" />
                <span>{t('search.trending')}</span>
              </h2>
            </div>
            <div className="space-y-2.5">
              {trending.map((item, idx) => (
                <button
                  key={item.id}
                  onClick={() => applyQuery(item.title)}
                  className="w-full flex items-center gap-3.5 rounded-2xl bg-[#1A1A1A] border border-white/[0.06] hover:border-[#D4AF37]/40 p-2.5 text-left transition-colors"
                >
                  <span className="font-display text-lg font-bold text-[#D4AF37] w-6 text-center tabular-nums shrink-0">
                    {idx + 1}
                  </span>
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className="w-11 h-11 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#A3A3A3] tabular-nums">
                      {formatCompactNumber(item.viewsCount || item.savesCount || 0, lang)} {t('search.views')}
                    </p>
                  </div>
                  <TrendingUp className="w-4 h-4 text-[#D4AF37] shrink-0 mr-1" />
                </button>
              ))}
            </div>
          </section>
        </>
      ) : (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">
              {t('search.results')}{activeCat ? ` · ${t(`cat.${activeCat}`)}` : ''}
            </h2>
            <span className="text-xs text-[#A3A3A3] tabular-nums">
              {filteredIdeas.length} {t('search.ideasCount')}
            </span>
          </div>

          {filteredIdeas.length === 0 ? (
            <EmptyState
              variant="search"
              ctaLabel={t('search.clearFilters')}
              onCtaClick={clearAll}
            />
          ) : (
            <div className="masonry-grid">
              {filteredIdeas.map((idea) => (
                <IdeaCard key={idea.id} idea={idea} />
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
};

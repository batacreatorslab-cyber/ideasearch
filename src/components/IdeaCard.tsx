import React from 'react';
import { Bookmark, Heart, MapPin } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useIdeas } from '../contexts/IdeasContext';
import { useLanguage } from '../contexts/LanguageContext';
import { Idea } from '../types';
import { formatCompactNumber } from '../utils/format';
import { SmartImage } from './SmartImage';

interface IdeaCardProps {
  idea: Idea;
}

export const IdeaCard: React.FC<IdeaCardProps> = ({ idea: rawIdea }) => {
  const { savedIds, likedIds, handleToggleSave, handleToggleLike } = useIdeas();
  const { firebaseUser } = useAuth();
  const { lang, t, translateContinent, translateIdea } = useLanguage();
  const navigate = useNavigate();

  const idea = translateIdea(rawIdea);
  const isSaved = savedIds.has(idea.id);
  const isLiked = likedIds.has(idea.id);

  const onSaveClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!firebaseUser) {
      navigate('/login', { state: { reason: t('auth.loginSub') } });
      return;
    }
    await handleToggleSave(rawIdea);
  };

  const onLikeClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!firebaseUser) {
      navigate('/login', { state: { reason: t('auth.loginSub') } });
      return;
    }
    await handleToggleLike(rawIdea);
  };

  return (
    <article className="masonry-item group">
      <Link
        to={`/idea/${idea.id}`}
        className="block rounded-[20px] overflow-hidden bg-[#1A1A1A] border border-white/[0.05] hover:border-[#D4AF37]/40 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
      >
        <div className={`relative ${idea.aspectClass || 'aspect-[3/4]'}`}>
          <SmartImage
            src={idea.imageUrl}
            fallbackSrc={idea.fallbackImageUrl}
            alt={idea.title}
            containerClassName="w-full h-full"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />

          {idea.continent && (
            <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/60 backdrop-blur-md border border-[#D4AF37]/30 px-2 py-0.5 text-[10px] font-medium text-[#F5E09B]">
              <span>{translateContinent(idea.continent)}</span>
            </span>
          )}

          <button
            type="button"
            onClick={onSaveClick}
            aria-label={isSaved ? t('detail.saved') : t('detail.save')}
            className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition-all active:scale-90 backdrop-blur-md ${
              isSaved
                ? 'bg-[#D4AF37] text-[#0A0A0A]'
                : 'bg-black/55 text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0A0A0A]'
            }`}
          >
            <Bookmark
              className="w-4 h-4"
              strokeWidth={2.2}
              fill={isSaved ? 'currentColor' : 'none'}
            />
          </button>
        </div>

        <div className="px-3 py-2.5">
          <h3 className="text-[13px] font-semibold text-white leading-snug line-clamp-2">
            {idea.title}
          </h3>
          {(idea.country || idea.city) && (
            <p className="mt-1 flex items-center gap-1 text-[11px] text-[#A3A3A3] truncate">
              <MapPin className="w-3 h-3 text-[#D4AF37] shrink-0" />
              <span className="truncate">
                {idea.country || idea.city}
              </span>
            </p>
          )}
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[#A3A3A3]">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={onLikeClick}
                aria-label="Me gusta"
                className={`inline-flex items-center gap-1 transition-colors ${
                  isLiked ? 'text-[#D4AF37]' : 'text-[#A3A3A3] hover:text-white'
                }`}
              >
                <Heart
                  className="w-3.5 h-3.5"
                  strokeWidth={2}
                  fill={isLiked ? 'currentColor' : 'none'}
                />
                <span className="tabular-nums">
                  {formatCompactNumber(idea.savesCount || idea.likesCount || 0, lang)}
                </span>
              </button>
              <span className="truncate">{t('home.savesLabel')}</span>
            </div>
            {idea.isSeed && (
              <span className="text-[9px] uppercase tracking-wider text-[#D4AF37]/80 border border-[#D4AF37]/25 rounded-full px-1.5 py-0.5 shrink-0">
                {t('home.demoTag')}
              </span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
};

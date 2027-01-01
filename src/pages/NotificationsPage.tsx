import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, Heart, MessageCircle, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { useAuth } from '../contexts/AuthContext';
import { useIdeas } from '../contexts/IdeasContext';
import { useLanguage } from '../contexts/LanguageContext';
import { NotificationType } from '../types';
import { formatRelativeTime } from '../utils/format';

export const NotificationsPage: React.FC = () => {
  const { firebaseUser } = useAuth();
  const { notifications, reloadNotifications, markAllRead } = useIdeas();
  const { lang, t } = useLanguage();
  const [filter, setFilter] = useState<'all' | NotificationType>('all');

  const filters: { id: 'all' | NotificationType; label: string }[] = [
    { id: 'all', label: t('notif.all') },
    { id: 'like', label: t('notif.likes') },
    { id: 'follow', label: t('notif.followers') },
    { id: 'save', label: t('notif.saves') },
  ];

  useEffect(() => {
    if (firebaseUser) {
      reloadNotifications().then(() => {
        void markAllRead();
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser]);

  const filtered = useMemo(() => {
    if (filter === 'all') return notifications;
    return notifications.filter((n) => n.type === filter);
  }, [notifications, filter]);

  const renderIcon = (type: NotificationType) => {
    if (type === 'like') return <Heart className="w-4 h-4 text-[#D4AF37]" />;
    if (type === 'follow') return <UserPlus className="w-4 h-4 text-[#D4AF37]" />;
    if (type === 'comment') return <MessageCircle className="w-4 h-4 text-[#D4AF37]" />;
    return <Bookmark className="w-4 h-4 text-[#D4AF37]" />;
  };

  if (!firebaseUser) {
    return (
      <main className="max-w-md mx-auto px-4 py-16">
        <EmptyState
          variant="notifications"
          description={t('notif.loginDesc')}
          ctaLabel={t('auth.signIn')}
          ctaTo="/login"
        />
      </main>
    );
  }

  return (
    <main className="max-w-2xl mx-auto px-4 md:px-6 pt-5 pb-28 md:pb-14">
      <div className="flex items-center justify-between mb-4">
        <h1 className="font-display text-2xl font-bold text-white">{t('notif.title')}</h1>
        {notifications.length > 0 && (
          <button
            onClick={markAllRead}
            className="text-xs font-medium text-[#D4AF37] hover:underline"
          >
            {t('notif.markAll')}
          </button>
        )}
      </div>

      {/* Filter pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4">
        {filters.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              filter === f.id
                ? 'bg-gold-gradient text-[#0A0A0A]'
                : 'bg-[#1A1A1A] border border-white/10 text-white/75'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState variant="notifications" ctaLabel={t('search.explore')} ctaTo="/" />
      ) : (
        <div className="divide-y divide-white/[0.06] bg-[#121212] rounded-3xl border border-white/[0.06] overflow-hidden">
          {filtered.map((n) => (
            <Link
              key={n.id}
              to={n.ideaId ? `/idea/${n.ideaId}` : `/usuario/${n.actorId}`}
              className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-white/[0.03] transition-colors"
            >
              <div className="relative w-10 h-10 rounded-full bg-[#1A1A1A] border border-[#D4AF37]/40 flex items-center justify-center shrink-0">
                {renderIcon(n.type)}
                {!n.read && (
                  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#D4AF37]" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm text-white leading-snug">{n.message}</p>
                <p className="text-xs text-[#A3A3A3] mt-0.5">
                  {formatRelativeTime(n.createdAt, lang)}
                </p>
              </div>

              {n.ideaThumb ? (
                <img
                  src={n.ideaThumb}
                  alt=""
                  className="w-11 h-11 rounded-xl object-cover shrink-0"
                />
              ) : (
                <span className="px-3 py-1.5 rounded-full border border-[#D4AF37]/40 text-xs text-white/80 shrink-0">
                  Ver
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </main>
  );
};

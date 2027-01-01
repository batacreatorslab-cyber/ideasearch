import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  Camera,
  Check,
  Globe,
  LogOut,
  MapPin,
  MoreHorizontal,
  Share2,
  Shield,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { IdeaCard } from '../components/IdeaCard';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { SmartImage } from '../components/SmartImage';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { useAuth } from '../contexts/AuthContext';
import { useIdeas } from '../contexts/IdeasContext';
import { LANGUAGE_OPTIONS, useLanguage } from '../contexts/LanguageContext';
import { CURATED_BOARDS } from '../data/seedIdeas';
import {
  checkIsFollowing,
  fetchUserBoards,
  fetchUserIdeas,
  fetchUserProfileById,
  toggleFollowUser,
} from '../services/ideasService';
import { Board, Idea, UserProfile } from '../types';
import { formatCompactNumber } from '../utils/format';
import { compressAvatar } from '../utils/imageCompression';

export const ProfilePage: React.FC = () => {
  const { uid: paramUid } = useParams<{ uid?: string }>();
  const { firebaseUser, profile: myProfile, isAdmin, logout, updateUserProfile } = useAuth();
  const { savedIdeas, boards: myBoards, likedIds, ideas, showToast } = useIdeas();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const avatarFileRef = useRef<HTMLInputElement>(null);

  const isOwn = !paramUid || paramUid === firebaseUser?.uid;
  const [viewedProfile, setViewedProfile] = useState<UserProfile | null>(null);
  const [userIdeas, setUserIdeas] = useState<Idea[]>([]);
  const [userBoards, setUserBoards] = useState<Board[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);

  const [tab, setTab] = useState<'boards' | 'ideas' | 'savedBoards' | 'likes'>('boards');
  const [showEdit, setShowEdit] = useState(false);

  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editTagline, setEditTagline] = useState('');
  const [editAvatar, setEditAvatar] = useState('');

  useEffect(() => {
    if (isOwn) {
      setViewedProfile(myProfile);
      setUserBoards(myBoards);
      if (firebaseUser) {
        fetchUserIdeas(firebaseUser.uid).then(setUserIdeas);
      }
    } else if (paramUid) {
      fetchUserProfileById(paramUid).then(setViewedProfile);
      fetchUserIdeas(paramUid).then(setUserIdeas);
      fetchUserBoards(paramUid).then(setUserBoards);
      if (firebaseUser) {
        checkIsFollowing(firebaseUser.uid, paramUid).then(setIsFollowing);
      }
    }
  }, [isOwn, paramUid, myProfile, myBoards, firebaseUser]);

  const renderLanguageSelector = () => (
    <section className="rounded-[24px] bg-[#121212] border border-[#D4AF37]/20 p-5 mb-6 text-left">
      <div className="flex items-center gap-2 mb-1">
        <Globe className="w-4 h-4 text-[#D4AF37]" />
        <h2 className="text-sm font-semibold text-white">{t('profile.language')}</h2>
      </div>
      <p className="text-xs text-[#A3A3A3] mb-3.5">{t('profile.languageHint')}</p>
      <div className="space-y-2">
        {LANGUAGE_OPTIONS.map((opt) => {
          const active = lang === opt.code;
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLang(opt.code)}
              aria-pressed={active}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl border text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#D4AF37]/12 border-[#D4AF37] text-white'
                  : 'bg-[#1A1A1A] border-white/[0.08] text-white/80 hover:border-white/25'
              }`}
            >
              <span className="flex items-center gap-3">
                <span
                  className={`inline-flex items-center justify-center w-8 h-6 rounded-md text-[10px] font-bold tracking-wide ${
                    active
                      ? 'bg-gold-gradient text-[#0A0A0A]'
                      : 'bg-white/10 text-white/75'
                  }`}
                >
                  {opt.short}
                </span>
                <span>{opt.label}</span>
              </span>
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                  active
                    ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0A0A0A]'
                    : 'border-white/25 text-transparent'
                }`}
              >
                <Check className="w-3 h-3 stroke-[3]" />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );

  if (isOwn && (!firebaseUser || !myProfile)) {
    return (
      <main className="max-w-md mx-auto px-6 py-16 text-center">
        <div className="w-20 h-20 rounded-full bg-[#1A1A1A] border border-[#D4AF37]/40 flex items-center justify-center mx-auto mb-5">
          <UserIcon className="w-8 h-8 text-[#D4AF37]" />
        </div>
        <h1 className="font-display text-2xl font-bold text-white mb-2">
          {t('profile.title')}
        </h1>
        <p className="text-sm text-[#A3A3A3] mb-6 leading-relaxed">
          {t('profile.guestDesc')}
        </p>
        <div className="space-y-3 mb-6">
          <Link
            to="/login"
            className="w-full flex items-center justify-center bg-gold-gradient text-[#0A0A0A] font-semibold text-sm py-3.5 rounded-2xl min-h-[48px]"
          >
            {t('create.loginCta')}
          </Link>
          <PWAInstallButton variant="profile" />
        </div>
        {renderLanguageSelector()}
      </main>
    );
  }

  const profile = viewedProfile || myProfile;
  if (!profile) {
    return (
      <main className="max-w-md mx-auto px-6 py-20">
        <EmptyState
          variant="followers"
          title={t('profile.notFound')}
          ctaLabel={t('common.back')}
          ctaTo="/"
        />
      </main>
    );
  }

  const isOfficialAdmin = profile.role === 'admin';
  // Visual-only 1M followers for the admin profile — zero fake users or docs in Firestore
  const displayFollowers = isOfficialAdmin
    ? Math.max(1_000_000, profile.followersCount || 0)
    : Math.max(0, profile.followersCount || 0);
  const likedIdeas = ideas.filter((i) => likedIds.has(i.id));

  const openEdit = () => {
    setEditName(profile.displayName);
    setEditUsername(profile.username);
    setEditBio(profile.bio);
    setEditCity(profile.city);
    setEditTagline(profile.tagline || '');
    setEditAvatar(profile.avatarUrl);
    setShowEdit(true);
  };

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressAvatar(file);
      setEditAvatar(dataUrl);
      showToast('Avatar optimizado');
    } catch {
      showToast('No se pudo comprimir la foto');
    }
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateUserProfile({
        displayName: editName,
        username: editUsername,
        bio: editBio,
        city: editCity,
        avatarUrl: editAvatar,
        tagline: editTagline,
      });
      setShowEdit(false);
      showToast('Perfil actualizado');
    } catch {
      showToast('No se pudo actualizar el perfil');
    }
  };

  const handleFollow = async () => {
    if (!myProfile) {
      navigate('/login', { state: { reason: t('profile.guestDesc') } });
      return;
    }
    const next = await toggleFollowUser(myProfile, profile.uid, isFollowing);
    setIsFollowing(next);
    setViewedProfile((p) =>
      p ? { ...p, followersCount: Math.max(0, p.followersCount + (next ? 1 : -1)) } : p
    );
    showToast(next ? `Ahora sigues a ${profile.displayName}` : 'Dejaste de seguir');
  };

  const handleShareProfile = async () => {
    const url = `${window.location.origin}/usuario/${profile.uid}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Enlace de perfil copiado');
    } catch {
      showToast('No se pudo copiar el enlace');
    }
  };

  const usingCuratedFallback = userBoards.length === 0 && isOfficialAdmin;
  const displayBoards: Board[] = userBoards.length > 0
    ? userBoards
    : isOfficialAdmin
    ? CURATED_BOARDS.map((b) => ({
        id: b.id,
        ownerId: profile.uid,
        name: b.name,
        description: '',
        coverUrl: b.coverUrl,
        ideasCount: b.count,
        isPrivate: false,
      }))
    : [];

  return (
    <main className="max-w-5xl mx-auto px-4 md:px-6 pt-4 pb-28 md:pb-14">
      <section className="relative rounded-[28px] bg-[#121212] border border-[#D4AF37]/20 p-6 mb-6 text-center overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-48 rounded-full bg-[#D4AF37]/10 blur-3xl"
        />

        {isOwn && (
          <div className="relative flex justify-end gap-2 mb-1">
            <Link
              to="/notificaciones"
              aria-label={t('nav.notifications')}
              className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center text-white/75 hover:text-[#D4AF37]"
            >
              <Bell className="w-4 h-4" />
            </Link>
            <button
              onClick={openEdit}
              aria-label={t('profile.edit')}
              className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center text-white/75 hover:text-[#D4AF37]"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="relative inline-block mb-3">
          <img
            src={profile.avatarUrl || '/logo-sm.webp'}
            alt={profile.displayName}
            className="w-24 h-24 rounded-full object-cover border-[2.5px] border-[#D4AF37] shadow-[0_6px_24px_rgba(212,175,55,0.25)]"
          />
          {(profile.verified || isOfficialAdmin) && (
            <span className="absolute bottom-0 right-0 bg-[#0A0A0A] rounded-full p-0.5">
              <VerifiedBadge verified={profile.verified} role={profile.role} size="md" />
            </span>
          )}
        </div>

        <div className="flex items-center justify-center gap-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {profile.displayName}
          </h1>
          <VerifiedBadge verified={profile.verified} role={profile.role} size="md" />
        </div>

        <p className="text-xs text-[#A3A3A3] mt-0.5">{profile.username}</p>

        {isOfficialAdmin && (
          <p className="text-xs tracking-[0.2em] text-[#D4AF37] font-semibold mt-2">
            — ADMIN —
          </p>
        )}

        {(profile.tagline || profile.bio) && (
          <p className="text-sm text-white/80 max-w-sm mx-auto mt-2 leading-relaxed">
            {profile.tagline || profile.bio}
          </p>
        )}

        {/* Stats row */}
        <div className="grid grid-cols-3 max-w-xs mx-auto divide-x divide-white/10 mt-5 mb-5">
          {isOfficialAdmin ? (
            <>
              <div className="px-2">
                <p className="font-heading text-lg font-bold text-white tabular-nums">
                  {formatCompactNumber(displayFollowers, lang)}
                </p>
                <p className="text-[11px] text-[#A3A3A3]">{t('profile.followers')}</p>
              </div>
              <div className="px-2">
                <p className="font-heading text-lg font-bold text-white tabular-nums">
                  {formatCompactNumber(profile.ideasCount || userIdeas.length, lang)}
                </p>
                <p className="text-[11px] text-[#A3A3A3]">{t('profile.ideas')}</p>
              </div>
              <div className="px-2">
                <p className="font-heading text-lg font-bold text-white tabular-nums">
                  {displayBoards.length}
                </p>
                <p className="text-[11px] text-[#A3A3A3]">{t('profile.boards')}</p>
              </div>
            </>
          ) : (
            <>
              <div className="px-2">
                <p className="font-heading text-lg font-bold text-white tabular-nums">
                  {formatCompactNumber(profile.followingCount, lang)}
                </p>
                <p className="text-[11px] text-[#A3A3A3]">{t('profile.following')}</p>
              </div>
              <div className="px-2">
                <p className="font-heading text-lg font-bold text-white tabular-nums">
                  {formatCompactNumber(displayFollowers, lang)}
                </p>
                <p className="text-[11px] text-[#A3A3A3]">{t('profile.followers')}</p>
              </div>
              <div className="px-2">
                <p className="font-heading text-lg font-bold text-white tabular-nums">
                  {formatCompactNumber(profile.ideasCount || userIdeas.length, lang)}
                </p>
                <p className="text-[11px] text-[#A3A3A3]">{t('profile.ideas')}</p>
              </div>
            </>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-center gap-2.5 max-w-sm mx-auto">
          {isOwn ? (
            <>
              <button
                onClick={openEdit}
                className="flex-1 h-11 rounded-full bg-gold-gradient text-[#0A0A0A] text-sm font-semibold active:scale-[0.98] transition-transform"
              >
                {t('profile.edit')}
              </button>
              <button
                onClick={handleShareProfile}
                aria-label={t('detail.share')}
                className="w-11 h-11 rounded-full bg-[#1A1A1A] border border-white/15 text-white flex items-center justify-center"
              >
                <Share2 className="w-4 h-4" />
              </button>
              {isAdmin && (
                <Link
                  to="/admin"
                  aria-label={t('admin.title')}
                  className="w-11 h-11 rounded-full bg-[#1A1A1A] border border-[#D4AF37]/50 text-[#D4AF37] flex items-center justify-center"
                >
                  <Shield className="w-4 h-4" />
                </Link>
              )}
            </>
          ) : (
            <>
              <button
                onClick={handleFollow}
                className={`flex-1 h-11 rounded-full text-sm font-semibold ${
                  isFollowing
                    ? 'bg-[#1A1A1A] border border-[#D4AF37]/50 text-[#D4AF37]'
                    : 'bg-gold-gradient text-[#0A0A0A]'
                }`}
              >
                {isFollowing ? t('detail.following') : t('detail.follow')}
              </button>
              <button
                onClick={handleShareProfile}
                className="h-11 px-5 rounded-full bg-[#1A1A1A] border border-white/15 text-white text-sm font-medium inline-flex items-center gap-1.5"
              >
                <Share2 className="w-4 h-4" />
                <span>{t('detail.share')}</span>
              </button>
            </>
          )}
        </div>

        {/* Location & Brand Chips */}
        <div className="flex items-center justify-center gap-2 mt-4 flex-wrap">
          {profile.badge && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/35 px-3 py-1 text-[11px] font-medium text-[#F5E09B]">
              <Sparkles className="w-3 h-3" />
              {profile.badge}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-[#1A1A1A] border border-white/10 px-3 py-1 text-[11px] text-[#CFCFCF]">
            <MapPin className="w-3 h-3 text-[#D4AF37]" />
            {profile.city || 'Global'}
          </span>
        </div>

        {isOwn && (
          <div className="mt-4 flex flex-col gap-2 max-w-sm mx-auto">
            <PWAInstallButton variant="profile" />
            <button
              onClick={async () => {
                await logout();
                navigate('/');
                showToast('Sesión cerrada');
              }}
              className="text-xs text-white/50 hover:text-red-300 inline-flex items-center justify-center gap-1.5 py-2"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t('profile.logout')}</span>
            </button>
          </div>
        )}
      </section>

      {isOwn && renderLanguageSelector()}

      {/* Tabs */}
      <div className="flex items-center gap-4 border-b border-white/10 mb-5 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setTab('boards')}
          className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
            tab === 'boards' ? 'border-[#D4AF37] text-white' : 'border-transparent text-[#A3A3A3]'
          }`}
        >
          {t('profile.boards')}
        </button>
        <button
          onClick={() => setTab('ideas')}
          className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
            tab === 'ideas' ? 'border-[#D4AF37] text-white' : 'border-transparent text-[#A3A3A3]'
          }`}
        >
          {t('profile.published')}
        </button>
        {isOwn && (
          <>
            <button
              onClick={() => setTab('savedBoards')}
              className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
                tab === 'savedBoards' ? 'border-[#D4AF37] text-white' : 'border-transparent text-[#A3A3A3]'
              }`}
            >
              {t('profile.savedBoards')}
            </button>
            <button
              onClick={() => setTab('likes')}
              className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
                tab === 'likes' ? 'border-[#D4AF37] text-white' : 'border-transparent text-[#A3A3A3]'
              }`}
            >
              {t('profile.likes')}
            </button>
          </>
        )}
      </div>

      {/* Tab Content */}
      {tab === 'boards' && (
        displayBoards.length === 0 ? (
          <EmptyState
            variant="saved"
            title={t('profile.noBoards')}
            description={t('saved.emptyBoardDesc')}
            ctaLabel={t('nav.saved')}
            ctaTo="/guardados"
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {displayBoards.map((board) => {
              const count =
                isOwn && !usingCuratedFallback
                  ? savedIdeas.filter((s) => s.boardId === board.id).length
                  : board.ideasCount;
              return (
                <Link
                  key={board.id}
                  to="/guardados"
                  className="rounded-2xl overflow-hidden bg-[#1A1A1A] border border-white/[0.06] hover:border-[#D4AF37]/40 transition-colors"
                >
                  <div className="relative aspect-[4/3] bg-[#111111]">
                    {board.coverUrl ? (
                      <SmartImage
                        src={board.coverUrl}
                        alt={board.name}
                        containerClassName="w-full h-full"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#D4AF37]/50">
                        <Bookmark className="w-6 h-6" />
                      </div>
                    )}
                    <span className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-[#D4AF37] flex items-center justify-center">
                      <Bookmark className="w-3.5 h-3.5" fill="currentColor" />
                    </span>
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-semibold text-white truncate">{board.name}</p>
                    <p className="text-xs text-[#A3A3A3] tabular-nums mt-0.5">
                      {count} {t('search.ideasCount')}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )
      )}

      {tab === 'ideas' && (
        userIdeas.length === 0 ? (
          <EmptyState
            variant="saved"
            title={t('profile.noIdeas')}
            description={t('create.subtitle')}
            ctaLabel={isOwn ? t('create.publish') : t('search.explore')}
            ctaTo={isOwn ? '/crear' : '/'}
          />
        ) : (
          <div className="masonry-grid">
            {userIdeas.map((idea) => (
              <IdeaCard key={idea.id} idea={idea} />
            ))}
          </div>
        )
      )}

      {tab === 'savedBoards' && (
        savedIdeas.length === 0 ? (
          <EmptyState variant="saved" ctaLabel={t('search.explore')} ctaTo="/" />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {savedIdeas.map((s) => (
              <Link
                key={s.id}
                to={`/idea/${s.ideaId}`}
                className="rounded-2xl overflow-hidden bg-[#1A1A1A] border border-white/[0.06]"
              >
                <div className="aspect-[3/4]">
                  <SmartImage
                    src={s.ideaImageUrl}
                    alt={s.ideaTitle}
                    containerClassName="w-full h-full"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="p-2.5 text-xs font-semibold text-white truncate">{s.ideaTitle}</p>
              </Link>
            ))}
          </div>
        )
      )}

      {tab === 'likes' && (
        likedIdeas.length === 0 ? (
          <EmptyState
            variant="saved"
            title={t('profile.noLikes')}
            description={t('empty.savedDesc')}
            ctaLabel={t('search.explore')}
            ctaTo="/"
          />
        ) : (
          <div className="masonry-grid">
            {likedIdeas.map((idea) => (
              <IdeaCard key={idea.id} idea={idea} />
            ))}
          </div>
        )
      )}

      {/* Edit Profile Modal */}
      {showEdit && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setShowEdit(false)}
        >
          <form
            onSubmit={saveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#1A1A1A] border border-white/10 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#D4AF37]">
                {t('profile.edit')}
              </h2>
              <button type="button" onClick={() => setShowEdit(false)}>
                <X className="w-5 h-5 text-white/70" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <img
                src={editAvatar || '/logo-sm.webp'}
                alt="Avatar"
                className="w-16 h-16 rounded-full object-cover border-2 border-[#D4AF37]"
              />
              <input
                ref={avatarFileRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => avatarFileRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 text-xs font-semibold text-white"
              >
                <Camera className="w-4 h-4 text-[#D4AF37]" />
                <span>{t('profile.changePhoto')}</span>
              </button>
            </div>

            <input
              type="text"
              required
              maxLength={80}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Nombre"
              className="w-full h-11 rounded-2xl bg-[#0A0A0A] border border-white/15 px-4 text-sm text-white"
            />
            <input
              type="text"
              maxLength={40}
              value={editUsername}
              onChange={(e) => setEditUsername(e.target.value)}
              placeholder="@usuario"
              className="w-full h-11 rounded-2xl bg-[#0A0A0A] border border-white/15 px-4 text-sm text-white"
            />
            <input
              type="text"
              maxLength={80}
              value={editCity}
              onChange={(e) => setEditCity(e.target.value)}
              placeholder={t('create.city')}
              className="w-full h-11 rounded-2xl bg-[#0A0A0A] border border-white/15 px-4 text-sm text-white"
            />
            <input
              type="text"
              maxLength={120}
              value={editTagline}
              onChange={(e) => setEditTagline(e.target.value)}
              placeholder="Lema corto"
              className="w-full h-11 rounded-2xl bg-[#0A0A0A] border border-white/15 px-4 text-sm text-white"
            />
            <textarea
              rows={2}
              maxLength={240}
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              placeholder="Biografía"
              className="w-full rounded-2xl bg-[#0A0A0A] border border-white/15 p-3.5 text-sm text-white resize-none"
            />
            <button
              type="submit"
              className="w-full h-12 rounded-2xl bg-gold-gradient text-[#0A0A0A] font-semibold text-sm"
            >
              {t('profile.saveChanges')}
            </button>
          </form>
        </div>
      )}
    </main>
  );
};

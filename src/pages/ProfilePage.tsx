import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  Camera,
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

  if (isOwn && (!firebaseUser || !myProfile)) {
    return (
      <main className="max-w-md mx-auto px-6 py-20 text-center">
        <div className="w-20 h-20 rounded-full bg-[#1A1A1A] border border-[#D4AF37]/40 flex items-center justify-center mx-auto mb-5">
          <UserIcon className="w-8 h-8 text-[#D4AF37]" />
        </div>
        <h1 className="font-display text-2xl font-bold text-white mb-2">
          Tu perfil en IdeaSearch
        </h1>
        <p className="text-sm text-[#A3A3A3] mb-6 leading-relaxed">
          Crea tu cuenta para guardar tableros, seguir creadores y publicar ideas desde Bata.
        </p>
        <div className="space-y-3">
          <Link
            to="/login"
            className="w-full flex items-center justify-center bg-gold-gradient text-[#0A0A0A] font-semibold text-sm py-3.5 rounded-2xl min-h-[48px]"
          >
            Iniciar sesión o crear cuenta
          </Link>
          <PWAInstallButton variant="profile" />
        </div>
      </main>
    );
  }

  const profile = viewedProfile || myProfile;
  if (!profile) {
    return (
      <main className="max-w-md mx-auto px-6 py-20">
        <EmptyState variant="followers" title="Perfil no encontrado" ctaLabel="Volver al inicio" ctaTo="/" />
      </main>
    );
  }

  const isOfficialAdmin = profile.role === 'admin';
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
      showToast('Avatar optimizado en WebP');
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
      navigate('/login', { state: { reason: 'Inicia sesión para seguir a creadores' } });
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

  const displayBoards = userBoards.length > 0 ? userBoards : isOfficialAdmin ? CURATED_BOARDS.map((b) => ({
    id: b.id,
    ownerId: profile.uid,
    name: b.name,
    description: '',
    coverUrl: b.coverUrl,
    ideasCount: b.count,
    isPrivate: false,
  })) : [];

  return (
    <main className="max-w-5xl mx-auto px-4 md:px-6 pt-4 pb-28 md:pb-14">
      {/* Centered Luxury Header matching Lámina 03 */}
      <section className="relative rounded-[28px] bg-[#121212] border border-[#D4AF37]/20 p-6 mb-6 text-center overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-48 rounded-full bg-[#D4AF37]/10 blur-3xl"
        />

        {isOwn && (
          <div className="relative flex justify-end gap-2 mb-1">
            <Link
              to="/notificaciones"
              aria-label="Notificaciones"
              className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center text-white/75 hover:text-[#D4AF37]"
            >
              <Bell className="w-4 h-4" />
            </Link>
            <button
              onClick={openEdit}
              aria-label="Más opciones"
              className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center text-white/75 hover:text-[#D4AF37]"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Avatar with golden ring + check */}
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
                  {formatCompactNumber(profile.followersCount)}
                </p>
                <p className="text-[11px] text-[#A3A3A3]">Seguidores</p>
              </div>
              <div className="px-2">
                <p className="font-heading text-lg font-bold text-white tabular-nums">
                  {formatCompactNumber(profile.ideasCount || userIdeas.length)}
                </p>
                <p className="text-[11px] text-[#A3A3A3]">Ideas</p>
              </div>
              <div className="px-2">
                <p className="font-heading text-lg font-bold text-white tabular-nums">
                  {displayBoards.length}
                </p>
                <p className="text-[11px] text-[#A3A3A3]">Tableros</p>
              </div>
            </>
          ) : (
            <>
              <div className="px-2">
                <p className="font-heading text-lg font-bold text-white tabular-nums">
                  {formatCompactNumber(profile.followingCount)}
                </p>
                <p className="text-[11px] text-[#A3A3A3]">Siguiendo</p>
              </div>
              <div className="px-2">
                <p className="font-heading text-lg font-bold text-white tabular-nums">
                  {formatCompactNumber(profile.followersCount)}
                </p>
                <p className="text-[11px] text-[#A3A3A3]">Seguidores</p>
              </div>
              <div className="px-2">
                <p className="font-heading text-lg font-bold text-white tabular-nums">
                  {formatCompactNumber(profile.ideasCount || userIdeas.length)}
                </p>
                <p className="text-[11px] text-[#A3A3A3]">Ideas</p>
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
                Editar perfil
              </button>
              <button
                onClick={handleShareProfile}
                aria-label="Compartir perfil"
                className="w-11 h-11 rounded-full bg-[#1A1A1A] border border-white/15 text-white flex items-center justify-center"
              >
                <Share2 className="w-4 h-4" />
              </button>
              {isAdmin && (
                <Link
                  to="/admin"
                  aria-label="Panel Admin"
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
                {isFollowing ? 'Siguiendo' : 'Seguir'}
              </button>
              <button
                onClick={handleShareProfile}
                className="h-11 px-5 rounded-full bg-[#1A1A1A] border border-white/15 text-white text-sm font-medium inline-flex items-center gap-1.5"
              >
                <Share2 className="w-4 h-4" />
                <span>Compartir</span>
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
            {profile.city || 'Bata, Guinea Ecuatorial'}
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
              <span>Cerrar sesión</span>
            </button>
          </div>
        )}
      </section>

      {/* Tabs matching Lámina 03 */}
      <div className="flex items-center gap-4 border-b border-white/10 mb-5 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setTab('boards')}
          className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
            tab === 'boards' ? 'border-[#D4AF37] text-white' : 'border-transparent text-[#A3A3A3]'
          }`}
        >
          Tableros
        </button>
        <button
          onClick={() => setTab('ideas')}
          className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
            tab === 'ideas' ? 'border-[#D4AF37] text-white' : 'border-transparent text-[#A3A3A3]'
          }`}
        >
          Ideas publicadas
        </button>
        {isOwn && (
          <>
            <button
              onClick={() => setTab('savedBoards')}
              className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
                tab === 'savedBoards' ? 'border-[#D4AF37] text-white' : 'border-transparent text-[#A3A3A3]'
              }`}
            >
              Tableros guardados
            </button>
            <button
              onClick={() => setTab('likes')}
              className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
                tab === 'likes' ? 'border-[#D4AF37] text-white' : 'border-transparent text-[#A3A3A3]'
              }`}
            >
              Me gusta
            </button>
          </>
        )}
      </div>

      {/* Tab Content */}
      {tab === 'boards' && (
        displayBoards.length === 0 ? (
          <EmptyState
            variant="saved"
            title="Sin tableros todavía"
            description="Crea tableros para organizar tu boda, tu casa o tu negocio."
            ctaLabel="Ir a Guardados"
            ctaTo="/guardados"
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {displayBoards.map((board) => (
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
                    {board.ideasCount} ideas
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )
      )}

      {tab === 'ideas' && (
        userIdeas.length === 0 ? (
          <EmptyState
            variant="saved"
            title="Aún sin ideas publicadas"
            description="Comparte tus mejores ideas con la comunidad."
            ctaLabel={isOwn ? 'Publicar idea' : 'Explorar'}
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
          <EmptyState variant="saved" ctaLabel="Explorar ideas" ctaTo="/" />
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
            title="Sin me gusta todavía"
            description="Toca el corazón en las ideas que más te inspiren."
            ctaLabel="Explorar ideas"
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

      {/* Edit Profile Modal with WebP Avatar Compressor */}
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
              <h2 className="font-display text-lg font-bold text-[#D4AF37]">Editar perfil</h2>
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
                <span>Cambiar foto (WebP)</span>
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
              placeholder="Ciudad"
              className="w-full h-11 rounded-2xl bg-[#0A0A0A] border border-white/15 px-4 text-sm text-white"
            />
            <input
              type="text"
              maxLength={120}
              value={editTagline}
              onChange={(e) => setEditTagline(e.target.value)}
              placeholder="Lema corto (ej. Desde Bata para el mundo)"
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
              Guardar cambios
            </button>
          </form>
        </div>
      )}
    </main>
  );
};

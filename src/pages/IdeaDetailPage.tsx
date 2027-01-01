import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Eye,
  Flag,
  FolderPlus,
  Heart,
  MapPin,
  MessageCircle,
  Send,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { EmptyState } from '../components/EmptyState';
import { IdeaCard } from '../components/IdeaCard';
import { SmartImage } from '../components/SmartImage';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { useAuth } from '../contexts/AuthContext';
import { useIdeas } from '../contexts/IdeasContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  addComment,
  checkIsFollowing,
  deleteComment,
  deleteIdea,
  fetchCommentsForIdea,
  fetchIdeaById,
  fetchIdeaFullMedia,
  fetchUserCommentLikes,
  incrementIdeaView,
  reportIdea,
  toggleFollowUser,
  toggleLikeComment,
} from '../services/ideasService';
import { CommentItem, Idea } from '../types';
import { formatCompactNumber, formatRelativeTime } from '../utils/format';

const DEFAULT_TITLE = 'IdeaSearch — Busca ideas, guarda tu inspiración';

export const IdeaDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { firebaseUser, profile, isAdmin } = useAuth();
  const { lang, t, translateContinent, translateIdea } = useLanguage();
  const {
    ideas,
    getIdeaById,
    savedIds,
    savedIdeas,
    likedIds,
    boards,
    handleToggleSave,
    handleToggleLike,
    handleCreateBoard,
    handleAssignBoard,
    showToast,
    reloadIdeas,
  } = useIdeas();

  const [rawIdea, setRawIdea] = useState<Idea | null>(() => (id ? getIdeaById(id) || null : null));
  const [fullImage, setFullImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(!rawIdea);
  const [isFollowing, setIsFollowing] = useState(false);

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentLikes, setCommentLikes] = useState<Set<string>>(new Set());
  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  const [showBoardPicker, setShowBoardPicker] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('Contenido inapropiado');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const idea = useMemo(() => (rawIdea ? translateIdea(rawIdea) : null), [rawIdea, translateIdea]);

  // Dynamic document.title per idea, restored on leave
  useEffect(() => {
    if (idea?.title) {
      document.title = `${idea.title} - IdeaSearch`;
    }
    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, [idea?.title]);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!id) return;
    setFullImage(null);

    const local = getIdeaById(id);
    if (local) {
      setRawIdea(local);
      setLoading(false);
      if (local.hasMedia) {
        fetchIdeaFullMedia(local.id).then((m) => m && setFullImage(m));
      }
      if (!local.isSeed && firebaseUser) {
        void incrementIdeaView(local.id);
      }
    } else {
      setLoading(true);
      fetchIdeaById(id)
        .then((fetched) => {
          setRawIdea(fetched);
          if (fetched?.hasMedia) {
            fetchIdeaFullMedia(fetched.id).then((m) => m && setFullImage(m));
          }
        })
        .finally(() => setLoading(false));
    }

    fetchCommentsForIdea(id).then(setComments);
  }, [id, getIdeaById, firebaseUser]);

  useEffect(() => {
    if (firebaseUser && rawIdea) {
      checkIsFollowing(firebaseUser.uid, rawIdea.authorId).then(setIsFollowing);
      fetchUserCommentLikes(firebaseUser.uid).then(setCommentLikes);
    } else {
      setIsFollowing(false);
    }
  }, [firebaseUser, rawIdea]);

  const similarIdeas = useMemo(() => {
    if (!rawIdea) return [];
    const sameContinent = ideas.filter(
      (i) => i.id !== rawIdea.id && (i.continent === rawIdea.continent || i.category === rawIdea.category)
    );
    return sameContinent.slice(0, 6);
  }, [ideas, rawIdea]);

  if (loading) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-6">
        <div className="h-[60vh] rounded-3xl bg-[#1A1A1A] animate-pulse" />
      </main>
    );
  }

  if (!idea || !rawIdea) {
    return (
      <main className="max-w-md mx-auto px-4 py-16">
        <EmptyState
          variant="search"
          title={t('detail.notFoundTitle')}
          description={t('detail.notFoundDesc')}
          ctaLabel={t('search.explore')}
          ctaTo="/"
        />
      </main>
    );
  }

  const isSaved = savedIds.has(idea.id);
  const isLiked = likedIds.has(idea.id);
  const canDelete = Boolean(firebaseUser && (isAdmin || rawIdea.authorId === firebaseUser.uid));
  const isOwnIdea = Boolean(firebaseUser && rawIdea.authorId === firebaseUser.uid);

  const locationLine = [idea.country, idea.city]
    .filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx)
    .join(', ');

  const shareUrl = `${window.location.origin}/idea/${idea.id}`;
  const shareText = `${idea.title}${locationLine ? ` (${locationLine})` : ''} — IdeaSearch\n${shareUrl}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: idea.title, text: shareText, url: shareUrl });
        return;
      } catch {
        // fallback copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Enlace copiado');
    } catch {
      showToast('No se pudo copiar el enlace');
    }
  };

  const handleSave = async () => {
    if (!profile) {
      navigate('/login', { state: { reason: t('auth.loginSub') } });
      return;
    }
    const nowSaved = await handleToggleSave(rawIdea);
    if (nowSaved && boards.length > 0) setShowBoardPicker(true);
  };

  const handleLike = async () => {
    if (!profile) {
      navigate('/login', { state: { reason: t('auth.loginSub') } });
      return;
    }
    await handleToggleLike(rawIdea);
  };

  const handleFollow = async () => {
    if (!profile) {
      navigate('/login', { state: { reason: t('auth.loginSub') } });
      return;
    }
    if (isOwnIdea) return;
    try {
      const next = await toggleFollowUser(profile, rawIdea.authorId, isFollowing);
      setIsFollowing(next);
      showToast(next ? `Ahora sigues a ${rawIdea.authorName}` : 'Dejaste de seguir');
    } catch {
      showToast('No se pudo actualizar el seguimiento');
    }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      navigate('/login', { state: { reason: t('auth.loginSub') } });
      return;
    }
    if (!commentText.trim()) return;
    setSendingComment(true);
    try {
      const created = await addComment(profile, rawIdea, commentText.trim());
      setComments((prev) => [created, ...prev]);
      setCommentText('');
      showToast('Comentario publicado');
    } catch {
      showToast('No se pudo publicar tu comentario');
    } finally {
      setSendingComment(false);
    }
  };

  const handleDeleteComment = async (cmt: CommentItem) => {
    try {
      await deleteComment(cmt.id, rawIdea);
      setComments((prev) => prev.filter((c) => c.id !== cmt.id));
      showToast('Comentario eliminado');
    } catch {
      showToast('No se pudo eliminar');
    }
  };

  const handleLikeComment = async (cmt: CommentItem) => {
    if (!profile) {
      navigate('/login');
      return;
    }
    const liked = commentLikes.has(cmt.id);
    const nowLiked = await toggleLikeComment(profile.uid, cmt.id, liked);
    setCommentLikes((prev) => {
      const next = new Set(prev);
      if (nowLiked) next.add(cmt.id);
      else next.delete(cmt.id);
      return next;
    });
    setComments((prev) =>
      prev.map((c) =>
        c.id === cmt.id
          ? { ...c, likesCount: Math.max(0, c.likesCount + (nowLiked ? 1 : -1)) }
          : c
      )
    );
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      navigate('/login');
      return;
    }
    try {
      await reportIdea(profile.uid, rawIdea, reportReason);
      setShowReport(false);
      showToast('Reporte enviado al equipo Admin');
    } catch {
      showToast('No se pudo enviar el reporte');
    }
  };

  const confirmDeleteIdea = async () => {
    setDeleting(true);
    try {
      await deleteIdea(rawIdea.id);
      setShowDeleteConfirm(false);
      showToast('Idea eliminada');
      await reloadIdeas();
      navigate('/');
    } finally {
      setDeleting(false);
    }
  };

  const displayImage = fullImage || rawIdea.imageUrl;

  return (
    <main className="max-w-5xl mx-auto px-3.5 md:px-6 pt-3 pb-28 md:pb-14">
      <article className="bg-[#121212] border border-white/[0.06] rounded-[28px] overflow-hidden md:grid md:grid-cols-[1.15fr_1fr]">
        <div className="relative bg-[#0E0E0E]">
          <SmartImage
            src={displayImage}
            fallbackSrc={rawIdea.fallbackImageUrl}
            alt={idea.title}
            loading="eager"
            containerClassName="w-full aspect-[3/4] md:h-full md:min-h-[540px]"
            className="w-full h-full object-cover"
          />

          <div className="absolute top-3 inset-x-3 flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              aria-label={t('common.back')}
              className="w-10 h-10 rounded-full bg-black/55 backdrop-blur-md text-white flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={handleSave}
                aria-label={t('detail.save')}
                className={`w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center ${
                  isSaved ? 'bg-[#D4AF37] text-[#0A0A0A]' : 'bg-black/55 text-white'
                }`}
              >
                <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
              </button>
              <button
                onClick={handleShare}
                aria-label={t('detail.share')}
                className="w-10 h-10 rounded-full bg-black/55 backdrop-blur-md text-white flex items-center justify-center"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0A]/80 border border-[#D4AF37]/50 backdrop-blur-md px-3.5 py-1.5 text-xs font-medium text-[#F5E09B]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
            <span>
              {idea.continent ? translateContinent(idea.continent) : t(`cat.${idea.category}`)}
              {idea.subcategory ? ` • ${idea.subcategory}` : ''}
            </span>
          </div>
        </div>

        <div className="p-5 md:p-7 flex flex-col justify-between gap-6">
          <div>
            {locationLine && (
              <p className="inline-flex items-center gap-1 text-xs font-medium text-[#D4AF37] mb-2">
                <MapPin className="w-3.5 h-3.5" />
                <span>{locationLine}</span>
              </p>
            )}
            <h1 className="font-display text-3xl md:text-4xl font-bold text-white leading-tight mb-2.5">
              {idea.title}
            </h1>
            <p className="text-sm text-[#CFCFCF] leading-relaxed mb-4">
              {idea.description}
            </p>
            {idea.isSeed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37]/12 border border-[#D4AF37]/30 px-2.5 py-1 text-[11px] font-medium text-[#F5E09B] mb-4">
                {t('detail.demoBadge')}
              </span>
            )}

            <div className="grid grid-cols-3 gap-2 py-3.5 border-y border-white/[0.08] mb-5 text-center">
              <button onClick={handleLike} className="flex flex-col items-center">
                <span className={`inline-flex items-center gap-1 text-sm font-semibold tabular-nums ${isLiked ? 'text-[#D4AF37]' : 'text-white'}`}>
                  <Heart className="w-4 h-4" fill={isLiked ? 'currentColor' : 'none'} />
                  {formatCompactNumber(rawIdea.savesCount || rawIdea.likesCount || 0, lang)}
                </span>
                <span className="text-[11px] text-[#A3A3A3] mt-0.5">{t('detail.saves')}</span>
              </button>
              <div className="flex flex-col items-center">
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-white tabular-nums">
                  <Eye className="w-4 h-4 text-[#D4AF37]" />
                  {formatCompactNumber(rawIdea.viewsCount || 0, lang)}
                </span>
                <span className="text-[11px] text-[#A3A3A3] mt-0.5">{t('detail.views')}</span>
              </div>
              <button onClick={handleShare} className="flex flex-col items-center">
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-white">
                  <Share2 className="w-4 h-4 text-[#D4AF37]" />
                  {t('detail.send')}
                </span>
                <span className="text-[11px] text-[#A3A3A3] mt-0.5">{t('detail.share')}</span>
              </button>
            </div>

            <div className="flex items-center gap-3 mb-5">
              <Link to={rawIdea.authorId === 'ideasearch_oficial' ? '/perfil' : `/usuario/${rawIdea.authorId}`}>
                <img
                  src={rawIdea.authorAvatar || '/logo-sm.webp'}
                  alt={rawIdea.authorName}
                  className="w-11 h-11 rounded-full object-cover border border-[#D4AF37]/40"
                />
              </Link>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <p className="text-sm font-semibold text-white truncate">
                    {rawIdea.authorName}
                  </p>
                  <VerifiedBadge verified={rawIdea.authorVerified} />
                </div>
                <p className="text-xs text-[#A3A3A3] truncate">
                  {locationLine || rawIdea.city} • {rawIdea.authorUsername}
                </p>
              </div>
              {!isOwnIdea && (
                <button
                  onClick={handleFollow}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all shrink-0 ${
                    isFollowing
                      ? 'bg-[#1A1A1A] border border-[#D4AF37]/50 text-[#D4AF37]'
                      : 'border border-[#D4AF37]/60 text-white hover:bg-[#D4AF37] hover:text-[#0A0A0A]'
                  }`}
                >
                  {isFollowing ? t('detail.following') : t('detail.follow')}
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleSave}
                className={`h-12 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.98] ${
                  isSaved
                    ? 'bg-white text-[#0A0A0A]'
                    : 'bg-gold-gradient text-[#0A0A0A]'
                }`}
              >
                <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                <span>{isSaved ? t('detail.saved') : t('detail.save')}</span>
              </button>

              <button
                onClick={handleShare}
                className="h-12 rounded-2xl bg-[#1A1A1A] border border-[#D4AF37]/40 text-white font-semibold text-sm flex items-center justify-center gap-2 hover:border-[#D4AF37]"
              >
                <Share2 className="w-4 h-4 text-[#D4AF37]" />
                <span>{t('detail.share')}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 h-11 rounded-2xl bg-[#16291D] border border-[#2C6B42]/60 text-[#7CE59B] text-xs font-semibold flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t('detail.whatsapp')}</span>
              </a>

              {firebaseUser && (
                <button
                  onClick={() => setShowBoardPicker(true)}
                  aria-label={t('detail.chooseBoard')}
                  className="w-11 h-11 rounded-2xl bg-[#1A1A1A] border border-white/10 text-[#D4AF37] flex items-center justify-center shrink-0"
                >
                  <FolderPlus className="w-4 h-4" />
                </button>
              )}

              <button
                onClick={() => (firebaseUser ? setShowReport(true) : navigate('/login'))}
                aria-label={t('detail.report')}
                className="w-11 h-11 rounded-2xl bg-[#1A1A1A] border border-white/10 text-white/60 hover:text-amber-400 flex items-center justify-center shrink-0"
              >
                <Flag className="w-4 h-4" />
              </button>

              {canDelete && (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  aria-label={t('detail.delete')}
                  className="w-11 h-11 rounded-2xl bg-red-500/10 text-red-400 flex items-center justify-center shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </article>

      <section className="mt-8 bg-[#121212] border border-white/[0.06] rounded-[24px] p-5 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-heading text-lg font-semibold text-white">
            {t('detail.comments')} ({comments.length})
          </h2>
        </div>

        <form onSubmit={submitComment} className="flex items-center gap-2.5 mb-5">
          <img
            src={profile?.avatarUrl || '/logo-sm.webp'}
            alt="Tu avatar"
            className="w-9 h-9 rounded-full object-cover shrink-0 border border-white/10"
          />
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            maxLength={500}
            placeholder={
              firebaseUser ? t('detail.commentPlaceholder') : t('detail.loginToComment')
            }
            className="flex-1 h-11 rounded-full bg-[#1A1A1A] border border-white/15 px-4 text-sm text-white placeholder:text-[#A3A3A3] focus:outline-none focus:border-[#D4AF37]"
          />
          <button
            type="submit"
            disabled={sendingComment || !commentText.trim()}
            className="h-11 px-4 rounded-full bg-gold-gradient text-[#0A0A0A] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{t('detail.send')}</span>
          </button>
        </form>

        {comments.length === 0 ? (
          <EmptyState variant="comments" />
        ) : (
          <div className="space-y-4">
            {comments.map((cmt) => {
              const canDel = Boolean(
                firebaseUser && (isAdmin || cmt.authorId === firebaseUser.uid)
              );
              const likedCmt = commentLikes.has(cmt.id);
              return (
                <div key={cmt.id} className="flex items-start gap-3">
                  <img
                    src={cmt.authorAvatar || '/logo-sm.webp'}
                    alt={cmt.authorName}
                    className="w-9 h-9 rounded-full object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-white">{cmt.authorName}</span>
                      <span className="text-[#A3A3A3]">
                        {formatRelativeTime(cmt.createdAt, lang)}
                      </span>
                    </div>
                    <p className="text-sm text-white/85 mt-0.5 leading-snug break-words">
                      {cmt.text}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleLikeComment(cmt)}
                      className={`inline-flex flex-col items-center text-[11px] ${
                        likedCmt ? 'text-[#D4AF37]' : 'text-[#A3A3A3]'
                      }`}
                    >
                      <Heart
                        className="w-4 h-4"
                        fill={likedCmt ? 'currentColor' : 'none'}
                      />
                      <span className="tabular-nums">{cmt.likesCount || 0}</span>
                    </button>
                    {canDel && (
                      <button
                        onClick={() => handleDeleteComment(cmt)}
                        aria-label={t('common.delete')}
                        className="p-1.5 text-white/40 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {similarIdeas.length > 0 && (
        <section className="mt-9">
          <h2 className="font-display text-xl font-bold text-white mb-4">
            {t('detail.related')}
          </h2>
          <div className="masonry-grid">
            {similarIdeas.map((item) => (
              <IdeaCard key={item.id} idea={item} />
            ))}
          </div>
        </section>
      )}

      {/* Board picker modal with live savedIdeas counts */}
      {showBoardPicker && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setShowBoardPicker(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#1A1A1A] border border-white/10 p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-[#D4AF37]">
                {t('detail.saveToBoard')}
              </h3>
              <button onClick={() => setShowBoardPicker(false)}>
                <X className="w-5 h-5 text-white/70" />
              </button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto mb-4">
              {boards.map((b) => {
                const liveCount = savedIdeas.filter((s) => s.boardId === b.id).length;
                return (
                  <button
                    key={b.id}
                    onClick={async () => {
                      if (!isSaved) await handleToggleSave(rawIdea, b.id);
                      else await handleAssignBoard(rawIdea.id, b.id, rawIdea.imageUrl);
                      setShowBoardPicker(false);
                    }}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-[#111111] hover:border-[#D4AF37]/40 border border-white/5 text-left"
                  >
                    <span className="text-sm font-medium text-white truncate">{b.name}</span>
                    <span className="text-xs text-[#A3A3A3] tabular-nums">
                      {liveCount} {t('search.ideasCount')}
                    </span>
                  </button>
                );
              })}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newBoardName.trim()) return;
                const b = await handleCreateBoard(newBoardName.trim());
                if (b) {
                  if (!isSaved) await handleToggleSave(rawIdea, b.id);
                  else await handleAssignBoard(rawIdea.id, b.id, rawIdea.imageUrl);
                  setNewBoardName('');
                  setShowBoardPicker(false);
                }
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newBoardName}
                onChange={(e) => setNewBoardName(e.target.value)}
                placeholder={t('detail.newBoard')}
                className="flex-1 h-11 rounded-2xl bg-[#0A0A0A] border border-white/15 px-4 text-sm text-white"
              />
              <button
                type="submit"
                className="bg-gold-gradient text-[#0A0A0A] text-xs font-semibold px-4 rounded-2xl"
              >
                {t('detail.create')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Report modal */}
      {showReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setShowReport(false)}
        >
          <form
            onSubmit={submitReport}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#1A1A1A] border border-white/10 p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-[#D4AF37]">
              {t('detail.report')}
            </h3>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full h-11 rounded-2xl bg-[#0A0A0A] border border-white/15 px-4 text-sm text-white"
            >
              <option>Contenido inapropiado</option>
              <option>Spam o publicidad engañosa</option>
              <option>Derechos de autor</option>
              <option>Información falsa</option>
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowReport(false)}
                className="flex-1 h-11 rounded-2xl bg-white/10 text-sm text-white"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                className="flex-1 h-11 rounded-2xl bg-gold-gradient text-[#0A0A0A] text-sm font-semibold"
              >
                {t('detail.sendReport')}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDeleteModal
        open={showDeleteConfirm}
        itemName={idea.title}
        loading={deleting}
        onCancel={() => setShowDeleteConfirm(false)}
        onConfirm={confirmDeleteIdea}
      />
    </main>
  );
};

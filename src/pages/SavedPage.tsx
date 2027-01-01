import React, { useMemo, useState } from 'react';
import { FolderPlus, Plus, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { EmptyState } from '../components/EmptyState';
import { SmartImage } from '../components/SmartImage';
import { useAuth } from '../contexts/AuthContext';
import { useIdeas } from '../contexts/IdeasContext';
import { useLanguage } from '../contexts/LanguageContext';
import { Board } from '../types';

export const SavedPage: React.FC = () => {
  const { firebaseUser } = useAuth();
  const { boards, savedIdeas, handleCreateBoard, handleDeleteBoard } = useIdeas();
  const { t } = useLanguage();
  const [tab, setTab] = useState<'boards' | 'ideas'>('boards');
  const [activeBoardId, setActiveBoardId] = useState<string>('');
  const [showCreate, setShowCreate] = useState(false);
  const [boardName, setBoardName] = useState('');
  const [boardDesc, setBoardDesc] = useState('');
  const [boardToDelete, setBoardToDelete] = useState<Board | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredSaved = useMemo(() => {
    if (!activeBoardId) return savedIdeas;
    return savedIdeas.filter((s) => s.boardId === activeBoardId);
  }, [savedIdeas, activeBoardId]);

  if (!firebaseUser) {
    return (
      <main className="max-w-md mx-auto px-4 py-16">
        <EmptyState
          variant="saved"
          ctaLabel={t('search.explore')}
          ctaTo="/"
        />
        <div className="text-center mt-4">
          <Link
            to="/login"
            state={{ reason: t('create.loginDesc') }}
            className="text-xs font-semibold text-[#D4AF37] underline underline-offset-4"
          >
            {t('create.loginCta')}
          </Link>
        </div>
      </main>
    );
  }

  const submitBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardName.trim()) return;
    await handleCreateBoard(boardName.trim(), boardDesc.trim());
    setBoardName('');
    setBoardDesc('');
    setShowCreate(false);
  };

  const confirmDeleteBoard = async () => {
    if (!boardToDelete) return;
    setDeleting(true);
    try {
      await handleDeleteBoard(boardToDelete.id);
      if (activeBoardId === boardToDelete.id) setActiveBoardId('');
      setBoardToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 md:px-6 pt-5 pb-28 md:pb-14">
      <div className="flex items-center justify-between mb-4">
        <h1 className="font-display text-2xl md:text-3xl font-bold text-white">
          {t('saved.title')}
        </h1>
        {activeBoardId && (
          <button
            onClick={() => setActiveBoardId('')}
            className="text-xs font-semibold text-[#D4AF37]"
          >
            {t('saved.viewAll')}
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 border-b border-white/10 mb-5">
        <button
          onClick={() => {
            setTab('boards');
            setActiveBoardId('');
          }}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
            tab === 'boards' ? 'border-[#D4AF37] text-[#D4AF37]' : 'border-transparent text-[#A3A3A3]'
          }`}
        >
          {t('saved.boards')} ({boards.length})
        </button>
        <button
          onClick={() => setTab('ideas')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
            tab === 'ideas' ? 'border-[#D4AF37] text-[#D4AF37]' : 'border-transparent text-[#A3A3A3]'
          }`}
        >
          {t('saved.ideas')} ({savedIdeas.length})
        </button>
      </div>

      {tab === 'boards' ? (
        <div className="space-y-5">
          {boards.length === 0 ? (
            <EmptyState
              variant="saved"
              title={t('saved.emptyBoardTitle')}
              description={t('saved.emptyBoardDesc')}
              ctaLabel={t('saved.createBoard')}
              onCtaClick={() => setShowCreate(true)}
            />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {boards.map((board) => {
                // Strictly derive count from savedIdeas so unsave/move updates are always exact
                const count = savedIdeas.filter((s) => s.boardId === board.id).length;
                const cover =
                  savedIdeas.find((s) => s.boardId === board.id)?.ideaImageUrl || board.coverUrl;
                return (
                  <div
                    key={board.id}
                    className="group relative rounded-2xl overflow-hidden bg-[#1A1A1A] border border-white/[0.06]"
                  >
                    <button
                      onClick={() => {
                        setActiveBoardId(board.id);
                        setTab('ideas');
                      }}
                      className="w-full text-left"
                    >
                      <div className="aspect-[4/3] bg-[#121212]">
                        {cover ? (
                          <SmartImage
                            src={cover}
                            alt={board.name}
                            containerClassName="w-full h-full"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#D4AF37]/45">
                            <FolderPlus className="w-7 h-7" />
                          </div>
                        )}
                      </div>
                      <div className="p-3">
                        <p className="text-sm font-semibold text-white truncate">{board.name}</p>
                        <p className="text-xs text-[#A3A3A3] tabular-nums mt-0.5">
                          {count} {t('search.ideasCount')}
                        </p>
                      </div>
                    </button>
                    <button
                      onClick={() => setBoardToDelete(board)}
                      aria-label={`${t('common.delete')} ${board.name}`}
                      className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/70 text-white/75 hover:text-red-400 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <button
            onClick={() => setShowCreate(true)}
            className="w-full h-12 rounded-2xl bg-gold-gradient text-[#0A0A0A] font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            <Plus className="w-4 h-4" />
            <span>{t('saved.createBoard')}</span>
          </button>

          {savedIdeas.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-white mb-3">{t('saved.recentIdeas')}</h2>
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
                {savedIdeas.slice(0, 6).map((s) => (
                  <Link
                    key={s.id}
                    to={`/idea/${s.ideaId}`}
                    className="aspect-square rounded-2xl overflow-hidden bg-[#1A1A1A]"
                  >
                    <SmartImage
                      src={s.ideaImageUrl}
                      alt={s.ideaTitle}
                      containerClassName="w-full h-full"
                      className="w-full h-full object-cover"
                    />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : filteredSaved.length === 0 ? (
        <EmptyState variant="saved" ctaLabel={t('search.explore')} ctaTo="/" />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {filteredSaved.map((s) => (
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
              <div className="p-2.5">
                <p className="text-xs font-semibold text-white line-clamp-2">{s.ideaTitle}</p>
                <p className="text-[11px] text-[#A3A3A3] mt-0.5 truncate">{s.ideaCategory}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setShowCreate(false)}
        >
          <form
            onSubmit={submitBoard}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#1A1A1A] border border-white/10 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#D4AF37]">
                {t('saved.createBoard')}
              </h2>
              <button type="button" onClick={() => setShowCreate(false)}>
                <X className="w-5 h-5 text-white/70" />
              </button>
            </div>
            <input
              type="text"
              required
              maxLength={60}
              value={boardName}
              onChange={(e) => setBoardName(e.target.value)}
              placeholder={t('saved.boardPlaceholder')}
              className="w-full h-12 rounded-2xl bg-[#0A0A0A] border border-white/15 px-4 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
            />
            <input
              type="text"
              maxLength={200}
              value={boardDesc}
              onChange={(e) => setBoardDesc(e.target.value)}
              placeholder={t('saved.boardDescPlaceholder')}
              className="w-full h-12 rounded-2xl bg-[#0A0A0A] border border-white/15 px-4 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
            />
            <button
              type="submit"
              className="w-full h-12 rounded-2xl bg-gold-gradient text-[#0A0A0A] font-semibold text-sm"
            >
              {t('saved.createBoard')}
            </button>
          </form>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(boardToDelete)}
        itemName={boardToDelete?.name}
        loading={deleting}
        onCancel={() => setBoardToDelete(null)}
        onConfirm={confirmDeleteBoard}
      />
    </main>
  );
};

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { INITIAL_PREVIEW_IDEAS, mergeWithSeedRoundRobin } from '../data/seedIdeas';
import {
  assignSavedToBoard,
  createBoard,
  deleteBoard,
  fetchApprovedIdeas,
  fetchNotifications,
  fetchUserBoards,
  fetchUserLikes,
  fetchUserSavedIdeas,
  markAllNotificationsRead,
  toggleLikeIdea,
  toggleSaveIdea,
} from '../services/ideasService';
import { Board, Idea, NotificationItem, SavedIdea } from '../types';
import { useAuth } from './AuthContext';

interface IdeasContextValue {
  ideas: Idea[];
  loadingIdeas: boolean;
  boards: Board[];
  savedIdeas: SavedIdea[];
  savedIds: Set<string>;
  likedIds: Set<string>;
  notifications: NotificationItem[];
  unreadCount: number;
  hasSavedOnce: boolean;
  canShowInstallBanner: boolean;
  toast: string | null;
  showToast: (message: string) => void;
  reloadIdeas: () => Promise<void>;
  reloadUserCollections: () => Promise<void>;
  reloadNotifications: () => Promise<void>;
  markAllRead: () => Promise<void>;
  handleToggleSave: (idea: Idea, boardId?: string) => Promise<boolean>;
  handleToggleLike: (idea: Idea) => Promise<boolean>;
  handleCreateBoard: (name: string, description?: string) => Promise<Board | null>;
  handleDeleteBoard: (boardId: string) => Promise<void>;
  handleAssignBoard: (ideaId: string, boardId: string, imageUrl: string) => Promise<void>;
  getIdeaById: (id: string) => Idea | undefined;
}

const IdeasContext = createContext<IdeasContextValue | null>(null);

export const IdeasProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { firebaseUser, profile, authReady } = useAuth();
  const [ideas, setIdeas] = useState<Idea[]>(INITIAL_PREVIEW_IDEAS);
  const [loadingIdeas, setLoadingIdeas] = useState(true);
  const [boards, setBoards] = useState<Board[]>([]);
  const [savedIdeas, setSavedIdeas] = useState<SavedIdea[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [hasSavedOnce, setHasSavedOnce] = useState(false);
  const [dwelled20s, setDwelled20s] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  // Show PWA install banner ONLY after 20s in feed or after first save
  useEffect(() => {
    const timer = window.setTimeout(() => setDwelled20s(true), 20000);
    return () => window.clearTimeout(timer);
  }, []);

  const reloadIdeas = useCallback(async () => {
    setLoadingIdeas(true);
    try {
      const realIdeas = await fetchApprovedIdeas(100);
      setIdeas(mergeWithSeedRoundRobin(realIdeas));
    } catch {
      setIdeas(INITIAL_PREVIEW_IDEAS);
    } finally {
      setLoadingIdeas(false);
    }
  }, []);

  const reloadUserCollections = useCallback(async () => {
    if (!firebaseUser) {
      setBoards([]);
      setSavedIdeas([]);
      setLikedIds(new Set());
      return;
    }
    const [b, s, l] = await Promise.all([
      fetchUserBoards(firebaseUser.uid),
      fetchUserSavedIdeas(firebaseUser.uid),
      fetchUserLikes(firebaseUser.uid),
    ]);
    setBoards(b);
    setSavedIdeas(s);
    setLikedIds(l);
  }, [firebaseUser]);

  const reloadNotifications = useCallback(async () => {
    if (!firebaseUser) {
      setNotifications([]);
      return;
    }
    const list = await fetchNotifications(firebaseUser.uid);
    setNotifications(list);
  }, [firebaseUser]);

  useEffect(() => {
    void reloadIdeas();
  }, [reloadIdeas]);

  useEffect(() => {
    if (authReady) {
      void reloadUserCollections();
      void reloadNotifications();
    }
  }, [authReady, reloadUserCollections, reloadNotifications]);

  const savedIds = new Set(savedIdeas.map((s) => s.ideaId));
  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    await markAllNotificationsRead(notifications);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleToggleSave = async (idea: Idea, boardId = ''): Promise<boolean> => {
    if (!profile) {
      showToast('Crea tu cuenta para guardar esta idea');
      return false;
    }
    const existingSaved = savedIdeas.find((s) => s.ideaId === idea.id);
    const currentlySaved = Boolean(existingSaved);
    const prevBoardId = existingSaved?.boardId || '';
    try {
      const nowSaved = await toggleSaveIdea(
        profile,
        idea,
        boardId,
        currentlySaved,
        prevBoardId
      );
      if (nowSaved) {
        setHasSavedOnce(true);
        const nextSaved: SavedIdea[] = [
          {
            id: `${profile.uid}_${idea.id}`,
            userId: profile.uid,
            ideaId: idea.id,
            boardId,
            ideaTitle: idea.title,
            ideaImageUrl: idea.imageUrl,
            ideaCategory: idea.category,
          },
          ...savedIdeas.filter((s) => s.ideaId !== idea.id),
        ];
        setSavedIdeas(nextSaved);
        setIdeas((prev) =>
          prev.map((i) =>
            i.id === idea.id ? { ...i, savesCount: (i.savesCount || 0) + 1 } : i
          )
        );
        setBoards((prev) =>
          prev.map((b) => ({
            ...b,
            ideasCount: nextSaved.filter((s) => s.boardId === b.id).length,
            coverUrl: b.id === boardId && boardId ? idea.imageUrl : b.coverUrl,
          }))
        );
        showToast(boardId ? 'Guardada en tu tablero' : 'Idea guardada');
      } else {
        const nextSaved = savedIdeas.filter((s) => s.ideaId !== idea.id);
        setSavedIdeas(nextSaved);
        setIdeas((prev) =>
          prev.map((i) =>
            i.id === idea.id ? { ...i, savesCount: Math.max(0, (i.savesCount || 0) - 1) } : i
          )
        );
        setBoards((prev) =>
          prev.map((b) => ({
            ...b,
            ideasCount: nextSaved.filter((s) => s.boardId === b.id).length,
          }))
        );
        showToast('Eliminada de guardados');
      }
      return nowSaved;
    } catch {
      showToast('No se pudo actualizar. Reintenta.');
      return currentlySaved;
    }
  };

  const handleToggleLike = async (idea: Idea): Promise<boolean> => {
    if (!profile) {
      showToast('Crea tu cuenta para dar me gusta');
      return false;
    }
    const currentlyLiked = likedIds.has(idea.id);
    try {
      const nowLiked = await toggleLikeIdea(profile, idea, currentlyLiked);
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (nowLiked) next.add(idea.id);
        else next.delete(idea.id);
        return next;
      });
      setIdeas((prev) =>
        prev.map((i) =>
          i.id === idea.id
            ? { ...i, likesCount: Math.max(0, (i.likesCount || 0) + (nowLiked ? 1 : -1)) }
            : i
        )
      );
      return nowLiked;
    } catch {
      showToast('No se pudo actualizar el me gusta.');
      return currentlyLiked;
    }
  };

  const handleCreateBoard = async (name: string, description = ''): Promise<Board | null> => {
    if (!profile) return null;
    try {
      const board = await createBoard(profile.uid, name, description);
      setBoards((prev) => [board, ...prev]);
      showToast(`Tablero "${board.name}" creado`);
      return board;
    } catch {
      showToast('No se pudo crear el tablero');
      return null;
    }
  };

  const handleDeleteBoard = async (boardId: string) => {
    await deleteBoard(boardId);
    setBoards((prev) => prev.filter((b) => b.id !== boardId));
    setSavedIdeas((prev) => prev.map((s) => (s.boardId === boardId ? { ...s, boardId: '' } : s)));
    showToast('Tablero eliminado');
  };

  const handleAssignBoard = async (ideaId: string, newBoardId: string, imageUrl: string) => {
    if (!profile) return;
    const existingSaved = savedIdeas.find((s) => s.ideaId === ideaId);
    const prevBoardId = existingSaved?.boardId || '';
    if (prevBoardId === newBoardId) return;

    const changed = await assignSavedToBoard(
      `${profile.uid}_${ideaId}`,
      prevBoardId,
      newBoardId,
      imageUrl
    );
    if (!changed) return;

    const nextSaved = savedIdeas.map((s) =>
      s.ideaId === ideaId ? { ...s, boardId: newBoardId } : s
    );
    setSavedIdeas(nextSaved);
    setBoards((prev) =>
      prev.map((b) => ({
        ...b,
        ideasCount: nextSaved.filter((s) => s.boardId === b.id).length,
        coverUrl: b.id === newBoardId && newBoardId ? imageUrl : b.coverUrl,
      }))
    );
    showToast('Movida al tablero');
  };

  const getIdeaById = useCallback(
    (id: string) => ideas.find((i) => i.id === id),
    [ideas]
  );

  return (
    <IdeasContext.Provider
      value={{
        ideas,
        loadingIdeas,
        boards,
        savedIdeas,
        savedIds,
        likedIds,
        notifications,
        unreadCount,
        hasSavedOnce,
        canShowInstallBanner: dwelled20s || hasSavedOnce,
        toast,
        showToast,
        reloadIdeas,
        reloadUserCollections,
        reloadNotifications,
        markAllRead,
        handleToggleSave,
        handleToggleLike,
        handleCreateBoard,
        handleDeleteBoard,
        handleAssignBoard,
        getIdeaById,
      }}
    >
      {children}
    </IdeasContext.Provider>
  );
};

export function useIdeas() {
  const ctx = useContext(IdeasContext);
  if (!ctx) throw new Error('useIdeas debe usarse dentro de IdeasProvider');
  return ctx;
}

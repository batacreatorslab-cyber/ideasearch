import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError } from '../lib/firebase';
import { CATEGORY_FALLBACKS, SEED_IDEAS } from '../data/seedIdeas';
import {
  Board,
  Category,
  CommentItem,
  Continent,
  Idea,
  IdeaStatus,
  NotificationItem,
  NotificationType,
  OperationType,
  ReportItem,
  SavedIdea,
  SeedStatus,
  UserProfile,
} from '../types';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// Notification helper (never notifies self)
async function createNotification(
  recipientId: string,
  actor: Pick<UserProfile, 'uid' | 'displayName' | 'avatarUrl'>,
  type: NotificationType,
  message: string,
  ideaId = '',
  ideaThumb = ''
): Promise<void> {
  if (!recipientId || recipientId === actor.uid || recipientId === 'ideasearch_oficial') {
    return;
  }
  const id = makeId('notif');
  try {
    await setDoc(doc(db, 'notifications', id), {
      id,
      recipientId,
      actorId: actor.uid,
      actorName: actor.displayName.slice(0, 80),
      actorAvatar: (actor.avatarUrl || '/logo-sm.webp').slice(0, 45000),
      type,
      message: message.slice(0, 200),
      ideaId: ideaId.slice(0, 128),
      ideaThumb: ideaThumb.slice(0, 45000),
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking notification failure should not break primary action
  }
}

// IDEAS
export async function fetchApprovedIdeas(maxItems = 80): Promise<Idea[]> {
  try {
    const q = query(
      collection(db, 'ideas'),
      where('status', '==', 'approved'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Idea)
      .sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return (b.savesCount || 0) - (a.savesCount || 0);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'ideas');
  }
}

export async function fetchIdeaById(ideaId: string): Promise<Idea | null> {
  try {
    const snap = await getDoc(doc(db, 'ideas', ideaId));
    return snap.exists() ? (snap.data() as Idea) : null;
  } catch {
    return null;
  }
}

export async function fetchIdeaFullMedia(ideaId: string): Promise<string | null> {
  try {
    const snap = await getDoc(doc(db, 'ideaMedia', ideaId));
    if (snap.exists()) {
      const data = snap.data() as { dataUrl?: string };
      return data.dataUrl || null;
    }
    return null;
  } catch {
    return null;
  }
}

export async function incrementIdeaView(ideaId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'ideas', ideaId), {
      viewsCount: increment(1),
    });
  } catch {
    // Ignore when unauthenticated or seed idea
  }
}

export async function fetchUserIdeas(uid: string): Promise<Idea[]> {
  try {
    const q = query(collection(db, 'ideas'), where('authorId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Idea);
  } catch {
    return [];
  }
}

export async function fetchUserProfileById(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch {
    return null;
  }
}

export interface CreateIdeaPayload {
  title: string;
  description: string;
  category: Category;
  subcategory: string;
  continent?: Continent;
  country?: string;
  city: string;
  thumbUrl: string;
  fullMediaUrl?: string;
  boardId?: string;
  featured?: boolean;
  isAdmin?: boolean;
}

export async function createIdea(
  profile: UserProfile,
  input: CreateIdeaPayload
): Promise<Idea> {
  const id = makeId('idea');
  const hasSeparateMedia = Boolean(input.fullMediaUrl && input.fullMediaUrl !== input.thumbUrl);

  const payload = {
    id,
    title: input.title.trim().slice(0, 120),
    description: input.description.trim().slice(0, 600),
    category: input.category,
    subcategory: input.subcategory.trim().slice(0, 60),
    continent: (input.continent || 'África') as Continent,
    country: (input.country || '').trim().slice(0, 80),
    city: (input.city || '').trim().slice(0, 80),
    imageUrl: input.thumbUrl.slice(0, 45000),
    fallbackImageUrl: CATEGORY_FALLBACKS[input.category],
    hasMedia: hasSeparateMedia,
    boardId: (input.boardId || '').slice(0, 128),
    authorId: profile.uid,
    authorName: profile.displayName.slice(0, 80),
    authorUsername: profile.username.slice(0, 40),
    authorAvatar: (profile.avatarUrl || '/logo-sm.webp').slice(0, 45000),
    authorVerified: Boolean(profile.verified || profile.role === 'admin'),
    status: 'approved' as IdeaStatus,
    featured: Boolean(input.isAdmin && input.featured),
    likesCount: 0,
    savesCount: 0,
    viewsCount: 0,
    commentsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'ideas', id), payload);

    // Save high-resolution WebP separately in ideaMedia/{id} (<200KB)
    if (hasSeparateMedia && input.fullMediaUrl && input.fullMediaUrl.length < 199000) {
      await setDoc(doc(db, 'ideaMedia', id), {
        ideaId: id,
        authorId: profile.uid,
        dataUrl: input.fullMediaUrl,
        createdAt: serverTimestamp(),
      });
    }

    await updateDoc(doc(db, 'users', profile.uid), {
      ideasCount: increment(1),
      updatedAt: serverTimestamp(),
    }).catch(() => {});

    if (input.boardId) {
      await updateDoc(doc(db, 'boards', input.boardId), {
        coverUrl: input.thumbUrl.slice(0, 45000),
        ideasCount: increment(1),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    return {
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `ideas/${id}`);
  }
}

export async function updateIdea(
  ideaId: string,
  updates: Partial<{
    title: string;
    description: string;
    category: Category;
    city: string;
    status: IdeaStatus;
    featured: boolean;
  }>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'ideas', ideaId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `ideas/${ideaId}`);
  }
}

export async function deleteIdea(ideaId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'ideas', ideaId));
    await deleteDoc(doc(db, 'ideaMedia', ideaId)).catch(() => {});
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `ideas/${ideaId}`);
  }
}

// LIKES
export async function fetchUserLikes(uid: string): Promise<Set<string>> {
  try {
    const q = query(collection(db, 'likes'), where('userId', '==', uid), limit(200));
    const snap = await getDocs(q);
    return new Set(snap.docs.map((d) => (d.data() as { ideaId: string }).ideaId));
  } catch {
    return new Set();
  }
}

export async function toggleLikeIdea(
  actor: UserProfile,
  idea: Idea,
  currentlyLiked: boolean
): Promise<boolean> {
  const likeId = `${actor.uid}_${idea.id}`;
  try {
    if (currentlyLiked) {
      await deleteDoc(doc(db, 'likes', likeId));
      if (!idea.isSeed) {
        await updateDoc(doc(db, 'ideas', idea.id), {
          likesCount: increment(-1),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      return false;
    } else {
      await setDoc(doc(db, 'likes', likeId), {
        id: likeId,
        userId: actor.uid,
        ideaId: idea.id,
        createdAt: serverTimestamp(),
      });
      if (!idea.isSeed) {
        await updateDoc(doc(db, 'ideas', idea.id), {
          likesCount: increment(1),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      await createNotification(
        idea.authorId,
        actor,
        'like',
        `A ${actor.displayName} le gustó tu idea`,
        idea.id,
        idea.imageUrl
      );
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `likes/${likeId}`);
  }
}

// BOARDS
export async function fetchUserBoards(uid: string): Promise<Board[]> {
  try {
    const q = query(collection(db, 'boards'), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Board);
  } catch {
    return [];
  }
}

export async function createBoard(
  uid: string,
  name: string,
  description = '',
  isPrivate = false
): Promise<Board> {
  const id = makeId('board');
  const payload = {
    id,
    ownerId: uid,
    name: name.trim().slice(0, 60),
    description: description.trim().slice(0, 200),
    coverUrl: '',
    ideasCount: 0,
    isPrivate,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'boards', id), payload);
  return { ...payload, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
}

export async function deleteBoard(boardId: string): Promise<void> {
  await deleteDoc(doc(db, 'boards', boardId));
}

// SAVED IDEAS
export async function fetchUserSavedIdeas(uid: string): Promise<SavedIdea[]> {
  try {
    const q = query(collection(db, 'savedIdeas'), where('userId', '==', uid), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SavedIdea);
  } catch {
    return [];
  }
}

export async function toggleSaveIdea(
  actor: UserProfile,
  idea: Idea,
  boardId = '',
  isCurrentlySaved = false,
  prevBoardId = ''
): Promise<boolean> {
  const saveId = `${actor.uid}_${idea.id}`;
  try {
    if (isCurrentlySaved) {
      await deleteDoc(doc(db, 'savedIdeas', saveId));
      if (!idea.isSeed) {
        await updateDoc(doc(db, 'ideas', idea.id), {
          savesCount: increment(-1),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      if (prevBoardId) {
        await updateDoc(doc(db, 'boards', prevBoardId), {
          ideasCount: increment(-1),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      await updateDoc(doc(db, 'users', actor.uid), {
        savedCount: increment(-1),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      return false;
    } else {
      await setDoc(doc(db, 'savedIdeas', saveId), {
        id: saveId,
        userId: actor.uid,
        ideaId: idea.id,
        boardId: boardId.slice(0, 128),
        ideaTitle: idea.title.slice(0, 120),
        ideaImageUrl: idea.imageUrl.slice(0, 45000),
        ideaCategory: idea.category.slice(0, 60),
        createdAt: serverTimestamp(),
      });
      if (!idea.isSeed) {
        await updateDoc(doc(db, 'ideas', idea.id), {
          savesCount: increment(1),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      if (boardId) {
        await updateDoc(doc(db, 'boards', boardId), {
          coverUrl: idea.imageUrl.slice(0, 45000),
          ideasCount: increment(1),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      await updateDoc(doc(db, 'users', actor.uid), {
        savedCount: increment(1),
        updatedAt: serverTimestamp(),
      }).catch(() => {});

      await createNotification(
        idea.authorId,
        actor,
        'save',
        `${actor.displayName} guardó tu idea "${idea.title}"`,
        idea.id,
        idea.imageUrl
      );
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `savedIdeas/${saveId}`);
  }
}

export async function assignSavedToBoard(
  saveId: string,
  prevBoardId: string,
  newBoardId: string,
  ideaImageUrl: string
): Promise<boolean> {
  if (prevBoardId === newBoardId) return false;
  await updateDoc(doc(db, 'savedIdeas', saveId), { boardId: newBoardId });
  if (prevBoardId) {
    await updateDoc(doc(db, 'boards', prevBoardId), {
      ideasCount: increment(-1),
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }
  if (newBoardId) {
    await updateDoc(doc(db, 'boards', newBoardId), {
      coverUrl: ideaImageUrl.slice(0, 45000),
      ideasCount: increment(1),
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }
  return true;
}

// FOLLOWS
export async function checkIsFollowing(followerId: string, targetId: string): Promise<boolean> {
  if (!followerId || !targetId || followerId === targetId) return false;
  try {
    const snap = await getDoc(doc(db, 'follows', `${followerId}_${targetId}`));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function toggleFollowUser(
  actor: UserProfile,
  targetId: string,
  currentlyFollowing: boolean
): Promise<boolean> {
  if (actor.uid === targetId) return false;
  const followId = `${actor.uid}_${targetId}`;
  try {
    if (currentlyFollowing) {
      await deleteDoc(doc(db, 'follows', followId));
      await updateDoc(doc(db, 'users', actor.uid), {
        followingCount: increment(-1),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      if (targetId !== 'ideasearch_oficial') {
        await updateDoc(doc(db, 'users', targetId), {
          followersCount: increment(-1),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      return false;
    } else {
      await setDoc(doc(db, 'follows', followId), {
        id: followId,
        followerId: actor.uid,
        targetId,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'users', actor.uid), {
        followingCount: increment(1),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      if (targetId !== 'ideasearch_oficial') {
        await updateDoc(doc(db, 'users', targetId), {
          followersCount: increment(1),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      await createNotification(
        targetId,
        actor,
        'follow',
        `${actor.displayName} empezó a seguirte`
      );
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `follows/${followId}`);
  }
}

// COMMENTS
export async function fetchCommentsForIdea(ideaId: string): Promise<CommentItem[]> {
  try {
    const q = query(collection(db, 'comments'), where('ideaId', '==', ideaId), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CommentItem);
  } catch {
    return [];
  }
}

export async function addComment(
  actor: UserProfile,
  idea: Idea,
  text: string
): Promise<CommentItem> {
  const id = makeId('cmt');
  const payload = {
    id,
    ideaId: idea.id,
    authorId: actor.uid,
    authorName: actor.displayName.slice(0, 80),
    authorAvatar: (actor.avatarUrl || '/logo-sm.webp').slice(0, 45000),
    text: text.trim().slice(0, 500),
    likesCount: 0,
    createdAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'comments', id), payload);
  if (!idea.isSeed) {
    await updateDoc(doc(db, 'ideas', idea.id), {
      commentsCount: increment(1),
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }
  await createNotification(
    idea.authorId,
    actor,
    'comment',
    `${actor.displayName} comentó: "${text.trim().slice(0, 60)}"`,
    idea.id,
    idea.imageUrl
  );
  return { ...payload, createdAt: new Date().toISOString() };
}

export async function deleteComment(commentId: string, idea: Idea): Promise<void> {
  await deleteDoc(doc(db, 'comments', commentId));
  if (!idea.isSeed) {
    await updateDoc(doc(db, 'ideas', idea.id), {
      commentsCount: increment(-1),
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }
}

export async function toggleLikeComment(
  uid: string,
  commentId: string,
  currentlyLiked: boolean
): Promise<boolean> {
  const likeId = `${uid}_${commentId}`;
  if (currentlyLiked) {
    await deleteDoc(doc(db, 'commentLikes', likeId));
    await updateDoc(doc(db, 'comments', commentId), { likesCount: increment(-1) }).catch(() => {});
    return false;
  } else {
    await setDoc(doc(db, 'commentLikes', likeId), { id: likeId, userId: uid, commentId });
    await updateDoc(doc(db, 'comments', commentId), { likesCount: increment(1) }).catch(() => {});
    return true;
  }
}

export async function fetchUserCommentLikes(uid: string): Promise<Set<string>> {
  try {
    const q = query(collection(db, 'commentLikes'), where('userId', '==', uid), limit(150));
    const snap = await getDocs(q);
    return new Set(snap.docs.map((d) => (d.data() as { commentId: string }).commentId));
  } catch {
    return new Set();
  }
}

// REPORTS
export async function reportIdea(
  uid: string,
  idea: Idea,
  reason: string
): Promise<void> {
  const id = makeId('rep');
  await setDoc(doc(db, 'reports', id), {
    id,
    ideaId: idea.id,
    ideaTitle: idea.title.slice(0, 120),
    ideaThumb: idea.imageUrl.slice(0, 45000),
    reporterId: uid,
    reason: reason.trim().slice(0, 200),
    status: 'open',
    createdAt: serverTimestamp(),
  });
}

// NOTIFICATIONS
export async function fetchNotifications(uid: string): Promise<NotificationItem[]> {
  try {
    const q = query(
      collection(db, 'notifications'),
      where('recipientId', '==', uid),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as NotificationItem)
      .sort((a, b) => {
        const ta = a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt ? (a.createdAt as { toMillis: () => number }).toMillis() : 0;
        const tb = b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt ? (b.createdAt as { toMillis: () => number }).toMillis() : 0;
        return tb - ta;
      });
  } catch {
    return [];
  }
}

export async function markAllNotificationsRead(items: NotificationItem[]): Promise<void> {
  const unread = items.filter((n) => !n.read);
  if (unread.length === 0) return;
  const batch = writeBatch(db);
  for (const n of unread) {
    batch.update(doc(db, 'notifications', n.id), { read: true });
  }
  await batch.commit().catch(() => {});
}

// ADMIN
export async function fetchAllIdeasForAdmin(): Promise<Idea[]> {
  const snap = await getDocs(query(collection(db, 'ideas'), limit(150)));
  return snap.docs.map((d) => d.data() as Idea);
}

export async function fetchAllUsersForAdmin(): Promise<UserProfile[]> {
  const snap = await getDocs(query(collection(db, 'users'), limit(120)));
  return snap.docs.map((d) => d.data() as UserProfile);
}

export async function fetchAllReportsForAdmin(): Promise<ReportItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reports'), limit(80)));
    return snap.docs.map((d) => d.data() as ReportItem);
  } catch {
    return [];
  }
}

export async function resolveReport(reportId: string): Promise<void> {
  await deleteDoc(doc(db, 'reports', reportId));
}

export async function toggleUserVerified(uid: string, verified: boolean): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { verified, updatedAt: serverTimestamp() });
}

export async function updateUserRole(uid: string, role: 'user' | 'admin'): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { role, updatedAt: serverTimestamp() });
}

export async function fetchSeedStatus(): Promise<SeedStatus | null> {
  try {
    const snap = await getDoc(doc(db, 'meta', 'seedStatus'));
    return snap.exists() ? (snap.data() as SeedStatus) : null;
  } catch {
    return null;
  }
}

export async function fetchAdminStats(): Promise<{
  totalUsers: number;
  totalIdeas: number;
  totalSaves: number;
  totalReports: number;
}> {
  try {
    const [u, i, s, r] = await Promise.all([
      getCountFromServer(collection(db, 'users')),
      getCountFromServer(collection(db, 'ideas')),
      getCountFromServer(collection(db, 'savedIdeas')),
      getCountFromServer(collection(db, 'reports')),
    ]);
    return {
      totalUsers: u.data().count,
      totalIdeas: i.data().count,
      totalSaves: s.data().count,
      totalReports: r.data().count,
    };
  } catch {
    return { totalUsers: 0, totalIdeas: 0, totalSaves: 0, totalReports: 0 };
  }
}

export async function seedSampleIdeasOnce(adminProfile: UserProfile): Promise<{
  inserted: number;
  alreadySeeded: boolean;
}> {
  const statusRef = doc(db, 'meta', 'seedStatus');
  const existingStatus = await getDoc(statusRef);
  if (existingStatus.exists() && (existingStatus.data() as SeedStatus).seeded) {
    return { inserted: 0, alreadySeeded: true };
  }

  const batch = writeBatch(db);
  let inserted = 0;

  for (const item of SEED_IDEAS) {
    const docRef = doc(db, 'ideas', item.id);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      batch.set(docRef, {
        id: item.id,
        title: item.title,
        description: item.description,
        category: item.category,
        subcategory: item.subcategory,
        continent: item.continent,
        country: item.country,
        city: item.city,
        imageUrl: item.imageUrl,
        fallbackImageUrl: item.fallbackImageUrl,
        hasMedia: false,
        boardId: '',
        authorId: adminProfile.uid,
        authorName: 'IdeaSearch Oficial',
        authorUsername: '@ideasearch',
        authorAvatar: '/logo-sm.webp',
        authorVerified: true,
        status: 'approved',
        featured: item.featured,
        likesCount: item.likesCount,
        savesCount: item.savesCount,
        viewsCount: item.viewsCount,
        commentsCount: 0,
        seedKey: item.seedKey,
        aspectClass: item.aspectClass,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      inserted += 1;
    }
  }

  batch.set(statusRef, {
    seeded: true,
    count: SEED_IDEAS.length,
    seededAt: serverTimestamp(),
    seededBy: adminProfile.uid,
  });

  await batch.commit();
  return { inserted, alreadySeeded: false };
}

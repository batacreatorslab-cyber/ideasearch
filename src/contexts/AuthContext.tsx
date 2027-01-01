import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromCache,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { UserProfile } from '../types';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    email: string,
    password: string,
    displayName: string,
    username: string,
    city: string
  ) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (updates: {
    displayName: string;
    username: string;
    bio: string;
    city: string;
    avatarUrl: string;
    tagline?: string;
  }) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function sanitizeUsername(raw: string, fallbackEmail = ''): string {
  const base = (raw || fallbackEmail.split('@')[0] || 'usuario')
    .replace(/^@+/, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 24);
  return base || 'usuario';
}

const BOOTSTRAP_ADMIN_EMAIL = 'nexustech.bata@gmail.com';

function isVerifiedBootstrapAdmin(user: User): boolean {
  return Boolean(
    user.email &&
      user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL &&
      user.emailVerified
  );
}

function isOfflineFirestoreError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = 'code' in err ? String((err as { code?: unknown }).code) : '';
  const msg = 'message' in err ? String((err as { message?: unknown }).message) : '';
  return (
    code === 'unavailable' ||
    code === 'failed-precondition' ||
    /offline|unavailable|network/i.test(msg)
  );
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const loadOrCreateProfile = useCallback(
    async (
      user: User,
      preferredName?: string,
      preferredUsername?: string,
      preferredCity = 'Bata'
    ): Promise<boolean> => {
      const userRef = doc(db, 'users', user.uid);
      let snap;
      let usedOfflineCache = false;
      try {
        snap = await getDoc(userRef);
      } catch (err) {
        if (!isOfflineFirestoreError(err)) throw err;
        try {
          snap = await getDocFromCache(userRef);
          usedOfflineCache = true;
        } catch {
          // Offline with no cached profile yet: keep UI usable without logging an error
          // and never grant admin rights unless email is verified bootstrap admin.
          const bootstrapAdmin = isVerifiedBootstrapAdmin(user);
          const slug = sanitizeUsername(preferredUsername || user.displayName || '', user.email || '');
          setProfile((prev) =>
            prev && prev.uid === user.uid
              ? prev
              : {
                  uid: user.uid,
                  displayName: (
                    preferredName ||
                    user.displayName ||
                    user.email?.split('@')[0] ||
                    'Usuario'
                  ).slice(0, 80),
                  username: `@${slug}`,
                  avatarUrl: (user.photoURL || '/logo-sm.webp').slice(0, 45000),
                  bio: '',
                  city: (preferredCity || '').slice(0, 80),
                  tagline: '',
                  badge: '',
                  role: bootstrapAdmin ? 'admin' : 'user',
                  verified: bootstrapAdmin,
                  followersCount: 0,
                  followingCount: 0,
                  ideasCount: 0,
                  savedCount: 0,
                }
          );
          return false;
        }
      }
      if (snap.exists()) {
        const data = snap.data() as UserProfile & { handle?: string; photoURL?: string };
        const bootstrapAdmin = isVerifiedBootstrapAdmin(user);
        const resolvedRole: 'admin' | 'user' =
          data.role === 'admin' || bootstrapAdmin ? 'admin' : 'user';
        const resolvedVerified = Boolean(
          data.verified || resolvedRole === 'admin'
        );

        if (!usedOfflineCache && bootstrapAdmin && (data.role !== 'admin' || !data.verified)) {
          await updateDoc(userRef, {
            role: 'admin',
            verified: true,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }

        // Normalize legacy profile shape seamlessly
        const normalized: UserProfile = {
          uid: data.uid,
          displayName: data.displayName || user.displayName || 'Usuario',
          username: data.username || data.handle || `@${sanitizeUsername('', user.email || '')}`,
          avatarUrl: data.avatarUrl || data.photoURL || user.photoURL || '/logo-sm.webp',
          bio: data.bio || '',
          city: data.city || 'Bata',
          tagline: data.tagline || '',
          badge: data.badge || '',
          role: resolvedRole,
          verified: resolvedVerified,
          followersCount: data.followersCount || 0,
          followingCount: data.followingCount || 0,
          ideasCount: data.ideasCount || 0,
          savedCount: data.savedCount || 0,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
        setProfile(normalized);
        return !usedOfflineCache;
      }

      if (usedOfflineCache) {
        return false;
      }

      const displayName = (
        preferredName ||
        user.displayName ||
        user.email?.split('@')[0] ||
        'Usuario'
      ).slice(0, 80);

      let slug = sanitizeUsername(preferredUsername || displayName, user.email || '');
      // Ensure uniqueness in /usernames/{slug}
      const existingUsername = await getDoc(doc(db, 'usernames', slug)).catch(() => null);
      if (existingUsername?.exists()) {
        slug = `${slug}${Math.floor(100 + Math.random() * 900)}`;
      }
      const username = `@${slug}`;

      const bootstrapAdmin = isVerifiedBootstrapAdmin(user);

      const newProfile: UserProfile = {
        uid: user.uid,
        displayName,
        username,
        avatarUrl: (user.photoURL || '/logo-sm.webp').slice(0, 45000),
        bio: '',
        city: (preferredCity || 'Bata').slice(0, 80),
        tagline: '',
        badge: '',
        role: bootstrapAdmin ? 'admin' : 'user',
        verified: bootstrapAdmin,
        followersCount: 0,
        followingCount: 0,
        ideasCount: 0,
        savedCount: 0,
      };

      await setDoc(userRef, {
        ...newProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'userPrivate', user.uid), {
        uid: user.uid,
        email: (user.email || '').slice(0, 200),
        createdAt: serverTimestamp(),
      }).catch(() => {});

      await setDoc(doc(db, 'usernames', slug), {
        uid: user.uid,
        username,
        createdAt: serverTimestamp(),
      }).catch(() => {});

      setProfile({
        ...newProfile,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      return true;
    },
    []
  );

  useEffect(() => {
    let active = true;
    let retryTimer: number | undefined;
    let currentUser: User | null = null;
    let needsRetry = false;

    const hydrate = async (user: User, allowRetry: boolean) => {
      try {
        const synced = await loadOrCreateProfile(user);
        if (!active) return;
        needsRetry = !synced;
        if (!synced && allowRetry) {
          window.clearTimeout(retryTimer);
          retryTimer = window.setTimeout(() => {
            if (active && currentUser && navigator.onLine) {
              void hydrate(currentUser, false);
            }
          }, 3000);
        }
      } catch (err) {
        if (!isOfflineFirestoreError(err)) {
          console.error('Error hydrating profile:', err);
        }
      }
    };

    const handleOnline = () => {
      if (active && currentUser && needsRetry) {
        void hydrate(currentUser, false);
      }
    };

    window.addEventListener('online', handleOnline);

    const unsub = onAuthStateChanged(auth, async (user) => {
      currentUser = user;
      setFirebaseUser(user);
      if (user) {
        await hydrate(user, true);
      } else {
        needsRetry = false;
        setProfile(null);
      }
      if (active) setAuthReady(true);
    });

    return () => {
      active = false;
      window.clearTimeout(retryTimer);
      window.removeEventListener('online', handleOnline);
      unsub();
    };
  }, [loadOrCreateProfile]);

  // Admin strictly from Firestore role == 'admin' (bootstrap only for verified admin email)
  const isAdmin = Boolean(firebaseUser && profile?.role === 'admin');

  const loginWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    await loadOrCreateProfile(cred.user);
  };

  const registerWithEmail = async (
    email: string,
    password: string,
    displayName: string,
    rawUsername: string,
    city = 'Bata'
  ) => {
    const slug = sanitizeUsername(rawUsername, email);
    const taken = await getDoc(doc(db, 'usernames', slug)).catch(() => null);
    if (taken?.exists()) {
      throw new Error('username-taken');
    }

    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 80) });
    await loadOrCreateProfile(cred.user, displayName.trim(), slug, city.trim());
  };

  const loginWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    await loadOrCreateProfile(cred.user);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
  };

  const updateUserProfile = async (updates: {
    displayName: string;
    username: string;
    bio: string;
    city: string;
    avatarUrl: string;
    tagline?: string;
  }) => {
    if (!firebaseUser || !profile) return;
    const slug = sanitizeUsername(updates.username, '');
    const cleanUsername = `@${slug}`;
    await updateDoc(doc(db, 'users', firebaseUser.uid), {
      displayName: updates.displayName.trim().slice(0, 80),
      username: cleanUsername.slice(0, 40),
      bio: updates.bio.trim().slice(0, 240),
      city: updates.city.trim().slice(0, 80),
      avatarUrl: updates.avatarUrl.slice(0, 45000),
      tagline: (updates.tagline || '').trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
    setProfile({
      ...profile,
      displayName: updates.displayName.trim().slice(0, 80),
      username: cleanUsername.slice(0, 40),
      bio: updates.bio.trim().slice(0, 240),
      city: updates.city.trim().slice(0, 80),
      avatarUrl: updates.avatarUrl.slice(0, 45000),
      tagline: (updates.tagline || '').trim().slice(0, 120),
    });
  };

  const refreshProfile = async () => {
    if (!firebaseUser) return;
    await loadOrCreateProfile(firebaseUser);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        isAdmin,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        resetPassword,
        logout,
        updateUserProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}

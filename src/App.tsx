import React, { Suspense, lazy, useCallback, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { BottomNav } from './components/BottomNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineBanner } from './components/OfflineBanner';
import { Onboarding } from './components/Onboarding';
import { SplashScreen } from './components/SplashScreen';
import { TopHeader } from './components/TopHeader';
import { AuthProvider } from './contexts/AuthContext';
import { IdeasProvider, useIdeas } from './contexts/IdeasContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { HomePage } from './pages/HomePage';
import { IdeaDetailPage } from './pages/IdeaDetailPage';
import { SearchPage } from './pages/SearchPage';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const CreateIdeaPage = lazy(() =>
  import('./pages/CreateIdeaPage').then((m) => ({ default: m.CreateIdeaPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const SavedPage = lazy(() =>
  import('./pages/SavedPage').then((m) => ({ default: m.SavedPage }))
);

const ONBOARDING_STORAGE_KEY = 'ideasearch_onboarding_done';

const readOnboardingDone = (): boolean => {
  try {
    return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

const RouteFallback: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center bg-[#0A0A0A]">
    <div
      role="status"
      aria-label="Cargando pantalla"
      className="w-8 h-8 rounded-full border-2 border-[#D4AF37]/25 border-t-[#D4AF37] animate-spin"
    />
  </div>
);

const ToastBanner: React.FC = () => {
  const { toast } = useIdeas();
  if (!toast) return null;
  return (
    <div
      role="status"
      className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-50 bg-[#1A160B] border border-[#D4AF37]/50 text-[#F3DC96] text-xs font-medium px-4 py-2.5 rounded-full shadow-xl whitespace-nowrap"
    >
      {toast}
    </div>
  );
};

const AppShell: React.FC = () => {
  const navigate = useNavigate();
  const [showSplash, setShowSplash] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
    if (!readOnboardingDone()) {
      setShowOnboarding(true);
    }
  }, []);

  const markOnboardingDone = useCallback(() => {
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors (private mode / quota)
    }
    setShowOnboarding(false);
  }, []);

  const handleOnboardingLogin = useCallback(() => {
    markOnboardingDone();
    navigate('/login');
  }, [markOnboardingDone, navigate]);

  if (showSplash) {
    return <SplashScreen onFinish={handleSplashFinish} />;
  }

  if (showOnboarding) {
    return (
      <Onboarding
        onComplete={markOnboardingDone}
        onGoToLogin={handleOnboardingLogin}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white flex flex-col">
      <OfflineBanner />
      <TopHeader />
      <div className="flex-1">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/buscar" element={<SearchPage />} />
            <Route path="/idea/:id" element={<IdeaDetailPage />} />
            <Route path="/crear" element={<CreateIdeaPage />} />
            <Route path="/guardados" element={<SavedPage />} />
            <Route path="/perfil" element={<ProfilePage />} />
            <Route path="/usuario/:uid" element={<ProfilePage />} />
            <Route path="/notificaciones" element={<NotificationsPage />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
      <BottomNav />
      <ToastBanner />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <IdeasProvider>
            <BrowserRouter>
              <AppShell />
            </BrowserRouter>
          </IdeasProvider>
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}

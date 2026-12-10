import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useAuth } from '@/lib/auth';
import { AppLayout } from '@/components/AppLayout';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { LoadingState } from '@/components/ui';

const AuthScreen = lazy(() => import('@/pages/AuthScreen').then((m) => ({ default: m.AuthScreen })));
const ResetPasswordPage = lazy(() => import('@/pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })));
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const QazaPage = lazy(() => import('@/pages/QazaPage').then((m) => ({ default: m.QazaPage })));
const PrayerCalendarPage = lazy(() => import('@/pages/PrayerCalendarPage').then((m) => ({ default: m.PrayerCalendarPage })));
const TasbeehPage = lazy(() => import('@/pages/TasbeehPage').then((m) => ({ default: m.TasbeehPage })));
const DuroodPage = lazy(() => import('@/pages/DuroodPage').then((m) => ({ default: m.DuroodPage })));
const TahajjudPage = lazy(() => import('@/pages/TahajjudPage').then((m) => ({ default: m.TahajjudPage })));
const SurahsPage = lazy(() => import('@/pages/SurahsPage').then((m) => ({ default: m.SurahsPage })));
const HabitsPage = lazy(() => import('@/pages/HabitsPage').then((m) => ({ default: m.HabitsPage })));
const MotivationPage = lazy(() => import('@/pages/MotivationPage').then((m) => ({ default: m.MotivationPage })));
const AnalyticsPage = lazy(() => import('@/pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));

function Protected({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <LoadingState label="Welcome to NOOR" />;
  if (!session) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  const { session, loading } = useAuth();
  if (loading) return <LoadingState label="Welcome to NOOR" />;
  return (
    <Suspense fallback={<LoadingState label="Loading…" />}>
      <Routes>
        <Route
          path="/auth"
          element={session ? <Navigate to="/" replace /> : <AuthScreen />}
        />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          element={
            <Protected>
              <AppLayout />
            </Protected>
          }
        >
          <Route path="/" element={<DashboardPage />} />
          <Route path="/qaza" element={<QazaPage />} />
          <Route path="/calendar" element={<PrayerCalendarPage />} />
          <Route path="/tasbeeh" element={<TasbeehPage />} />
          <Route path="/durood" element={<DuroodPage />} />
          <Route path="/tahajjud" element={<TahajjudPage />} />
          <Route path="/surahs" element={<SurahsPage />} />
          <Route path="/habits" element={<HabitsPage />} />
          <Route path="/motivation" element={<MotivationPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  const init = useAuth((s) => s.init);

  useEffect(() => {
    init();
  }, [init]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: '#1B1B1B',
              border: '1px solid #2A2A2A',
              color: '#F5F1E8',
            },
          }}
        />
        <AppRoutes />
      </BrowserRouter>
    </ErrorBoundary>
  );
}

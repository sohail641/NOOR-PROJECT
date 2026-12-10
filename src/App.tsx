import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useAuth } from '@/lib/auth';
import { AppLayout } from '@/components/AppLayout';
import { AuthScreen } from '@/pages/AuthScreen';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { QazaPage } from '@/pages/QazaPage';
import { PrayerCalendarPage } from '@/pages/PrayerCalendarPage';
import { TasbeehPage } from '@/pages/TasbeehPage';
import { DuroodPage } from '@/pages/DuroodPage';
import { TahajjudPage } from '@/pages/TahajjudPage';
import { SurahsPage } from '@/pages/SurahsPage';
import { HabitsPage } from '@/pages/HabitsPage';
import { MotivationPage } from '@/pages/MotivationPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { LoadingState } from '@/components/ui';

function Protected({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <LoadingState label="Welcome to NOOR" />;
  if (!session) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  const { session, loading } = useAuth();
  if (loading) return <LoadingState label="Welcome to NOOR" />;
  return (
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
  );
}

export default function App() {
  const init = useAuth((s) => s.init);

  useEffect(() => {
    init();
  }, [init]);

  return (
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
  );
}

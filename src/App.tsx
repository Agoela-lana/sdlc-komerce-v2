import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { queryClient } from '@/lib/queryClient';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { ConfirmProvider } from './context/ConfirmContext';
import { ErrorBoundary, GlassBackdrop } from '@/components/shared';
import { canAccessMarketingPath, isMarketingRole } from '@/lib/rbac';
import { AppShell } from './components/layout/AppShell';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';

const TasksPage = lazy(() => import('./pages/TasksPage').then((m) => ({ default: m.TasksPage })));
const PerformancePage = lazy(() =>
  import('./pages/PerformancePage').then((m) => ({ default: m.PerformancePage }))
);
const SprintsPage = lazy(() =>
  import('./pages/SprintsPage').then((m) => ({ default: m.SprintsPage }))
);
const RoadmapPage = lazy(() =>
  import('./pages/RoadmapPage').then((m) => ({ default: m.RoadmapPage }))
);
const PrdsPage = lazy(() => import('./pages/PrdsPage').then((m) => ({ default: m.PrdsPage })));
const QaPage = lazy(() => import('./pages/QaPage').then((m) => ({ default: m.QaPage })));
const DeploymentsPage = lazy(() =>
  import('./pages/DeploymentsPage').then((m) => ({ default: m.DeploymentsPage }))
);
const IncidentsPage = lazy(() =>
  import('./pages/IncidentsPage').then((m) => ({ default: m.IncidentsPage }))
);
const TicketsPage = lazy(() =>
  import('./pages/TicketsPage').then((m) => ({ default: m.TicketsPage }))
);
const PublicTicketsPage = lazy(() =>
  import('./pages/PublicTicketsPage').then((m) => ({ default: m.PublicTicketsPage }))
);
const DailyLogPage = lazy(() =>
  import('./pages/DailyLogPage').then((m) => ({ default: m.DailyLogPage }))
);
const CalendarPage = lazy(() =>
  import('./pages/CalendarPage').then((m) => ({ default: m.CalendarPage }))
);
const InboxPage = lazy(() => import('./pages/InboxPage').then((m) => ({ default: m.InboxPage })));
const ChatPage = lazy(() => import('./pages/ChatPage').then((m) => ({ default: m.ChatPage })));
const OpsPage = lazy(() => import('./pages/OpsPage').then((m) => ({ default: m.OpsPage })));
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const ThemeSettingsPage = lazy(() =>
  import('./pages/ThemeSettingsPage').then((m) => ({ default: m.ThemeSettingsPage }))
);

const ReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import('@tanstack/react-query-devtools').then((m) => ({
        default: m.ReactQueryDevtools,
      }))
    )
  : null;

function RouteFallback() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center">
      <div className="flex items-center gap-2.5 text-[13.5px] text-label-secondary">
        <div className="w-4 h-4 rounded-full border-2 border-sys-blue border-t-transparent animate-spin" />
        Memuat halaman…
      </div>
    </div>
  );
}

function ProtectedRoutes() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-[14px] text-label-secondary">
          <div className="w-4 h-4 rounded-full border-2 border-sys-blue border-t-transparent animate-spin" />
          Loading workspace…
        </div>
      </div>
    );
  }

  if (!user) {
    const target = `${location.pathname}${location.search}`;
    const loginPath =
      target && target !== '/' ? `/login?to=${encodeURIComponent(target)}` : '/login';
    return <Navigate to={loginPath} replace />;
  }

  if (isMarketingRole(user.role_name) && !canAccessMarketingPath(location.pathname)) {
    return <Navigate to="/" replace />;
  }

  return <AppShell />;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <GlassBackdrop />
            <ToastProvider>
              <ConfirmProvider>
                <AuthProvider>
                  <BrowserRouter>
                    <Suspense fallback={<RouteFallback />}>
                      <Routes>
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/public/tickets" element={<PublicTicketsPage />} />

                      <Route element={<ProtectedRoutes />}>
                        <Route path="/" element={<DashboardPage />} />
                        <Route path="/tasks" element={<TasksPage />} />
                        <Route path="/performance" element={<PerformancePage />} />
                        <Route path="/sprints" element={<SprintsPage />} />
                        <Route path="/roadmap" element={<RoadmapPage />} />
                        <Route path="/prds" element={<PrdsPage />} />
                        <Route path="/qa" element={<QaPage />} />
                        <Route path="/deployments" element={<DeploymentsPage />} />
                        <Route path="/incidents" element={<IncidentsPage />} />
                        <Route path="/tickets" element={<TicketsPage />} />
                        <Route path="/daily-log" element={<DailyLogPage />} />
                        <Route path="/calendar" element={<CalendarPage />} />
                        <Route path="/inbox" element={<InboxPage />} />
                        <Route path="/chat" element={<ChatPage />} />
                        <Route path="/ops" element={<OpsPage />} />
                        <Route path="/settings" element={<SettingsPage />} />
                        <Route path="/settings/theme" element={<ThemeSettingsPage />} />
                      </Route>

                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </Suspense>
                </BrowserRouter>
              </AuthProvider>
            </ConfirmProvider>
          </ToastProvider>
        </ThemeProvider>
        {ReactQueryDevtools && (
          <Suspense fallback={null}>
            <ReactQueryDevtools initialIsOpen={false} />
          </Suspense>
        )}
      </QueryClientProvider>
    </ErrorBoundary>
    </MotionConfig>
  );
}

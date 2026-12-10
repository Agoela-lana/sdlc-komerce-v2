import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { TransitionProvider } from './context/TransitionContext';
import { AppShell } from './components/layout/AppShell';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { TasksPage } from './pages/TasksPage';
import { PerformancePage } from './pages/PerformancePage';
import { SprintsPage } from './pages/SprintsPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { PrdsPage } from './pages/PrdsPage';
import { QaPage } from './pages/QaPage';
import { DeploymentsPage } from './pages/DeploymentsPage';
import { IncidentsPage } from './pages/IncidentsPage';
import { TicketsPage } from './pages/TicketsPage';
import { PublicTicketsPage } from './pages/PublicTicketsPage';
import { DailyLogPage } from './pages/DailyLogPage';
import { CalendarPage } from './pages/CalendarPage';
import { InboxPage } from './pages/InboxPage';
import { ChatPage } from './pages/ChatPage';
import { OpsPage } from './pages/OpsPage';
import { SettingsPage } from './pages/SettingsPage';

function ProtectedRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-[14px] text-[var(--label-secondary)]">
          <div className="w-4 h-4 rounded-full border-2 border-[var(--sys-blue)] border-t-transparent animate-spin" />
          Loading workspace…
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <AppShell />;
}

export default function App() {
  return (
    <TransitionProvider>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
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
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </TransitionProvider>
  );
}

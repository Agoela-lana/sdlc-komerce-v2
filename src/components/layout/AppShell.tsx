import { useCallback, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { useFcmNotification } from '@/hooks/useFcmNotification';
import { useInboxUnreadQuery, useProductsQuery } from '@/hooks/queries/useWorkspaceQueries';
import { queryKeys } from '@/lib/queryKeys';
import { isMarketingPreviewMode } from '@/services/api/marketingPreviewStore';
import { isMarketingRole, isMarketingStaff, isWorkspaceAdmin } from '@/lib/rbac';
import { cn, getCurrentQuarter } from '@/lib/utils';
import {
  DASHBOARD_POVS,
  getPovMeta,
  resolveDefaultPovFromRole,
  type DashboardPovId,
} from '@/lib/dashboardPov';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { ErrorBoundary, GlassSurface, KpiBreakdownSheet } from '@/components/shared';
import { CommandPalette } from './CommandPalette';
import { EventOverlay } from '@/event';
import { CreateTaskModal } from '../tasks/CreateTaskModal';
import { TaskInspectorDrawer } from '../tasks/TaskInspectorDrawer';
import { POV_STORAGE_KEY, ROUTE_TITLES, SIDEBAR_COLLAPSED_KEY } from './shell/navConfig';
import { SidebarContent } from './shell/SidebarContent';
import { TopToolbar } from './shell/TopToolbar';

export interface WorkspaceOutletContext {
  openTaskInspector: (
    taskId: number,
    options?: { subtaskId?: number; orderedTaskIds?: number[] }
  ) => void;
  openCreateTask: (productId?: number, status?: string) => void;
  openKpiBreakdown: (userId: number, options?: { quarter?: number; year?: number }) => void;
  dashboardPov: DashboardPovId;
  setDashboardPov: (pov: DashboardPovId) => void;
}

export function AppShell() {
  const { user } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();

  const isPreview = isMarketingPreviewMode();
  const { data: products = [] } = useProductsQuery(Boolean(user));
  const { data: inboxUnread } = useInboxUnreadQuery(Boolean(user) && !isPreview);
  useFcmNotification(Boolean(user) && !isPreview);

  const inboxUnreadCount = inboxUnread?.total_unread ?? 0;
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createTaskDefaults, setCreateTaskDefaults] = useState<{
    productId?: number;
    status?: string;
  }>({});
  const [inspectorTaskId, setInspectorTaskId] = useState<number | null>(null);
  const [inspectorSubtaskId, setInspectorSubtaskId] = useState<number | null>(null);
  const [inspectorTaskList, setInspectorTaskList] = useState<number[]>([]);
  const [kpiSheetState, setKpiSheetState] = useState<{
    userId: number | null;
    quarter: number;
    year: number;
  }>(() => {
    const q = getCurrentQuarter();
    return { userId: null, quarter: q.quarter, year: q.year };
  });
  const [dashboardPov, setDashboardPovState] = useState<DashboardPovId>(() => {
    try {
      const saved = window.localStorage.getItem(POV_STORAGE_KEY) as DashboardPovId | null;
      if (saved && DASHBOARD_POVS.some((p) => p.id === saved)) return saved;
    } catch {
      // ignore storage restrictions
    }
    return resolveDefaultPovFromRole(user?.role_name);
  });

  useEffect(() => {
    if (!user?.role_name) return;
    const defaultPov = resolveDefaultPovFromRole(user.role_name);
    const defaultIsLead = getPovMeta(defaultPov).category === 'lead' || isWorkspaceAdmin(user.role_name);
    const userIsMarketing = isMarketingRole(user.role_name);
    setDashboardPovState((current) => {
      const currentMeta = getPovMeta(current);
      if (userIsMarketing && !currentMeta.isMarketingRoom) {
        try {
          window.localStorage.setItem(POV_STORAGE_KEY, defaultPov);
        } catch {
          // ignore
        }
        return defaultPov;
      }
      if (!userIsMarketing && currentMeta.isMarketingRoom) {
        try {
          window.localStorage.setItem(POV_STORAGE_KEY, defaultPov);
        } catch {
          // ignore
        }
        return defaultPov;
      }
      if (!defaultIsLead && currentMeta.category === 'lead') {
        try {
          window.localStorage.setItem(POV_STORAGE_KEY, defaultPov);
        } catch {
          // ignore
        }
        return defaultPov;
      }
      try {
        if (!window.localStorage.getItem(POV_STORAGE_KEY)) return defaultPov;
      } catch {
        return defaultPov;
      }
      return current;
    });
  }, [user?.role_name]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const setDashboardPov = useCallback((nextPov: DashboardPovId) => {
    setDashboardPovState(nextPov);
    try {
      window.localStorage.setItem(POV_STORAGE_KEY, nextPov);
    } catch {
      // ignore storage errors
    }
  }, []);

  const invalidateWorkspaceData = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.kpi.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.inbox.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.calendar.all });
  }, [queryClient]);

  const isMarketing = isMarketingRole(user?.role_name);
  const isMarketingMode =
    isMarketing || (location.pathname === '/' && Boolean(getPovMeta(dashboardPov).isMarketingRoom));
  const canCreateTasks = !isMarketingStaff(user?.role_name);

  const openCreateTask = useCallback(
    (productId?: number, status?: string) => {
      if (!canCreateTasks) return;
      setCreateTaskDefaults({ productId, status });
      setCreateTaskOpen(true);
    },
    [canCreateTasks]
  );

  const openTaskInspector = useCallback(
    (id: number, options?: { subtaskId?: number; orderedTaskIds?: number[] }) => {
      setInspectorTaskId(id);
      setInspectorSubtaskId(options?.subtaskId ?? null);
      setInspectorTaskList(options?.orderedTaskIds ?? []);
    },
    []
  );

  const openKpiBreakdown = useCallback(
    (userId: number, options?: { quarter?: number; year?: number }) => {
      const fallback = getCurrentQuarter();
      setKpiSheetState({
        userId,
        quarter: options?.quarter ?? fallback.quarter,
        year: options?.year ?? fallback.year,
      });
    },
    []
  );

  const outletContext = useMemo<WorkspaceOutletContext>(
    () => ({
      openTaskInspector,
      openCreateTask,
      openKpiBreakdown,
      dashboardPov,
      setDashboardPov,
    }),
    [openTaskInspector, openCreateTask, openKpiBreakdown, dashboardPov, setDashboardPov]
  );

  const activeProductId = new URLSearchParams(location.search).get('product_id');
  const activeProductName = activeProductId
    ? products.find((p) => String(p.id) === activeProductId)?.name
    : undefined;
  const pageTitle = ROUTE_TITLES[location.pathname] || 'Workspace';
  const isChatRoute = location.pathname === '/chat';

  return (
    <div
      className={cn(
        'flex bg-canvas text-label-primary',
        isChatRoute ? 'h-screen overflow-hidden' : 'min-h-screen'
      )}
    >
      {/* Desktop Floating Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 sticky top-0 h-screen p-2.5 z-30 transition-[width] duration-200 ease-out',
          sidebarCollapsed ? 'w-[88px]' : 'w-[264px]'
        )}
      >
        <GlassSurface
          variant="sidebar"
          className="h-full bg-surface text-label-primary shadow-sm dark:shadow-xl overflow-hidden"
        >
          <SidebarContent
            collapsed={sidebarCollapsed}
            products={products}
            activeProductId={activeProductId}
            inboxUnreadCount={inboxUnreadCount}
            onToggleCollapse={toggleSidebarCollapsed}
          />
        </GlassSurface>
      </aside>

      {/* Mobile Navigation Sheet */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" hideClose className="w-[268px] p-0 lg:hidden">
          <SheetTitle className="sr-only">Workspace Navigation</SheetTitle>
          <SidebarContent
            collapsed={false}
            products={products}
            activeProductId={activeProductId}
            inboxUnreadCount={inboxUnreadCount}
            onToggleCollapse={toggleSidebarCollapsed}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Main Content Split Pane */}
      <div className={cn('flex-1 min-w-0 flex flex-col', isChatRoute && 'h-screen overflow-hidden')}>
        <TopToolbar
          pageTitle={pageTitle}
          activeProductName={isMarketing ? undefined : activeProductName}
          showNewTaskButton={canCreateTasks && location.pathname !== '/' && location.pathname !== '/chat'}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenTask={(id) => openTaskInspector(id)}
          onCreateTask={() => openCreateTask()}
        />

        <main
          className={cn(
            'flex-1 min-h-0 w-full',
            isChatRoute
              ? 'p-0 max-w-none overflow-hidden flex flex-col'
              : 'p-4 lg:p-6 max-w-[1520px] mx-auto'
          )}
        >
          <div
            key={location.pathname}
            className={cn(
              'animate-page-enter',
              isChatRoute && 'flex-1 min-h-0 h-full flex flex-col'
            )}
          >
            <ErrorBoundary compact resetKey={location.pathname}>
              <Outlet context={outletContext} />
            </ErrorBoundary>
          </div>
        </main>
      </div>

      {/* Global Overlays */}
      {location.pathname === '/' && <EventOverlay />}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelectTask={(id) => openTaskInspector(id)}
      />
      <CreateTaskModal
        open={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
        defaultProductId={createTaskDefaults.productId}
        defaultStatus={createTaskDefaults.status}
        isUiUxRoom={getPovMeta(dashboardPov).isUiUxRoom}
        isMarketingMode={isMarketingMode}
        onCreated={invalidateWorkspaceData}
      />
      <TaskInspectorDrawer
        taskId={inspectorTaskId}
        initialSubtaskId={inspectorSubtaskId}
        orderedTaskIds={inspectorTaskList}
        onNavigateTask={(nextId) => {
          setInspectorTaskId(nextId);
          setInspectorSubtaskId(null);
        }}
        isUiUxRoom={getPovMeta(dashboardPov).isUiUxRoom}
        isMarketingMode={isMarketingMode}
        onClose={() => {
          setInspectorTaskId(null);
          setInspectorSubtaskId(null);
        }}
        onUpdated={invalidateWorkspaceData}
      />
      <KpiBreakdownSheet
        userId={kpiSheetState.userId}
        quarter={kpiSheetState.quarter}
        year={kpiSheetState.year}
        onClose={() => setKpiSheetState((prev) => ({ ...prev, userId: null }))}
      />
    </div>
  );
}

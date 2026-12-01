import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Inbox,
  BookOpen,
  Calendar,
  TrendingUp,
  CheckSquare,
  Zap,
  Map,
  FileText,
  FlaskConical,
  Rocket,
  AlertTriangle,
  Ticket,
  Terminal,
  Settings,
  Search,
  Plus,
  Sun,
  Moon,
  LogOut,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Layers,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { inboxApi, productApi } from '../../lib/api';
import type { ProductResponse } from '../../types/api';
import { cn } from '../../lib/utils';
import { Avatar, Button, SelectField } from '../ui/Primitives';
import {
  DASHBOARD_POVS,
  POV_SELECT_OPTIONS,
  getPovMeta,
  resolveDefaultPovFromRole,
  type DashboardPovId,
} from '../../lib/dashboardPov';
import { CommandPalette } from './CommandPalette';
import { CreateTaskModal } from '../tasks/CreateTaskModal';
import { TaskInspectorDrawer } from '../tasks/TaskInspectorDrawer';

const POV_STORAGE_KEY = 'kpi_dashboard_pov_v1';

export interface WorkspaceOutletContext {
  openTaskInspector: (
    taskId: number,
    options?: { subtaskId?: number; orderedTaskIds?: number[] }
  ) => void;
  openCreateTask: (productId?: number, status?: string) => void;
  refreshTrigger: number;
  dashboardPov: DashboardPovId;
  setDashboardPov: (pov: DashboardPovId) => void;
}

const SPACE_COLORS = ['#007AFF', '#5856D6', '#34C759', '#FF9500', '#AF52DE', '#30B0C7'];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'KPI Dashboard',
  '/inbox': 'Inbox',
  '/daily-log': 'Daily Log',
  '/calendar': 'Calendar',
  '/performance': 'Team Performance',
  '/tasks': 'Tasks',
  '/sprints': 'Sprints',
  '/roadmap': 'Roadmap',
  '/prds': 'PRDs & Specs',
  '/qa': 'QA Test Cases',
  '/deployments': 'Deployments',
  '/incidents': 'Incidents',
  '/tickets': 'Support Tickets',
  '/ops': 'Ops & Logs',
  '/settings': 'Workspace Settings',
};

export function AppShell() {
  const { user, demoMode, switchDemoRole, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [spacesOpen, setSpacesOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileDrawerClosing, setMobileDrawerClosing] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const closeMobileDrawer = () => {
    if (mobileDrawerClosing) return;
    setMobileDrawerClosing(true);
    window.setTimeout(() => {
      setMobileMenuOpen(false);
      setMobileDrawerClosing(false);
    }, 230);
  };
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createTaskDefaults, setCreateTaskDefaults] = useState<{ productId?: number; status?: string }>({});
  const [inspectorTaskId, setInspectorTaskId] = useState<number | null>(null);
  const [inspectorSubtaskId, setInspectorSubtaskId] = useState<number | null>(null);
  const [inspectorTaskList, setInspectorTaskList] = useState<number[]>([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [dashboardPov, setDashboardPovState] = useState<DashboardPovId>(() => {
    const saved = localStorage.getItem(POV_STORAGE_KEY) as DashboardPovId | null;
    if (saved && DASHBOARD_POVS.some((p) => p.id === saved)) return saved;
    return resolveDefaultPovFromRole(user?.role_name);
  });

  useEffect(() => {
    if (user?.role_name && !localStorage.getItem(POV_STORAGE_KEY)) {
      setDashboardPovState(resolveDefaultPovFromRole(user.role_name));
    }
  }, [user?.role_name]);

  const setDashboardPov = (nextPov: DashboardPovId) => {
    setDashboardPovState(nextPov);
    localStorage.setItem(POV_STORAGE_KEY, nextPov);
  };

  useEffect(() => {
    productApi.list().then(setProducts).catch(() => {});
    inboxApi.unreadCounts().then((c) => setUnreadCount(c.total_unread)).catch(() => {});
  }, [refreshTrigger]);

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

  const activeProductId = new URLSearchParams(location.search).get('product_id');
  const pageTitle = ROUTE_TITLES[location.pathname] || 'Workspace';

  const openCreateTask = (productId?: number, status?: string) => {
    setCreateTaskDefaults({ productId, status });
    setCreateTaskOpen(true);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-[9px] text-[13.5px] font-medium transition-colors',
      isActive
        ? 'bg-[var(--bg-active)] text-[var(--sys-blue)]'
        : 'text-[var(--label-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--label-primary)]'
    );

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Top-Left Brand Home Anchor (Apple + ClickUp Workspace Header) */}
      <div className="h-[52px] px-3.5 flex items-center justify-between border-b border-[var(--separator)] shrink-0">
        <Link to="/" className="flex items-center gap-2.5 min-w-0 group">
          <div className="w-7 h-7 rounded-[9px] bg-gradient-to-br from-[#007AFF] to-[#5856D6] flex items-center justify-center text-white shadow-xs shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-[var(--label-primary)] tracking-tight leading-none truncate">
              KPI Workspace
            </div>
            <div className="text-[11px] text-[var(--label-tertiary)] mt-0.5 truncate">
              SDLC & Performance
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1 rounded-lg text-[var(--label-secondary)]"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Outline Navigation */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        {/* Core Personal Strip */}
        <div className="space-y-0.5">
          <NavLink to="/" end className={navLinkClass}>
            <span className="flex items-center gap-2.5">
              <LayoutDashboard className="w-4 h-4 shrink-0" /> Home
            </span>
          </NavLink>
          <NavLink to="/inbox" className={navLinkClass}>
            <span className="flex items-center gap-2.5">
              <Inbox className="w-4 h-4 shrink-0" /> Inbox
            </span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[11px] font-semibold tabular-nums bg-[var(--sys-red)] text-white">
                {unreadCount}
              </span>
            )}
          </NavLink>
          <NavLink to="/daily-log" className={navLinkClass}>
            <span className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 shrink-0" /> Daily Log
            </span>
          </NavLink>
          <NavLink to="/calendar" className={navLinkClass}>
            <span className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 shrink-0" /> Calendar
            </span>
          </NavLink>
        </div>

        {/* ClickUp Spaces (Products) */}
        <div>
          <button
            type="button"
            onClick={() => setSpacesOpen((v) => !v)}
            className="w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] hover:text-[var(--label-secondary)] cursor-pointer"
          >
            <span>Product Spaces</span>
            {spacesOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
          {spacesOpen && (
            <div className="mt-1 space-y-0.5">
              {products.map((p, idx) => {
                const isSelected = location.pathname === '/tasks' && activeProductId === String(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => navigate(`/tasks?product_id=${p.id}`)}
                    className={cn(
                      'w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[9px] text-[13.5px] font-medium transition-colors cursor-pointer text-left',
                      isSelected
                        ? 'bg-[var(--bg-active)] text-[var(--sys-blue)]'
                        : 'text-[var(--label-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--label-primary)]'
                    )}
                  >
                    <span
                      className="w-5 h-5 rounded-[6px] text-[11px] font-semibold text-white flex items-center justify-center shrink-0"
                      style={{ backgroundColor: SPACE_COLORS[idx % SPACE_COLORS.length] }}
                    >
                      {p.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="truncate">{p.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Execution & KPI */}
        <div>
          <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
            Execution & KPI
          </div>
          <div className="mt-0.5 space-y-0.5">
            <NavLink to="/performance" className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <TrendingUp className="w-4 h-4 shrink-0" /> Team Performance
              </span>
            </NavLink>
            <NavLink to="/tasks" className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <CheckSquare className="w-4 h-4 shrink-0" /> Everything (Tasks)
              </span>
            </NavLink>
            <NavLink to="/sprints" className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <Zap className="w-4 h-4 shrink-0" /> Sprints
              </span>
            </NavLink>
          </div>
        </div>

        {/* Product & Quality */}
        <div>
          <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
            Product & Release
          </div>
          <div className="mt-0.5 space-y-0.5">
            <NavLink to="/roadmap" className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <Map className="w-4 h-4 shrink-0" /> Roadmap
              </span>
            </NavLink>
            <NavLink to="/prds" className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 shrink-0" /> PRDs & Specs
              </span>
            </NavLink>
            <NavLink to="/qa" className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <FlaskConical className="w-4 h-4 shrink-0" /> QA Test Cases
              </span>
            </NavLink>
            <NavLink to="/deployments" className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <Rocket className="w-4 h-4 shrink-0" /> Deployments
              </span>
            </NavLink>
            <NavLink to="/incidents" className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0" /> Incidents
              </span>
            </NavLink>
            <NavLink to="/tickets" className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <Ticket className="w-4 h-4 shrink-0" /> Support Tickets
              </span>
            </NavLink>
          </div>
        </div>

        {/* Workspace Admin */}
        <div>
          <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
            Workspace
          </div>
          <div className="mt-0.5 space-y-0.5">
            <NavLink to="/ops" className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <Terminal className="w-4 h-4 shrink-0" /> Ops & Logs
              </span>
            </NavLink>
            <NavLink to="/settings" className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <Settings className="w-4 h-4 shrink-0" /> Settings
              </span>
            </NavLink>
          </div>
        </div>
      </nav>

      {/* Bottom Profile & Appearance Controls */}
      <div className="p-2.5 border-t border-[var(--separator)] space-y-2 shrink-0">
        {demoMode && (
          <div className="px-2.5 py-2 rounded-xl bg-[var(--sys-blue)]/8 border border-[var(--sys-blue)]/20">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--sys-blue)] mb-1">
              <Sparkles className="w-3 h-3" /> Preview Role Perspective
            </div>
            <select
              aria-label="Switch preview role"
              value={user?.role_name || 'Lead'}
              onChange={(e) => {
                switchDemoRole(e.target.value).then(() => setRefreshTrigger((n) => n + 1));
              }}
              className="w-full h-7 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--separator)] text-[12px] text-[var(--label-primary)] cursor-pointer"
            >
              <option value="Lead">Lead / Admin View</option>
              <option value="Product Manager">Product Manager View</option>
              <option value="Backend">Backend Engineer View</option>
              <option value="Quality Assurance">QA Engineer View</option>
            </select>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 px-1.5 py-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar name={user?.name} src={user?.profile_picture} size="sm" />
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-[var(--label-primary)] truncate leading-tight">
                {user?.name || 'Member'}
              </div>
              <div className="text-[11px] text-[var(--label-secondary)] truncate">
                {user?.role_name || 'Team Member'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Appearance`}
              aria-label="Toggle appearance"
              className="p-1.5 rounded-lg text-[var(--label-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--label-primary)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              title="Sign out"
              aria-label="Sign out"
              className="p-1.5 rounded-lg text-[var(--label-secondary)] hover:bg-[var(--sys-red)]/10 hover:text-[var(--sys-red)] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--label-primary)]">
      {/* Desktop Translucent Liquid Glass Sidebar */}
      <aside className="hidden lg:block w-[252px] shrink-0 sticky top-0 h-screen glass-sidebar z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div
          className={cn(
            'fixed inset-0 z-50 lg:hidden bg-black/35 backdrop-blur-xs',
            mobileDrawerClosing ? 'animate-backdrop-fade-out pointer-events-none' : 'animate-backdrop-fade'
          )}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeMobileDrawer();
          }}
        >
          <aside
            className={cn(
              'w-[268px] h-full bg-[var(--bg-surface)] shadow-2xl',
              mobileDrawerClosing ? 'animate-drawer-slide-left-out' : 'animate-drawer-slide-left'
            )}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Split Pane */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Liquid Glass Top Toolbar */}
        <header className="sticky top-0 z-20 h-[52px] glass-toolbar px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-1.5 rounded-lg text-[var(--label-secondary)] hover:bg-[var(--bg-hover)]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-[15px] font-semibold text-[var(--label-primary)] font-display truncate">
              {pageTitle}
            </h1>
            {location.pathname === '/' && (
              <SelectField
                ariaLabel="Switch Dashboard Role POV"
                value={dashboardPov}
                onChange={setDashboardPov}
                options={POV_SELECT_OPTIONS}
                icon={<Users className="w-3.5 h-3.5" />}
                size="sm"
                className="min-w-[185px] sm:min-w-[215px]"
              />
            )}
            {activeProductId && (
              <span className="hidden sm:inline-flex items-center gap-1 text-[12px] text-[var(--label-secondary)]">
                <span>/</span>
                <span className="font-medium text-[var(--label-primary)]">
                  {products.find((p) => String(p.id) === activeProductId)?.name}
                </span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {demoMode && (
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium bg-[var(--sys-orange)]/12 text-[var(--sys-orange)] border border-[var(--sys-orange)]/25 hover:bg-[var(--sys-orange)]/20 cursor-pointer"
                title="Currently viewing sample preview data. Click to sign in to live backend."
              >
                Sample Preview · Switch to Live
              </button>
            )}

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex items-center gap-2 h-8.5 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-surface-tertiary)] border border-[var(--separator)] text-[12.5px] text-[var(--label-secondary)] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search tasks…</span>
              <kbd className="hidden sm:inline font-mono-code text-[10.5px] px-1.5 py-0.2 rounded bg-[var(--bg-surface)] text-[var(--label-tertiary)] border border-[var(--separator)]">
                ⌘K
              </kbd>
            </button>

            <Button size="sm" onClick={() => openCreateTask(activeProductId ? Number(activeProductId) : undefined)}>
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Task</span>
            </Button>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1520px] w-full mx-auto">
          <Outlet
            context={{
              openTaskInspector: (id: number, options?: { subtaskId?: number; orderedTaskIds?: number[] }) => {
                setInspectorTaskId(id);
                setInspectorSubtaskId(options?.subtaskId ?? null);
                setInspectorTaskList(options?.orderedTaskIds ?? []);
              },
              openCreateTask,
              refreshTrigger,
              dashboardPov,
              setDashboardPov,
            } satisfies WorkspaceOutletContext}
          />
        </main>
      </div>

      {/* Global Overlays */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelectTask={(id) => {
          setInspectorTaskId(id);
          setInspectorSubtaskId(null);
          setInspectorTaskList([]);
        }}
      />
      <CreateTaskModal
        open={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
        defaultProductId={createTaskDefaults.productId}
        defaultStatus={createTaskDefaults.status}
        isUiUxRoom={getPovMeta(dashboardPov).isUiUxRoom}
        onCreated={() => setRefreshTrigger((n) => n + 1)}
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
        onClose={() => {
          setInspectorTaskId(null);
          setInspectorSubtaskId(null);
        }}
        onUpdated={() => setRefreshTrigger((n) => n + 1)}
      />
    </div>
  );
}

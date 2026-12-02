import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Inbox,
  BookOpen,
  Calendar,
  Package,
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
  PanelLeftClose,
  PanelLeftOpen,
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

function getProductShortCode(name: string): string {
  const norm = name.trim().toLowerCase();
  if (norm === 'komship') return 'KS';
  if (norm === 'komplace') return 'KL';
  if (norm === 'komchat') return 'CH';
  if (norm === 'komcard' || norm === 'komcards') return 'KC';
  if (norm === 'kompack') return 'KP';
  return name.slice(0, 2).toUpperCase();
}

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
  const [collapsedProductMenuOpen, setCollapsedProductMenuOpen] = useState(false);
  const [collapsedProductMenuPos, setCollapsedProductMenuPos] = useState<{ top: number; left: number }>({ top: 180, left: 76 });
  const collapsedProductBtnRef = useRef<HTMLButtonElement>(null);
  const collapsedProductPopoverRef = useRef<HTMLDivElement>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('kpi_sidebar_collapsed_v1') === '1';
    } catch {
      return false;
    }
  });
  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('kpi_sidebar_collapsed_v1', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };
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
    setCollapsedProductMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!collapsedProductMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        collapsedProductBtnRef.current?.contains(target) ||
        collapsedProductPopoverRef.current?.contains(target)
      ) {
        return;
      }
      setCollapsedProductMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCollapsedProductMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [collapsedProductMenuOpen]);

  const activeProductId = new URLSearchParams(location.search).get('product_id');
  const pageTitle = ROUTE_TITLES[location.pathname] || 'Workspace';

  const openCreateTask = (productId?: number, status?: string) => {
    setCreateTaskDefaults({ productId, status });
    setCreateTaskOpen(true);
  };

  const makeNavLinkClass =
    (collapsed: boolean) =>
    ({ isActive }: { isActive: boolean }) =>
      cn(
        'relative flex items-center rounded-[9px] text-[13.5px] font-medium transition-colors',
        collapsed ? 'justify-center px-0 py-2' : 'justify-between gap-2.5 px-2.5 py-1.5',
        isActive
          ? 'bg-[var(--bg-active)] text-[var(--sys-blue)]'
          : 'text-[var(--label-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--label-primary)]'
      );

  const renderSidebarContent = (collapsed: boolean) => {
    const navLinkClass = makeNavLinkClass(collapsed);
    return (
    <div className="flex flex-col h-full">
      {/* Top-Left Brand Home Anchor (Apple + ClickUp Workspace Header) */}
      <div
        className={cn(
          'h-[52px] flex items-center border-b border-[var(--separator)] shrink-0',
          collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
        )}
      >
        <Link
          to="/"
          title={collapsed ? 'KPI Workspace' : undefined}
          className={cn('flex items-center min-w-0 group', collapsed ? 'justify-center' : 'gap-2.5')}
        >
          <div className="w-7 h-7 rounded-[9px] bg-gradient-to-br from-[#007AFF] to-[#5856D6] flex items-center justify-center text-white shadow-xs shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-[var(--label-primary)] tracking-tight leading-none truncate">
                KPI Workspace
              </div>
              <div className="text-[11px] text-[var(--label-tertiary)] mt-0.5 truncate">
                SDLC & Performance
              </div>
            </div>
          )}
        </Link>
        {!collapsed && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 rounded-lg text-[var(--label-secondary)]"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Scrollable Outline Navigation */}
      <nav
        aria-label="Main navigation"
        className={cn('flex-1 overflow-y-auto py-3', collapsed ? 'px-2 space-y-3' : 'px-2.5 space-y-5')}
      >
        {/* Core Personal Strip */}
        <div className="space-y-0.5">
          <NavLink to="/" end title={collapsed ? 'Home' : undefined} className={navLinkClass}>
            <span className="flex items-center gap-2.5">
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              {!collapsed && 'Home'}
            </span>
          </NavLink>
          <NavLink to="/inbox" title={collapsed ? 'Inbox' : undefined} className={navLinkClass}>
            <span className="flex items-center gap-2.5">
              <Inbox className="w-4 h-4 shrink-0" />
              {!collapsed && 'Inbox'}
            </span>
            {unreadCount > 0 &&
              (collapsed ? (
                <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-[var(--sys-red)]" />
              ) : (
                <span className="px-1.5 py-0.2 rounded-full text-[11px] font-semibold tabular-nums bg-[var(--sys-red)] text-white">
                  {unreadCount}
                </span>
              ))}
          </NavLink>
          <NavLink to="/daily-log" title={collapsed ? 'Daily Log' : undefined} className={navLinkClass}>
            <span className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 shrink-0" />
              {!collapsed && 'Daily Log'}
            </span>
          </NavLink>
          <NavLink to="/calendar" title={collapsed ? 'Calendar' : undefined} className={navLinkClass}>
            <span className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 shrink-0" />
              {!collapsed && 'Calendar'}
            </span>
          </NavLink>

          {/* Unified "Product" Collapsible Sidebar Menu (All BE Products) */}
          <div>
            <button
              ref={collapsed ? collapsedProductBtnRef : undefined}
              type="button"
              title={collapsed ? 'Product' : undefined}
              aria-expanded={collapsed ? collapsedProductMenuOpen : spacesOpen}
              onClick={() => {
                if (collapsed) {
                  const rect = collapsedProductBtnRef.current?.getBoundingClientRect();
                  if (rect) {
                    setCollapsedProductMenuPos({
                      top: Math.min(rect.top, window.innerHeight - 240),
                      left: rect.right + 8,
                    });
                  }
                  setCollapsedProductMenuOpen((v) => !v);
                } else {
                  setSpacesOpen((v) => !v);
                }
              }}
              className={cn(
                'w-full relative flex items-center rounded-[9px] text-[13.5px] font-medium transition-colors cursor-pointer',
                collapsed ? 'justify-center px-0 py-2' : 'justify-between gap-2.5 px-2.5 py-1.5',
                (location.pathname === '/tasks' && Boolean(activeProductId)) ||
                  (collapsed && collapsedProductMenuOpen)
                  ? 'bg-[var(--bg-active)] text-[var(--sys-blue)]'
                  : 'text-[var(--label-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--label-primary)]'
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Package className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">Product</span>}
              </span>
              {!collapsed && (
                <span className="flex items-center gap-1.5 shrink-0">
                  <span className="px-1.5 py-0.2 rounded-full text-[10.5px] font-semibold tabular-nums bg-[var(--bg-surface-secondary)] text-[var(--label-tertiary)]">
                    {products.length}
                  </span>
                  {spacesOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--label-tertiary)]" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--label-tertiary)]" />
                  )}
                </span>
              )}
            </button>

            {!collapsed && spacesOpen && (
              <div className="mt-1 ml-3.5 pl-2.5 border-l border-[var(--separator)] space-y-0.5">
                {products.map((p, idx) => {
                  const isSelected = location.pathname === '/tasks' && activeProductId === String(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => navigate(`/tasks?product_id=${p.id}`)}
                      className={cn(
                        'w-full flex items-center gap-2.5 px-2 py-1.5 rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer text-left',
                        isSelected
                          ? 'bg-[var(--bg-active)] text-[var(--sys-blue)]'
                          : 'text-[var(--label-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--label-primary)]'
                      )}
                    >
                      {p.logo ? (
                        <img src={p.logo} alt={p.name} className="w-5 h-5 rounded-[6px] object-cover shrink-0" />
                      ) : (
                        <span
                          className="w-5 h-5 rounded-[6px] text-[9.5px] font-bold tracking-tight text-white flex items-center justify-center shrink-0"
                          style={{ backgroundColor: SPACE_COLORS[idx % SPACE_COLORS.length] }}
                        >
                          {getProductShortCode(p.name)}
                        </span>
                      )}
                      <span className="truncate">{p.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Execution & KPI */}
        <div className={collapsed ? 'pt-2 border-t border-[var(--separator)]/70' : ''}>
          {!collapsed && (
            <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
              Execution & KPI
            </div>
          )}
          <div className={cn('space-y-0.5', !collapsed && 'mt-0.5')}>
            <NavLink to="/performance" title={collapsed ? 'Team Performance' : undefined} className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <TrendingUp className="w-4 h-4 shrink-0" />
                {!collapsed && 'Team Performance'}
              </span>
            </NavLink>
            <NavLink to="/tasks" title={collapsed ? 'Everything (Tasks)' : undefined} className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <CheckSquare className="w-4 h-4 shrink-0" />
                {!collapsed && 'Everything (Tasks)'}
              </span>
            </NavLink>
            <NavLink to="/sprints" title={collapsed ? 'Sprints' : undefined} className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <Zap className="w-4 h-4 shrink-0" />
                {!collapsed && 'Sprints'}
              </span>
            </NavLink>
          </div>
        </div>

        {/* Product & Quality */}
        <div className={collapsed ? 'pt-2 border-t border-[var(--separator)]/70' : ''}>
          {!collapsed && (
            <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
              Product & Release
            </div>
          )}
          <div className={cn('space-y-0.5', !collapsed && 'mt-0.5')}>
            <NavLink to="/roadmap" title={collapsed ? 'Roadmap' : undefined} className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <Map className="w-4 h-4 shrink-0" />
                {!collapsed && 'Roadmap'}
              </span>
            </NavLink>
            <NavLink to="/prds" title={collapsed ? 'PRDs & Specs' : undefined} className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 shrink-0" />
                {!collapsed && 'PRDs & Specs'}
              </span>
            </NavLink>
            <NavLink to="/qa" title={collapsed ? 'QA Test Cases' : undefined} className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <FlaskConical className="w-4 h-4 shrink-0" />
                {!collapsed && 'QA Test Cases'}
              </span>
            </NavLink>
            <NavLink to="/deployments" title={collapsed ? 'Deployments' : undefined} className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <Rocket className="w-4 h-4 shrink-0" />
                {!collapsed && 'Deployments'}
              </span>
            </NavLink>
            <NavLink to="/incidents" title={collapsed ? 'Incidents' : undefined} className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {!collapsed && 'Incidents'}
              </span>
            </NavLink>
            <NavLink to="/tickets" title={collapsed ? 'Support Tickets' : undefined} className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <Ticket className="w-4 h-4 shrink-0" />
                {!collapsed && 'Support Tickets'}
              </span>
            </NavLink>
          </div>
        </div>

        {/* Workspace Admin */}
        <div className={collapsed ? 'pt-2 border-t border-[var(--separator)]/70' : ''}>
          {!collapsed && (
            <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
              Workspace
            </div>
          )}
          <div className={cn('space-y-0.5', !collapsed && 'mt-0.5')}>
            <NavLink to="/ops" title={collapsed ? 'Ops & Logs' : undefined} className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <Terminal className="w-4 h-4 shrink-0" />
                {!collapsed && 'Ops & Logs'}
              </span>
            </NavLink>
            <NavLink to="/settings" title={collapsed ? 'Settings' : undefined} className={navLinkClass}>
              <span className="flex items-center gap-2.5">
                <Settings className="w-4 h-4 shrink-0" />
                {!collapsed && 'Settings'}
              </span>
            </NavLink>
          </div>
        </div>
      </nav>

      {/* Bottom Profile & Appearance Controls */}
      <div className="p-2.5 border-t border-[var(--separator)] space-y-2 shrink-0">
        {!collapsed && demoMode && (
          <div className="px-2.5 py-2 rounded-xl bg-[var(--sys-blue)]/8 border border-[var(--sys-blue)]/20">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--sys-blue)] mb-1">
              <Sparkles className="w-3 h-3" /> Preview Role Perspective
            </div>
            <SelectField
              size="sm"
              ariaLabel="Switch preview role"
              value={user?.role_name || 'Lead'}
              onChange={(val) => {
                switchDemoRole(val).then(() => setRefreshTrigger((n) => n + 1));
              }}
              options={[
                { value: 'Lead', label: 'Lead / Admin View' },
                { value: 'Product Manager', label: 'Product Manager View' },
                { value: 'Backend', label: 'Backend Engineer View' },
                { value: 'Quality Assurance', label: 'QA Engineer View' },
              ]}
              className="w-full"
            />
          </div>
        )}

        <div
          className={cn(
            'flex items-center gap-2',
            collapsed ? 'flex-col py-1' : 'justify-between px-1.5 py-1'
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar name={user?.name} src={user?.profile_picture} size="sm" />
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-[var(--label-primary)] truncate leading-tight">
                  {user?.name || 'Member'}
                </div>
                <div className="text-[11px] text-[var(--label-secondary)] truncate">
                  {user?.role_name || 'Team Member'}
                </div>
              </div>
            )}
          </div>

          <div className={cn('flex items-center gap-0.5 shrink-0', collapsed && 'flex-col')}>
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
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--label-primary)]">
      {/* Desktop Translucent Liquid Glass Sidebar (Collapsible & Expandable) */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 sticky top-0 h-screen glass-sidebar z-30 transition-[width] duration-200 ease-out overflow-hidden',
          sidebarCollapsed ? 'w-[68px]' : 'w-[252px]'
        )}
      >
        {renderSidebarContent(sidebarCollapsed)}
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
            {renderSidebarContent(false)}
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
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors shrink-0"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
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

            {location.pathname !== '/' && (
              <Button size="sm" onClick={() => openCreateTask()}>
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New Task</span>
              </Button>
            )}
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

      {/* Collapsed Sidebar "Product" Popover Menu */}
      {sidebarCollapsed && collapsedProductMenuOpen && (
        <div
          ref={collapsedProductPopoverRef}
          role="menu"
          style={{
            position: 'fixed',
            top: collapsedProductMenuPos.top,
            left: collapsedProductMenuPos.left,
            zIndex: 60,
          }}
          className="hidden lg:block w-[200px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl p-1.5 space-y-0.5"
        >
          <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] flex items-center justify-between">
            <span>Product</span>
            <span className="tabular-nums">{products.length}</span>
          </div>
          {products.map((p, idx) => {
            const isSelected = location.pathname === '/tasks' && activeProductId === String(p.id);
            return (
              <button
                key={p.id}
                role="menuitem"
                type="button"
                onClick={() => {
                  navigate(`/tasks?product_id=${p.id}`);
                  setCollapsedProductMenuOpen(false);
                }}
                className={cn(
                  'w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[9px] text-[13px] font-medium transition-colors cursor-pointer text-left',
                  isSelected
                    ? 'bg-[var(--bg-active)] text-[var(--sys-blue)]'
                    : 'text-[var(--label-primary)] hover:bg-[var(--bg-hover)]'
                )}
              >
                {p.logo ? (
                  <img src={p.logo} alt={p.name} className="w-5 h-5 rounded-[6px] object-cover shrink-0" />
                ) : (
                  <span
                    className="w-5 h-5 rounded-[6px] text-[9.5px] font-bold tracking-tight text-white flex items-center justify-center shrink-0"
                    style={{ backgroundColor: SPACE_COLORS[idx % SPACE_COLORS.length] }}
                  >
                    {getProductShortCode(p.name)}
                  </span>
                )}
                <span className="truncate">{p.name}</span>
              </button>
            );
          })}
        </div>
      )}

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

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Inbox,
  BookOpen,
  Calendar,
  Code2,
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
  Monitor,
  Check,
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
import { CHAT_UNREAD_EVENT, getInitialChatUnreadCount } from '../../lib/chatData';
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
import { AppleNotificationCenter } from './AppleNotificationCenter';
import { EventOverlay } from '../../event';
import { CreateTaskModal } from '../tasks/CreateTaskModal';
import { TaskInspectorDrawer } from '../tasks/TaskInspectorDrawer';
import sdlcLogo from '../../../sdlclogo.svg';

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

const SPACE_COLORS = [
  '#007AFF',
  '#5856D6',
  '#34C759',
  '#FF9500',
  '#AF52DE',
  '#30B0C7',
  '#FF2D55',
  '#00C7BE',
  '#FF3B30',
  '#32ADE6',
];

function getProductShortCode(name: string): string {
  const norm = name.trim().toLowerCase();
  const map: Record<string, string> = {
    komship: 'KS',
    'komship web': 'KW',
    'komship mobile': 'KM',
    komplace: 'KL',
    komchat: 'CH',
    komcard: 'KC',
    komcards: 'KC',
    kompack: 'KP',
    komstore: 'ST',
    komed: 'MD',
    komtim: 'KT',
    komads: 'KA',
    kolkit: 'KK',
    superapp: 'SA',
    'open api / rajaongkir': 'RO',
    'affiliate & pumkm': 'AF',
    komform: 'KF',
    komclass: 'CL',
    kompage: 'PG',
    landingpage: 'LP',
    'internal komerce': 'IK',
  };
  if (map[norm]) return map[norm];
  const words = name.trim().split(/[\s/&]+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

const ROUTE_TITLES: Record<string, string> = {
  '/': 'KPI Dashboard',
  '/inbox': 'Inbox',
  '/chat': 'Chat',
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
  const { preference, theme, setTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [chatUnreadCount, setChatUnreadCount] = useState<number>(() => getInitialChatUnreadCount());
  const [spacesOpen, setSpacesOpen] = useState(true);
  const [devSearch, setDevSearch] = useState('');
  const [collapsedProductMenuOpen, setCollapsedProductMenuOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<{ label: string; top: number; left: number } | null>(null);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);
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
    const onChatUnread = (e: Event) => {
      const custom = e as CustomEvent<number>;
      if (typeof custom.detail === 'number') setChatUnreadCount(custom.detail);
    };
    window.addEventListener(CHAT_UNREAD_EVENT, onChatUnread);
    return () => window.removeEventListener(CHAT_UNREAD_EVENT, onChatUnread);
  }, []);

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
    setThemeMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!themeMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setThemeMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [themeMenuOpen]);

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
        'relative flex items-center text-[13.5px] font-medium transition-colors',
        collapsed
          ? 'w-9 h-9 mx-auto justify-center rounded-full'
          : 'justify-between gap-2.5 px-3 py-2 rounded-[11px]',
        isActive
          ? 'bg-[var(--bg-surface-secondary)] text-[var(--label-primary)] font-semibold dark:bg-white/[0.08] dark:text-white'
          : 'text-[var(--label-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--label-primary)]'
      );

  const renderSidebarContent = (collapsed: boolean) => {
    const navLinkClass = makeNavLinkClass(collapsed);
    return (
    <div className="flex flex-col h-full">
      {/* Top-Left Brand Home Anchor + Collapse Toggle */}
      <div
        className={cn(
          'h-[54px] flex items-center border-b border-[var(--separator)] shrink-0',
          collapsed ? 'justify-center px-2 gap-1' : 'justify-between px-3.5'
        )}
      >
        <Link
          to="/"
          title={collapsed ? 'KPI Workspace' : undefined}
          className={cn('flex items-center min-w-0 group', collapsed ? 'justify-center' : 'gap-2.5')}
        >
          <img
            src={sdlcLogo}
            alt="SDLC Komerce"
            className="w-7 h-7 rounded-[9px] object-contain shrink-0"
          />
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

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-lg text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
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
      </div>

      {/* Scrollable Outline Navigation */}
      <nav
        aria-label="Main navigation"
        onMouseOver={(e) => {
          if (!collapsed) return;
          const el = (e.target as HTMLElement).closest('a, button');
          if (!el) return;
          const label = el.getAttribute('title') || el.getAttribute('aria-label');
          if (!label) return;
          const rect = el.getBoundingClientRect();
          setHoveredNav({
            label,
            top: rect.top + rect.height / 2,
            left: rect.right + 10,
          });
        }}
        onMouseLeave={() => {
          if (collapsed) setHoveredNav(null);
        }}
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
          <NavLink to="/chat" title={collapsed ? 'Chat' : undefined} className={navLinkClass}>
            <span className="flex items-center gap-2.5">
              <Inbox className="w-4 h-4 shrink-0" />
              {!collapsed && 'Chat'}
            </span>
            {chatUnreadCount > 0 &&
              (collapsed ? (
                <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-[var(--sys-blue)]" />
              ) : (
                <span className="px-1.5 min-w-[20px] h-[20px] inline-flex items-center justify-center rounded-full text-[11px] font-semibold tabular-nums bg-[#EE8B2E] text-white">
                  {chatUnreadCount}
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

          {/* Unified "Development" Collapsible Sidebar Menu (All BE Task Management Spaces) */}
          <div>
            <button
              ref={collapsed ? collapsedProductBtnRef : undefined}
              type="button"
              title={collapsed ? 'Development' : undefined}
              aria-expanded={collapsed ? collapsedProductMenuOpen : spacesOpen}
              onClick={() => {
                if (collapsed) {
                  const rect = collapsedProductBtnRef.current?.getBoundingClientRect();
                  if (rect) {
                    setCollapsedProductMenuPos({
                      top: Math.max(12, Math.min(rect.top, window.innerHeight - 390)),
                      left: rect.right + 8,
                    });
                  }
                  setDevSearch('');
                  setCollapsedProductMenuOpen((v) => !v);
                } else {
                  setSpacesOpen((v) => !v);
                }
              }}
              className={cn(
                'relative flex items-center text-[13.5px] font-medium transition-colors cursor-pointer',
                collapsed ? 'w-9 h-9 mx-auto justify-center rounded-full' : 'w-full rounded-[9px] justify-between gap-2.5 px-2.5 py-1.5',
                (location.pathname === '/tasks' && Boolean(activeProductId)) ||
                  (collapsed && collapsedProductMenuOpen)
                  ? 'bg-[var(--bg-active)] text-[var(--sys-blue)]'
                  : 'text-[var(--label-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--label-primary)]'
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Code2 className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">Development</span>}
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
              <div className="mt-1 ml-3.5 pl-2.5 border-l border-[var(--separator)] space-y-1">
                {products.length > 8 && (
                  <div className="pr-1 pt-0.5">
                    <input
                      type="text"
                      value={devSearch}
                      onChange={(e) => setDevSearch(e.target.value)}
                      placeholder="Filter development…"
                      className="w-full h-7 px-2.5 rounded-[7px] bg-[var(--bg-surface-secondary)]/80 border border-[var(--separator)] text-[11.5px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)]"
                    />
                  </div>
                )}
                <div className="max-h-[268px] overflow-y-auto pr-0.5 space-y-0.5">
                  {products
                    .filter((p) => !devSearch.trim() || p.name.toLowerCase().includes(devSearch.trim().toLowerCase()))
                    .map((p) => {
                      const colorIdx = products.findIndex((x) => x.id === p.id);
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
                              style={{ backgroundColor: SPACE_COLORS[Math.max(0, colorIdx) % SPACE_COLORS.length] }}
                            >
                              {getProductShortCode(p.name)}
                            </span>
                          )}
                          <span className="truncate">{p.name}</span>
                        </button>
                      );
                    })}
                </div>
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
                { value: 'Lead', label: 'Tech Lead / Admin View' },
                { value: 'QA Lead', label: 'QA Lead View' },
                { value: 'FE Lead', label: 'FE Lead View' },
                { value: 'BE Lead', label: 'BE Lead View' },
                { value: 'PM Lead', label: 'PM Lead View' },
                { value: 'UI/UX Lead', label: 'UI/UX Lead View' },
                { value: 'Product Manager', label: 'Product Manager View' },
                { value: 'Backend', label: 'Backend Engineer View' },
                { value: 'Frontend', label: 'Frontend Engineer View' },
                { value: 'Mobile', label: 'Mobile Engineer View' },
                { value: 'Quality Assurance', label: 'QA Engineer View' },
                { value: 'UI/UX', label: 'UI/UX Designer View' },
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
            <div ref={themeMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setThemeMenuOpen((v) => !v)}
                title={`Appearance: ${preference === 'system' ? `System (${theme})` : preference}`}
                aria-label="Toggle appearance"
                aria-haspopup="menu"
                aria-expanded={themeMenuOpen}
                className="p-1.5 rounded-lg text-[var(--label-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--label-primary)] cursor-pointer"
              >
                {preference === 'system' ? (
                  <Monitor className="w-4 h-4" />
                ) : theme === 'dark' ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4" />
                )}
              </button>

              {themeMenuOpen && (
                <div
                  role="menu"
                  className={cn(
                    'absolute z-50 w-[168px] rounded-[12px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl p-1.5 space-y-0.5',
                    collapsed ? 'left-full bottom-0 ml-2' : 'right-0 bottom-full mb-2'
                  )}
                >
                  {(
                    [
                      { id: 'light', label: 'Light Mode', icon: <Sun className="w-3.5 h-3.5" /> },
                      { id: 'dark', label: 'Dark Mode', icon: <Moon className="w-3.5 h-3.5" /> },
                      { id: 'system', label: 'System', icon: <Monitor className="w-3.5 h-3.5" /> },
                    ] as const
                  ).map((opt) => {
                    const active = preference === opt.id;
                    return (
                      <button
                        key={opt.id}
                        role="menuitem"
                        type="button"
                        onClick={() => {
                          setTheme(opt.id);
                          setThemeMenuOpen(false);
                        }}
                        className={cn(
                          'w-full px-2.5 py-1.5 rounded-[8px] text-left text-[12.5px] flex items-center justify-between gap-2 transition-colors cursor-pointer',
                          active
                            ? 'bg-[var(--bg-active)] text-[var(--sys-blue)] font-medium'
                            : 'text-[var(--label-primary)] hover:bg-[var(--bg-hover)]'
                        )}
                      >
                        <span className="flex items-center gap-2">
                          {opt.icon}
                          <span>{opt.label}</span>
                        </span>
                        {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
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

  const isChatRoute = location.pathname === '/chat';

  return (
    <div
      className={cn(
        'flex bg-[var(--bg-canvas)] text-[var(--label-primary)]',
        isChatRoute ? 'h-screen overflow-hidden' : 'min-h-screen'
      )}
    >
      {/* Desktop Floating Adaptive Sidebar (Light & Dark Mode) */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 sticky top-0 h-screen p-2.5 z-30 transition-[width] duration-200 ease-out',
          sidebarCollapsed ? 'w-[88px]' : 'w-[264px]'
        )}
      >
        <div className="h-full rounded-[20px] bg-[var(--bg-surface)] text-[var(--label-primary)] border border-[var(--separator)] shadow-sm dark:shadow-xl overflow-hidden">
          {renderSidebarContent(sidebarCollapsed)}
        </div>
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
              'w-[268px] h-full bg-[var(--bg-surface)] text-[var(--label-primary)] border-r border-[var(--separator)] shadow-2xl',
              mobileDrawerClosing ? 'animate-drawer-slide-left-out' : 'animate-drawer-slide-left'
            )}
          >
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content Split Pane */}
      <div className={cn('flex-1 min-w-0 flex flex-col', isChatRoute && 'h-screen overflow-hidden')}>
        {/* Floating Bento Top Toolbar */}
        <header className="sticky top-0 z-20 pt-2.5 px-4 lg:px-6 pb-1 shrink-0">
          <div className="h-[50px] rounded-[16px] bg-[var(--bg-surface)]/92 backdrop-blur-md border border-[var(--separator)] px-4 flex items-center justify-between gap-3">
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

            <AppleNotificationCenter
              onOpenTask={(id) => {
                setInspectorTaskId(id);
                setInspectorSubtaskId(null);
                setInspectorTaskList([]);
              }}
            />

            {location.pathname !== '/' && location.pathname !== '/chat' && location.pathname !== '/tasks' && (
              <Button size="sm" onClick={() => openCreateTask()}>
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New Task</span>
              </Button>
            )}
          </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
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
          </div>
        </main>
      </div>

      {/* Collapsed Sidebar Hover Label Popover */}
      {sidebarCollapsed &&
        hoveredNav &&
        !collapsedProductMenuOpen &&
        createPortal(
          <div
            role="tooltip"
            style={{
              position: 'fixed',
              top: hoveredNav.top,
              left: hoveredNav.left,
              transform: 'translateY(-50%)',
              zIndex: 90,
            }}
            className="hidden lg:block pointer-events-none px-2.5 py-1.5 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl text-[12px] font-medium text-[var(--label-primary)] whitespace-nowrap"
          >
            {hoveredNav.label}
          </div>,
          document.body
        )}

      {/* Collapsed Sidebar "Development" Popover Menu */}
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
          className="hidden lg:flex lg:flex-col w-[228px] max-h-[min(380px,calc(100vh-24px))] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl p-1.5 gap-1"
        >
          <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] flex items-center justify-between shrink-0">
            <span>Development</span>
            <span className="tabular-nums">{products.length}</span>
          </div>
          {products.length > 8 && (
            <div className="px-1 shrink-0">
              <input
                type="text"
                autoFocus
                value={devSearch}
                onChange={(e) => setDevSearch(e.target.value)}
                placeholder="Filter development…"
                className="w-full h-7.5 px-2.5 rounded-[8px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)]"
              />
            </div>
          )}
          <div className="overflow-y-auto space-y-0.5 pr-0.5">
            {products
              .filter((p) => !devSearch.trim() || p.name.toLowerCase().includes(devSearch.trim().toLowerCase()))
              .map((p) => {
                const colorIdx = products.findIndex((x) => x.id === p.id);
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
                        style={{ backgroundColor: SPACE_COLORS[Math.max(0, colorIdx) % SPACE_COLORS.length] }}
                      >
                        {getProductShortCode(p.name)}
                      </span>
                    )}
                    <span className="truncate">{p.name}</span>
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Global Overlays (Seasonal Event scoped to Home menu only) */}
      {location.pathname === '/' && <EventOverlay />}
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

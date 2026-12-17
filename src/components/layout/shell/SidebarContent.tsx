import { Link, NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MOTION_SPRING } from '@/config';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckSquare,
  FileText,
  FlaskConical,
  Inbox,
  LayoutDashboard,
  Map,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Rocket,
  Settings,
  Terminal,
  Ticket,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { canAccessOps, isMarketingRole } from '@/lib/rbac';
import type { ProductResponse } from '@/types';
import { cn } from '@/lib/utils';
import sdlcLogo from '../../../../sdlclogo.svg';
import { ProductSpacesNav } from './ProductSpacesNav';
import { ProfileMenu } from './ProfileMenu';

const EXECUTION_ITEMS = [
  { to: '/performance', label: 'Team Performance', icon: TrendingUp },
  { to: '/tasks', label: 'Everything (Tasks)', icon: CheckSquare },
  { to: '/sprints', label: 'Sprints', icon: Zap },
];

const PRODUCT_RELEASE_ITEMS = [
  { to: '/roadmap', label: 'Roadmap', icon: Map },
  { to: '/prds', label: 'PRDs & Specs', icon: FileText },
  { to: '/qa', label: 'QA Test Cases', icon: FlaskConical },
  { to: '/deployments', label: 'Deployments', icon: Rocket },
  { to: '/incidents', label: 'Incidents', icon: AlertTriangle },
  { to: '/tickets', label: 'Support Tickets', icon: Ticket },
];

const MARKETING_NAV_ITEMS = [
  { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/tasks', label: 'Task', icon: CheckSquare, end: false },
  { to: '/performance', label: 'Team Performance', icon: TrendingUp, end: false },
  { to: '/calendar', label: 'Calendar', icon: Calendar, end: false },
];

const WORKSPACE_ITEMS = [
  { to: '/ops', label: 'Ops & Logs', icon: Terminal },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function SidebarContent({
  collapsed,
  products,
  activeProductId,
  inboxUnreadCount,
  onToggleCollapse,
  onCloseMobile,
}: {
  collapsed: boolean;
  products: ProductResponse[];
  activeProductId: string | null;
  inboxUnreadCount: number;
  onToggleCollapse: () => void;
  onCloseMobile?: () => void;
}) {
  const { user } = useAuth();
  const isMarketing = isMarketingRole(user?.role_name);
  const visibleWorkspaceItems = WORKSPACE_ITEMS.filter(
    (item) => item.to !== '/ops' || canAccessOps(user?.role_name)
  );

  const pillLayoutId = onCloseMobile ? 'sidebar-mobile-active-pill' : 'sidebar-desktop-active-pill';

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'relative flex items-center text-[13.5px] font-medium transition-colors duration-150 active:scale-[0.985]',
      collapsed
        ? 'justify-center px-0 py-2 rounded-full'
        : 'justify-between gap-2.5 px-3 py-2 rounded-[11px]',
      isActive
        ? 'text-label-primary font-semibold dark:text-white'
        : 'text-label-secondary hover:bg-hover hover:text-label-primary'
    );

  const renderActivePill = (isActive: boolean) =>
    isActive ? (
      <motion.span
        layoutId={pillLayoutId}
        transition={MOTION_SPRING.pill}
        aria-hidden="true"
        className={cn(
          'absolute inset-0 bg-surface-secondary dark:bg-white/[0.08] pointer-events-none',
          collapsed ? 'rounded-full' : 'rounded-[11px]'
        )}
      />
    ) : null;

  const renderSection = (
    title: string,
    items: { to: string; label: string; icon: typeof TrendingUp }[]
  ) => (
    <div className={collapsed ? 'pt-2 border-t border-separator/70' : ''}>
      {!collapsed && (
        <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-label-tertiary">
          {title}
        </div>
      )}
      <div className={cn('space-y-0.5', !collapsed && 'mt-0.5')}>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={collapsed ? item.label : undefined}
              className={navLinkClass}
            >
              {({ isActive }) => (
                <>
                  {renderActivePill(isActive)}
                  <span className="relative z-10 flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && item.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div
        className={cn(
          'h-[54px] flex items-center border-b border-separator shrink-0',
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
              <div className="text-[14px] font-semibold text-label-primary tracking-tight leading-none truncate">
                KPI Workspace
              </div>
              <div className="text-[11px] text-label-tertiary mt-0.5 truncate">
                SDLC & Performance
              </div>
            </div>
          )}
        </Link>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-lg text-label-secondary hover:text-label-primary hover:bg-hover cursor-pointer transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
          {!collapsed && onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1 rounded-lg text-label-secondary"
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
        className={cn('flex-1 overflow-y-auto py-3', collapsed ? 'px-2 space-y-3' : 'px-2.5 space-y-5')}
      >
        {isMarketing ? (
          <div className="space-y-0.5">
            {MARKETING_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  title={collapsed ? item.label : undefined}
                  className={navLinkClass}
                >
                  {({ isActive }) => (
                    <>
                      {renderActivePill(isActive)}
                      <span className="relative z-10 flex items-center gap-2.5">
                        <Icon className="w-4 h-4 shrink-0" />
                        {!collapsed && item.label}
                      </span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        ) : (
          <>
            <div className="space-y-0.5">
              <NavLink to="/" end title={collapsed ? 'Home' : undefined} className={navLinkClass}>
                {({ isActive }) => (
                  <>
                    {renderActivePill(isActive)}
                    <span className="relative z-10 flex items-center gap-2.5">
                      <LayoutDashboard className="w-4 h-4 shrink-0" />
                      {!collapsed && 'Home'}
                    </span>
                  </>
                )}
              </NavLink>
              <NavLink to="/inbox" title={collapsed ? 'Inbox' : undefined} className={navLinkClass}>
                {({ isActive }) => (
                  <>
                    {renderActivePill(isActive)}
                    <span className="relative z-10 flex items-center gap-2.5">
                      <Inbox className="w-4 h-4 shrink-0" />
                      {!collapsed && 'Inbox'}
                    </span>
                    {inboxUnreadCount > 0 &&
                      (collapsed ? (
                        <span className="relative z-10 absolute top-1.5 right-2 w-2 h-2 rounded-full bg-sys-blue" />
                      ) : (
                        <span
                          key={inboxUnreadCount}
                          className="relative z-10 animate-badge-pop px-1.5 min-w-[20px] h-[20px] inline-flex items-center justify-center rounded-full text-[11px] font-semibold tabular-nums bg-[#EE8B2E] text-white"
                        >
                          {inboxUnreadCount}
                        </span>
                      ))}
                  </>
                )}
              </NavLink>
              <NavLink to="/chat" title={collapsed ? 'Chat' : undefined} className={navLinkClass}>
                {({ isActive }) => (
                  <>
                    {renderActivePill(isActive)}
                    <span className="relative z-10 flex items-center gap-2.5">
                      <MessageSquare className="w-4 h-4 shrink-0" />
                      {!collapsed && 'Chat'}
                    </span>
                  </>
                )}
              </NavLink>
              <NavLink to="/daily-log" title={collapsed ? 'Daily Log' : undefined} className={navLinkClass}>
                {({ isActive }) => (
                  <>
                    {renderActivePill(isActive)}
                    <span className="relative z-10 flex items-center gap-2.5">
                      <BookOpen className="w-4 h-4 shrink-0" />
                      {!collapsed && 'Daily Log'}
                    </span>
                  </>
                )}
              </NavLink>
              <NavLink to="/calendar" title={collapsed ? 'Calendar' : undefined} className={navLinkClass}>
                {({ isActive }) => (
                  <>
                    {renderActivePill(isActive)}
                    <span className="relative z-10 flex items-center gap-2.5">
                      <Calendar className="w-4 h-4 shrink-0" />
                      {!collapsed && 'Calendar'}
                    </span>
                  </>
                )}
              </NavLink>

              <ProductSpacesNav
                products={products}
                collapsed={collapsed}
                activeProductId={activeProductId}
              />
            </div>

            {renderSection('Execution & KPI', EXECUTION_ITEMS)}
            {renderSection('Product & Release', PRODUCT_RELEASE_ITEMS)}
            {renderSection('Workspace', visibleWorkspaceItems)}
          </>
        )}
      </nav>

      {/* Bottom Profile Popover */}
      <div className="p-2.5 border-t border-separator shrink-0">
        <ProfileMenu collapsed={collapsed} />
      </div>
    </div>
  );
}

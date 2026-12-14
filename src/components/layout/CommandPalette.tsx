import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckSquare,
  FileText,
  FlaskConical,
  Inbox,
  LayoutDashboard,
  Map,
  Rocket,
  Settings,
  Terminal,
  Ticket,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { StatusPill } from '@/components/shared';
import { useAuth } from '@/context/AuthContext';
import { canAccessMarketingPath, canAccessOps, isMarketingRole } from '@/lib/rbac';
import { useTaskJumpListQuery } from '@/hooks/queries/useTaskQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

const QUICK_ROUTES = [
  { label: 'KPI Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Tasks (List & Kanban Board)', path: '/tasks', icon: CheckSquare },
  { label: 'Team Performance & KPI Scores', path: '/performance', icon: TrendingUp },
  { label: 'Internal & ClickUp Sprints', path: '/sprints', icon: Zap },
  { label: 'Quarterly Roadmap', path: '/roadmap', icon: Map },
  { label: 'PRDs & Gherkin Specs', path: '/prds', icon: FileText },
  { label: 'QA Master Test Cases', path: '/qa', icon: FlaskConical },
  { label: 'Deployments & Release Reviews', path: '/deployments', icon: Rocket },
  { label: 'Production Incidents', path: '/incidents', icon: AlertTriangle },
  { label: 'Support Tickets', path: '/tickets', icon: Ticket },
  { label: 'Daily Standup Log', path: '/daily-log', icon: BookOpen },
  { label: 'Workspace Calendar', path: '/calendar', icon: Calendar },
  { label: 'Inbox & Notifications', path: '/inbox', icon: Inbox },
  { label: 'Ops Tools (MongoLog, Xendit, Monit)', path: '/ops', icon: Terminal },
  { label: 'Workspace Settings & Statuses', path: '/settings', icon: Settings },
];

export function CommandPalette({
  open,
  onClose,
  onSelectTask,
}: {
  open: boolean;
  onClose: () => void;
  onSelectTask: (taskId: number) => void;
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query.trim(), 150);
  const { data: jumpData } = useTaskJumpListQuery(debouncedQuery || undefined, undefined, open);
  const tasks = (jumpData?.tasks ?? []).slice(0, 8);
  const isMarketing = isMarketingRole(user?.role_name);
  const allowedRoutes = QUICK_ROUTES.filter((r) => {
    if (isMarketing) return canAccessMarketingPath(r.path);
    return r.path !== '/ops' || canAccessOps(user?.role_name);
  });

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  return (
    <CommandDialog open={open} onOpenChange={(next) => !next && onClose()}>
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder="Jump to page or search tasks by code / title…"
      />
      <CommandList>
        <CommandEmpty>No matching pages or tasks found.</CommandEmpty>

        <CommandGroup heading="Workspace">
          {allowedRoutes.map((route) => {
            const Icon = route.icon;
            return (
              <CommandItem
                key={route.path}
                value={route.label}
                onSelect={() => {
                  navigate(route.path);
                  onClose();
                }}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 text-label-secondary" />
                  <span>{route.label}</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-label-tertiary" />
              </CommandItem>
            );
          })}
        </CommandGroup>

        {tasks.length > 0 && (
          <CommandGroup heading="Tasks">
            {tasks.map((t) => (
              <CommandItem
                key={t.id}
                value={`${t.task_code} ${t.title}`}
                onSelect={() => {
                  onSelectTask(t.id);
                  onClose();
                }}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono-code text-[11.5px] font-medium text-sys-blue shrink-0">
                    {t.task_code}
                  </span>
                  <span className="truncate">{t.title}</span>
                </span>
                <StatusPill status={t.status} size="xs" />
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}

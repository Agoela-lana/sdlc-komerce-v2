import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  LayoutDashboard,
  CheckSquare,
  TrendingUp,
  Zap,
  Map,
  FileText,
  FlaskConical,
  Rocket,
  AlertTriangle,
  Ticket,
  Calendar,
  BookOpen,
  Inbox,
  Settings,
  Terminal,
  ArrowRight,
} from 'lucide-react';
import { taskApi } from '../../lib/api';
import type { TaskJumpItem } from '../../types/api';
import { cn } from '../../lib/utils';
import { StatusPill } from '../ui/Primitives';

const QUICK_ROUTES = [
  { label: 'KPI Dashboard', path: '/', icon: LayoutDashboard, group: 'Pages' },
  { label: 'Tasks (List & Kanban Board)', path: '/tasks', icon: CheckSquare, group: 'Pages' },
  { label: 'Team Performance & KPI Scores', path: '/performance', icon: TrendingUp, group: 'Pages' },
  { label: 'Internal & ClickUp Sprints', path: '/sprints', icon: Zap, group: 'Pages' },
  { label: 'Quarterly Roadmap', path: '/roadmap', icon: Map, group: 'Pages' },
  { label: 'PRDs & Gherkin Specs', path: '/prds', icon: FileText, group: 'Pages' },
  { label: 'QA Master Test Cases', path: '/qa', icon: FlaskConical, group: 'Pages' },
  { label: 'Deployments & Release Reviews', path: '/deployments', icon: Rocket, group: 'Pages' },
  { label: 'Production Incidents', path: '/incidents', icon: AlertTriangle, group: 'Pages' },
  { label: 'Support Tickets', path: '/tickets', icon: Ticket, group: 'Pages' },
  { label: 'Daily Standup Log', path: '/daily-log', icon: BookOpen, group: 'Pages' },
  { label: 'Workspace Calendar', path: '/calendar', icon: Calendar, group: 'Pages' },
  { label: 'Inbox & Notifications', path: '/inbox', icon: Inbox, group: 'Pages' },
  { label: 'Ops Tools (MongoLog, Xendit, Monit)', path: '/ops', icon: Terminal, group: 'Pages' },
  { label: 'Workspace Settings & Statuses', path: '/settings', icon: Settings, group: 'Pages' },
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
  const [query, setQuery] = useState('');
  const [tasks, setTasks] = useState<TaskJumpItem[]>([]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const t = setTimeout(async () => {
      try {
        const res = await taskApi.jumpList(query.trim() || undefined);
        if (active) setTasks(res.tasks.slice(0, 8));
      } catch {
        if (active) setTasks([]);
      }
    }, 120);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [open, query]);

  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setClosing(false);
      return;
    }
    if (rendered) {
      setClosing(true);
      const t = window.setTimeout(() => {
        setRendered(false);
        setClosing(false);
      }, 210);
      return () => window.clearTimeout(t);
    }
  }, [open, rendered]);

  if (!rendered) return null;

  const filteredRoutes = QUICK_ROUTES.filter((r) =>
    r.label.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 6);

  return (
    <div
      className={cn(
        'fixed inset-0 z-[80] flex items-start justify-center pt-[12vh] px-4 bg-black/35 backdrop-blur-xs',
        closing ? 'animate-backdrop-fade-out pointer-events-none' : 'animate-backdrop-fade'
      )}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'glass-panel w-full max-w-xl rounded-[20px] overflow-hidden',
          closing ? 'animate-popup-bounce-out' : 'animate-popup-bounce'
        )}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--separator)]">
          <Search className="w-4.5 h-4.5 text-[var(--sys-blue)] shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a task code, title, or workspace module…"
            className="flex-1 bg-transparent text-[15px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none"
          />
          <kbd className="px-2 py-0.5 text-[11px] font-mono-code rounded-md bg-[var(--bg-surface-secondary)] text-[var(--label-tertiary)] border border-[var(--separator)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2.5 space-y-3">
          {tasks.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                Tasks
              </div>
              <div className="space-y-0.5">
                {tasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectTask(t.id);
                    }}
                    className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-[10px] hover:bg-[var(--bg-hover)] text-left cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono-code text-[11.5px] font-medium px-1.5 py-0.5 rounded bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)] shrink-0">
                        {t.task_code}
                      </span>
                      <span className="text-[13.5px] text-[var(--label-primary)] truncate">{t.title}</span>
                    </div>
                    <StatusPill status={t.status} size="xs" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredRoutes.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                Navigate Workspace
              </div>
              <div className="space-y-0.5">
                {filteredRoutes.map((r) => {
                  const Icon = r.icon;
                  return (
                    <button
                      key={r.path}
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate(r.path);
                      }}
                      className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-[10px] hover:bg-[var(--bg-hover)] text-left cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 text-[var(--label-secondary)]" />
                        <span className="text-[13.5px] text-[var(--label-primary)]">{r.label}</span>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--label-tertiary)]" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tasks.length === 0 && filteredRoutes.length === 0 && (
            <div className="py-10 text-center text-[13px] text-[var(--label-secondary)]">
              No matching tasks or pages for “{query}”. Try a task code like <span className="font-mono-code">KC-101</span>.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

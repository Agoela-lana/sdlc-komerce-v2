import { useQuery } from '@tanstack/react-query';
import { FlaskConical } from 'lucide-react';
import { performanceApi } from '@/services/api';
import { StatusPill } from '@/components/shared/StatusPill';

export function MemberQaTasksSection({
  userId,
  role,
  quarter,
  year,
}: {
  userId: number;
  role?: string;
  quarter: number;
  year: number;
}) {
  const isQa = (role || '').toLowerCase().includes('quality') || (role || '').toLowerCase() === 'qa';
  const tasksQuery = useQuery({
    queryKey: ['performance', userId, isQa ? 'qa-tasks' : 'tasks', quarter, year],
    queryFn: ({ signal }) =>
      isQa
        ? performanceApi.qaTasks(userId, { quarter, year, limit: 30 }, signal)
        : performanceApi.tasks(userId, { quarter, year, limit: 30 }, signal),
  });

  const groups = tasksQuery.data?.groups ?? [];
  const total = tasksQuery.data?.total ?? 0;

  if (tasksQuery.isLoading) {
    return (
      <p className="text-[12.5px] text-label-tertiary py-2">
        Loading {isQa ? 'QA' : 'assigned'} tasks…
      </p>
    );
  }
  if (total === 0) return null;

  return (
    <div className="space-y-2.5 pt-2 border-t border-separator">
      <h4 className="text-[13px] font-semibold flex items-center gap-1.5 text-label-primary">
        <FlaskConical className="w-4 h-4 text-sys-purple" /> {isQa ? 'QA Tasks' : 'Quarterly Tasks'} ({total})
      </h4>
      <div className="space-y-2">
        {groups.map((grp) => (
          <div key={grp.status} className="space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-label-tertiary">
              {grp.status} ({grp.tasks.length})
            </div>
            {grp.tasks.slice(0, 6).map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface-secondary/50 border border-separator text-[12.5px]"
              >
                <div className="min-w-0 truncate">
                  <span className="font-mono-code text-[11px] text-sys-blue mr-1.5">
                    {t.task_code}
                  </span>
                  <span className="font-medium text-label-primary">{t.title}</span>
                </div>
                <StatusPill status={t.status} size="xs" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

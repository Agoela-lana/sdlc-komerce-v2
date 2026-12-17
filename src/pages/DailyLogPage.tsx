import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, CheckCircle2, History, Send, Users } from 'lucide-react';
import { getListItemMotion } from '@/config/motion.config';
import { dailyLogApi } from '@/services/api';
import {
  useDailyLogByDateQuery,
  useDailyLogFeedQuery,
  useDailyLogMyTasksQuery,
} from '@/hooks/queries/useOperationsQueries';
import { queryKeys } from '@/lib/queryKeys';
import { toLocalISODate, todayISO } from '../lib/utils';
import {
  Avatar,
  Button,
  ProgressBar,
  RichHtmlContent,
  SegmentedControl,
  SkeletonTransition,
  StatusPill,
  labelClass,
  textareaClass,
} from '@/components/shared';
import { hasHtmlMarkup } from '@/lib/richHtml';
import { DailyLogSkeleton } from '../components/ui/PageSkeletons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

function getLast30DaysRange() {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 30);
  return {
    start_date: toLocalISODate(start),
    end_date: toLocalISODate(end),
  };
}

export function DailyLogPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'my' | 'feed' | 'history'>('my');
  const [date, setDate] = useState(todayISO());
  const [selectedBySprint, setSelectedBySprint] = useState<Record<number, number[]>>({});
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [inspectUser, setInspectUser] = useState<{ id: number; name: string } | null>(null);

  const isPM = (user?.role_name || '').toLowerCase() === 'product manager';
  const canInspectHistory =
    isPM || (user?.role_name || '').toLowerCase() === 'lead';
  const range30 = getLast30DaysRange();

  const myTasksQuery = useDailyLogMyTasksQuery();
  const logQuery = useDailyLogByDateQuery(date);
  const feedQuery = useDailyLogFeedQuery(date, {
    created_by_user_id: isPM && user?.id ? user.id : undefined,
  });
  const historyQuery = useQuery({
    queryKey: ['daily-log', 'history', range30.start_date, range30.end_date],
    queryFn: ({ signal }) => dailyLogApi.history(range30, signal),
    enabled: tab === 'history',
  });
  const userHistoryQuery = useQuery({
    queryKey: ['daily-log', 'user-history', inspectUser?.id, range30.start_date, range30.end_date],
    queryFn: ({ signal }) =>
      dailyLogApi.userHistory({ user_id: inspectUser!.id, ...range30 }, signal),
    enabled: Boolean(inspectUser && canInspectHistory),
  });

  const mySprints = myTasksQuery.data ?? [];
  const existingLog = logQuery.data ?? null;
  const feed = feedQuery.data ?? null;
  const loading = myTasksQuery.isLoading && logQuery.isLoading;

  useEffect(() => {
    if (existingLog) {
      setNotes(existingLog.notes || '');
      const map: Record<number, number[]> = {};
      existingLog.items?.forEach((it) => {
        map[it.sprint_id] = it.task_ids || [];
      });
      setSelectedBySprint(map);
    } else if (!logQuery.isLoading) {
      setNotes('');
      setSelectedBySprint({});
    }
  }, [existingLog, logQuery.isLoading, date]);

  const toggleTask = (sprintId: number, taskId: number) => {
    setSelectedBySprint((prev) => {
      const current = prev[sprintId] || [];
      const exists = current.includes(taskId);
      return {
        ...prev,
        [sprintId]: exists ? current.filter((x) => x !== taskId) : [...current, taskId],
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      toast('Notes required', 'error', 'Add a concise summary of today’s progress.');
      return;
    }
    // Backend POST /daily-log rejects sprint_id === 0 (binding:"required")
    const items = Object.entries(selectedBySprint)
      .filter(([sid, ids]) => Number(sid) > 0 && ids.length > 0)
      .map(([sid, ids]) => ({ sprint_id: Number(sid), task_ids: ids }));

    setSaving(true);
    try {
      await dailyLogApi.submit({ log_date: date, items, notes: notes.trim() });
      toast('Daily log saved', 'success', `Logged for ${date}`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.dailyLog.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.kpi.all }),
      ]);
    } catch (err) {
      toast('Could not save daily log', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSaving(false);
    }
  };

  const compliancePct =
    feed && feed.total_engineers > 0 ? Math.round((feed.submitted / feed.total_engineers) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold font-display">Daily Standup Log</h2>
          <p className="text-[13px] text-label-secondary">
            Check off active sprint tasks and share today’s focus with the team.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <input
            type="date"
            aria-label="Log date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-9 px-3 rounded-[10px] bg-surface border border-separator text-[13px]"
          />
          <SegmentedControl
            value={tab}
            onChange={setTab}
            options={[
              { value: 'my', label: 'My Log', icon: <BookOpen className="w-3.5 h-3.5" /> },
              { value: 'feed', label: 'Team Feed', icon: <Users className="w-3.5 h-3.5" /> },
              { value: 'history', label: 'History', icon: <History className="w-3.5 h-3.5" /> },
            ]}
          />
        </div>
      </div>

      <SkeletonTransition loading={loading} skeleton={<DailyLogSkeleton />}>
      {tab === 'my' ? (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Task Picker */}
          <div className="lg:col-span-7 space-y-4">
            <div className="apple-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold">Select Active Sprint Tasks</h3>
                {existingLog && (
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-sys-green">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Submitted
                  </span>
                )}
              </div>

              {mySprints.length === 0 ? (
                <p className="text-[13px] text-label-secondary py-4">
                  No active sprint tasks assigned to you right now. You can still submit your daily notes.
                </p>
              ) : (
                <div className="space-y-4">
                  {mySprints.map((sp) => (
                    <div key={sp.sprint_id} className="space-y-2">
                      <div className="text-[12px] font-semibold uppercase tracking-wider text-label-tertiary">
                        {sp.sprint_title}
                      </div>
                      <div className="space-y-1.5">
                        {sp.tasks.map((t) => {
                          const checked = (selectedBySprint[sp.sprint_id] || []).includes(t.task_id);
                          return (
                            <label
                              key={t.task_id}
                              className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-sys-blue/8 border-sys-blue/40'
                                  : 'bg-surface-secondary/55 border-separator hover:border-separator-strong'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleTask(sp.sprint_id, t.task_id)}
                                  className="rounded accent-sys-blue"
                                />
                                <span className={`text-[13.5px] truncate ${t.is_subtask ? 'text-label-secondary' : 'font-medium text-label-primary'}`}>
                                  {t.task_name}
                                </span>
                              </div>
                              <StatusPill status={t.status} size="xs" />
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Notes Composer */}
          <div className="lg:col-span-5 apple-card p-5 space-y-4">
            <div>
              <label className={labelClass}>Daily Update & Blockers *</label>
              <textarea
                required
                rows={7}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="What did you complete, what are you working on today, and are there any blockers?"
                className={textareaClass}
              />
            </div>
            <Button type="submit" size="lg" className="w-full" loading={saving}>
              <Send className="w-4 h-4" /> {existingLog ? 'Update Daily Log' : 'Submit Daily Log'}
            </Button>
          </div>
        </form>
      ) : tab === 'feed' ? (
        <div className="space-y-4">
          {feed && (
            <div className="apple-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-[13px] font-semibold">
                  Team Submission Rate ({date})
                </div>
                <div className="text-[12.5px] text-label-secondary tabular-nums">
                  {feed.submitted} of {feed.total_engineers} engineers submitted ({compliancePct}%)
                </div>
              </div>
              <div className="w-full sm:w-56">
                <ProgressBar value={compliancePct} color="var(--sys-green)" />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(feed?.feed || []).map((entry, idx) => (
              <motion.div
                key={entry.user_id}
                {...getListItemMotion(idx)}
                onClick={() =>
                  canInspectHistory &&
                  setInspectUser({ id: entry.user_id, name: entry.user_name })
                }
                className={`apple-card p-5 space-y-3 ${canInspectHistory ? 'cursor-pointer hover:border-sys-blue/40 transition-colors' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={entry.user_name} src={entry.profile_picture} size="sm" />
                    <div>
                      <div className="text-[14px] font-semibold">{entry.user_name}</div>
                      <div className="text-[12px] text-label-secondary">{entry.role_name}</div>
                    </div>
                  </div>
                  {entry.has_submitted ? (
                    <StatusPill status="live" size="xs" />
                  ) : (
                    <span className="text-[11.5px] px-2.5 py-0.5 rounded-full bg-surface-secondary text-label-tertiary">
                      Not submitted
                    </span>
                  )}
                </div>

                {entry.log ? (
                  hasHtmlMarkup(entry.log.notes) ? (
                    <RichHtmlContent
                      html={entry.log.notes}
                      className="bg-surface-secondary/55 p-3.5 rounded-xl border border-separator"
                    />
                  ) : (
                    <p className="text-[13.5px] text-label-primary leading-relaxed whitespace-pre-wrap bg-surface-secondary/55 p-3.5 rounded-xl border border-separator">
                      {entry.log.notes}
                    </p>
                  )
                ) : (
                  <p className="text-[12.5px] text-label-tertiary italic">Waiting for today’s standup update…</p>
                )}
              </motion.div>
            ))}
          </div>
          {inspectUser && (
            <div className="apple-card p-5 space-y-3 border-sys-blue/35">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[14px] font-semibold">
                  30-Day History — {inspectUser.name}
                </div>
                <Button size="sm" variant="ghost" onClick={() => setInspectUser(null)}>
                  Close
                </Button>
              </div>
              {userHistoryQuery.isLoading ? (
                <p className="text-[12.5px] text-label-tertiary">Loading history…</p>
              ) : (userHistoryQuery.data ?? []).length === 0 ? (
                <p className="text-[12.5px] text-label-tertiary">No logs in the last 30 days.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {(userHistoryQuery.data ?? []).map((h) => (
                    <div
                      key={h.id}
                      className="p-3 rounded-xl bg-surface-secondary/60 border border-separator text-[12.5px]"
                    >
                      <div className="font-mono-code text-[11.5px] text-sys-blue font-semibold">
                        {h.log_date}
                      </div>
                      {hasHtmlMarkup(h.notes) ? (
                        <RichHtmlContent html={h.notes} compact className="mt-1" />
                      ) : (
                        <p className="mt-1 text-label-primary whitespace-pre-wrap">{h.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : tab === 'history' ? (
        <div className="space-y-3">
          {(historyQuery.data ?? []).length === 0 ? (
            <div className="apple-card p-8 text-center text-[13px] text-label-tertiary">
              No daily log history recorded yet.
            </div>
          ) : (
            (historyQuery.data ?? []).map((entry, idx) => (
              <motion.div key={entry.id} {...getListItemMotion(idx)} className="apple-card p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[13.5px] font-semibold font-mono-code text-sys-blue">
                    {entry.log_date}
                  </span>
                  <span className="text-[11.5px] text-label-tertiary">
                    {entry.items?.length || 0} sprint group(s)
                  </span>
                </div>
                {hasHtmlMarkup(entry.notes) ? (
                  <RichHtmlContent html={entry.notes} compact />
                ) : (
                  <p className="text-[13px] text-label-primary whitespace-pre-wrap leading-relaxed">
                    {entry.notes}
                  </p>
                )}
              </motion.div>
            ))
          )}
        </div>
      ) : null}
      </SkeletonTransition>
    </div>
  );
}

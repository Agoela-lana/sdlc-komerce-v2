import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Send, Users } from 'lucide-react';
import { dailyLogApi } from '../lib/api';
import type { DailyLogFeedResponse, DailyLogResponse, MyActiveSprintResponse } from '../types/api';
import { todayISO } from '../lib/utils';
import {
  Avatar,
  Button,
  ProgressBar,
  SegmentedControl,
  SkeletonTransition,
  StatusPill,
  labelClass,
  textareaClass,
} from '../components/ui/Primitives';
import { DailyLogSkeleton } from '../components/ui/PageSkeletons';
import { useToast } from '../context/ToastContext';

export function DailyLogPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<'my' | 'feed'>('my');
  const [date, setDate] = useState(todayISO());
  const [mySprints, setMySprints] = useState<MyActiveSprintResponse[]>([]);
  const [selectedBySprint, setSelectedBySprint] = useState<Record<number, number[]>>({});
  const [notes, setNotes] = useState('');
  const [existingLog, setExistingLog] = useState<DailyLogResponse | null>(null);
  const [feed, setFeed] = useState<DailyLogFeedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sprints, log, teamFeed] = await Promise.all([
        dailyLogApi.myTasks().catch(() => []),
        dailyLogApi.getByDate(date).catch(() => null),
        dailyLogApi.feed({ date }).catch(() => null),
      ]);
      setMySprints(sprints);
      setExistingLog(log);
      setFeed(teamFeed);
      if (log) {
        setNotes(log.notes || '');
        const map: Record<number, number[]> = {};
        log.items?.forEach((it) => {
          map[it.sprint_id] = it.task_ids || [];
        });
        setSelectedBySprint(map);
      } else {
        setNotes('');
        setSelectedBySprint({});
      }
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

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
    const items = Object.entries(selectedBySprint)
      .filter(([sid, ids]) => Number(sid) > 0 && ids.length > 0)
      .map(([sid, ids]) => ({ sprint_id: Number(sid), task_ids: ids }));

    setSaving(true);
    try {
      await dailyLogApi.submit({ log_date: date, items, notes: notes.trim() });
      toast('Daily log saved', 'success', `Logged for ${date}`);
      load();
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
          <p className="text-[13px] text-[var(--label-secondary)]">
            Check off active sprint tasks and share today’s focus with the team.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <input
            type="date"
            aria-label="Log date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-9 px-3 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--separator)] text-[13px]"
          />
          <SegmentedControl
            value={tab}
            onChange={setTab}
            options={[
              { value: 'my', label: 'My Log', icon: <BookOpen className="w-3.5 h-3.5" /> },
              { value: 'feed', label: 'Team Feed', icon: <Users className="w-3.5 h-3.5" /> },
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
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--sys-green)]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Submitted
                  </span>
                )}
              </div>

              {mySprints.length === 0 ? (
                <p className="text-[13px] text-[var(--label-secondary)] py-4">
                  No active sprint tasks assigned to you right now. You can still submit your daily notes.
                </p>
              ) : (
                <div className="space-y-4">
                  {mySprints.map((sp) => (
                    <div key={sp.sprint_id} className="space-y-2">
                      <div className="text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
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
                                  ? 'bg-[var(--sys-blue)]/8 border-[var(--sys-blue)]/40'
                                  : 'bg-[var(--bg-surface-secondary)]/55 border-[var(--separator)] hover:border-[var(--separator-strong)]'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleTask(sp.sprint_id, t.task_id)}
                                  className="rounded accent-[var(--sys-blue)]"
                                />
                                <span className={`text-[13.5px] truncate ${t.is_subtask ? 'text-[var(--label-secondary)]' : 'font-medium text-[var(--label-primary)]'}`}>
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
      ) : (
        <div className="space-y-4">
          {feed && (
            <div className="apple-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-[13px] font-semibold">
                  Team Submission Rate ({date})
                </div>
                <div className="text-[12.5px] text-[var(--label-secondary)] tabular-nums">
                  {feed.submitted} of {feed.total_engineers} engineers submitted ({compliancePct}%)
                </div>
              </div>
              <div className="w-full sm:w-56">
                <ProgressBar value={compliancePct} color="var(--sys-green)" />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(feed?.feed || []).map((entry) => (
              <div key={entry.user_id} className="apple-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={entry.user_name} src={entry.profile_picture} size="sm" />
                    <div>
                      <div className="text-[14px] font-semibold">{entry.user_name}</div>
                      <div className="text-[12px] text-[var(--label-secondary)]">{entry.role_name}</div>
                    </div>
                  </div>
                  {entry.has_submitted ? (
                    <StatusPill status="live" size="xs" />
                  ) : (
                    <span className="text-[11.5px] px-2.5 py-0.5 rounded-full bg-[var(--bg-surface-secondary)] text-[var(--label-tertiary)]">
                      Not submitted
                    </span>
                  )}
                </div>

                {entry.log ? (
                  <p className="text-[13.5px] text-[var(--label-primary)] leading-relaxed whitespace-pre-wrap bg-[var(--bg-surface-secondary)]/55 p-3.5 rounded-xl border border-[var(--separator)]">
                    {entry.log.notes}
                  </p>
                ) : (
                  <p className="text-[12.5px] text-[var(--label-tertiary)] italic">Waiting for today’s standup update…</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      </SkeletonTransition>
    </div>
  );
}

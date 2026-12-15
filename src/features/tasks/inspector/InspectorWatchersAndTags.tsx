import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Eye, Plus, Tag, X } from 'lucide-react';
import { tagApi, taskApi } from '@/services/api';
import { queryKeys } from '@/lib/queryKeys';
import { Avatar, Button } from '@/components/shared';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useToast } from '@/context/ToastContext';
import type { SubtaskResponse, TaskResponse, UserResponse } from '@/types';

export function InspectorWatchersAndTags({
  task,
  activeSubtask,
  users,
  onChanged,
}: {
  task: TaskResponse;
  activeSubtask: SubtaskResponse | null;
  users: UserResponse[];
  onChanged: () => Promise<void>;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [watchersOpen, setWatchersOpen] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [newTagName, setNewTagName] = useState('');

  const tagsQuery = useQuery({
    queryKey: queryKeys.tags.all(),
    queryFn: ({ signal }) => tagApi.listTags(undefined, signal),
    enabled: tagsOpen,
  });

  const watchers = activeSubtask ? activeSubtask.watchers || [] : task.watchers || [];
  const tags = activeSubtask ? activeSubtask.tags || [] : task.tags || [];
  const watcherIds = watchers.map((w) => w.id);

  const toggleWatcher = async (userId: number) => {
    const next = watcherIds.includes(userId)
      ? watcherIds.filter((id) => id !== userId)
      : [...watcherIds, userId];
    try {
      if (activeSubtask) {
        await taskApi.updateSubtaskWatchers(task.id, activeSubtask.id, next);
      } else {
        await taskApi.updateTaskWatchers(task.id, next);
      }
      await onChanged();
    } catch (err) {
      toast('Failed to update watchers', 'error', err instanceof Error ? err.message : '');
    }
  };

  const attachTag = async (payload: { tag_id?: number; name?: string; color?: string }) => {
    try {
      if (activeSubtask) {
        await tagApi.addSubtaskTag(task.id, activeSubtask.id, payload);
      } else {
        await tagApi.addTaskTag(task.id, payload);
      }
      setNewTagName('');
      if (payload.name) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.tags.all() });
      }
      await onChanged();
    } catch (err) {
      toast('Failed to attach tag', 'error', err instanceof Error ? err.message : '');
    }
  };

  const detachTag = async (tagId: number) => {
    try {
      if (activeSubtask) {
        await tagApi.removeSubtaskTag(task.id, activeSubtask.id, tagId);
      } else {
        await tagApi.removeTaskTag(task.id, tagId);
      }
      await onChanged();
    } catch (err) {
      toast('Failed to remove tag', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 py-2.5 border-b border-separator text-[12.5px]">
      <div className="flex items-center gap-2">
        <span className="text-label-tertiary inline-flex items-center gap-1">
          <Eye className="w-3.5 h-3.5" /> Watchers
        </span>
        <div className="flex items-center gap-1">
          {watchers.slice(0, 4).map((w) => (
            <span key={w.id} title={w.name}>
              <Avatar name={w.name} src={w.profile_picture} size="xs" />
            </span>
          ))}
          {watchers.length > 4 && (
            <span className="text-[11px] text-label-tertiary">+{watchers.length - 4}</span>
          )}
          <Popover open={watchersOpen} onOpenChange={setWatchersOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-secondary hover:bg-hover text-[11.5px] text-label-secondary cursor-pointer"
              >
                <Plus className="w-3 h-3" /> {watchers.length === 0 ? 'Add' : ''}
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[230px] p-2 rounded-[12px] z-[60]">
              <div className="max-h-[176px] overflow-y-auto space-y-0.5">
                {users.map((u) => {
                  const active = watcherIds.includes(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => void toggleWatcher(u.id)}
                      className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-hover text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Avatar name={u.name} src={u.profile_picture} size="xs" />
                        <span className="text-[12.5px] truncate text-label-primary">{u.name}</span>
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-sys-blue shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-label-tertiary inline-flex items-center gap-1 mr-0.5">
          <Tag className="w-3.5 h-3.5" /> Tags
        </span>
        {tags.map((t) => (
          <span
            key={t.id}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium"
            style={{ backgroundColor: `${t.color || '#007AFF'}1E`, color: t.color || '#007AFF' }}
          >
            <span>{t.name}</span>
            <button
              type="button"
              onClick={() => void detachTag(t.tag_id ?? t.id)}
              className="hover:opacity-75 cursor-pointer"
              aria-label={`Remove tag ${t.name}`}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <Popover open={tagsOpen} onOpenChange={setTagsOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-secondary hover:bg-hover text-[11.5px] text-label-secondary cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Tag
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-[240px] p-2.5 rounded-[12px] space-y-2 z-[60]">
            <div className="flex gap-1.5">
              <input
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                placeholder="New tag name…"
                className="flex-1 h-7.5 px-2 rounded-lg bg-surface-secondary border border-separator text-[12px] text-label-primary focus:outline-none focus:border-sys-blue"
              />
              <Button
                size="sm"
                type="button"
                disabled={!newTagName.trim()}
                onClick={() => void attachTag({ name: newTagName.trim(), color: '#007AFF' })}
              >
                Add
              </Button>
            </div>
            <div className="max-h-[160px] overflow-y-auto space-y-0.5">
              {(tagsQuery.data ?? []).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => void attachTag({ tag_id: t.id })}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-hover text-left cursor-pointer text-[12px]"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: t.color || '#007AFF' }}
                  />
                  <span className="truncate text-label-primary">{t.name}</span>
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}

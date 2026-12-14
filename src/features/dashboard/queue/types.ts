import React from 'react';
import type { UserResponse } from '@/types';

export interface TaskQueueSubtask {
  id: number;
  subtaskCode?: string;
  title: string;
  status: string;
  priority?: string | null;
  dueDate?: string | null;
  points?: number;
  assignees: { userId: number; name: string; profilePicture?: string }[];
}

export interface TaskQueueItem {
  id: number;
  taskCode?: string;
  title: string;
  status: string;
  priority?: string | null;
  dueDate?: string | null;
  productName?: string;
  sprintTitle?: string;
  points?: number;
  daysStale?: number;
  isUrgent?: boolean;
  assignees: { userId: number; name: string; profilePicture?: string; roleName?: string }[];
  subtasks?: TaskQueueSubtask[];
}

export interface TaskQueuePatch {
  title?: string;
  status?: string;
  priority?: string;
  due_date?: string | null;
  total_points?: number;
  assigneeIds?: number[];
}

export interface TaskQueueListProps {
  tasks: TaskQueueItem[];
  users?: UserResponse[];
  isUiUxRoom?: boolean;
  isMarketingMode?: boolean;
  onSelectTask: (taskId: number, subtaskId?: number) => void;
  onInlineUpdateTask?: (taskId: number, patch: TaskQueuePatch) => Promise<void> | void;
  onInlineUpdateSubtask?: (
    taskId: number,
    subtaskId: number,
    patch: TaskQueuePatch
  ) => Promise<void> | void;
  onDuplicateTask?: (taskId: number, subtaskId?: number) => Promise<void> | void;
  onDeleteTask?: (taskId: number, subtaskId?: number) => Promise<void> | void;
  onCopyLink?: (taskId: number) => void;
  selectedIds?: Record<string, boolean>;
  onSelectedIdsChange?: (next: Record<string, boolean>) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIllustration?: React.ReactNode;
  emptyAction?: React.ReactNode;
  showProject?: boolean;
  scrollHeightClass?: string;
  onTaskDragStart?: (e: React.DragEvent<HTMLElement>, taskId: number) => void;
  onTaskDragEnd?: () => void;
  onTaskDragOver?: (e: React.DragEvent<HTMLElement>, insertIndex: number) => void;
  onTaskDrop?: (e: React.DragEvent<HTMLElement>, insertIndex: number) => void;
  draggingTaskId?: number | null;
  dropIndicatorIndex?: number | null;
}

export const PRIORITY_OPTIONS = ['urgent', 'high', 'normal', 'low'] as const;
export const FIBONACCI_POINTS = [1, 2, 3, 5, 8, 13] as const;

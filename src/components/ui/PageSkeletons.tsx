import React from 'react';
import { Skeleton } from './Primitives';

export function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="apple-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-5 w-52" />
          <Skeleton className="h-3.5 w-72" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-8 w-24" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="apple-card p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-7 w-7 rounded-lg" />
            </div>
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="apple-card p-4 lg:col-span-8 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-7 w-48" />
          </div>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center justify-between gap-3 py-2">
              <div className="flex items-center gap-2.5 flex-1">
                <Skeleton className="h-4 w-4 rounded-full" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-3/5" />
              </div>
              <Skeleton className="h-6 w-6 rounded-full" />
              <Skeleton className="h-5 w-14" />
            </div>
          ))}
        </div>
        <div className="apple-card p-4 lg:col-span-4 space-y-3">
          <Skeleton className="h-5 w-40" />
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center justify-between gap-2.5 py-1.5">
              <div className="flex items-center gap-2.5">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-2.5 w-20" />
                </div>
              </div>
              <Skeleton className="h-5 w-12" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ChatSkeleton() {
  return (
    <div className="flex-1 min-h-0 h-full w-full flex overflow-hidden bg-[var(--bg-surface)]">
      <div className="w-full md:w-[330px] lg:w-[356px] shrink-0 border-r border-[var(--separator)] p-3 space-y-3">
        <Skeleton className="h-9 w-full rounded-[10px]" />
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <Skeleton className="h-8.5 w-full rounded-[9px]" />
        <div className="space-y-2 pt-1">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="flex items-center gap-2.5 py-2">
              <Skeleton className="h-8 w-8 rounded-[8px] shrink-0" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-3/5" />
                <Skeleton className="h-3 w-4/5" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="hidden md:flex flex-1 flex-col">
        <div className="h-[72px] px-4 border-b border-[var(--separator)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-7 w-7 rounded-[7px]" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-52" />
            </div>
          </div>
          <Skeleton className="h-8 w-20 rounded-[9px]" />
        </div>
        <div className="flex-1 p-4 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-start gap-3">
              <Skeleton className="h-8 w-8 rounded-full shrink-0" />
              <div className="space-y-1.5 flex-1 max-w-lg">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-12 w-full rounded-[10px]" />
              </div>
            </div>
          ))}
        </div>
        <div className="p-4 pt-2">
          <Skeleton className="h-20 w-full rounded-[12px]" />
        </div>
      </div>
    </div>
  );
}

export function TasksSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2].map((g) => (
        <div key={g} className="apple-card overflow-hidden">
          <div className="px-4 py-2.5 bg-[var(--bg-surface-secondary)]/55 border-b border-[var(--separator)] flex items-center justify-between">
            <Skeleton className="h-5 w-32 rounded-full" />
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="divide-y divide-[var(--separator)]">
            {[1, 2, 3, 4].map((r) => (
              <div key={r} className="px-3 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-1">
                  <Skeleton className="h-4 w-4 rounded-full" />
                  <Skeleton className="h-3.5 w-16" />
                  <Skeleton className="h-4 w-2/5" />
                </div>
                <Skeleton className="h-6 w-6 rounded-full" />
                <Skeleton className="h-4 w-14" />
                <Skeleton className="h-5 w-16 rounded-md" />
                <Skeleton className="h-4 w-10" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="apple-card divide-y divide-[var(--separator)] overflow-hidden">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Skeleton className="h-9 w-9 rounded-[10px] shrink-0" />
            <div className="space-y-1.5 flex-1 max-w-md">
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-3 w-4/5" />
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2.5">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-4 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="apple-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-4 w-16" />
          </div>
          <Skeleton className="h-5 w-4/5" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-2 w-full rounded-full" />
          <div className="flex items-center justify-between pt-1">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-7 w-7 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CalendarSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-10 w-full rounded-[12px]" />
      <div className="apple-card p-3 grid grid-cols-7 gap-2">
        {Array.from({ length: 35 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-[10px]" />
        ))}
      </div>
    </div>
  );
}

export function DailyLogSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="apple-card p-5 lg:col-span-5 space-y-4">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-10 w-full rounded-[12px]" />
      </div>
      <div className="lg:col-span-7">
        <TableListSkeleton rows={4} />
      </div>
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="space-y-4 max-w-3xl">
      <div className="apple-card p-5 flex items-center gap-4">
        <Skeleton className="h-14 w-14 rounded-full shrink-0" />
        <div className="space-y-2 flex-1">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-3.5 w-60" />
        </div>
      </div>
      <div className="apple-card p-5 space-y-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    </div>
  );
}

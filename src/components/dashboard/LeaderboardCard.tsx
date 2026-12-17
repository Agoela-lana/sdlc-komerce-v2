import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { MOTION_SPRING, getListItemMotion } from '@/config';
import { cn, round1 } from '../../lib/utils';
import { getScoreColor } from '../../lib/status';
import { Avatar, ProgressBar, SegmentedControl } from '@/components/shared';
import { SectionCard } from '../ui/SectionCard';

export interface LeaderboardMember {
  id: number;
  name: string;
  role: string;
  profilePicture?: string;
  completedPoints: number;
  targetPoint: number;
  resultScore: number;
  averageSprintScore: number;
  revisionCount: number;
  needsAttention: boolean;
  attentionReason?: string;
}

export function LeaderboardCard({
  title,
  subtitle,
  members,
  selectedMemberId,
  onSelectMember,
  viewAllTo = '/performance',
  footnote,
  scrollHeightClass = 'h-[396px]',
}: {
  title: string;
  subtitle?: string;
  members: LeaderboardMember[];
  selectedMemberId?: number | null;
  onSelectMember?: (userId: number | null) => void;
  viewAllTo?: string;
  footnote?: string;
  scrollHeightClass?: string;
}) {
  const [tab, setTab] = useState<'all' | 'attention'>('all');

  const attentionCount = useMemo(
    () => members.filter((m) => m.needsAttention).length,
    [members]
  );

  const visibleMembers = useMemo(() => {
    const filtered = tab === 'attention' ? members.filter((m) => m.needsAttention) : members;
    return [...filtered].sort((a, b) =>
      tab === 'attention'
        ? a.resultScore - b.resultScore
        : b.resultScore - a.resultScore
    );
  }, [members, tab]);

  return (
    <SectionCard
      title={title}
      subtitle={subtitle}
      noPadding
      className="h-full"
      headerRight={
        <SegmentedControl
          size="sm"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'all', label: 'All', badge: members.length },
            { value: 'attention', label: 'Attention', badge: attentionCount },
          ]}
        />
      }
      footer={
        <div className="flex items-center justify-between gap-2 text-[12px]">
          <span className="text-label-tertiary truncate">
            {footnote || 'Klik nama untuk filter task'}
          </span>
          <Link
            to={viewAllTo}
            className="font-medium text-sys-blue hover:underline inline-flex items-center gap-1 shrink-0"
          >
            Report <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      }
    >
      {visibleMembers.length === 0 ? (
        <div className={cn('px-5 flex flex-col items-center justify-center text-center space-y-1.5', scrollHeightClass)}>
          <CheckCircle2 className="w-6 h-6 text-sys-green mx-auto" />
          <p className="text-[13.5px] font-medium text-label-primary">
            {tab === 'attention' ? 'Tidak ada staff at-risk' : 'Belum ada data member'}
          </p>
          <p className="text-[12px] text-label-secondary">
            {tab === 'attention'
              ? 'Semua anggota divisi berada di jalur target kuartal.'
              : 'Data performa kuartal akan muncul setelah sprint berjalan.'}
          </p>
        </div>
      ) : (
        <div className={cn('overflow-y-auto divide-y divide-separator', scrollHeightClass)}>
          {visibleMembers.map((m, idx) => {
            const pct = m.targetPoint > 0 ? Math.min(100, Math.round((m.completedPoints / m.targetPoint) * 100)) : 0;
            const selected = selectedMemberId === m.id;
            const interactive = Boolean(onSelectMember);
            const Tag = interactive ? 'button' : 'div';

            const cascade = getListItemMotion(idx);
            return (
              <motion.div
                key={m.id}
                layout="position"
                initial={cascade.initial}
                animate={cascade.animate}
                transition={{ ...cascade.transition, layout: MOTION_SPRING.gentle }}
              >
                <Tag
                  type={interactive ? 'button' : undefined}
                  onClick={
                    interactive
                      ? () => onSelectMember?.(selected ? null : m.id)
                      : undefined
                  }
                  className={cn(
                    'w-full text-left px-5 py-2.5 transition-colors flex items-start gap-3',
                    interactive && 'cursor-pointer hover:bg-hover',
                    selected && 'bg-active ring-1 ring-inset ring-sys-blue/35'
                  )}
                >
                <span className="w-5 text-[11.5px] font-semibold tabular-nums text-label-tertiary pt-0.5 shrink-0">
                  #{idx + 1}
                </span>
                <Avatar name={m.name} src={m.profilePicture} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-label-primary truncate leading-tight">
                        {m.name}
                      </p>
                      <p className="text-[11px] text-label-tertiary truncate">
                        {m.role}
                      </p>
                    </div>
                    <span
                      className="inline-flex items-center px-2 py-0.5 rounded-full text-[11.5px] font-semibold tabular-nums bg-surface-secondary shrink-0"
                      style={{ color: getScoreColor(m.resultScore) }}
                    >
                      {round1(m.resultScore)}
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-label-secondary tabular-nums">
                    <span>
                      {m.completedPoints} / {m.targetPoint} pts ({pct}%)
                    </span>
                    {m.needsAttention && (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-sys-red">
                        <AlertCircle className="w-3 h-3" />
                        {m.attentionReason || 'Attention'}
                      </span>
                    )}
                  </div>
                  <ProgressBar
                    className="mt-1"
                    value={pct}
                    color={m.needsAttention ? 'var(--sys-orange)' : getScoreColor(m.resultScore)}
                  />
                </div>
                </Tag>
              </motion.div>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}

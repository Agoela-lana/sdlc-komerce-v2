// Canonical backend status constants mapped to Apple HIG Semantic System Colors

export const DEFAULT_TASK_STATUSES = [
  'backlog',
  'lagi dikonsep',
  'ready to sprint',
  'lagi dikerjain',
  'testing {dev}',
  'revisi',
  'ready to {staging}',
  'staging',
  'ready to [live]',
  'live',
] as const;

export const UIUX_TASK_STATUSES = [
  'backlog',
  'design request',
  'design proses',
  'review pm/apm',
  'revisi',
  'complete task',
] as const;

export const MARKETING_TASK_STATUSES = [
  'to do',
  'ontake',
  'onque',
  'editing',
  'in review',
  'done',
] as const;

export interface StatusMeta {
  label: string;
  dotColor: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
}

const STATUS_MAP: Record<string, StatusMeta> = {
  backlog: {
    label: 'Backlog',
    dotColor: '#8E8E93',
    bgClass: 'bg-[#8E8E93]/12',
    textClass: 'text-[#6E6E73] dark:text-[#AEAEB2]',
    borderClass: 'border-[#8E8E93]/25',
  },
  'lagi dikonsep': {
    label: 'In Concept',
    dotColor: '#5856D6',
    bgClass: 'bg-[#5856D6]/12',
    textClass: 'text-[#5856D6] dark:text-[#7D7AFF]',
    borderClass: 'border-[#5856D6]/25',
  },
  'ready to sprint': {
    label: 'Ready to Sprint',
    dotColor: '#30B0C7',
    bgClass: 'bg-[#30B0C7]/12',
    textClass: 'text-[#1A8EA3] dark:text-[#40C8E0]',
    borderClass: 'border-[#30B0C7]/25',
  },
  'lagi dikerjain': {
    label: 'In Progress',
    dotColor: '#007AFF',
    bgClass: 'bg-[#007AFF]/12',
    textClass: 'text-[#007AFF] dark:text-[#409CFF]',
    borderClass: 'border-[#007AFF]/25',
  },
  'in progress': {
    label: 'In Progress',
    dotColor: '#007AFF',
    bgClass: 'bg-[#007AFF]/12',
    textClass: 'text-[#007AFF] dark:text-[#409CFF]',
    borderClass: 'border-[#007AFF]/25',
  },
  'testing {dev}': {
    label: 'Testing (Dev)',
    dotColor: '#AF52DE',
    bgClass: 'bg-[#AF52DE]/12',
    textClass: 'text-[#9A3CCB] dark:text-[#DA8FFF]',
    borderClass: 'border-[#AF52DE]/25',
  },
  revisi: {
    label: 'Revision',
    dotColor: '#FF3B30',
    bgClass: 'bg-[#FF3B30]/12',
    textClass: 'text-[#D70015] dark:text-[#FF6961]',
    borderClass: 'border-[#FF3B30]/25',
  },
  'ready to {staging}': {
    label: 'Ready for Staging',
    dotColor: '#FF9500',
    bgClass: 'bg-[#FF9500]/12',
    textClass: 'text-[#C96B00] dark:text-[#FFB340]',
    borderClass: 'border-[#FF9500]/25',
  },
  staging: {
    label: 'Staging',
    dotColor: '#FF9500',
    bgClass: 'bg-[#FF9500]/15',
    textClass: 'text-[#B25E00] dark:text-[#FFB340]',
    borderClass: 'border-[#FF9500]/30',
  },
  'ready to [live]': {
    label: 'Ready for Live',
    dotColor: '#30B0C7',
    bgClass: 'bg-[#30B0C7]/15',
    textClass: 'text-[#0E7C90] dark:text-[#5AC8FA]',
    borderClass: 'border-[#30B0C7]/30',
  },
  live: {
    label: 'Live',
    dotColor: '#34C759',
    bgClass: 'bg-[#34C759]/12',
    textClass: 'text-[#1F8A3A] dark:text-[#30D158]',
    borderClass: 'border-[#34C759]/25',
  },
  completed: {
    label: 'Completed',
    dotColor: '#34C759',
    bgClass: 'bg-[#34C759]/12',
    textClass: 'text-[#1F8A3A] dark:text-[#30D158]',
    borderClass: 'border-[#34C759]/25',
  },
  // UI/UX Single-Room workflow statuses (Backlog -> Request Design -> Design Process -> Review APM/PM -> Revisi -> Complete Design)
  'design request': {
    label: 'Request Design',
    dotColor: '#5856D6',
    bgClass: 'bg-[#5856D6]/12',
    textClass: 'text-[#5856D6] dark:text-[#7D7AFF]',
    borderClass: 'border-[#5856D6]/25',
  },
  'request design': {
    label: 'Request Design',
    dotColor: '#5856D6',
    bgClass: 'bg-[#5856D6]/12',
    textClass: 'text-[#5856D6] dark:text-[#7D7AFF]',
    borderClass: 'border-[#5856D6]/25',
  },
  'design proses': {
    label: 'Design Process',
    dotColor: '#007AFF',
    bgClass: 'bg-[#007AFF]/12',
    textClass: 'text-[#007AFF] dark:text-[#409CFF]',
    borderClass: 'border-[#007AFF]/25',
  },
  'design process': {
    label: 'Design Process',
    dotColor: '#007AFF',
    bgClass: 'bg-[#007AFF]/12',
    textClass: 'text-[#007AFF] dark:text-[#409CFF]',
    borderClass: 'border-[#007AFF]/25',
  },
  'review pm/apm': {
    label: 'Review APM/PM',
    dotColor: '#FF9500',
    bgClass: 'bg-[#FF9500]/12',
    textClass: 'text-[#C96B00] dark:text-[#FFB340]',
    borderClass: 'border-[#FF9500]/25',
  },
  'review apm/pm': {
    label: 'Review APM/PM',
    dotColor: '#FF9500',
    bgClass: 'bg-[#FF9500]/12',
    textClass: 'text-[#C96B00] dark:text-[#FFB340]',
    borderClass: 'border-[#FF9500]/25',
  },
  'complete task': {
    label: 'Complete Design',
    dotColor: '#34C759',
    bgClass: 'bg-[#34C759]/12',
    textClass: 'text-[#1F8A3A] dark:text-[#30D158]',
    borderClass: 'border-[#34C759]/25',
  },
  'complete design': {
    label: 'Complete Design',
    dotColor: '#34C759',
    bgClass: 'bg-[#34C759]/12',
    textClass: 'text-[#1F8A3A] dark:text-[#30D158]',
    borderClass: 'border-[#34C759]/25',
  },
  'complete new': {
    label: 'Complete Design',
    dotColor: '#34C759',
    bgClass: 'bg-[#34C759]/12',
    textClass: 'text-[#1F8A3A] dark:text-[#30D158]',
    borderClass: 'border-[#34C759]/25',
  },
  // Sprint / Deployment / Incident / Ticket / Test / Bug statuses
  planning: {
    label: 'Planning',
    dotColor: '#5856D6',
    bgClass: 'bg-[#5856D6]/12',
    textClass: 'text-[#5856D6] dark:text-[#7D7AFF]',
    borderClass: 'border-[#5856D6]/25',
  },
  active: {
    label: 'Active',
    dotColor: '#007AFF',
    bgClass: 'bg-[#007AFF]/12',
    textClass: 'text-[#007AFF] dark:text-[#409CFF]',
    borderClass: 'border-[#007AFF]/25',
  },
  request: {
    label: 'Pending Review',
    dotColor: '#FF9500',
    bgClass: 'bg-[#FF9500]/12',
    textClass: 'text-[#C96B00] dark:text-[#FFB340]',
    borderClass: 'border-[#FF9500]/25',
  },
  rejected: {
    label: 'Rejected',
    dotColor: '#FF3B30',
    bgClass: 'bg-[#FF3B30]/12',
    textClass: 'text-[#D70015] dark:text-[#FF6961]',
    borderClass: 'border-[#FF3B30]/25',
  },
  investigating: {
    label: 'Investigating',
    dotColor: '#FF3B30',
    bgClass: 'bg-[#FF3B30]/12',
    textClass: 'text-[#D70015] dark:text-[#FF6961]',
    borderClass: 'border-[#FF3B30]/25',
  },
  active_sop: {
    label: 'Active SOP',
    dotColor: '#FF9500',
    bgClass: 'bg-[#FF9500]/12',
    textClass: 'text-[#C96B00] dark:text-[#FFB340]',
    borderClass: 'border-[#FF9500]/25',
  },
  resolved: {
    label: 'Resolved',
    dotColor: '#34C759',
    bgClass: 'bg-[#34C759]/12',
    textClass: 'text-[#1F8A3A] dark:text-[#30D158]',
    borderClass: 'border-[#34C759]/25',
  },
  permanently_fixed: {
    label: 'Permanently Fixed',
    dotColor: '#34C759',
    bgClass: 'bg-[#34C759]/15',
    textClass: 'text-[#1F8A3A] dark:text-[#30D158]',
    borderClass: 'border-[#34C759]/30',
  },
  open: {
    label: 'Open',
    dotColor: '#FF3B30',
    bgClass: 'bg-[#FF3B30]/12',
    textClass: 'text-[#D70015] dark:text-[#FF6961]',
    borderClass: 'border-[#FF3B30]/25',
  },
  in_progress: {
    label: 'In Progress',
    dotColor: '#007AFF',
    bgClass: 'bg-[#007AFF]/12',
    textClass: 'text-[#007AFF] dark:text-[#409CFF]',
    borderClass: 'border-[#007AFF]/25',
  },
  passed: {
    label: 'Passed',
    dotColor: '#34C759',
    bgClass: 'bg-[#34C759]/12',
    textClass: 'text-[#1F8A3A] dark:text-[#30D158]',
    borderClass: 'border-[#34C759]/25',
  },
  failed: {
    label: 'Failed',
    dotColor: '#FF3B30',
    bgClass: 'bg-[#FF3B30]/12',
    textClass: 'text-[#D70015] dark:text-[#FF6961]',
    borderClass: 'border-[#FF3B30]/25',
  },
  blocked: {
    label: 'Blocked',
    dotColor: '#FF9500',
    bgClass: 'bg-[#FF9500]/12',
    textClass: 'text-[#C96B00] dark:text-[#FFB340]',
    borderClass: 'border-[#FF9500]/25',
  },
  untested: {
    label: 'Untested',
    dotColor: '#8E8E93',
    bgClass: 'bg-[#8E8E93]/12',
    textClass: 'text-[#6E6E73] dark:text-[#AEAEB2]',
    borderClass: 'border-[#8E8E93]/25',
  },
  fixing: {
    label: 'Fixing',
    dotColor: '#007AFF',
    bgClass: 'bg-[#007AFF]/12',
    textClass: 'text-[#007AFF] dark:text-[#409CFF]',
    borderClass: 'border-[#007AFF]/25',
  },
  fixed: {
    label: 'Fixed',
    dotColor: '#30B0C7',
    bgClass: 'bg-[#30B0C7]/12',
    textClass: 'text-[#0E7C90] dark:text-[#40C8E0]',
    borderClass: 'border-[#30B0C7]/25',
  },
  closed: {
    label: 'Closed',
    dotColor: '#34C759',
    bgClass: 'bg-[#34C759]/12',
    textClass: 'text-[#1F8A3A] dark:text-[#30D158]',
    borderClass: 'border-[#34C759]/25',
  },
  planned: {
    label: 'Planned',
    dotColor: '#5856D6',
    bgClass: 'bg-[#5856D6]/12',
    textClass: 'text-[#5856D6] dark:text-[#7D7AFF]',
    borderClass: 'border-[#5856D6]/25',
  },
  released: {
    label: 'Released',
    dotColor: '#34C759',
    bgClass: 'bg-[#34C759]/12',
    textClass: 'text-[#1F8A3A] dark:text-[#30D158]',
    borderClass: 'border-[#34C759]/25',
  },
  drafting: {
    label: 'Drafting',
    dotColor: '#8E8E93',
    bgClass: 'bg-[#8E8E93]/12',
    textClass: 'text-[#6E6E73] dark:text-[#AEAEB2]',
    borderClass: 'border-[#8E8E93]/25',
  },
  development: {
    label: 'Development',
    dotColor: '#007AFF',
    bgClass: 'bg-[#007AFF]/12',
    textClass: 'text-[#007AFF] dark:text-[#409CFF]',
    borderClass: 'border-[#007AFF]/25',
  },
  // Marketing workflow statuses (To do -> Ontake -> Onque -> Editing -> In review -> Done)
  'to do': { label: 'To do', dotColor: '#8E8E93', bgClass: 'bg-[#8E8E93]/12', textClass: 'text-[#6E6E73] dark:text-[#AEAEB2]', borderClass: 'border-[#8E8E93]/25' },
  ontake: { label: 'Ontake', dotColor: '#5856D6', bgClass: 'bg-[#5856D6]/12', textClass: 'text-[#5856D6] dark:text-[#7D7AFF]', borderClass: 'border-[#5856D6]/25' },
  onque: { label: 'Onque', dotColor: '#30B0C7', bgClass: 'bg-[#30B0C7]/12', textClass: 'text-[#1A8EA3] dark:text-[#40C8E0]', borderClass: 'border-[#30B0C7]/25' },
  editing: { label: 'Editing', dotColor: '#007AFF', bgClass: 'bg-[#007AFF]/12', textClass: 'text-[#007AFF] dark:text-[#409CFF]', borderClass: 'border-[#007AFF]/25' },
  'in review': { label: 'In review', dotColor: '#FF9500', bgClass: 'bg-[#FF9500]/12', textClass: 'text-[#C96B00] dark:text-[#FFB340]', borderClass: 'border-[#FF9500]/25' },
  done: { label: 'Done', dotColor: '#34C759', bgClass: 'bg-[#34C759]/12', textClass: 'text-[#1F8A3A] dark:text-[#30D158]', borderClass: 'border-[#34C759]/25' },
  // Gherkin scenario types
  positive: { label: 'Positive', dotColor: '#34C759', bgClass: 'bg-[#34C759]/12', textClass: 'text-[#1F8A3A] dark:text-[#30D158]', borderClass: 'border-[#34C759]/25' },
  negative: { label: 'Negative', dotColor: '#FF3B30', bgClass: 'bg-[#FF3B30]/12', textClass: 'text-[#D70015] dark:text-[#FF6961]', borderClass: 'border-[#FF3B30]/25' },
  edge: { label: 'Edge Case', dotColor: '#FF9500', bgClass: 'bg-[#FF9500]/12', textClass: 'text-[#C96B00] dark:text-[#FFB340]', borderClass: 'border-[#FF9500]/25' },
  'edge case': { label: 'Edge Case', dotColor: '#FF9500', bgClass: 'bg-[#FF9500]/12', textClass: 'text-[#C96B00] dark:text-[#FFB340]', borderClass: 'border-[#FF9500]/25' },
  edge_case: { label: 'Edge Case', dotColor: '#FF9500', bgClass: 'bg-[#FF9500]/12', textClass: 'text-[#C96B00] dark:text-[#FFB340]', borderClass: 'border-[#FF9500]/25' },
};

export function getStatusMeta(status?: string | null): StatusMeta {
  const key = (status || 'backlog').toLowerCase().trim();
  if (STATUS_MAP[key]) return STATUS_MAP[key];
  return {
    label: status ? status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Unknown',
    dotColor: '#8E8E93',
    bgClass: 'bg-[#8E8E93]/12',
    textClass: 'text-[#6E6E73] dark:text-[#AEAEB2]',
    borderClass: 'border-[#8E8E93]/25',
  };
}

export function getPriorityMeta(priority?: string | null): {
  label: string;
  color: string;
  bgClass: string;
} {
  const key = (priority || '').toLowerCase();
  switch (key) {
    case 'urgent':
    case 'critical':
      return { label: priority?.toUpperCase() || 'URGENT', color: '#FF3B30', bgClass: 'bg-[#FF3B30]/12 text-[#D70015] dark:text-[#FF6961]' };
    case 'high':
    case 'major':
      return { label: 'High', color: '#FF9500', bgClass: 'bg-[#FF9500]/12 text-[#C96B00] dark:text-[#FFB340]' };
    case 'normal':
    case 'medium':
      return { label: 'Normal', color: '#007AFF', bgClass: 'bg-[#007AFF]/12 text-[#007AFF] dark:text-[#409CFF]' };
    case 'low':
    case 'minor':
      return { label: 'Low', color: '#8E8E93', bgClass: 'bg-[#8E8E93]/12 text-[#6E6E73] dark:text-[#AEAEB2]' };
    default:
      return { label: 'None', color: '#AEAEB2', bgClass: 'bg-transparent text-label-tertiary' };
  }
}

export function getScoreColor(score: number): string {
  if (score >= 85) return 'var(--sys-green)';
  if (score >= 70) return 'var(--sys-blue)';
  if (score >= 55) return 'var(--sys-orange)';
  return 'var(--sys-red)';
}

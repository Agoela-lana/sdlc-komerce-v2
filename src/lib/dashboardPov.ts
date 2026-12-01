// Role-Based Dashboard POV Configuration & Data Processing (V1 — Zero BE Changes)
import type { SelectOption } from '../components/ui/Primitives';

export type DashboardPovId =
  | 'lead_uiux'
  | 'lead_pm'
  | 'lead_fe'
  | 'lead_be'
  | 'lead_tech'
  | 'lead_qa'
  | 'staff_project'
  | 'staff_uiux';

export interface DashboardPovMeta {
  id: DashboardPovId;
  label: string;
  shortLabel: string;
  category: 'lead' | 'staff';
  hideProjectFilter: boolean;
  isUiUxRoom: boolean;
  description: string;
}

export const DASHBOARD_POVS: DashboardPovMeta[] = [
  {
    id: 'lead_tech',
    label: 'Tech Lead (FE, BE & Mobile)',
    shortLabel: 'Tech Lead',
    category: 'lead',
    hideProjectFilter: false,
    isUiUxRoom: false,
    description: 'Deployments, active incidents, cross-team stale tasks & throughput (FE, BE, Mobile).',
  },
  {
    id: 'lead_fe',
    label: 'FE Lead',
    shortLabel: 'FE Lead',
    category: 'lead',
    hideProjectFilter: false,
    isUiUxRoom: false,
    description: 'Pending FE MRs, FE revisions, open FE bugs & sprint status breakdown.',
  },
  {
    id: 'lead_be',
    label: 'BE Lead',
    shortLabel: 'BE Lead',
    category: 'lead',
    hideProjectFilter: false,
    isUiUxRoom: false,
    description: 'Pending BE MRs, BE revisions, open BE bugs & ERD/Swagger docs readiness.',
  },
  {
    id: 'lead_qa',
    label: 'QA Lead',
    shortLabel: 'QA Lead',
    category: 'lead',
    hideProjectFilter: false,
    isUiUxRoom: false,
    description: 'Testing dev/staging queues, critical/major open bugs & test case pass rate.',
  },
  {
    id: 'lead_pm',
    label: 'PM Lead',
    shortLabel: 'PM Lead',
    category: 'lead',
    hideProjectFilter: false,
    isUiUxRoom: false,
    description: 'Sprint delivery rate, Q4 roadmap progress, pending review pm/apm & open tickets.',
  },
  {
    id: 'lead_uiux',
    label: 'UI/UX Lead',
    shortLabel: 'UI/UX Lead',
    category: 'lead',
    hideProjectFilter: true,
    isUiUxRoom: true,
    description: 'Single-room UI/UX design pipeline & designer Q4 point achievement (manual penalty adjust).',
  },
  {
    id: 'staff_project',
    label: 'Staff (Project-Based)',
    shortLabel: 'Staff · Project',
    category: 'staff',
    hideProjectFilter: false,
    isUiUxRoom: false,
    description: 'My invited projects, priority active tasks & personal Q4 KPI (private).',
  },
  {
    id: 'staff_uiux',
    label: 'Staff (UI/UX Single-Room)',
    shortLabel: 'Staff · UI/UX',
    category: 'staff',
    hideProjectFilter: true,
    isUiUxRoom: true,
    description: 'Single-room UI/UX design counters, assigned tasks & personal Q4 KPI (private).',
  },
];

export const POV_SELECT_OPTIONS: SelectOption<DashboardPovId>[] = DASHBOARD_POVS.map((p) => ({
  value: p.id,
  label: p.label,
  group: p.category === 'lead' ? 'Division Leads (6 POV)' : 'Staff Views (2 POV)',
}));

export function getPovMeta(id: DashboardPovId): DashboardPovMeta {
  return DASHBOARD_POVS.find((p) => p.id === id) || DASHBOARD_POVS[0];
}

/**
 * Resolve default POV from the logged-in user's backend role name.
 * V1 allows all internal accounts to switch POVs for review; V2 locks per role.
 */
export function resolveDefaultPovFromRole(roleName?: string | null): DashboardPovId {
  const r = (roleName || '').toLowerCase().trim();
  if (r.includes('ui/ux lead') || r.includes('design lead')) return 'lead_uiux';
  if (r.includes('pm lead') || r.includes('head of product')) return 'lead_pm';
  if (r.includes('fe lead') || r.includes('frontend lead')) return 'lead_fe';
  if (r.includes('be lead') || r.includes('backend lead')) return 'lead_be';
  if (r.includes('qa lead')) return 'lead_qa';
  if (r.includes('tech lead') || r === 'lead' || r.includes('admin') || r.includes('cto')) return 'lead_tech';
  if (r.includes('ui/ux') || r.includes('uiux') || r.includes('designer')) return 'staff_uiux';
  if (r.includes('product manager') || r === 'pm' || r === 'apm') return 'lead_pm';
  return 'staff_project';
}

/**
 * Match a member's role string against a Lead POV's division.
 * Finalized decision: Mobile team belongs under Tech Lead (not FE Lead).
 */
export function matchesLeadDivision(roleName: string, pov: DashboardPovId): boolean {
  const r = (roleName || '').toLowerCase();
  switch (pov) {
    case 'lead_uiux':
      return r.includes('ui/ux') || r.includes('uiux') || r.includes('design');
    case 'lead_pm':
      return r.includes('product') || r === 'pm' || r === 'apm';
    case 'lead_fe':
      return r.includes('front') || r === 'fe';
    case 'lead_be':
      return r.includes('back') || r === 'be';
    case 'lead_qa':
      return r.includes('qa') || r.includes('quality');
    case 'lead_tech':
      // Tech Lead oversees FE, BE, and Mobile
      return (
        r.includes('front') ||
        r === 'fe' ||
        r.includes('back') ||
        r === 'be' ||
        r.includes('mobile') ||
        r.includes('lead')
      );
    default:
      return true;
  }
}

const DEV_STATUS_PRIORITY: Record<string, number> = {
  revisi: 0,
  'lagi dikerjain': 1,
  'in progress': 1,
  'testing {dev}': 2,
  staging: 3,
  'ready to sprint': 4,
  'ready to {staging}': 5,
  'ready to [live]': 6,
  'lagi dikonsep': 7,
  backlog: 8,
  live: 9,
  completed: 9,
};

const UIUX_STATUS_PRIORITY: Record<string, number> = {
  revisi: 0,
  'design proses': 1,
  'design process': 1,
  'design request': 2,
  'request design': 2,
  'review pm/apm': 3,
  'review apm/pm': 3,
  backlog: 4,
  'complete task': 5,
  'complete design': 5,
  'complete new': 5,
};

export function getTaskSortRank(status: string, isUiUxRoom: boolean): number {
  const key = (status || '').toLowerCase().trim();
  const map = isUiUxRoom ? UIUX_STATUS_PRIORITY : DEV_STATUS_PRIORITY;
  return key in map ? map[key] : 99;
}

export function isActiveWorkflowStatus(status: string, isUiUxRoom: boolean): boolean {
  const key = (status || '').toLowerCase().trim();
  if (isUiUxRoom) {
    return key !== 'complete task' && key !== 'live' && key !== 'completed';
  }
  return key !== 'live' && key !== 'completed';
}

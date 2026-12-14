import type { SelectOption } from '@/components/shared/SelectField';

export const SPRINT_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'PLANNING', label: 'Planning' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPLETED', label: 'Completed' },
];

export const SPRINT_DOC_TYPE_OPTIONS: readonly SelectOption[] = [
  { value: 'Dokumentasi', label: 'Dokumentasi' },
  { value: 'ERD', label: 'ERD' },
  { value: 'Swagger', label: 'Swagger' },
  { value: 'TC', label: 'TC' },
  { value: 'Bugs', label: 'Bugs' },
];

export const DEPLOYMENT_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'REQUEST', label: 'Pending Review (REQUEST)' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'REVISI', label: 'Revisi' },
];

export const ROADMAP_RELEASE_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'planned', label: 'Planned' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'released', label: 'Released' },
];

export const ROADMAP_PHASE_OPTIONS: readonly SelectOption[] = [
  { value: 'drafting', label: 'Drafting' },
  { value: 'development', label: 'Development' },
  { value: 'production', label: 'Production' },
];

export const ROADMAP_TSHIRT_SIZE_OPTIONS: readonly SelectOption[] = [
  { value: 'S', label: 'S (Small)' },
  { value: 'M', label: 'M (Medium)' },
  { value: 'L', label: 'L (Large)' },
  { value: 'XL', label: 'XL (Epic)' },
];

export const PERFORMANCE_ROLE_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: 'Backend', label: 'Backend' },
  { value: 'Frontend', label: 'Frontend' },
  { value: 'Mobile', label: 'Mobile' },
  { value: 'Quality Assurance', label: 'Quality Assurance' },
  { value: 'UI/UX', label: 'UI/UX' },
  { value: 'Marketing', label: 'Marketing' },
];

export const INCIDENT_SEVERITY_OPTIONS: readonly SelectOption[] = [
  { value: 'CRITICAL', label: 'Critical' },
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LOW', label: 'Low' },
];

export const INCIDENT_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'ACTIVE_SOP', label: 'ACTIVE_SOP' },
  { value: 'INVESTIGATING', label: 'INVESTIGATING' },
  { value: 'IN_PROGRESS', label: 'IN_PROGRESS' },
  { value: 'RESOLVED', label: 'RESOLVED' },
  { value: 'PERMANENTLY_FIXED', label: 'PERMANENTLY_FIXED' },
  { value: 'CLOSED', label: 'CLOSED' },
];

export const INCIDENT_TYPE_OPTIONS: readonly SelectOption[] = [
  { value: 'SYSTEM_BUG', label: 'System Bug' },
  { value: 'CRITICAL_HOTFIX', label: 'Critical Hotfix' },
  { value: 'RECURRING_ISSUE', label: 'Recurring Issue' },
  { value: 'INFRASTRUCTURE', label: 'Infrastructure' },
];

export const TICKET_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

export const TICKET_PRIORITY_OPTIONS: readonly SelectOption[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export const TICKET_CATEGORY_OPTIONS: readonly SelectOption[] = [
  { value: 'bug', label: 'Bug' },
  { value: 'feature', label: 'Feature' },
  { value: 'support', label: 'Support' },
];

export const PUBLIC_TICKET_CATEGORY_OPTIONS: readonly SelectOption[] = [
  { value: 'bug', label: 'Bug Report' },
  { value: 'feature', label: 'Feature Request' },
  { value: 'support', label: 'Operational Support' },
];

export const MONGOLOG_SEARCH_FIELD_OPTIONS: readonly SelectOption[] = [
  { value: 'message', label: 'message' },
  { value: 'body', label: 'body' },
  { value: 'feature', label: 'feature' },
  { value: 'source', label: 'source' },
];

export const MONGOLOG_LEVEL_OPTIONS: readonly SelectOption[] = [
  { value: 'info', label: 'info' },
  { value: 'warn', label: 'warn' },
  { value: 'error', label: 'error' },
];

export const MONIT_TX_TYPE_OPTIONS: readonly SelectOption[] = [
  { value: 'AUTHORIZATION', label: 'AUTHORIZATION' },
  { value: 'SETTLEMENT', label: 'SETTLEMENT' },
  { value: 'REFUND', label: 'REFUND' },
];

export const MONIT_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'ACTIVE', label: 'ACTIVE' },
  { value: 'SETTLED', label: 'SETTLED' },
  { value: 'DECLINED', label: 'DECLINED' },
  { value: 'FROZEN', label: 'FROZEN' },
];

export const XENDIT_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'PAID', label: 'PAID' },
  { value: 'PENDING', label: 'PENDING' },
  { value: 'COMPLETED', label: 'COMPLETED' },
  { value: 'ACTIVE', label: 'ACTIVE' },
  { value: 'EXPIRED', label: 'EXPIRED' },
  { value: 'FAILED', label: 'FAILED' },
];

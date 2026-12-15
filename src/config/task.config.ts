import type { SelectOption } from '@/components/shared/SelectField';

export const TASK_PRIORITY_VALUES = ['urgent', 'high', 'normal', 'low'] as const;
export type TaskPriorityValue = (typeof TASK_PRIORITY_VALUES)[number];

export const TASK_PRIORITY_OPTIONS: readonly SelectOption<TaskPriorityValue>[] = [
  { value: 'urgent', label: 'Urgent' },
  { value: 'high', label: 'High' },
  { value: 'normal', label: 'Normal' },
  { value: 'low', label: 'Low' },
];

export const FIBONACCI_POINTS = [1, 2, 3, 5, 8, 13] as const;
export const MAX_SPRINT_POINTS = 13;
export const DEFAULT_GIT_REF_BRANCH = 'main';

export const QA_PRIORITY_OPTIONS: readonly SelectOption[] = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

export const QA_BEHAVIOR_OPTIONS: readonly SelectOption[] = [
  { value: 'positive', label: 'Positive' },
  { value: 'negative', label: 'Negative' },
];

export const GHERKIN_SCENARIO_TYPE_OPTIONS: readonly SelectOption[] = [
  { value: 'positive', label: 'Positive' },
  { value: 'negative', label: 'Negative' },
  { value: 'edge', label: 'Edge Case' },
];

export const BUG_SEVERITY_OPTIONS: readonly SelectOption[] = [
  { value: 'critical', label: 'Critical' },
  { value: 'major', label: 'Major' },
  { value: 'minor', label: 'Minor' },
  { value: 'trivial', label: 'Trivial' },
];

export const BUG_CATEGORY_OPTIONS: readonly SelectOption[] = [
  { value: 'frontend', label: 'Frontend' },
  { value: 'backend', label: 'Backend' },
  { value: 'all', label: 'All' },
  { value: 'other', label: 'Other' },
];

export const TEST_ENVIRONMENT_OPTIONS: readonly SelectOption[] = [
  { value: 'development', label: 'Development' },
  { value: 'staging', label: 'Staging' },
  { value: 'production', label: 'Production' },
];

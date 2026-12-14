import type {
  CalendarEventResponse,
  CalendarEventType,
  CalendarLabel,
  DeploymentListResponse,
  IncidentResponse,
  InternalSprintResponse,
  RoadmapItemResponse,
  TaskResponse,
  UserBrief,
} from '@/types/api';

export type CalendarViewMode = 'day' | 'week' | 'month' | 'year';

export type CalendarLayerId =
  | 'event:GROOMING'
  | 'event:SPRINT_PLANNING'
  | 'event:DEPLOYMENT'
  | 'event:DISCUSSION'
  | 'sdlc:SPRINTS'
  | 'sdlc:TASKS'
  | 'sdlc:DEPLOYMENTS'
  | 'sdlc:ROADMAP'
  | 'sdlc:INCIDENTS'
  | 'mkt:to do'
  | 'mkt:ontake'
  | 'mkt:onque'
  | 'mkt:editing'
  | 'mkt:in review'
  | 'mkt:done';

export type CalendarItemKind =
  | 'calendar_event'
  | 'sprint'
  | 'task'
  | 'deployment'
  | 'roadmap'
  | 'incident';

export interface CalendarLayerConfig {
  id: CalendarLayerId;
  group: 'events' | 'sdlc';
  label: string;
  shortLabel: string;
  color: string;
  apiType?: CalendarEventType;
  calendarLabel?: CalendarLabel;
  description: string;
}

export const CALENDAR_LAYERS: CalendarLayerConfig[] = [
  {
    id: 'event:GROOMING',
    group: 'events',
    label: 'Grooming',
    shortLabel: 'Grooming',
    color: '#5856D6',
    apiType: 'GROOMING',
    calendarLabel: 'Grooming',
    description: 'Backlog refinement & story sizing sessions',
  },
  {
    id: 'event:SPRINT_PLANNING',
    group: 'events',
    label: 'Sprint Planning',
    shortLabel: 'Planning',
    color: '#007AFF',
    apiType: 'SPRINT_PLANNING',
    calendarLabel: 'Sprint Planning',
    description: 'Sprint kickoff & capacity commitment ceremonies',
  },
  {
    id: 'event:DEPLOYMENT',
    group: 'events',
    label: 'Deployment Events',
    shortLabel: 'Deploy Event',
    color: '#FF9500',
    apiType: 'DEPLOYMENT',
    calendarLabel: 'Deployment',
    description: 'Auto-synced from Deployments + manual release windows',
  },
  {
    id: 'event:DISCUSSION',
    group: 'events',
    label: 'Discussion',
    shortLabel: 'Discussion',
    color: '#34C759',
    apiType: 'DISCUSSION',
    calendarLabel: 'Discussion',
    description: 'Architecture syncs, reviews & team discussions',
  },
  {
    id: 'sdlc:SPRINTS',
    group: 'sdlc',
    label: 'Sprints',
    shortLabel: 'Sprint',
    color: '#AF52DE',
    description: 'Internal sprint timelines & completion progress',
  },
  {
    id: 'sdlc:TASKS',
    group: 'sdlc',
    label: 'Task Deadlines',
    shortLabel: 'Task Due',
    color: '#30B0C7',
    description: 'Tasks with scheduled due dates across products',
  },
  {
    id: 'sdlc:DEPLOYMENTS',
    group: 'sdlc',
    label: 'Release Windows',
    shortLabel: 'Release',
    color: '#FF6B00',
    description: 'Staging-to-production deployment schedules',
  },
  {
    id: 'sdlc:ROADMAP',
    group: 'sdlc',
    label: 'Roadmap Milestones',
    shortLabel: 'Roadmap',
    color: '#FF2D55',
    description: 'Product roadmap feature windows & quarterly milestones',
  },
  {
    id: 'sdlc:INCIDENTS',
    group: 'sdlc',
    label: 'Incidents',
    shortLabel: 'Incident',
    color: '#FF3B30',
    description: 'Production incidents & recurring issue occurrences',
  },
];

export const MARKETING_CALENDAR_LAYERS: CalendarLayerConfig[] = [
  { id: 'mkt:to do', group: 'sdlc', label: 'To do', shortLabel: 'To do', color: '#8E8E93', description: 'Marketing tasks in To do' },
  { id: 'mkt:ontake', group: 'sdlc', label: 'Ontake', shortLabel: 'Ontake', color: '#5856D6', description: 'Marketing tasks in Ontake' },
  { id: 'mkt:onque', group: 'sdlc', label: 'Onque', shortLabel: 'Onque', color: '#30B0C7', description: 'Marketing tasks in Onque' },
  { id: 'mkt:editing', group: 'sdlc', label: 'Editing', shortLabel: 'Editing', color: '#007AFF', description: 'Marketing tasks in Editing' },
  { id: 'mkt:in review', group: 'sdlc', label: 'In review', shortLabel: 'In review', color: '#FF9500', description: 'Marketing tasks in In review' },
  { id: 'mkt:done', group: 'sdlc', label: 'Done', shortLabel: 'Done', color: '#34C759', description: 'Completed Marketing tasks' },
];

export const LAYER_MAP: Record<CalendarLayerId, CalendarLayerConfig> = [
  ...CALENDAR_LAYERS,
  ...MARKETING_CALENDAR_LAYERS,
].reduce(
  (acc, layer) => {
    acc[layer.id] = layer;
    return acc;
  },
  {} as Record<CalendarLayerId, CalendarLayerConfig>
);

export const EVENT_TYPE_OPTIONS: { apiType: CalendarEventType; label: CalendarLabel; color: string }[] = [
  { apiType: 'GROOMING', label: 'Grooming', color: '#5856D6' },
  { apiType: 'SPRINT_PLANNING', label: 'Sprint Planning', color: '#007AFF' },
  { apiType: 'DEPLOYMENT', label: 'Deployment', color: '#FF9500' },
  { apiType: 'DISCUSSION', label: 'Discussion', color: '#34C759' },
];

export interface UnifiedCalendarItem {
  uid: string;
  kind: CalendarItemKind;
  layerId: CalendarLayerId;
  color: string;
  title: string;
  subtitle?: string;
  start: Date;
  end: Date;
  allDay: boolean;
  productId?: number | null;
  productName?: string;
  status?: string;
  priority?: string | null;
  progress?: number;
  location?: string;
  url?: string;
  description?: string;
  guests?: UserBrief[];
  code?: string;
  rawEvent?: CalendarEventResponse;
  rawSprint?: InternalSprintResponse;
  rawTask?: TaskResponse;
  rawDeployment?: DeploymentListResponse;
  rawRoadmap?: RoadmapItemResponse;
  rawIncident?: IncidentResponse;
}

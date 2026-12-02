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
} from '../../types/api';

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
  | 'sdlc:INCIDENTS';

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
  // Backend /api/v1/calendar-events categories (100% faithful to BE constants)
  {
    id: 'event:GROOMING',
    group: 'events',
    label: 'Grooming',
    shortLabel: 'Grooming',
    color: '#5856D6', // Apple System Indigo
    apiType: 'GROOMING',
    calendarLabel: 'Grooming',
    description: 'Backlog refinement & story sizing sessions',
  },
  {
    id: 'event:SPRINT_PLANNING',
    group: 'events',
    label: 'Sprint Planning',
    shortLabel: 'Planning',
    color: '#007AFF', // Apple System Blue
    apiType: 'SPRINT_PLANNING',
    calendarLabel: 'Sprint Planning',
    description: 'Sprint kickoff & capacity commitment ceremonies',
  },
  {
    id: 'event:DEPLOYMENT',
    group: 'events',
    label: 'Deployment Events',
    shortLabel: 'Deploy Event',
    color: '#FF9500', // Apple System Orange
    apiType: 'DEPLOYMENT',
    calendarLabel: 'Deployment',
    description: 'Auto-synced from Deployments + manual release windows',
  },
  {
    id: 'event:DISCUSSION',
    group: 'events',
    label: 'Discussion',
    shortLabel: 'Discussion',
    color: '#34C759', // Apple System Green
    apiType: 'DISCUSSION',
    calendarLabel: 'Discussion',
    description: 'Architecture syncs, reviews & team discussions',
  },
  // Live SDLC Progress Layers (read-only mapped from existing BE endpoints)
  {
    id: 'sdlc:SPRINTS',
    group: 'sdlc',
    label: 'Sprints',
    shortLabel: 'Sprint',
    color: '#AF52DE', // Apple System Purple
    description: 'Internal sprint timelines & completion progress',
  },
  {
    id: 'sdlc:TASKS',
    group: 'sdlc',
    label: 'Task Deadlines',
    shortLabel: 'Task Due',
    color: '#30B0C7', // Apple System Teal
    description: 'Tasks with scheduled due dates across products',
  },
  {
    id: 'sdlc:DEPLOYMENTS',
    group: 'sdlc',
    label: 'Release Windows',
    shortLabel: 'Release',
    color: '#FF6B00', // Deep Apple Orange
    description: 'Staging-to-production deployment schedules',
  },
  {
    id: 'sdlc:ROADMAP',
    group: 'sdlc',
    label: 'Roadmap Milestones',
    shortLabel: 'Roadmap',
    color: '#FF2D55', // Apple System Pink
    description: 'Product roadmap feature windows & quarterly milestones',
  },
  {
    id: 'sdlc:INCIDENTS',
    group: 'sdlc',
    label: 'Incidents',
    shortLabel: 'Incident',
    color: '#FF3B30', // Apple System Red
    description: 'Production incidents & recurring issue occurrences',
  },
];

export const LAYER_MAP: Record<CalendarLayerId, CalendarLayerConfig> = CALENDAR_LAYERS.reduce(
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
  progress?: number; // 0..100
  location?: string;
  url?: string;
  description?: string;
  guests?: UserBrief[];
  code?: string;
  // Raw payloads for inspector actions
  rawEvent?: CalendarEventResponse;
  rawSprint?: InternalSprintResponse;
  rawTask?: TaskResponse;
  rawDeployment?: DeploymentListResponse;
  rawRoadmap?: RoadmapItemResponse;
  rawIncident?: IncidentResponse;
}

// ── Date Helpers ─────────────────────────────────────────────────────────────

export function safeParseDate(input?: string | null): Date | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  // Handle "YYYY-MM-DD HH:mm" cleanly across browsers
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(trimmed)
    ? trimmed.replace(' ', 'T')
    : trimmed;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

export function endOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

export function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

export function addMonths(d: Date, months: number): Date {
  const next = new Date(d);
  const day = next.getDate();
  next.setDate(1);
  next.setMonth(next.getMonth() + months);
  const maxDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(day, maxDay));
  return next;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function toDateTimeLocalValue(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${hh}:${mm}`;
}

export function startOfWeek(d: Date, weekStartsOn: 0 | 1 = 1): Date {
  const base = startOfDay(d);
  const diff = (base.getDay() - weekStartsOn + 7) % 7;
  return addDays(base, -diff);
}

export function getMonthGridDays(year: number, month: number, weekStartsOn: 0 | 1 = 1): Date[] {
  const firstOfMonth = new Date(year, month, 1);
  const gridStart = startOfWeek(firstOfMonth, weekStartsOn);
  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    days.push(addDays(gridStart, i));
  }
  return days;
}

export function itemOverlapsDay(item: UnifiedCalendarItem, day: Date): boolean {
  const ds = startOfDay(day).getTime();
  const de = endOfDay(day).getTime();
  const s = item.start.getTime();
  const e = item.end.getTime();
  return s <= de && e >= ds;
}

export function isMultiDayOrAllDay(item: UnifiedCalendarItem): boolean {
  if (item.allDay) return true;
  return !isSameDay(item.start, item.end);
}

export function formatTimeShort(d: Date): string {
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatHourLabel(hour: number): string {
  if (hour === 0) return '12 AM';
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return '12 PM';
  return `${hour - 12} PM`;
}

// ── Normalizers: Map Backend Entities into Unified Apple Calendar Items ──────

function calendarLabelToLayerId(label: string): CalendarLayerId {
  const norm = label.toLowerCase();
  if (norm.includes('groom')) return 'event:GROOMING';
  if (norm.includes('sprint') || norm.includes('plan')) return 'event:SPRINT_PLANNING';
  if (norm.includes('deploy')) return 'event:DEPLOYMENT';
  return 'event:DISCUSSION';
}

export function mapCalendarEvents(events: CalendarEventResponse[]): UnifiedCalendarItem[] {
  const items: UnifiedCalendarItem[] = [];
  for (const ev of events) {
    const start = safeParseDate(ev.start);
    const end = safeParseDate(ev.end) || (start ? new Date(start.getTime() + 60 * 60 * 1000) : null);
    if (!start || !end) continue;
    const layerId = calendarLabelToLayerId(ev.extendedProps?.calendar || 'Discussion');
    const layer = LAYER_MAP[layerId];
    items.push({
      uid: `event-${ev.id}`,
      kind: 'calendar_event',
      layerId,
      color: layer.color,
      title: ev.title,
      subtitle: ev.extendedProps?.calendar || layer.label,
      start,
      end: end.getTime() < start.getTime() ? new Date(start.getTime() + 60 * 60 * 1000) : end,
      allDay: Boolean(ev.allDay),
      location: ev.extendedProps?.location,
      url: ev.url,
      description: ev.extendedProps?.description,
      guests: ev.extendedProps?.guest_users || [],
      rawEvent: ev,
    });
  }
  return items;
}

export function mapSprints(sprints: InternalSprintResponse[]): UnifiedCalendarItem[] {
  const layer = LAYER_MAP['sdlc:SPRINTS'];
  const items: UnifiedCalendarItem[] = [];
  for (const sp of sprints) {
    const start = safeParseDate(sp.start_date);
    const end = safeParseDate(sp.end_date) || start;
    if (!start || !end) continue;
    const tasks = sp.tasks || [];
    const doneCount = tasks.filter((t) => {
      const st = t.status.toLowerCase();
      return st === 'live' || st === 'completed' || st === 'done' || st === 'complete new';
    }).length;
    const progress =
      sp.status === 'COMPLETED'
        ? 100
        : tasks.length > 0
          ? Math.round((doneCount / tasks.length) * 100)
          : sp.status === 'ACTIVE'
            ? 45
            : 0;

    items.push({
      uid: `sprint-${sp.id}`,
      kind: 'sprint',
      layerId: 'sdlc:SPRINTS',
      color: layer.color,
      title: sp.title,
      subtitle: `${sp.product_name} · ${sp.total_tasks} tasks`,
      start: startOfDay(start),
      end: endOfDay(end),
      allDay: true,
      productId: sp.product_id,
      productName: sp.product_name,
      status: sp.status,
      progress,
      description: sp.notes || sp.close_notes,
      rawSprint: sp,
    });
  }
  return items;
}

export function mapTasks(tasks: TaskResponse[]): UnifiedCalendarItem[] {
  const layer = LAYER_MAP['sdlc:TASKS'];
  const items: UnifiedCalendarItem[] = [];
  for (const t of tasks) {
    const due = safeParseDate(t.due_date);
    if (!due) continue;
    const st = t.status.toLowerCase();
    const isDone = st === 'live' || st === 'completed' || st === 'done' || st === 'complete new';
    items.push({
      uid: `task-${t.id}`,
      kind: 'task',
      layerId: 'sdlc:TASKS',
      color: layer.color,
      title: t.title,
      subtitle: `${t.task_code}${t.product_name ? ` · ${t.product_name}` : ''}`,
      code: t.task_code,
      start: startOfDay(due),
      end: endOfDay(due),
      allDay: true,
      productId: t.product_id,
      productName: t.product_name,
      status: t.status,
      priority: t.priority,
      progress: isDone ? 100 : undefined,
      description: t.description,
      guests: (t.assignees || []).map((a) => ({
        id: a.user_id,
        name: a.user_name,
        profile_picture: a.profile_picture,
      })),
      rawTask: t,
    });
  }
  return items;
}

export function mapDeployments(deployments: DeploymentListResponse[]): UnifiedCalendarItem[] {
  const layer = LAYER_MAP['sdlc:DEPLOYMENTS'];
  const items: UnifiedCalendarItem[] = [];
  for (const dep of deployments) {
    const staging = safeParseDate(dep.stagingDate);
    const prod = safeParseDate(dep.deploymentDate);
    const start = staging || prod;
    const end = prod || staging;
    if (!start || !end) continue;
    const progress =
      dep.totalTasks > 0 ? Math.round((dep.completedTasks / dep.totalTasks) * 100) : dep.status === 'COMPLETED' ? 100 : 0;
    items.push({
      uid: `deployment-${dep.id}`,
      kind: 'deployment',
      layerId: 'sdlc:DEPLOYMENTS',
      color: layer.color,
      title: dep.title,
      subtitle: `${dep.productName} · ${dep.completedTasks}/${dep.totalTasks} tasks live`,
      start: startOfDay(start),
      end: endOfDay(end.getTime() < start.getTime() ? start : end),
      allDay: true,
      productId: dep.productId,
      productName: dep.productName,
      status: dep.status,
      progress,
      rawDeployment: dep,
    });
  }
  return items;
}

export function mapRoadmapItems(items: RoadmapItemResponse[]): UnifiedCalendarItem[] {
  const layer = LAYER_MAP['sdlc:ROADMAP'];
  const result: UnifiedCalendarItem[] = [];
  for (const r of items) {
    let start = safeParseDate(r.start_date);
    let end = safeParseDate(r.end_date);
    if (!start && !end && r.year && r.quarter) {
      // Place as a single-day quarterly target milestone on the last weekday of the quarter
      const qEndMonth = Math.min(12, Math.max(1, r.quarter * 3)) - 1;
      const milestone = new Date(r.year, qEndMonth + 1, 0);
      start = startOfDay(milestone);
      end = endOfDay(milestone);
    } else if (start && !end) {
      end = endOfDay(start);
    } else if (!start && end) {
      start = startOfDay(end);
    }
    if (!start || !end) continue;
    result.push({
      uid: `roadmap-${r.id}`,
      kind: 'roadmap',
      layerId: 'sdlc:ROADMAP',
      color: layer.color,
      title: r.feature,
      subtitle: `${r.product_name} · Q${r.quarter} ${r.year} · ${r.phase}`,
      start: startOfDay(start),
      end: endOfDay(end.getTime() < start.getTime() ? start : end),
      allDay: true,
      productId: r.product_id,
      productName: r.product_name,
      status: r.release_status,
      progress: r.progress,
      description: r.user_story,
      rawRoadmap: r,
    });
  }
  return result;
}

export function mapIncidents(incidents: IncidentResponse[]): UnifiedCalendarItem[] {
  const layer = LAYER_MAP['sdlc:INCIDENTS'];
  const result: UnifiedCalendarItem[] = [];
  for (const inc of incidents) {
    const start = safeParseDate(inc.last_occurred_at || inc.occurred_at);
    if (!start) continue;
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    result.push({
      uid: `incident-${inc.id}`,
      kind: 'incident',
      layerId: 'sdlc:INCIDENTS',
      color: layer.color,
      title: `${inc.code}: ${inc.title}`,
      subtitle: `${inc.severity} · ${inc.status.replace(/_/g, ' ')}`,
      code: inc.code,
      start,
      end,
      allDay: false,
      productId: inc.product_id,
      productName: inc.product?.name,
      status: inc.status,
      priority: inc.severity.toLowerCase(),
      description: inc.summary,
      rawIncident: inc,
    });
  }
  return result;
}

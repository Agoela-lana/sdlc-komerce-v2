import type {
  CalendarEventResponse,
  DeploymentListResponse,
  IncidentResponse,
  InternalSprintResponse,
  RoadmapItemResponse,
  TaskResponse,
} from '@/types/api';
import { getTaskDateMeta } from '@/components/shared/taskDateMeta';
import { parseMarketingMeta } from '@/lib/marketing';
import { getStatusMeta } from '@/lib/status';
import { LAYER_MAP, type CalendarLayerId, type UnifiedCalendarItem } from './types';
import { endOfDay, safeParseDate, startOfDay } from './dateUtils';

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

export function mapMarketingTasks(tasks: TaskResponse[]): UnifiedCalendarItem[] {
  const items: UnifiedCalendarItem[] = [];
  for (const t of tasks) {
    const { meta, cleanDescription } = parseMarketingMeta(t.description);
    const localMeta = getTaskDateMeta(`task-${t.id}`);
    const startRaw = meta?.startDate || localMeta.startDate || t.due_date;
    const dueRaw = t.due_date || startRaw;
    const start = safeParseDate(startRaw);
    const end = safeParseDate(dueRaw);
    if (!start || !end) continue;
    const statusKey = (t.status || 'to do').toLowerCase().trim();
    const layerId = (
      `mkt:${statusKey}` in LAYER_MAP ? `mkt:${statusKey}` : 'mkt:to do'
    ) as CalendarLayerId;
    const statusMeta = getStatusMeta(statusKey);
    items.push({
      uid: `task-${t.id}`,
      kind: 'task',
      layerId,
      color: statusMeta.dotColor,
      title: t.title,
      subtitle: `${t.task_code} · ${statusMeta.label}`,
      code: t.task_code,
      start: startOfDay(start <= end ? start : end),
      end: endOfDay(end >= start ? end : start),
      allDay: true,
      productId: t.product_id,
      productName: 'Marketing',
      status: t.status,
      priority: t.priority,
      progress: statusKey === 'done' ? 100 : undefined,
      description: cleanDescription,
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
      dep.totalTasks > 0
        ? Math.round((dep.completedTasks / dep.totalTasks) * 100)
        : dep.status === 'COMPLETED'
          ? 100
          : 0;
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

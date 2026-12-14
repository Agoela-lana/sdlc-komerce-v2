import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { calendarApi } from '@/services/api';
import { useProductsQuery, useUsersQuery } from '@/hooks/queries/useWorkspaceQueries';
import { useTasksListQuery } from '@/hooks/queries/useTaskQueries';
import {
  useDeploymentsQuery,
  useInternalSprintsQuery,
  useRoadmapQuery,
} from '@/hooks/queries/usePlanningQueries';
import { useCalendarEventsQuery, useIncidentsQuery } from '@/hooks/queries/useOperationsQueries';
import { queryKeys } from '@/lib/queryKeys';
import type { CalendarEventResponse } from '@/types';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';
import { useAuth } from '@/context/AuthContext';
import { MARKETING_TASK_STATUSES } from '@/lib/status';
import { isMarketingTask } from '@/lib/marketing';
import { isMarketingRole } from '@/lib/rbac';
import {
  addDays,
  addMonths,
  CALENDAR_LAYERS,
  MARKETING_CALENDAR_LAYERS,
  mapCalendarEvents,
  mapDeployments,
  mapIncidents,
  mapMarketingTasks,
  mapRoadmapItems,
  mapSprints,
  mapTasks,
  startOfWeek,
  type CalendarLayerId,
  type CalendarViewMode,
  type UnifiedCalendarItem,
} from '@/components/calendar/calendarTypes';
import type { EventFormSubmitPayload } from '@/components/calendar/EventFormModal';

export function useCalendarController() {
  const { user } = useAuth();
  const { toast } = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const isMarketingMode = isMarketingRole(user?.role_name);

  const [viewMode, setViewMode] = useState<CalendarViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 'month' : 'week'
  );
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1400 : true
  );
  const [mobileLayersOpen, setMobileLayersOpen] = useState(false);
  const [desktopRightRailOpen, setDesktopRightRailOpen] = useState(true);
  const [mobileRightDrawerOpen, setMobileRightDrawerOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [productFilter, setProductFilter] = useState<string>('all');
  const [activeLayers, setActiveLayers] = useState<Set<CalendarLayerId>>(
    () =>
      new Set(
        (isMarketingMode ? MARKETING_CALENDAR_LAYERS : CALENDAR_LAYERS).map((l) => l.id)
      )
  );

  useEffect(() => {
    setActiveLayers(
      new Set((isMarketingMode ? MARKETING_CALENDAR_LAYERS : CALENDAR_LAYERS).map((l) => l.id))
    );
  }, [isMarketingMode]);

  const eventsQuery = useCalendarEventsQuery(undefined, !isMarketingMode);
  const sprintsQuery = useInternalSprintsQuery({ limit: 100 }, !isMarketingMode);
  const tasksQuery = useTasksListQuery(
    isMarketingMode
      ? { status: MARKETING_TASK_STATUSES.join(','), limit: 200 }
      : { limit: 200 }
  );
  const deploymentsQuery = useDeploymentsQuery({ limit: 100 }, !isMarketingMode);
  const roadmapQuery = useRoadmapQuery(undefined, !isMarketingMode);
  const incidentsQuery = useIncidentsQuery({ limit: 100 }, !isMarketingMode);
  const productsQuery = useProductsQuery();
  const usersQuery = useUsersQuery();

  const calendarEvents = eventsQuery.data ?? [];
  const sprints = sprintsQuery.data?.sprints ?? [];
  const tasks = tasksQuery.data?.tasks ?? [];
  const deployments = deploymentsQuery.data?.deployments ?? [];
  const roadmapItems = useMemo(
    () => (roadmapQuery.data ?? []).flatMap((g) => g.items ?? []),
    [roadmapQuery.data]
  );
  const incidents = incidentsQuery.data?.items ?? [];
  const products = productsQuery.data ?? [];
  const users = usersQuery.data ?? [];

  const loading = eventsQuery.isLoading && tasksQuery.isLoading && sprintsQuery.isLoading;
  const refreshing = eventsQuery.isFetching || tasksQuery.isFetching || sprintsQuery.isFetching;

  const [selectedItemUid, setSelectedItemUid] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEventResponse | null>(null);
  const [defaultModalStart, setDefaultModalStart] = useState<Date | null>(null);
  const [savingEvent, setSavingEvent] = useState(false);

  const loadAll = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.calendar.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.sprints.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.deployments.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.roadmap.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.incidents.all }),
    ]);
  }, [queryClient]);

  const allItems = useMemo<UnifiedCalendarItem[]>(
    () =>
      isMarketingMode
        ? mapMarketingTasks(tasks.filter((t) => isMarketingTask(t)))
        : [
            ...mapCalendarEvents(calendarEvents),
            ...mapSprints(sprints),
            ...mapTasks(tasks),
            ...mapDeployments(deployments),
            ...mapRoadmapItems(roadmapItems),
            ...mapIncidents(incidents),
          ],
    [isMarketingMode, calendarEvents, sprints, tasks, deployments, roadmapItems, incidents]
  );

  const layerCounts = useMemo(() => {
    const counts = new Map<CalendarLayerId, number>();
    for (const it of allItems) {
      if (productFilter !== 'all' && it.productId && String(it.productId) !== productFilter) continue;
      counts.set(it.layerId, (counts.get(it.layerId) || 0) + 1);
    }
    return counts;
  }, [allItems, productFilter]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((it) => {
      if (!activeLayers.has(it.layerId)) return false;
      if (productFilter !== 'all' && it.kind !== 'calendar_event') {
        if (String(it.productId || '') !== productFilter) return false;
      }
      if (q) {
        const hay = `${it.title} ${it.subtitle || ''} ${it.productName || ''} ${it.location || ''} ${it.description || ''} ${it.code || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allItems, activeLayers, productFilter, searchQuery]);

  const selectedItem = useMemo(
    () => visibleItems.find((it) => it.uid === selectedItemUid) || null,
    [visibleItems, selectedItemUid]
  );

  const handleSelectItem = useCallback((item: UnifiedCalendarItem | null) => {
    setSelectedItemUid(item ? item.uid : null);
    if (item) {
      if (typeof window !== 'undefined' && window.innerWidth < 1280) setMobileRightDrawerOpen(true);
      else setDesktopRightRailOpen(true);
    }
  }, []);

  const handleToggleLeftSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) setMobileLayersOpen((v) => !v);
    else setDesktopSidebarOpen((v) => !v);
  };

  const handleToggleRightRail = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1280) setMobileRightDrawerOpen((v) => !v);
    else setDesktopRightRailOpen((v) => !v);
  };

  const stepPeriod = useCallback(
    (delta: -1 | 1) => {
      setSelectedDate((prev) => {
        if (viewMode === 'day') return addDays(prev, delta);
        if (viewMode === 'week') return addDays(prev, delta * 7);
        if (viewMode === 'month') return addMonths(prev, delta);
        return new Date(prev.getFullYear() + delta, prev.getMonth(), prev.getDate());
      });
    },
    [viewMode]
  );

  const jumpToday = useCallback(() => setSelectedDate(new Date()), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 't') {
        e.preventDefault();
        jumpToday();
      } else if (k === '1') setViewMode('day');
      else if (k === '2') setViewMode('week');
      else if (k === '3') setViewMode('month');
      else if (k === '4') setViewMode('year');
      else if (k === '[') stepPeriod(-1);
      else if (k === ']') stepPeriod(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [jumpToday, stepPeriod]);

  const toggleLayer = (id: CalendarLayerId) => {
    setActiveLayers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleGroup = (group: 'events' | 'sdlc') => {
    const ids = CALENDAR_LAYERS.filter((l) => l.group === group).map((l) => l.id);
    setActiveLayers((prev) => {
      const allOn = ids.every((id) => prev.has(id));
      const next = new Set(prev);
      ids.forEach((id) => (allOn ? next.delete(id) : next.add(id)));
      return next;
    });
  };

  const openCreateModal = (date?: Date, hour?: number) => {
    setEditingEvent(null);
    setDefaultModalStart(
      date ? new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour ?? 10, 0, 0) : null
    );
    setModalOpen(true);
  };

  const openEditModal = (item: UnifiedCalendarItem) => {
    if (!item.rawEvent) return;
    setEditingEvent(item.rawEvent);
    setDefaultModalStart(null);
    setMobileRightDrawerOpen(false);
    setModalOpen(true);
  };

  const handleSaveEvent = async (payload: EventFormSubmitPayload) => {
    setSavingEvent(true);
    try {
      if (editingEvent) {
        await calendarApi.update(editingEvent.id, payload);
        toast('Event updated', 'success');
      } else {
        await calendarApi.create(payload);
        toast('Event scheduled', 'success');
      }
      setModalOpen(false);
      setEditingEvent(null);
      await loadAll();
    } catch (err) {
      toast('Could not save event', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSavingEvent(false);
    }
  };

  const handleDeleteEvent = async (item: UnifiedCalendarItem) => {
    if (!item.rawEvent) return;
    await confirm({
      title: 'Hapus Event Kalender?',
      description: `Event "${item.title}" akan dihapus dari kalender.`,
      confirmLabel: 'Hapus',
      destructive: true,
      onConfirm: async () => {
        try {
          await calendarApi.delete(item.rawEvent!.id);
          toast('Event removed', 'info');
          setSelectedItemUid(null);
          setMobileRightDrawerOpen(false);
          await loadAll();
        } catch (err) {
          toast('Delete failed', 'error', err instanceof Error ? err.message : '');
        }
      },
    });
  };

  const periodTitle = useMemo(() => {
    if (viewMode === 'day') {
      return selectedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
    if (viewMode === 'week') {
      const ws = startOfWeek(selectedDate, 1);
      const we = addDays(ws, 6);
      if (ws.getMonth() === we.getMonth()) {
        return `${ws.toLocaleDateString('en-US', { month: 'long' })} ${ws.getFullYear()}`;
      }
      return `${ws.toLocaleDateString('en-US', { month: 'short' })} – ${we.toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      })}`;
    }
    if (viewMode === 'month') {
      return selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    return String(selectedDate.getFullYear());
  }, [viewMode, selectedDate]);

  const periodSubtitle = useMemo(() => {
    if (viewMode === 'day') return selectedDate.toLocaleDateString('en-US', { weekday: 'long' });
    if (viewMode === 'week') {
      const ws = startOfWeek(selectedDate, 1);
      const we = addDays(ws, 6);
      return `${ws.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${we.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    }
    return `${visibleItems.length} mapped items`;
  }, [viewMode, selectedDate, visibleItems.length]);

  const productOptions = useMemo(
    () => [{ value: 'all', label: 'All Products' }, ...products.map((p) => ({ value: String(p.id), label: p.name }))],
    [products]
  );

  return {
    isMarketingMode,
    viewMode,
    setViewMode,
    selectedDate,
    setSelectedDate,
    desktopSidebarOpen,
    mobileLayersOpen,
    setMobileLayersOpen,
    desktopRightRailOpen,
    mobileRightDrawerOpen,
    setMobileRightDrawerOpen,
    mobileFiltersOpen,
    setMobileFiltersOpen,
    searchQuery,
    setSearchQuery,
    productFilter,
    setProductFilter,
    activeLayers,
    products,
    users,
    loading,
    refreshing,
    selectedItemUid,
    setSelectedItemUid,
    selectedItem,
    modalOpen,
    setModalOpen,
    editingEvent,
    setEditingEvent,
    defaultModalStart,
    savingEvent,
    layerCounts,
    visibleItems,
    periodTitle,
    periodSubtitle,
    productOptions,
    hasActiveFilter: Boolean(searchQuery.trim()) || productFilter !== 'all',
    loadAll,
    handleSelectItem,
    handleToggleLeftSidebar,
    handleToggleRightRail,
    stepPeriod,
    jumpToday,
    toggleLayer,
    toggleGroup,
    openCreateModal,
    openEditModal,
    handleSaveEvent,
    handleDeleteEvent,
  };
}

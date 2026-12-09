import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  PanelLeft,
  PanelRight,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  calendarApi,
  deploymentApi,
  incidentApi,
  productApi,
  roadmapApi,
  sprintApi,
  taskApi,
  userApi,
} from '../lib/api';
import type {
  CalendarEventResponse,
  DeploymentListResponse,
  IncidentResponse,
  InternalSprintResponse,
  ProductResponse,
  RoadmapItemResponse,
  TaskResponse,
  UserResponse,
} from '../types/api';
import type { WorkspaceOutletContext } from '../components/layout/AppShell';
import { useToast } from '../context/ToastContext';
import { cn } from '../lib/utils';
import {
  Button,
  SearchField,
  SegmentedControl,
  SelectField,
  SkeletonTransition,
} from '../components/ui/Primitives';
import { CalendarSkeleton } from '../components/ui/PageSkeletons';
import {
  addDays,
  addMonths,
  CALENDAR_LAYERS,
  mapCalendarEvents,
  mapDeployments,
  mapIncidents,
  mapRoadmapItems,
  mapSprints,
  mapTasks,
  startOfWeek,
  type CalendarLayerId,
  type CalendarViewMode,
  type UnifiedCalendarItem,
} from '../components/calendar/calendarTypes';
import { DayView, MonthView, WeekView, YearView } from '../components/calendar/CalendarViews';
import { CalendarRightRail } from '../components/calendar/CalendarRightRail';
import { EventFormModal, type EventFormSubmitPayload } from '../components/calendar/EventFormModal';

const VIEW_OPTIONS: { value: CalendarViewMode; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

export function CalendarPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { openTaskInspector, refreshTrigger } = useOutletContext<WorkspaceOutletContext>();

  // Viewport-aware initial defaults (iOS Month+Agenda on phones, Week on tablet/desktop)
  const [viewMode, setViewMode] = useState<CalendarViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 'month' : 'week'
  );
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  // Responsive pane states
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1400 : true
  );
  const [mobileLayersOpen, setMobileLayersOpen] = useState(false);
  const [desktopRightRailOpen, setDesktopRightRailOpen] = useState(true);
  const [mobileRightDrawerOpen, setMobileRightDrawerOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [productFilter, setProductFilter] = useState<string>('all');

  // Active calendar layers (all enabled by default for full SDLC visibility)
  const [activeLayers, setActiveLayers] = useState<Set<CalendarLayerId>>(
    () => new Set(CALENDAR_LAYERS.map((l) => l.id))
  );

  // Raw data states (fetched from existing read-only BE endpoints + /calendar-events)
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventResponse[]>([]);
  const [sprints, setSprints] = useState<InternalSprintResponse[]>([]);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [deployments, setDeployments] = useState<DeploymentListResponse[]>([]);
  const [roadmapItems, setRoadmapItems] = useState<RoadmapItemResponse[]>([]);
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);

  // Inspector & Modal state
  const [selectedItemUid, setSelectedItemUid] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEventResponse | null>(null);
  const [defaultModalStart, setDefaultModalStart] = useState<Date | null>(null);
  const [savingEvent, setSavingEvent] = useState(false);

  const loadAll = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const [evRes, spRes, tkRes, depRes, rmRes, incRes, prodRes, usrRes] =
          await Promise.allSettled([
            calendarApi.list(),
            sprintApi.listInternal({ limit: 100 }),
            taskApi.list({ limit: 200 }),
            deploymentApi.list({ limit: 100 }),
            roadmapApi.list(),
            incidentApi.list({ limit: 100 }),
            productApi.list(),
            userApi.list(),
          ]);

        if (evRes.status === 'fulfilled') setCalendarEvents(evRes.value || []);
        if (spRes.status === 'fulfilled') setSprints(spRes.value?.sprints || []);
        if (tkRes.status === 'fulfilled') setTasks(tkRes.value?.tasks || []);
        if (depRes.status === 'fulfilled') setDeployments(depRes.value?.deployments || []);
        if (rmRes.status === 'fulfilled') {
          const flattened = (rmRes.value || []).flatMap((g) => g.items || []);
          setRoadmapItems(flattened);
        }
        if (incRes.status === 'fulfilled') setIncidents(incRes.value?.items || []);
        if (prodRes.status === 'fulfilled') setProducts(prodRes.value || []);
        if (usrRes.status === 'fulfilled') setUsers(usrRes.value || []);
      } catch (err) {
        toast('Could not load calendar data', 'error', err instanceof Error ? err.message : '');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    loadAll(false);
  }, [loadAll, refreshTrigger]);

  useEffect(() => {
    if (!mobileLayersOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileLayersOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileLayersOpen]);

  // Normalize all sources into unified Apple Calendar items
  const allItems = useMemo<UnifiedCalendarItem[]>(() => {
    return [
      ...mapCalendarEvents(calendarEvents),
      ...mapSprints(sprints),
      ...mapTasks(tasks),
      ...mapDeployments(deployments),
      ...mapRoadmapItems(roadmapItems),
      ...mapIncidents(incidents),
    ];
  }, [calendarEvents, sprints, tasks, deployments, roadmapItems, incidents]);

  // Counts per layer (before layer toggle, respecting product filter)
  const layerCounts = useMemo(() => {
    const counts = new Map<CalendarLayerId, number>();
    for (const it of allItems) {
      if (productFilter !== 'all' && it.productId && String(it.productId) !== productFilter) {
        continue;
      }
      counts.set(it.layerId, (counts.get(it.layerId) || 0) + 1);
    }
    return counts;
  }, [allItems, productFilter]);

  // Visible items after applying layer toggles, product filter, and search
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

  // When user taps an item on < xl screens, automatically open the Inspector Drawer
  const handleSelectItem = useCallback((item: UnifiedCalendarItem | null) => {
    setSelectedItemUid(item ? item.uid : null);
    if (item) {
      if (typeof window !== 'undefined' && window.innerWidth < 1280) {
        setMobileRightDrawerOpen(true);
      } else {
        setDesktopRightRailOpen(true);
      }
    }
  }, []);

  const handleToggleLeftSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileLayersOpen((v) => !v);
    } else {
      setDesktopSidebarOpen((v) => !v);
    }
  };

  const handleToggleRightRail = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1280) {
      setMobileRightDrawerOpen((v) => !v);
    } else {
      setDesktopRightRailOpen((v) => !v);
    }
  };

  // Navigation helpers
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

  const jumpToday = useCallback(() => {
    setSelectedDate(new Date());
  }, []);

  // Apple Calendar keyboard shortcuts (when not focused in input/textarea)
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
      } else if (k === '1') {
        setViewMode('day');
      } else if (k === '2') {
        setViewMode('week');
      } else if (k === '3') {
        setViewMode('month');
      } else if (k === '4') {
        setViewMode('year');
      } else if (k === '[') {
        stepPeriod(-1);
      } else if (k === ']') {
        stepPeriod(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [jumpToday, stepPeriod]);

  // Layer toggles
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
      ids.forEach((id) => {
        if (allOn) next.delete(id);
        else next.add(id);
      });
      return next;
    });
  };

  // Event CRUD handlers (exact backend /api/v1/calendar-events contract)
  const openCreateModal = (date?: Date, hour?: number) => {
    setEditingEvent(null);
    if (date) {
      const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour ?? 10, 0, 0);
      setDefaultModalStart(d);
    } else {
      setDefaultModalStart(null);
    }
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
      await loadAll(true);
    } catch (err) {
      toast('Could not save event', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSavingEvent(false);
    }
  };

  const handleDeleteEvent = async (item: UnifiedCalendarItem) => {
    if (!item.rawEvent) return;
    try {
      await calendarApi.delete(item.rawEvent.id);
      toast('Event removed', 'info');
      setSelectedItemUid(null);
      setMobileRightDrawerOpen(false);
      await loadAll(true);
    } catch (err) {
      toast('Delete failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  // Dynamic header title matching Apple Calendar + Reference Image
  const periodTitle = useMemo(() => {
    if (viewMode === 'day') {
      return selectedDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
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
    if (viewMode === 'day') {
      return selectedDate.toLocaleDateString('en-US', { weekday: 'long' });
    }
    if (viewMode === 'week') {
      const ws = startOfWeek(selectedDate, 1);
      const we = addDays(ws, 6);
      return `${ws.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${we.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    }
    return `${visibleItems.length} mapped items`;
  }, [viewMode, selectedDate, visibleItems.length]);

  const productOptions = useMemo(
    () => [
      { value: 'all', label: 'All Products' },
      ...products.map((p) => ({ value: String(p.id), label: p.name })),
    ],
    [products]
  );

  const eventLayers = CALENDAR_LAYERS.filter((l) => l.group === 'events');
  const sdlcLayers = CALENDAR_LAYERS.filter((l) => l.group === 'sdlc');
  const hasActiveFilter = Boolean(searchQuery.trim()) || productFilter !== 'all';

  const renderLayersSidebarBody = () => (
    <div className="flex flex-col justify-between h-full gap-4">
      <div className="space-y-5">
        {/* Group 1: Backend Calendar Events */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
              Team Events
            </span>
            <button
              type="button"
              onClick={() => toggleGroup('events')}
              className="text-[11.5px] font-medium text-[var(--sys-blue)] hover:underline cursor-pointer px-1 py-0.5"
            >
              {eventLayers.every((l) => activeLayers.has(l.id)) ? 'Hide' : 'All'}
            </button>
          </div>
          <div className="space-y-0.5">
            {eventLayers.map((layer) => {
              const checked = activeLayers.has(layer.id);
              const count = layerCounts.get(layer.id) || 0;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => toggleLayer(layer.id)}
                  className="w-full min-h-[38px] lg:min-h-[32px] flex items-center justify-between gap-2 px-2 py-1.5 rounded-[8px] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-4.5 h-4.5 lg:w-4 lg:h-4 rounded-[5px] flex items-center justify-center shrink-0 transition-all border"
                      style={
                        checked
                          ? { backgroundColor: layer.color, borderColor: layer.color }
                          : { backgroundColor: 'transparent', borderColor: layer.color }
                      }
                    >
                      {checked && <Check className="w-3 h-3 text-white stroke-[3]" />}
                    </span>
                    <span
                      className={cn(
                        'text-[13px] lg:text-[12.5px] truncate',
                        checked
                          ? 'text-[var(--label-primary)] font-medium'
                          : 'text-[var(--label-tertiary)]'
                      )}
                    >
                      {layer.label}
                    </span>
                  </span>
                  <span className="text-[11.5px] lg:text-[11px] text-[var(--label-tertiary)] tabular-nums">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Group 2: Live SDLC Progress Layers */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
              SDLC Progress
            </span>
            <button
              type="button"
              onClick={() => toggleGroup('sdlc')}
              className="text-[11.5px] font-medium text-[var(--sys-blue)] hover:underline cursor-pointer px-1 py-0.5"
            >
              {sdlcLayers.every((l) => activeLayers.has(l.id)) ? 'Hide' : 'All'}
            </button>
          </div>
          <div className="space-y-0.5">
            {sdlcLayers.map((layer) => {
              const checked = activeLayers.has(layer.id);
              const count = layerCounts.get(layer.id) || 0;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => toggleLayer(layer.id)}
                  className="w-full min-h-[38px] lg:min-h-[32px] flex items-center justify-between gap-2 px-2 py-1.5 rounded-[8px] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer text-left"
                  title={layer.description}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-4.5 h-4.5 lg:w-4 lg:h-4 rounded-[5px] flex items-center justify-center shrink-0 transition-all border"
                      style={
                        checked
                          ? { backgroundColor: layer.color, borderColor: layer.color }
                          : { backgroundColor: 'transparent', borderColor: layer.color }
                      }
                    >
                      {checked && <Check className="w-3 h-3 text-white stroke-[3]" />}
                    </span>
                    <span
                      className={cn(
                        'text-[13px] lg:text-[12.5px] truncate',
                        checked
                          ? 'text-[var(--label-primary)] font-medium'
                          : 'text-[var(--label-tertiary)]'
                      )}
                    >
                      {layer.label}
                    </span>
                  </span>
                  <span className="text-[11.5px] lg:text-[11px] text-[var(--label-tertiary)] tabular-nums">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sync Footer */}
      <div className="pt-3 border-t border-[var(--separator)] flex items-center justify-between text-[11.5px] text-[var(--label-tertiary)]">
        <span>Live SDLC sync</span>
        <button
          type="button"
          onClick={() => loadAll(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--label-secondary)] hover:text-[var(--label-primary)] cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={cn('w-3.5 h-3.5', refreshing && 'animate-spin')} />
          <span>Sync</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      {/* Apple Calendar Unified Responsive Container */}
      <div className="apple-card overflow-hidden flex flex-col h-[calc(100dvh-96px)] sm:h-[calc(100dvh-108px)] min-h-[520px]">
        {/* Top Apple Calendar Responsive Toolbar */}
        <div className="px-3 sm:px-4 py-2.5 sm:py-3 border-b border-[var(--separator)] bg-[var(--bg-surface)] space-y-2.5 shrink-0">
          {/* Primary Toolbar Row */}
          <div className="flex items-center justify-between gap-2">
            {/* Left: Sidebar Toggle + Date Badge + Period Title */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={handleToggleLeftSidebar}
                aria-label="Toggle calendars & SDLC layers"
                title="Calendars & SDLC Layers"
                className={cn(
                  'w-9 h-9 rounded-[9px] border border-[var(--separator)] flex items-center justify-center transition-colors cursor-pointer shrink-0',
                  desktopSidebarOpen
                    ? 'lg:bg-[var(--bg-surface-secondary)] lg:text-[var(--label-primary)] text-[var(--label-secondary)]'
                    : 'bg-transparent text-[var(--label-secondary)] hover:bg-[var(--bg-hover)]'
                )}
              >
                <PanelLeft className="w-4 h-4" />
              </button>

              {/* Reference-style Date Tile */}
              <div className="hidden sm:flex flex-col items-center justify-center w-9.5 h-9.5 rounded-[10px] border border-[var(--separator)] bg-[var(--bg-surface-secondary)]/70 shrink-0 overflow-hidden">
                <span className="w-full text-center text-[8.5px] font-bold uppercase tracking-wider bg-[var(--sys-red)] text-white leading-tight py-0.5">
                  {selectedDate.toLocaleDateString('en-US', { month: 'short' })}
                </span>
                <span className="text-[13.5px] font-bold tabular-nums text-[var(--label-primary)] leading-none my-auto">
                  {selectedDate.getDate()}
                </span>
              </div>

              <div className="min-w-0">
                <h1 className="text-[15.5px] sm:text-[17px] font-semibold font-display text-[var(--label-primary)] leading-tight truncate">
                  {periodTitle}
                </h1>
                <p className="text-[11.5px] sm:text-[12px] text-[var(--label-secondary)] truncate">
                  {periodSubtitle}
                </p>
              </div>
            </div>

            {/* Center (md+): Apple Calendar Day / Week / Month / Year Segmented Control */}
            <div className="hidden md:block shrink-0">
              <SegmentedControl
                options={VIEW_OPTIONS}
                value={viewMode}
                onChange={setViewMode}
                size="sm"
              />
            </div>

            {/* Right: Nav Capsule + Filters + Inspector Toggle + Add Event */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* < Today > Capsule */}
              <div className="inline-flex items-center rounded-[10px] border border-[var(--separator)] bg-[var(--bg-surface-secondary)]/70 p-0.5">
                <button
                  type="button"
                  onClick={() => stepPeriod(-1)}
                  aria-label="Previous period"
                  className="w-8 h-8 sm:w-7 sm:h-7 rounded-[7px] hover:bg-[var(--bg-surface)] flex items-center justify-center text-[var(--label-secondary)] hover:text-[var(--label-primary)] cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={jumpToday}
                  className="px-2 sm:px-2.5 h-8 sm:h-7 rounded-[7px] text-[12px] sm:text-[12.5px] font-medium text-[var(--label-primary)] hover:bg-[var(--bg-surface)] cursor-pointer transition-colors"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => stepPeriod(1)}
                  aria-label="Next period"
                  className="w-8 h-8 sm:w-7 sm:h-7 rounded-[7px] hover:bg-[var(--bg-surface)] flex items-center justify-center text-[var(--label-secondary)] hover:text-[var(--label-primary)] cursor-pointer transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Desktop (lg+) inline Product Filter & Search */}
              {products.length > 0 && (
                <SelectField
                  ariaLabel="Filter by product"
                  value={productFilter}
                  onChange={setProductFilter}
                  options={productOptions}
                  icon={<Layers className="w-3.5 h-3.5" />}
                  size="sm"
                  className="w-[138px] hidden lg:inline-flex"
                />
              )}

              <SearchField
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search…"
                className="w-[150px] hidden lg:flex"
              />

              {/* Mobile & Tablet (< lg): Search & Filter Drawer Bar Toggle */}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                aria-label="Toggle search and product filter"
                className={cn(
                  'lg:hidden relative w-9 h-9 rounded-[9px] border border-[var(--separator)] flex items-center justify-center transition-colors cursor-pointer',
                  mobileFiltersOpen || hasActiveFilter
                    ? 'bg-[var(--bg-active)] text-[var(--sys-blue)] border-[var(--sys-blue)]/30'
                    : 'bg-transparent text-[var(--label-secondary)] hover:bg-[var(--bg-hover)]'
                )}
              >
                <SlidersHorizontal className="w-4 h-4" />
                {hasActiveFilter && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[var(--sys-blue)]" />
                )}
              </button>

              {/* Mini-Calendar & Inspector Panel Toggle */}
              <button
                type="button"
                onClick={handleToggleRightRail}
                aria-label="Toggle mini calendar & inspector"
                title="Mini Calendar & Details"
                className={cn(
                  'w-9 h-9 rounded-[9px] border border-[var(--separator)] flex items-center justify-center transition-colors cursor-pointer',
                  desktopRightRailOpen
                    ? 'xl:bg-[var(--bg-surface-secondary)] xl:text-[var(--label-primary)] text-[var(--label-secondary)]'
                    : 'bg-transparent text-[var(--label-secondary)] hover:bg-[var(--bg-hover)]'
                )}
              >
                <CalendarIcon className="w-4 h-4 xl:hidden" />
                <PanelRight className="w-4 h-4 hidden xl:block" />
              </button>

              {/* Primary Add Event Action */}
              <Button
                size="sm"
                className="h-9 sm:h-8 px-2.5 sm:px-3"
                onClick={() => openCreateModal(selectedDate, 10)}
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Add event</span>
              </Button>
            </div>
          </div>

          {/* Mobile (< md) Full-Width View Switcher Row */}
          <div className="md:hidden">
            <div
              role="tablist"
              className="relative grid grid-cols-4 p-0.5 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)]"
            >
              <div
                aria-hidden="true"
                className="absolute top-0.5 bottom-0.5 left-0.5 rounded-[8px] bg-[var(--bg-surface)] shadow-xs pointer-events-none transition-transform duration-250 ease-out"
                style={{
                  width: 'calc((100% - 4px) / 4)',
                  transform: `translateX(${Math.max(0, VIEW_OPTIONS.findIndex((o) => o.value === viewMode)) * 100}%)`,
                }}
              />
              {VIEW_OPTIONS.map((opt) => {
                const active = viewMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setViewMode(opt.value)}
                    className={cn(
                      'relative z-10 min-h-[34px] text-[12.5px] font-medium rounded-[8px] transition-colors cursor-pointer',
                      active
                        ? 'text-[var(--label-primary)]'
                        : 'text-[var(--label-secondary)]'
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile & Tablet (< lg) Collapsible Search + Product Filter Bar */}
          {mobileFiltersOpen && (
            <div className="lg:hidden flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
              <SearchField
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search events, sprints, tasks…"
                className="flex-1"
              />
              {products.length > 0 && (
                <SelectField
                  ariaLabel="Filter by product"
                  value={productFilter}
                  onChange={setProductFilter}
                  options={productOptions}
                  icon={<Layers className="w-3.5 h-3.5" />}
                  size="md"
                  className="w-full sm:w-[180px]"
                />
              )}
            </div>
          )}
        </div>

        {/* Main Horizontal Split Body (Never stacks vertically inside overflow-hidden!) */}
        <div className="flex-1 flex flex-row min-h-0 overflow-hidden">
          {/* Desktop (lg+) Inline Left Apple Calendars Sidebar */}
          {desktopSidebarOpen && (
            <aside className="hidden lg:flex w-[216px] shrink-0 border-r border-[var(--separator)] bg-[var(--bg-surface-secondary)]/45 p-3.5 overflow-y-auto flex-col">
              {renderLayersSidebarBody()}
            </aside>
          )}

          {/* Center Main Calendar Canvas */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
            <SkeletonTransition loading={loading} skeleton={<div className="p-4 sm:p-6"><CalendarSkeleton /></div>} className="flex-1 min-h-0 flex flex-col">
            {viewMode === 'day' ? (
              <DayView
                selectedDate={selectedDate}
                items={visibleItems}
                selectedItemUid={selectedItemUid}
                onSelectDate={setSelectedDate}
                onSelectItem={handleSelectItem}
                onQuickCreate={(d, h) => openCreateModal(d, h)}
              />
            ) : viewMode === 'week' ? (
              <WeekView
                selectedDate={selectedDate}
                items={visibleItems}
                selectedItemUid={selectedItemUid}
                onSelectDate={setSelectedDate}
                onSelectItem={handleSelectItem}
                onQuickCreate={(d, h) => openCreateModal(d, h)}
              />
            ) : viewMode === 'month' ? (
              <MonthView
                cursorDate={selectedDate}
                selectedDate={selectedDate}
                items={visibleItems}
                selectedItemUid={selectedItemUid}
                onSelectDate={setSelectedDate}
                onSelectItem={handleSelectItem}
                onOpenDay={(d) => {
                  setSelectedDate(d);
                  setViewMode('day');
                }}
                onQuickCreate={(d, h) => openCreateModal(d, h)}
              />
            ) : (
              <YearView
                year={selectedDate.getFullYear()}
                selectedDate={selectedDate}
                items={visibleItems}
                onSelectMonth={(monthIdx) => {
                  setSelectedDate(new Date(selectedDate.getFullYear(), monthIdx, 1));
                  setViewMode('month');
                }}
                onSelectDay={(d) => {
                  setSelectedDate(d);
                  setViewMode('day');
                }}
              />
            )}
            </SkeletonTransition>
          </div>

          {/* Desktop (xl+) Inline Right Rail: Mini Month Picker + Event / SDLC Inspector */}
          {desktopRightRailOpen && (
            <CalendarRightRail
              variant="inline"
              selectedDate={selectedDate}
              items={visibleItems}
              selectedItem={selectedItem}
              onSelectDate={(d) => {
                setSelectedDate(d);
                setSelectedItemUid(null);
              }}
              onSelectItem={(it) => setSelectedItemUid(it ? it.uid : null)}
              onEditEvent={openEditModal}
              onDeleteEvent={handleDeleteEvent}
              onOpenTaskInspector={(taskId) => openTaskInspector(taskId)}
              onNavigateRoute={(path) => navigate(path)}
            />
          )}
        </div>
      </div>

      {/* Mobile & Tablet (< lg) Slide-Over Left Calendars & SDLC Layers Drawer */}
      {mobileLayersOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-start bg-black/35 backdrop-blur-xs animate-backdrop-fade lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileLayersOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-[300px] h-full bg-[var(--bg-surface)] border-r border-[var(--separator)] shadow-2xl animate-drawer-slide-left flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[var(--separator)] flex items-center justify-between shrink-0">
              <span className="text-[14.5px] font-semibold font-display text-[var(--label-primary)]">
                Calendars & SDLC Layers
              </span>
              <button
                type="button"
                onClick={() => setMobileLayersOpen(false)}
                aria-label="Close layers drawer"
                className="w-9 h-9 rounded-full bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-surface-tertiary)] flex items-center justify-center text-[var(--label-secondary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {renderLayersSidebarBody()}
            </div>
          </div>
        </div>
      )}

      {/* Mobile & Tablet (< xl) Slide-Over Right Mini-Calendar & Inspector Drawer */}
      <CalendarRightRail
        variant="drawer"
        open={mobileRightDrawerOpen}
        onCloseDrawer={() => setMobileRightDrawerOpen(false)}
        selectedDate={selectedDate}
        items={visibleItems}
        selectedItem={selectedItem}
        onSelectDate={(d) => {
          setSelectedDate(d);
          setSelectedItemUid(null);
        }}
        onSelectItem={(it) => setSelectedItemUid(it ? it.uid : null)}
        onEditEvent={openEditModal}
        onDeleteEvent={handleDeleteEvent}
        onOpenTaskInspector={(taskId) => openTaskInspector(taskId)}
        onNavigateRoute={(path) => navigate(path)}
      />

      {/* Create / Edit Calendar Event Modal */}
      <EventFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingEvent(null);
        }}
        editingEvent={editingEvent}
        defaultStart={defaultModalStart}
        users={users}
        saving={savingEvent}
        onSubmit={handleSaveEvent}
      />
    </div>
  );
}

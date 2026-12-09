import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useOutletContext } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCheck,
  ExternalLink,
  FileText,
  FolderOpen,
  Hash,
  Link2,
  MessageSquare,
  MessageSquarePlus,
  MoreHorizontal,
  Pin,
  RotateCcw,
  Search,
  Sparkles,
  SquarePen,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { WorkspaceOutletContext } from '../components/layout/AppShell';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { productApi, taskApi } from '../lib/api';
import { emitAppNotification, extractMentionTargets } from '../lib/notificationSound';
import { DEMO_PRODUCTS, DEMO_TASKS } from '../lib/demoData';
import {
  CHAT_PARTICIPANTS,
  CHAT_SPACE_COLORS,
  MAX_CUSTOM_GROUPS_PER_USER,
  SAMPLE_PERSONAL_CHATS,
  getActiveSenderForPov,
  getChatProductShortCode,
  isGroupRoomVisibleForPov,
  loadPersistedChatState,
  savePersistedChatState,
  type ChatAttachment,
  type ChatLinkedTask,
  type ChatMessage,
  type ChatParticipant,
  type ChatPovId,
  type ChatRoom,
  type ChatTab,
} from '../lib/chatData';
import type { ProductResponse, TaskResponse } from '../types/api';
import { Avatar, Button, SkeletonTransition, StatusPill } from '../components/ui/Primitives';
import { ChatSkeleton } from '../components/ui/PageSkeletons';
import { ChatComposer } from '../components/chat/ChatComposer';
import { ChatMessageItem } from '../components/chat/ChatMessageItem';
import {
  CreateGroupModal,
  DeleteChatConfirmModal,
  DeleteMessageConfirmModal,
  EditGroupDescriptionModal,
  GroupInfoCardModal,
  NewPersonalChatModal,
  ReadOnlyTaskPreviewModal,
  RoomMembersModal,
  renderGroupDescriptionWithLinks,
} from '../components/chat/ChatModals';
import { cn } from '../lib/utils';

const STATUS_DOT: Record<ChatParticipant['status'], string> = {
  online: 'bg-[var(--sys-green)]',
  away: 'bg-[var(--sys-orange)]',
  offline: 'bg-[var(--label-quaternary)]',
};

function extractUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s]+/g);
  return matches ? Array.from(new Set(matches)) : [];
}

function formatNowTime(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function ChatPage() {
  const { openTaskInspector, dashboardPov } = useOutletContext<WorkspaceOutletContext>();
  const { user } = useAuth();
  const { toast } = useToast();

  const chatPov = dashboardPov as ChatPovId;
  const [products, setProducts] = useState<ProductResponse[]>(DEMO_PRODUCTS);
  const [tasks, setTasks] = useState<TaskResponse[]>(DEMO_TASKS);

  const [activeTab, setActiveTab] = useState<ChatTab>('personal');
  const [personalRooms, setPersonalRooms] = useState<ChatRoom[]>([]);
  const [groupRooms, setGroupRooms] = useState<ChatRoom[]>([]);
  const [initialized, setInitialized] = useState(false);

  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [draftPersonalRoom, setDraftPersonalRoom] = useState<ChatRoom | null>(null);
  const [mobileShowThread, setMobileShowThread] = useState(false);

  const [listSearch, setListSearch] = useState('');
  const [unreadsOnly, setUnreadsOnly] = useState(false);
  const [roomSubTab, setRoomSubTab] = useState<'messages' | 'files'>('messages');
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [pinnedJumpIdx, setPinnedJumpIdx] = useState(0);
  const [jumpedMessageId, setJumpedMessageId] = useState<string | null>(null);

  // 3-dot More popover state (either a room row id in left pane or 'header' in right pane)
  const [openMoreMenuId, setOpenMoreMenuId] = useState<string | null>(null);

  const [newDmOpen, setNewDmOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [confirmDeleteRoom, setConfirmDeleteRoom] = useState<ChatRoom | null>(null);
  const [confirmDeleteMessageId, setConfirmDeleteMessageId] = useState<string | null>(null);
  const [editingDescRoom, setEditingDescRoom] = useState<ChatRoom | null>(null);
  const [groupInfoOpen, setGroupInfoOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [readOnlyTask, setReadOnlyTask] = useState<ChatLinkedTask | null>(null);
  const [previewImage, setPreviewImage] = useState<{ url: string; name: string } | null>(null);

  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // Close 3-dot More popover on outside click or Escape
  useEffect(() => {
    if (!openMoreMenuId) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-chat-more-menu]')) return;
      setOpenMoreMenuId(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMoreMenuId(null);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [openMoreMenuId]);

  // Load workspace products & tasks (gracefully falling back to DEMO data)
  useEffect(() => {
    let active = true;
    productApi
      .list()
      .then((res) => {
        if (active && Array.isArray(res) && res.length > 0) setProducts(res);
      })
      .catch(() => {});

    taskApi
      .list({ limit: 50 })
      .then((res) => {
        if (active && res?.tasks && res.tasks.length > 0) setTasks(res.tasks);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Hydrate persisted chat state once products are ready
  useEffect(() => {
    const loaded = loadPersistedChatState(products);
    setPersonalRooms(loaded.personalRooms);
    setGroupRooms(loaded.groupRooms);
    setInitialized(true);
  }, [products]);

  // Persist changes and notify sidebar unread badge
  useEffect(() => {
    if (!initialized) return;
    savePersistedChatState({ personalRooms, groupRooms });
  }, [personalRooms, groupRooms, initialized]);

  const activeSender = useMemo(
    () => getActiveSenderForPov(chatPov, user?.name),
    [chatPov, user?.name]
  );

  const visibleGroupRooms = useMemo(() => {
    return groupRooms.filter((room) => isGroupRoomVisibleForPov(room, chatPov));
  }, [groupRooms, chatPov]);

  // Only personal rooms with >= 1 message appear in the left list
  const committedPersonalRooms = useMemo(
    () => personalRooms.filter((r) => r.messages.length > 0),
    [personalRooms]
  );

  const personalUnreadTotal = useMemo(
    () => committedPersonalRooms.reduce((sum, r) => sum + (r.unreadCount || 0), 0),
    [committedPersonalRooms]
  );

  const groupUnreadTotal = useMemo(
    () => visibleGroupRooms.reduce((sum, r) => sum + (r.unreadCount || 0), 0),
    [visibleGroupRooms]
  );

  const myCreatedGroupsCount = useMemo(
    () => groupRooms.filter((r) => r.isCustomGroup && r.createdBy === activeSender.id).length,
    [groupRooms, activeSender.id]
  );

  // Pinned rooms ALWAYS stay at the top
  const displayedRooms = useMemo(() => {
    const base = activeTab === 'personal' ? committedPersonalRooms : visibleGroupRooms;
    const q = listSearch.trim().toLowerCase();
    return [...base]
      .filter((room) => {
        if (unreadsOnly && room.unreadCount === 0) return false;
        if (!q) return true;
        const lastMsg = room.messages[room.messages.length - 1]?.content || '';
        return (
          room.name.toLowerCase().includes(q) ||
          (room.subtitle || '').toLowerCase().includes(q) ||
          lastMsg.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (Boolean(a.starred) !== Boolean(b.starred)) return a.starred ? -1 : 1;
        if (a.unreadCount > 0 !== b.unreadCount > 0) return a.unreadCount > 0 ? -1 : 1;
        return 0;
      });
  }, [activeTab, committedPersonalRooms, visibleGroupRooms, listSearch, unreadsOnly]);

  const activeRoom = useMemo(() => {
    if (activeTab === 'personal' && draftPersonalRoom && selectedRoomId === draftPersonalRoom.id) {
      return draftPersonalRoom;
    }
    const pool = activeTab === 'personal' ? committedPersonalRooms : visibleGroupRooms;
    if (!selectedRoomId) return null;
    return pool.find((r) => r.id === selectedRoomId) || null;
  }, [activeTab, draftPersonalRoom, committedPersonalRooms, visibleGroupRooms, selectedRoomId]);

  // Keep selectedRoomId valid when switching tabs or POV; clear draft if leaving Personal tab
  useEffect(() => {
    if (activeTab === 'personal') {
      if (draftPersonalRoom && selectedRoomId === draftPersonalRoom.id) return;
      if (committedPersonalRooms.length === 0) {
        setSelectedRoomId(null);
      } else if (!committedPersonalRooms.some((r) => r.id === selectedRoomId)) {
        setSelectedRoomId(committedPersonalRooms[0].id);
      }
    } else {
      if (draftPersonalRoom) setDraftPersonalRoom(null);
      if (visibleGroupRooms.length === 0) {
        setSelectedRoomId(null);
      } else if (!visibleGroupRooms.some((r) => r.id === selectedRoomId)) {
        setSelectedRoomId(visibleGroupRooms[0].id);
      }
    }
  }, [activeTab, committedPersonalRooms, visibleGroupRooms, selectedRoomId, draftPersonalRoom]);

  // Scroll ONLY inside the right messages container (never scrolling the page or left pane!)
  useEffect(() => {
    if (roomSubTab === 'messages' && messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [activeRoom?.id, activeRoom?.messages.length, roomSubTab]);

  const updateRoom = (roomId: string, kind: ChatTab, updater: (room: ChatRoom) => ChatRoom) => {
    if (kind === 'personal') {
      setPersonalRooms((prev) => prev.map((r) => (r.id === roomId ? updater(r) : r)));
    } else {
      setGroupRooms((prev) => prev.map((r) => (r.id === roomId ? updater(r) : r)));
    }
  };

  const handleSelectRoom = (room: ChatRoom) => {
    if (draftPersonalRoom && draftPersonalRoom.id !== room.id) {
      setDraftPersonalRoom(null);
    }
    setSelectedRoomId(room.id);
    setRoomSubTab('messages');
    setChatSearchOpen(false);
    setChatSearchQuery('');
    setOpenMoreMenuId(null);
    setMobileShowThread(true);
    if (room.unreadCount > 0) {
      updateRoom(room.id, room.kind, (r) => ({ ...r, unreadCount: 0 }));
    }
  };

  const handleTogglePinRoom = (room: ChatRoom) => {
    const nextPinned = !room.starred;
    updateRoom(room.id, room.kind, (r) => ({ ...r, starred: nextPinned }));
    setOpenMoreMenuId(null);
    toast(nextPinned ? `${room.name} disematkan di atas` : `Pin ${room.name} dilepas`, 'info');
  };

  const handleRequestDeletePersonalRoom = (room: ChatRoom) => {
    setOpenMoreMenuId(null);
    setConfirmDeleteRoom(room);
  };

  const handleConfirmDeletePersonalRoom = (room: ChatRoom) => {
    setConfirmDeleteRoom(null);
    setPersonalRooms((prev) => prev.filter((r) => r.id !== room.id));
    if (draftPersonalRoom?.id === room.id) setDraftPersonalRoom(null);
    if (selectedRoomId === room.id) {
      setSelectedRoomId(null);
      setMobileShowThread(false);
    }
    toast(`Chat dengan ${room.name} dihapus`, 'info');
  };

  const handleSaveGroupDescription = (roomId: string, description: string) => {
    setGroupRooms((prev) =>
      prev.map((r) => (r.id === roomId ? { ...r, subtitle: description || undefined } : r))
    );
    setEditingDescRoom(null);
    toast(description ? 'Deskripsi group diperbarui' : 'Deskripsi group dihapus', 'success');
  };

  const handleSaveGroupInfo = (
    roomId: string,
    updates: { name: string; subtitle: string; avatarUrl?: string }
  ) => {
    setGroupRooms((prev) =>
      prev.map((r) =>
        r.id === roomId
          ? {
              ...r,
              name: updates.name,
              subtitle: updates.subtitle || undefined,
              avatarUrl: updates.avatarUrl,
            }
          : r
      )
    );
    toast('Info group berhasil diperbarui', 'success');
  };

  const handleCreateCustomGroup = (payload: {
    name: string;
    description: string;
    memberIds: string[];
  }) => {
    if (myCreatedGroupsCount >= MAX_CUSTOM_GROUPS_PER_USER) {
      toast(`Maksimal ${MAX_CUSTOM_GROUPS_PER_USER} group per orang`, 'error');
      return;
    }
    const newGroup: ChatRoom = {
      id: `group-custom-${Date.now()}`,
      kind: 'group_dev',
      isCustomGroup: true,
      createdBy: activeSender.id,
      name: payload.name,
      subtitle: payload.description || undefined,
      memberIds: payload.memberIds,
      starred: false,
      unreadCount: 0,
      lastTimestamp: 'Baru saja',
      messages: [],
    };
    setGroupRooms((prev) => [newGroup, ...prev]);
    setActiveTab('group_dev');
    setSelectedRoomId(newGroup.id);
    setMobileShowThread(true);
    setCreateGroupOpen(false);
    toast(`Group #${payload.name} berhasil dibuat`, 'success');
  };

  const handleMarkRead = (e: React.MouseEvent, room: ChatRoom) => {
    e.stopPropagation();
    updateRoom(room.id, room.kind, (r) => ({ ...r, unreadCount: 0 }));
  };

  const handleStartPersonalChat = (person: ChatParticipant) => {
    const existing = committedPersonalRooms.find((r) => r.participantId === person.id);
    if (existing) {
      setDraftPersonalRoom(null);
      setActiveTab('personal');
      setSelectedRoomId(existing.id);
      setMobileShowThread(true);
      setNewDmOpen(false);
      return;
    }
    // Open as a temporary draft — only committed to personalRooms list once >= 1 message is sent
    const draftRoom: ChatRoom = {
      id: `dm-${person.id}`,
      kind: 'personal',
      participantId: person.id,
      name: person.name,
      subtitle: `${person.role} · ${person.division}`,
      memberIds: [activeSender.id, person.id],
      starred: false,
      unreadCount: 0,
      lastTimestamp: 'Baru saja',
      messages: [],
    };
    setDraftPersonalRoom(draftRoom);
    setActiveTab('personal');
    setSelectedRoomId(draftRoom.id);
    setMobileShowThread(true);
    setNewDmOpen(false);
  };

  const handleLoadSamplePersonalChats = () => {
    setDraftPersonalRoom(null);
    setPersonalRooms(SAMPLE_PERSONAL_CHATS);
    setSelectedRoomId(SAMPLE_PERSONAL_CHATS[0].id);
    setMobileShowThread(true);
    toast('Contoh percakapan Personal Chat dimuat', 'info');
  };

  const handleResetPersonalToEmpty = () => {
    setDraftPersonalRoom(null);
    setPersonalRooms([]);
    setSelectedRoomId(null);
    setMobileShowThread(false);
    toast('Personal Chat dikembalikan ke tampilan default Empty State', 'info');
  };

  const handleSendMessage = (payload: {
    content: string;
    attachments: ChatAttachment[];
    linkedTasks: ChatLinkedTask[];
  }) => {
    if (!activeRoom) return;
    const nowTime = formatNowTime();
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderId: activeSender.id,
      senderName: activeSender.name,
      senderRole: activeSender.role,
      senderCategory: activeSender.category,
      content: payload.content,
      timestamp: nowTime,
      dateLabel: 'Hari ini',
      attachments: payload.attachments.length ? payload.attachments : undefined,
      linkedTasks: payload.linkedTasks.length ? payload.linkedTasks : undefined,
    };

    // Emit mention notification if message contains @mention
    const { targets } = extractMentionTargets(payload.content, CHAT_PARTICIPANTS, user?.name);
    if (targets.length > 0) {
      const roomLabel = activeRoom.kind === 'group_dev' ? `#${activeRoom.name}` : 'Personal Chat';
      emitAppNotification({
        kind: 'mention',
        mentionSource: 'chat',
        roomId: activeRoom.id,
        title: `${activeSender.name} menyebut ${targets.map((t) => `@${t}`).join(', ')} di ${roomLabel}`,
        subtitle: activeRoom.kind === 'group_dev' ? 'Group Chat' : 'Personal Chat',
        body: payload.content,
      });
    }

    // If sending the first message in a draft personal chat, commit it to personalRooms
    if (draftPersonalRoom && activeRoom.id === draftPersonalRoom.id) {
      const committed: ChatRoom = {
        ...draftPersonalRoom,
        lastTimestamp: nowTime,
        messages: [newMsg],
      };
      setPersonalRooms((prev) => [committed, ...prev.filter((r) => r.id !== committed.id)]);
      setDraftPersonalRoom(null);
      setSelectedRoomId(committed.id);
      return;
    }

    updateRoom(activeRoom.id, activeRoom.kind, (room) => ({
      ...room,
      lastTimestamp: nowTime,
      messages: [...room.messages, newMsg],
    }));
  };

  const handleTogglePinMessage = (messageId: string) => {
    if (!activeRoom) return;
    updateRoom(activeRoom.id, activeRoom.kind, (room) => ({
      ...room,
      messages: room.messages.map((m) => (m.id === messageId ? { ...m, pinned: !m.pinned } : m)),
    }));
  };

  const handleEditMessage = (messageId: string, nextContent: string) => {
    if (!activeRoom) return;
    updateRoom(activeRoom.id, activeRoom.kind, (room) => ({
      ...room,
      messages: room.messages.map((m) =>
        m.id === messageId ? { ...m, content: nextContent, edited: true } : m
      ),
    }));
  };

  const handleRequestDeleteMessage = (messageId: string) => {
    setConfirmDeleteMessageId(messageId);
  };

  const handleConfirmDeleteMessage = () => {
    if (!activeRoom || !confirmDeleteMessageId) return;
    const targetId = confirmDeleteMessageId;
    setConfirmDeleteMessageId(null);
    updateRoom(activeRoom.id, activeRoom.kind, (room) => ({
      ...room,
      messages: room.messages.map((m) =>
        m.id === targetId
          ? {
              ...m,
              deleted: true,
              deletedBy: activeSender.name,
              content: '',
              attachments: undefined,
              linkedTasks: undefined,
              pinned: false,
            }
          : m
      ),
    }));
    toast('Pesan dihapus', 'info');
  };

  const handleClickLinkedTask = (task: ChatLinkedTask) => {
    if (chatPov === 'stakeholder_business') {
      setReadOnlyTask(task);
      return;
    }
    openTaskInspector(task.id);
  };

  // Group messages by dateLabel for Slack-style date divider pills
  const groupedMessages = useMemo(() => {
    if (!activeRoom) return [];
    const q = chatSearchQuery.trim().toLowerCase();
    const filtered = q
      ? activeRoom.messages.filter(
          (m) =>
            m.content.toLowerCase().includes(q) ||
            m.senderName.toLowerCase().includes(q) ||
            m.linkedTasks?.some(
              (t) => t.task_code.toLowerCase().includes(q) || t.title.toLowerCase().includes(q)
            )
        )
      : activeRoom.messages;

    const groups: { dateLabel: string; items: ChatMessage[] }[] = [];
    for (const msg of filtered) {
      const last = groups[groups.length - 1];
      if (last && last.dateLabel === msg.dateLabel) {
        last.items.push(msg);
      } else {
        groups.push({ dateLabel: msg.dateLabel, items: [msg] });
      }
    }
    return groups;
  }, [activeRoom, chatSearchQuery]);

  // Aggregate Files, Links, and Linked Tasks for the "Files & Links" sub-tab
  const roomResources = useMemo(() => {
    if (!activeRoom) return { files: [], links: [], tasks: [] };
    const files: (ChatAttachment & { senderName: string; timestamp: string })[] = [];
    const links: { url: string; senderName: string; timestamp: string }[] = [];
    const linkedTasks: (ChatLinkedTask & { senderName: string; timestamp: string })[] = [];
    const seenUrls = new Set<string>();
    const seenTaskIds = new Set<number>();

    for (const m of activeRoom.messages) {
      if (m.attachments) {
        for (const att of m.attachments) {
          files.push({ ...att, senderName: m.senderName, timestamp: m.timestamp });
        }
      }
      for (const url of extractUrls(m.content)) {
        if (!seenUrls.has(url)) {
          seenUrls.add(url);
          links.push({ url, senderName: m.senderName, timestamp: m.timestamp });
        }
      }
      if (m.linkedTasks) {
        for (const t of m.linkedTasks) {
          if (!seenTaskIds.has(t.id)) {
            seenTaskIds.add(t.id);
            linkedTasks.push({ ...t, senderName: m.senderName, timestamp: m.timestamp });
          }
        }
      }
    }
    return { files, links, tasks: linkedTasks };
  }, [activeRoom]);

  const totalResourcesCount =
    roomResources.files.length + roomResources.links.length + roomResources.tasks.length;

  const pinnedMessages = useMemo(
    () => (activeRoom ? activeRoom.messages.filter((m) => m.pinned && !m.deleted) : []),
    [activeRoom]
  );

  const activePinnedMessage =
    pinnedMessages.length > 0 ? pinnedMessages[pinnedJumpIdx % pinnedMessages.length] : null;

  const handleJumpToPinned = () => {
    if (pinnedMessages.length === 0) return;
    const target = pinnedMessages[pinnedJumpIdx % pinnedMessages.length];
    setRoomSubTab('messages');
    setJumpedMessageId(target.id);
    if (pinnedMessages.length > 1) {
      setPinnedJumpIdx((i) => (i + 1) % pinnedMessages.length);
    }
    window.setTimeout(() => {
      const el = document.getElementById(`chat-msg-${target.id}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 40);
    window.setTimeout(() => {
      setJumpedMessageId((curr) => (curr === target.id ? null : curr));
    }, 1800);
  };

  const renderRoomBadge = (room: ChatRoom, size: 'sm' | 'md' | 'lg' = 'md') => {
    if (room.kind === 'personal') {
      const person = CHAT_PARTICIPANTS.find((p) => p.id === room.participantId);
      const status = person?.status || 'online';
      return (
        <div className="relative shrink-0">
          <Avatar name={room.name} src={person?.avatar} size={size === 'sm' ? 'xs' : 'sm'} />
          <span
            className={cn(
              'rounded-full ring-2 ring-[var(--bg-surface)] absolute -bottom-0.5 -right-0.5',
              size === 'sm' ? 'w-2 h-2' : 'w-2.5 h-2.5',
              STATUS_DOT[status]
            )}
          />
        </div>
      );
    }

    const sizeClass =
      size === 'sm'
        ? 'w-6 h-6 text-[10px] rounded-[7px]'
        : size === 'lg'
        ? 'w-16 h-16 text-[20px] rounded-[14px]'
        : 'w-8 h-8 text-[11px] rounded-[8px]';

    if (room.avatarUrl) {
      return (
        <img
          src={room.avatarUrl}
          alt={room.name}
          className={cn(sizeClass, 'object-cover shrink-0 border border-[var(--separator)]')}
        />
      );
    }

    if (room.isUiUxRoom) {
      return (
        <span
          className={cn(
            sizeClass,
            'font-bold tracking-tight text-white flex items-center justify-center shrink-0 bg-gradient-to-br from-[#AF52DE] to-[#FF2D55]'
          )}
        >
          UX
        </span>
      );
    }

    const idx = Math.max(0, products.findIndex((p) => p.id === room.productId));
    const color = CHAT_SPACE_COLORS[idx % CHAT_SPACE_COLORS.length];
    return (
      <span
        className={cn(
          sizeClass,
          'font-bold tracking-tight text-white flex items-center justify-center shrink-0'
        )}
        style={{ backgroundColor: color }}
      >
        {getChatProductShortCode(room.name)}
      </span>
    );
  };

  return (
    <SkeletonTransition
      loading={!initialized}
      skeleton={<ChatSkeleton />}
      className="flex-1 min-h-0 h-full w-full flex flex-col"
    >
    <div className="flex-1 min-h-0 h-full w-full flex overflow-hidden bg-[var(--bg-surface)]">
      {/* ── LEFT PANE: STICKY HEADER + INDEPENDENT SCROLLABLE ROOM LIST ──────── */}
      <aside
        className={cn(
          'w-full md:w-[330px] lg:w-[356px] shrink-0 min-h-0 border-r border-[var(--separator)] flex flex-col bg-[var(--bg-surface)]',
          mobileShowThread ? 'hidden md:flex' : 'flex'
        )}
      >
        {/* Sticky Left Header: 2 Tabs + Unreads Toggle + Search */}
        <div className="shrink-0 p-3 pb-2.5 border-b border-[var(--separator)] space-y-2.5 bg-[var(--bg-surface)] z-10">
          <div
            role="tablist"
            aria-label="Chat categories"
            className="relative grid grid-cols-2 p-0.5 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)]"
          >
            <div
              aria-hidden="true"
              className="absolute top-0.5 bottom-0.5 left-0.5 rounded-[8px] bg-[var(--bg-surface)] shadow-xs pointer-events-none transition-transform duration-250 ease-out"
              style={{
                width: 'calc((100% - 4px) / 2)',
                transform: `translateX(${activeTab === 'group_dev' ? 100 : 0}%)`,
              }}
            />
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'personal'}
              onClick={() => setActiveTab('personal')}
              className={cn(
                'relative z-10 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-[8px] text-[12.5px] font-medium transition-colors cursor-pointer',
                activeTab === 'personal'
                  ? 'text-[var(--label-primary)]'
                  : 'text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
              )}
            >
              <span className="truncate">Personal Chat</span>
              {personalUnreadTotal > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10.5px] font-semibold tabular-nums bg-[var(--sys-red)] text-white">
                  {personalUnreadTotal}
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'group_dev'}
              onClick={() => setActiveTab('group_dev')}
              className={cn(
                'relative z-10 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-[8px] text-[12.5px] font-medium transition-colors cursor-pointer',
                activeTab === 'group_dev'
                  ? 'text-[var(--label-primary)]'
                  : 'text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
              )}
            >
              <span className="truncate">Group Dev</span>
              {groupUnreadTotal > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10.5px] font-semibold tabular-nums bg-[var(--sys-blue)] text-white">
                  {groupUnreadTotal}
                </span>
              )}
            </button>
          </div>

          {/* Sub-header: Title + Slack-style Unreads Toggle + Compose Button */}
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h2 className="text-[14.5px] font-semibold font-display text-[var(--label-primary)] truncate">
              {activeTab === 'personal' ? 'Personal Chat' : 'Group Development'}
            </h2>

            <div className="flex items-center gap-2 shrink-0">
              <label className="inline-flex items-center gap-1.5 text-[12px] text-[var(--label-secondary)] cursor-pointer select-none">
                <span>Unreads</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={unreadsOnly}
                  onClick={() => setUnreadsOnly((v) => !v)}
                  className={cn(
                    'w-8 h-4.5 rounded-full transition-colors relative cursor-pointer',
                    unreadsOnly ? 'bg-[var(--sys-blue)]' : 'bg-[var(--bg-surface-tertiary)]'
                  )}
                >
                  <span
                    className={cn(
                      'block w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform absolute top-0.5',
                      unreadsOnly ? 'translate-x-4' : 'translate-x-0.5'
                    )}
                  />
                </button>
              </label>

              {activeTab === 'personal' ? (
                <button
                  type="button"
                  onClick={() => setNewDmOpen(true)}
                  title="Mulai Personal Chat baru"
                  aria-label="Mulai Personal Chat baru"
                  className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
                >
                  <SquarePen className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCreateGroupOpen(true)}
                  title={`Buat Group baru (${myCreatedGroupsCount}/${MAX_CUSTOM_GROUPS_PER_USER})`}
                  aria-label="Buat Group baru"
                  className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
                >
                  <SquarePen className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--label-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={listSearch}
              onChange={(e) => setListSearch(e.target.value)}
              placeholder={
                activeTab === 'personal' ? 'Cari personal chat…' : 'Cari room product…'
              }
              className="w-full h-8.5 pl-8.5 pr-7 rounded-[9px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12.5px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)]"
            />
            {listSearch && (
              <button
                type="button"
                onClick={() => setListSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--label-tertiary)] hover:text-[var(--label-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Conversation / Room List */}
        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[var(--separator)]/60">
          {activeTab === 'personal' && committedPersonalRooms.length === 0 ? (
            /* Left Pane Empty State for Personal Chat */
            <div className="px-5 py-10 text-center flex flex-col items-center">
              <div className="w-11 h-11 rounded-[12px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] flex items-center justify-center text-[var(--label-tertiary)] mb-3">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="text-[13.5px] font-semibold text-[var(--label-primary)]">
                Belum ada personal chat
              </div>
              <p className="text-[12px] text-[var(--label-secondary)] mt-1 leading-relaxed max-w-[240px]">
                Mulai percakapan 1-on-1 dengan Lead, tim dev, atau stakeholder bisnis.
              </p>
              <Button size="sm" className="mt-4 w-full" onClick={() => setNewDmOpen(true)}>
                <MessageSquarePlus className="w-4 h-4" /> Mulai Chat Baru
              </Button>
              <button
                type="button"
                onClick={handleLoadSamplePersonalChats}
                className="mt-2.5 text-[11.5px] font-medium text-[var(--sys-blue)] hover:underline cursor-pointer"
              >
                Muat contoh tampilan ada chat
              </button>
            </div>
          ) : displayedRooms.length === 0 ? (
            <div className="px-5 py-10 text-center text-[12.5px] text-[var(--label-tertiary)]">
              {unreadsOnly
                ? 'Semua percakapan sudah dibaca.'
                : 'Tidak ada room yang cocok dengan pencarian.'}
            </div>
          ) : (
            displayedRooms.map((room) => {
              const isSelected = activeRoom?.id === room.id;
              const isMoreOpen = openMoreMenuId === `row-${room.id}`;
              const lastMsg = room.messages[room.messages.length - 1];
              const previewText = lastMsg
                ? `${room.kind === 'group_dev' ? `${lastMsg.senderName.split(' ')[0]}: ` : ''}${
                    lastMsg.content || (lastMsg.attachments ? '📎 Lampiran file' : '📌 Menautkan task')
                  }`
                : 'Belum ada pesan — mulai obrolan sekarang';

              return (
                <div
                  key={room.id}
                  onClick={() => handleSelectRoom(room)}
                  className={cn(
                    'group relative px-3.5 py-2.5 flex items-start gap-2.5 cursor-pointer transition-colors',
                    isSelected ? 'bg-[var(--bg-active)]' : 'hover:bg-[var(--bg-hover)]'
                  )}
                >
                  {renderRoomBadge(room, 'md')}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={cn(
                            'text-[13.5px] truncate',
                            room.unreadCount > 0 || isSelected
                              ? 'font-semibold text-[var(--label-primary)]'
                              : 'font-medium text-[var(--label-primary)]'
                          )}
                        >
                          {room.name}
                        </span>
                        {room.starred && (
                          <Pin className="w-3 h-3 text-[var(--sys-orange)] shrink-0 fill-current" />
                        )}
                      </div>

                      {/* Timestamp normally; hidden on hover/menu-open and replaced by 3-dot More */}
                      <span
                        className={cn(
                          'text-[11px] text-[var(--label-tertiary)] shrink-0 tabular-nums',
                          isMoreOpen ? 'hidden' : 'group-hover:hidden'
                        )}
                      >
                        {room.lastTimestamp}
                      </span>

                      <div
                        data-chat-more-menu
                        onClick={(e) => e.stopPropagation()}
                        className={cn(
                          'items-center gap-0.5 shrink-0',
                          isMoreOpen ? 'flex z-20' : 'hidden group-hover:flex'
                        )}
                      >
                        {room.unreadCount > 0 && (
                          <button
                            type="button"
                            title="Tandai sudah dibaca"
                            onClick={(e) => handleMarkRead(e, room)}
                            className="p-0.5 rounded text-[var(--label-secondary)] hover:text-[var(--sys-blue)] hover:bg-[var(--bg-hover)] cursor-pointer"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <div className="relative">
                          <button
                            type="button"
                            title="Opsi chat"
                            aria-label="Opsi chat"
                            onClick={() => setOpenMoreMenuId(isMoreOpen ? null : `row-${room.id}`)}
                            className="p-0.5 rounded text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>

                          {isMoreOpen && (
                            <div className="absolute right-0 top-6 z-30 w-[168px] rounded-[10px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1">
                              <button
                                type="button"
                                onClick={() => handleTogglePinRoom(room)}
                                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] text-[12.5px] text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer text-left"
                              >
                                <Pin className="w-3.5 h-3.5 text-[var(--sys-orange)]" />
                                {room.starred ? 'Unpin chat' : 'Pin chat'}
                              </button>
                              {room.kind === 'personal' ? (
                                <button
                                  type="button"
                                  onClick={() => handleRequestDeletePersonalRoom(room)}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] text-[12.5px] text-[var(--sys-red)] hover:bg-[var(--sys-red)]/10 cursor-pointer text-left"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Delete chat
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMoreMenuId(null);
                                    setEditingDescRoom(room);
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] text-[12.5px] text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer text-left"
                                >
                                  <FileText className="w-3.5 h-3.5 text-[var(--sys-blue)]" />
                                  {room.subtitle?.trim() ? 'Edit deskripsi' : 'Tambah deskripsi'}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p
                        className={cn(
                          'text-[12px] truncate',
                          room.unreadCount > 0
                            ? 'text-[var(--label-primary)] font-medium'
                            : 'text-[var(--label-secondary)]'
                        )}
                      >
                        {previewText}
                      </p>
                      {room.unreadCount > 0 && (
                        <span className="px-1.5 min-w-[18px] h-[18px] rounded-full bg-[var(--sys-blue)] text-white text-[10.5px] font-semibold flex items-center justify-center shrink-0 tabular-nums">
                          {room.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer utility for V1 Personal Chat Empty <-> Active Review */}
        {activeTab === 'personal' && committedPersonalRooms.length > 0 && (
          <div className="shrink-0 px-3.5 py-2 border-t border-[var(--separator)] flex items-center justify-between text-[11.5px] text-[var(--label-tertiary)] bg-[var(--bg-surface-secondary)]/40">
            <span>{committedPersonalRooms.length} percakapan 1-on-1</span>
            <button
              type="button"
              onClick={handleResetPersonalToEmpty}
              className="inline-flex items-center gap-1 text-[var(--label-secondary)] hover:text-[var(--sys-blue)] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset empty
            </button>
          </div>
        )}
      </aside>

      {/* ── RIGHT PANE: STICKY HEADER + MESSAGES + DOCKED COMPOSER ───────────── */}
      <section
        className={cn(
          'flex-1 min-w-0 min-h-0 flex flex-col bg-[var(--bg-surface)]',
          !mobileShowThread ? 'hidden md:flex' : 'flex'
        )}
      >
        {!activeRoom ? (
          /* Hero Empty State (shown by default on Personal Chat before any chat exists) */
          <div className="flex-1 min-h-0 flex flex-col overflow-y-auto">
            <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="w-16 h-16 rounded-[20px] bg-[var(--sys-blue)]/10 border border-[var(--sys-blue)]/20 text-[var(--sys-blue)] flex items-center justify-center mb-5">
                <MessageSquarePlus className="w-8 h-8" />
              </div>
              <h2 className="text-[20px] font-semibold font-display text-[var(--label-primary)]">
                Belum ada percakapan personal
              </h2>
              <p className="text-[13.5px] text-[var(--label-secondary)] mt-2 max-w-[440px] leading-relaxed">
                Hubungi <strong>Division Lead</strong>, <strong>Tim Development</strong>, atau{' '}
                <strong>Stakeholder Bisnis</strong> secara langsung 1-on-1. Kamu juga bisa menautkan{' '}
                <code className="font-mono-code text-[12px] px-1.5 py-0.5 rounded bg-[var(--bg-surface-secondary)]">
                  #Kode-Task
                </code>{' '}
                agar diskusi tetap tersambung ke progress SDLC.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <Button onClick={() => setNewDmOpen(true)}>
                  <MessageSquarePlus className="w-4 h-4" /> Mulai Chat Baru
                </Button>
                <Button variant="secondary" onClick={handleLoadSamplePersonalChats}>
                  <Sparkles className="w-4 h-4" /> Lihat Contoh Tampilan Ada Chat
                </Button>
              </div>
            </div>
          </div>
        ) : (
          /* Active Conversation / Room View */
          <>
            {/* Sticky Room Header (Slack 2-row header: Title/Actions + Messages/Files sub-tabs) */}
            <header className="shrink-0 border-b border-[var(--separator)] bg-[var(--bg-surface)] z-10">
              <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    aria-label="Kembali ke daftar chat"
                    className="md:hidden p-1.5 -ml-1 rounded-lg text-[var(--label-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  {activeRoom.kind === 'group_dev' ? (
                    <button
                      type="button"
                      onClick={() => setGroupInfoOpen(true)}
                      title="Klik untuk lihat & edit info group"
                      className="flex items-center gap-2.5 min-w-0 text-left px-1.5 py-1 -mx-1.5 -my-1 rounded-[10px] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                    >
                      {renderRoomBadge(activeRoom, 'sm')}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h2 className="text-[15px] font-semibold font-display text-[var(--label-primary)] truncate">
                            # {activeRoom.name}
                          </h2>
                          {activeRoom.starred && (
                            <Pin className="w-3.5 h-3.5 text-[var(--sys-orange)] shrink-0 fill-current" />
                          )}
                        </div>
                        {activeRoom.subtitle && (
                          <div className="text-[11.5px] text-[var(--label-secondary)] truncate">
                            {renderGroupDescriptionWithLinks(activeRoom.subtitle)}
                          </div>
                        )}
                      </div>
                    </button>
                  ) : (
                    <>
                      {renderRoomBadge(activeRoom, 'sm')}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h2 className="text-[15px] font-semibold font-display text-[var(--label-primary)] truncate">
                            {activeRoom.name}
                          </h2>
                          {activeRoom.starred && (
                            <Pin className="w-3.5 h-3.5 text-[var(--sys-orange)] shrink-0 fill-current" />
                          )}
                        </div>
                        {activeRoom.subtitle && (
                          <p className="text-[11.5px] text-[var(--label-secondary)] truncate">
                            {activeRoom.subtitle}
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* Right Header Controls */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {activeRoom.kind === 'group_dev' && (
                    <button
                      type="button"
                      onClick={() => setMembersOpen(true)}
                      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[9px] bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-surface-tertiary)] border border-[var(--separator)] text-[12px] font-medium text-[var(--label-primary)] cursor-pointer transition-colors"
                    >
                      <Users className="w-3.5 h-3.5 text-[var(--label-secondary)]" />
                      <span className="tabular-nums">{activeRoom.memberIds.length}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    title="Cari pesan di room ini"
                    onClick={() => {
                      setChatSearchOpen((v) => !v);
                      setChatSearchQuery('');
                    }}
                    className={cn(
                      'w-8 h-8 rounded-[9px] flex items-center justify-center cursor-pointer transition-colors',
                      chatSearchOpen
                        ? 'bg-[var(--bg-active)] text-[var(--sys-blue)]'
                        : 'text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)]'
                    )}
                  >
                    <Search className="w-4 h-4" />
                  </button>

                  {/* 3-Dot More Popover (Pin chat / Delete chat) */}
                  <div data-chat-more-menu className="relative">
                    <button
                      type="button"
                      title="Opsi chat"
                      aria-label="Opsi chat"
                      onClick={() =>
                        setOpenMoreMenuId(openMoreMenuId === 'header' ? null : 'header')
                      }
                      className={cn(
                        'w-8 h-8 rounded-[9px] flex items-center justify-center cursor-pointer transition-colors',
                        openMoreMenuId === 'header'
                          ? 'bg-[var(--bg-active)] text-[var(--sys-blue)]'
                          : 'text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)]'
                      )}
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    {openMoreMenuId === 'header' && (
                      <div className="absolute right-0 top-9 z-30 w-[172px] rounded-[10px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1">
                        <button
                          type="button"
                          onClick={() => handleTogglePinRoom(activeRoom)}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] text-[12.5px] text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer text-left"
                        >
                          <Pin className="w-3.5 h-3.5 text-[var(--sys-orange)]" />
                          {activeRoom.starred ? 'Unpin chat' : 'Pin chat'}
                        </button>
                        {activeRoom.kind === 'personal' ? (
                          <button
                            type="button"
                            onClick={() => handleRequestDeletePersonalRoom(activeRoom)}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] text-[12.5px] text-[var(--sys-red)] hover:bg-[var(--sys-red)]/10 cursor-pointer text-left"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete chat
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMoreMenuId(null);
                              setEditingDescRoom(activeRoom);
                            }}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] text-[12.5px] text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer text-left"
                          >
                            <FileText className="w-3.5 h-3.5 text-[var(--sys-blue)]" />
                            {activeRoom.subtitle?.trim() ? 'Edit deskripsi' : 'Tambah deskripsi'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Slack-style Sub-Tabs: Messages | Files & Links */}
              <div className="px-4 flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setRoomSubTab('messages')}
                  className={cn(
                    'inline-flex items-center gap-1.5 py-2 text-[12.5px] font-medium border-b-2 transition-colors cursor-pointer',
                    roomSubTab === 'messages'
                      ? 'border-[var(--sys-blue)] text-[var(--label-primary)]'
                      : 'border-transparent text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
                  )}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Messages
                </button>
                <button
                  type="button"
                  onClick={() => setRoomSubTab('files')}
                  className={cn(
                    'inline-flex items-center gap-1.5 py-2 text-[12.5px] font-medium border-b-2 transition-colors cursor-pointer',
                    roomSubTab === 'files'
                      ? 'border-[var(--sys-blue)] text-[var(--label-primary)]'
                      : 'border-transparent text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
                  )}
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Files &amp; Links
                  {totalResourcesCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10.5px] font-semibold bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)] tabular-nums">
                      {totalResourcesCount}
                    </span>
                  )}
                </button>
              </div>

              {/* Pinned Message Banner (below Messages | Files & Links tabs) */}
              {activePinnedMessage && (
                <div
                  onClick={handleJumpToPinned}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleJumpToPinned();
                    }
                  }}
                  title="Klik untuk langsung menuju pesan yang di-pin"
                  className="px-4 py-2 border-t border-[var(--separator)] bg-[var(--sys-orange)]/[0.07] hover:bg-[var(--sys-orange)]/[0.12] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Pin className="w-3.5 h-3.5 text-[var(--sys-orange)] shrink-0 fill-current" />
                    <div className="min-w-0 flex items-center gap-1.5 text-[12.5px]">
                      <span className="font-semibold text-[var(--sys-orange)] shrink-0">
                        Pinned{pinnedMessages.length > 1 ? ` (${(pinnedJumpIdx % pinnedMessages.length) + 1}/${pinnedMessages.length})` : ''}:
                      </span>
                      <span className="font-medium text-[var(--label-primary)] shrink-0">
                        {activePinnedMessage.senderName}
                      </span>
                      <span className="text-[var(--label-secondary)] truncate">
                        {activePinnedMessage.content || '📎 Lampiran / Task'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    title="Lepas pin pesan ini"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTogglePinMessage(activePinnedMessage.id);
                    }}
                    className="p-1 rounded text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Inline Search Bar inside Active Room */}
              {chatSearchOpen && (
                <div className="px-4 py-2 border-t border-[var(--separator)] bg-[var(--bg-surface-secondary)]/50 flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-[var(--label-tertiary)] shrink-0" />
                  <input
                    type="text"
                    autoFocus
                    value={chatSearchQuery}
                    onChange={(e) => setChatSearchQuery(e.target.value)}
                    placeholder={`Cari pesan atau #task di ${activeRoom.name}…`}
                    className="flex-1 bg-transparent text-[12.5px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none"
                  />
                  {chatSearchQuery && (
                    <span className="text-[11px] text-[var(--label-tertiary)]">
                      {groupedMessages.reduce((s, g) => s + g.items.length, 0)} hasil
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setChatSearchOpen(false);
                      setChatSearchQuery('');
                    }}
                    className="p-1 rounded text-[var(--label-tertiary)] hover:text-[var(--label-primary)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </header>

            {/* Sub-tab Content */}
            {roomSubTab === 'messages' ? (
              <>
                {/* Message Timeline (Independent Scroll Container) */}
                <div ref={messagesContainerRef} className="flex-1 min-h-0 overflow-y-auto py-3">
                  {groupedMessages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center px-6 text-center">
                      <div className="mb-3">{renderRoomBadge(activeRoom, 'md')}</div>
                      <h3 className="text-[15px] font-semibold text-[var(--label-primary)]">
                        {chatSearchQuery
                          ? `Tidak ada pesan yang cocok dengan "${chatSearchQuery}"`
                          : `Mulai percakapan di ${activeRoom.name}`}
                      </h3>
                      {!chatSearchQuery && (
                        <p className="text-[12.5px] text-[var(--label-secondary)] mt-1 max-w-[360px]">
                          Ketik pesan di bawah, gunakan <code className="font-mono-code">@</code> untuk mention atau{' '}
                          <code className="font-mono-code">#</code> untuk menautkan task SDLC.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {groupedMessages.map((group) => (
                        <div key={group.dateLabel}>
                          {/* Centered Slack-style Date Divider Pill */}
                          <div className="relative flex items-center justify-center my-3 px-4">
                            <div className="absolute inset-x-4 h-px bg-[var(--separator)]" />
                            <span className="relative px-3 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--separator)] text-[11.5px] font-semibold text-[var(--label-secondary)] shadow-2xs">
                              {group.dateLabel}
                            </span>
                          </div>

                          <div className="space-y-0.5">
                            {group.items.map((msg) => (
                              <ChatMessageItem
                                key={msg.id}
                                message={msg}
                                isOwn={msg.senderId === activeSender.id}
                                isGroupRoom={activeRoom.kind === 'group_dev'}
                                senderParticipant={CHAT_PARTICIPANTS.find(
                                  (p) => p.id === msg.senderId
                                )}
                                isStakeholderReadOnly={chatPov === 'stakeholder_business'}
                                highlightQuery={chatSearchQuery}
                                isJumpHighlighted={jumpedMessageId === msg.id}
                                onClickTask={handleClickLinkedTask}
                                onStartPersonalChat={handleStartPersonalChat}
                                onTogglePin={handleTogglePinMessage}
                                onEdit={handleEditMessage}
                                onDelete={handleRequestDeleteMessage}
                                onPreviewImage={(url, name) => setPreviewImage({ url, name })}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Rich Slack-style Composer (Always Docked at Bottom for both Personal & Group Dev) */}
                <ChatComposer
                  placeholder={
                    activeRoom.kind === 'group_dev'
                      ? `Message #${activeRoom.name} — ketik @ untuk mention atau # untuk tautkan task`
                      : `Message ${activeRoom.name}`
                  }
                  participants={CHAT_PARTICIPANTS}
                  tasks={tasks}
                  activeProductId={activeRoom.productId}
                  onSend={handleSendMessage}
                />
              </>
            ) : (
              /* Files & Links Sub-tab */
              <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-6">
                {totalResourcesCount === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-12">
                    <div className="w-12 h-12 rounded-[14px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] flex items-center justify-center text-[var(--label-tertiary)] mb-3">
                      <FolderOpen className="w-6 h-6" />
                    </div>
                    <div className="text-[14px] font-semibold text-[var(--label-primary)]">
                      Belum ada file, link, atau task tertaut
                    </div>
                    <p className="text-[12.5px] text-[var(--label-secondary)] mt-1 max-w-[340px]">
                      Semua file, URL, dan kartu <code className="font-mono-code">#Kode-Task</code> yang dikirim di room ini akan otomatis terkumpul di sini.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Linked Tasks Section */}
                    {roomResources.tasks.length > 0 && (
                      <section className="space-y-2.5">
                        <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                          <Hash className="w-3.5 h-3.5" /> Linked SDLC Tasks ({roomResources.tasks.length})
                        </div>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                          {roomResources.tasks.map((task) => (
                            <button
                              key={task.id}
                              type="button"
                              onClick={() => handleClickLinkedTask(task)}
                              className="p-3 rounded-[12px] bg-[var(--bg-surface-secondary)]/70 hover:bg-[var(--bg-active)] border border-[var(--separator)] hover:border-[var(--sys-blue)]/40 text-left flex items-center justify-between gap-3 cursor-pointer transition-colors"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono-code text-[11.5px] font-semibold text-[var(--sys-blue)]">
                                    #{task.task_code}
                                  </span>
                                  <span className="text-[11px] text-[var(--label-tertiary)]">
                                    · Dibagikan {task.senderName} ({task.timestamp})
                                  </span>
                                </div>
                                <div className="text-[13px] font-medium text-[var(--label-primary)] truncate mt-0.5">
                                  {task.title}
                                </div>
                              </div>
                              <StatusPill status={task.status} size="xs" />
                            </button>
                          ))}
                        </div>
                      </section>
                    )}

                    {/* Files & Media Section */}
                    {roomResources.files.length > 0 && (
                      <section className="space-y-2.5">
                        <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                          <FileText className="w-3.5 h-3.5" /> Files &amp; Media ({roomResources.files.length})
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {roomResources.files.map((file) => (
                            <div
                              key={file.id}
                              className="p-3 rounded-[12px] bg-[var(--bg-surface-secondary)]/70 border border-[var(--separator)] flex items-center gap-3"
                            >
                              {file.type === 'image' ? (
                                <button
                                  type="button"
                                  onClick={() => setPreviewImage({ url: file.url, name: file.name })}
                                  className="shrink-0 cursor-pointer"
                                >
                                  <img
                                    src={file.url}
                                    alt={file.name}
                                    className="w-11 h-11 rounded-[8px] object-cover border border-[var(--separator)]"
                                  />
                                </button>
                              ) : (
                                <div className="w-10 h-10 rounded-[9px] bg-[var(--sys-blue)]/12 text-[var(--sys-blue)] flex items-center justify-center shrink-0">
                                  <FileText className="w-5 h-5" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <a
                                  href={file.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[12.5px] font-medium text-[var(--label-primary)] hover:text-[var(--sys-blue)] truncate block"
                                >
                                  {file.name}
                                </a>
                                <div className="text-[11px] text-[var(--label-tertiary)] truncate">
                                  {file.sizeLabel} · {file.senderName}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {/* Shared Links Section */}
                    {roomResources.links.length > 0 && (
                      <section className="space-y-2.5">
                        <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                          <Link2 className="w-3.5 h-3.5" /> Shared Links ({roomResources.links.length})
                        </div>
                        <div className="space-y-2">
                          {roomResources.links.map((item) => (
                            <a
                              key={item.url}
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center justify-between gap-3 p-3 rounded-[11px] bg-[var(--bg-surface-secondary)]/70 hover:bg-[var(--bg-hover)] border border-[var(--separator)] transition-colors"
                            >
                              <div className="min-w-0">
                                <div className="text-[13px] font-medium text-[var(--sys-blue)] truncate">
                                  {item.url}
                                </div>
                                <div className="text-[11px] text-[var(--label-tertiary)]">
                                  Dibagikan oleh {item.senderName} · {item.timestamp}
                                </div>
                              </div>
                              <ExternalLink className="w-4 h-4 text-[var(--label-tertiary)] shrink-0" />
                            </a>
                          ))}
                        </div>
                      </section>
                    )}
                  </>
                )}
              </div>
            )}
          </>
        )}
      </section>

      {/* ── MODALS ───────────────────────────────────────────────────────────── */}
      <NewPersonalChatModal
        open={newDmOpen}
        participants={CHAT_PARTICIPANTS}
        activeUserId={activeSender.id}
        existingPersonalParticipantIds={committedPersonalRooms
          .map((r) => r.participantId)
          .filter((id): id is string => Boolean(id))}
        onClose={() => setNewDmOpen(false)}
        onSelectParticipant={handleStartPersonalChat}
      />

      <CreateGroupModal
        open={createGroupOpen}
        participants={CHAT_PARTICIPANTS}
        activeUserId={activeSender.id}
        createdCount={myCreatedGroupsCount}
        onClose={() => setCreateGroupOpen(false)}
        onCreate={handleCreateCustomGroup}
      />

      <DeleteChatConfirmModal
        room={confirmDeleteRoom}
        onClose={() => setConfirmDeleteRoom(null)}
        onConfirm={handleConfirmDeletePersonalRoom}
      />

      <DeleteMessageConfirmModal
        open={Boolean(confirmDeleteMessageId)}
        onClose={() => setConfirmDeleteMessageId(null)}
        onConfirm={handleConfirmDeleteMessage}
      />

      <EditGroupDescriptionModal
        room={editingDescRoom}
        onClose={() => setEditingDescRoom(null)}
        onSave={handleSaveGroupDescription}
      />

      <GroupInfoCardModal
        room={groupInfoOpen && activeRoom?.kind === 'group_dev' ? activeRoom : null}
        fallbackBadge={
          activeRoom?.kind === 'group_dev'
            ? renderRoomBadge({ ...activeRoom, avatarUrl: undefined }, 'lg')
            : null
        }
        onClose={() => setGroupInfoOpen(false)}
        onSave={handleSaveGroupInfo}
      />

      <RoomMembersModal
        open={membersOpen}
        room={activeRoom?.kind === 'group_dev' ? activeRoom : null}
        participants={CHAT_PARTICIPANTS}
        activeUserId={activeSender.id}
        onClose={() => setMembersOpen(false)}
        onStartPersonalChat={handleStartPersonalChat}
      />

      <ReadOnlyTaskPreviewModal task={readOnlyTask} onClose={() => setReadOnlyTask(null)} />

      {/* Fullscreen Lightbox Image Preview */}
      {previewImage &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 backdrop-blur-xs p-6"
            onClick={() => setPreviewImage(null)}
          >
            <div className="relative max-w-[92vw] max-h-[88vh]" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                aria-label="Tutup preview"
                className="absolute -top-10 right-0 p-2 rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={previewImage.url}
                alt={previewImage.name}
                className="max-w-full max-h-[82vh] rounded-[12px] shadow-2xl object-contain"
              />
              <div className="mt-2 text-center text-[12.5px] text-white/85">{previewImage.name}</div>
            </div>
          </div>,
          document.body
        )}
    </div>
    </SkeletonTransition>
  );
}

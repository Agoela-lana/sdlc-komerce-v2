import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Camera,
  Check,
  Eye,
  FileText,
  Link2,
  MessageSquarePlus,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  MAX_CUSTOM_GROUPS_PER_USER,
  MAX_GROUP_DESCRIPTION_LENGTH,
  type ChatLinkedTask,
  type ChatParticipant,
  type ChatRoom,
} from '../../lib/chatData';
import { Avatar, Button, StatusPill } from '../ui/Primitives';
import { cn } from '../../lib/utils';

const STATUS_DOT: Record<ChatParticipant['status'], string> = {
  online: 'bg-[var(--sys-green)]',
  away: 'bg-[var(--sys-orange)]',
  offline: 'bg-[var(--label-quaternary)]',
};

// ── 1. New 1-on-1 Personal Chat Picker Modal ─────────────────────────────────
export function NewPersonalChatModal({
  open,
  participants,
  activeUserId,
  existingPersonalParticipantIds,
  onClose,
  onSelectParticipant,
}: {
  open: boolean;
  participants: ChatParticipant[];
  activeUserId: string;
  existingPersonalParticipantIds: string[];
  onClose: () => void;
  onSelectParticipant: (person: ChatParticipant) => void;
}) {
  const [query, setQuery] = useState('');

  if (!open) return null;

  const filtered = participants.filter((p) => {
    if (p.id === activeUserId) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.role.toLowerCase().includes(q) ||
      p.division.toLowerCase().includes(q)
    );
  });

  const groups: { title: string; items: ChatParticipant[] }[] = [
    { title: 'Division Leads (6)', items: filtered.filter((p) => p.category === 'lead') },
    { title: 'Stakeholder Bisnis Produk', items: filtered.filter((p) => p.category === 'stakeholder') },
    { title: 'Tim Development & Product', items: filtered.filter((p) => p.category === 'staff') },
  ].filter((g) => g.items.length > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] rounded-[16px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-[var(--separator)] flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-semibold font-display text-[var(--label-primary)]">
              Mulai Personal Chat (1-on-1)
            </h3>
            <p className="text-[12px] text-[var(--label-secondary)]">
              Pilih 1 member atau stakeholder bisnis untuk memulai percakapan langsung.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-[var(--separator)]">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--label-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, role, atau divisi stakeholder…"
              className="w-full h-9 pl-9 pr-3 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)]"
            />
          </div>
        </div>

        <div className="overflow-y-auto p-2 space-y-3">
          {groups.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[var(--label-tertiary)]">
              Tidak ada stakeholder yang cocok dengan &ldquo;{query}&rdquo;.
            </div>
          ) : (
            groups.map((group) => (
              <div key={group.title}>
                <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                  {group.title}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((person) => {
                    const hasChat = existingPersonalParticipantIds.includes(person.id);
                    return (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => {
                          onSelectParticipant(person);
                          setQuery('');
                        }}
                        className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-[10px] hover:bg-[var(--bg-hover)] transition-colors text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative shrink-0">
                            <Avatar name={person.name} src={person.avatar} size="sm" />
                            <span
                              className={cn(
                                'w-2.5 h-2.5 rounded-full ring-2 ring-[var(--bg-surface)] absolute -bottom-0.5 -right-0.5',
                                STATUS_DOT[person.status]
                              )}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-medium text-[var(--label-primary)] truncate">
                              {person.name}
                            </div>
                            <div className="text-[11.5px] text-[var(--label-secondary)] truncate">
                              {person.role} · {person.division}
                            </div>
                          </div>
                        </div>
                        <span className="text-[11.5px] font-medium text-[var(--sys-blue)] shrink-0">
                          {hasChat ? 'Buka chat' : 'Chat'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ── 2. Group Development Room Members Modal ──────────────────────────────────
export function RoomMembersModal({
  open,
  room,
  participants,
  activeUserId,
  onClose,
  onStartPersonalChat,
}: {
  open: boolean;
  room: ChatRoom | null;
  participants: ChatParticipant[];
  activeUserId: string;
  onClose: () => void;
  onStartPersonalChat: (person: ChatParticipant) => void;
}) {
  if (!open || !room) return null;

  const members = participants.filter((p) => room.memberIds.includes(p.id));
  const leads = members.filter((m) => m.category === 'lead');
  const stakeholders = members.filter((m) => m.category === 'stakeholder');
  const staff = members.filter((m) => m.category === 'staff');

  const sections = [
    {
      title: 'Division Leads · Auto-joined',
      badge: 'Auto',
      items: leads,
    },
    {
      title: 'Stakeholder Bisnis Produk',
      items: stakeholders,
    },
    {
      title: 'Tim Development & Product',
      items: staff,
    },
  ].filter((s) => s.items.length > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] rounded-[16px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-[var(--separator)] flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-[9px] bg-[var(--sys-blue)]/12 text-[var(--sys-blue)] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[14.5px] font-semibold font-display text-[var(--label-primary)] truncate">
                Anggota Room #{room.name}
              </h3>
              <p className="text-[12px] text-[var(--label-secondary)]">
                {members.length} anggota · Semua Lead otomatis tergabung
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-3 space-y-4">
          {sections.map((section) => (
            <div key={section.title}>
              <div className="flex items-center justify-between px-2 mb-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                  {section.title} ({section.items.length})
                </span>
                {section.badge && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-[var(--sys-indigo)]/12 text-[var(--sys-indigo)] text-[10px] font-semibold">
                    <ShieldCheck className="w-3 h-3" /> {section.badge}
                  </span>
                )}
              </div>
              <div className="space-y-0.5">
                {section.items.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-[10px] hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative shrink-0">
                        <Avatar name={member.name} src={member.avatar} size="sm" />
                        <span
                          className={cn(
                            'w-2.5 h-2.5 rounded-full ring-2 ring-[var(--bg-surface)] absolute -bottom-0.5 -right-0.5',
                            STATUS_DOT[member.status]
                          )}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[var(--label-primary)] truncate">
                          {member.name}
                          {member.id === activeUserId && (
                            <span className="ml-1.5 text-[11px] text-[var(--label-tertiary)]">(Kamu)</span>
                          )}
                        </div>
                        <div className="text-[11.5px] text-[var(--label-secondary)] truncate">
                          {member.role} · {member.division}
                        </div>
                      </div>
                    </div>
                    {member.id !== activeUserId && (
                      <button
                        type="button"
                        onClick={() => {
                          onStartPersonalChat(member);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-[7px] text-[11.5px] font-medium text-[var(--sys-blue)] hover:bg-[var(--sys-blue)]/10 cursor-pointer shrink-0"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5" /> DM
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── 3. Read-Only Task Preview Modal (for Business Stakeholder POV) ───────────
export function ReadOnlyTaskPreviewModal({
  task,
  onClose,
}: {
  task: ChatLinkedTask | null;
  onClose: () => void;
}) {
  if (!task) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] rounded-[16px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-[var(--separator)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-mono-code text-[12px] font-semibold text-[var(--sys-blue)]">
              #{task.task_code}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--sys-orange)]/15 text-[var(--sys-orange)] text-[11px] font-semibold">
              <Eye className="w-3 h-3" /> Stakeholder Read-Only
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <div className="text-[11.5px] font-medium text-[var(--label-tertiary)]">
              {task.product_name || 'Product Task'}
            </div>
            <h3 className="text-[15px] font-semibold text-[var(--label-primary)] mt-0.5 leading-snug">
              {task.title}
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3 p-3 rounded-[11px] bg-[var(--bg-surface-secondary)]/70 border border-[var(--separator)]">
            <div>
              <div className="text-[11px] text-[var(--label-tertiary)] mb-1">Status Terkini</div>
              <StatusPill status={task.status} size="sm" />
            </div>
            <div>
              <div className="text-[11px] text-[var(--label-tertiary)] mb-1">Prioritas</div>
              <span className="text-[12.5px] font-medium capitalize text-[var(--label-primary)]">
                {task.priority || 'Normal'}
              </span>
            </div>
          </div>

          <p className="text-[12px] text-[var(--label-secondary)] leading-relaxed">
            Sebagai <strong>Stakeholder Bisnis</strong>, kamu dapat memantau status dan progres task secara real-time. Untuk perubahan jadwal sprint atau revisi teknis, silakan koordinasikan langsung dengan PM/Lead di room chat ini.
          </p>

          <div className="flex justify-end">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Tutup
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── 4. Delete Personal Chat Confirmation Modal ───────────────────────────────
export function DeleteChatConfirmModal({
  room,
  onClose,
  onConfirm,
}: {
  room: ChatRoom | null;
  onClose: () => void;
  onConfirm: (room: ChatRoom) => void;
}) {
  if (!room) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[400px] rounded-[16px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-[11px] bg-[var(--sys-red)]/12 text-[var(--sys-red)] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[15px] font-semibold font-display text-[var(--label-primary)]">
                Hapus percakapan ini?
              </h3>
              <p className="text-[12.5px] text-[var(--label-secondary)] mt-1 leading-relaxed">
                Seluruh riwayat personal chat dengan <strong>{room.name}</strong> akan dihapus dari daftar chat kamu.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Batal
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => onConfirm(room)}
            >
              Hapus Chat
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── 4b. Delete Single Message Confirmation Modal ─────────────────────────────
export function DeleteMessageConfirmModal({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setClosing(false);
      return;
    }
    if (rendered) {
      setClosing(true);
      const t = window.setTimeout(() => {
        setRendered(false);
        setClosing(false);
      }, 275);
      return () => window.clearTimeout(t);
    }
  }, [open, rendered]);

  if (!rendered) return null;

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-[80] flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4',
        closing ? 'animate-backdrop-fade-out pointer-events-none' : 'animate-backdrop-fade'
      )}
      onClick={onClose}
    >
      <div
        className={cn(
          'w-full max-w-[390px] rounded-[16px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl overflow-hidden',
          closing ? 'animate-popup-bounce-out' : 'animate-popup-bounce'
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-[11px] bg-[var(--sys-red)]/12 text-[var(--sys-red)] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[15px] font-semibold font-display text-[var(--label-primary)]">
                Hapus pesan ini?
              </h3>
              <p className="text-[12.5px] text-[var(--label-secondary)] mt-1 leading-relaxed">
                Pesan yang dihapus akan digantikan dengan keterangan bahwa pesan telah dihapus di room chat.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Batal
            </Button>
            <Button variant="destructive" size="sm" onClick={onConfirm}>
              Hapus Pesan
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ── 5. Add / Edit Group Description Modal ────────────────────────────────────
export function EditGroupDescriptionModal({
  room,
  onClose,
  onSave,
}: {
  room: ChatRoom | null;
  onClose: () => void;
  onSave: (roomId: string, description: string) => void;
}) {
  const [value, setValue] = useState(room?.subtitle || '');

  useEffect(() => {
    setValue(room?.subtitle || '');
  }, [room]);

  if (!room) return null;

  const hasExisting = Boolean(room.subtitle?.trim());

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] rounded-[16px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-[var(--separator)] flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-[var(--sys-blue)] shrink-0" />
            <h3 className="text-[14.5px] font-semibold font-display text-[var(--label-primary)] truncate">
              {hasExisting ? 'Edit Deskripsi Group' : 'Tambah Deskripsi Group'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave(room.id, value.trim());
          }}
          className="p-4 space-y-3.5"
        >
          <div>
            <label className="block text-[12px] font-medium text-[var(--label-secondary)] mb-1.5">
              Deskripsi untuk <strong className="text-[var(--label-primary)]">#{room.name}</strong>
            </label>
            <textarea
              rows={3}
              autoFocus
              maxLength={MAX_GROUP_DESCRIPTION_LENGTH}
              value={value}
              onChange={(e) => setValue(e.target.value.slice(0, MAX_GROUP_DESCRIPTION_LENGTH))}
              placeholder="Contoh: Koordinasi sprint, revisi, dan rilis (bisa masukkan link https://…)…"
              className="w-full rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] px-3 py-2 text-[13px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)] resize-none"
            />
            <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--label-tertiary)]">
              <span>URL otomatis tampil sebagai chip label (maks. 15 karakter).</span>
              <span className="tabular-nums">
                {value.length} / {MAX_GROUP_DESCRIPTION_LENGTH}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" size="sm">
              Simpan Deskripsi
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── 6. Create Group Modal (Anyone can create, max 5 per user) ────────────────
export function CreateGroupModal({
  open,
  participants,
  activeUserId,
  createdCount,
  onClose,
  onCreate,
}: {
  open: boolean;
  participants: ChatParticipant[];
  activeUserId: string;
  createdCount: number;
  onClose: () => void;
  onCreate: (payload: { name: string; description: string; memberIds: string[] }) => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [memberQuery, setMemberQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      setName('');
      setDescription('');
      setMemberQuery('');
      setSelectedIds([]);
    }
  }, [open]);

  if (!open) return null;

  const reachedLimit = createdCount >= MAX_CUSTOM_GROUPS_PER_USER;

  const filteredParticipants = participants.filter((p) => {
    if (p.id === activeUserId) return false;
    const q = memberQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.role.toLowerCase().includes(q) ||
      p.division.toLowerCase().includes(q)
    );
  });

  const toggleMember = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (reachedLimit || !name.trim()) return;
    const memberIds = Array.from(new Set([activeUserId, ...selectedIds]));
    onCreate({
      name: name.trim(),
      description: description.trim(),
      memberIds,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] rounded-[16px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-[var(--separator)] flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-semibold font-display text-[var(--label-primary)]">
              Buat Group Chat Baru
            </h3>
            <p className="text-[12px] text-[var(--label-secondary)]">
              Kuota group kamu:{' '}
              <span
                className={cn(
                  'font-semibold tabular-nums',
                  reachedLimit ? 'text-[var(--sys-red)]' : 'text-[var(--sys-blue)]'
                )}
              >
                {createdCount} / {MAX_CUSTOM_GROUPS_PER_USER}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="p-4 space-y-3.5 overflow-y-auto flex-1">
            {reachedLimit && (
              <div className="p-3 rounded-[10px] bg-[var(--sys-red)]/10 border border-[var(--sys-red)]/25 text-[12px] text-[var(--sys-red)]">
                Kamu sudah mencapai batas maksimal <strong>{MAX_CUSTOM_GROUPS_PER_USER} group</strong> yang bisa dibuat per orang.
              </div>
            )}

            <div>
              <label className="block text-[12px] font-medium text-[var(--label-secondary)] mb-1">
                Nama Group <span className="text-[var(--sys-red)]">*</span>
              </label>
              <input
                type="text"
                autoFocus
                disabled={reachedLimit}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Squad Payment Q4"
                className="w-full h-9 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)] disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--label-secondary)] mb-1">
                Deskripsi Group <span className="text-[var(--label-tertiary)]">(opsional)</span>
              </label>
              <textarea
                rows={2}
                disabled={reachedLimit}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tulis tujuan atau topik diskusi group ini…"
                className="w-full px-3 py-2 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)] resize-none disabled:opacity-60"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[12px] font-medium text-[var(--label-secondary)]">
                  Undang Anggota ({selectedIds.length} dipilih)
                </label>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--label-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  disabled={reachedLimit}
                  value={memberQuery}
                  onChange={(e) => setMemberQuery(e.target.value)}
                  placeholder="Cari nama atau role…"
                  className="w-full h-8.5 pl-8.5 pr-3 rounded-[9px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12.5px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)] disabled:opacity-60"
                />
              </div>

              <div className="max-h-[180px] overflow-y-auto rounded-[10px] border border-[var(--separator)] divide-y divide-[var(--separator)]/60">
                {filteredParticipants.map((person) => {
                  const checked = selectedIds.includes(person.id);
                  return (
                    <button
                      key={person.id}
                      type="button"
                      disabled={reachedLimit}
                      onClick={() => toggleMember(person.id)}
                      className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 hover:bg-[var(--bg-hover)] text-left cursor-pointer disabled:opacity-60"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar name={person.name} src={person.avatar} size="xs" />
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-medium text-[var(--label-primary)] truncate">
                            {person.name}
                          </div>
                          <div className="text-[11px] text-[var(--label-tertiary)] truncate">
                            {person.role} · {person.division}
                          </div>
                        </div>
                      </div>
                      <span
                        className={cn(
                          'w-4.5 h-4.5 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors',
                          checked
                            ? 'bg-[var(--sys-blue)] border-[var(--sys-blue)] text-white'
                            : 'border-[var(--separator-strong)]'
                        )}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="px-4 py-3 border-t border-[var(--separator)] flex items-center justify-end gap-2 shrink-0 bg-[var(--bg-surface)]">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" size="sm" disabled={reachedLimit || !name.trim()}>
              Buat Group
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Helper: Render Group Description with 15-char Blue Link Chips ────────────
function formatLinkChipLabel(url: string): string {
  try {
    const parsed = new URL(url);
    const cleanHost = parsed.hostname.replace(/^www\./, '');
    const pathPart = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '';
    const raw = `${cleanHost}${pathPart}`;
    return raw.length > 15 ? `${raw.slice(0, 15)}…` : raw;
  } catch {
    const clean = url.replace(/^https?:\/\//, '');
    return clean.length > 15 ? `${clean.slice(0, 15)}…` : clean;
  }
}

export function renderGroupDescriptionWithLinks(text: string): React.ReactNode {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((part, idx) => {
    if (/^https?:\/\//.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noreferrer"
          title={part}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 rounded-[6px] bg-[var(--sys-blue)]/12 text-[var(--sys-blue)] hover:bg-[var(--sys-blue)]/20 text-[12px] font-medium align-baseline transition-colors"
        >
          <Link2 className="w-3 h-3 shrink-0" />
          <span>{formatLinkChipLabel(part)}</span>
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

// ── 7. Group Info Card Modal (Photo, Name, Description — All Editable) ───────
export function GroupInfoCardModal({
  room,
  fallbackBadge,
  onClose,
  onSave,
}: {
  room: ChatRoom | null;
  fallbackBadge: React.ReactNode;
  onClose: () => void;
  onSave: (
    roomId: string,
    updates: { name: string; subtitle: string; avatarUrl?: string }
  ) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (room) {
      setName(room.name);
      setSubtitle(room.subtitle || '');
      setAvatarUrl(room.avatarUrl);
      setEditing(false);
    }
  }, [room]);

  if (!room) return null;

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(room.id, {
      name: name.trim(),
      subtitle: subtitle.trim().slice(0, MAX_GROUP_DESCRIPTION_LENGTH),
      avatarUrl,
    });
    setEditing(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[480px] rounded-[16px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-[var(--separator)] flex items-center justify-between">
          <h3 className="text-[15px] font-semibold font-display text-[var(--label-primary)]">
            Info Group
          </h3>
          <div className="flex items-center gap-1">
            {!editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1.5 h-7.5 px-2.5 rounded-[8px] text-[12px] font-medium text-[var(--sys-blue)] hover:bg-[var(--sys-blue)]/10 cursor-pointer transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="p-1.5 rounded-lg text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {/* Group Profile Photo + Name */}
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={name || room.name}
                  className="w-16 h-16 rounded-[14px] object-cover border border-[var(--separator)]"
                />
              ) : (
                <div className="w-16 h-16 rounded-[14px] overflow-hidden flex items-center justify-center scale-100">
                  {fallbackBadge}
                </div>
              )}

              {editing && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    title="Ganti foto group"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[var(--sys-blue)] text-white shadow-md flex items-center justify-center hover:bg-[var(--sys-blue-hover)] cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>

            <div className="min-w-0 flex-1">
              {editing ? (
                <div className="space-y-1.5">
                  <label className="block text-[11.5px] font-medium text-[var(--label-secondary)]">
                    Nama Group
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nama group…"
                    className="w-full h-9 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13.5px] font-medium text-[var(--label-primary)] focus:outline-none focus:border-[var(--sys-blue)]"
                  />
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl(undefined)}
                      className="inline-flex items-center gap-1 text-[11.5px] text-[var(--sys-red)] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Hapus foto profil
                    </button>
                  )}
                </div>
              ) : (
                <div>
                  <h4 className="text-[17px] font-semibold font-display text-[var(--label-primary)] truncate">
                    # {room.name}
                  </h4>
                  <p className="text-[12px] text-[var(--label-tertiary)] mt-0.5">
                    {room.memberIds.length} anggota
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Group Description */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[12px] font-semibold text-[var(--label-secondary)]">
                Deskripsi Group
              </label>
              {editing && (
                <span
                  className={cn(
                    'text-[11px] tabular-nums',
                    subtitle.length >= MAX_GROUP_DESCRIPTION_LENGTH
                      ? 'text-[var(--sys-red)] font-semibold'
                      : 'text-[var(--label-tertiary)]'
                  )}
                >
                  {subtitle.length} / {MAX_GROUP_DESCRIPTION_LENGTH}
                </span>
              )}
            </div>

            {editing ? (
              <div className="space-y-1.5">
                <textarea
                  rows={4}
                  maxLength={MAX_GROUP_DESCRIPTION_LENGTH}
                  value={subtitle}
                  onChange={(e) =>
                    setSubtitle(e.target.value.slice(0, MAX_GROUP_DESCRIPTION_LENGTH))
                  }
                  placeholder="Tulis deskripsi group… kamu juga bisa memasukkan link (https://…)"
                  className="w-full rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] px-3 py-2 text-[13px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)] resize-none leading-relaxed"
                />
                <p className="text-[11px] text-[var(--label-tertiary)]">
                  Link di dalam deskripsi otomatis diubah menjadi label chip biru (maks. 15 karakter).
                </p>
              </div>
            ) : (
              <div className="p-3 rounded-[11px] bg-[var(--bg-surface-secondary)]/70 border border-[var(--separator)] text-[13px] text-[var(--label-primary)] leading-relaxed whitespace-pre-wrap break-words">
                {room.subtitle?.trim() ? (
                  renderGroupDescriptionWithLinks(room.subtitle)
                ) : (
                  <span className="text-[var(--label-tertiary)] italic">
                    Belum ada deskripsi group. Klik Edit untuk menambahkan.
                  </span>
                )}
              </div>
            )}
          </div>

          {editing && (
            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setName(room.name);
                  setSubtitle(room.subtitle || '');
                  setAvatarUrl(room.avatarUrl);
                  setEditing(false);
                }}
              >
                Batal
              </Button>
              <Button type="submit" size="sm" disabled={!name.trim()}>
                Simpan Perubahan
              </Button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

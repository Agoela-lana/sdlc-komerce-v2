import type { DashboardPovId } from './dashboardPov';
import type { ProductResponse } from '../types/api';

export type ChatTab = 'personal' | 'group_dev';
export type ChatPovId = DashboardPovId | 'stakeholder_business';

export interface ChatParticipant {
  id: string;
  name: string;
  email: string;
  role: string;
  division: string;
  category: 'lead' | 'staff' | 'stakeholder';
  status: 'online' | 'away' | 'offline';
  avatar?: string;
  ownedProductIds?: number[];
  invitedProductIds?: number[];
}

export interface ChatAttachment {
  id: string;
  name: string;
  type: 'image' | 'file';
  url: string;
  sizeLabel: string;
}

export interface ChatLinkedTask {
  id: number;
  task_code: string;
  title: string;
  status: string;
  priority?: string | null;
  product_name?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  senderCategory: 'lead' | 'staff' | 'stakeholder';
  content: string;
  timestamp: string; // e.g. '08:27 AM'
  dateLabel: string; // e.g. 'Hari ini', 'Kemarin', 'Wednesday, November 4th'
  edited?: boolean;
  deleted?: boolean;
  deletedBy?: string;
  pinned?: boolean;
  attachments?: ChatAttachment[];
  linkedTasks?: ChatLinkedTask[];
}

export interface ChatRoom {
  id: string;
  kind: 'personal' | 'group_dev';
  productId?: number;
  isUiUxRoom?: boolean;
  isCustomGroup?: boolean;
  createdBy?: string;
  name: string;
  subtitle?: string;
  avatarUrl?: string;
  participantId?: string; // for 1-on-1 personal chat
  memberIds: string[];
  autoJoinedForLead?: boolean;
  starred?: boolean;
  unreadCount: number;
  lastTimestamp: string;
  messages: ChatMessage[];
}

export const MAX_CUSTOM_GROUPS_PER_USER = 5;
export const MAX_GROUP_DESCRIPTION_LENGTH = 1000;

export const CHAT_UNREAD_EVENT = 'sdlc-chat-unread-changed';
export const CHAT_STORAGE_KEY = 'sdlc_chat_workspace_v1';

export const CHAT_SPACE_COLORS = [
  '#007AFF',
  '#5856D6',
  '#34C759',
  '#FF9500',
  '#AF52DE',
  '#30B0C7',
  '#FF2D55',
  '#00C7BE',
  '#FF3B30',
  '#32ADE6',
];

export function getChatProductShortCode(name: string): string {
  const norm = name.trim().toLowerCase();
  const map: Record<string, string> = {
    'ui/ux design': 'UX',
    komship: 'KS',
    'komship web': 'KW',
    'komship mobile': 'KM',
    komplace: 'KL',
    komchat: 'CH',
    komcard: 'KC',
    komcards: 'KC',
    kompack: 'KP',
    komstore: 'ST',
    komed: 'MD',
    komtim: 'KT',
    komads: 'KA',
    kolkit: 'KK',
    superapp: 'SA',
    'open api / rajaongkir': 'RO',
    'affiliate & pumkm': 'AF',
    komform: 'KF',
    komclass: 'CL',
    kompage: 'PG',
    landingpage: 'LP',
    'internal komerce': 'IK',
  };
  if (map[norm]) return map[norm];
  const words = name.trim().split(/[\s/&]+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export const CHAT_PARTICIPANTS: ChatParticipant[] = [
  // 6 Division Leads (auto-join all 19 product rooms + UI/UX room)
  {
    id: 'lead-tech',
    name: 'Alya Pratama',
    email: 'alya@komerce.id',
    role: 'Tech Lead',
    division: 'Engineering',
    category: 'lead',
    status: 'online',
  },
  {
    id: 'lead-pm',
    name: 'Nofi Bayu Darmawan',
    email: 'nofi@komerce.id',
    role: 'PM Lead',
    division: 'Product',
    category: 'lead',
    status: 'online',
  },
  {
    id: 'lead-fe',
    name: 'Raka Pratama',
    email: 'raka@komerce.id',
    role: 'FE Lead',
    division: 'Frontend',
    category: 'lead',
    status: 'online',
  },
  {
    id: 'lead-be',
    name: 'Reza Mahendra',
    email: 'reza@komerce.id',
    role: 'BE Lead',
    division: 'Backend',
    category: 'lead',
    status: 'away',
  },
  {
    id: 'lead-qa',
    name: 'Nadya Putri',
    email: 'nadya@komerce.id',
    role: 'QA Lead',
    division: 'Quality Assurance',
    category: 'lead',
    status: 'online',
  },
  {
    id: 'lead-uiux',
    name: 'Sinta Dewi',
    email: 'sinta@komerce.id',
    role: 'UI/UX Lead',
    division: 'Design',
    category: 'lead',
    status: 'online',
  },

  // Internal Staff (Project-Based & UI/UX)
  {
    id: 'staff-be-1',
    name: 'Bima Santoso',
    email: 'bima@komerce.id',
    role: 'Backend',
    division: 'Engineering',
    category: 'staff',
    status: 'online',
    invitedProductIds: [1, 2, 4, 5],
  },
  {
    id: 'staff-fe-1',
    name: 'Citra Wijaya',
    email: 'citra@komerce.id',
    role: 'Frontend',
    division: 'Engineering',
    category: 'staff',
    status: 'online',
    invitedProductIds: [1, 2, 4, 5],
  },
  {
    id: 'staff-fe-2',
    name: 'Maulana Bagus Satria',
    email: 'maulana@komerce.id',
    role: 'Frontend',
    division: 'Engineering',
    category: 'staff',
    status: 'online',
    invitedProductIds: [2, 6, 4],
  },
  {
    id: 'staff-qa-1',
    name: 'Dimas Nugroho',
    email: 'dimas@komerce.id',
    role: 'Quality Assurance',
    division: 'QA',
    category: 'staff',
    status: 'away',
    invitedProductIds: [1, 2, 3, 4],
  },
  {
    id: 'staff-pm-1',
    name: 'Elena Putri',
    email: 'elena@komerce.id',
    role: 'Product Manager',
    division: 'Product',
    category: 'staff',
    status: 'online',
    invitedProductIds: [1, 2, 4, 5],
  },
  {
    id: 'staff-mob-1',
    name: 'Farhan Hakim',
    email: 'farhan@komerce.id',
    role: 'Mobile',
    division: 'Engineering',
    category: 'staff',
    status: 'offline',
    invitedProductIds: [6, 12],
  },
  {
    id: 'staff-uiux-1',
    name: 'Gita Lestari',
    email: 'gita@komerce.id',
    role: 'UI/UX Designer',
    division: 'Design',
    category: 'staff',
    status: 'online',
    invitedProductIds: [],
  },

  // Business Stakeholders (Product Owners / Ops / Business Leads)
  {
    id: 'biz-komship',
    name: 'Hendra Kusuma',
    email: 'hendra.biz@komerce.id',
    role: 'Business Stakeholder',
    division: 'Komship Business',
    category: 'stakeholder',
    status: 'online',
    ownedProductIds: [2, 6],
  },
  {
    id: 'biz-komcards',
    name: 'Dewi Anggraini',
    email: 'dewi.biz@komerce.id',
    role: 'Business Stakeholder',
    division: 'Komcards Business',
    category: 'stakeholder',
    status: 'online',
    ownedProductIds: [1],
  },
  {
    id: 'biz-komplace',
    name: 'Fadel RM',
    email: 'fadel@komerce.id',
    role: 'Business Stakeholder',
    division: 'Komplace Ops',
    category: 'stakeholder',
    status: 'away',
    ownedProductIds: [4],
  },
  {
    id: 'biz-komchat',
    name: 'Hanip',
    email: 'hanip@komerce.id',
    role: 'Business Stakeholder',
    division: 'Komchat Growth',
    category: 'stakeholder',
    status: 'online',
    ownedProductIds: [5],
  },
];

export const STAFF_INVITED_PRODUCT_IDS = [1, 2, 4, 5]; // Komcards, Komship Web, Komplace, Komchat
export const BUSINESS_STAKEHOLDER_PRODUCT_IDS = [2, 1]; // Komship Web, Komcards

export function isLeadChatPov(pov: ChatPovId): boolean {
  return pov.startsWith('lead_');
}

export function getActiveSenderForPov(pov: ChatPovId, fallbackName?: string): ChatParticipant {
  const map: Record<ChatPovId, string> = {
    lead_tech: 'lead-tech',
    lead_pm: 'lead-pm',
    lead_fe: 'lead-fe',
    lead_be: 'lead-be',
    lead_qa: 'lead-qa',
    lead_uiux: 'lead-uiux',
    staff_project: 'staff-fe-1',
    staff_uiux: 'staff-uiux-1',
    stakeholder_business: 'biz-komship',
  };
  const found = CHAT_PARTICIPANTS.find((p) => p.id === map[pov]);
  if (found) return found;
  return {
    id: 'me',
    name: fallbackName || 'Alya Pratama',
    email: 'me@komerce.id',
    role: 'Lead',
    division: 'Workspace',
    category: 'lead',
    status: 'online',
  };
}

export function getChatPovAccessSummary(pov: ChatPovId, visibleGroupCount: number): {
  badge: string;
  description: string;
} {
  if (isLeadChatPov(pov)) {
    return {
      badge: 'Auto-joined (Lead)',
      description: `Otomatis tergabung di seluruh ${visibleGroupCount} room Product & UI/UX`,
    };
  }
  if (pov === 'staff_uiux') {
    return {
      badge: 'Single Room (UI/UX)',
      description: 'Terfokus di room kolaborasi UI/UX Design lintas produk',
    };
  }
  if (pov === 'stakeholder_business') {
    return {
      badge: 'Stakeholder Bisnis',
      description: `${visibleGroupCount} room produk milikmu · Task preview read-only`,
    };
  }
  return {
    badge: 'Invited Products',
    description: `Menampilkan ${visibleGroupCount} room produk tempat kamu di-invite`,
  };
}

export function isGroupRoomVisibleForPov(room: ChatRoom, pov: ChatPovId): boolean {
  if (room.kind !== 'group_dev') return true;
  if (room.isCustomGroup) return true;
  if (isLeadChatPov(pov)) return true; // All 6 Leads auto-join all product rooms + UI/UX
  if (pov === 'staff_uiux') return Boolean(room.isUiUxRoom);
  if (pov === 'stakeholder_business') {
    return Boolean(room.productId && BUSINESS_STAKEHOLDER_PRODUCT_IDS.includes(room.productId));
  }
  // staff_project
  return Boolean(room.productId && STAFF_INVITED_PRODUCT_IDS.includes(room.productId));
}

export function buildSeedGroupRooms(products: ProductResponse[]): ChatRoom[] {
  const leadIds = CHAT_PARTICIPANTS.filter((p) => p.category === 'lead').map((p) => p.id);

  const uiUxRoom: ChatRoom = {
    id: 'group-uiux-design',
    kind: 'group_dev',
    isUiUxRoom: true,
    name: 'UI/UX Design',
    subtitle: 'Single-room lintas produk · Design Request, Review & Revisi',
    memberIds: [...leadIds, 'staff-uiux-1', 'staff-pm-1'],
    autoJoinedForLead: true,
    starred: false,
    unreadCount: 1,
    lastTimestamp: '09:42 AM',
    messages: [
      {
        id: 'ux-msg-1',
        senderId: 'lead-uiux',
        senderName: 'Sinta Dewi',
        senderRole: 'UI/UX Lead',
        senderCategory: 'lead',
        content:
          'Pagi tim, flow **Chat Room Stakeholder** (Personal Chat default empty + Group Development per product) sudah masuk antrean `Design Process`. Referensi layout Slack sudah dilampirkan ya.',
        timestamp: '09:15 AM',
        dateLabel: 'Hari ini',
        attachments: [
          {
            id: 'att-ux-1',
            name: 'Slack-Chat-Reference-Layout.png',
            type: 'file',
            url: 'https://www.figma.com/file/komerce-chat-room-v1',
            sizeLabel: '1.4 MB',
          },
        ],
      },
      {
        id: 'ux-msg-2',
        senderId: 'staff-uiux-1',
        senderName: 'Gita Lestari',
        senderRole: 'UI/UX Designer',
        senderCategory: 'staff',
        content:
          'Siap @Sinta Dewi! Link exploration Figma untuk empty state Personal Chat & badge auto-join Lead bisa dicek di https://www.figma.com/design/komerce-sdlc-chat ya.',
        timestamp: '09:42 AM',
        dateLabel: 'Hari ini',
      },
    ],
  };

  const productRooms: ChatRoom[] = products.map((product) => {
    const prodStaff = CHAT_PARTICIPANTS.filter(
      (p) => p.category === 'staff' && p.invitedProductIds?.includes(product.id)
    ).map((p) => p.id);
    const prodBiz = CHAT_PARTICIPANTS.filter(
      (p) => p.category === 'stakeholder' && p.ownedProductIds?.includes(product.id)
    ).map((p) => p.id);
    const memberIds = Array.from(new Set([...leadIds, ...prodStaff, ...prodBiz]));

    if (product.id === 1) {
      // Komcards
      return {
        id: `group-product-${product.id}`,
        kind: 'group_dev',
        productId: product.id,
        name: product.name,
        subtitle: 'Product Development Room · Lead, Dev, QA & Business Stakeholder',
        memberIds,
        autoJoinedForLead: true,
        starred: true,
        unreadCount: 2,
        lastTimestamp: '10:18 AM',
        messages: [
          {
            id: 'kc-msg-1',
            senderId: 'biz-komcards',
            senderName: 'Dewi Anggraini',
            senderRole: 'Business Stakeholder',
            senderCategory: 'stakeholder',
            content:
              'Halo tim @Nofi Bayu Darmawan @Bima Santoso, untuk fitur **Virtual Card Spending Limit** target demo ke merchant VIP masih aman di minggu ini ya?',
            timestamp: '09:50 AM',
            dateLabel: 'Hari ini',
          },
          {
            id: 'kc-msg-2',
            senderId: 'staff-be-1',
            senderName: 'Bima Santoso',
            senderRole: 'Backend',
            senderCategory: 'staff',
            content:
              'Aman Bu @Dewi Anggraini, rule engine & Redis rate limiter sudah masuk `testing {dev}`. Progres detailnya ada di #KC-101 ya.',
            timestamp: '10:04 AM',
            dateLabel: 'Hari ini',
            linkedTasks: [
              {
                id: 101,
                task_code: 'KC-101',
                title: 'Implement Virtual Card Spending Limit Rules Engine',
                status: 'lagi dikerjain',
                priority: 'urgent',
                product_name: 'Komcards',
              },
            ],
          },
          {
            id: 'kc-msg-3',
            senderId: 'lead-tech',
            senderName: 'Alya Pratama',
            senderRole: 'Tech Lead',
            senderCategory: 'lead',
            content:
              'Noted, setelah @Dimas Nugroho selesai verifikasi staging kita langsung jadwalkan deployment window sore ini. Dokumen checklist: https://docs.komerce.id/komcards/release-q4',
            timestamp: '10:18 AM',
            dateLabel: 'Hari ini',
          },
        ],
      };
    }

    if (product.id === 2) {
      // Komship Web
      return {
        id: `group-product-${product.id}`,
        kind: 'group_dev',
        productId: product.id,
        name: product.name,
        subtitle: 'Product Development Room · Lead, Dev, QA & Business Stakeholder',
        memberIds,
        autoJoinedForLead: true,
        starred: true,
        unreadCount: 1,
        lastTimestamp: '09:30 AM',
        messages: [
          {
            id: 'kw-msg-1',
            senderId: 'biz-komship',
            senderName: 'Hendra Kusuma',
            senderRole: 'Business Stakeholder',
            senderCategory: 'stakeholder',
            content:
              'Tim, apakah pickup bulk order kurir JNE & SiCepat sudah bisa kita uji di staging hari ini? Banyak seller nanyain.',
            timestamp: '09:12 AM',
            dateLabel: 'Hari ini',
          },
          {
            id: 'kw-msg-2',
            senderId: 'lead-pm',
            senderName: 'Nofi Bayu Darmawan',
            senderRole: 'PM Lead',
            senderCategory: 'lead',
            content:
              'Sudah siap di staging Pak @Hendra Kusuma, @Citra Wijaya & @Dimas Nugroho sedang final regression test sebelum kita push live.',
            timestamp: '09:30 AM',
            dateLabel: 'Hari ini',
            attachments: [
              {
                id: 'att-kw-1',
                name: 'UAT-Checklist-Bulk-Pickup.pdf',
                type: 'file',
                url: 'https://docs.komerce.id/komship/uat-bulk-pickup.pdf',
                sizeLabel: '420 KB',
              },
            ],
          },
        ],
      };
    }

    if (product.id === 4) {
      // Komplace
      return {
        id: `group-product-${product.id}`,
        kind: 'group_dev',
        productId: product.id,
        name: product.name,
        subtitle: 'Product Development Room · Lead, Dev, QA & Business Stakeholder',
        memberIds,
        autoJoinedForLead: true,
        starred: false,
        unreadCount: 0,
        lastTimestamp: 'Kemarin',
        messages: [
          {
            id: 'kl-msg-1',
            senderId: 'biz-komplace',
            senderName: 'Fadel RM',
            senderRole: 'Business Stakeholder',
            senderCategory: 'stakeholder',
            content:
              'Sinkronisasi stok Shopee & Tokopedia tadi pagi lancar, terima kasih tim @Raka Pratama @Reza Mahendra!',
            timestamp: '04:22 PM',
            dateLabel: 'Kemarin',
          },
        ],
      };
    }

    if (product.id === 5) {
      // Komchat
      return {
        id: `group-product-${product.id}`,
        kind: 'group_dev',
        productId: product.id,
        name: product.name,
        subtitle: 'Product Development Room · Lead, Dev, QA & Business Stakeholder',
        memberIds,
        autoJoinedForLead: true,
        starred: false,
        unreadCount: 0,
        lastTimestamp: 'Kemarin',
        messages: [
          {
            id: 'ch-msg-1',
            senderId: 'biz-komchat',
            senderName: 'Hanip',
            senderRole: 'Business Stakeholder',
            senderCategory: 'stakeholder',
            content:
              'Halo tim, untuk auto-reply WhatsApp Business API apakah template approval sudah sinkron dengan webhook terbaru?',
            timestamp: '02:10 PM',
            dateLabel: 'Kemarin',
          },
        ],
      };
    }

    // Default clean starter message for remaining products so all 19 rooms are ready
    return {
      id: `group-product-${product.id}`,
      kind: 'group_dev',
      productId: product.id,
      name: product.name,
      subtitle: 'Product Development Room · Auto-joined untuk seluruh Division Leads',
      memberIds,
      autoJoinedForLead: true,
      starred: false,
      unreadCount: 0,
      lastTimestamp: 'Active',
      messages: [
        {
          id: `prod-${product.id}-welcome`,
          senderId: 'lead-pm',
          senderName: 'Nofi Bayu Darmawan',
          senderRole: 'PM Lead',
          senderCategory: 'lead',
          content: `Room **${product.name}** aktif. Semua Division Leads otomatis tergabung di sini untuk koordinasi sprint, revisi, dan update stakeholder produk.`,
          timestamp: '08:00 AM',
          dateLabel: 'Hari ini',
        },
      ],
    };
  });

  return [...productRooms, uiUxRoom];
}

/**
 * Sample 1-on-1 Personal Chat threads.
 * IMPORTANT: Personal Chat defaults to EMPTY (`[]`) on first open per PRD.
 * Users can either start a real 1-on-1 chat via "+ Mulai Chat Baru",
 * or click "Muat contoh percakapan" in the Empty State to preview populated state.
 */
export const SAMPLE_PERSONAL_CHATS: ChatRoom[] = [
  {
    id: 'dm-lead-pm',
    kind: 'personal',
    participantId: 'lead-pm',
    name: 'Nofi Bayu Darmawan',
    subtitle: 'PM Lead · Product',
    memberIds: ['me', 'lead-pm'],
    starred: true,
    unreadCount: 0,
    lastTimestamp: '3:11 PM',
    messages: [
      {
        id: 'dm-nofi-1',
        senderId: 'staff-fe-2',
        senderName: 'Maulana Bagus Satria',
        senderRole: 'Frontend',
        senderCategory: 'staff',
        content: 'Pagi Pak Nofi, update tampilan menu Chat (Personal & Group Development) sudah siap direview hari ini ya Pak.',
        timestamp: '08:27 AM',
        dateLabel: 'Wednesday, November 4th',
      },
      {
        id: 'dm-nofi-2',
        senderId: 'lead-pm',
        senderName: 'Nofi Bayu Darmawan',
        senderRole: 'PM Lead',
        senderCategory: 'lead',
        content: 'Mantap, pastikan default Personal Chat kosong dulu saat belum ada chat, dan Lead auto-join semua room produk di Group Development ya.',
        timestamp: '08:34 AM',
        dateLabel: 'Wednesday, November 4th',
      },
      {
        id: 'dm-nofi-3',
        senderId: 'staff-fe-2',
        senderName: 'Maulana Bagus Satria',
        senderRole: 'Frontend',
        senderCategory: 'staff',
        content: 'Siap Pak, sudah sesuai PRD dan terhubung ke #KC-101 kalau klik task card langsung buka drawer kanan.',
        timestamp: '02:48 PM',
        dateLabel: 'Wednesday, November 4th',
        linkedTasks: [
          {
            id: 101,
            task_code: 'KC-101',
            title: 'Implement Virtual Card Spending Limit Rules Engine',
            status: 'lagi dikerjain',
            priority: 'urgent',
            product_name: 'Komcards',
          },
        ],
      },
      {
        id: 'dm-nofi-4',
        senderId: 'lead-pm',
        senderName: 'Nofi Bayu Darmawan',
        senderRole: 'PM Lead',
        senderCategory: 'lead',
        content: 'ok',
        timestamp: '03:11 PM',
        dateLabel: 'Wednesday, November 4th',
      },
    ],
  },
  {
    id: 'dm-biz-komplace',
    kind: 'personal',
    participantId: 'biz-komplace',
    name: 'Fadel RM',
    subtitle: 'Business Stakeholder · Komplace Ops',
    memberIds: ['me', 'biz-komplace'],
    starred: false,
    unreadCount: 1,
    lastTimestamp: '10:05 AM',
    messages: [
      {
        id: 'dm-fadel-1',
        senderId: 'biz-komplace',
        senderName: 'Fadel RM',
        senderRole: 'Business Stakeholder',
        senderCategory: 'stakeholder',
        content: 'Ok thanks mas, nanti jam 2 kita sync sebentar soal prioritas sprint Komplace minggu depan ya.',
        timestamp: '10:05 AM',
        dateLabel: 'Hari ini',
      },
    ],
  },
  {
    id: 'dm-biz-komchat',
    kind: 'personal',
    participantId: 'biz-komchat',
    name: 'Hanip',
    subtitle: 'Business Stakeholder · Komchat Growth',
    memberIds: ['me', 'biz-komchat'],
    starred: false,
    unreadCount: 0,
    lastTimestamp: 'Kemarin',
    messages: [
      {
        id: 'dm-hanip-1',
        senderId: 'biz-komchat',
        senderName: 'Hanip',
        senderRole: 'Business Stakeholder',
        senderCategory: 'stakeholder',
        content: 'Boleh kirim link PRD terbaru untuk onboarding merchant Komchat?',
        timestamp: '04:15 PM',
        dateLabel: 'Kemarin',
      },
    ],
  },
];

export interface PersistedChatState {
  personalRooms: ChatRoom[];
  groupRooms: ChatRoom[];
}

export function loadPersistedChatState(products: ProductResponse[]): PersistedChatState {
  const defaultGroups = buildSeedGroupRooms(products);
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) {
      return { personalRooms: [], groupRooms: defaultGroups };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedChatState>;
    const savedGroups = Array.isArray(parsed.groupRooms) ? parsed.groupRooms : [];
    // Ensure any new products from API/demo are merged in without losing saved messages or custom groups
    const savedById = new Map(savedGroups.map((r) => [r.id, r]));
    const mergedDefaults = defaultGroups.map((def) => savedById.get(def.id) || def);
    const customGroups = savedGroups.filter((r) => r.isCustomGroup);
    const mergedGroups = [...customGroups, ...mergedDefaults];
    return {
      personalRooms: Array.isArray(parsed.personalRooms)
        ? parsed.personalRooms.filter((r) => r.messages && r.messages.length > 0)
        : [],
      groupRooms: mergedGroups,
    };
  } catch {
    return { personalRooms: [], groupRooms: defaultGroups };
  }
}

export function savePersistedChatState(state: PersistedChatState): void {
  try {
    window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(state));
    const totalUnread =
      state.personalRooms.reduce((sum, r) => sum + (r.unreadCount || 0), 0) +
      state.groupRooms.reduce((sum, r) => sum + (r.unreadCount || 0), 0);
    window.dispatchEvent(new CustomEvent<number>(CHAT_UNREAD_EVENT, { detail: totalUnread }));
  } catch {
    // ignore storage quota errors
  }
}

export function getInitialChatUnreadCount(): number {
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return 4; // default seed unread across Komcards(2), Komship Web(1), UI/UX(1)
    const parsed = JSON.parse(raw) as Partial<PersistedChatState>;
    const pUnread = (parsed.personalRooms || []).reduce((s, r) => s + (r.unreadCount || 0), 0);
    const gUnread = (parsed.groupRooms || []).reduce((s, r) => s + (r.unreadCount || 0), 0);
    return pUnread + gUnread;
  } catch {
    return 4;
  }
}

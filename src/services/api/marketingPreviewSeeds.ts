import type { ProductResponse, TaskResponse, UserResponse } from '@/types';
import {
  calculateMarketingPoints,
  serializeMarketingMeta,
  type MarketingCategorySelection,
} from '@/lib/marketing';

export const PREVIEW_MARKETING_USERS: UserResponse[] = [
  { id: 9001, name: 'Raka Pratama', email: 'raka.marketing@komerce.id', role_name: 'Marketing Lead', role_id: 91, profile_picture: '', target_point: 40 },
  { id: 9002, name: 'Nadia Putri', email: 'nadia.marketing@komerce.id', role_name: 'Marketing', role_id: 92, profile_picture: '', target_point: 40 },
  { id: 9003, name: 'Dimas Arya', email: 'dimas.marketing@komerce.id', role_name: 'Marketing', role_id: 92, profile_picture: '', target_point: 40 },
  { id: 9004, name: 'Salsa Kirana', email: 'salsa.marketing@komerce.id', role_name: 'Marketing', role_id: 92, profile_picture: '', target_point: 40 },
];

export const PREVIEW_PRODUCTS: ProductResponse[] = [
  { id: 1, name: 'Marketing Content & Ads', logo: '' },
];

function isoOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function makeSeedTask(
  id: number,
  code: string,
  title: string,
  status: string,
  priority: string,
  assigneeIdx: number,
  startOffset: number,
  dueOffset: number,
  brief: string,
  categories: MarketingCategorySelection[]
): TaskResponse {
  const assignee = PREVIEW_MARKETING_USERS[assigneeIdx];
  const pts = calculateMarketingPoints(categories);
  const now = new Date().toISOString();
  return {
    id,
    task_code: code,
    product_id: 1,
    product_name: 'Marketing Content & Ads',
    title,
    description: serializeMarketingMeta(brief, {
      startDate: isoOffset(startOffset),
      categories,
    }),
    status,
    priority,
    due_date: isoOffset(dueOffset),
    total_points: pts,
    created_by: { id: 9001, name: 'Raka Pratama' },
    created_by_name: 'Raka Pratama',
    assignees: assignee
      ? [
          {
            id: id * 10,
            user_id: assignee.id,
            user_name: assignee.name,
            role_name: assignee.role_name,
            points: pts,
          },
        ]
      : [],
    created_at: now,
    updated_at: now,
  };
}

export function buildSeedMarketingTasks(): TaskResponse[] {
  return [
    makeSeedTask(
      9101,
      'MKT-101',
      'Campaign Ramadan Reels & Poster Ads Komship',
      'to do',
      'high',
      1,
      0,
      3,
      'Siapkan materi campaign Ramadan untuk Meta Ads & Instagram Reels. Fokus hook promo COD.',
      [
        { key: 'video konten ai', label: 'Video Konten AI', weight: 2, qty: 5 },
        { key: 'poster ads', label: 'Poster Ads', weight: 3, qty: 2 },
      ]
    ),
    makeSeedTask(
      9102,
      'MKT-102',
      'Video Monolog Founder — Tips Scale Up UMKM',
      'ontake',
      'urgent',
      2,
      -1,
      2,
      'Shooting monolog 60 detik + cover video untuk YouTube Shorts & TikTok.',
      [
        { key: 'video monolog', label: 'Video Monolog', weight: 6, qty: 1 },
        { key: 'cover video', label: 'Cover Video', weight: 2, qty: 2 },
      ]
    ),
    makeSeedTask(
      9103,
      'MKT-103',
      'Asset Landing Page & Hero LP Komcards Q4',
      'onque',
      'high',
      3,
      0,
      4,
      'Desain hero banner utama, 3 ilustrasi asset LP, dan set icon fitur.',
      [
        { key: 'hero lp', label: 'Hero LP', weight: 4, qty: 1 },
        { key: 'asset lp', label: 'Asset LP', weight: 2, qty: 3 },
        { key: 'icon', label: 'Icon', weight: 1, qty: 4 },
      ]
    ),
    makeSeedTask(
      9104,
      'MKT-104',
      'Claude Motion Explainer Fitur Otomatisasi Komplace',
      'editing',
      'normal',
      1,
      -2,
      1,
      'Motion explainer 45 detik + motion text highlight untuk paid ads.',
      [
        { key: 'claude motion', label: 'Claude Motion', weight: 6, qty: 1 },
        { key: 'motion text', label: 'Motion Text', weight: 2, qty: 2 },
      ]
    ),
    makeSeedTask(
      9105,
      'MKT-105',
      'Carousel Edukasi Ongkir & Poster Organik Mingguan',
      'in review',
      'normal',
      2,
      -3,
      0,
      'Menunggu review Lead untuk copywriting slide 3 dan warna CTA.',
      [
        { key: 'carousel', label: 'Carousel', weight: 2, qty: 3 },
        { key: 'poster organik', label: 'Poster Organik', weight: 2, qty: 2 },
      ]
    ),
    makeSeedTask(
      9106,
      'MKT-106',
      'Podcast Episode 12 & Slide Proposal Partnership',
      'done',
      'low',
      3,
      -5,
      -1,
      'Sudah publish di Spotify & YouTube, deck proposal dikirim ke tim BD.',
      [
        { key: 'podcast', label: 'Podcast', weight: 1, qty: 2 },
        { key: 'slide & proposal', label: 'Slide & Proposal', weight: 3, qty: 1 },
      ]
    ),
  ];
}

export const POV_STORAGE_KEY = 'kpi_dashboard_pov_v1';
export const SIDEBAR_COLLAPSED_KEY = 'kpi_sidebar_collapsed_v1';

export const SPACE_COLORS = [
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

export function getProductShortCode(name: string): string {
  const norm = name.trim().toLowerCase();
  const map: Record<string, string> = {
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

export const ROUTE_TITLES: Record<string, string> = {
  '/': 'KPI Dashboard',
  '/inbox': 'Inbox',
  '/chat': 'Chat',
  '/daily-log': 'Daily Log',
  '/calendar': 'Calendar',
  '/performance': 'Team Performance',
  '/tasks': 'Tasks',
  '/sprints': 'Sprints',
  '/roadmap': 'Roadmap',
  '/prds': 'PRDs & Specs',
  '/qa': 'QA Test Cases',
  '/deployments': 'Deployments',
  '/incidents': 'Incidents',
  '/tickets': 'Support Tickets',
  '/ops': 'Ops & Logs',
  '/settings': 'Workspace Settings',
  '/settings/theme': 'Theme Settings',
};

const OPS_EXACT_ROLES = new Set([
  'admin',
  'super admin',
  'superadmin',
  'backend',
  'backend lead',
  'be lead',
  'tech lead',
  'engineering lead',
  'devops',
  'devsec',
  'product manager',
  'pm',
  'lead',
]);

const ADMIN_EXACT_ROLES = new Set([
  'admin',
  'super admin',
  'superadmin',
  'lead',
  'tech lead',
  'engineering lead',
  'head of engineering',
  'vp of engineering',
  'cto',
  'product manager',
  'pm',
]);

function normalizeRole(roleName?: string | null): string {
  return (roleName || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function canAccessOps(roleName?: string | null): boolean {
  const norm = normalizeRole(roleName);
  if (!norm) return false;
  return OPS_EXACT_ROLES.has(norm);
}

export function isWorkspaceAdmin(roleName?: string | null): boolean {
  const norm = normalizeRole(roleName);
  if (!norm) return false;
  return ADMIN_EXACT_ROLES.has(norm);
}

export const MARKETING_ALLOWED_PATHS = ['/', '/tasks', '/performance', '/calendar', '/settings/theme'] as const;

const MARKETING_DIVISION_KEYWORDS = [
  'marketing',
  'creative',
  'creative design',
  'graphic design',
  'desain',
  'content',
  'social media',
  'socmed',
  'copywriter',
  'video editor',
  'videographer',
  'seo',
  'ads',
  'brand',
  'kol',
  'affiliate',
] as const;

export function isMarketingLead(roleName?: string | null): boolean {
  const norm = normalizeRole(roleName);
  if (!norm) return false;
  return norm.includes('marketing lead') || norm.includes('lead marketing');
}

export function isMarketingStaff(roleName?: string | null): boolean {
  const norm = normalizeRole(roleName);
  if (!norm || isMarketingLead(norm)) return false;
  return MARKETING_DIVISION_KEYWORDS.some((kw) => norm.includes(kw));
}

export function isMarketingRole(roleName?: string | null): boolean {
  return isMarketingLead(roleName) || isMarketingStaff(roleName);
}

export function canAccessMarketingPath(pathname: string): boolean {
  return (MARKETING_ALLOWED_PATHS as readonly string[]).includes(pathname);
}

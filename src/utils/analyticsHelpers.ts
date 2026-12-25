export type AnalyticsAction =
  | 'page_view'
  | 'lab_entered'
  | 'component_explored'
  | 'topic_studied'
  | 'assembly_step'
  | 'quiz_completed'
  | 'ai_tutor_prompt';

export type LoginEventType = 'login' | 'register' | 'logout';
export type DeviceType = 'desktop' | 'mobile' | 'tablet';

export const DEFAULT_ADMIN_EMAILS = ['bhavnabothra24@gmail.com'];

export function parseAdminEmails(rawEnv?: string): string[] {
  const fromEnv = (rawEnv ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return Array.from(new Set([...DEFAULT_ADMIN_EMAILS.map((e) => e.toLowerCase()), ...fromEnv]));
}

export function isAdminCandidate(params: {
  email?: string | null;
  emailVerified: boolean;
  customClaimAdmin?: boolean;
  hasAdminDoc?: boolean;
  allowlistEnv?: string;
}): boolean {
  if (!params.emailVerified) return false;
  if (params.customClaimAdmin) return true;
  if (params.hasAdminDoc) return true;
  const email = (params.email ?? '').trim().toLowerCase();
  if (!email) return false;
  return parseAdminEmails(params.allowlistEnv).includes(email);
}

export function detectDeviceType(userAgent: string): DeviceType {
  const ua = (userAgent || '').toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    return 'tablet';
  }
  if (/mobile|iphone|ipod|android.*mobile|blackberry|iemobile|opera mini/i.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}

export function sanitizeUserAgent(userAgent: unknown): string {
  if (typeof userAgent !== 'string') return '';
  return userAgent.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 250);
}

export function sanitizeGeoLabel(raw: unknown): string {
  if (typeof raw !== 'string') return 'Unknown';
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!cleaned || cleaned.toUpperCase() === 'XX' || cleaned.toUpperCase() === 'T1' || cleaned === '?') {
    return 'Unknown';
  }
  return cleaned;
}

export function toGeoMapKey(rawLabel: unknown): string {
  const label = sanitizeGeoLabel(rawLabel);
  const key = label
    .normalize('NFKD')
    .replace(/[^\x00-\x7F]/g, '')
    .replace(/[^a-zA-Z0-9_\-\s]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 40);
  return key || 'Unknown';
}

export function fromGeoMapKey(rawKey: string): string {
  const cleaned = (rawKey || 'Unknown').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned || 'Unknown';
}

export function sanitizeReferrerOrigin(rawReferrer: unknown): string {
  if (typeof rawReferrer !== 'string') return '';
  const trimmed = rawReferrer.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.origin.slice(0, 200);
  } catch {
    return '';
  }
}

export function formatDateKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isWithinDateRange(
  isoTimestamp: string,
  range: '7d' | '14d' | '30d' | 'all',
  nowMs: number = Date.now(),
): boolean {
  if (range === 'all') return true;
  const ts = Date.parse(isoTimestamp);
  if (Number.isNaN(ts)) return false;
  const days = range === '7d' ? 7 : range === '14d' ? 14 : 30;
  return nowMs - ts <= days * 24 * 60 * 60 * 1000;
}

export function shouldThrottleEvent(
  lastTimestamps: Map<string, number>,
  key: string,
  windowMs: number,
  nowMs: number = Date.now(),
): boolean {
  const prev = lastTimestamps.get(key);
  if (prev !== undefined && nowMs - prev < windowMs) {
    return true;
  }
  lastTimestamps.set(key, nowMs);
  return false;
}

export function mergeCountMaps(
  maps: Array<Record<string, number> | undefined>,
): Array<{ label: string; count: number }> {
  const totals = new Map<string, number>();
  for (const map of maps) {
    if (!map) continue;
    for (const [key, value] of Object.entries(map)) {
      const numeric = Number(value);
      if (!Number.isFinite(numeric) || numeric <= 0) continue;
      const label = fromGeoMapKey(key);
      totals.set(label, (totals.get(label) ?? 0) + numeric);
    }
  }
  return Array.from(totals.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const cleaned = raw.replace(/\r\n|\r|\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(cleaned) ? `'${cleaned}` : cleaned;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildCsvExport(headers: string[], rows: Array<Array<unknown>>): string {
  const lines = [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(',')),
  ];
  return lines.join('\r\n');
}

export function isValidHttpsLookupUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === 'off' || lower === 'none' || lower === 'false' || lower === 'disabled') {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function extractGeoFromExternalPayload(payload: unknown): { country: string; region: string } {
  if (!payload || typeof payload !== 'object') {
    return { country: 'Unknown', region: 'Unknown' };
  }
  const data = payload as Record<string, unknown>;
  const countryRaw = data.country_name ?? data.country ?? data.countryCode ?? data.country_code;
  const regionRaw = data.region ?? data.regionName ?? data.region_name ?? data.state ?? data.region_code;
  return {
    country: sanitizeGeoLabel(countryRaw),
    region: sanitizeGeoLabel(regionRaw),
  };
}

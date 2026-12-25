import {
  addDoc,
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from '../firebase';
import { getAuthProviderType } from '../utils/authErrors';
import { timestampToIso } from '../utils/firestoreMappers';
import {
  detectDeviceType,
  extractGeoFromExternalPayload,
  formatDateKey,
  isAdminCandidate,
  isValidHttpsLookupUrl,
  sanitizeGeoLabel,
  sanitizeReferrerOrigin,
  sanitizeUserAgent,
  shouldThrottleEvent,
  toGeoMapKey,
  type AnalyticsAction,
  type DeviceType,
  type LoginEventType,
} from '../utils/analyticsHelpers';

const SESSION_ID_KEY = 'technova_sid';
const SESSION_CREATED_KEY = 'technova_sid_created';
const LAST_LOGIN_KEY = 'technova_last_login_evt';
const DAILY_UNIQUE_PREFIX = 'technova_unique_';
const DEFAULT_GEO_LOOKUP_URL = 'https://ipapi.co/json/';

let memorySessionId: string | null = null;
let memorySessionCreated = false;
let cachedGeo: { country: string; region: string } | null = null;
let geoPromise: Promise<{ country: string; region: string }> | null = null;
const eventThrottleMap = new Map<string, number>();

function safeSessionGet(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSessionSet(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or privacy-mode blocks
  }
}

export function getOrCreateSessionId(): string {
  if (memorySessionId) return memorySessionId;
  const existing = safeSessionGet(SESSION_ID_KEY);
  if (existing && /^[a-zA-Z0-9_-]{8,128}$/.test(existing)) {
    memorySessionId = existing;
    return existing;
  }
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 14)}`;
  const sid = `sid_${randomPart}`.slice(0, 64);
  memorySessionId = sid;
  safeSessionSet(SESSION_ID_KEY, sid);
  return sid;
}

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal, credentials: 'same-origin' });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function resolveVisitorGeo(): Promise<{ country: string; region: string }> {
  if (cachedGeo) return cachedGeo;
  if (geoPromise) return geoPromise;

  geoPromise = (async () => {
    // 1. Prefer hosting/edge geo headers exposed via our same-origin server endpoint
    try {
      const headerRes = await fetchWithTimeout('/api/analytics/geo', 2000);
      if (headerRes.ok) {
        const data = (await headerRes.json()) as {
          country?: string;
          region?: string;
          source?: string;
        };
        if (data.source === 'header' && data.country && data.country !== 'Unknown') {
          cachedGeo = {
            country: sanitizeGeoLabel(data.country),
            region: sanitizeGeoLabel(data.region),
          };
          return cachedGeo;
        }
      }
    } catch {
      // Ignore header check errors and try optional client lookup
    }

    // 2. Fallback to optional configurable client IP-geo lookup (never stores raw IP)
    const rawEnvUrl = import.meta.env.VITE_GEO_LOOKUP_URL as string | undefined;
    const lookupUrl =
      rawEnvUrl === undefined || rawEnvUrl.trim() === ''
        ? DEFAULT_GEO_LOOKUP_URL
        : isValidHttpsLookupUrl(rawEnvUrl);

    if (lookupUrl) {
      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 2500);
        try {
          const res = await fetch(lookupUrl, {
            signal: controller.signal,
            headers: { Accept: 'application/json' },
          });
          if (res.ok) {
            const payload = await res.json();
            const geo = extractGeoFromExternalPayload(payload);
            cachedGeo = geo;
            return geo;
          }
        } finally {
          window.clearTimeout(timer);
        }
      } catch {
        // Blocked by ad blocker, network error, or timeout — degrade gracefully
      }
    }

    cachedGeo = { country: 'Unknown', region: 'Unknown' };
    return cachedGeo;
  })();

  return geoPromise;
}

export async function checkIsUserAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;

  const allowlistEnv = import.meta.env.VITE_ADMIN_EMAILS as string | undefined;
  let customClaimAdmin = false;
  try {
    const tokenResult = await user.getIdTokenResult();
    customClaimAdmin = tokenResult.claims?.admin === true;
  } catch {
    customClaimAdmin = false;
  }

  if (
    isAdminCandidate({
      email: user.email,
      emailVerified: user.emailVerified,
      customClaimAdmin,
      allowlistEnv,
    })
  ) {
    return true;
  }

  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists() && snap.data()?.active === true;
  } catch {
    return false;
  }
}

async function upsertDailyStatsCounter(params: {
  country: string;
  region: string;
  addView?: boolean;
  addUniqueSession?: boolean;
  addLoggedInView?: boolean;
  addLogin?: boolean;
}): Promise<void> {
  const dateKey = formatDateKey();
  const ref = doc(db, 'dailyStats', dateKey);
  const countryKey = toGeoMapKey(params.country);
  const regionKey = toGeoMapKey(params.region);

  const vInc = params.addView ? 1 : 0;
  const uInc = params.addUniqueSession ? 1 : 0;
  const lViewInc = params.addLoggedInView ? 1 : 0;
  const lInc = params.addLogin ? 1 : 0;

  try {
    await setDoc(
      ref,
      {
        dateKey,
        totalViews: increment(vInc),
        uniqueSessions: increment(uInc),
        loggedInViews: increment(lViewInc),
        loginCount: increment(lInc),
        byCountry: {
          [countryKey]: increment(params.addView ? 1 : 0),
        },
        byRegion: {
          [regionKey]: increment(params.addView ? 1 : 0),
        },
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    // Non-blocking analytics write
    console.debug('Daily stats update skipped:', err);
  }
}

async function upsertVisitorSession(params: {
  route: string;
  user: User | null;
  geo: { country: string; region: string };
  incrementView: boolean;
}): Promise<void> {
  const sessionId = getOrCreateSessionId();
  const ref = doc(db, 'visitorSessions', sessionId);
  const verifiedUid = params.user?.emailVerified ? params.user.uid : null;
  const createdFlag = memorySessionCreated || safeSessionGet(SESSION_CREATED_KEY) === '1';

  const safeRoute = (params.route || 'home').slice(0, 64);
  const referrerOrigin = sanitizeReferrerOrigin(
    typeof document !== 'undefined' ? document.referrer : '',
  );

  try {
    if (!createdFlag) {
      await setDoc(ref, {
        sessionId,
        firstSeenAt: serverTimestamp(),
        lastSeenAt: serverTimestamp(),
        pageViewsCount: 1,
        lastRoute: safeRoute,
        uid: verifiedUid,
        country: params.geo.country,
        region: params.geo.region,
        referrer: referrerOrigin,
      });
      memorySessionCreated = true;
      safeSessionSet(SESSION_CREATED_KEY, '1');
      return;
    }

    const updatePayload: Record<string, unknown> = {
      lastSeenAt: serverTimestamp(),
      lastRoute: safeRoute,
      country: params.geo.country,
      region: params.geo.region,
    };
    if (params.incrementView) {
      updatePayload.pageViewsCount = increment(1);
    }
    if (verifiedUid) {
      updatePayload.uid = verifiedUid;
    }
    await updateDoc(ref, updatePayload);
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    if (code === 'not-found') {
      try {
        await setDoc(ref, {
          sessionId,
          firstSeenAt: serverTimestamp(),
          lastSeenAt: serverTimestamp(),
          pageViewsCount: 1,
          lastRoute: safeRoute,
          uid: verifiedUid,
          country: params.geo.country,
          region: params.geo.region,
          referrer: referrerOrigin,
        });
        memorySessionCreated = true;
        safeSessionSet(SESSION_CREATED_KEY, '1');
      } catch {
        // Non-blocking analytics write
      }
    } else {
      console.debug('Visitor session update skipped:', err);
    }
  }
}

export async function recordLoginEvent(
  user: User,
  eventType: LoginEventType,
  options?: { providerOverride?: 'google' | 'password'; force?: boolean },
): Promise<void> {
  if (!user.emailVerified || !user.email) return;

  const dedupeKey = `${user.uid}:${eventType}`;
  if (!options?.force && eventType === 'login') {
    const prevRaw = safeSessionGet(LAST_LOGIN_KEY);
    if (prevRaw) {
      const [prevKey, prevTs] = prevRaw.split('|');
      const elapsed = Date.now() - Number(prevTs || 0);
      if (prevKey === dedupeKey && elapsed < 5 * 60 * 1000) {
        return;
      }
    }
  }

  const provider =
    options?.providerOverride ??
    getAuthProviderType((user.providerData ?? []).map((p) => p.providerId));
  const rawUa = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const geo = await resolveVisitorGeo();

  try {
    await addDoc(collection(db, 'users', user.uid, 'loginEvents'), {
      uid: user.uid,
      email: user.email.trim().slice(0, 120),
      provider,
      eventType,
      timestamp: serverTimestamp(),
      userAgent: sanitizeUserAgent(rawUa),
      deviceType: detectDeviceType(rawUa),
      country: geo.country,
      region: geo.region,
    });

    safeSessionSet(LAST_LOGIN_KEY, `${dedupeKey}|${Date.now()}`);

    if (eventType === 'login' || eventType === 'register') {
      await Promise.all([
        upsertVisitorSession({
          route: 'home',
          user,
          geo,
          incrementView: false,
        }),
        upsertDailyStatsCounter({
          country: geo.country,
          region: geo.region,
          addLogin: true,
        }),
      ]);
    }
  } catch (err) {
    console.debug('Login event write skipped:', err);
  }
}

export async function recordActivityEvent(params: {
  action: AnalyticsAction;
  route: string;
  user: User | null;
  componentId?: string | null;
  topicId?: string | null;
  throttleMs?: number;
}): Promise<void> {
  const windowMs =
    params.throttleMs ??
    (params.action === 'quiz_completed' ||
    params.action === 'assembly_step' ||
    params.action === 'ai_tutor_prompt'
      ? 1000
      : 15000);

  const key = `${params.action}:${params.route}:${params.componentId ?? ''}:${params.topicId ?? ''}`;
  if (shouldThrottleEvent(eventThrottleMap, key, windowMs)) return;

  const sessionId = getOrCreateSessionId();
  const verifiedUid = params.user?.emailVerified ? params.user.uid : null;
  const geo = await resolveVisitorGeo();

  try {
    await addDoc(collection(db, 'activityLogs'), {
      uid: verifiedUid,
      isAuthenticated: Boolean(verifiedUid),
      sessionId,
      action: params.action,
      route: (params.route || 'home').slice(0, 64),
      componentId: params.componentId ? params.componentId.slice(0, 40) : null,
      topicId: params.topicId ? params.topicId.slice(0, 40) : null,
      timestamp: serverTimestamp(),
      country: geo.country,
      region: geo.region,
    });
  } catch (err) {
    console.debug('Activity log write skipped:', err);
  }
}

export async function recordPageView(route: string, user: User | null): Promise<void> {
  const safeRoute = (route || 'home').slice(0, 64);
  if (shouldThrottleEvent(eventThrottleMap, `page_view:${safeRoute}`, 15000)) return;

  const geo = await resolveVisitorGeo();
  const dateKey = formatDateKey();
  const uniqueKey = `${DAILY_UNIQUE_PREFIX}${dateKey}`;
  const isNewDailySession = safeSessionGet(uniqueKey) !== '1';
  if (isNewDailySession) {
    safeSessionSet(uniqueKey, '1');
  }

  const verifiedUser = user?.emailVerified ? user : null;

  await Promise.all([
    upsertVisitorSession({
      route: safeRoute,
      user: verifiedUser,
      geo,
      incrementView: true,
    }),
    upsertDailyStatsCounter({
      country: geo.country,
      region: geo.region,
      addView: true,
      addUniqueSession: isNewDailySession,
      addLoggedInView: Boolean(verifiedUser),
    }),
    recordActivityEvent({
      action: safeRoute === 'lab3d' ? 'lab_entered' : 'page_view',
      route: safeRoute,
      user: verifiedUser,
      throttleMs: 0,
    }),
  ]);
}

// --- Admin Reader Types & Queries ---

export interface AdminLoginEventRecord {
  id: string;
  uid: string;
  email: string;
  provider: 'google' | 'password';
  eventType: LoginEventType;
  timestamp: string;
  userAgent: string;
  deviceType: DeviceType;
  country: string;
  region: string;
}

export interface AdminActivityLogRecord {
  id: string;
  uid: string | null;
  isAuthenticated: boolean;
  sessionId: string;
  action: AnalyticsAction;
  route: string;
  componentId: string | null;
  topicId: string | null;
  timestamp: string;
  country: string;
  region: string;
}

export interface AdminVisitorSessionRecord {
  id: string;
  sessionId: string;
  firstSeenAt: string;
  lastSeenAt: string;
  pageViewsCount: number;
  lastRoute: string;
  uid: string | null;
  country: string;
  region: string;
  referrer: string;
}

export interface AdminDailyStatsRecord {
  id: string;
  dateKey: string;
  totalViews: number;
  uniqueSessions: number;
  loggedInViews: number;
  loginCount: number;
  byCountry: Record<string, number>;
  byRegion: Record<string, number>;
  updatedAt: string;
}

export interface AdminAnalyticsBundle {
  loginEvents: AdminLoginEventRecord[];
  activityLogs: AdminActivityLogRecord[];
  visitorSessions: AdminVisitorSessionRecord[];
  dailyStats: AdminDailyStatsRecord[];
}

export async function loadAdminAnalyticsData(): Promise<AdminAnalyticsBundle> {
  const [loginSnap, activitySnap, sessionSnap, dailySnap] = await Promise.all([
    getDocs(query(collectionGroup(db, 'loginEvents'), limit(200))),
    getDocs(query(collection(db, 'activityLogs'), limit(300))),
    getDocs(query(collection(db, 'visitorSessions'), limit(200))),
    getDocs(query(collection(db, 'dailyStats'), limit(90))),
  ]);

  const loginEvents: AdminLoginEventRecord[] = loginSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid ?? ''),
        email: String(data.email ?? ''),
        provider: (data.provider === 'google' ? 'google' : 'password') as 'google' | 'password',
        eventType: (
          data.eventType === 'register' || data.eventType === 'logout' ? data.eventType : 'login'
        ) as LoginEventType,
        timestamp: timestampToIso(data.timestamp),
        userAgent: String(data.userAgent ?? ''),
        deviceType: (
          data.deviceType === 'mobile' || data.deviceType === 'tablet' ? data.deviceType : 'desktop'
        ) as DeviceType,
        country: sanitizeGeoLabel(data.country),
        region: sanitizeGeoLabel(data.region),
      };
    })
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const activityLogs: AdminActivityLogRecord[] = activitySnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: typeof data.uid === 'string' ? data.uid : null,
        isAuthenticated: Boolean(data.isAuthenticated),
        sessionId: String(data.sessionId ?? ''),
        action: String(data.action ?? 'page_view') as AnalyticsAction,
        route: String(data.route ?? 'home'),
        componentId: typeof data.componentId === 'string' ? data.componentId : null,
        topicId: typeof data.topicId === 'string' ? data.topicId : null,
        timestamp: timestampToIso(data.timestamp),
        country: sanitizeGeoLabel(data.country),
        region: sanitizeGeoLabel(data.region),
      };
    })
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const visitorSessions: AdminVisitorSessionRecord[] = sessionSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        sessionId: String(data.sessionId ?? d.id),
        firstSeenAt: timestampToIso(data.firstSeenAt),
        lastSeenAt: timestampToIso(data.lastSeenAt),
        pageViewsCount: Number(data.pageViewsCount ?? 1),
        lastRoute: String(data.lastRoute ?? 'home'),
        uid: typeof data.uid === 'string' ? data.uid : null,
        country: sanitizeGeoLabel(data.country),
        region: sanitizeGeoLabel(data.region),
        referrer: String(data.referrer ?? ''),
      };
    })
    .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt));

  const dailyStats: AdminDailyStatsRecord[] = dailySnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        dateKey: String(data.dateKey ?? d.id),
        totalViews: Number(data.totalViews ?? 0),
        uniqueSessions: Number(data.uniqueSessions ?? 0),
        loggedInViews: Number(data.loggedInViews ?? 0),
        loginCount: Number(data.loginCount ?? 0),
        byCountry:
          data.byCountry && typeof data.byCountry === 'object'
            ? (data.byCountry as Record<string, number>)
            : {},
        byRegion:
          data.byRegion && typeof data.byRegion === 'object'
            ? (data.byRegion as Record<string, number>)
            : {},
        updatedAt: timestampToIso(data.updatedAt),
      };
    })
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  return { loginEvents, activityLogs, visitorSessions, dailyStats };
}

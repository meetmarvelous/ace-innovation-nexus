// First-party, privacy-friendly site analytics.
// Sends page views, time on page, scroll depth and lead clicks to the
// Supabase `site_events` table (see doc/supabase_site_analytics.sql).
// No IP address, name or email is collected; visitors are a random ID.

import { supabaseUrl, supabaseAnonKey, isSupabaseConfigured } from './supabase';

const VISITOR_KEY = 'ace_vid';
const SESSION_KEY = 'ace_sid';
const SESSION_SEEN_KEY = 'ace_sid_seen';
export const OPT_OUT_KEY = 'ace_no_track';
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

type EventName = 'page_view' | 'engagement' | 'lead_click' | 'form_submit' | 'outbound_click';

interface PageState {
  path: string;
  title: string;
  postSlug: string | null;
  visibleSince: number | null;
  visibleMs: number;
  maxScroll: number;
}

let current: PageState | null = null;
let listenersAttached = false;
let isNewVisitor = false;

// Rough country from the browser's time zone (no IP lookup needed).
const TZ_COUNTRY: Record<string, string> = {
  'Africa/Lagos': 'Nigeria', 'Africa/Accra': 'Ghana', 'Africa/Nairobi': 'Kenya', 'Africa/Johannesburg': 'South Africa',
  'Africa/Cairo': 'Egypt', 'Africa/Casablanca': 'Morocco', 'Africa/Abidjan': "Côte d'Ivoire", 'Africa/Dakar': 'Senegal',
  'Africa/Kigali': 'Rwanda', 'Africa/Kampala': 'Uganda', 'Africa/Dar_es_Salaam': 'Tanzania', 'Africa/Addis_Ababa': 'Ethiopia',
  'Africa/Douala': 'Cameroon', 'Africa/Porto-Novo': 'Benin', 'Africa/Lome': 'Togo', 'Africa/Kinshasa': 'DR Congo',
  'Europe/London': 'United Kingdom', 'Europe/Dublin': 'Ireland', 'Europe/Paris': 'France', 'Europe/Berlin': 'Germany',
  'Europe/Amsterdam': 'Netherlands', 'Europe/Madrid': 'Spain', 'Europe/Rome': 'Italy', 'Europe/Brussels': 'Belgium',
  'America/New_York': 'United States', 'America/Chicago': 'United States', 'America/Denver': 'United States',
  'America/Los_Angeles': 'United States', 'America/Phoenix': 'United States', 'America/Toronto': 'Canada',
  'America/Vancouver': 'Canada', 'America/Sao_Paulo': 'Brazil', 'Asia/Dubai': 'United Arab Emirates',
  'Asia/Kolkata': 'India', 'Asia/Calcutta': 'India', 'Asia/Shanghai': 'China', 'Asia/Singapore': 'Singapore',
  'Asia/Tokyo': 'Japan', 'Asia/Riyadh': 'Saudi Arabia', 'Australia/Sydney': 'Australia',
};

function randomId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function safeStorage(kind: 'local' | 'session'): Storage | null {
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function getVisitorId(): string {
  const ls = safeStorage('local');
  let id = ls?.getItem(VISITOR_KEY);
  if (!id) {
    id = randomId();
    ls?.setItem(VISITOR_KEY, id);
    isNewVisitor = true;
  }
  return id;
}

function getSessionId(): string {
  const ls = safeStorage('local');
  const now = Date.now();
  const lastSeen = Number(ls?.getItem(SESSION_SEEN_KEY) || 0);
  let id = ls?.getItem(SESSION_KEY);
  if (!id || now - lastSeen > SESSION_TIMEOUT_MS) {
    id = randomId();
    ls?.setItem(SESSION_KEY, id);
  }
  ls?.setItem(SESSION_SEEN_KEY, String(now));
  return id;
}

function parseUserAgent() {
  const ua = navigator.userAgent;
  const isTablet = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua) ||
    (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const isMobile = !isTablet && /Mobi|iPhone|iPod|Android.*Mobile|Opera Mini|IEMobile/i.test(ua);
  const device = isTablet ? 'Tablet' : isMobile ? 'Mobile' : 'Desktop';

  let browser = 'Other';
  if (/OPR\/|Opera/.test(ua)) browser = 'Opera';
  else if (/OPiOS|Opera Mini/.test(ua)) browser = 'Opera Mini';
  else if (/Edg\//.test(ua)) browser = 'Edge';
  else if (/SamsungBrowser/.test(ua)) browser = 'Samsung Internet';
  else if (/UCBrowser/.test(ua)) browser = 'UC Browser';
  else if (/FBAN|FBAV|Instagram/.test(ua)) browser = 'In-app (Facebook/Instagram)';
  else if (/Firefox|FxiOS/.test(ua)) browser = 'Firefox';
  else if (/Chrome|CriOS/.test(ua)) browser = 'Chrome';
  else if (/Safari/.test(ua)) browser = 'Safari';

  let os = 'Other';
  if (/Android/.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) os = 'iOS';
  else if (/Windows/.test(ua)) os = 'Windows';
  else if (/Mac OS X/.test(ua)) os = 'macOS';
  else if (/CrOS/.test(ua)) os = 'ChromeOS';
  else if (/Linux/.test(ua)) os = 'Linux';

  return { device, browser, os };
}

function isBot() {
  return Boolean((navigator as Navigator & { webdriver?: boolean }).webdriver) ||
    /bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|whatsapp/i.test(navigator.userAgent);
}

export function isTrackingDisabled(): boolean {
  return safeStorage('local')?.getItem(OPT_OUT_KEY) === '1';
}

export function setTrackingDisabled(disabled: boolean) {
  const ls = safeStorage('local');
  if (disabled) ls?.setItem(OPT_OUT_KEY, '1');
  else ls?.removeItem(OPT_OUT_KEY);
}

/**
 * The first time an admin signs in on a browser, stop counting that browser's
 * visits. Returns whether tracking is now disabled.
 */
export function applyAdminTrackingDefault(): boolean {
  const ls = safeStorage('local');
  if (ls && !ls.getItem('ace_no_track_default_applied')) {
    setTrackingDisabled(true);
    ls.setItem('ace_no_track_default_applied', '1');
  }
  return isTrackingDisabled();
}

function shouldTrack(path: string) {
  if (!isSupabaseConfigured || typeof window === 'undefined') return false;
  if (path.startsWith('/admin')) return false;
  if (isTrackingDisabled() || isBot()) return false;
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') return false;
  return true;
}

function referrerDomain(): string | null {
  if (!document.referrer) return null;
  try {
    const host = new URL(document.referrer).hostname.replace(/^www\./, '');
    return host === window.location.hostname.replace(/^www\./, '') ? null : host;
  } catch {
    return null;
  }
}

// Session-level details (source, UTM) are captured once per page load.
let landingContext: { referrer: string | null; utm_source: string | null; utm_medium: string | null; utm_campaign: string | null } | null = null;

function getLandingContext() {
  if (!landingContext) {
    const params = new URLSearchParams(window.location.search);
    landingContext = {
      referrer: referrerDomain(),
      utm_source: params.get('utm_source'),
      utm_medium: params.get('utm_medium'),
      utm_campaign: params.get('utm_campaign'),
    };
  }
  return landingContext;
}

function send(event: EventName, extra: Record<string, unknown> = {}, pathOverride?: string) {
  const path = pathOverride ?? window.location.pathname;
  if (!shouldTrack(path)) return;

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  const { device, browser, os } = parseUserAgent();
  const body = {
    event,
    path,
    page_title: (current?.path === path ? current.title : document.title).slice(0, 300),
    post_slug: current?.path === path ? current.postSlug : null,
    visitor_id: getVisitorId(),
    session_id: getSessionId(),
    is_new_visitor: isNewVisitor,
    ...getLandingContext(),
    device,
    browser,
    os,
    screen_w: window.screen?.width || null,
    language: (navigator.language || '').slice(0, 20),
    timezone: tz,
    country: TZ_COUNTRY[tz] || null,
    ...extra,
  };

  try {
    // keepalive lets the request finish even while the tab is closing
    fetch(`${supabaseUrl}/rest/v1/site_events`, {
      method: 'POST',
      keepalive: true,
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(body),
    }).catch(() => {});
  } catch {
    /* analytics must never break the site */
  }
}

function scrollPercent() {
  const doc = document.documentElement;
  const max = doc.scrollHeight - window.innerHeight;
  if (max <= 0) return 100;
  return Math.min(100, Math.round((window.scrollY / max) * 100));
}

function flushEngagement() {
  if (!current) return;
  if (current.visibleSince !== null) {
    current.visibleMs += Date.now() - current.visibleSince;
    current.visibleSince = document.visibilityState === 'visible' ? Date.now() : null;
  }
  // Ignore accidental bounces under one second.
  if (current.visibleMs >= 1000) {
    send('engagement', { duration_ms: Math.min(current.visibleMs, 60 * 60 * 1000), max_scroll: current.maxScroll }, current.path);
  }
  current.visibleMs = 0;
}

function onScroll() {
  if (current) current.maxScroll = Math.max(current.maxScroll, scrollPercent());
}

function onVisibility() {
  if (!current) return;
  if (document.visibilityState === 'hidden') {
    flushEngagement();
    current.visibleSince = null;
  } else if (current.visibleSince === null) {
    current.visibleSince = Date.now();
  }
}

function onClick(e: MouseEvent) {
  const a = (e.target as HTMLElement | null)?.closest?.('a') as HTMLAnchorElement | null;
  if (!a || !a.href) return;
  const href = a.href;
  if (href.startsWith('tel:')) send('lead_click', { label: 'phone' });
  else if (href.startsWith('mailto:')) send('lead_click', { label: 'email' });
  else if (/wa\.me|whatsapp\.com/i.test(href)) send('lead_click', { label: 'whatsapp' });
  else {
    try {
      const url = new URL(href);
      if (url.hostname !== window.location.hostname) {
        send('outbound_click', { label: url.hostname.replace(/^www\./, '').slice(0, 200) });
      }
    } catch { /* ignore */ }
  }
}

function attachListeners() {
  if (listenersAttached) return;
  listenersAttached = true;
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', flushEngagement);
  document.addEventListener('click', onClick, true);
}

/**
 * Record a page view. Call on every route change.
 * Pass `postSlug` on blog post pages so per-post views are counted.
 */
export function trackSitePageView(options: { postSlug?: string | null; title?: string } = {}) {
  if (typeof window === 'undefined') return;
  const path = window.location.pathname;
  if (current && current.path !== path) flushEngagement();
  if (current && current.path === path && current.postSlug === (options.postSlug ?? null)) return;

  current = {
    path,
    title: options.title || document.title,
    postSlug: options.postSlug ?? null,
    visibleSince: document.visibilityState === 'visible' ? Date.now() : null,
    visibleMs: 0,
    maxScroll: 0,
  };
  attachListeners();
  send('page_view');
  isNewVisitor = false; // only the first hit of a brand-new visitor counts as "new"
}

/** Record a completed consultation/contact form. */
export function trackSiteFormSubmit(label: string) {
  send('form_submit', { label: label.slice(0, 200) });
}

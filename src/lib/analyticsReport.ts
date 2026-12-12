// Turns raw `site_events` rows into the numbers shown on the admin
// Analytics dashboard. Pure functions: no network, easy to test.

export interface SiteEvent {
  id?: number;
  created_at: string;
  event: 'page_view' | 'engagement' | 'lead_click' | 'form_submit' | 'outbound_click' | string;
  path: string | null;
  page_title: string | null;
  post_slug: string | null;
  visitor_id: string | null;
  session_id: string | null;
  is_new_visitor: boolean | null;
  referrer: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  device: string | null;
  browser: string | null;
  os: string | null;
  screen_w: number | null;
  language: string | null;
  timezone: string | null;
  country: string | null;
  duration_ms: number | null;
  max_scroll: number | null;
  label: string | null;
}

export interface Kpis {
  pageViews: number;
  visitors: number;
  newVisitors: number;
  returningVisitors: number;
  sessions: number;
  pagesPerSession: number;
  bounceRate: number;        // % of sessions with a single page view
  avgTimeOnPageSec: number;  // average visible time per page
  avgSessionSec: number;     // average total visible time per session
  avgScroll: number;         // average deepest scroll, %
  leadActions: number;       // WhatsApp/phone/email clicks + form submits
  conversionRate: number;    // % of sessions with at least one lead action
}

export interface CountRow { key: string; count: number; share: number }

export interface PageRow {
  path: string;
  title: string;
  views: number;
  visitors: number;
  avgTimeSec: number;
  avgScroll: number;
  entries: number;
  exits: number;
}

export interface PostRow {
  slug: string;
  views: number;
  visitors: number;
  avgTimeSec: number;
  avgScroll: number;
  readThrough: number;   // % of engaged views that scrolled 75%+
  leadSessions: number;  // sessions that read the post and then took a lead action
  lastViewed: string | null;
}

/** `date` is YYYY-MM-DD for daily buckets, or YYYY-MM-DDTHH for hourly buckets. */
export interface DayPoint { date: string; views: number; visitors: number }

export interface Report {
  kpis: Kpis;
  previous: Kpis;
  daily: DayPoint[];
  pages: PageRow[];
  posts: PostRow[];
  channels: CountRow[];
  referrers: CountRow[];
  campaigns: CountRow[];
  devices: CountRow[];
  browsers: CountRow[];
  os: CountRow[];
  countries: CountRow[];
  languages: CountRow[];
  leadTypes: CountRow[];
  outbound: CountRow[];
  heatmap: number[][]; // [weekday 0=Mon..6][hour 0..23] page views
  recent: SiteEvent[];
}

const SEARCH = /(^|\.)(google\.|bing\.com|yahoo\.|duckduckgo\.com|yandex\.|baidu\.com|ecosia\.org|search\.brave\.com)/i;
const SOCIAL = /(^|\.)(facebook\.com|fb\.com|fb\.me|instagram\.com|l\.instagram\.com|t\.co|x\.com|twitter\.com|linkedin\.com|lnkd\.in|tiktok\.com|youtube\.com|youtu\.be|pinterest\.|reddit\.com|whatsapp\.com|wa\.me|threads\.net|snapchat\.com|nairaland\.com)$/i;
const AI = /(^|\.)(chatgpt\.com|chat\.openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com|bard\.google\.com|you\.com|phind\.com|meta\.ai|deepseek\.com|grok\.com)$/i;

/** Marketing channel for a session's first hit. */
export function classifyChannel(e: Pick<SiteEvent, 'referrer' | 'utm_source' | 'utm_medium'>): string {
  const medium = (e.utm_medium || '').toLowerCase();
  const source = (e.utm_source || '').toLowerCase();
  if (medium && /cpc|ppc|paid|ads?$/.test(medium)) return 'Paid ads';
  if (medium === 'email' || source === 'newsletter') return 'Email';
  const ref = (e.referrer || '').toLowerCase();
  if (AI.test(ref) || /chatgpt|perplexity|claude|gemini|copilot/.test(source)) return 'AI assistants';
  if (SEARCH.test(ref)) return 'Organic search';
  if (SOCIAL.test(ref) || /facebook|instagram|twitter|linkedin|tiktok|whatsapp|youtube|^x$/.test(source)) return 'Social';
  if (ref) return 'Referral';
  if (source) return 'Campaign / other';
  return 'Direct';
}

const sec = (ms: number) => Math.round(ms / 1000);
const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : 0);

function countRows(map: Map<string, number>, total: number, limit = 10): CountRow[] {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, count]) => ({ key, count, share: pct(count, total) }));
}

/** Counts unique visitors per value of `pick`. */
function visitorBreakdown(views: SiteEvent[], pick: (e: SiteEvent) => string | null | undefined, limit = 10): CountRow[] {
  const sets = new Map<string, Set<string>>();
  const all = new Set<string>();
  for (const e of views) {
    const v = e.visitor_id || 'unknown';
    all.add(v);
    const key = pick(e) || 'Unknown';
    if (!sets.has(key)) sets.set(key, new Set());
    sets.get(key)!.add(v);
  }
  const counts = new Map([...sets.entries()].map(([k, s]) => [k, s.size]));
  return countRows(counts, all.size, limit);
}

export function computeKpis(events: SiteEvent[]): Kpis {
  const views = events.filter(e => e.event === 'page_view');
  const engagement = events.filter(e => e.event === 'engagement');
  const leads = events.filter(e => e.event === 'lead_click' || e.event === 'form_submit');

  const visitors = new Set(views.map(e => e.visitor_id || 'unknown'));
  const newVisitors = new Set(views.filter(e => e.is_new_visitor).map(e => e.visitor_id || 'unknown'));

  const viewsPerSession = new Map<string, number>();
  for (const e of views) viewsPerSession.set(e.session_id || 'unknown', (viewsPerSession.get(e.session_id || 'unknown') || 0) + 1);
  const sessions = viewsPerSession.size;
  const bounced = [...viewsPerSession.values()].filter(n => n === 1).length;

  const timePerSession = new Map<string, number>();
  let totalMs = 0;
  let scrollSum = 0;
  for (const e of engagement) {
    const ms = e.duration_ms || 0;
    totalMs += ms;
    scrollSum += e.max_scroll || 0;
    timePerSession.set(e.session_id || 'unknown', (timePerSession.get(e.session_id || 'unknown') || 0) + ms);
  }
  const leadSessions = new Set(leads.map(e => e.session_id || 'unknown'));

  return {
    pageViews: views.length,
    visitors: visitors.size,
    newVisitors: newVisitors.size,
    returningVisitors: Math.max(0, visitors.size - newVisitors.size),
    sessions,
    pagesPerSession: sessions ? Math.round((views.length / sessions) * 10) / 10 : 0,
    bounceRate: pct(bounced, sessions),
    avgTimeOnPageSec: engagement.length ? sec(totalMs / engagement.length) : 0,
    avgSessionSec: sessions ? sec(totalMs / sessions) : 0,
    avgScroll: engagement.length ? Math.round(scrollSum / engagement.length) : 0,
    leadActions: leads.length,
    conversionRate: pct([...leadSessions].filter(s => viewsPerSession.has(s)).length, sessions),
  };
}

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function hourKey(d: Date) {
  return `${dayKey(d)}T${String(d.getHours()).padStart(2, '0')}`;
}

export function buildReport(allEvents: SiteEvent[], start: Date, end: Date, prevStart: Date): Report {
  const inRange = allEvents.filter(e => { const t = new Date(e.created_at); return t >= start && t < end; });
  const prev = allEvents.filter(e => { const t = new Date(e.created_at); return t >= prevStart && t < start; });

  const views = inRange.filter(e => e.event === 'page_view').sort((a, b) => a.created_at.localeCompare(b.created_at));
  const engagement = inRange.filter(e => e.event === 'engagement');
  const leads = inRange.filter(e => e.event === 'lead_click' || e.event === 'form_submit');

  // ---- trend: hourly for ranges up to 36h, otherwise daily (local time) ----
  const hourly = end.getTime() - start.getTime() <= 36 * 3600 * 1000;
  const bucketKey = hourly ? hourKey : dayKey;
  const dayViews = new Map<string, number>();
  const dayVisitors = new Map<string, Set<string>>();
  for (const e of views) {
    const k = bucketKey(new Date(e.created_at));
    dayViews.set(k, (dayViews.get(k) || 0) + 1);
    if (!dayVisitors.has(k)) dayVisitors.set(k, new Set());
    dayVisitors.get(k)!.add(e.visitor_id || 'unknown');
  }
  const daily: DayPoint[] = [];
  const cursor = hourly
    ? new Date(start.getFullYear(), start.getMonth(), start.getDate(), start.getHours())
    : new Date(start.getFullYear(), start.getMonth(), start.getDate());
  while (cursor < end) {
    const k = bucketKey(cursor);
    daily.push({ date: k, views: dayViews.get(k) || 0, visitors: dayVisitors.get(k)?.size || 0 });
    if (hourly) cursor.setHours(cursor.getHours() + 1);
    else cursor.setDate(cursor.getDate() + 1);
  }

  // ---- sessions: entry/exit pages and channel ----
  const sessionViews = new Map<string, SiteEvent[]>();
  for (const e of views) {
    const s = e.session_id || 'unknown';
    if (!sessionViews.has(s)) sessionViews.set(s, []);
    sessionViews.get(s)!.push(e);
  }
  const entries = new Map<string, number>();
  const exits = new Map<string, number>();
  const channelCounts = new Map<string, number>();
  const referrerCounts = new Map<string, number>();
  const campaignCounts = new Map<string, number>();
  for (const list of sessionViews.values()) {
    const first = list[0];
    const last = list[list.length - 1];
    entries.set(first.path || '/', (entries.get(first.path || '/') || 0) + 1);
    exits.set(last.path || '/', (exits.get(last.path || '/') || 0) + 1);
    const ch = classifyChannel(first);
    channelCounts.set(ch, (channelCounts.get(ch) || 0) + 1);
    if (first.referrer) referrerCounts.set(first.referrer, (referrerCounts.get(first.referrer) || 0) + 1);
    if (first.utm_campaign || first.utm_source) {
      const key = [first.utm_source, first.utm_medium, first.utm_campaign].filter(Boolean).join(' / ');
      campaignCounts.set(key, (campaignCounts.get(key) || 0) + 1);
    }
  }
  const sessionCount = sessionViews.size;

  // ---- pages ----
  const pageMap = new Map<string, { title: string; views: number; visitors: Set<string>; ms: number; scroll: number; eng: number }>();
  for (const e of views) {
    const p = e.path || '/';
    if (!pageMap.has(p)) pageMap.set(p, { title: e.page_title || p, views: 0, visitors: new Set(), ms: 0, scroll: 0, eng: 0 });
    const r = pageMap.get(p)!;
    r.views++;
    r.visitors.add(e.visitor_id || 'unknown');
    if (e.page_title) r.title = e.page_title;
  }
  for (const e of engagement) {
    const r = pageMap.get(e.path || '/');
    if (!r) continue;
    r.ms += e.duration_ms || 0;
    r.scroll += e.max_scroll || 0;
    r.eng++;
  }
  const pages: PageRow[] = [...pageMap.entries()]
    .map(([path, r]) => ({
      path,
      title: r.title,
      views: r.views,
      visitors: r.visitors.size,
      avgTimeSec: r.eng ? sec(r.ms / r.eng) : 0,
      avgScroll: r.eng ? Math.round(r.scroll / r.eng) : 0,
      entries: entries.get(path) || 0,
      exits: exits.get(path) || 0,
    }))
    .sort((a, b) => b.views - a.views);

  // ---- blog posts ----
  const leadSessionSet = new Set(leads.map(e => e.session_id || 'unknown'));
  const postMap = new Map<string, { views: number; visitors: Set<string>; sessions: Set<string>; ms: number; scroll: number; eng: number; deep: number; last: string | null }>();
  for (const e of views) {
    if (!e.post_slug) continue;
    if (!postMap.has(e.post_slug)) postMap.set(e.post_slug, { views: 0, visitors: new Set(), sessions: new Set(), ms: 0, scroll: 0, eng: 0, deep: 0, last: null });
    const r = postMap.get(e.post_slug)!;
    r.views++;
    r.visitors.add(e.visitor_id || 'unknown');
    r.sessions.add(e.session_id || 'unknown');
    if (!r.last || e.created_at > r.last) r.last = e.created_at;
  }
  for (const e of engagement) {
    if (!e.post_slug) continue;
    const r = postMap.get(e.post_slug);
    if (!r) continue;
    r.ms += e.duration_ms || 0;
    r.scroll += e.max_scroll || 0;
    r.eng++;
    if ((e.max_scroll || 0) >= 75) r.deep++;
  }
  const posts: PostRow[] = [...postMap.entries()]
    .map(([slug, r]) => ({
      slug,
      views: r.views,
      visitors: r.visitors.size,
      avgTimeSec: r.eng ? sec(r.ms / r.eng) : 0,
      avgScroll: r.eng ? Math.round(r.scroll / r.eng) : 0,
      readThrough: pct(r.deep, r.eng),
      leadSessions: [...r.sessions].filter(s => leadSessionSet.has(s)).length,
      lastViewed: r.last,
    }))
    .sort((a, b) => b.views - a.views);

  // ---- heatmap: weekday x hour ----
  const heatmap = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const e of views) {
    const d = new Date(e.created_at);
    heatmap[(d.getDay() + 6) % 7][d.getHours()]++;
  }

  // ---- leads & outbound ----
  const leadMap = new Map<string, number>();
  for (const e of leads) {
    const key = e.event === 'form_submit' ? 'Consultation form'
      : e.label === 'whatsapp' ? 'WhatsApp click'
      : e.label === 'phone' ? 'Phone call click'
      : e.label === 'email' ? 'Email click' : (e.label || 'Other');
    leadMap.set(key, (leadMap.get(key) || 0) + 1);
  }
  const outboundMap = new Map<string, number>();
  const outboundEvents = inRange.filter(e => e.event === 'outbound_click');
  for (const e of outboundEvents) outboundMap.set(e.label || 'unknown', (outboundMap.get(e.label || 'unknown') || 0) + 1);

  return {
    kpis: computeKpis(inRange),
    previous: computeKpis(prev),
    daily,
    pages,
    posts,
    channels: countRows(channelCounts, sessionCount, 10),
    referrers: countRows(referrerCounts, sessionCount, 10),
    campaigns: countRows(campaignCounts, sessionCount, 10),
    devices: visitorBreakdown(views, e => e.device),
    browsers: visitorBreakdown(views, e => e.browser, 8),
    os: visitorBreakdown(views, e => e.os, 8),
    countries: visitorBreakdown(views, e => e.country || (e.timezone ? `Other (${e.timezone})` : null), 10),
    languages: visitorBreakdown(views, e => (e.language || '').split('-')[0].toLowerCase() || null, 8),
    leadTypes: countRows(leadMap, leads.length, 10),
    outbound: countRows(outboundMap, outboundEvents.length, 8),
    heatmap,
    recent: [...views].reverse().slice(0, 25),
  };
}

/** CSV of the raw events, for spreadsheets. */
export function eventsToCsv(events: SiteEvent[]): string {
  const cols: (keyof SiteEvent)[] = ['created_at', 'event', 'path', 'page_title', 'post_slug', 'visitor_id', 'session_id', 'is_new_visitor',
    'referrer', 'utm_source', 'utm_medium', 'utm_campaign', 'device', 'browser', 'os', 'country', 'language', 'duration_ms', 'max_scroll', 'label'];
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(','), ...events.map(e => cols.map(c => esc(e[c])).join(','))].join('\n');
}

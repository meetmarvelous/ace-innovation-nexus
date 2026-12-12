import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowUpRight, Download, Eye, Loader2, Minus, MousePointerClick,
  RefreshCw, Users, Clock, Layers, LogOut as ExitIcon, Target, Percent, Radio, Database, Table2, LineChart,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { buildReport, eventsToCsv, Kpis, CountRow, Report, SiteEvent, DayPoint } from '../../lib/analyticsReport';
import { applyAdminTrackingDefault, setTrackingDisabled } from '../../lib/siteTracker';
import { InsightArticle } from '../../types';

// Chart colors (validated with the dataviz palette checker against white):
// slot 1 = brand blue, slot 2 = orange. Text always uses slate inks.
const SERIES_VIEWS = '#004aad';
const SERIES_VISITORS = '#f47230';
// Sequential blue ramp (light -> dark) for the heatmap.
const SEQ = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];

type RangeKey = 'today' | '7d' | '30d' | '90d';
const RANGES: { key: RangeKey; label: string; days: number }[] = [
  { key: 'today', label: 'Today', days: 1 },
  { key: '7d', label: '7 days', days: 7 },
  { key: '30d', label: '30 days', days: 30 },
  { key: '90d', label: '90 days', days: 90 },
];

const PAGE_SIZE = 1000;
const MAX_ROWS = 60000;

interface SubmissionLite { created_at: string; service_requested?: string }

interface Props {
  posts: InsightArticle[];
  submissions: SubmissionLite[];
}

function rangeBounds(key: RangeKey) {
  const now = new Date();
  const end = new Date(now.getTime() + 60 * 1000);
  let start: Date;
  if (key === 'today') start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  else {
    const days = RANGES.find(r => r.key === key)!.days;
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));
  }
  const span = end.getTime() - start.getTime();
  const prevStart = new Date(start.getTime() - span);
  return { start, end, prevStart };
}

const fmt = (n: number) => n.toLocaleString('en-US');
function fmtDuration(totalSec: number) {
  if (!totalSec) return '0s';
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return m ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}
function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

// ---------------------------------------------------------------------------
// Small building blocks
// ---------------------------------------------------------------------------

function Card({ title, subtitle, children, className = '', action }: { title: string; subtitle?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={`rounded-2xl bg-white border border-slate-200 shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-black text-slate-900 font-display">{title}</h3>
          {subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Empty({ text = 'No data in this period yet.' }: { text?: string }) {
  return <p className="text-xs text-slate-400 py-6 text-center">{text}</p>;
}

function Delta({ now, prev, lowerIsBetter = false, suffix = '%' }: { now: number; prev: number; lowerIsBetter?: boolean; suffix?: string }) {
  if (!prev && !now) return <span className="text-[11px] text-slate-400">No change</span>;
  if (!prev) return <span className="text-[11px] text-slate-500">New this period</span>;
  const change = suffix === 'pts' ? Math.round((now - prev) * 10) / 10 : Math.round(((now - prev) / prev) * 1000) / 10;
  if (change === 0) {
    return <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-500"><Minus className="h-3 w-3" />No change</span>;
  }
  const up = change > 0;
  const good = lowerIsBetter ? !up : up;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 text-[11px] font-bold ${good ? 'text-emerald-700' : 'text-red-600'}`}>
      <Icon className="h-3 w-3" />
      {up ? '+' : ''}{change}{suffix === 'pts' ? ' pts' : '%'}
      <span className="font-normal text-slate-500 ml-1">vs previous</span>
    </span>
  );
}

function KpiTile({ icon: Icon, label, value, delta, hint }: { icon: React.ElementType; label: string; value: string; delta: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-4" title={hint}>
      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
        <Icon className="h-3.5 w-3.5 text-[#004aad]" />
        {label}
      </div>
      <div className="mt-2 text-2xl sm:text-3xl font-black text-slate-900 font-display tabular-nums">{value}</div>
      <div className="mt-1">{delta}</div>
    </div>
  );
}

/** Horizontal bar list: one series, values always visible. */
function BarList({ rows, unit = 'visitors', empty }: { rows: CountRow[]; unit?: string; empty?: string }) {
  if (!rows.length) return <Empty text={empty} />;
  const max = Math.max(...rows.map(r => r.count), 1);
  return (
    <ul className="space-y-2">
      {rows.map(r => (
        <li key={r.key} className="group" title={`${r.key}: ${fmt(r.count)} ${unit} (${r.share}%)`}>
          <div className="flex items-baseline justify-between gap-3 text-xs">
            <span className="truncate font-semibold text-slate-700 group-hover:text-slate-900">{r.key}</span>
            <span className="shrink-0 tabular-nums text-slate-900 font-bold">
              {fmt(r.count)} <span className="font-normal text-slate-500">· {r.share}%</span>
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full transition-all group-hover:brightness-110"
              style={{ width: `${Math.max(2, (r.count / max) * 100)}%`, background: SERIES_VIEWS }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Trend chart: two series on one count axis, crosshair tooltip, table view.
// ---------------------------------------------------------------------------
function bucketLabel(key: string, long = false) {
  if (key.includes('T')) return `${key.slice(11)}:00`;
  const d = new Date(`${key}T12:00:00`);
  return d.toLocaleDateString('en-US', long ? { weekday: 'short', month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric' });
}

function niceMax(v: number) {
  if (v <= 4) return 4;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const steps = [1, 2, 2.5, 5, 10];
  for (const s of steps) if (s * pow >= v) return s * pow;
  return 10 * pow;
}

function TrendChart({ data }: { data: DayPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);
  const W = 760, H = 240, padL = 40, padR = 70, padT = 12, padB = 28;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const maxY = niceMax(Math.max(1, ...data.map(d => Math.max(d.views, d.visitors))));
  const x = (i: number) => padL + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => padT + innerH - (v / maxY) * innerH;
  const line = (key: 'views' | 'visitors') => data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(' ');
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(t => Math.round(maxY * t));
  const labelEvery = Math.max(1, Math.ceil(data.length / 7));
  const last = data[data.length - 1];

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const i = data.length <= 1 ? 0 : Math.round(((px - padL) / innerW) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };

  const toggle = (
    <button
      type="button"
      onClick={() => setAsTable(t => !t)}
      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
    >
      {asTable ? <LineChart className="h-3.5 w-3.5" /> : <Table2 className="h-3.5 w-3.5" />}
      {asTable ? 'Chart' : 'Table'}
    </button>
  );

  return (
    <Card title="Traffic over time" subtitle="Page views and unique visitors" action={toggle}>
      {/* Legend */}
      <div className="flex items-center gap-4 text-[11px] text-slate-600 mb-2">
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded" style={{ background: SERIES_VIEWS }} />Page views</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded" style={{ background: SERIES_VISITORS }} />Visitors</span>
      </div>
      {asTable ? (
        <div className="max-h-64 overflow-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-white text-slate-500 text-left">
              <tr><th className="py-1.5 font-bold">Date</th><th className="py-1.5 font-bold text-right">Page views</th><th className="py-1.5 font-bold text-right">Visitors</th></tr>
            </thead>
            <tbody>
              {data.map(d => (
                <tr key={d.date} className="border-t border-slate-100">
                  <td className="py-1.5 text-slate-700">{bucketLabel(d.date, true)}</td>
                  <td className="py-1.5 text-right tabular-nums">{fmt(d.views)}</td>
                  <td className="py-1.5 text-right tabular-nums">{fmt(d.visitors)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none" role="img"
            aria-label="Line chart of page views and visitors over time"
            onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
            {ticks.map(t => (
              <g key={t}>
                <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeWidth={1} />
                <text x={padL - 8} y={y(t) + 3} textAnchor="end" fontSize={10} fill="#64748b">{fmt(t)}</text>
              </g>
            ))}
            {data.map((d, i) => (i % labelEvery === 0 || i === data.length - 1) && (
              <text key={d.date} x={x(i)} y={H - 8} textAnchor="middle" fontSize={10} fill="#64748b">{bucketLabel(d.date)}</text>
            ))}
            <path d={line('views')} fill="none" stroke={SERIES_VIEWS} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            <path d={line('visitors')} fill="none" stroke={SERIES_VISITORS} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {/* Direct labels at the line ends */}
            {last && (() => {
              const yv = y(last.views), yu = y(last.visitors);
              const apart = Math.abs(yv - yu) >= 14;
              const yvl = apart ? yv : Math.min(yv, yu) - 7;
              const yul = apart ? yu : Math.max(yv, yu) + 7;
              return (
                <>
                  <text x={x(data.length - 1) + 8} y={yvl + 3} fontSize={10} fill="#0f172a" fontWeight={700}>{fmt(last.views)} {last.views === 1 ? 'view' : 'views'}</text>
                  <text x={x(data.length - 1) + 8} y={yul + 3} fontSize={10} fill="#0f172a" fontWeight={700}>{fmt(last.visitors)} {last.visitors === 1 ? 'visitor' : 'visitors'}</text>
                </>
              );
            })()}
            {hover !== null && data[hover] && (
              <g>
                <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + innerH} stroke="#94a3b8" strokeWidth={1} strokeDasharray="3 3" />
                <circle cx={x(hover)} cy={y(data[hover].views)} r={4} fill={SERIES_VIEWS} stroke="#fff" strokeWidth={2} />
                <circle cx={x(hover)} cy={y(data[hover].visitors)} r={4} fill={SERIES_VISITORS} stroke="#fff" strokeWidth={2} />
              </g>
            )}
          </svg>
          {hover !== null && data[hover] && (
            <div
              className="pointer-events-none absolute top-2 rounded-xl bg-white border border-slate-200 shadow-lg px-3 py-2 text-xs"
              style={{ left: `${Math.min(70, Math.max(2, (x(hover) / W) * 100 - 10))}%` }}
            >
              <div className="font-bold text-slate-900 mb-1">{bucketLabel(data[hover].date, true)}</div>
              <div className="flex items-center gap-2 text-slate-700"><span className="h-2 w-2 rounded-full" style={{ background: SERIES_VIEWS }} />Page views <b className="ml-auto pl-3 tabular-nums">{fmt(data[hover].views)}</b></div>
              <div className="flex items-center gap-2 text-slate-700"><span className="h-2 w-2 rounded-full" style={{ background: SERIES_VISITORS }} />Visitors <b className="ml-auto pl-3 tabular-nums">{fmt(data[hover].visitors)}</b></div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Heatmap: busiest days and hours (sequential blue)
// ---------------------------------------------------------------------------
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function Heatmap({ grid }: { grid: number[][] }) {
  const [hover, setHover] = useState<{ d: number; h: number } | null>(null);
  const max = Math.max(0, ...grid.flat());
  const color = (v: number) => (v === 0 || max === 0 ? '#f1f5f9' : SEQ[Math.min(SEQ.length - 1, Math.floor((v / max) * (SEQ.length - 1) + 0.0001))]);
  let peak = { d: 0, h: 0, v: 0 };
  grid.forEach((row, d) => row.forEach((v, h) => { if (v > peak.v) peak = { d, h, v }; }));

  return (
    <Card
      title="Busiest times"
      subtitle={max ? `Peak: ${DAYS[peak.d]} around ${String(peak.h).padStart(2, '0')}:00 (${fmt(peak.v)} views). Your local time.` : 'Page views by day of week and hour'}
    >
      {max === 0 ? <Empty /> : (
        <div className="overflow-x-auto">
          <div className="min-w-[560px]">
            <div className="grid gap-[2px]" style={{ gridTemplateColumns: '36px repeat(24, minmax(0, 1fr))' }}>
              {grid.map((row, d) => (
                <React.Fragment key={d}>
                  <div className="text-[10px] text-slate-500 flex items-center">{DAYS[d]}</div>
                  {row.map((v, h) => (
                    <div
                      key={h}
                      onMouseEnter={() => setHover({ d, h })}
                      onMouseLeave={() => setHover(null)}
                      className={`h-5 rounded-[3px] ${hover?.d === d && hover?.h === h ? 'ring-2 ring-slate-900' : ''}`}
                      style={{ background: color(v) }}
                      title={`${DAYS[d]} ${String(h).padStart(2, '0')}:00 · ${fmt(v)} views`}
                    />
                  ))}
                </React.Fragment>
              ))}
              <div />
              {Array.from({ length: 24 }, (_, h) => (
                <div key={h} className="text-[9px] text-slate-400 text-center">{h % 3 === 0 ? String(h).padStart(2, '0') : ''}</div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
              <span>{hover ? `${DAYS[hover.d]} ${String(hover.h).padStart(2, '0')}:00 · ${fmt(grid[hover.d][hover.h])} views` : 'Hover a cell for details'}</span>
              <span className="inline-flex items-center gap-1">Fewer
                {['#f1f5f9', ...SEQ].map(c => <span key={c} className="h-2.5 w-3 rounded-sm" style={{ background: c }} />)}
                More</span>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Main dashboard
// ---------------------------------------------------------------------------
export default function AnalyticsDashboard({ posts, submissions }: Props) {
  const [range, setRange] = useState<RangeKey>('30d');
  const [events, setEvents] = useState<SiteEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tableMissing, setTableMissing] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const [live, setLive] = useState<{ visitors: number; pages: CountRow[] } | null>(null);
  const [excludeMe, setExcludeMe] = useState(() => applyAdminTrackingDefault());
  const [loadedAt, setLoadedAt] = useState<Date | null>(null);

  const bounds = useMemo(() => rangeBounds(range), [range, loadedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    setLoading(true);
    setError(null);
    const { prevStart } = rangeBounds(range);
    const rows: SiteEvent[] = [];
    try {
      for (let from = 0; from < MAX_ROWS; from += PAGE_SIZE) {
        const { data, error: err } = await supabase
          .from('site_events')
          .select('*')
          .gte('created_at', prevStart.toISOString())
          .order('created_at', { ascending: true })
          .range(from, from + PAGE_SIZE - 1);
        if (err) {
          if (err.code === '42P01' || err.code === 'PGRST205' || /does not exist|could not find the table/i.test(err.message)) {
            setTableMissing(true);
          } else setError(err.message);
          break;
        }
        rows.push(...((data || []) as SiteEvent[]));
        if (!data || data.length < PAGE_SIZE) break;
      }
      setTruncated(rows.length >= MAX_ROWS);
      setEvents(rows);
      setLoadedAt(new Date());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [range]);

  const loadLive = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const since = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { data, error: err } = await supabase
      .from('site_events')
      .select('visitor_id, path, event')
      .gte('created_at', since)
      .limit(1000);
    if (err || !data) return;
    const visitors = new Set(data.map(d => d.visitor_id));
    const pages = new Map<string, Set<string>>();
    for (const d of data) {
      if (d.event !== 'page_view') continue;
      if (!pages.has(d.path)) pages.set(d.path, new Set());
      pages.get(d.path)!.add(d.visitor_id);
    }
    setLive({
      visitors: visitors.size,
      pages: [...pages.entries()].map(([key, s]) => ({ key, count: s.size, share: 0 })).sort((a, b) => b.count - a.count).slice(0, 5),
    });
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    loadLive();
    const t = window.setInterval(loadLive, 30000);
    return () => window.clearInterval(t);
  }, [loadLive]);

  const report: Report | null = useMemo(
    () => (events.length || loadedAt ? buildReport(events, bounds.start, bounds.end, bounds.prevStart) : null),
    [events, bounds, loadedAt],
  );

  const postTitle = useMemo(() => {
    const m = new Map<string, InsightArticle>();
    for (const p of posts) { m.set(p.slug || p.id, p); m.set(p.id, p); }
    return m;
  }, [posts]);

  // Every post, including ones with no views yet
  const postRows = useMemo(() => {
    const byslug = new Map((report?.posts || []).map(r => [r.slug, r]));
    const rows = posts.map(p => {
      const slug = p.slug || p.id;
      const r = byslug.get(slug);
      byslug.delete(slug);
      return { slug, title: p.title, published: p.published, featured: p.featured, views: r?.views || 0, visitors: r?.visitors || 0, avgTimeSec: r?.avgTimeSec || 0, readThrough: r?.readThrough || 0, avgScroll: r?.avgScroll || 0, leadSessions: r?.leadSessions || 0, lastViewed: r?.lastViewed || null, allTime: p.viewsCount || 0 };
    });
    // Views for posts that were since deleted or renamed
    for (const r of byslug.values()) rows.push({ slug: r.slug, title: r.slug, published: false, featured: false, ...r, allTime: 0 });
    return rows.sort((a, b) => b.views - a.views || Number(b.published) - Number(a.published));
  }, [posts, report]);

  const inquiriesInRange = useMemo(() => {
    const list = submissions.filter(s => { const t = new Date(s.created_at); return t >= bounds.start && t < bounds.end; });
    const m = new Map<string, number>();
    for (const s of list) m.set(s.service_requested || 'Not specified', (m.get(s.service_requested || 'Not specified') || 0) + 1);
    return { total: list.length, rows: [...m.entries()].sort((a, b) => b[1] - a[1]).map(([key, count]) => ({ key, count, share: list.length ? Math.round((count / list.length) * 1000) / 10 : 0 })) };
  }, [submissions, bounds]);

  const exportCsv = () => {
    const inRange = events.filter(e => { const t = new Date(e.created_at); return t >= bounds.start && t < bounds.end; });
    const blob = new Blob([eventsToCsv(inRange)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ace-analytics-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const toggleExclude = () => {
    const next = !excludeMe;
    setTrackingDisabled(next);
    setExcludeMe(next);
  };

  // ---------------- Setup / error states ----------------
  if (!isSupabaseConfigured) {
    return (
      <Card title="Analytics needs Supabase" subtitle="Visits are stored in your Supabase project.">
        <p className="text-xs text-slate-600">Set the Supabase environment variables, then run the <code className="font-mono bg-slate-100 px-1 rounded">supabase_site_analytics.sql</code> setup script.</p>
      </Card>
    );
  }

  if (tableMissing) {
    return (
      <Card title="One-time setup: create the analytics table" subtitle="The site can't record visits until this table exists.">
        <ol className="list-decimal pl-5 text-xs text-slate-700 space-y-1.5">
          <li>Open your Supabase project, then <b>SQL Editor</b> and <b>New query</b>.</li>
          <li>Paste the site analytics setup script (<code className="font-mono bg-slate-100 px-1 rounded">supabase_site_analytics.sql</code>, kept outside the code repository) and click <b>Run</b>.</li>
          <li>Come back here and click Refresh. Data appears as soon as people visit the live site.</li>
        </ol>
        <button onClick={() => { setTableMissing(false); load(); }} className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#004aad] text-white text-xs font-bold">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </Card>
    );
  }

  const k: Kpis | undefined = report?.kpis;
  const p: Kpis | undefined = report?.previous;
  const rangeLabel = RANGES.find(r => r.key === range)!.label.toLowerCase();

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header & filters (one row) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 font-display flex items-center gap-2">
            Website Analytics
            {live && (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200" title="Unique visitors active in the last 5 minutes">
                <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60 animate-ping" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" /></span>
                {live.visitors} online now
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500">
            {loadedAt ? `Updated ${loadedAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}` : 'Loading...'}
            {' · '}{range === 'today' ? 'Compared with the same hours yesterday' : `Compared with the previous ${rangeLabel}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5" role="group" aria-label="Date range">
            {RANGES.map(r => (
              <button
                key={r.key}
                onClick={() => setRange(r.key)}
                aria-pressed={range === r.key}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${range === r.key ? 'bg-[#004aad] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button onClick={() => { load(); loadLive(); }} disabled={loading} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} Refresh
          </button>
          <button onClick={exportCsv} disabled={!events.length} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs p-3">Couldn't load analytics: {error}</div>}
      {truncated && <div className="rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs p-3">Showing the first {fmt(MAX_ROWS)} events of this period. Pick a shorter range for complete numbers.</div>}

      {!report ? (
        <div className="py-20 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-[#004aad]" /></div>
      ) : (
        <>
          {k && k.pageViews === 0 && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 text-[#004aad] text-xs p-3 flex items-start gap-2">
              <Database className="h-4 w-4 shrink-0 mt-0.5" />
              <span>No visits recorded in this period yet. Visits are counted on the live website only (not localhost, not while you're signed in to this browser with "Don't count my visits" on).</span>
            </div>
          )}

          {/* KPI tiles */}
          {k && p && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <KpiTile icon={Users} label="Visitors" value={fmt(k.visitors)} delta={<Delta now={k.visitors} prev={p.visitors} />} hint="Unique people (browsers) who visited" />
              <KpiTile icon={Eye} label="Page views" value={fmt(k.pageViews)} delta={<Delta now={k.pageViews} prev={p.pageViews} />} />
              <KpiTile icon={Activity} label="Sessions" value={fmt(k.sessions)} delta={<Delta now={k.sessions} prev={p.sessions} />} hint="Visits. A session ends after 30 minutes of inactivity." />
              <KpiTile icon={Clock} label="Avg. time on page" value={fmtDuration(k.avgTimeOnPageSec)} delta={<Delta now={k.avgTimeOnPageSec} prev={p.avgTimeOnPageSec} />} hint="Time the page was actually visible" />
              <KpiTile icon={ExitIcon} label="Bounce rate" value={`${k.bounceRate}%`} delta={<Delta now={k.bounceRate} prev={p.bounceRate} lowerIsBetter suffix="pts" />} hint="Sessions that viewed only one page. Lower is better." />
              <KpiTile icon={Layers} label="Pages / session" value={String(k.pagesPerSession)} delta={<Delta now={k.pagesPerSession} prev={p.pagesPerSession} />} />
              <KpiTile icon={MousePointerClick} label="Lead actions" value={fmt(k.leadActions)} delta={<Delta now={k.leadActions} prev={p.leadActions} />} hint="WhatsApp, phone and email clicks plus consultation form submissions" />
              <KpiTile icon={Target} label="Conversion rate" value={`${k.conversionRate}%`} delta={<Delta now={k.conversionRate} prev={p.conversionRate} suffix="pts" />} hint="Share of sessions with at least one lead action" />
            </div>
          )}

          {/* Trend + audience snapshot */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
            <div className="lg:col-span-2"><TrendChart data={report.daily} /></div>
            <Card title="Audience" subtitle={`New vs returning visitors, ${rangeLabel}`}>
              {k && k.visitors ? (
                <div className="space-y-4">
                  <BarList rows={[
                    { key: 'New visitors', count: k.newVisitors, share: Math.round((k.newVisitors / k.visitors) * 1000) / 10 },
                    { key: 'Returning visitors', count: k.returningVisitors, share: Math.round((k.returningVisitors / k.visitors) * 1000) / 10 },
                  ]} />
                  <dl className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
                    <div><dt className="text-slate-500">Avg. visit length</dt><dd className="font-black text-slate-900 text-base tabular-nums">{fmtDuration(k.avgSessionSec)}</dd></div>
                    <div><dt className="text-slate-500">Avg. scroll depth</dt><dd className="font-black text-slate-900 text-base tabular-nums">{k.avgScroll}%</dd></div>
                  </dl>
                  {live && live.pages.length > 0 && (
                    <div className="pt-3 border-t border-slate-100">
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1"><Radio className="h-3 w-3 text-emerald-600" />Right now</div>
                      <ul className="space-y-1 text-xs">
                        {live.pages.map(pg => <li key={pg.key} className="flex justify-between"><span className="truncate text-slate-700">{pg.key}</span><b className="tabular-nums">{pg.count}</b></li>)}
                      </ul>
                    </div>
                  )}
                </div>
              ) : <Empty />}
            </Card>
          </div>

          {/* Blog posts */}
          <Card title="Blog post performance" subtitle={`Views on each post, ${rangeLabel}. Read-through = readers who scrolled at least 75%.`}>
            {postRows.length === 0 ? <Empty text="No blog posts yet." /> : (
              <div className="overflow-x-auto -mx-1">
                <table className="w-full text-xs min-w-[720px]">
                  <thead className="text-left text-slate-500">
                    <tr>
                      <th className="py-2 px-1 font-bold">Post</th>
                      <th className="py-2 px-1 font-bold text-right">Views</th>
                      <th className="py-2 px-1 font-bold text-right">Visitors</th>
                      <th className="py-2 px-1 font-bold text-right">Avg. time</th>
                      <th className="py-2 px-1 font-bold text-right">Read-through</th>
                      <th className="py-2 px-1 font-bold text-right" title="Sessions that read the post and took a lead action">Led to leads</th>
                      <th className="py-2 px-1 font-bold text-right">Last view</th>
                    </tr>
                  </thead>
                  <tbody>
                    {postRows.map(r => {
                      const maxViews = Math.max(1, postRows[0]?.views || 1);
                      return (
                        <tr key={r.slug} className="border-t border-slate-100 hover:bg-slate-50">
                          <td className="py-2 px-1 max-w-[280px]">
                            <div className="flex items-center gap-1.5">
                              {r.published
                                ? <a href={`/blog/${r.slug}`} target="_blank" rel="noopener noreferrer" className="font-bold text-slate-900 hover:text-[#004aad] truncate">{r.title}</a>
                                : <span className="font-bold text-slate-700 truncate">{r.title}</span>}
                              <span className={`shrink-0 text-[9px] font-bold font-mono px-1.5 py-0.5 rounded border ${r.published ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                                {r.published ? 'LIVE' : 'DRAFT'}
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div className="h-full rounded-full" style={{ width: `${(r.views / maxViews) * 100}%`, background: SERIES_VIEWS }} />
                            </div>
                          </td>
                          <td className="py-2 px-1 text-right font-black tabular-nums text-slate-900">{fmt(r.views)}</td>
                          <td className="py-2 px-1 text-right tabular-nums">{fmt(r.visitors)}</td>
                          <td className="py-2 px-1 text-right tabular-nums">{r.views ? fmtDuration(r.avgTimeSec) : '–'}</td>
                          <td className="py-2 px-1 text-right tabular-nums">{r.views ? `${r.readThrough}%` : '–'}</td>
                          <td className="py-2 px-1 text-right tabular-nums">{r.views ? fmt(r.leadSessions) : '–'}</td>
                          <td className="py-2 px-1 text-right text-slate-500">{r.lastViewed ? timeAgo(r.lastViewed) : '–'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Pages + sources */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
            <Card title="Top pages" subtitle="Entries = visits that started here; exits = visits that ended here" className="lg:col-span-2">
              {report.pages.length === 0 ? <Empty /> : (
                <div className="overflow-x-auto -mx-1">
                  <table className="w-full text-xs min-w-[560px]">
                    <thead className="text-left text-slate-500">
                      <tr>
                        <th className="py-2 px-1 font-bold">Page</th>
                        <th className="py-2 px-1 font-bold text-right">Views</th>
                        <th className="py-2 px-1 font-bold text-right">Visitors</th>
                        <th className="py-2 px-1 font-bold text-right">Avg. time</th>
                        <th className="py-2 px-1 font-bold text-right">Scroll</th>
                        <th className="py-2 px-1 font-bold text-right">Entries</th>
                        <th className="py-2 px-1 font-bold text-right">Exits</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.pages.slice(0, 12).map(pg => (
                        <tr key={pg.path} className="border-t border-slate-100 hover:bg-slate-50">
                          <td className="py-2 px-1 max-w-[220px]">
                            <div className="font-bold text-slate-900 truncate">{postTitle.get(pg.path.replace('/blog/', ''))?.title || pg.title}</div>
                            <div className="text-[10px] font-mono text-slate-400 truncate">{pg.path}</div>
                          </td>
                          <td className="py-2 px-1 text-right font-black tabular-nums">{fmt(pg.views)}</td>
                          <td className="py-2 px-1 text-right tabular-nums">{fmt(pg.visitors)}</td>
                          <td className="py-2 px-1 text-right tabular-nums">{fmtDuration(pg.avgTimeSec)}</td>
                          <td className="py-2 px-1 text-right tabular-nums">{pg.avgScroll}%</td>
                          <td className="py-2 px-1 text-right tabular-nums">{fmt(pg.entries)}</td>
                          <td className="py-2 px-1 text-right tabular-nums">{fmt(pg.exits)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
            <Card title="Traffic sources" subtitle="How visits started (sessions)">
              <BarList rows={report.channels} unit="sessions" />
              {report.referrers.length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">Top referring sites</div>
                  <BarList rows={report.referrers} unit="sessions" />
                </div>
              )}
            </Card>
          </div>

          {/* Audience breakdowns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            <Card title="Devices" subtitle="Unique visitors"><BarList rows={report.devices} /></Card>
            <Card title="Locations" subtitle="Approximate, from the visitor's time zone"><BarList rows={report.countries} /></Card>
            <Card title="Browsers" subtitle="Unique visitors"><BarList rows={report.browsers} /></Card>
            <Card title="Operating systems" subtitle="Unique visitors"><BarList rows={report.os} /></Card>
            <Card title="Languages" subtitle="Browser language"><BarList rows={report.languages} /></Card>
            <Card title="Campaigns (UTM)" subtitle="Links tagged with utm_source / utm_campaign">
              <BarList rows={report.campaigns} unit="sessions" empty="No tagged campaign links yet. Add ?utm_source=instagram&utm_campaign=name to links you share." />
            </Card>
          </div>

          {/* Heatmap */}
          <Heatmap grid={report.heatmap} />

          {/* Leads */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
            <Card title="Lead actions" subtitle="Clicks to contact you and form submissions">
              <BarList rows={report.leadTypes} unit="actions" empty="No lead actions in this period." />
            </Card>
            <Card title="Inquiries by service" subtitle={`${fmt(inquiriesInRange.total)} consultation requests received, ${rangeLabel}`}>
              <BarList rows={inquiriesInRange.rows} unit="inquiries" empty="No inquiries in this period." />
            </Card>
            <Card title="Outbound clicks" subtitle="Links to other websites that visitors clicked">
              <BarList rows={report.outbound} unit="clicks" empty="No outbound clicks in this period." />
            </Card>
          </div>

          {/* Recent activity */}
          <Card title="Recent visits" subtitle="Latest page views">
            {report.recent.length === 0 ? <Empty /> : (
              <ul className="divide-y divide-slate-100">
                {report.recent.slice(0, 15).map((e, i) => (
                  <li key={e.id ?? i} className="py-2 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 truncate">{e.page_title || e.path}</div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {[e.path, e.device, e.browser, e.country, e.referrer ? `from ${e.referrer}` : null].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <span className="shrink-0 text-[10px] text-slate-500">{timeAgo(e.created_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Settings */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs">
              <div className="font-bold text-slate-800 flex items-center gap-1.5"><Percent className="h-3.5 w-3.5 text-[#004aad]" />Don't count my own visits</div>
              <p className="text-slate-500 mt-0.5">Turn on for each browser you use to check the website, so your visits don't inflate the numbers.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={excludeMe}
              onClick={toggleExclude}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${excludeMe ? 'bg-[#004aad]' : 'bg-slate-300'}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${excludeMe ? 'left-[22px]' : 'left-0.5'}`} />
              <span className="sr-only">Don't count my visits</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

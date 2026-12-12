import React, { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, Clock, Loader2 } from 'lucide-react';
import { getInsightArticles } from '../lib/dataService';
import { InsightArticle } from '../types';
import { applyArticleMeta, applyRouteMeta } from '../seo';
import { trackPageView } from '../lib/analytics';

interface BlogPostViewProps {
  slug: string;
  onBack: () => void;
}

// ---------------------------------------------------------------------------
// Minimal, safe Markdown renderer (no HTML injection): headings, paragraphs,
// bullet/numbered lists, **bold**, *italic*, [links](url) and > quotes.
// ---------------------------------------------------------------------------
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = pattern.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const tok = m[0];
    const key = `${keyPrefix}-${i++}`;
    if (tok.startsWith('**')) nodes.push(<strong key={key}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith('[')) {
      const lm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(tok)!;
      const href = /^(https?:|mailto:|tel:|\/)/i.test(lm[2]) ? lm[2] : '#';
      const external = /^https?:/i.test(href) && !href.includes('aceinnovationnexus.com');
      nodes.push(
        <a key={key} href={href} className="text-[#004aad] font-semibold underline underline-offset-2"
          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{lm[1]}</a>
      );
    } else nodes.push(<em key={key}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function renderMarkdown(md: string): React.ReactNode[] {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out: React.ReactNode[] = [];
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let k = 0;

  const flushPara = () => {
    if (para.length) out.push(<p key={k++}>{renderInline(para.join(' '), `p${k}`)}</p>);
    para = [];
  };
  const flushList = () => {
    if (!list) return;
    const items = list.items.map((it, idx) => <li key={idx}>{renderInline(it, `l${k}-${idx}`)}</li>);
    out.push(list.ordered ? <ol key={k++} className="list-decimal pl-6 space-y-2">{items}</ol> : <ul key={k++} className="list-disc pl-6 space-y-2">{items}</ul>);
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushPara(); flushList(); continue; }
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    const ul = /^[-*•]\s+(.*)$/.exec(line);
    const ol = /^\d+[.)]\s+(.*)$/.exec(line);
    const quote = /^>\s?(.*)$/.exec(line);
    if (h) {
      flushPara(); flushList();
      const level = Math.min(h[1].length + 1, 4); // "#" in the body becomes h2 (the page title is the h1)
      const cls = level === 2 ? 'text-2xl font-black text-slate-900 font-display mt-10' : 'text-xl font-bold text-slate-900 font-display mt-8';
      out.push(React.createElement(`h${level}`, { key: k++, className: cls }, renderInline(h[2], `h${k}`)));
    } else if (ul || ol) {
      flushPara();
      const ordered = Boolean(ol);
      if (list && list.ordered !== ordered) flushList();
      if (!list) list = { ordered, items: [] };
      list.items.push((ul || ol)![1]);
    } else if (quote) {
      flushPara(); flushList();
      out.push(<blockquote key={k++} className="border-l-4 border-[#004aad] pl-4 italic text-slate-700">{renderInline(quote[1], `q${k}`)}</blockquote>);
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara(); flushList();
  return out;
}

export default function BlogPostView({ slug, onBack }: BlogPostViewProps) {
  const [post, setPost] = useState<InsightArticle | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing'>('loading');

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    getInsightArticles()
      .then(list => {
        if (cancelled) return;
        const found = list.find(p => p.published && (p.slug === slug || p.id === slug)) || null;
        setPost(found);
        setStatus(found ? 'ready' : 'missing');
      })
      .catch(() => !cancelled && setStatus('missing'));
    return () => { cancelled = true; };
  }, [slug]);

  useEffect(() => {
    if (status === 'ready' && post) {
      applyArticleMeta({ ...post, slug: post.slug || post.id });
      trackPageView({ postSlug: post.slug || post.id, title: post.metaTitle || post.title });
    } else if (status === 'missing') {
      applyRouteMeta('home');
      document.title = 'Post not found | Ace Innovation Nexus';
      document.head.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex, follow');
    }
  }, [status, post]);

  if (status === 'loading') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-500" aria-busy="true">
        <Loader2 className="h-6 w-6 animate-spin text-[#004aad]" />
      </div>
    );
  }

  if (status === 'missing' || !post) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center space-y-4">
        <h1 className="text-3xl font-black text-slate-900 font-display">Post not found</h1>
        <p className="text-slate-600">This article may have been moved or is not published yet.</p>
        <button onClick={onBack} className="inline-flex items-center gap-1.5 rounded-xl px-5 py-3 text-sm font-bold text-white neon-btn">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </button>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-3xl px-6 sm:px-8 py-12 sm:py-16">
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#004aad] mb-8">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <span className="inline-block rounded-full px-3 py-1 text-xs font-bold text-[#004aad] border border-blue-200 bg-blue-50">
        {post.category}
      </span>
      <h1 className="mt-4 text-3xl sm:text-5xl font-black tracking-tight text-slate-900 font-display leading-[1.1]">
        {post.title}
      </h1>
      <p className="mt-5 text-lg text-slate-600 leading-relaxed">{post.summary}</p>

      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500 border-b border-slate-200 pb-6">
        <span className="font-bold text-slate-800">By {post.author}</span>
        {post.date && <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4" />{post.date}</span>}
        {post.readTime && <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" />{post.readTime}</span>}
      </div>

      {post.image && (
        <img
          src={post.image}
          alt={post.title}
          width={1200}
          height={630}
          decoding="async"
          className="mt-8 w-full h-auto rounded-2xl border border-slate-200 object-cover aspect-[1200/630]"
        />
      )}

      <div className="mt-10 space-y-5 text-[17px] leading-8 text-slate-700">
        {renderMarkdown(post.content || '')}
      </div>
    </article>
  );
}

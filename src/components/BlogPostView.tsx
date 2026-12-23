import React, { useEffect, useState } from 'react';
import { getInsightArticles } from '../lib/dataService';
import { InsightArticle } from '../types';
import { applyArticleMeta, applyPageMeta, NOT_FOUND_META } from '../seo';
import { trackPageView } from '../lib/analytics';
import { Closing, PageHero } from '../site/ui';

interface BlogPostViewProps {
  slug: string;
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
        <a key={key} href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{lm[1]}</a>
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
    out.push(list.ordered ? <ol key={k++}>{items}</ol> : <ul key={k++}>{items}</ul>);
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
      out.push(React.createElement(`h${level}`, { key: k++ }, renderInline(h[2], `h${k}`)));
    } else if (ul || ol) {
      flushPara();
      const ordered = Boolean(ol);
      if (list && list.ordered !== ordered) flushList();
      if (!list) list = { ordered, items: [] };
      list.items.push((ul || ol)![1]);
    } else if (quote) {
      flushPara(); flushList();
      out.push(<blockquote key={k++}>{renderInline(quote[1], `q${k}`)}</blockquote>);
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara(); flushList();
  return out;
}

export default function BlogPostView({ slug }: BlogPostViewProps) {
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
      applyPageMeta({ ...NOT_FOUND_META, title: 'Post not found | Ace Innovation Nexus' });
    }
  }, [status, post]);

  if (status === 'loading') return <div className="wait" role="status">Loading</div>;

  if (status === 'missing' || !post) {
    return (
      <PageHero title="Post not found" lead="This article may have been moved or is not published yet." />
    );
  }

  return (
    <>
      <PageHero title={post.title} lead={post.summary} />
      <section className="band">
        <article className="article">
          <p className="soft" style={{ marginBottom: 28 }}>
            {[`By ${post.author}`, post.date, post.readTime, post.category].filter(Boolean).join(' · ')}
          </p>
          {post.image && <img src={post.image} alt="" width={1200} height={630} decoding="async" />}
          <div className="text">{renderMarkdown(post.content || '')}</div>
        </article>
      </section>
      <Closing />
    </>
  );
}

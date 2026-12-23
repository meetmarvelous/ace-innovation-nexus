// Central route + SEO metadata for the single-page app.
// Keeps <title>, meta description, canonical and social tags in sync with the
// active view so each clean URL is indexed with its own metadata.

export const SITE_URL = 'https://www.aceinnovationnexus.com';
export const SITE_NAME = 'Ace Innovation Nexus';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/images/og-image.jpg`;

export type RouteKey =
  | 'home' | 'services' | 'work' | 'portfolio' | 'case' | 'about' | 'clients' | 'acedemy'
  | 'partnerships' | 'club' | 'contact' | 'privacy' | 'blogpost' | 'admin' | 'notfound';

export interface PageMeta {
  path: string;
  title: string;
  description: string;
  noindex?: boolean;
}

// Titles are kept under ~60 characters and descriptions under ~155 characters
// so search engines show them without truncation. Every page here gets its own
// pre-rendered HTML file at build time (see vite.config.ts).
export const PAGES = {
  home: { path: '/', title: 'Ace Innovation Nexus | Digital Marketing Agency, Nigeria', description: 'Marketing, branding, content, photography, video, websites and apps from one team in Ibadan. Check how findable your business is in one minute.' },
  services: { path: '/services', title: 'Services: Ads, Branding, Video, Websites, SEO | Ace', description: 'What Ace Innovation Nexus does: paid ads, branding, photo and video, websites and apps, SEO and team training for businesses in Nigeria and beyond.' },
  work: { path: '/our-work', title: 'Our Work and Case Studies | Ace Innovation Nexus', description: 'Case studies from Ace Innovation Nexus: campaigns, events and products planned, made and launched for brands in Nigeria and beyond.' },
  portfolio: { path: '/work', title: 'Case Study Portfolio | Ace Innovation Nexus', description: 'Search and filter every Ace Innovation Nexus case study in marketing, branding, events and digital products, or save the portfolio as a PDF.' },
  about: { path: '/about', title: 'About Us | Ace Innovation Nexus, Ibadan', description: 'Meet the four founders of Ace Innovation Nexus, a digital marketing, media and tech agency headquartered in Jericho, Ibadan.' },
  clients: { path: '/associated-brands', title: 'Clients and Associated Brands | Ace Innovation Nexus', description: 'The hospitals, hotels, schools, food and creative brands that work with Ace Innovation Nexus in Ibadan and beyond.' },
  acedemy: { path: '/acedemy', title: 'ACEDEMY | Free Digital Skills Training in Nigeria', description: 'Free, practical training in web design, graphic design, writing, content creation and branding. Register for the next ACEDEMY cohort.' },
  partnerships: { path: '/partnerships', title: 'Partnerships | Work With Ace Innovation Nexus', description: 'Partner with Ace on strategy, white-label websites and apps, or digital skills training for schools and organisations.' },
  club: { path: '/1-percent-club', title: 'The 1% Club by Ace | Financial Knowledge Community', description: 'A WhatsApp community for discipline, financial knowledge and long-term wealth building.' },
  contact: { path: '/contact', title: 'Start a Project | Contact Ace Innovation Nexus', description: 'Build a short project brief and send it to Ace Innovation Nexus online, by WhatsApp or by email. Based in Jericho, Ibadan.' },
  privacy: { path: '/privacy', title: 'Privacy | Ace Innovation Nexus', description: 'How the Ace Innovation Nexus website handles your information.' },
} satisfies Partial<Record<RouteKey, PageMeta>>;

export const ADMIN_META: PageMeta = { path: '/admin', title: 'Admin | Ace Innovation Nexus', description: 'Ace Innovation Nexus admin portal.', noindex: true };
export const NOT_FOUND_META: PageMeta = { path: '/404', title: 'Page not found | Ace Innovation Nexus', description: 'This page could not be found.', noindex: true };

export const storyMeta = (s: { slug: string; client: string; summary: string }): PageMeta => ({
  path: `/our-work/${s.slug}`,
  title: `${s.client} Case Study | Ace Innovation Nexus`,
  description: s.summary,
});

/** Older addresses that must keep working. */
const ALIASES: Record<string, RouteKey> = {
  '/home': 'home',
  '/network': 'clients',
  '/brands': 'clients',
  '/careers': 'clients',
  '/onepercent': 'club',
  '/admin': 'admin',
};

/** Links such as /#about from the first version of the site. */
const LEGACY_HASHES: Record<string, RouteKey> = {
  home: 'home', services: 'work', about: 'about', partnerships: 'partnerships', network: 'clients',
  careers: 'clients', admin: 'admin', onepercent: 'club', acedemy: 'acedemy',
};

export function resolveRoute(pathname: string, hash = ''): { key: RouteKey; slug?: string } {
  const raw = pathname.replace(/\/+$/, '') || '/';
  const path = raw.toLowerCase();
  if (path === '/') return { key: LEGACY_HASHES[hash.replace('#', '').toLowerCase()] || 'home' };
  const nested = /^\/(blog|our-work)\/([^/]+)$/i.exec(raw);
  if (nested) {
    let slug = nested[2];
    try { slug = decodeURIComponent(slug); } catch { /* keep the raw slug */ }
    return { key: nested[1].toLowerCase() === 'blog' ? 'blogpost' : 'case', slug };
  }
  const page = Object.entries(PAGES).find(([, m]) => m.path === path);
  return { key: page ? (page[0] as RouteKey) : ALIASES[path] || 'notfound' };
}

function setMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applyPageMeta(meta: PageMeta) {
  const url = `${SITE_URL}${meta.path}`;

  document.title = meta.title;
  setMeta('meta[name="description"]', 'name', 'description', meta.description);
  setMeta('meta[name="robots"]', 'name', 'robots', meta.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
  setMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
  setMeta('meta[property="og:url"]', 'property', 'og:url', url);
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = url;
}

export interface ArticleMetaInput {
  slug: string;
  title: string;
  summary: string;
  author: string;
  date?: string;
  image?: string;
  category?: string;
  metaTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  robots?: string;
  keywords?: string[];
  pageType?: string;
}

const ARTICLE_LD_ID = 'article-jsonld';

/** Applies a blog post's CMS SEO fields to the document head. */
export function applyArticleMeta(a: ArticleMetaInput) {
  const url = `${SITE_URL}/blog/${a.slug}`;
  const title = a.metaTitle || a.title;
  const description = a.metaDescription || a.summary;
  const ogTitle = a.ogTitle || title;
  const ogDescription = a.ogDescription || description;
  const image = a.ogImage || a.image || DEFAULT_OG_IMAGE;
  const robots = (a.robots || 'index,follow').replace(/\s+/g, '');

  document.title = title;
  setMeta('meta[name="description"]', 'name', 'description', description);
  setMeta('meta[name="robots"]', 'name', 'robots', robots.includes('noindex') ? robots : `${robots},max-image-preview:large`);
  setMeta('meta[name="keywords"]', 'name', 'keywords', (a.keywords || []).join(', '));
  setMeta('meta[property="og:type"]', 'property', 'og:type', 'article');
  setMeta('meta[property="og:title"]', 'property', 'og:title', ogTitle);
  setMeta('meta[property="og:description"]', 'property', 'og:description', ogDescription);
  setMeta('meta[property="og:url"]', 'property', 'og:url', url);
  setMeta('meta[property="og:image"]', 'property', 'og:image', image);
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', ogTitle);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', ogDescription);
  setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', image);

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = a.canonicalUrl || url;

  const published = a.date ? new Date(a.date) : null;
  const ld = {
    '@context': 'https://schema.org',
    '@type': a.pageType === 'News' ? 'NewsArticle' : a.pageType === 'Guide' || a.pageType === 'Checklist' ? 'Article' : 'BlogPosting',
    headline: a.title.slice(0, 110),
    description,
    image,
    url,
    mainEntityOfPage: a.canonicalUrl || url,
    articleSection: a.category,
    keywords: (a.keywords || []).join(', ') || undefined,
    datePublished: published && !isNaN(published.getTime()) ? published.toISOString() : undefined,
    author: { '@type': 'Person', name: a.author },
    publisher: { '@id': `${SITE_URL}/#organization` },
    isPartOf: { '@id': `${SITE_URL}/#website` },
    inLanguage: 'en',
  };
  let script = document.getElementById(ARTICLE_LD_ID) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = ARTICLE_LD_ID;
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(ld);
}

/** Removes article-only tags when leaving a blog post. */
export function clearArticleMeta() {
  document.getElementById(ARTICLE_LD_ID)?.remove();
  document.head.querySelector('meta[name="keywords"]')?.remove();
  setMeta('meta[property="og:type"]', 'property', 'og:type', 'website');
  setMeta('meta[property="og:image"]', 'property', 'og:image', DEFAULT_OG_IMAGE);
  setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', DEFAULT_OG_IMAGE);
}

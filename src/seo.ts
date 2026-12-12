// Central route + SEO metadata for the single-page app.
// Keeps <title>, meta description, canonical and social tags in sync with the
// active view so each clean URL is indexed with its own metadata.

export const SITE_URL = 'https://www.aceinnovationnexus.com';
export const SITE_NAME = 'Ace Innovation Nexus';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/images/og-image.jpg`;

export const TAB_PATHS: Record<string, string> = {
  home: '/',
  about: '/about',
  services: '/our-work',
  network: '/associated-brands',
  onepercent: '/1-percent-club',
  acedemy: '/acedemy',
  partnerships: '/partnerships',
  admin: '/admin',
};

export interface RouteMeta {
  title: string;
  description: string;
  /** Main heading used in the static (pre-JS) HTML for this route. */
  heading?: string;
  noindex?: boolean;
}

// Titles are kept under ~60 characters and descriptions under ~155 characters
// so search engines show them without truncation.
export const ROUTE_META: Record<string, RouteMeta> = {
  home: {
    title: 'Ace Innovation Nexus | Digital Marketing Agency, Nigeria',
    description:
      'Ibadan-based digital agency for marketing, branding, content, photography, video, websites and apps. We help brands in Nigeria and Africa grow and scale.',
  },
  about: {
    heading: 'About Ace Innovation Nexus',
    title: 'About Us | Ace Innovation Nexus, Ibadan Digital Agency',
    description:
      'Meet the team behind Ace Innovation Nexus, a digital marketing, media and tech agency headquartered in Jericho, Ibadan, serving clients across Africa.',
  },
  services: {
    heading: 'Our Work & Case Studies',
    title: 'Our Work & Case Studies | Ace Innovation Nexus',
    description:
      'Case studies in digital marketing, branding, content production and web development, with the results we delivered for brands in Nigeria and beyond.',
  },
  network: {
    heading: 'Associated Brands & Clients',
    title: 'Associated Brands & Clients | Ace Innovation Nexus',
    description:
      'Hospitals, hotels, schools and consumer brands in Ibadan and across Nigeria that partner with Ace Innovation Nexus for marketing and media.',
  },
  onepercent: {
    heading: 'Welcome to the 1% Club',
    title: 'The 1% Club by Ace | Wealth & Discipline Community',
    description:
      'The 1% Club by Ace Innovation Nexus is a community for discipline, financial knowledge and long-term wealth creation. Join the conversation on WhatsApp.',
  },
  acedemy: {
    heading: 'ACEDEMY: Digital Skills Training',
    title: 'ACEDEMY | Digital Skills Training in Ibadan, Nigeria',
    description:
      'ACEDEMY by Ace Innovation Nexus offers practical training in digital marketing, content creation, design and tech skills for students and professionals.',
  },
  partnerships: {
    heading: 'Partner With Ace Innovation Nexus',
    title: 'Partnerships | Work With Ace Innovation Nexus',
    description:
      'Partner with Ace Innovation Nexus on marketing, media, training and technology projects. Tell us about your organization and how we can collaborate.',
  },
  admin: {
    title: 'Admin | Ace Innovation Nexus',
    description: 'Ace Innovation Nexus admin portal.',
    noindex: true,
  },
};

function setMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applyRouteMeta(tab: string) {
  const meta = ROUTE_META[tab] || ROUTE_META.home;
  const url = `${SITE_URL}${TAB_PATHS[tab] || '/'}`;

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

/** Returns true when the click should be left to the browser (new tab, etc.). */
export function isModifiedClick(e: { metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; button: number }) {
  return e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;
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

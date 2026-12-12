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

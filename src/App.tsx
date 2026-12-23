import React, { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { initAnalytics, trackPageView } from './lib/analytics';
import { ADMIN_META, applyPageMeta, clearArticleMeta, NOT_FOUND_META, PAGES, PageMeta, resolveRoute, RouteKey } from './seo';
import Clients from './site/Clients';
import Contact from './site/Contact';
import Home from './site/Home';
import NotFound from './site/NotFound';
import { About, Acedemy, Club, Partnerships, Privacy, Services } from './site/Pages';
import Shell from './site/Shell';
import { CasePage, Portfolio, Work } from './site/Work';
import './site/site.css';

const AdminView = lazy(() => import('./components/AdminView'));
const BlogPostView = lazy(() => import('./components/BlogPostView'));

const VIEWS: Partial<Record<RouteKey, React.ComponentType>> = {
  home: Home, services: Services, work: Work, portfolio: Portfolio, about: About, clients: Clients,
  acedemy: Acedemy, partnerships: Partnerships, club: Club, contact: Contact, privacy: Privacy, notfound: NotFound,
};

const here = () => ({ pathname: window.location.pathname, hash: window.location.hash });
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** `initialPath` is only used when pages are pre-rendered at build time. */
export default function App({ initialPath = '/' }: { initialPath?: string }) {
  const [loc, setLoc] = useState(() => (typeof window === 'undefined' ? { pathname: initialPath, hash: '' } : here()));
  const clicked = useRef(false);
  const route = resolveRoute(loc.pathname, loc.hash);

  const navigate = (href: string) => {
    window.history.pushState(null, '', href);
    clicked.current = true;
    setLoc(here());
  };

  useEffect(() => {
    initAnalytics();
    const sync = () => setLoc(here());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  // Case studies and blog posts set their own title and page view once loaded.
  useEffect(() => {
    if (route.key === 'blogpost') return;
    clearArticleMeta();
    if (route.key === 'case') return;
    const meta: PageMeta = route.key === 'admin' ? ADMIN_META : route.key === 'notfound' ? NOT_FOUND_META : PAGES[route.key];
    applyPageMeta(meta);
    trackPageView();
  }, [route.key, route.slug]);

  // Go to the top of a new page, or to the section named in the link.
  useIsoLayoutEffect(() => {
    const section = loc.hash.length > 1 ? document.getElementById(loc.hash.slice(1)) : null;
    if (section) section.scrollIntoView({ behavior: 'instant' });
    else if (clicked.current) window.scrollTo({ top: 0, behavior: 'instant' });
    if (clicked.current && !section) document.getElementById('content')?.focus({ preventScroll: true });
    clicked.current = false;
  }, [loc]);

  // Plain links to our own pages change the view without reloading the site.
  const onClick = (e: React.MouseEvent) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const a = (e.target as HTMLElement).closest('a');
    const href = a?.getAttribute('href');
    if (!a || !href?.startsWith('/') || href.startsWith('//') || a.target) return;
    if (/\.\w+$/.test(a.pathname)) return; // a file, such as /llms.txt
    e.preventDefault();
    navigate(href);
  };

  if (route.key === 'admin') {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased relative selection:bg-[#004aad] selection:text-white">
        <Suspense fallback={null}><AdminView onBackToWebsite={() => navigate('/')} /></Suspense>
      </div>
    );
  }

  const View = VIEWS[route.key];
  return (
    <div onClick={onClick}>
      <Shell route={route.key}>
        {route.key === 'case' && <CasePage key={route.slug} slug={route.slug!} />}
        {route.key === 'blogpost' && (
          <Suspense fallback={<div className="wait" role="status">Loading</div>}><BlogPostView slug={route.slug!} /></Suspense>
        )}
        {View && <View />}
      </Shell>
    </div>
  );
}

import React, { useState, useEffect, lazy, Suspense } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import HomeView from './components/HomeView';
const AboutView = lazy(() => import('./components/AboutView'));
const PartnershipsView = lazy(() => import('./components/PartnershipsView'));
const WorkView = lazy(() => import('./components/WorkView'));
const NetworkView = lazy(() => import('./components/NetworkView'));
const AdminView = lazy(() => import('./components/AdminView'));
const OnePercentView = lazy(() => import('./components/OnePercentView'));
const AcedemyView = lazy(() => import('./components/AcedemyView'));
const BlogPostView = lazy(() => import('./components/BlogPostView'));
import FloatingGuide from './components/FloatingGuide';
import ParticleField from './components/ParticleField';
import ContactModal from './components/ContactModal';
import { triggerHaptic } from './utils/haptics';
import { TAB_PATHS, applyRouteMeta, clearArticleMeta } from './seo';
import { initAnalytics, trackPageView } from './lib/analytics';

const PATH_TO_TAB: Record<string, string> = {
  '/': 'home',
  '/home': 'home',
  '/about': 'about',
  '/our-work': 'services',
  '/services': 'services',
  '/associated-brands': 'network',
  '/network': 'network',
  '/brands': 'network',
  '/careers': 'network',
  '/1-percent-club': 'onepercent',
  '/onepercent': 'onepercent',
  '/acedemy': 'acedemy',
  '/partnerships': 'partnerships',
  '/admin': 'admin',
};

function resolveTabFromLocation(): string {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (['home', 'services', 'about', 'partnerships', 'network', 'careers', 'admin', 'onepercent', 'acedemy'].includes(hash)) {
    return hash === 'careers' ? 'network' : hash;
  }
  const normalizedPath = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
  if (/^\/blog\/[^/]+$/.test(normalizedPath)) return 'blogpost';
  return PATH_TO_TAB[normalizedPath] || 'home';
}

export default function App() {
  const [currentTab, setCurrentTabState] = useState<string>(() => resolveTabFromLocation());
  const [contactModalOpen, setContactModalOpen] = useState<boolean>(false);

  const navigateToTab = (tab: string) => {
    const targetTab = tab === 'careers' ? 'network' : tab;
    setCurrentTabState(targetTab);
    const targetPath = TAB_PATHS[targetTab] || '/';
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState({ tab: targetTab }, '', targetPath);
    }
  };

  // Keep title, description, canonical and social tags in sync with the active view
  useEffect(() => {
    // Blog posts set their own meta and page view once the post has loaded
    if (currentTab === 'blogpost') return;
    clearArticleMeta();
    applyRouteMeta(currentTab);
    trackPageView();
  }, [currentTab]);

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    const syncFromUrl = () => {
      setCurrentTabState(resolveTabFromLocation());
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, []);

  // Standalone Admin Portal Page (completely separate layout, navbar, white minimalist theme)
  if (currentTab === 'admin') {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased relative selection:bg-[#004aad] selection:text-white">
        <Suspense fallback={<div className="min-h-screen" />}>
        <AdminView
          onBackToWebsite={() => {
            triggerHaptic(15);
            navigateToTab('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-between font-sans antialiased relative" style={{ background: 'var(--cosmic-bg)', color: 'var(--cosmic-text)' }}>
      
      {/* Cosmic Particle Background */}
      <ParticleField />

      {/* Header element */}
      <Header
        currentTab={currentTab}
        setCurrentTab={navigateToTab}
        openContactModal={() => { triggerHaptic(20); setContactModalOpen(true); }}
      />

      {/* Main Screen Router Render */}
      <main className="flex-grow relative z-10">
        <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
        {currentTab === 'home' && (
          <HomeView
            setCurrentTab={navigateToTab}
            openContactModal={() => { triggerHaptic(20); setContactModalOpen(true); }}
          />
        )}
        {currentTab === 'services' && <WorkView />}
        {currentTab === 'about' && (
          <AboutView openContactModal={() => { triggerHaptic(20); setContactModalOpen(true); }} />
        )}
        {currentTab === 'partnerships' && <PartnershipsView />}
        {(currentTab === 'network' || currentTab === 'careers') && (
          <NetworkView openContactModal={() => { triggerHaptic(20); setContactModalOpen(true); }} />
        )}
        {currentTab === 'onepercent' && <OnePercentView />}
        {currentTab === 'acedemy' && <AcedemyView />}
        {currentTab === 'blogpost' && (
          <BlogPostView
            slug={decodeURIComponent(window.location.pathname.replace(/\/+$/, '').split('/').pop() || '')}
            onBack={() => { navigateToTab('home'); window.scrollTo({ top: 0 }); }}
          />
        )}
        </Suspense>
      </main>

      {/* Footer element */}
      <Footer
        currentTab={currentTab}
        setCurrentTab={navigateToTab}
        openContactModal={() => { triggerHaptic(20); setContactModalOpen(true); }}
      />

      {/* Floating 3D Guide Character */}
      <FloatingGuide currentTab={currentTab} />

      {/* GLOBAL STRATEGY CONSULTATION MODAL PORTAL */}
      <ContactModal
        isOpen={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
      />

    </div>
  );
}

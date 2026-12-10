import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import HomeView from './components/HomeView';
import AboutView from './components/AboutView';
import PartnershipsView from './components/PartnershipsView';
import WorkView from './components/WorkView';
import NetworkView from './components/NetworkView';
import AdminView from './components/AdminView';
import OnePercentView from './components/OnePercentView';
import AcedemyView from './components/AcedemyView';
import FloatingGuide from './components/FloatingGuide';
import ParticleField from './components/ParticleField';
import ContactModal from './components/ContactModal';
import { triggerHaptic } from './utils/haptics';

const TAB_PATHS: Record<string, string> = {
  home: '/',
  about: '/about',
  services: '/our-work',
  network: '/associated-brands',
  onepercent: '/1-percent-club',
  acedemy: '/acedemy',
  partnerships: '/partnerships',
  admin: '/admin',
};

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
        <AdminView
          onBackToWebsite={() => {
            triggerHaptic(15);
            navigateToTab('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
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

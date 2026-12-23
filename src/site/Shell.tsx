import React, { useEffect, useRef, useState } from 'react';
import { RouteKey } from '../seo';
import { EMAIL, PHONE, PHONE_DISPLAY } from './content';
import { Mark, MarkDefs } from './ui';

const NAV: { href: string; label: string; keys: RouteKey[] }[] = [
  { href: '/services', label: 'Services', keys: ['services'] },
  { href: '/our-work', label: 'Work', keys: ['work', 'portfolio', 'case'] },
  { href: '/associated-brands', label: 'Clients', keys: ['clients'] },
  { href: '/about', label: 'About', keys: ['about'] },
  { href: '/acedemy', label: 'ACEDEMY', keys: ['acedemy'] },
];

const FOOTER = [
  { title: 'Explore', links: [['/services', 'Services'], ['/our-work', 'Our work'], ['/associated-brands', 'Clients'], ['/about', 'About us']] },
  { title: 'Community', links: [['/acedemy', 'ACEDEMY'], ['/1-percent-club', 'The 1% Club'], ['/partnerships', 'Partnerships']] },
  {
    title: 'Reach us',
    links: [
      [`tel:${PHONE}`, PHONE_DISPLAY], [`mailto:${EMAIL}`, EMAIL],
      ['https://www.instagram.com/aceinnovationnexusofficial', 'Instagram'], ['https://x.com/aceinnovation01', 'X'],
      ['https://www.linkedin.com/in/ace-innovation-nexus-0210b0441', 'LinkedIn'], ['https://linktr.ee/aceinnovationnexus', 'Linktree'],
    ],
  },
];

const Logo = () => <a className="logo" href="/"><Mark />Ace Innovation Nexus</a>;

function Header({ route }: { route: RouteKey }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  return (
    <header className="top">
      <div className="in">
        <Logo />
        <button ref={button} className="menu" type="button" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
        <nav className={`nav${open ? ' open' : ''}`} id="nav" aria-label="Main" onClick={(e) => { if ((e.target as HTMLElement).closest('a')) setOpen(false); }}>
          {NAV.map((n) => <a key={n.href} href={n.href} aria-current={n.keys.includes(route) ? 'page' : undefined}>{n.label}</a>)}
          <a className="btn" href="/contact" aria-current={route === 'contact' ? 'page' : undefined}>Start a project</a>
        </nav>
      </div>
    </header>
  );
}

const Footer = () => (
  <footer>
    <div className="in">
      <div><Logo /><p style={{ marginTop: 12 }}>Marketing, media and technology from Jericho, Ibadan, for businesses that deserve to be found.</p></div>
      {FOOTER.map((c) => (
        <div key={c.title}><h3>{c.title}</h3>{c.links.map(([href, label]) => <div key={href}><a href={href}>{label}</a></div>)}</div>
      ))}
      <p className="base">© {new Date().getFullYear()} Ace Innovation Nexus Ltd. <a href="/privacy" style={{ marginLeft: 14, padding: 0 }}>Privacy</a></p>
    </div>
  </footer>
);

export default function Shell({ route, children }: { route: RouteKey; children: React.ReactNode }) {
  return (
    <div className="ace">
      <MarkDefs />
      <a className="skip" href="#content">Skip to content</a>
      <Header route={route} />
      <main id="content" tabIndex={-1} style={{ outline: 0 }}>{children}</main>
      <Footer />
    </div>
  );
}

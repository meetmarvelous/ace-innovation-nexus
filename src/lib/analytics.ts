// Lightweight, env-gated analytics loaders.
// - Google Analytics 4: set VITE_GA_MEASUREMENT_ID (e.g. G-XXXXXXXXXX)
// - Meta (Facebook) Pixel: set VITE_FB_PIXEL_ID
// Nothing loads unless the ID is configured. Scripts load after the page has
// finished loading so they never block rendering.

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
    _fbq?: unknown;
  }
}

import { trackSitePageView, trackSiteFormSubmit } from './siteTracker';

const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined;
const FB_PIXEL_ID = import.meta.env.VITE_FB_PIXEL_ID as string | undefined;

let initialized = false;

function loadScript(src: string) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function initGA() {
  if (!GA_ID) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag('js', new Date());
  // Page views are sent manually on every route change (SPA).
  window.gtag('config', GA_ID, { send_page_view: false });
  loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`);
}

function initPixel() {
  if (!FB_PIXEL_ID || window.fbq) return;
  const fbq: any = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  };
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';
  fbq.queue = [];
  window.fbq = fbq;
  window._fbq = fbq;
  loadScript('https://connect.facebook.net/en_US/fbevents.js');
  window.fbq('init', FB_PIXEL_ID);
}

export function initAnalytics() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  const start = () => {
    initGA();
    initPixel();
    sendThirdPartyPageView();
  };
  if (document.readyState === 'complete') setTimeout(start, 0);
  else window.addEventListener('load', () => setTimeout(start, 0), { once: true });
}

export function trackPageView(options: { postSlug?: string | null; title?: string } = {}) {
  // First-party analytics (admin dashboard)
  trackSitePageView(options);
  sendThirdPartyPageView(options.title);
}

function sendThirdPartyPageView(title?: string) {
  // gtag/fbq queue calls until their scripts finish loading.
  if (GA_ID && window.gtag) {
    window.gtag('event', 'page_view', {
      page_path: window.location.pathname,
      page_location: window.location.href,
      page_title: title || document.title,
    });
  }
  if (FB_PIXEL_ID && window.fbq) {
    window.fbq('track', 'PageView');
  }
}

/** Track a conversion such as a consultation request (GA4 "generate_lead" + Pixel "Lead"). */
export function trackLead(source: string) {
  trackSiteFormSubmit(source);
  if (GA_ID && window.gtag) window.gtag('event', 'generate_lead', { source });
  if (FB_PIXEL_ID && window.fbq) window.fbq('track', 'Lead', { content_name: source });
}

// Runs at build time only (see vite.config.ts): turns each public page into the
// HTML that search engines and AI crawlers read before any JavaScript runs.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import App from './App';
import { PageMeta, PAGES, SITE_URL, storyMeta } from './seo';
import { FAQ, SERVICES, STORIES } from './site/content';

const org = { '@id': `${SITE_URL}/#organization` };

function schemaFor(meta: PageMeta): object[] {
  const out: object[] = [];
  if (meta === PAGES.home) {
    out.push({ '@type': 'FAQPage', mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  } else {
    const parents = meta.path.startsWith('/our-work/') ? [PAGES.home, PAGES.work] : [PAGES.home];
    out.push({
      '@type': 'BreadcrumbList',
      itemListElement: [...parents, meta].map((m, i) => ({
        '@type': 'ListItem', position: i + 1, name: m === PAGES.home ? 'Home' : m.title.split(' | ')[0], item: SITE_URL + m.path,
      })),
    });
  }
  if (meta === PAGES.services) {
    out.push(...SERVICES.map((s) => ({ '@type': 'Service', name: s.title, description: s.short, provider: org })));
  }
  return out;
}

export function renderPages() {
  const metas: PageMeta[] = [...Object.values(PAGES), ...STORIES.map(storyMeta)];
  return metas.map((meta) => ({ meta, body: renderToStaticMarkup(<App initialPath={meta.path} />), schema: schemaFor(meta) }));
}

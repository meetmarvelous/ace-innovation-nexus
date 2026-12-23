import { useEffect, useState } from 'react';
import { getCaseStudies } from '../lib/dataService';
import { isSupabaseConfigured } from '../lib/supabase';
import { CaseStudy } from '../types';
import { formatExternalUrl } from '../utils/urlFormatter';
import { STORIES, Story } from './content';

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const paragraphs = (s?: string) => (s || '').split(/\n+/).map((x) => x.trim()).filter(Boolean);

// Case studies we have artwork and a fixed address for, however the client's
// name is written in the admin panel.
const KNOWN: [RegExp, string][] = [
  [/bb\s*fresh/i, 'bbfresh-seafood-experience'],
  [/internship/i, 'find-me-an-internship'],
  [/acedemy/i, 'acedemy'],
  [/upgrade|empower\s*edge/i, 'upgrade-conference'],
];

/** Turns the admin panel's case studies into pages. The admin panel's text and images always win. */
export function toStories(rows: CaseStudy[]): Story[] {
  const used = new Set<string>();
  return rows.map((cs) => {
    const match = (text: string) => KNOWN.find(([re, slug]) => re.test(text) && !used.has(slug))?.[1];
    const slug = match(cs.client) || match(cs.title);
    const known = STORIES.find((s) => s.slug === slug);
    const base = known?.slug || slugify(cs.client) || slugify(cs.title) || slugify(cs.id);
    let unique = base;
    for (let n = 2; used.has(unique); n++) unique = `${base}-${n}`;
    used.add(unique);
    const url = cs.project_url || cs.url;
    return {
      slug: unique,
      client: cs.client,
      title: cs.title,
      summary: cs.summary,
      category: cs.category,
      facts: cs.metrics.map((m) => ({ value: m.value, label: m.label })),
      why: paragraphs(cs.challenge || cs.description),
      did: paragraphs(cs.solution),
      scope: cs.scope,
      image: cs.image || known?.image || '',
      imageWidth: known?.imageWidth || 1200,
      imageHeight: known?.imageHeight || 750,
      tone: known?.tone || 'c-other',
      cover: known ? known.cover : true,
      link: url ? { href: formatExternalUrl(url), label: 'Visit the project' } : undefined,
    };
  });
}

let cache: Story[] | null = isSupabaseConfigured ? null : STORIES;
let pending: Promise<Story[]> | null = null;

function load(): Promise<Story[]> {
  pending ??= getCaseStudies({ throwOnError: true })
    .then((rows) => (cache = toStories(rows)))
    .catch((err) => {
      console.warn('Showing the built-in case studies:', err);
      pending = null; // try again on the next page
      return STORIES;
    });
  return pending;
}

/** Published case studies. Shows the built-in ones until the database answers. */
export function useStories(): { stories: Story[]; loaded: boolean } {
  const [state, setState] = useState(() => ({ stories: cache || STORIES, loaded: cache !== null }));
  useEffect(() => {
    if (cache) return;
    let live = true;
    load().then((stories) => live && setState({ stories, loaded: true }));
    return () => { live = false; };
  }, []);
  return state;
}

import React, { useEffect, useRef, useState } from 'react';
import { trackPageView } from '../lib/analytics';
import { applyPageMeta, NOT_FOUND_META, storyMeta } from '../seo';
import { Story } from './content';
import NotFound from './NotFound';
import { Closing, PageHero, Ticks } from './ui';
import { useStories } from './useStories';

const Card = ({ story: s, wide }: { story: Story; wide?: boolean; key?: React.Key }) => (
  <a className={`case ${s.tone}${wide ? ' wide' : ''}`} href={`/our-work/${s.slug}`}>
    <div className={`pic${s.cover ? ' cover' : ''}`}>
      {s.image && <img src={s.image} alt="" width={s.imageWidth} height={s.imageHeight} loading="lazy" decoding="async" />}
    </div>
    <div className="tx">
      <span>{s.client}</span>
      <h3>{s.title}</h3>
      {s.facts[0] && <p className="n"><b>{s.facts[0].value}</b>{s.facts[0].label}</p>}
    </div>
  </a>
);

export function Cards({ stories }: { stories: Story[] }) {
  // One card runs full width when that leaves complete rows of three.
  const lead = stories.length % 3 === 1 ? stories.find((s) => s.cover) : undefined;
  return (
    <div className="cases">
      {lead && <Card story={lead} wide />}
      {stories.filter((s) => s !== lead).map((s) => <Card key={s.slug} story={s} />)}
    </div>
  );
}

export function Work() {
  const { stories } = useStories();
  return (
    <>
      <PageHero title="Work, and what came of it" lead="Campaigns, events and products we have planned, made and launched." />
      <section className="band"><div className="in"><Cards stories={stories} /></div></section>
      <Closing title="Your project could be next." />
    </>
  );
}

/** /work: every case study, with search, categories and PDF export. */
export function Portfolio() {
  const { stories } = useStories();
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = stories.filter((s) =>
    (category === 'All' || s.category === category) &&
    [s.client, s.title, s.summary, ...s.scope].some((x) => x.toLowerCase().includes(q)));
  return (
    <>
      <PageHero title="Case study portfolio" lead="Everything we can show you, in one place. Search it, filter it or save it as a PDF." />
      <section className="band">
        <div className="in">
          <div className="tools">
            <div className="chips">
              {['All', ...new Set(stories.map((s) => s.category))].map((c) => (
                <button key={c} type="button" aria-pressed={c === category} onClick={() => setCategory(c)}>{c}</button>
              ))}
            </div>
            <div className="find">
              <input type="search" aria-label="Search case studies" placeholder="Search case studies" value={query} onChange={(e) => setQuery(e.target.value)} />
              <button className="btn" type="button" onClick={() => window.print()}>Save as PDF</button>
            </div>
          </div>
          {shown.length ? <Cards stories={shown} /> : <p className="lead" role="status">No case study matches that. Try another word or category.</p>}
        </div>
      </section>
      <Closing title="Your project could be next." />
    </>
  );
}

export function CasePage({ slug }: { slug: string; key?: React.Key }) {
  const { stories, loaded } = useStories();
  const s = stories.find((x) => x.slug === slug);
  const tracked = useRef('');

  useEffect(() => {
    if (!s && !loaded) return;
    applyPageMeta(s ? storyMeta(s) : NOT_FOUND_META);
    if (tracked.current !== slug) {
      tracked.current = slug;
      trackPageView();
    }
  }, [s, loaded, slug]);

  if (!s) return loaded ? <NotFound /> : <div className="wait" role="status">Loading</div>;

  const next = stories[(stories.indexOf(s) + 1) % stories.length];
  return (
    <>
      <section className={`chero ${s.tone}`}>
        <div className="in">
          <div>
            <a className="crumb" href="/our-work">All work</a>
            <h1 style={{ fontSize: 'clamp(36px,4.6vw,60px)' }}>{s.title}</h1>
            <p className="lead">{s.summary}</p>
          </div>
          {s.image && <img className={s.cover ? 'poster' : undefined} src={s.image} alt={`${s.client} artwork`} width={s.imageWidth} height={s.imageHeight} />}
        </div>
      </section>
      {s.facts.length > 0 && (
        <section className="band blue">
          <div className="in facts">{s.facts.map((f) => <div key={f.label}><b>{f.value}</b><span>{f.label}</span></div>)}</div>
        </section>
      )}
      <section className="band">
        <div className="in">
          {s.why.length > 0 && <div className="prose"><h2>The problem</h2><div>{s.why.map((x) => <p key={x}>{x}</p>)}</div></div>}
          {s.did.length > 0 && <div className="prose"><h2>What we did</h2><div>{s.did.map((x) => <p key={x}>{x}</p>)}</div></div>}
          {(s.scope.length > 0 || s.link) && (
            <div className="prose">
              <h2>What we delivered</h2>
              <div>
                <Ticks items={s.scope} />
                {s.link && <div className="row"><a className="btn" href={s.link.href}>{s.link.label}</a></div>}
              </div>
            </div>
          )}
        </div>
      </section>
      {next !== s && (
        <section className="band sky">
          <div className="in"><p className="soft">Next project</p><h2 style={{ marginTop: 8 }}><a href={`/our-work/${next.slug}`}>{next.title}</a></h2></div>
        </section>
      )}
      <Closing />
    </>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { LogoWall } from './Clients';
import { FAQ, SERVICES, TEAM } from './content';
import Findability from './Findability';
import { Arrow, Closing, Mark } from './ui';
import { useStories } from './useStories';
import { Cards } from './Work';

/** The logo stacked in depth, so it turns as a solid object. */
function Ribbon({ mark }: { mark: React.RefObject<HTMLDivElement | null> }) {
  const [layers, setLayers] = useState(20);
  useEffect(() => { if (window.innerWidth >= 760) setLayers(34); }, []);
  const colour = (i: number) => i === layers - 1 ? '#fff' : i === 0 ? '#7fb0f2'
    : `rgb(${Math.round(105 + (i / layers) * 70)},${Math.round(160 + (i / layers) * 45)},240)`;
  return (
    <div className="stage" role="img" aria-label="The Ace mark as a solid turning ribbon">
      <div className="mark" ref={mark}>
        <div className="spin">
          {Array.from({ length: layers }, (_, i) => (
            <Mark key={i} style={{ transform: `translateZ(${((i - layers / 2) * 2).toFixed(1)}px)`, color: colour(i) }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Hero() {
  const mark = useRef<HTMLDivElement>(null);
  const follow = (e: React.PointerEvent) => {
    const el = mark.current;
    if (!el || window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const r = el.parentElement!.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) / window.innerWidth;
    const y = (e.clientY - r.top - r.height / 2) / window.innerHeight;
    el.style.setProperty('--ry', `${(-20 + x * 46).toFixed(1)}deg`);
    el.style.setProperty('--rx', `${(6 - y * 26).toFixed(1)}deg`);
  };
  return (
    <section className="hero" onPointerMove={follow}>
      <div className="in">
        <div>
          <h1>Good businesses shouldn’t be hard to find.</h1>
          <p className="lead">Ace is the Ibadan team behind your marketing, content, photography, video, website and app. We help people find you, trust you and buy from you.</p>
          <div className="row"><a className="btn" href="/#findability">Check how findable you are</a><a className="btn alt" href="/our-work">See our work</a></div>
        </div>
        <Ribbon mark={mark} />
      </div>
    </section>
  );
}

const STEPS = [
  ['Discovery', 'We sit down with you to understand the business, your goals and what is not working right now.'],
  ['Planning', 'You get a clear plan: what we will do, how long it will take and what results to expect.'],
  ['Execution', 'We run the ads, make the content, shoot the photos and video, and build the site or app.'],
  ['Results', 'We track everything and report plainly, so you see what is working and what comes next.'],
];

export default function Home() {
  const { stories } = useStories();
  return (
    <>
      <Hero />
      <LogoWall />
      <Findability />
      <section className="band">
        <div className="in">
          <h2>One team for all of it</h2>
          <p className="lead">Strategy, creative, media production and technology sit together, so nothing gets lost between agencies.</p>
          <div className="svc">
            {SERVICES.map((s) => <a key={s.id} href={`/services#${s.id}`}><h3>{s.title}</h3><p className="soft">{s.short}</p><Arrow /></a>)}
          </div>
        </div>
      </section>
      <section className="band blue">
        <div className="in two">
          <div className="stat"><b><span className="naira" role="img" aria-label="naira">N</span>3bn+</b><p className="lead">in revenue our clients have generated with our help</p></div>
          <div className="stat"><b>98%</b><p className="lead">of our clients stay with us</p></div>
        </div>
      </section>
      {stories.length > 0 && <section className="band"><div className="in"><h2>Work we can show you</h2><Cards stories={stories.slice(0, 4)} /></div></section>}
      <section className="band sky">
        <div className="in">
          <h2>How a project runs</h2>
          <div className="proc">
            <svg viewBox="0 0 1240 150" preserveAspectRatio="none" aria-hidden="true"><path d="M20 110C90 110 100 34 165 34S255 116 330 116 420 34 490 34 580 116 655 116 745 34 810 34 900 116 975 116 1070 34 1220 34" fill="none" stroke="currentColor" strokeWidth="34" strokeLinecap="round" /></svg>
            <ol>{STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
          </div>
        </div>
      </section>
      <section className="band"><div className="in"><h2>The people you will deal with</h2><Team /></div></section>
      <section className="band sky">
        <div className="in two" style={{ alignItems: 'start' }}>
          <h2>Before you ask</h2>
          <div className="faq">{FAQ.map((f, i) => <details key={f.q} open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
        </div>
      </section>
      <Closing />
    </>
  );
}

export const Team = ({ bios }: { bios?: boolean }) => (
  <div className="team">
    {TEAM.map((t) => (
      <div key={t.id}>
        <img src={`/images/site/${t.id}.webp`} alt={t.name} width={560} height={560} loading="lazy" decoding="async" />
        <h3>{t.name}</h3>
        <p className="soft">{t.role}</p>
        {bios && <p>{t.bio}</p>}
      </div>
    ))}
  </div>
);

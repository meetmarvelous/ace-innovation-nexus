import React from 'react';
import { ACEDEMY_FORM, EMAIL, SERVICES, wa } from './content';
import { Team } from './Home';
import { Closing, PageHero, Ticks } from './ui';

export const Services = () => (
  <>
    <PageHero title="What we do, and when you need it" lead="Hire us for one of these or all six. Either way you deal with one team." />
    <section className="band">
      <div className="in">
        {SERVICES.map((s) => (
          <article className="deep" id={s.id} key={s.id}>
            <div><h2>{s.title}</h2></div>
            <div><p style={{ fontSize: 20, marginBottom: 22 }}>{s.long}</p><Ticks items={s.items} /></div>
          </article>
        ))}
      </div>
    </section>
    <Closing title="Not sure which one you need?" text="Tell us what is not working and we will tell you where to start." />
  </>
);

const RULES = [
  ['Results that matter', 'More customers, more sales, more visibility. If it does not help the business grow, we do not do it.'],
  ['Straight talk', 'If your ads are not performing or your website needs work, you will hear it from us, with a plan to fix it.'],
  ['Built to last', 'We build websites, brands and campaigns that keep working long after the project is done.'],
];

const Three = ({ items }: { items: string[][] }) => (
  <div className="three">{items.map(([t, d]) => <div key={t}><h3>{t}</h3><p className="soft">{d}</p></div>)}</div>
);

export const About = () => (
  <>
    <PageHero title="We kept meeting great businesses nobody could find." lead="So we built a team to fix that." />
    <section className="band">
      <div className="in prose">
        <h2>Why Ace exists</h2>
        <div>
          <p>We started because we kept seeing the same problem: businesses with excellent products and services, invisible to the people who needed them most.</p>
          <p>We brought together growth strategists, brand designers, developers, photographers and content creators. Today we work with businesses across Nigeria, the rest of Africa, Europe and North America from our headquarters in Jericho, Ibadan.</p>
        </div>
      </div>
    </section>
    <section className="band sky"><div className="in"><h2>Who runs it</h2><Team bios /></div></section>
    <section className="band"><div className="in"><h2>Three rules we keep</h2><Three items={RULES} /></div></section>
    <Closing title="Want to meet us?" />
  </>
);

const COURSES = [
  ['Web design', 'Interface basics, responsive layouts and pages that load fast.'],
  ['Graphic design', 'Composition, colour, type and social media design.'],
  ['Content writing', 'Articles, captions and copy that turn visitors into customers.'],
  ['Content creation', 'Video scripts, reels and stories for social platforms.'],
  ['Branding', 'Logos, palettes and guidelines that hold together.'],
  ['Building a portfolio', 'Package your team projects into work you can show an employer.'],
];

export const Acedemy = () => (
  <>
    <PageHero title="Learn a digital skill. Pay nothing." lead="ACEDEMY is our free training programme. If you are accepted, tuition is zero, with no hidden charges." />
    <section className="band"><div className="in"><h2>What you can learn</h2><Three items={COURSES} /></div></section>
    <section className="band blue">
      <div className="in two">
        <div><h2>Six weeks, in teams, on real briefs</h2><p className="lead">You learn from people who do the work every day, get your work reviewed directly, and finish with something to show.</p></div>
        <div className="facts" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }}>
          <div><b>100+</b><span>students enrolled</span></div>
          <div><b>80.6%</b><span>completion rate</span></div>
        </div>
      </div>
    </section>
    <section className="band">
      <div className="in two" style={{ alignItems: 'start' }}>
        <div><h2>Is it for you?</h2><p className="lead">Complete beginner, already creating, or ready to make it a career: all three are welcome.</p></div>
        <div className="faq">
          <details open><summary>When is the next cohort?</summary><p>ACEDEMY 2.0 began on 14 September 2026 and was planned for six weeks. Register your interest and you will be among the first to hear when the next one opens.</p></details>
          <details><summary>Can I join late?</summary><p>No. Learners work in fixed project teams, so once a cohort starts we do not add people.</p></details>
          <details><summary>Do I need experience?</summary><p>No. We start from the basics.</p></details>
        </div>
      </div>
    </section>
    <Closing title="Be first in line for the next cohort." text="Leave your details and we will reach out when admissions open.">
      <a className="btn" href={ACEDEMY_FORM}>Register your interest</a>
      <a className="btn alt" href={wa('Hello Ace, I would like to join the next ACEDEMY cohort.')}>Ask on WhatsApp</a>
    </Closing>
  </>
);

const PARTNERS = [
  { title: 'Businesses that want a plan', text: 'For companies and consultancies that need expert guidance on marketing and growth, working alongside your own team.', items: ['One-to-one strategy sessions with senior people', 'A marketing and branding plan made for you', 'A dedicated project manager', 'Monthly progress reports'] },
  { title: 'Agencies that need builders', text: 'For agencies, tech companies and SaaS platforms that need a reliable team behind their own clients.', items: ['White-label websites and apps', 'Reliable turnaround and clear communication', 'Shared project tools', 'Referrals: we send clients your way too'] },
  { title: 'Schools and organisations that teach', text: 'For schools, training centres and NGOs that want practical digital skills taught by practitioners.', items: ['Hands-on programmes in marketing, design, photo, video and web', 'Internship and placement support for top graduates', 'Sponsorship for hackathons and workshops', 'Access to our network'] },
];

export const Partnerships = () => (
  <>
    <PageHero title="Three ways to partner with us" lead="Bring us your strategy, your clients or your students." />
    <section className="band">
      <div className="in">
        {PARTNERS.map((p) => (
          <article className="deep" key={p.title}>
            <div><h2 style={{ fontSize: 38 }}>{p.title}</h2></div>
            <div><p style={{ marginBottom: 20 }}>{p.text}</p><Ticks items={p.items} /></div>
          </article>
        ))}
      </div>
    </section>
    <Closing title="Have a partnership in mind?" text="Tell us about your organisation and when you would like to start.">
      <a className="btn" href="/contact?about=partnership">Send us the details</a>
      <a className="btn alt" href={wa('Hello Ace, I would like to discuss a partnership. My organisation is ')}>Start on WhatsApp</a>
    </Closing>
  </>
);

const TOPICS = [
  ['Managing money', 'Budgeting, saving and keeping personal and business money in order.'],
  ['Investing basics', 'How investing works, how to understand a business and how wealth builds over time.'],
  ['Being intentional', 'The habits and mindset behind good money decisions.'],
];

export const Club = () => (
  <>
    <PageHero title="The 1% Club" lead="A community for discipline, financial knowledge and building wealth slowly. No quick profits, no hype." />
    <section className="band">
      <div className="in">
        <h2>What we talk about</h2>
        <Three items={TOPICS} />
        <p className="soft" style={{ marginTop: 44, fontSize: 16 }}>The club shares general education, not personal financial advice.</p>
      </div>
    </section>
    <Closing title="Think like an investor." text="Sessions and conversation happen on WhatsApp.">
      <a className="btn" href={wa('Hello Ace, I would like to join The 1% Club')}>Join on WhatsApp</a>
    </Closing>
  </>
);

// Only mention the third-party tools this build actually loads.
const THIRD_PARTIES = [
  import.meta.env.VITE_GA_MEASUREMENT_ID && 'Google Analytics',
  import.meta.env.VITE_FB_PIXEL_ID && 'the Meta (Facebook) Pixel',
].filter(Boolean).join(' and ');

export const Privacy = () => (
  <>
    <PageHero title="Privacy" lead="What this website does with your information, in plain words." />
    <section className="band">
      <div className="in">
        <div className="prose">
          <h2>On this website</h2>
          <div>
            <p>We count visits so we can improve the site. We record the pages you open, how long you stay, how far you scroll, whether you press a contact link, the site that sent you here, your type of device and browser, your language, and your country, judged from your time zone. This is stored against a random number kept in your browser, not your name or email.</p>
            {THIRD_PARTIES && <p>We also use {THIRD_PARTIES}, which may set cookies and handle visit information under their own policies.</p>}
            <p>What you type in the findability check and the project brief is kept in your own browser. It reaches us only if you choose to send it.</p>
          </div>
        </div>
        <div className="prose">
          <h2>When you contact us</h2>
          <div><p>If you send a brief on this site, or message us by WhatsApp or email, we receive what you wrote and your contact details, and use them to reply and discuss your project. Briefs sent on this site are stored in our database. WhatsApp and your email provider handle messages under their own policies. The ACEDEMY interest form is a Google Form.</p></div>
        </div>
        <div className="prose">
          <h2>Your choices</h2>
          <div><p>Ask us to show, correct or delete what we hold about you at <a href={`mailto:${EMAIL}`} style={{ overflowWrap: 'anywhere' }}>{EMAIL}</a>.</p></div>
        </div>
      </div>
    </section>
  </>
);

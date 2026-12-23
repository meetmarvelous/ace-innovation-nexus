import React, { useEffect, useState } from 'react';
import { wa } from './content';
import { store } from './store';

// [what the visitor ticks, how to fix it], in the order shown.
const CHECKS = [
  ['We have a claimed Google Business Profile', 'Claim your Google Business Profile with address, hours and phone.'],
  ['Customers have left us 10 or more Google reviews', 'Ask your last twenty happy customers for a Google review.'],
  ['Our website loads quickly on a phone', 'Get a fast mobile website, even a single good page.'],
  ['We use our own recent photos', 'Book one proper photo session of your place, people and product.'],
  ['Our name and logo match on every platform', 'Use one name, one handle and one logo everywhere.'],
  ['We posted something this week', 'Commit to a posting rhythm you can keep for three months.'],
  ['People can message or book us in one tap', 'Put a WhatsApp or booking button wherever people find you.'],
  ['We know where our last ten customers came from', 'Ask every new customer how they found you, and write it down.'],
];
const PRIORITY = [0, 2, 6, 1, 3, 4, 7, 5];

export default function Findability() {
  const [ticked, setTicked] = useState<number[]>([0, 5]);
  const [name, setName] = useState('');

  useEffect(() => {
    const saved = store.get<{ t: number[]; n: string }>('ace-check');
    if (Array.isArray(saved?.t)) { setTicked(saved.t); setName(saved.n || ''); }
  }, []);

  const update = (t: number[], n: string) => { setTicked(t); setName(n); store.set('ace-check', { t, n }); };
  const on = (i: number) => ticked.includes(i);
  const business = name.trim() || 'Your business';
  const score = ticked.length;
  const todo = PRIORITY.filter((i) => !on(i));
  const verdict = score < 3 ? 'hard to find' : score < 6 ? 'found, but easy to skip' : score < 8 ? 'nearly there' : 'easy to find';
  const message = `Hello Ace, I did the findability check on your website.\n\nBusiness: ${business}\nScore: ${score} of 8\n` +
    (todo.length
      ? `Missing:\n${todo.map((i) => '- ' + CHECKS[i][0]).join('\n')}\n\nWhat should we fix first?`
      : '\nWe have the basics. What would you do next?');
  const row = (i: number, yes: React.ReactNode, no: string) => (on(i) ? yes : <div className="off">{no}</div>);

  return (
    <section className="band sky" id="findability">
      <div className="in">
        <h2>What do people see when they look you up?</h2>
        <p className="lead">Tick what is true today and watch your listing fill in. Whatever stays empty is where customers are slipping past.</p>
        <div className="check">
          <ul>
            {CHECKS.map(([label], i) => (
              <li key={label}>
                <label>
                  <input type="checkbox" checked={on(i)} onChange={() => update(on(i) ? ticked.filter((x) => x !== i) : [...ticked, i], name)} />
                  <span>{label}</span>
                </label>
              </li>
            ))}
          </ul>
          <div className="serp">
            <label className="query">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
              <input aria-label="Your business name" placeholder="Type your business name" maxLength={60} autoComplete="organization" value={name} onChange={(e) => update(ticked, e.target.value)} />
            </label>
            <div className="list">
              <div className="bizh"><span className={`ava${on(4) ? ' on' : ''}`}>{on(4) ? business[0].toUpperCase() : '?'}</span><b>{business}</b></div>
              {row(1, <div className="on1"><span className="star" aria-hidden="true">★★★★★</span> 10+ reviews</div>, 'No reviews to go on')}
              {row(0, <div className="on1">Address, opening hours and phone number shown</div>, 'Not on the map')}
              {row(3, <div className="pics" role="img" aria-label="Photo strip"><i /><i /><i /></div>, 'No recent photos')}
              {row(2, <div className="on1" style={{ color: 'var(--link)', fontWeight: 600 }}>Visit website</div>, 'No website people will wait for')}
              {row(5, <div className="on1">Latest post: this week</div>, 'Nothing posted lately')}
              {row(6, <div><span className="wa">Message us</span></div>, 'No quick way to reach you')}
              {row(7, <div className="on1">You can see which channel brings customers</div>, 'No idea what is working')}
            </div>
            <div className="verdict">
              <p className="big" aria-live="polite">{score} of 8: {verdict}</p>
              <p className="soft" style={{ marginTop: 10 }}>Fix these first</p>
              <ul className="fix">
                {todo.length
                  ? todo.slice(0, 3).map((i) => <li key={i}>{CHECKS[i][1]}</li>)
                  : <li>Your basics are in place. The next gain is paid ads and search.</li>}
              </ul>
              <a className="btn" href={wa(message)}>Send my result on WhatsApp</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import React, { useEffect, useState } from 'react';
import { trackLead } from '../lib/analytics';
import { submitEnquiry } from '../lib/enquiry';
import { EMAIL, PHONE, PHONE_DISPLAY, SERVICES, wa } from './content';
import { store } from './store';
import { PageHero } from './ui';

const PARTNERSHIP = 'A partnership';
const NEEDS = [...SERVICES.map((s) => s.title), PARTNERSHIP];
const GOALS = ['More customers', 'A stronger brand', 'A launch or event', 'A new website or app', 'Training my team'];
const TIMES = ['As soon as possible', 'In 1 to 3 months', 'I am flexible'];

const EMPTY = { need: [SERVICES[0].title], goal: GOALS[0], when: TIMES[2], name: '', email: '', biz: '', site: '', more: '' };
type Brief = typeof EMPTY;

function messageFrom(b: Brief) {
  const name = b.name.trim(), biz = b.biz.trim();
  return [
    'Hello Ace,',
    (name || biz) && `I'm ${[name, biz && (name ? 'from ' : 'with ') + biz].filter(Boolean).join(' ')}.`,
    b.need.length > 0 && `We need help with: ${b.need.join(', ')}.`,
    `Main goal: ${b.goal}.`,
    `Timing: ${b.when}.`,
    b.site.trim() && `Find us at: ${b.site.trim()}`,
    b.more.trim(),
  ].filter(Boolean).join('\n');
}

export default function Contact() {
  const [brief, setBrief] = useState<Brief>(EMPTY);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const [copied, setCopied] = useState('');

  useEffect(() => {
    const saved = store.get<Partial<Brief>>('ace-brief-2');
    const partnership = new URLSearchParams(window.location.search).get('about') === 'partnership';
    setBrief((b) => ({ ...b, ...saved, ...(partnership ? { need: [PARTNERSHIP] } : {}) }));
  }, []);

  const set = (patch: Partial<Brief>) => {
    const next = { ...brief, ...patch };
    setBrief(next);
    if (status !== 'sending') setStatus('idle');
    store.set('ace-brief-2', next);
  };
  const message = messageFrom(brief);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'sending' || status === 'sent') return;
    setStatus('sending');
    const service = brief.need.join(', ') || 'Not specified';
    const saved = await submitEnquiry({
      fullName: brief.name.trim(),
      email: brief.email.trim(),
      company: [brief.biz.trim(), brief.site.trim()].filter(Boolean).join(', '),
      service,
      message: [`Main goal: ${brief.goal}`, `Timing: ${brief.when}`, brief.more.trim()].filter(Boolean).join('\n'),
    });
    setStatus(saved ? 'sent' : 'failed');
    if (saved) trackLead(`brief:${service}`);
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(message); setCopied('Copied'); } catch { setCopied('Select the text above to copy'); }
    setTimeout(() => setCopied(''), 2200);
  };

  const radios = (name: 'goal' | 'when', options: string[]) => (
    <div className="pick">
      {options.map((x) => (
        <label key={x}><input type="radio" name={name} checked={brief[name] === x} onChange={() => set({ [name]: x })} /><span>{x}</span></label>
      ))}
    </div>
  );
  const field = (name: 'name' | 'email' | 'biz' | 'site', label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label><span className="lb">{label}</span><input name={name} value={brief[name]} onChange={(e) => set({ [name]: e.target.value })} {...props} /></label>
  );

  return (
    <>
      <PageHero title="Tell us what you need" lead="Fill in what you can, then send it here, on WhatsApp or by email." />
      <section className="band">
        <form className="in brief" onSubmit={send}>
          <div className="f">
            <fieldset>
              <legend>What do you need help with?</legend>
              <div className="pick">
                {NEEDS.map((x) => (
                  <label key={x}>
                    <input type="checkbox" checked={brief.need.includes(x)} onChange={() => set({ need: brief.need.includes(x) ? brief.need.filter((n) => n !== x) : [...brief.need, x] })} />
                    <span>{x}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset><legend>What matters most?</legend>{radios('goal', GOALS)}</fieldset>
            <fieldset><legend>When do you want to start?</legend>{radios('when', TIMES)}</fieldset>
            <div className="two" style={{ gap: 20, alignItems: 'end' }}>
              {field('name', 'Your name', { autoComplete: 'name', required: true })}
              {field('email', 'Your email', { type: 'email', autoComplete: 'email', required: true })}
              {field('biz', 'Your business (optional)', { autoComplete: 'organization' })}
              {field('site', 'Website or Instagram (optional)')}
            </div>
            <label><span className="lb">Anything else? (optional)</span><textarea name="more" value={brief.more} onChange={(e) => set({ more: e.target.value })} /></label>
          </div>
          <div className="note">
            <h3>Your message</h3>
            <pre>{message}</pre>
            <button className="btn" type="submit" disabled={status === 'sending' || status === 'sent'}>
              {status === 'sending' ? 'Sending' : status === 'sent' ? 'Sent' : 'Send to Ace'}
            </button>
            <div aria-live="polite">
              {status === 'sent' && <p className="status">Thank you. We have your message and will reply to {brief.email}.</p>}
              {status === 'failed' && <p className="status fail">Your message was not sent. Please try again, or use WhatsApp or email below. It is already filled in.</p>}
            </div>
            <a className="btn alt" href={wa(message)}>Send on WhatsApp</a>
            <a className="btn alt" href={`mailto:${EMAIL}?subject=${encodeURIComponent('New project' + (brief.biz.trim() ? `: ${brief.biz.trim()}` : ''))}&body=${encodeURIComponent(message)}`}>Send by email</a>
            <button className="btn alt" type="button" onClick={copy}>{copied || 'Copy message'}</button>
          </div>
        </form>
      </section>
      <section className="band sky">
        <div className="in three" style={{ marginTop: 0 }}>
          <div><h3>Phone and WhatsApp</h3><p><a href={`tel:${PHONE}`}>{PHONE_DISPLAY}</a></p></div>
          <div><h3>Email</h3><p style={{ overflowWrap: 'anywhere' }}><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p></div>
          <div><h3>Headquarters</h3><p>Jericho, Ibadan, Oyo State, Nigeria</p></div>
        </div>
      </section>
    </>
  );
}

import React, { useEffect, useState } from 'react';
import { associatedOrganizations } from '../data';
import { getAssociatedOrganizations } from '../lib/dataService';
import { AssociatedOrganization } from '../types';
import { formatExternalUrl } from '../utils/urlFormatter';
import { Closing, PageHero } from './ui';

// Small versions of logos that are large files at their original address.
// A new logo set in the admin panel has a different address, so it is used as is.
const SMALL: Record<string, string> = {
  '/logos/coxwell.svg': 'coxwell',
  '/logos/academy-suites.svg': 'academy-suites',
  '/logos/bellagio.jpg': 'bellagio',
  '/logos/ibadan-central-hospital.svg': 'ich',
  '/logos/ephoenix.jpg': 'ephoenix',
  'https://i.postimg.cc/RC1k2wtP/tia.png': 'tia',
  '/logos/bbfreshseafood.jpg': 'bbfresh',
  '/logos/bbfresh.svg': 'bbexperience',
  '/logos/tolu-medical-centre.svg': 'tolu',
  '/logos/100-10-academy.svg': 'hundredten',
  '/logos/bam-t-dance.svg': 'bamt',
  '/logos/wwwm.svg': 'wwwm',
};
const logoOf = (o: AssociatedOrganization) =>
  !o.logo || o.logo.includes('placeholder') ? null : SMALL[o.logo] ? `/images/site/l-${SMALL[o.logo]}.webp` : o.logo;

let cache: AssociatedOrganization[] | null = null;

function useOrganizations() {
  const [orgs, setOrgs] = useState(cache || associatedOrganizations);
  useEffect(() => {
    if (cache) return;
    let live = true;
    getAssociatedOrganizations().then((list) => { cache = list; if (live) setOrgs(list); }).catch(() => {});
    return () => { live = false; };
  }, []);
  return orgs;
}

/** Up to 12 different client logos, in the order set in the admin panel. */
export function LogoWall() {
  const orgs = useOrganizations();
  const seen = new Set<string>();
  const logos = orgs.filter((o) => {
    const src = logoOf(o);
    return src && !seen.has(src) && seen.add(src);
  }).slice(0, 12);
  return (
    <section className="wall" aria-label="Some of the organisations we work with">
      {logos.map((o) => <img key={o.id} src={logoOf(o)!} alt={o.name} width={285} height={285} decoding="async" />)}
    </section>
  );
}

const Logo = ({ org }: { org: AssociatedOrganization }) => {
  const [failed, setFailed] = useState(false);
  const src = logoOf(org);
  return src && !failed
    ? <img src={src} alt="" width={285} height={285} loading="lazy" decoding="async" onError={() => setFailed(true)} />
    : <i aria-hidden="true">{org.name[0]}</i>;
};

export default function Clients() {
  const orgs = useOrganizations();
  const [sector, setSector] = useState('All');
  const sectors = ['All', ...new Set(orgs.map((o) => o.category))];
  return (
    <>
      <PageHero title="Organisations we work with" lead="Hospitals, hotels, schools, food brands and creative businesses, in Ibadan and well beyond it." />
      <section className="band">
        <div className="in">
          <div className="chips">
            {sectors.map((s) => (
              <button key={s} type="button" aria-pressed={s === sector} onClick={() => setSector(s)}>
                {s} {s === 'All' ? orgs.length : orgs.filter((o) => o.category === s).length}
              </button>
            ))}
          </div>
          <div className="orgs">
            {orgs.filter((o) => sector === 'All' || o.category === sector).map((o) => (
              <div className="org" key={o.id}>
                <Logo org={o} />
                <div>
                  <b>{o.name}</b>
                  {o.location && <small>{o.location}</small>}
                  <div className="links">
                    {o.links.map((l) => (
                      <a key={l.url} href={formatExternalUrl(l.url)} target="_blank" rel="noopener noreferrer" aria-label={`${o.name} on ${l.label || 'the web'}`}>{l.label || 'Visit'}</a>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <Closing title="Room for one more." text="Tell us about your organisation." />
    </>
  );
}

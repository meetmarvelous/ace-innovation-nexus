import React from 'react';
import { wa } from './content';

const MARK_PATH = 'M247.38 329.43C267.07 348.59 300.79 355.82 329.57 340.32C351.06 328.71 370.09 304.88 367.76 271.11C366.19 248.24 326.66 182.98 304.31 146.31C287.43 118.58 273.35 88.52 249.52 65.84C200.01 18.75 138.75 46.14 118.54 97.23C135.51 88.05 148.16 81.91 178.37 87.1C233.49 96.56 261.65 171.66 287.29 216.37C293.52 227.21 299.6 237.87 306.21 249.19C310.35 256.27 315.06 264.6 317.01 272.54C322.38 294.47 300.79 306.21 282.29 290.66C258.03 270.26 233.54 214.23 221.84 193.4C202.81 159.44 179.94 124.2 130.9 132.47C81.91 140.79 62.22 191.88 35.68 239.01C4.91 293.56 46.91 356.25 108.36 347.64C126.43 345.12 138.89 337.04 148.59 326.43C155.2 319.25 169.14 298.65 172.75 289.38L144.84 241.1C144.36 241.53 144.12 241.91 142.7 243.63L124.14 275.11C103.13 311.07 73.45 302.22 75.39 278.06C76.77 260.18 94.28 236.06 99.7 226.83C115.73 199.44 139.98 155.25 168.86 200.48C174.13 208.81 179.94 219.89 183.84 226.55C187.59 232.92 190.54 238.3 194.2 244.72C211.23 271.35 225.55 308.16 247.38 329.43Z';

/** Defines the logo shape once; <Mark /> reuses it. */
export const MarkDefs = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
    <defs><path id="mk" fill="currentColor" fillRule="evenodd" d={MARK_PATH} /></defs>
  </svg>
);

export const Mark = ({ style }: { style?: React.CSSProperties; key?: React.Key }) => (
  <svg viewBox="15 32 366 326" aria-hidden="true" style={style}><use href="#mk" /></svg>
);

export const Arrow = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export const Ticks = ({ items }: { items: string[] }) => (
  <ul className="ticks">{items.map((x) => <li key={x}>{x}</li>)}</ul>
);

export const PageHero = ({ title, lead }: { title: string; lead: string }) => (
  <section className="phero"><div className="in"><h1>{title}</h1><p className="lead">{lead}</p></div><Mark /></section>
);

interface ClosingProps {
  title?: string;
  text?: string;
  children?: React.ReactNode;
}

export const Closing = ({
  title = 'Tell us what you are trying to grow.',
  text = 'The first conversation is free, in person or online.',
  children,
}: ClosingProps) => (
  <section className="band end">
    <div className="in">
      <h2>{title}</h2>
      {text && <p className="lead" style={{ color: 'inherit' }}>{text}</p>}
      <div className="row">
        {children || (
          <>
            <a className="btn" href="/contact">Start your brief</a>
            <a className="btn alt" href={wa('Hello Ace, I would like to talk about growing my business.')}>WhatsApp 0813 391 5634</a>
          </>
        )}
      </div>
    </div>
    <Mark />
  </section>
);

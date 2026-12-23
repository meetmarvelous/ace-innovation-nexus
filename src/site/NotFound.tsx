import React from 'react';
import { Closing, PageHero } from './ui';

export default function NotFound() {
  return (
    <>
      <PageHero title="This page is hard to find." lead="It has moved or never existed. Unlike your business, we can live with that." />
      <Closing title="Try one of these instead." text="">
        <a className="btn" href="/">Go to the home page</a>
        <a className="btn alt" href="/our-work">See our work</a>
      </Closing>
    </>
  );
}

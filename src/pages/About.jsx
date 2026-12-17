import React from 'react';
import { EditorialHero, DarkCTA } from '../components/EditorialSections';

const principles = [
  ['01', 'Make the signal visible', 'Bring meaningful changes to the surface across systems and partners.'],
  ['02', 'Follow the evidence', 'Connect each finding to its source and the context needed to act.'],
  ['03', 'Verify what changed', 'Compare outcomes, learn from decisions, and keep improving.'],
];

export default function About() {
  return <main className="editorial-page">
    <EditorialHero eyebrow="ABOUT SPIGAP" title="The data already knows." description="We believe programmatic teams should be able to understand the path behind every decision." />
    <section className="about-editorial"><div className="site-container about-editorial-row grid grid-cols-1 items-start gap-8 py-14 lg:grid-cols-[.8fr_1.2fr] lg:gap-20 lg:py-24"><div><p className="feature-kicker">WHY WE EXIST</p><h2>Clarity from complexity.</h2></div><div><p>Programmatic advertising produces useful signals across many systems, partners, and workflows. When that information is fragmented, even simple questions take too long to answer.</p><p>SPIGap brings the evidence together so teams can see what changed, understand why it matters, and move with confidence.</p></div></div></section>
    <section className="site-container about-editorial-principles"><p className="eyebrow">OUR APPROACH</p><h2>From data to decisions.</h2><div className="about-feature-list mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">{principles.map(([number, title, description]) => <article key={number}><span>{number}</span><div><h3>{title}</h3><p>{description}</p></div></article>)}</div></section>
    <DarkCTA title="Let's close the gap." description="See how a more connected view of your supply path can support your next decision." />
  </main>;
}

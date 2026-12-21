import React from 'react';
import { EditorialHero, DarkCTA } from '../components/EditorialSections';
// import WorkflowPlaceholder from '../components/WorkflowPlaceholder';
import monitoring from '../assets/monitoring-tracing.svg';
import mapping from '../assets/mapping-standardization.svg';
import replay from '../assets/replay.svg';
import economics from '../assets/deal-economics.svg';

const features = [
  {
    id: 'monitoring', number: '01', label: 'Monitoring & Tracing',
    title: 'Monitoring & Tracing',
    description: 'Trace the programmatic path of your inventory streams. Pinpoint changes, hidden seller layers, and inventory issues as they happen.',
    bullets: ['Request-to-receipt tracing', 'Clear change signals across partners', 'Alerts for unexpected supply paths'],
    image: monitoring,
  },
  {
    id: 'mapping', number: '02', label: 'Mapping & Standardization',
    title: 'Mapping & Standardization',
    description: 'Turn inconsistent fields and siloed data into a common language, so teams can compare signals across sources.',
    bullets: ['Unified field mapping', 'Consistent partner and seller records', 'Comparable data across systems'],
    image: mapping,
  },
  {
    id: 'replay', number: '03', label: 'Replay',
    title: 'Replay',
    description: 'Review historical decisions and explore alternative supply paths using the evidence already available to your team.',
    bullets: ['Explore historical outcomes', 'Compare proposed changes', 'Understand the impact before acting'],
    image: replay,
  },
  {
    id: 'economics', number: '04', label: 'Deal Economics',
    title: 'Incentive-Adjusted Deal Economics',
    description: 'Look beyond the visible price to understand the real cost of supply, including fees, commitments, and incentives.',
    bullets: ['Understand effective costs', 'Compare deal terms in context', 'Spot margin and yield opportunities'],
    image: economics,
  },
];

const audiences = [
  ['Agencies', 'Connect campaign outcomes to supply path decisions.'],
  ['DSPs', 'Investigate routing, spend, and deal performance.'],
  ['SSPs', 'Diagnose marketplace issues with shared evidence.'],
  ['Publishers', 'Understand inventory delivery and demand relationships.'],
];

export default function PlatformsSolutions() {
  return <main className="editorial-page">
    <EditorialHero
      eyebrow="SUPPLY PATH INTELLIGENCE"
      title="Engineered for the four pillars of programmatic flow."
      description="SPIGap connects fragmented programmatic signals to a clearer, more consistent view of the entire supply path."
    />
    <nav className="feature-index" aria-label="Platform pillars"><div className="site-container">
      {features.map(feature => <a key={feature.id} href={`#${feature.id}`}>{feature.number} {feature.label}</a>)}
    </div></nav>
    <div className="feature-area"><div className="site-container">
      {features.map((feature, index) => {
  const imageFirst = index % 2 === 1;

  return (
    <section
      key={feature.id}
      id={feature.id}
      aria-labelledby={`${feature.id}-title`}
      className="grid scroll-mt-5 grid-cols-1 items-center gap-6 py-12 lg:min-h-[390px] lg:grid-cols-2 lg:gap-20"
    >
      <div
        className={`feature-copy ${
          imageFirst ? 'lg:col-start-2 lg:row-start-1' : ''
        }`}
      >
        <p className="feature-kicker">PILLAR {feature.number}</p>

        <h2 id={`${feature.id}-title`}>{feature.title}</h2>

        <p>{feature.description}</p>

        <ul>
          {feature.bullets.map((bullet) => (
            <li key={bullet}>
              <span aria-hidden="true">✓</span>
              {bullet}
            </li>
          ))}
        </ul>
      </div>

      <div
        className={`feature-visual ${
          imageFirst ? 'lg:col-start-1 lg:row-start-1' : ''
        }`}
      >
        <img src={feature.image} alt="" loading="lazy" />
      </div>
    </section>
  );
})}
    </div></div>
    {/* <section className="site-container editorial-workflow grid grid-cols-1 items-center gap-8 py-14 lg:grid-cols-[.85fr_1.15fr] lg:gap-16 lg:py-20"><div><p className="eyebrow">ONE CONNECTED WORKFLOW</p><h2>From signal to outcome.</h2><p>Monitor, investigate, understand, act, and verify in one continuous loop.</p></div><WorkflowPlaceholder /></section> */}
    <section className="site-container editorial-audiences"><p className="eyebrow">BUILT FOR THE ECOSYSTEM</p><h2>One clearer picture. Different perspectives.</h2><div className="editorial-audience-grid mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">{audiences.map(([title, description]) => <article key={title}><h3>{title}</h3><p>{description}</p></article>)}</div></section>
    <DarkCTA title="Trace your first programmatic flow." description="See how SPIGap could connect the evidence your team already has." linkText="Schedule a Walkthrough" />
  </main>;
}

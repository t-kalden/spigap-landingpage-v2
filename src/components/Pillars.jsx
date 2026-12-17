import React from 'react';
import { Link } from 'react-router-dom';
import monitoring from '../assets/monitoring-tracing.svg';
import mapping from '../assets/mapping-standardization.svg';
import replay from '../assets/replay.svg';
import economics from '../assets/deal-economics.svg';

export const pillars = [
  { title: 'Monitoring & Tracing', description: 'Know when something changes — and where.', icon: monitoring },
  { title: 'Mapping & Standardization', description: 'Make fragmented data speak the same language.', icon: mapping },
  { title: 'Replay', description: 'Validate the decision before you make it.', icon: replay },
  { title: 'Incentive-Adjusted Deal Economics', description: 'Understand what inventory really costs.', icon: economics },
];

export default function Pillars({ showLinks = true }) {
  return (
    <section className="pillars site-container" aria-labelledby="pillars-title">
      <div className="section-heading-row">
        <h2 id="pillars-title" className="eyebrow">FOUR PILLARS</h2>
        {/* {showLinks && <Link className="text-link" to="/platforms-and-solutions">Explore the platform <span aria-hidden="true">→</span></Link>} */}
      </div>
      <div className="pillar-grid audience-grid grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4 lg:gap-0">
        {pillars.map((pillar, index) => (
          <article className="pillar" key={pillar.title}>
            <span className="pillar-number">0{index + 1}</span>
            <h3>{pillar.title}</h3>
            <img src={pillar.icon} alt={pillar.title} loading="lazy" />
            <p>{pillar.description}</p>
          </article>
        ))}
      </div>
      {showLinks && <Link className="pillar-arrow" to="/platforms-and-solutions" aria-label="Explore platforms and solutions">
        <span aria-hidden="true"> Explore the platform →</span>
      </Link>}
    </section>
  );
}

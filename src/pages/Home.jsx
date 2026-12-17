import React from 'react';
import { Link } from 'react-router-dom';
import symbol from '../assets/logo.png';
import Pillars from '../components/Pillars';
// import WorkflowPlaceholder from '../components/WorkflowPlaceholder';

const inputs = ['DSPs', 'SSPs', 'Publishers', 'Agencies', 'Auction Streams', 'Reports', 'Spreadsheets', 'Inconsistent Fields', 'Siloed Data'];
const outcomes = ['CLEARER INSIGHTS', 'LOWER WASTE', 'HIGHER PERFORMANCE', 'GREATER TRUST'];
const stages = [
  ['Monitor', 'Something changed.'],
  ['Investigate', 'Where did it happen?'],
  ['Understand', 'Why does it matter?'],
  ['Act', 'What should we do?'],
  ['Verify', 'Did it actually work?'],
];
const audiences = [
  ['◎', 'Agencies', 'Monitor campaigns, media costs, and client-facing issues.'],
  ['⬡', 'DSPs', 'Investigate spend, routing, and deal economics.'],
  ['◇', 'SSPs', 'Protect marketplace trust and diagnose deal issues.'],
  ['▣', 'Publishers', 'Understand inventory delivery, revenue, and demand partners.'],
];

function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="site-container hero-copy">

        <p className="eyebrow">SUPPLY PATH INTELLIGENCE</p>
        <h1 id="hero-title">CLOSE THE <span>GAP.</span></h1>
        <p className="hero-subtitle">Turn fragmented programmatic data into evidence-backed decisions.</p>
        <div className="hero-actions">
          <Link className="button" to="/request-a-demo">Request a Demo <span aria-hidden="true">→</span></Link>
          <Link className="button button-pale" to="/platforms-and-solutions">See How It Works <span className="play-icon" aria-hidden="true">▶</span></Link>
        </div>
      </div>
      <div className="hero-diagram" aria-label="SPIGap connects fragmented sources to clearer programmatic decisions">
        <div className="hero-inputs">{inputs.map(input => <span key={input}>{input}</span>)}</div>
        <div className="hero-symbol"><img src={symbol} alt="SPIGap" /><span>FROM DATA<br />TO DECISIONS</span></div>
        <div className="hero-outcomes">{outcomes.map(outcome => <span key={outcome}>{outcome}</span>)}</div>
      </div>
    </section>
  );
}

// function Workflow() {
//   return (
//     <section className="workflow" aria-labelledby="workflow-title">
//       <div className="site-container workflow-layout grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(190px,245px)_minmax(145px,165px)_minmax(0,1fr)]">
//         <div className="workflow-intro">
//           <p className="eyebrow">THE PLATFORM</p>
//           <h2 id="workflow-title">From signal<br />to outcome.</h2>
//           <p>Monitor, investigate, compare, act, and verify — all in one workflow.</p>
//           <Link className="button button-pale" to="/platforms-and-solutions">See the Platform <span aria-hidden="true">→</span></Link>
//         </div>
//         <ol className="workflow-steps">{stages.map(([title, detail]) => <li key={title}><strong>{title}</strong><span>{detail}</span></li>)}</ol>
//         {/* <WorkflowPlaceholder /> */}
//       </div>
//     </section>
//   );
// }

function Ecosystem() {
  return (
    <section className="ecosystem grid grid-cols-1 gap-6 py-10 lg:grid-cols-[36%_1fr] site-container" aria-labelledby="ecosystem-title">
      <div className="ecosystem-heading"><p className="eyebrow">BUILT FOR THE PROGRAMMATIC ECOSYSTEM</p><h2 id="ecosystem-title">Different perspectives.<br />A clearer picture.</h2></div>
      <div className="pillar-grid audience-grid grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4 lg:gap-0">
        {audiences.map(([icon, name, description]) => (
          <article key={name}>
            <div className="flex items-center gap-2">
              <span className="audience-icon shrink-0" aria-hidden="true">
                {icon}
              </span>
              <h3>{name}</h3>
            </div>
            <p>{description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function FinalCTA() {
  return (
    <section className="final-cta"><div className="site-container final-cta-inner">
      <div><p className="eyebrow">THE DATA ALREADY KNOWS.</p><h2>CLOSE THE <span>GAP.</span></h2></div>
      <Link className="button" to="/request-a-demo">Request a Demo <span aria-hidden="true">→</span></Link>
    </div></section>
  );
}

export default function Home() {
  return <main>
    <Hero />
    <Pillars />
    {/* <Workflow /> */}
    <Ecosystem />
    <FinalCTA />
  </main>;
}

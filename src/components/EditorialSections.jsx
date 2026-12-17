import React from 'react';
import { Link } from 'react-router-dom';
import symbol from '../assets/logo.png';

export function EditorialHero({ eyebrow, title, description }) {
  return (
    <section className="editorial-hero" aria-label={eyebrow}>
      <div className="site-container editorial-hero-copy">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {/* <div className="editorial-logo-band" aria-hidden="true">
        <img src={symbol} alt="" />
      </div> */}
    </section>
  );
}

export function DarkCTA({ title, description, linkText = 'Request a Demo' }) {
  return (
    <section className="site-container editorial-cta">
      <h2>{title}</h2>
      <p>{description}</p>
      <Link className="button" to="/request-a-demo">{linkText} <span aria-hidden="true">→</span></Link>
    </section>
  );
}

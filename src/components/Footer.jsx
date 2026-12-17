import React from 'react';
import { Link } from 'react-router-dom';
import Brand from './Brand';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-container footer-inner">
        <Brand />
        <p>Clarity across the programmatic supply path.</p>
        <nav aria-label="Footer navigation">
          <Link to="/platforms-and-solutions">Platforms & Solutions</Link>
          <Link to="/about">About</Link>
          <Link to="/request-a-demo">Request a Demo</Link>
        </nav>
        <small>© {new Date().getFullYear()} SPIGap</small>
      </div>
    </footer>
  );
}

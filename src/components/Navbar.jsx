import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Brand from './Brand';
import ThemeToggle from './ThemeToggle';

const navigation = [
  ['Home', '/'],
  ['Platforms & Solutions', '/platforms-and-solutions'],
  ['About', '/about'],
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  React.useEffect(() => setOpen(false), [location.pathname]);

  return (
    <header className="site-header">
      <div className="site-container nav-inner">
        <Brand />
        <div className="ml-auto flex items-center gap-2 min-[761px]:order-last min-[761px]:ml-0">
        <ThemeToggle />
        <button className="menu-toggle" type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="primary-navigation" onClick={() => setOpen(!open)}>
          <span aria-hidden="true">{open ? '✕' : '☰'}</span>
        </button>
        </div>
        <nav id="primary-navigation" className={`nav-links ${open ? 'is-open' : ''}`} aria-label="Main navigation">
          {navigation.map(([label, path]) => <NavLink key={path} to={path} end={path === '/'}>{label}</NavLink>)}
          <Link className="button nav-demo-mobile" to="/request-a-demo">Request a Demo <span aria-hidden="true">→</span></Link>
        </nav>
        <Link className="button nav-demo" to="/request-a-demo">Request a Demo <span aria-hidden="true">→</span></Link>
      </div>
    </header>
  );
}

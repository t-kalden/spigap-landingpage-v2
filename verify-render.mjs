import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
try {
  const [{ default: Navbar }, { default: Footer }, { default: Home }, { default: PlatformsSolutions }, { default: About }, { default: RequestDemo }] = await Promise.all([
    vite.ssrLoadModule('/src/components/Navbar.jsx'),
    vite.ssrLoadModule('/src/components/Footer.jsx'),
    vite.ssrLoadModule('/src/pages/Home.jsx'),
    vite.ssrLoadModule('/src/pages/PlatformsSolutions.jsx'),
    vite.ssrLoadModule('/src/pages/About.jsx'),
    vite.ssrLoadModule('/src/pages/RequestDemo.jsx'),
  ]);
  const routes = [
    ['/', Home, 'CLOSE THE'],
    ['/platforms-and-solutions', PlatformsSolutions, 'Engineered for the four pillars'],
    ['/about', About, 'The data already knows'],
    ['/request-a-demo', RequestDemo, 'See the supply path'],
  ];
  for (const [path, Page, marker] of routes) {
    const html = renderToString(React.createElement(MemoryRouter, { initialEntries: [path] }, React.createElement(React.Fragment, null, React.createElement(Navbar), React.createElement(Page), React.createElement(Footer))));
    if (!html.includes(marker)) throw new Error(`Missing page content on ${path}`);
    if (!html.includes('href="/request-a-demo"')) throw new Error(`Missing demo link on ${path}`);
    console.log(`${path}: rendered ${html.length} characters`);
  }
} finally { await vite.close(); }

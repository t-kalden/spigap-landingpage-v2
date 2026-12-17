import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import PlatformsSolutions from './pages/PlatformsSolutions';
import About from './pages/About';
import RequestDemo from './pages/RequestDemo';
import './styles.css';

function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/platforms-and-solutions" element={<PlatformsSolutions />} />
        <Route path="/about" element={<About />} />
        <Route path="/request-a-demo" element={<RequestDemo />} />
        <Route path="/request-demo" element={<Navigate to="/request-a-demo" replace />} />
        <Route path="/contact" element={<Navigate to="/request-a-demo" replace />} />
        <Route path="*" element={<main className="site-container not-found"><h1>Page not found</h1><a href="/">Back to home</a></main>} />
      </Routes>
      <Footer />
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);

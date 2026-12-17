import React from 'react';
import { Link } from 'react-router-dom';
import symbol from '../assets/logo.png';

export default function Brand({ className = '' }) {
  return (
    <Link className={`brand ${className}`} to="/" aria-label="SPIGap home">
      <img src={symbol} alt="" />
      <span>spi<span>gap</span></span>
    </Link>
  );
}

'use client';

import React from 'react';
import { useAuth } from './components/AuthProvider';
import { FileText } from 'lucide-react';

export default function Home() {
  useAuth();

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      backgroundColor: '#0d0e12',
      color: '#f3f4f6',
      fontFamily: 'sans-serif'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <FileText size={48} color="#6366f1" />
        <h1 style={{
          fontSize: '2.5rem',
          fontWeight: 800,
          background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '-1px',
          margin: 0
        }}>
          Ajaai Docs
        </h1>
      </div>
    </div>
  );
}

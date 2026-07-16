'use client';

import React, { useState } from 'react';
import { useAuth } from '../components/AuthProvider';
import styles from './login.module.css';
import { FileText, ArrowRight, LogIn } from 'lucide-react';

export default function LoginPage() {
  const { login, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const seededUsers = [
    { name: 'Alice', email: 'alice@test.com', role: 'Owner/Editor' },
    { name: 'Bob', email: 'bob@test.com', role: 'Editor/Viewer' },
    { name: 'Charlie', email: 'charlie@test.com', role: 'Viewer' },
  ];

  const handleLogin = async (targetEmail: string) => {
    if (!targetEmail.trim()) {
      setError('Please enter an email address.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      await login(targetEmail);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed. Please verify the email and try again.');
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleLogin(email);
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.logo}>
          <FileText className={styles.logoText} size={48} style={{ color: '#6366f1' }} />
          <span className={styles.logoText}>Ajaai Docs</span>
        </div>
      </div>
    );
  }

  return (
    <main className={styles.container}>
      <div className={styles.glow} />
      <div className={styles.glowSecond} />

      <div className={styles.card}>
        <header className={styles.logo}>
          <FileText size={32} style={{ stroke: 'url(#gradient)', color: '#6366f1' }} />
          <h1 className={styles.logoText}>Ajaai Docs</h1>
        </header>
        
        <h2 className={styles.title}>Welcome back</h2>
        <p className={styles.subtitle}>
          Sign in to access, create, and collaborate on your rich-text documents.
        </p>

        {error && <div className={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.inputGroup}>
            <label htmlFor="email" className={styles.label}>
              Email Address
            </label>
            <input
              id="email"
              type="email"
              placeholder="name@example.com"
              className={styles.input}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Signing in...' : 'Sign In'}
            <LogIn size={18} />
          </button>
        </form>

        <div className={styles.divider}>
          <span className={styles.dividerSpan}>Or Sign In As Demo User</span>
        </div>

        <section className={styles.seedList}>
          {seededUsers.map((u) => (
            <button
              key={u.email}
              type="button"
              className={styles.seedBtn}
              onClick={() => handleLogin(u.email)}
              disabled={isSubmitting}
            >
              <div className={styles.seedInfo}>
                <span className={styles.seedName}>{u.name}</span>
                <span className={styles.seedEmail}>{u.email}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className={styles.seedBadge}>{u.role}</span>
                <ArrowRight size={14} />
              </div>
            </button>
          ))}
        </section>
      </div>
    </main>
  );
}

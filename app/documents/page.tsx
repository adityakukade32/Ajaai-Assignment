'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../components/AuthProvider';
import { useRouter } from 'next/navigation';
import styles from './Dashboard.module.css';
import { 
  FileText, 
  Plus, 
  Trash2, 
  Upload, 
  Share2, 
  Users, 
  Clock, 
  User as UserIcon,
  LogOut
} from 'lucide-react';
import { Document } from '@/lib/database';

export default function DashboardPage() {
  const { user, token, logout, loading: authLoading } = useAuth();
  const router = useRouter();
  
  const [ownedDocs, setOwnedDocs] = useState<Document[]>([]);
  const [sharedDocs, setSharedDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const fetchDocuments = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const response = await fetch('/api/documents', {
        headers: {
          'x-user-id': user.id.toString(),
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch documents');
      }

      const data = await response.json();
      setOwnedDocs(data.owned || []);
      setSharedDocs(data.shared || []);
      setError(null);
    } catch (err: unknown) {
      console.error(err);
      setError('Could not load documents. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user, token]);

  useEffect(() => {
    if (!authLoading && user) {
      fetchDocuments();
    }
  }, [user, authLoading, fetchDocuments]);

  const handleCreateDocument = async () => {
    if (!user) return;
    try {
      const response = await fetch('/api/documents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id.toString(),
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ title: 'Untitled Document' }),
      });

      if (!response.ok) {
        throw new Error('Failed to create document');
      }

      const data = await response.json();
      router.push(`/documents/${data.documentId}`);
    } catch (err) {
      console.error(err);
      alert('Failed to create new document.');
    }
  };

  const handleDeleteDocument = async (e: React.MouseEvent, docId: number, title: string) => {
    e.stopPropagation(); // Avoid triggering card click redirect
    if (!user) return;
    
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/documents/${docId}`, {
        method: 'DELETE',
        headers: {
          'x-user-id': user.id.toString(),
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete');
      }

      // Optimistic updates
      setOwnedDocs(ownedDocs.filter(d => d.id !== docId));
    } catch (err: unknown) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Failed to delete document.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Check extension
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (extension !== 'txt' && extension !== 'md') {
      alert('Only .txt and .md files are supported.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploading(true);
      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'x-user-id': user.id.toString(),
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to upload file');
      }

      const data = await response.json();
      router.push(`/documents/${data.documentId}`);
    } catch (err: unknown) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'File import failed.');
    } finally {
      setUploading(false);
      // Clear input
      e.target.value = '';
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString(undefined, { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  if (authLoading || !user) {
    return (
      <div className={styles.container} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className={styles.logo}>
          <FileText className={styles.logoText} size={48} style={{ color: '#6366f1' }} />
          <span className={styles.logoText}>Loading Dashboard...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.logo} onClick={() => router.push('/documents')}>
            <FileText size={24} color="#6366f1" />
            <h1 className={styles.logoText}>Ajaai Docs</h1>
          </div>
          <div className={styles.userSection}>
            <div className={styles.userInfo}>
              <span className={styles.userName}>{user.name}</span>
              <span className={styles.userEmail}>{user.email}</span>
            </div>
            <button className={styles.logoutBtn} onClick={logout} title="Log Out">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.heroSection}>
          <div className={styles.welcomeText}>
            <h2>Hello, {user.name}</h2>
            <p>Create a new document, import a file, or collaborate on shared files.</p>
          </div>
          <div className={styles.actions}>
            <button className={styles.newDocBtn} onClick={handleCreateDocument}>
              <Plus size={20} />
              New Document
            </button>
            <div className={styles.uploadArea}>
              <Upload size={18} />
              {uploading ? 'Importing...' : 'Import .txt / .md'}
              <input 
                type="file" 
                className={styles.fileInput} 
                accept=".txt,.md" 
                onChange={handleFileUpload}
                disabled={uploading}
              />
            </div>
          </div>
        </section>

        {error && <div className={styles.error} style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', color: '#f87171', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>{error}</div>}

        {/* My Documents Section */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <FileText className={styles.sectionIcon} size={18} />
            <h3>My Documents</h3>
          </div>
          
          {loading ? (
            <div style={{ color: '#9ca3af', fontStyle: 'italic' }}>Loading files...</div>
          ) : ownedDocs.length === 0 ? (
            <div className={styles.emptyState}>
              <FileText size={36} style={{ strokeWidth: 1.5 }} />
              <p>You haven&apos;t created any documents yet. Click &ldquo;New Document&rdquo; above to get started!</p>
            </div>
          ) : (
            <div className={styles.docGrid}>
              {ownedDocs.map((doc) => (
                <div 
                  key={doc.id} 
                  className={styles.docCard} 
                  onClick={() => router.push(`/documents/${doc.id}`)}
                >
                  <div className={styles.docCardGlow} />
                  <div className={styles.docCardHeader}>
                    <h4 className={styles.docTitle}>{doc.title}</h4>
                    <span className={`${styles.badge} ${styles.badgeOwner}`}>Owner</span>
                  </div>
                  <div className={styles.docMeta}>
                    <div className={styles.docDate}>
                      <Clock size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} />
                      Updated {formatDate(doc.updated_at)}
                    </div>
                  </div>
                  <div className={styles.docCardFooter}>
                    <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>ID: {doc.id}</span>
                    <button 
                      className={styles.deleteBtn}
                      onClick={(e) => handleDeleteDocument(e, doc.id, doc.title)}
                      title="Delete document"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Shared With Me Section */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <Users className={styles.sectionIcon} size={18} />
            <h3>Shared With Me</h3>
          </div>

          {loading ? (
            <div style={{ color: '#9ca3af', fontStyle: 'italic' }}>Loading shared files...</div>
          ) : sharedDocs.length === 0 ? (
            <div className={styles.emptyState}>
              <Share2 size={36} style={{ strokeWidth: 1.5 }} />
              <p>No documents have been shared with you yet.</p>
            </div>
          ) : (
            <div className={styles.docGrid}>
              {sharedDocs.map((doc) => (
                <div 
                  key={doc.id} 
                  className={styles.docCard} 
                  onClick={() => router.push(`/documents/${doc.id}`)}
                >
                  <div className={styles.docCardGlow} />
                  <div className={styles.docCardHeader}>
                    <h4 className={styles.docTitle}>{doc.title}</h4>
                    <span className={`${styles.badge} ${doc.permission === 'edit' ? styles.badgeEdit : styles.badgeView}`}>
                      {doc.permission === 'edit' ? 'Can Edit' : 'View Only'}
                    </span>
                  </div>
                  <div className={styles.docMeta}>
                    <div className={styles.docDate}>
                      <Clock size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} />
                      Updated {formatDate(doc.updated_at)}
                    </div>
                    <div className={styles.docOwner}>
                      <UserIcon size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} />
                      By: <span className={styles.docOwnerStrong}>{doc.owner_name}</span> ({doc.owner_email})
                    </div>
                  </div>
                  <div className={styles.docCardFooter}>
                    <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>ID: {doc.id}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

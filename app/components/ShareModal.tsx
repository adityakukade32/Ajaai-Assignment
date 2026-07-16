'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthProvider';
import styles from './ShareModal.module.css';
import { X, Trash2, Loader } from 'lucide-react';

interface ShareUser {
  id: number; // Share row ID
  document_id: number;
  shared_with_user_id: number;
  shared_user_email: string;
  shared_user_name: string;
  permission: 'view' | 'edit';
}

interface ShareModalProps {
  documentId: number;
  documentTitle: string;
  isOwner: boolean;
  onClose: () => void;
}

export default function ShareModal({ documentId, documentTitle, isOwner, onClose }: ShareModalProps) {
  const { user, token } = useAuth();
  
  const [email, setEmail] = useState('');
  const [permission, setPermission] = useState<'view' | 'edit'>('edit');
  const [shares, setShares] = useState<ShareUser[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchShares = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const response = await fetch(`/api/documents/${documentId}/shares`, {
        headers: {
          'x-user-id': user.id.toString(),
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to load sharing details');
      }

      const data = await response.json();
      setShares(data.shares || []);
      setError(null);
    } catch (err: unknown) {
      console.error(err);
      setError('Could not retrieve sharing details.');
    } finally {
      setLoading(false);
    }
  }, [user, token, documentId]);

  useEffect(() => {
    fetchShares();
  }, [fetchShares]);

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !user) return;

    try {
      setSharing(true);
      setError(null);
      const response = await fetch(`/api/documents/${documentId}/share`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id.toString(),
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ email: email.trim(), permission }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to share document');
      }

      setEmail('');
      fetchShares(); // Refresh shared list
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to share document.');
    } finally {
      setSharing(false);
    }
  };

  const handleRevoke = async (sharedUserId: number) => {
    if (!user) return;
    
    if (!window.confirm('Are you sure you want to revoke this user\'s access?')) {
      return;
    }

    try {
      setError(null);
      const response = await fetch(`/api/documents/${documentId}/share/${sharedUserId}`, {
        method: 'DELETE',
        headers: {
          'x-user-id': user.id.toString(),
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to revoke sharing');
      }

      // Update local state optimistically
      setShares(shares.filter(s => s.shared_with_user_id !== sharedUserId));
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to revoke access.');
    }
  };

  // Prevent click on modal from closing it
  const handleModalClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={handleModalClick}>
        <div className={styles.header}>
          <h3>Share &ldquo;{documentTitle}&rdquo;</h3>
          <button className={styles.closeBtn} onClick={onClose} title="Close Modal">
            <X size={18} />
          </button>
        </div>

        <div className={styles.body}>
          {error && <p className={styles.errorText}>{error}</p>}

          {/* Add Share Form */}
          <form onSubmit={handleShare} className={styles.form}>
            <div className={styles.inputRow}>
              <div className={styles.inputGroup}>
                <label className={styles.label}>Email Address</label>
                <input
                  type="email"
                  className={styles.input}
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={sharing}
                  required
                />
              </div>

              <div className={styles.inputGroup} style={{ flex: '0 0 110px' }}>
                <label className={styles.label}>Access</label>
                <select
                  className={styles.select}
                  value={permission}
                  onChange={(e) => setPermission(e.target.value as 'view' | 'edit')}
                  disabled={sharing}
                >
                  <option value="edit">Can Edit</option>
                  <option value="view">View Only</option>
                </select>
              </div>
            </div>

            <button type="submit" className={styles.submitBtn} disabled={sharing || !email.trim()}>
              {sharing ? 'Sharing...' : 'Share'}
            </button>
          </form>

          {/* Shared List */}
          <div className={styles.sharedListSection}>
            <h4 className={styles.sharedListTitle}>Shared with</h4>
            
            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '1rem 0' }}>
                <Loader className="animate-spin" size={20} color="#9ca3af" />
              </div>
            ) : shares.length === 0 ? (
              <p className={styles.emptyShares}>Not shared with anyone yet.</p>
            ) : (
              <div className={styles.sharedList}>
                {shares.map((share) => (
                  <div key={share.shared_with_user_id} className={styles.sharedItem}>
                    <div className={styles.sharedUserInfo}>
                      <span className={styles.sharedName}>{share.shared_user_name}</span>
                      <span className={styles.sharedEmail}>{share.shared_user_email}</span>
                    </div>

                    <div className={styles.sharedMeta}>
                      <span className={`${styles.badge} ${
                        share.permission === 'edit' ? styles.badgeEdit : styles.badgeView
                      }`}>
                        {share.permission === 'edit' ? 'Editor' : 'Viewer'}
                      </span>

                      {/* Only owners can revoke sharing */}
                      {isOwner && (
                        <button
                          className={styles.removeBtn}
                          onClick={() => handleRevoke(share.shared_with_user_id)}
                          title="Revoke access"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

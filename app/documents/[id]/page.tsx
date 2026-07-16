'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useAuth } from '../../components/AuthProvider';
import { useRouter } from 'next/navigation';
import styles from './Editor.module.css';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import { 
  ArrowLeft, 
  Bold as BoldIcon, 
  Italic as ItalicIcon, 
  Underline as UnderlineIcon, 
  Heading1, 
  Heading2, 
  Heading3, 
  List, 
  ListOrdered, 
  Undo, 
  Redo, 
  Share2, 
  Trash2, 
  Save, 
  Check, 
  AlertCircle,
  Eye,
  FileText
} from 'lucide-react';
import ShareModal from '../../components/ShareModal';
import { Document } from '@/lib/database';

export default function DocumentEditorPage({ params }: { params: { id: string } }) {
  const { user, token, loading: authLoading } = useAuth();
  const router = useRouter();
  const docId = parseInt(params.id, 10);

  // States
  const [doc, setDoc] = useState<Document | null>(null);
  const [permission, setPermission] = useState<'owner' | 'edit' | 'view' | null>(null);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);

  // Save states
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const isInitialLoad = useRef(true);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Editor instance
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // Placeholder or other options
      }),
      Underline,
    ],
    content: '',
    editable: false,
  });

  // Fetch document details
  const fetchDocument = useCallback(async () => {
    if (!user || !editor) return;
    try {
      setLoading(true);
      const response = await fetch(`/api/documents/${docId}`, {
        headers: {
          'x-user-id': user.id.toString(),
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error('Access denied. You do not have permission to view this document.');
        }
        throw new Error('Failed to load document');
      }

      const data = await response.json();
      setDoc(data.document);
      setPermission(data.permission);
      setTitle(data.document.title);
      
      // Load content into editor
      if (data.document) {
        try {
          const parsed = JSON.parse(data.document.content);
          editor.commands.setContent(parsed);
        } catch {
          // Fallback if not stringified JSON
          editor.commands.setContent(data.document.content || '');
        }

        // Set editability based on permission
        const canEdit = data.permission === 'owner' || data.permission === 'edit';
        editor.setEditable(canEdit);
      }
      
      setError(null);
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Could not load document.');
    } finally {
      setLoading(false);
      // Wait for editor to update content before marking loaded
      setTimeout(() => {
        isInitialLoad.current = false;
      }, 200);
    }
  }, [user, token, docId, editor]);

  useEffect(() => {
    if (!authLoading && user && editor) {
      fetchDocument();
    }
  }, [user, authLoading, editor, fetchDocument]);

  // Clean editor on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Save API caller
  const saveDocumentData = useCallback(async (currentTitle: string, currentContentJson: unknown) => {
    if (!user || isInitialLoad.current || !doc) return;

    try {
      setSaveStatus('saving');
      const response = await fetch(`/api/documents/${docId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id.toString(),
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: currentTitle,
          content: JSON.stringify(currentContentJson),
        }),
      });

      if (!response.ok) {
        throw new Error('Save failed');
      }

      setSaveStatus('saved');
      setLastSavedAt(new Date());
    } catch (err) {
      console.error(err);
      setSaveStatus('error');
    }
  }, [user, token, docId, doc]);

  // Trigger Save with Debounce
  const queueAutoSave = useCallback((newTitle: string, newContentJson: unknown) => {
    if (isInitialLoad.current) return;
    setSaveStatus('saving');
    
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      saveDocumentData(newTitle, newContentJson);
    }, 2000);
  }, [saveDocumentData]);

  // Watch editor changes
  useEffect(() => {
    if (!editor || isInitialLoad.current || permission === 'view') return;

    const handleUpdate = () => {
      const json = editor.getJSON();
      queueAutoSave(title, json);
    };

    editor.on('update', handleUpdate);
    return () => {
      editor.off('update', handleUpdate);
    };
  }, [editor, title, permission, queueAutoSave]);

  // Trigger instant save on editor blur
  useEffect(() => {
    if (!editor || isInitialLoad.current || permission === 'view') return;

    const handleBlur = () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      saveDocumentData(title, editor.getJSON());
    };

    editor.on('blur', handleBlur);
    return () => {
      editor.off('blur', handleBlur);
    };
  }, [editor, title, permission, saveDocumentData]);

  // Handle title edit
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (permission === 'view') return;
    const newTitle = e.target.value;
    setTitle(newTitle);
    
    if (editor) {
      queueAutoSave(newTitle, editor.getJSON());
    }
  };

  // Handle delete document (owner only)
  const handleDelete = async () => {
    if (permission !== 'owner' || !user) return;

    if (!window.confirm(`Are you sure you want to delete "${title}"? This cannot be undone.`)) {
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
        throw new Error('Failed to delete document');
      }

      router.push('/documents');
    } catch (err) {
      console.error(err);
      alert('Delete failed.');
    }
  };

  // Format status message
  const getStatusText = () => {
    if (saveStatus === 'saving') return 'Saving...';
    if (saveStatus === 'error') return 'Connection error (Retry in background)';
    if (lastSavedAt) {
      return `Saved at ${lastSavedAt.toLocaleTimeString()}`;
    }
    return 'All changes saved';
  };

  if (authLoading || loading) {
    return (
      <div className={styles.container} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className={styles.logo} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <FileText className={styles.logoText} size={48} style={{ color: '#6366f1' }} />
          <span className={styles.logoText}>Loading Editor...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem', padding: '2rem' }}>
        <AlertCircle size={48} color="#f87171" />
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Unable to open document</h2>
        <p style={{ color: '#9ca3af', maxWidth: '400px', textAlign: 'center' }}>{error}</p>
        <button className={styles.backBtn} onClick={() => router.push('/documents')} style={{ padding: '0.5rem 1rem', display: 'flex', gap: '0.5rem' }}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
      </div>
    );
  }

  const isEditable = permission === 'owner' || permission === 'edit';

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.leftControls}>
            <button className={styles.backBtn} onClick={() => router.push('/documents')} title="Back to Documents">
              <ArrowLeft size={18} />
            </button>
            <div className={styles.titleInputWrapper}>
              <input
                type="text"
                className={styles.titleInput}
                value={title}
                onChange={handleTitleChange}
                disabled={!isEditable}
                placeholder="Untitled Document"
              />
              <span className={styles.saveStatus}>
                {saveStatus === 'saving' && <Save size={12} className="animate-spin" />}
                {saveStatus === 'saved' && <Check size={12} color="#4ade80" />}
                {saveStatus === 'error' && <AlertCircle size={12} color="#f87171" />}
                {getStatusText()}
              </span>
            </div>
          </div>

          <div className={styles.rightControls}>
            {permission && (
              <span className={`${styles.roleBadge} ${
                permission === 'owner' ? styles.badgeOwner :
                permission === 'edit' ? styles.badgeEdit :
                styles.badgeView
              }`}>
                {permission === 'owner' ? 'Owner' :
                 permission === 'edit' ? 'Editor' :
                 'Viewer'}
              </span>
            )}
            
            <button className={styles.shareBtn} onClick={() => setShowShareModal(true)}>
              <Share2 size={16} />
              Share
            </button>

            {permission === 'owner' && (
              <button className={styles.deleteBtn} onClick={handleDelete} title="Delete Document">
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>
      </header>

      {permission === 'view' && (
        <div className={styles.viewOnlyBanner}>
          <Eye size={16} />
          You are viewing this document. Editing is disabled.
        </div>
      )}

      <main className={styles.main}>
        {/* Editor Toolbar (Only show if user has edit rights) */}
        {isEditable && editor && (
          <nav className={styles.toolbar}>
            <button
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={`${styles.toolbarBtn} ${editor.isActive('bold') ? styles.toolbarActive : ''}`}
              title="Bold"
            >
              <BoldIcon size={18} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={`${styles.toolbarBtn} ${editor.isActive('italic') ? styles.toolbarActive : ''}`}
              title="Italic"
            >
              <ItalicIcon size={18} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              className={`${styles.toolbarBtn} ${editor.isActive('underline') ? styles.toolbarActive : ''}`}
              title="Underline"
            >
              <UnderlineIcon size={18} />
            </button>
            
            <div className={styles.divider} />

            <button
              onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
              className={`${styles.toolbarBtn} ${editor.isActive('heading', { level: 1 }) ? styles.toolbarActive : ''}`}
              title="Heading 1"
            >
              <Heading1 size={18} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              className={`${styles.toolbarBtn} ${editor.isActive('heading', { level: 2 }) ? styles.toolbarActive : ''}`}
              title="Heading 2"
            >
              <Heading2 size={18} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
              className={`${styles.toolbarBtn} ${editor.isActive('heading', { level: 3 }) ? styles.toolbarActive : ''}`}
              title="Heading 3"
            >
              <Heading3 size={18} />
            </button>

            <div className={styles.divider} />

            <button
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={`${styles.toolbarBtn} ${editor.isActive('bulletList') ? styles.toolbarActive : ''}`}
              title="Bulleted List"
            >
              <List size={18} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={`${styles.toolbarBtn} ${editor.isActive('orderedList') ? styles.toolbarActive : ''}`}
              title="Numbered List"
            >
              <ListOrdered size={18} />
            </button>

            <div className={styles.divider} />

            <button
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editor.can().undo()}
              className={styles.toolbarBtn}
              title="Undo"
            >
              <Undo size={18} />
            </button>
            <button
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editor.can().redo()}
              className={styles.toolbarBtn}
              title="Redo"
            >
              <Redo size={18} />
            </button>
          </nav>
        )}

        {/* Editor Body */}
        <section className={styles.editorWrapper}>
          <div className={styles.editorContainer}>
            <EditorContent editor={editor} />
          </div>
        </section>
      </main>

      {/* Share Modal Overlay */}
      {showShareModal && (
        <ShareModal 
          documentId={docId} 
          documentTitle={title} 
          isOwner={permission === 'owner'}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  );
}

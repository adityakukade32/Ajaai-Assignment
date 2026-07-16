import Database from 'better-sqlite3';
import path from 'path';

// Define DB path relative to project root
const dbPath = path.join(process.cwd(), 'database.sqlite');

// Initialize database connection
const db = new Database(dbPath);

// Ensure WAL mode for better concurrent performance in dev
db.pragma('journal_mode = WAL');

// Interface Definitions
export interface User {
  id: number;
  email: string;
  name: string;
  created_at: string;
}

export interface Document {
  id: number;
  owner_id: number;
  owner_email?: string;
  owner_name?: string;
  title: string;
  content: string; // Stringified TipTap JSON
  created_at: string;
  updated_at: string;
  permission?: 'owner' | 'edit' | 'view'; // Contextual permission for current user
}

export interface Share {
  id: number;
  document_id: number;
  shared_with_user_id: number;
  shared_user_email?: string;
  shared_user_name?: string;
  permission: 'view' | 'edit';
  created_at: string;
}

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    content TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS shares (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id INTEGER NOT NULL,
    shared_with_user_id INTEGER NOT NULL,
    permission TEXT DEFAULT 'edit',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(document_id, shared_with_user_id),
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    FOREIGN KEY (shared_with_user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// Seed database with test users if empty
const userCount = (db.prepare('SELECT count(*) as count FROM users').get() as { count: number }).count;
if (userCount === 0) {
  const insertUser = db.prepare('INSERT INTO users (email, name) VALUES (?, ?)');
  insertUser.run('alice@test.com', 'Alice');
  insertUser.run('bob@test.com', 'Bob');
  insertUser.run('charlie@test.com', 'Charlie');
  console.log('Seeded database with Alice, Bob, and Charlie.');
}

// ==========================================
// DB Helper Functions
// ==========================================

// --- User Helpers ---
export function getUserByEmail(email: string): User | undefined {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim()) as User | undefined;
}

export function getUserById(id: number): User | undefined {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User | undefined;
}

export function getAllUsers(): User[] {
  return db.prepare('SELECT * FROM users').all() as User[];
}

// --- Document Helpers ---
export function getOwnedDocuments(ownerId: number): Document[] {
  return db.prepare(`
    SELECT d.*, u.email as owner_email, u.name as owner_name 
    FROM documents d
    JOIN users u ON d.owner_id = u.id
    WHERE d.owner_id = ?
    ORDER BY d.updated_at DESC
  `).all(ownerId) as Document[];
}

export function getSharedDocuments(userId: number): Document[] {
  return db.prepare(`
    SELECT d.*, u.email as owner_email, u.name as owner_name, s.permission
    FROM documents d
    JOIN shares s ON d.id = s.document_id
    JOIN users u ON d.owner_id = u.id
    WHERE s.shared_with_user_id = ?
    ORDER BY d.updated_at DESC
  `).all(userId) as Document[];
}

export function getDocumentById(id: number): Document | undefined {
  return db.prepare(`
    SELECT d.*, u.email as owner_email, u.name as owner_name 
    FROM documents d
    JOIN users u ON d.owner_id = u.id
    WHERE d.id = ?
  `).get(id) as Document | undefined;
}

export function createDocument(ownerId: number, title: string, content: string = ''): number {
  const result = db.prepare(`
    INSERT INTO documents (owner_id, title, content) 
    VALUES (?, ?, ?)
  `).run(ownerId, title, content);
  return result.lastInsertRowid as number;
}

export function updateDocument(id: number, title?: string, content?: string): boolean {
  if (title !== undefined && content !== undefined) {
    const result = db.prepare(`
      UPDATE documents 
      SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(title, content, id);
    return result.changes > 0;
  } else if (title !== undefined) {
    const result = db.prepare(`
      UPDATE documents 
      SET title = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(title, id);
    return result.changes > 0;
  } else if (content !== undefined) {
    const result = db.prepare(`
      UPDATE documents 
      SET content = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(content, id);
    return result.changes > 0;
  }
  return false;
}

export function deleteDocument(id: number): boolean {
  const result = db.prepare('DELETE FROM documents WHERE id = ?').run(id);
  return result.changes > 0;
}

// --- Share Helpers ---
export function getSharesForDocument(documentId: number): Share[] {
  return db.prepare(`
    SELECT s.*, u.email as shared_user_email, u.name as shared_user_name
    FROM shares s
    JOIN users u ON s.shared_with_user_id = u.id
    WHERE s.document_id = ?
  `).all(documentId) as Share[];
}

export function shareDocument(documentId: number, sharedWithUserId: number, permission: 'view' | 'edit'): boolean {
  const result = db.prepare(`
    INSERT INTO shares (document_id, shared_with_user_id, permission)
    VALUES (?, ?, ?)
    ON CONFLICT(document_id, shared_with_user_id) 
    DO UPDATE SET permission = excluded.permission
  `).run(documentId, sharedWithUserId, permission);
  return result.changes > 0;
}

export function removeShare(documentId: number, sharedWithUserId: number): boolean {
  const result = db.prepare(`
    DELETE FROM shares 
    WHERE document_id = ? AND shared_with_user_id = ?
  `).run(documentId, sharedWithUserId);
  return result.changes > 0;
}

// --- Permission Helper ---
export function checkDocumentPermission(documentId: number, userId: number): 'owner' | 'edit' | 'view' | null {
  const doc = getDocumentById(documentId);
  if (!doc) return null;
  if (doc.owner_id === userId) return 'owner';

  const share = db.prepare(`
    SELECT permission FROM shares 
    WHERE document_id = ? AND shared_with_user_id = ?
  `).get(documentId, userId) as { permission: 'view' | 'edit' } | undefined;

  return share ? share.permission : null;
}

export default db;

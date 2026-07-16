import { describe, it, expect, beforeAll } from 'vitest';
import { 
  getUserByEmail, 
  createDocument, 
  getDocumentById, 
  updateDocument, 
  checkDocumentPermission, 
  deleteDocument,
  shareDocument,
  getSharesForDocument,
  removeShare
} from '../lib/database';

describe('Ajaai Docs SQLite Database layer tests', () => {
  let testDocId: number;
  let aliceId: number;
  let bobId: number;

  beforeAll(() => {
    // Lookup seeded users
    const alice = getUserByEmail('alice@test.com');
    const bob = getUserByEmail('bob@test.com');

    expect(alice).toBeDefined();
    expect(bob).toBeDefined();

    aliceId = alice!.id;
    bobId = bob!.id;
  });

  it('should verify seeded users exist in DB', () => {
    const alice = getUserByEmail('alice@test.com');
    expect(alice).toBeDefined();
    expect(alice?.name).toBe('Alice');

    const bob = getUserByEmail('bob@test.com');
    expect(bob).toBeDefined();
    expect(bob?.name).toBe('Bob');
  });

  it('should successfully create a new document for Alice', () => {
    const title = 'Test Spec Document';
    const content = JSON.stringify({ type: 'doc', content: [] });

    testDocId = createDocument(aliceId, title, content);
    
    expect(testDocId).toBeTypeOf('number');
    expect(testDocId).toBeGreaterThan(0);

    const doc = getDocumentById(testDocId);
    expect(doc).toBeDefined();
    expect(doc?.title).toBe(title);
    expect(doc?.owner_id).toBe(aliceId);
  });

  it('should correctly check permissions for owned document', () => {
    const alicePermission = checkDocumentPermission(testDocId, aliceId);
    expect(alicePermission).toBe('owner');

    const bobPermission = checkDocumentPermission(testDocId, bobId);
    expect(bobPermission).toBeNull(); // Not shared yet
  });

  it('should successfully update document title and content', () => {
    const updatedTitle = 'Test Spec Document v2';
    const updatedContent = JSON.stringify({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello Vitest!' }] }] });

    const success = updateDocument(testDocId, updatedTitle, updatedContent);
    expect(success).toBe(true);

    const updatedDoc = getDocumentById(testDocId);
    expect(updatedDoc?.title).toBe(updatedTitle);
    expect(updatedDoc?.content).toBe(updatedContent);
  });

  it('should handle document sharing permissions correctly', () => {
    // Share with Bob with edit permission
    const shared = shareDocument(testDocId, bobId, 'edit');
    expect(shared).toBe(true);

    const bobPermission = checkDocumentPermission(testDocId, bobId);
    expect(bobPermission).toBe('edit');

    const sharesList = getSharesForDocument(testDocId);
    expect(sharesList.length).toBe(1);
    expect(sharesList[0].shared_with_user_id).toBe(bobId);
    expect(sharesList[0].permission).toBe('edit');
  });

  it('should revoke document sharing permissions successfully', () => {
    const revoked = removeShare(testDocId, bobId);
    expect(revoked).toBe(true);

    const bobPermission = checkDocumentPermission(testDocId, bobId);
    expect(bobPermission).toBeNull();
  });

  it('should successfully delete the document', () => {
    const deleted = deleteDocument(testDocId);
    expect(deleted).toBe(true);

    const doc = getDocumentById(testDocId);
    expect(doc).toBeUndefined();
  });
});

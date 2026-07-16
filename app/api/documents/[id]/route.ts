import { NextResponse } from 'next/server';
import { getDocumentById, updateDocument, deleteDocument, checkDocumentPermission } from '@/lib/database';

function getAuthenticatedUserId(request: Request): number | null {
  const userIdStr = request.headers.get('x-user-id');
  if (!userIdStr) return null;
  const userId = parseInt(userIdStr, 10);
  return isNaN(userId) ? null : userId;
}

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const docId = parseInt(params.id, 10);
    if (isNaN(docId)) {
      return NextResponse.json({ error: 'Invalid document ID' }, { status: 400 });
    }

    const permission = checkDocumentPermission(docId, userId);
    if (!permission) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const document = getDocumentById(docId);
    if (!document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      document,
      permission,
    });
  } catch (error) {
    console.error('Fetch document detail error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const docId = parseInt(params.id, 10);
    if (isNaN(docId)) {
      return NextResponse.json({ error: 'Invalid document ID' }, { status: 400 });
    }

    const permission = checkDocumentPermission(docId, userId);
    if (!permission || (permission !== 'owner' && permission !== 'edit')) {
      return NextResponse.json({ error: 'Access denied: Write permission required' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const { title, content } = body;

    const updated = updateDocument(docId, title, content);
    if (!updated) {
      return NextResponse.json({ error: 'Failed to update document' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update document error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const docId = parseInt(params.id, 10);
    if (isNaN(docId)) {
      return NextResponse.json({ error: 'Invalid document ID' }, { status: 400 });
    }

    const permission = checkDocumentPermission(docId, userId);
    if (permission !== 'owner') {
      return NextResponse.json({ error: 'Access denied: Owner permission required to delete' }, { status: 403 });
    }

    const deleted = deleteDocument(docId);
    if (!deleted) {
      return NextResponse.json({ error: 'Failed to delete document' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete document error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

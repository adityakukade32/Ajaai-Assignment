import { NextResponse } from 'next/server';
import { getUserByEmail, shareDocument, checkDocumentPermission } from '@/lib/database';

function getAuthenticatedUserId(request: Request): number | null {
  const userIdStr = request.headers.get('x-user-id');
  if (!userIdStr) return null;
  const userId = parseInt(userIdStr, 10);
  return isNaN(userId) ? null : userId;
}

export async function POST(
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

    // Only owner can share the document
    const permission = checkDocumentPermission(docId, userId);
    if (permission !== 'owner') {
      return NextResponse.json(
        { error: 'Access denied: Only document owners can manage sharing' },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { email, permission: sharePermission } = body;

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    if (sharePermission !== 'view' && sharePermission !== 'edit') {
      return NextResponse.json({ error: 'Invalid permission level' }, { status: 400 });
    }

    const targetUser = getUserByEmail(email);
    if (!targetUser) {
      return NextResponse.json(
        { error: `User with email "${email}" not found in our database.` },
        { status: 404 }
      );
    }

    // Owner cannot share with themselves
    if (targetUser.id === userId) {
      return NextResponse.json(
        { error: 'You are the owner. You cannot share this document with yourself.' },
        { status: 400 }
      );
    }

    const shared = shareDocument(docId, targetUser.id, sharePermission);
    if (!shared) {
      return NextResponse.json({ error: 'Failed to share document' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Sharing error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

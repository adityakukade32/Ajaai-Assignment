import { NextResponse } from 'next/server';
import { removeShare, checkDocumentPermission } from '@/lib/database';

function getAuthenticatedUserId(request: Request): number | null {
  const userIdStr = request.headers.get('x-user-id');
  if (!userIdStr) return null;
  const userId = parseInt(userIdStr, 10);
  return isNaN(userId) ? null : userId;
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string; userId: string } }
) {
  try {
    const currentUserId = getAuthenticatedUserId(request);
    if (!currentUserId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const docId = parseInt(params.id, 10);
    const targetUserId = parseInt(params.userId, 10);

    if (isNaN(docId) || isNaN(targetUserId)) {
      return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });
    }

    // Only owner can revoke sharing
    const permission = checkDocumentPermission(docId, currentUserId);
    if (permission !== 'owner') {
      return NextResponse.json(
        { error: 'Access denied: Only document owners can revoke sharing' },
        { status: 403 }
      );
    }

    const removed = removeShare(docId, targetUserId);
    if (!removed) {
      return NextResponse.json({ error: 'Failed to revoke sharing' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Revoke share error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

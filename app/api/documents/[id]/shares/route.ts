import { NextResponse } from 'next/server';
import { getSharesForDocument, checkDocumentPermission } from '@/lib/database';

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

    // Verify user has access to document
    const permission = checkDocumentPermission(docId, userId);
    if (!permission) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const shares = getSharesForDocument(docId);

    return NextResponse.json({
      success: true,
      shares,
    });
  } catch (error) {
    console.error('Fetch shares list error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
export const dynamic = 'force-dynamic';

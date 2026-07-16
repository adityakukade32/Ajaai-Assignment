import { NextResponse } from 'next/server';
import { getOwnedDocuments, getSharedDocuments, createDocument } from '@/lib/database';

// Helper to authenticate user from headers
function getAuthenticatedUserId(request: Request): number | null {
  const userIdStr = request.headers.get('x-user-id');
  if (!userIdStr) return null;
  const userId = parseInt(userIdStr, 10);
  return isNaN(userId) ? null : userId;
}

export async function GET(request: Request) {
  try {
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const owned = getOwnedDocuments(userId);
    const shared = getSharedDocuments(userId);

    return NextResponse.json({
      success: true,
      owned,
      shared,
    });
  } catch (error) {
    console.error('Fetch documents error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const title = body.title?.trim() || 'Untitled Document';

    // Seed with standard empty TipTap JSON document
    const defaultContent = JSON.stringify({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [],
        },
      ],
    });

    const docId = createDocument(userId, title, defaultContent);

    return NextResponse.json({
      success: true,
      documentId: docId,
      title,
    });
  } catch (error) {
    console.error('Create document error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { createDocument } from '@/lib/database';

function getAuthenticatedUserId(request: Request): number | null {
  const userIdStr = request.headers.get('x-user-id');
  if (!userIdStr) return null;
  const userId = parseInt(userIdStr, 10);
  return isNaN(userId) ? null : userId;
}

// Custom Markdown-to-TipTap JSON Parser
function parseTextToTipTapJson(text: string): string {
  const lines = text.split(/\r?\n/);
  interface TipTapNode {
    type: string;
    text?: string;
    attrs?: Record<string, unknown>;
    content?: TipTapNode[];
  }
  const contentNodes: TipTapNode[] = [];
  let currentList: TipTapNode | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    
    if (trimmed === '') {
      continue;
    }

    // Heading 1
    if (trimmed.startsWith('# ')) {
      currentList = null;
      contentNodes.push({
        type: 'heading',
        attrs: { level: 1 },
        content: [{ type: 'text', text: trimmed.substring(2) }]
      });
    }
    // Heading 2
    else if (trimmed.startsWith('## ')) {
      currentList = null;
      contentNodes.push({
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: trimmed.substring(3) }]
      });
    }
    // Heading 3
    else if (trimmed.startsWith('### ')) {
      currentList = null;
      contentNodes.push({
        type: 'heading',
        attrs: { level: 3 },
        content: [{ type: 'text', text: trimmed.substring(4) }]
      });
    }
    // Bullet List Item
    else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (!currentList || currentList.type !== 'bulletList') {
        currentList = { type: 'bulletList', content: [] };
        contentNodes.push(currentList);
      }
      const itemText = trimmed.substring(2);
      currentList.content!.push({
        type: 'listItem',
        content: [{
          type: 'paragraph',
          content: [{ type: 'text', text: itemText }]
        }]
      });
    }
    // Numbered List Item
    else if (/^\d+\.\s/.test(trimmed)) {
      if (!currentList || currentList.type !== 'orderedList') {
        currentList = { type: 'orderedList', content: [] };
        contentNodes.push(currentList);
      }
      const itemText = trimmed.replace(/^\d+\.\s/, '');
      currentList.content!.push({
        type: 'listItem',
        content: [{
          type: 'paragraph',
          content: [{ type: 'text', text: itemText }]
        }]
      });
    }
    // Regular Paragraph
    else {
      currentList = null;
      contentNodes.push({
        type: 'paragraph',
        content: [{ type: 'text', text: trimmed }]
      });
    }
  }

  // Fallback to empty editor structure if empty
  if (contentNodes.length === 0) {
    contentNodes.push({
      type: 'paragraph',
      content: []
    });
  }

  return JSON.stringify({ type: 'doc', content: contentNodes });
}

export async function POST(request: Request) {
  try {
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const filename = file.name;
    const extension = filename.split('.').pop()?.toLowerCase();

    if (extension !== 'txt' && extension !== 'md') {
      return NextResponse.json(
        { error: 'Invalid file format. Only .txt and .md files are supported.' },
        { status: 400 }
      );
    }

    // Read file contents
    const textContent = await file.text();

    // Parse contents to TipTap JSON format
    const parsedTipTapContent = parseTextToTipTapJson(textContent);

    // Document title is file name without extension
    const documentTitle = filename.replace(/\.[^/.]+$/, "");

    // Create document in database
    const documentId = createDocument(userId, documentTitle, parsedTipTapContent);

    return NextResponse.json({
      success: true,
      documentId,
      title: documentTitle,
    });
  } catch (error) {
    console.error('File upload error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
export const dynamic = 'force-dynamic';

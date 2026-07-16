import { NextResponse } from 'next/server';
import { getUserById } from '@/lib/database';

export async function GET(request: Request) {
  try {
    // 1. Try to read x-user-id header
    let userIdStr = request.headers.get('x-user-id');

    // 2. Try to read Authorization header as fallback
    if (!userIdStr) {
      const authHeader = request.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer mock-jwt-token-')) {
        userIdStr = authHeader.replace('Bearer mock-jwt-token-', '');
      }
    }

    if (!userIdStr) {
      return NextResponse.json(
        { error: 'Unauthorized: No token or user ID provided' },
        { status: 401 }
      );
    }

    const userId = parseInt(userIdStr, 10);
    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'Unauthorized: Invalid user ID format' },
        { status: 401 }
      );
    }

    const user = getUserById(userId);
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized: User not found' },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    });
  } catch (error) {
    console.error('Me endpoint error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

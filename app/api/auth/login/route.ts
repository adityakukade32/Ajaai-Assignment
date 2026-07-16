import { NextResponse } from 'next/server';
import { getUserByEmail } from '@/lib/database';

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    const user = getUserByEmail(email);

    if (!user) {
      return NextResponse.json(
        { error: 'User not found. Please use alice@test.com, bob@test.com, or charlie@test.com' },
        { status: 401 }
      );
    }

    // Mock a token by prefixing user ID
    const token = `mock-jwt-token-${user.id}`;

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      token,
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

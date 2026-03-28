import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { signToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json(
        { error: 'username and password are required' },
        { status: 400 }
      );
    }

    const { getDb } = await import('@/lib/db');
    const db = getDb();
    const user = db.prepare('SELECT id, username, password_hash FROM users WHERE username=?').get(username) as { id: string; username: string; password_hash: string } | undefined;

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return NextResponse.json({ error: '用户名或密码错误' }, { status: 401 });
    }

    const token = signToken(user.id);

    return NextResponse.json({ user_id: user.id, token });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

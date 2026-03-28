import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const db = getDb();
    const userId = payload.userId as string;

    const chapters = db.prepare(`
      SELECT id, title, status, current_node, created_at
      FROM chapters
      WHERE user_id = ?
      ORDER BY created_at DESC
    `).all(userId) as { id: string; title: string | null; status: string; current_node: number; created_at: number }[];

    return NextResponse.json({
      chapters: chapters.map(c => ({
        id: c.id,
        title: c.title || '未命名章节',
        status: c.status,
        current_node: c.current_node,
      }))
    });
  } catch (error) {
    console.error('Get chapters error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const body = await request.json();
    const { title } = body;

    if (!title) {
      return NextResponse.json({ error: 'title is required' }, { status: 400 });
    }

    const db = getDb();
    const userId = payload.userId as string;
    const chapterId = uuidv4();
    const now = Date.now();

    db.prepare(`
      INSERT INTO chapters (id, user_id, title, status, current_node, created_at)
      VALUES (?, ?, ?, 'active', 1, ?)
    `).run(chapterId, userId, title, now);

    db.prepare(`
      INSERT INTO chapter_states (chapter_id, profile_tags, story_flags, behavior_counters, echo_bias, chapter_memory, updated_at)
      VALUES (?, '[]', '{}', '{}', '{}', '[]', ?)
    `).run(chapterId, now);

    return NextResponse.json({ chapter_id: chapterId }, { status: 201 });
  } catch (error) {
    console.error('Create chapter error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

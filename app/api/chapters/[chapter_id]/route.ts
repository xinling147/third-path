import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';
import { getDb } from '@/lib/db';

interface RouteParams {
  params: Promise<{ chapter_id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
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

    const { chapter_id } = await params;
    const userId = payload.userId as string;
    const db = getDb();

    const chapter = db.prepare(`
      SELECT id, user_id, title, status, current_node, created_at
      FROM chapters WHERE id = ? AND user_id = ?
    `).get(chapter_id, userId) as { id: string; user_id: string; title: string | null; status: string; current_node: number; created_at: number } | undefined;

    if (!chapter) {
      return NextResponse.json({ error: 'Chapter not found' }, { status: 404 });
    }

    const state = db.prepare(`
      SELECT profile_tags, story_flags, behavior_counters, echo_bias, chapter_memory
      FROM chapter_states WHERE chapter_id = ?
    `).get(chapter_id) as { profile_tags: string; story_flags: string; behavior_counters: string; echo_bias: string; chapter_memory: string } | undefined;

    return NextResponse.json({
      chapter_id: chapter.id,
      title: chapter.title || '未命名章节',
      profile_tags: state ? JSON.parse(state.profile_tags || '[]') : [],
      chapter_states: {
        current_node: chapter.current_node,
        story_flags: state ? JSON.parse(state.story_flags || '{}') : {},
        behavior_counters: state ? JSON.parse(state.behavior_counters || '{}') : {},
        echo_bias: state ? JSON.parse(state.echo_bias || '{}') : {},
        chapter_memory: state ? JSON.parse(state.chapter_memory || '[]') : [],
      }
    });
  } catch (error) {
    console.error('Get chapter error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

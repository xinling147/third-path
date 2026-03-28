import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';

// aiObserve 函数需要外部实现
// import { aiObserve } from '@/lib/ai';

interface RouteParams {
  params: Promise<{ chapter_id: string }>;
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
    const { chapter_id } = body;

    if (!chapter_id) {
      return NextResponse.json(
        { error: 'chapter_id is required' },
        { status: 400 }
      );
    }

    // 获取 behavior_events 和 chapter_state（需要 db.repos 实现）
    // const chapter = await db.repos.getChapter(chapter_id);
    // const events = await db.repos.getBehaviorEvents(chapter_id);
    // const observation = await aiObserve(events, chapter.chapter_states);

    // 模拟返回
    const observation = {
      summary: '观察结果摘要',
      emotional_state: 'neutral',
      narrative_hooks: []
    };

    return NextResponse.json({ observation });
  } catch (error) {
    console.error('AI observe error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';

interface RouteParams {
  params: Promise<{ chapter_id: string }>;
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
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
    const body = await request.json();
    const { node, story_flags, behavior_counters, echo_bias, chapter_memory, behavior_events } = body;

    if (node === undefined) {
      return NextResponse.json(
        { error: 'node is required' },
        { status: 400 }
      );
    }

    // 更新 chapter_states（需要 db.repos.updateChapterState 实现）
    // const updatedState = await db.repos.updateChapterState(chapter_id, {
    //   current_node: node,
    //   story_flags: story_flags || {},
    //   behavior_counters: behavior_counters || {},
    //   echo_bias: echo_bias ?? 0,
    //   chapter_memory: chapter_memory || [],
    //   ...(behavior_events && { behavior_events })
    // });

    // 模拟返回
    const updatedState = {
      current_node: node,
      story_flags: story_flags || {},
      behavior_counters: behavior_counters || {},
      echo_bias: echo_bias ?? 0,
      chapter_memory: chapter_memory || [],
      behavior_events: behavior_events || []
    };

    return NextResponse.json({ chapter_state: updatedState });
  } catch (error) {
    console.error('Update node error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

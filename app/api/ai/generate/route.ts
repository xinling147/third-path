import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';

// AI 生成函数需要外部实现
// import { generateTransition, generateReflection, generateTitle } from '@/lib/ai';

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
    const { chapter_id, type, context } = body;

    if (!chapter_id || !type) {
      return NextResponse.json(
        { error: 'chapter_id and type are required' },
        { status: 400 }
      );
    }

    if (!['transition', 'reflection', 'title'].includes(type)) {
      return NextResponse.json(
        { error: 'type must be one of: transition, reflection, title' },
        { status: 400 }
      );
    }

    // 调用对应生成函数
    // let generated;
    // switch (type) {
    //   case 'transition':
    //     generated = await generateTransition(chapter_id, context);
    //     break;
    //   case 'reflection':
    //     generated = await generateReflection(chapter_id, context);
    //     break;
    //   case 'title':
    //     generated = await generateTitle(chapter_id, context);
    //     break;
    // }

    // 模拟返回
    const generated = {
      type,
      content: type === 'title' ? '生成的标题' : '生成的内容',
      metadata: {}
    };

    return NextResponse.json({ generated });
  } catch (error) {
    console.error('AI generate error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

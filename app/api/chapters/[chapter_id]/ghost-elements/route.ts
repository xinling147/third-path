import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';
import { promises as fs } from 'fs';
import path from 'path';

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

    // 获取 node 参数，默认为 1
    const nodeParam = request.nextUrl.searchParams.get('node');
    const nodeNum = nodeParam ? parseInt(nodeParam, 10) : 1;

    // 只从指定的 node 文件中读取 ghost_sources
    const sceneSlug = 'chapter1';
    const nodeFilePath = path.join(process.cwd(), 'data/scenes', sceneSlug, `node_${nodeNum}.json`);
    let allGhostSources: any[] = [];

    try {
      const content = await fs.readFile(nodeFilePath, 'utf-8');
      const nodeData = JSON.parse(content);
      if (nodeData.ghost_sources && Array.isArray(nodeData.ghost_sources)) {
        allGhostSources = nodeData.ghost_sources;
      }
    } catch {
      // 文件不存在，返回空数组
    }

    // Convert ghost_sources to GhostElement format directly in API
    const ghostElements: Record<string, unknown>[] = allGhostSources.map((g: any) => ({
      id: g.id,
      type: g.type || 'reflection',
      imageUrl: g.image, // Use the full path directly
      opacity: g.opacity,
      x: g.position?.x ?? 0.5,
      y: g.position?.y ?? 0.5,
    }));

    return NextResponse.json({ chapter_id, elements: ghostElements });
  } catch (error) {
    console.error('Get ghost elements error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

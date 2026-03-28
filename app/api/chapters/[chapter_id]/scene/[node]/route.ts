import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';
import { promises as fs } from 'fs';
import path from 'path';

interface RouteParams {
  params: Promise<{ chapter_id: string; node: string }>;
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

    const { chapter_id, node } = await params;
    const nodeNum = parseInt(node, 10);

    if (isNaN(nodeNum)) {
      return NextResponse.json({ error: 'Invalid node number' }, { status: 400 });
    }

    // 从文件读取场景配置（原型阶段所有章节共用 chapter1 的场景数据）
    const sceneSlug = 'chapter1';
    const scenePath = path.join(process.cwd(), 'data/scenes', sceneSlug, `node_${nodeNum}.json`);

    let sceneConfig;
    try {
      const fileContent = await fs.readFile(scenePath, 'utf-8');
      sceneConfig = JSON.parse(fileContent);
    } catch {
      // 如果文件不存在，返回默认配置
      sceneConfig = {
        node: nodeNum,
        name: `节点${nodeNum}`,
        image: `node_${nodeNum}.png`,
        hotspots: [],
        ghost_sources: [],
        next_node: nodeNum + 1
      };
    }

    return NextResponse.json(sceneConfig);
  } catch (error) {
    console.error('Get scene error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

import { createAIClient, AI_MODEL } from './client';
import { SYSTEM_PROMPT, TITLE_TEMPLATES, selectTitleTemplate } from './prompts';

// 类型定义
export type GhostType = 'reflection' | 'broadcast' | 'distant' | 'graffiti';
export type PlayerType = 'observation' | 'hesitation' | 'direct' | 'mixed';
export type EchoIntensity = 'weak' | 'medium' | 'strong';

export interface ChapterState {
  chapterId: number;
  currentNode: number;
  unlockedNodes: number[];
  storyFlags: Record<string, boolean>;
}

export interface ObserveResult {
  playerType: PlayerType;
  preferredGhostType: GhostType;
  echoIntensity: EchoIntensity;
  hiddenDiscovery: boolean;
}

// 观察函数 - 分析行为事件，返回用户类型标签
export async function aiObserve(
  profileTags: string[],
  behaviorEvents: { event_type: string; node: number }[],
  chapterState: ChapterState
): Promise<ObserveResult> {
  const client = await createAIClient();

  const prompt = `根据以下用户行为记录，判断用户类型：

用户标签: ${profileTags.join(', ') || '无'}
行为事件: ${JSON.stringify(behaviorEvents)}
章节状态: 节点${chapterState.currentNode}，已解锁节点${chapterState.unlockedNodes.join(', ')}

请分析并返回JSON格式的用户类型判断：
{
  "playerType": "observation" | "hesitation" | "direct" | "mixed",
  "preferredGhostType": "reflection" | "broadcast" | "distant" | "graffiti",
  "echoIntensity": "weak" | "medium" | "strong",
  "hiddenDiscovery": boolean
}`;

  try {
    const response = await client.messages.create({
      model: AI_MODEL,
      max_tokens: 256,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    const content = response.content[0];
    if (content.type === 'text') {
      const result = JSON.parse(content.text.trim());
      return {
        playerType: result.playerType,
        preferredGhostType: result.preferredGhostType,
        echoIntensity: result.echoIntensity,
        hiddenDiscovery: result.hiddenDiscovery,
      };
    }

    throw new Error('Unexpected response type');
  } catch (error) {
    console.error('aiObserve error:', error);
    // 返回默认值
    return {
      playerType: 'mixed',
      preferredGhostType: 'reflection',
      echoIntensity: 'medium',
      hiddenDiscovery: false,
    };
  }
}

// 转场过渡文案生成
export async function aiGenerateTransition(
  currentNode: number,
  profileTags: string[],
  storyFlags: Record<string, boolean>
): Promise<string> {
  const client = await createAIClient();

  const prompt = `当前节点: ${currentNode}
用户标签: ${profileTags.join(', ') || '无'}
故事标记: ${JSON.stringify(storyFlags)}

请生成1-2句短过渡文案，不超过32字，风格：梦话感、氛围性、留白。`;

  try {
    const response = await client.messages.create({
      model: AI_MODEL,
      max_tokens: 64,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    const content = response.content[0];
    if (content.type === 'text') {
      return content.text.trim().slice(0, 32);
    }

    throw new Error('Unexpected response type');
  } catch (error) {
    console.error('aiGenerateTransition error:', error);
    return '...';
  }
}

// 世界反射文案生成
export async function aiGenerateReflection(
  behaviorCounters: Record<string, number>,
  echoBias: Record<string, number>,
  playerType: string
): Promise<string> {
  const client = await createAIClient();

  const prompt = `行为计数器: ${JSON.stringify(behaviorCounters)}
回声偏好: ${JSON.stringify(echoBias)}
玩家类型: ${playerType}

请生成1句世界反射文案，不超过24字，风格：梦话感、氛围性、留白。`;

  try {
    const response = await client.messages.create({
      model: AI_MODEL,
      max_tokens: 48,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    const content = response.content[0];
    if (content.type === 'text') {
      return content.text.trim().slice(0, 24);
    }

    throw new Error('Unexpected response type');
  } catch (error) {
    console.error('aiGenerateReflection error:', error);
    return '...';
  }
}

// 结晶标题生成
export async function aiGenerateTitle(
  profileTags: string[],
  storyFlags: Record<string, boolean>,
  ghostType: string,
  playerType: string
): Promise<string> {
  const client = await createAIClient();

  // 根据 ghostType 和 playerType 选择模板
  const templateIndex = selectTitleTemplate(
    ghostType as GhostType,
    playerType as PlayerType
  );
  const template = TITLE_TEMPLATES[templateIndex];

  const prompt = `用户标签: ${profileTags.join(', ') || '无'}
故事标记: ${JSON.stringify(storyFlags)}
幽灵类型: ${ghostType}
玩家类型: ${playerType}

请根据以下模板生成标题，填充空白处：
模板: ${template}

只需返回填充后的标题，不要额外解释。`;

  try {
    const response = await client.messages.create({
      model: AI_MODEL,
      max_tokens: 64,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    const content = response.content[0];
    if (content.type === 'text') {
      return content.text.trim();
    }

    throw new Error('Unexpected response type');
  } catch (error) {
    console.error('aiGenerateTitle error:', error);
    return template.replace('___', '...');
  }
}

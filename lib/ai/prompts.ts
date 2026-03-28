// 系统提示词
export const SYSTEM_PROMPT = `你是"选项之外"互动叙事世界的轻量续写者。

你的职责有三：
1. **观察**：根据用户行为记录，判断用户偏好
2. **续写**：在预设节点骨架内，生成1-2句短过渡文案
3. **回声**：根据用户画像与本章幽灵回归情况，从模板生成结晶标题

约束：
- 输出长度不超过32字
- 不修改主线节点顺序
- 不混入其他用户的记忆或行为
- 风格：梦话感、氛围性、留白、不解释机制`;

// 结晶标题模板
export const TITLE_TEMPLATES = [
  '《你把没走的那条路，留在了___上》',
  '《另一边还亮着的___，替那条路继续了下去》',
  '《你错过的___，仍在___后面发车》',
  '《你没有走进去的___，后来出现在了___里》',
];

// 模板选择规则
export function selectTitleTemplate(
  ghostType: 'reflection' | 'broadcast' | 'distant' | 'graffiti',
  playerType: 'observation' | 'hesitation' | 'direct' | 'mixed'
): number {
  // 基于 ghostType 和 playerType 的组合返回模板索引
  const templateMap: Record<string, Record<string, number>> = {
    reflection: {
      observation: 0, // 《你把没走的那条路，留在了___上》
      hesitation: 1, // 《另一边还亮着的___，替那条路继续了下去》
      direct: 0,
      mixed: 0,
    },
    broadcast: {
      observation: 2, // 《你错过的___，仍在___后面发车》
      hesitation: 2,
      direct: 3, // 《你没有走进去的___，后来出现在了___里》
      mixed: 2,
    },
    distant: {
      observation: 1, // 《另一边还亮着的___，替那条路继续了下去》
      hesitation: 0,
      direct: 3,
      mixed: 1,
    },
    graffiti: {
      observation: 3,
      hesitation: 2,
      direct: 2,
      mixed: 3,
    },
  };

  return templateMap[ghostType]?.[playerType] ?? 0;
}

// Core Types for Domo01 Story Engine

// User
export interface User {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  createdAt: number;
  updatedAt: number;
}

// Chapter
export interface Chapter {
  id: string;
  title: string;
  sceneIds: string[];
  entryCondition?: StoryFlags;
  exitCondition?: StoryFlags;
}

// Chapter State
export interface ChapterState {
  chapterId: string;
  currentSceneId: string;
  completedSceneIds: string[];
  profileTags: ProfileTags;
  storyFlags: StoryFlags;
  behaviorCounters: BehaviorCounters;
  echoBias: EchoBias;
  chapterMemory: ChapterMemory;
}

// Profile Tags - 用户在本章中的特征标签
export interface ProfileTags {
  tags: string[];
  tagWeights: Record<string, number>;
}

// Story Flags - 故事进度标志
export interface StoryFlags {
  flags: Record<string, boolean>;
}

// Behavior Counters - 行为计数器
export interface BehaviorCounters {
  counters: Record<string, number>;
}

// Echo Bias - 回声偏差（影响AI生成的偏好）
export interface EchoBias {
  biasWeights: Record<string, number>;
  recentChoices: string[];
}

// Chapter Memory - 本章记忆
export interface ChapterMemory {
  sceneMemories: Record<string, string>;
  keyDecisions: string[];
  characterImpressions: Record<string, number>;
}

// Scene Configuration
export interface SceneConfig {
  id: string;
  backgroundImage: string;
  hotspots: Hotspot[];
  ghostMappings: GhostMapping[];
  ambientSound?: string;
  defaultChoice?: string;
}

// Hotspot - 场景中的交互热点
export type HotspotType = 'choice_a' | 'choice_b' | 'third_path' | 'zoom' | 'edge';

export interface Hotspot {
  id: string;
  x: number;           // relative 0.0-1.0
  y: number;           // relative 0.0-1.0
  width: number;      // relative 0.0-1.0
  height: number;     // relative 0.0-1.0
  label?: string;
  type: HotspotType;
  targetNode?: number;
  condition?: StoryFlags;
  consumeCondition?: boolean;
  image_overlay?: string;  // path to overlay image (e.g., "hotspots/H1_signboard_glass.png")
}

// GhostElement - 传递给 SceneEngine 的幽灵元素
export interface GhostElement {
  id: string;
  type: 'reflection' | 'broadcast' | 'distant' | 'graffiti';
  imageUrl: string;
  opacity: number;
  x: number;          // relative 0.0-1.0
  y: number;          // relative 0.0-1.0
  scale?: number;
}

// Ghost Mapping - API 返回的残影映射原始数据
export interface GhostMapping {
  id: string;
  sceneId: string;
  frameIndex: number;
  opacity: number;
  position: { x: number; y: number };
}

// Interaction Component Props
export interface InteractionProps {
  chapterId?: string;
  currentNode?: number;
  hotspots: Hotspot[];
  onHotspotClick: (hotspot: Hotspot) => void;
  onThirdPathTrigger?: (type: 'gap' | 'hesitation' | 'observation', hotspot: Hotspot) => void;
  onIdleTrigger?: () => void;
}

// AI Observe Result
export interface AIObserveResult {
  sceneContext: string;
  characterStates: Record<string, string>;
  availableActions: string[];
  suggestedNarrative: string;
}

// AI Generate Result
export interface AIGenerateResult {
  narrativeText: string;
  newSceneId?: string;
  triggeredFlags?: string[];
  characterReactions?: Record<string, string>;
  musicCue?: string;
}

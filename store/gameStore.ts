import { create } from 'zustand';

interface GameState {
  // Session state
  user_id: string | null;
  chapter_id: string | null;
  current_node: number;

  // Chapter layer (persisted via API)
  profile_tags: string[];
  story_flags: Record<string, boolean>;
  behavior_counters: Record<string, number>;
  echo_bias: Record<string, number>;
  chapter_memory: Record<string, any>;

  // Actions
  setUser: (user_id: string) => void;
  setChapter: (chapter_id: string) => void;
  advanceNode: (node: number) => void;
  setProfileTags: (tags: string[]) => void;
  setStoryFlag: (key: string, value: boolean) => void;
  incrementBehavior: (key: string) => void;
  updateEchoBias: (bias: Record<string, number>) => void;
  updateChapterMemory: (memory: Record<string, any>) => void;
  loadChapterState: (state: Partial<GameState>) => void;
  resetSession: () => void;
}

export const useGameStore = create<GameState>((set) => ({
  user_id: null,
  chapter_id: null,
  current_node: 1,
  profile_tags: [],
  story_flags: {},
  behavior_counters: { edge_click_count: 0, zoom_count: 0, idle_trigger_count: 0 },
  echo_bias: { curiosity: 0, hesitation: 0, off_path: 0 },
  chapter_memory: {},

  setUser: (user_id) => set({ user_id }),
  setChapter: (chapter_id) => set({ chapter_id }),
  advanceNode: (node) => set({ current_node: node }),
  setProfileTags: (tags) => set({ profile_tags: tags }),
  setStoryFlag: (key, value) => set((state) => ({
    story_flags: { ...state.story_flags, [key]: value }
  })),
  incrementBehavior: (key) => set((state) => ({
    behavior_counters: {
      ...state.behavior_counters,
      [key]: (state.behavior_counters[key] || 0) + 1
    }
  })),
  updateEchoBias: (bias) => set((state) => ({
    echo_bias: { ...state.echo_bias, ...bias }
  })),
  updateChapterMemory: (memory) => set((state) => ({
    chapter_memory: { ...state.chapter_memory, ...memory }
  })),
  loadChapterState: (state) => set((s) => ({ ...s, ...state })),
  resetSession: () => set({
    chapter_id: null,
    current_node: 1,
    profile_tags: [],
    story_flags: {},
    behavior_counters: { edge_click_count: 0, zoom_count: 0, idle_trigger_count: 0 },
    echo_bias: { curiosity: 0, hesitation: 0, off_path: 0 },
    chapter_memory: {},
  }),
}));

export type { GameState };

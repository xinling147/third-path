'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useGameStore } from '../../store/gameStore';
import Interaction from '../../components/Interaction';
import { Hotspot, GhostMapping, GhostElement } from '../../lib/types';

const SceneEngine = dynamic(() => import('../../components/SceneEngine'), { ssr: false });

// ============================================================================
// Types
// ============================================================================

type GamePhase = 'login' | 'chapters' | 'playing';

interface SceneData {
  node: number;
  name: string;
  image: string;
  narrative?: string;
  hotspots: Hotspot[];
  ghost_sources: GhostMapping[];
  next_node: number;
  transitionText?: string;
}

interface Chapter {
  id: string;
  title: string;
  current_node?: number;
}

interface GhostElementsResponse {
  chapter_id: string;
  elements: GhostElement[];
}

interface AIGenerateResponse {
  generated: {
    type: string;
    content: string;
    metadata: Record<string, unknown>;
  };
}

// ============================================================================
// API Helpers
// ============================================================================

const getToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
};

const setToken = (token: string): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('token', token);
  }
};

const removeToken = (): void => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('token');
  }
};

const authHeaders = (): HeadersInit => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};


// ============================================================================
// Login Form Component
// ============================================================================

function LoginForm({
  onLoginSuccess,
}: {
  onLoginSuccess: (userId: string) => void;
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '登录失败');
      }

      const data = await res.json();
      setToken(data.token);
      onLoginSuccess(data.user_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录出错');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container">
      <form onSubmit={handleSubmit} className="login-form">
        <h1>选项之外</h1>
        <p className="subtitle">登录以继续</p>

        {error && <div className="error-message">{error}</div>}

        <div className="form-group">
          <label htmlFor="username">用户名</label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">密码</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </div>

        <button type="submit" disabled={isLoading}>
          {isLoading ? '登录中...' : '登录'}
        </button>

        <p className="register-link">
          还没有账号？<a href="/register">前往注册</a>
        </p>
      </form>

      <style jsx>{`
        .login-container {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        }

        .login-form {
          background: rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          padding: 48px;
          width: 100%;
          max-width: 400px;
        }

        h1 {
          color: #e8e8e8;
          font-size: 2rem;
          margin: 0 0 8px 0;
          text-align: center;
        }

        .subtitle {
          color: #888;
          text-align: center;
          margin: 0 0 32px 0;
        }

        .error-message {
          background: rgba(255, 82, 82, 0.1);
          border: 1px solid rgba(255, 82, 82, 0.3);
          border-radius: 8px;
          color: #ff5252;
          padding: 12px 16px;
          margin-bottom: 24px;
          font-size: 0.9rem;
        }

        .form-group {
          margin-bottom: 20px;
        }

        label {
          display: block;
          color: #aaa;
          font-size: 0.85rem;
          margin-bottom: 8px;
        }

        input {
          width: 100%;
          padding: 12px 16px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 8px;
          color: #e8e8e8;
          font-size: 1rem;
          box-sizing: border-box;
          transition: border-color 0.2s;
        }

        input:focus {
          outline: none;
          border-color: rgba(100, 200, 255, 0.5);
        }

        input::placeholder {
          color: #666;
        }

        button {
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg, #4a90d9 0%, #357abd 100%);
          border: none;
          border-radius: 8px;
          color: white;
          font-size: 1rem;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 0.2s, transform 0.1s;
        }

        button:hover:not(:disabled) {
          opacity: 0.9;
        }

        button:active:not(:disabled) {
          transform: scale(0.98);
        }

        button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .register-link {
          text-align: center;
          color: #888;
          margin-top: 24px;
          font-size: 0.9rem;
        }

        .register-link a {
          color: #4a90d9;
          text-decoration: none;
        }

        .register-link a:hover {
          text-decoration: underline;
        }
      `}</style>
    </div>
  );
}

// ============================================================================
// Chapter List Component
// ============================================================================

function ChapterList({
  userId,
  onSelectChapter,
  onBackToLogin,
}: {
  userId: string;
  onSelectChapter: (chapterId: string) => void;
  onBackToLogin: () => void;
}) {
  const router = useRouter();
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleUnauthorized = useCallback(() => {
    removeToken();
    useGameStore.getState().resetSession();
    router.push('/game');
  }, [router]);

  const fetchChapters = useCallback(async () => {
    try {
      const res = await fetch(`/api/chapters?user_id=${userId}`, {
        headers: authHeaders(),
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!res.ok) {
        throw new Error('获取章节列表失败');
      }

      const data = await res.json();
      setChapters(data.chapters || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载章节出错');
    } finally {
      setIsLoading(false);
    }
  }, [userId, handleUnauthorized]);

  useEffect(() => {
    fetchChapters();
  }, [fetchChapters]);

  const handleCreateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChapterTitle.trim()) return;

    setIsCreating(true);
    setError('');

    try {
      const res = await fetch('/api/chapters', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ title: newChapterTitle }),
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '创建章节失败');
      }

      const data = await res.json();
      setNewChapterTitle('');
      onSelectChapter(data.chapter_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建章节出错');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="chapters-container">
      <header className="chapters-header">
        <button className="back-btn" onClick={onBackToLogin}>
          退出登录
        </button>
        <h1>选择章节</h1>
      </header>

      {error && <div className="error-message">{error}</div>}

      {isLoading ? (
        <div className="loading">加载中...</div>
      ) : (
        <>
          <form onSubmit={handleCreateChapter} className="create-form">
            <input
              type="text"
              value={newChapterTitle}
              onChange={(e) => setNewChapterTitle(e.target.value)}
              placeholder="输入新章节标题..."
              required
            />
            <button type="submit" disabled={isCreating}>
              {isCreating ? '创建中...' : '创建新章节'}
            </button>
          </form>

          <div className="chapters-grid">
            {chapters.length === 0 ? (
              <p className="empty-message">暂无章节，创建你的第一个故事吧</p>
            ) : (
              chapters.map((chapter) => (
                <button
                  key={chapter.id}
                  className="chapter-card"
                  onClick={() => onSelectChapter(chapter.id)}
                >
                  <h2>{chapter.title}</h2>
                  <span className="chapter-progress">
                    {chapter.current_node ? `进度: 节点 ${chapter.current_node}` : '未开始'}
                  </span>
                </button>
              ))
            )}
          </div>
        </>
      )}

      <style jsx>{`
        .chapters-container {
          min-height: 100vh;
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          padding: 24px;
        }

        .chapters-header {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 32px;
          max-width: 800px;
          margin-left: auto;
          margin-right: auto;
        }

        .chapters-header h1 {
          color: #e8e8e8;
          font-size: 1.5rem;
          margin: 0;
          flex: 1;
        }

        .back-btn {
          padding: 8px 16px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 8px;
          color: #888;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.2s;
        }

        .back-btn:hover {
          background: rgba(255, 255, 255, 0.1);
          color: #e8e8e8;
        }

        .error-message {
          background: rgba(255, 82, 82, 0.1);
          border: 1px solid rgba(255, 82, 82, 0.3);
          border-radius: 8px;
          color: #ff5252;
          padding: 12px 16px;
          margin-bottom: 24px;
          max-width: 800px;
          margin-left: auto;
          margin-right: auto;
        }

        .loading {
          text-align: center;
          color: #888;
          padding: 48px;
        }

        .create-form {
          display: flex;
          gap: 12px;
          margin-bottom: 32px;
          max-width: 800px;
          margin-left: auto;
          margin-right: auto;
        }

        .create-form input {
          flex: 1;
          padding: 12px 16px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 8px;
          color: #e8e8e8;
          font-size: 1rem;
        }

        .create-form input:focus {
          outline: none;
          border-color: rgba(100, 200, 255, 0.5);
        }

        .create-form button {
          padding: 12px 24px;
          background: linear-gradient(135deg, #4a90d9 0%, #357abd 100%);
          border: none;
          border-radius: 8px;
          color: white;
          font-size: 0.95rem;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 0.2s;
        }

        .create-form button:hover:not(:disabled) {
          opacity: 0.9;
        }

        .create-form button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .chapters-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 16px;
          max-width: 800px;
          margin: 0 auto;
        }

        .empty-message {
          text-align: center;
          color: #666;
          padding: 48px;
          grid-column: 1 / -1;
        }

        .chapter-card {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 12px;
          padding: 24px;
          text-align: left;
          cursor: pointer;
          transition: all 0.2s;
        }

        .chapter-card:hover {
          background: rgba(255, 255, 255, 0.06);
          border-color: rgba(100, 200, 255, 0.3);
          transform: translateY(-2px);
        }

        .chapter-card h2 {
          color: #e8e8e8;
          font-size: 1.1rem;
          margin: 0 0 12px 0;
        }

        .chapter-progress {
          color: #666;
          font-size: 0.8rem;
        }
      `}</style>
    </div>
  );
}

// ============================================================================
// Game Canvas Component
// ============================================================================

function GameCanvas({
  chapterId,
  chapterTitle,
  onExit,
}: {
  chapterId: string;
  chapterTitle: string;
  onExit: () => void;
}) {
  const router = useRouter();
  const { current_node, advanceNode, chapter_memory, updateChapterMemory } = useGameStore();
  const [sceneData, setSceneData] = useState<SceneData | null>(null);
  const [ghostElements, setGhostElements] = useState<GhostElement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [transitionText, setTransitionText] = useState('');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isChapterComplete, setIsChapterComplete] = useState(false);
  const [crystallizedTitle, setCrystallizedTitle] = useState('');
  const [showNarrative, setShowNarrative] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const tutorialTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleUnauthorized = useCallback(() => {
    removeToken();
    useGameStore.getState().resetSession();
    router.push('/game');
  }, [router]);

  const fetchScene = useCallback(
    async (node: number) => {
      setIsLoading(true);
      setError('');
      setTransitionText('');
      setShowNarrative(false);

      try {
        const res = await fetch(
          `/api/chapters/${chapterId}/scene/${node}`,
          { headers: authHeaders() }
        );

        if (res.status === 401) {
          handleUnauthorized();
          return;
        }

        if (!res.ok) {
          throw new Error('获取场景失败');
        }

        const data: SceneData = await res.json();
        setSceneData(data);

        // 如果有 AI 生成的过渡文本，显示它
        if (data.transitionText) {
          setTransitionText(data.transitionText);
          setIsTransitioning(true);
          setTimeout(() => {
            setIsTransitioning(false);
          }, 3000);
        }

        // 显示场景叙述文本（延迟出现，产生淡入效果）
        if (data.narrative) {
          setTimeout(() => {
            setShowNarrative(true);
          }, 500);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : '加载场景出错');
      } finally {
        setIsLoading(false);
      }
    },
    [chapterId, handleUnauthorized]
  );

  const fetchGhostElements = useCallback(async (node: number) => {
    try {
      const res = await fetch(
        `/api/chapters/${chapterId}/ghost-elements?node=${node}`,
        { headers: authHeaders() }
      );

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!res.ok) {
        console.error('获取幽灵元素失败');
        return;
      }

      const data: GhostElementsResponse = await res.json();
      // API now returns GhostElement[] directly
      setGhostElements((data.elements || []) as GhostElement[]);
    } catch (err) {
      console.error('获取幽灵元素出错:', err);
    }
  }, [chapterId, handleUnauthorized]);

  // 生成章节完成后的结晶标题
  const generateCrystallizedTitle = useCallback(async () => {
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({
          chapter_id: chapterId,
          type: 'title',
          context: {
            story_flags: useGameStore.getState().story_flags,
            profile_tags: useGameStore.getState().profile_tags,
          },
        }),
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!res.ok) {
        console.error('生成结晶标题失败');
        return;
      }

      const data: AIGenerateResponse = await res.json();
      setCrystallizedTitle(data.generated.content);
    } catch (err) {
      console.error('生成结晶标题出错:', err);
    }
  }, [chapterId, handleUnauthorized]);

  useEffect(() => {
    fetchScene(current_node);
    fetchGhostElements(current_node);
  }, [current_node, fetchScene, fetchGhostElements]);

  // Show tutorial when entering node 1 for the first time
  useEffect(() => {
    // Clear any existing timeout
    if (tutorialTimeoutRef.current) {
      clearTimeout(tutorialTimeoutRef.current);
    }

    // Check if this is node 1 and tutorial hasn't been shown yet
    if (current_node === 1 && !chapter_memory?.tutorial_shown) {
      // Small delay to let the scene load first
      tutorialTimeoutRef.current = setTimeout(() => {
        setShowTutorial(true);
        // Mark tutorial as shown
        updateChapterMemory({ ...chapter_memory, tutorial_shown: true });
      }, 1000);
    }

    return () => {
      if (tutorialTimeoutRef.current) {
        clearTimeout(tutorialTimeoutRef.current);
      }
    };
  }, [current_node, chapter_memory, updateChapterMemory]);

  // Auto-dismiss tutorial after 4 seconds
  useEffect(() => {
    if (showTutorial) {
      tutorialTimeoutRef.current = setTimeout(() => {
        setShowTutorial(false);
      }, 4000);
    }
    return () => {
      if (tutorialTimeoutRef.current) {
        clearTimeout(tutorialTimeoutRef.current);
      }
    };
  }, [showTutorial]);

  const dismissTutorial = () => {
    setShowTutorial(false);
    if (tutorialTimeoutRef.current) {
      clearTimeout(tutorialTimeoutRef.current);
    }
  };

  const handleHotspotClick = useCallback(
    (hotspot: Hotspot) => {
      // 更新 story flags 如果 hotspot 有 action
      if (hotspot.type) {
        useGameStore.getState().setStoryFlag(hotspot.type, true);
      }

      // 如果场景有下一个节点，推进到下一个节点
      if (sceneData?.next_node) {
        advanceNode(sceneData.next_node);
      }
    },
    [sceneData, advanceNode]
  );

  const handleChapterComplete = useCallback(() => {
    setIsChapterComplete(true);
    generateCrystallizedTitle();
  }, [generateCrystallizedTitle]);

  if (isLoading) {
    return (
      <div className="game-loading">
        <div className="loading-spinner" />
        <p>加载场景中...</p>
        <style jsx>{`
          .game-loading {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            background: #0a0a0f;
            color: #888;
          }
          .loading-spinner {
            width: 40px;
            height: 40px;
            border: 3px solid rgba(255, 255, 255, 0.1);
            border-top-color: #4a90d9;
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin-bottom: 16px;
          }
          @keyframes spin {
            to {
              transform: rotate(360deg);
            }
          }
        `}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div className="game-error">
        <p>{error}</p>
        <button onClick={() => fetchScene(current_node)}>重试</button>
        <style jsx>{`
          .game-error {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            background: #0a0a0f;
            color: #ff5252;
          }
          button {
            margin-top: 16px;
            padding: 10px 24px;
            background: rgba(255, 82, 82, 0.1);
            border: 1px solid rgba(255, 82, 82, 0.3);
            border-radius: 8px;
            color: #ff5252;
            cursor: pointer;
          }
        `}</style>
      </div>
    );
  }

  if (isChapterComplete) {
    return (
      <div className="chapter-complete">
        <div className="complete-content">
          <h1>章节完结</h1>
          <h2>{chapterTitle}</h2>
          {crystallizedTitle && (
            <div className="crystallized-title">
              <span className="label">结晶标题</span>
              <p>{crystallizedTitle}</p>
            </div>
          )}
          <div className="complete-actions">
            <button onClick={onExit}>返回章节列表</button>
          </div>
        </div>
        <style jsx>{`
          .chapter-complete {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          }
          .complete-content {
            text-align: center;
            max-width: 500px;
            padding: 48px;
          }
          h1 {
            color: #888;
            font-size: 1rem;
            text-transform: uppercase;
            letter-spacing: 2px;
            margin: 0 0 16px 0;
          }
          h2 {
            color: #e8e8e8;
            font-size: 2rem;
            margin: 0 0 32px 0;
          }
          .crystallized-title {
            background: rgba(255, 255, 255, 0.05);
            border: 1px solid rgba(255, 200, 100, 0.2);
            border-radius: 12px;
            padding: 24px;
            margin-bottom: 32px;
          }
          .crystallized-title .label {
            color: #d4a574;
            font-size: 0.75rem;
            text-transform: uppercase;
            letter-spacing: 1px;
          }
          .crystallized-title p {
            color: #e8e8e8;
            font-size: 1.25rem;
            margin: 12px 0 0 0;
          }
          .complete-actions button {
            padding: 12px 32px;
            background: linear-gradient(135deg, #4a90d9 0%, #357abd 100%);
            border: none;
            border-radius: 8px;
            color: white;
            font-size: 1rem;
            cursor: pointer;
            transition: opacity 0.2s;
          }
          .complete-actions button:hover {
            opacity: 0.9;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="game-canvas">
      {/* Header */}
      <header className="game-header">
        <div className="chapter-info">
          <span className="chapter-title">{chapterTitle}</span>
          <span className="node-indicator">节点 {current_node}</span>
        </div>
        <button className="menu-btn" onClick={onExit}>
          章节列表
        </button>
      </header>

      {/* Scene */}
      <div className="scene-container">
        {sceneData && (
          <SceneEngine
            sceneUrl={`/images/scenes/${sceneData.image}`}
            ghostElements={ghostElements}
            hotspots={sceneData.hotspots}
            onHotspotClick={handleHotspotClick}
          />
        )}
        <Interaction
          hotspots={sceneData?.hotspots || []}
          onHotspotClick={handleHotspotClick}
        />
      </div>

      {/* Transition Text Overlay */}
      {isTransitioning && transitionText && (
        <div className="transition-overlay">
          <p className="transition-text">{transitionText}</p>
        </div>
      )}

      {/* Narrative Text Overlay */}
      {showNarrative && sceneData?.narrative && (
        <div className="narrative-overlay">
          <p className="narrative-text">{sceneData.narrative}</p>
        </div>
      )}

      {/* Tutorial Overlay - First time user guidance */}
      {showTutorial && (
        <div className="tutorial-overlay" onClick={dismissTutorial}>
          <div className="tutorial-content">
            <div className="tutorial-icon">👆</div>
            <p className="tutorial-text">点击发光区域进行探索</p>
            <p className="tutorial-hint">每个发光的区域都可以点击</p>
          </div>
        </div>
      )}

      <style jsx>{`
        .game-canvas {
          position: fixed;
          inset: 0;
          background: #0a0a0f;
          display: flex;
          flex-direction: column;
        }

        .game-header {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          z-index: 100;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 24px;
          background: linear-gradient(to bottom, rgba(0, 0, 0, 0.6), transparent);
        }

        .chapter-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .chapter-title {
          color: #e8e8e8;
          font-size: 1rem;
          font-weight: 600;
        }

        .node-indicator {
          color: #666;
          font-size: 0.75rem;
        }

        .menu-btn {
          padding: 8px 16px;
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 8px;
          color: #e8e8e8;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.2s;
        }

        .menu-btn:hover {
          background: rgba(255, 255, 255, 0.15);
        }

        .scene-container {
          flex: 1;
          position: relative;
        }

        .transition-overlay {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          padding: 48px 24px;
          background: linear-gradient(to top, rgba(0, 0, 0, 0.8), transparent);
          display: flex;
          justify-content: center;
          pointer-events: none;
          z-index: 50;
        }

        .transition-text {
          color: #e8e8e8;
          font-size: 1.1rem;
          text-align: center;
          max-width: 600px;
          line-height: 1.8;
          animation: fadeIn 0.5s ease-out;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .narrative-overlay {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          padding: 48px 24px 32px;
          background: linear-gradient(to top, rgba(0, 0, 0, 0.85) 0%, rgba(0, 0, 0, 0.6) 70%, transparent 100%);
          display: flex;
          justify-content: center;
          pointer-events: none;
          z-index: 50;
        }

        .narrative-text {
          color: #f0f0f0;
          font-size: 1rem;
          text-align: center;
          max-width: 700px;
          line-height: 1.9;
          text-shadow: 0 2px 8px rgba(0, 0, 0, 0.8), 0 0 20px rgba(0, 0, 0, 0.5);
          animation: narrativeFadeIn 0.8s ease-out;
        }

        @keyframes narrativeFadeIn {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .tutorial-overlay {
          position: absolute;
          inset: 0;
          background: rgba(0, 0, 0, 0.7);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 200;
          cursor: pointer;
          animation: tutorialFadeIn 0.5s ease-out;
        }

        .tutorial-content {
          text-align: center;
          animation: tutorialBounce 0.6s ease-out;
        }

        .tutorial-icon {
          font-size: 48px;
          margin-bottom: 16px;
          animation: pointDown 1s ease-in-out infinite;
        }

        .tutorial-text {
          color: #fff;
          font-size: 1.25rem;
          font-weight: 600;
          margin: 0 0 8px 0;
          text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
        }

        .tutorial-hint {
          color: rgba(255, 255, 255, 0.6);
          font-size: 0.9rem;
          margin: 0;
        }

        @keyframes tutorialFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes tutorialBounce {
          0% { transform: scale(0.8); opacity: 0; }
          50% { transform: scale(1.05); }
          100% { transform: scale(1); opacity: 1; }
        }

        @keyframes pointDown {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(8px); }
        }
      `}</style>
    </div>
  );
}

// ============================================================================
// Main Game Page
// ============================================================================

export default function GamePage() {
  const [phase, setPhase] = useState<GamePhase>('login');
  const [userId, setUserId] = useState<string | null>(null);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [chapterTitle, setChapterTitle] = useState('未命名章节');

  // Check for existing session on mount
  useEffect(() => {
    const token = getToken();
    const storedUserId = useGameStore.getState().user_id;

    if (token && storedUserId) {
      setUserId(storedUserId);
      setPhase('chapters');
    }
  }, []);

  const handleLoginSuccess = (newUserId: string) => {
    setUserId(newUserId);
    useGameStore.getState().setUser(newUserId);
    setPhase('chapters');
  };

  const handleSelectChapter = (chapterId: string) => {
    setSelectedChapterId(chapterId);
    useGameStore.getState().resetSession();
    useGameStore.getState().setChapter(chapterId);
    setPhase('playing');
  };

  const handleBackToChapters = () => {
    setSelectedChapterId(null);
    useGameStore.getState().resetSession();
    setPhase('chapters');
  };

  const handleBackToLogin = () => {
    removeToken();
    setUserId(null);
    useGameStore.getState().resetSession();
    setPhase('login');
  };

  return (
    <>
      {phase === 'login' && (
        <LoginForm onLoginSuccess={handleLoginSuccess} />
      )}

      {phase === 'chapters' && userId && (
        <ChapterList
          userId={userId}
          onSelectChapter={handleSelectChapter}
          onBackToLogin={handleBackToLogin}
        />
      )}

      {phase === 'playing' && selectedChapterId && (
        <GameCanvas
          chapterId={selectedChapterId}
          chapterTitle={chapterTitle}
          onExit={handleBackToChapters}
        />
      )}
    </>
  );
}

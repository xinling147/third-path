import { getDb, initDb, User, Chapter, ChapterState, BehaviorEvent, AIGenerated } from './index.js';
import type { Database } from 'better-sqlite3';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

export class UserRepo {
  private db: Database;

  constructor(db?: Database) {
    this.db = db || getDb();
  }

  createUser(username: string, passwordHash: string): User {
    const id = generateId();
    const createdAt = Date.now();

    const stmt = this.db.prepare(`
      INSERT INTO users (id, username, password_hash, created_at)
      VALUES (?, ?, ?, ?)
    `);

    stmt.run(id, username, passwordHash, createdAt);

    return { id, username, password_hash: passwordHash, created_at: createdAt };
  }

  getUserByUsername(username: string): User | undefined {
    const stmt = this.db.prepare('SELECT * FROM users WHERE username = ?');
    return stmt.get(username) as User | undefined;
  }

  getUserById(id: string): User | undefined {
    const stmt = this.db.prepare('SELECT * FROM users WHERE id = ?');
    return stmt.get(id) as User | undefined;
  }
}

export class ChapterRepo {
  private db: Database;

  constructor(db?: Database) {
    this.db = db || getDb();
  }

  createChapter(userId: string, title?: string): Chapter {
    const id = generateId();
    const createdAt = Date.now();

    const stmt = this.db.prepare(`
      INSERT INTO chapters (id, user_id, title, status, current_node, created_at)
      VALUES (?, ?, ?, 'active', 1, ?)
    `);

    stmt.run(id, userId, title || null, createdAt);

    return {
      id,
      user_id: userId,
      title: title || null,
      status: 'active',
      current_node: 1,
      created_at: createdAt
    };
  }

  getChapter(chapterId: string): Chapter | undefined {
    const stmt = this.db.prepare('SELECT * FROM chapters WHERE id = ?');
    return stmt.get(chapterId) as Chapter | undefined;
  }

  getChaptersByUserId(userId: string): Chapter[] {
    const stmt = this.db.prepare('SELECT * FROM chapters WHERE user_id = ? ORDER BY created_at DESC');
    return stmt.all(userId) as Chapter[];
  }

  updateCurrentNode(chapterId: string, node: number): void {
    const stmt = this.db.prepare('UPDATE chapters SET current_node = ? WHERE id = ?');
    stmt.run(node, chapterId);
  }

  updateStatus(chapterId: string, status: string): void {
    const stmt = this.db.prepare('UPDATE chapters SET status = ? WHERE id = ?');
    stmt.run(status, chapterId);
  }
}

export class ChapterStateRepo {
  private db: Database;

  constructor(db?: Database) {
    this.db = db || getDb();
  }

  getChapterState(chapterId: string): ChapterState | undefined {
    const stmt = this.db.prepare('SELECT * FROM chapter_states WHERE chapter_id = ?');
    return stmt.get(chapterId) as ChapterState | undefined;
  }

  upsertChapterState(
    chapterId: string,
    data: {
      profileTags?: string | null;
      storyFlags?: string | null;
      behaviorCounters?: string | null;
      echoBias?: string | null;
      chapterMemory?: string | null;
    }
  ): ChapterState {
    const existing = this.getChapterState(chapterId);
    const updatedAt = Date.now();

    if (existing) {
      const updates: string[] = ['updated_at = ?'];
      const values: (string | number | null)[] = [updatedAt];

      if (data.profileTags !== undefined) {
        updates.push('profile_tags = ?');
        values.push(data.profileTags ?? null);
      }
      if (data.storyFlags !== undefined) {
        updates.push('story_flags = ?');
        values.push(data.storyFlags ?? null);
      }
      if (data.behaviorCounters !== undefined) {
        updates.push('behavior_counters = ?');
        values.push(data.behaviorCounters ?? null);
      }
      if (data.echoBias !== undefined) {
        updates.push('echo_bias = ?');
        values.push(data.echoBias ?? null);
      }
      if (data.chapterMemory !== undefined) {
        updates.push('chapter_memory = ?');
        values.push(data.chapterMemory ?? null);
      }

      values.push(chapterId);

      const stmt = this.db.prepare(`
        UPDATE chapter_states SET ${updates.join(', ')} WHERE chapter_id = ?
      `);
      stmt.run(...values);

      return this.getChapterState(chapterId)!;
    } else {
      const stmt = this.db.prepare(`
        INSERT INTO chapter_states
        (chapter_id, profile_tags, story_flags, behavior_counters, echo_bias, chapter_memory, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        chapterId,
        data.profileTags ?? null,
        data.storyFlags ?? null,
        data.behaviorCounters ?? null,
        data.echoBias ?? null,
        data.chapterMemory ?? null,
        updatedAt
      );

      return this.getChapterState(chapterId)!;
    }
  }
}

export class BehaviorEventRepo {
  private db: Database;

  constructor(db?: Database) {
    this.db = db || getDb();
  }

  insertBehaviorEvent(chapterId: string, node: number, eventType: string): BehaviorEvent {
    const createdAt = Date.now();

    const stmt = this.db.prepare(`
      INSERT INTO behavior_events (chapter_id, node, event_type, created_at)
      VALUES (?, ?, ?, ?)
    `);

    const result = stmt.run(chapterId, node, eventType, createdAt);

    return {
      id: result.lastInsertRowid as number,
      chapter_id: chapterId,
      node,
      event_type: eventType,
      created_at: createdAt
    };
  }

  getBehaviorEvents(chapterId: string): BehaviorEvent[] {
    const stmt = this.db.prepare(
      'SELECT * FROM behavior_events WHERE chapter_id = ? ORDER BY created_at ASC'
    );
    return stmt.all(chapterId) as BehaviorEvent[];
  }
}

export class AIGeneratedRepo {
  private db: Database;

  constructor(db?: Database) {
    this.db = db || getDb();
  }

  insertAIGenerated(chapterId: string, node: number, type: string, content: string): AIGenerated {
    const createdAt = Date.now();

    const stmt = this.db.prepare(`
      INSERT INTO ai_generated (chapter_id, node, type, content, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);

    const result = stmt.run(chapterId, node, type, content, createdAt);

    return {
      id: result.lastInsertRowid as number,
      chapter_id: chapterId,
      node,
      type,
      content,
      created_at: createdAt
    };
  }

  getAIGeneratedByChapter(chapterId: string): AIGenerated[] {
    const stmt = this.db.prepare(
      'SELECT * FROM ai_generated WHERE chapter_id = ? ORDER BY created_at ASC'
    );
    return stmt.all(chapterId) as AIGenerated[];
  }

  getAIGeneratedByNode(chapterId: string, node: number): AIGenerated[] {
    const stmt = this.db.prepare(
      'SELECT * FROM ai_generated WHERE chapter_id = ? AND node = ? ORDER BY created_at ASC'
    );
    return stmt.all(chapterId, node) as AIGenerated[];
  }
}

// Ensure database is initialized before use
function ensureInit(): Database {
  return initDb();
}

export function createUserRepo(): UserRepo {
  ensureInit();
  return new UserRepo();
}

export function createChapterRepo(): ChapterRepo {
  ensureInit();
  return new ChapterRepo();
}

export function createChapterStateRepo(): ChapterStateRepo {
  ensureInit();
  return new ChapterStateRepo();
}

export function createBehaviorEventRepo(): BehaviorEventRepo {
  ensureInit();
  return new BehaviorEventRepo();
}

export function createAIGeneratedRepo(): AIGeneratedRepo {
  ensureInit();
  return new AIGeneratedRepo();
}

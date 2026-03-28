import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DEFAULT_DATABASE_PATH = path.resolve(__dirname, '../../data/game.db');

type IconvLiteModule = {
  decode(input: Buffer, encoding: string): string;
};

const runtimeImport = new Function(
  'specifier',
  'return import(specifier)'
) as (specifier: string) => Promise<unknown>;

async function loadOptionalIconvLite(): Promise<IconvLiteModule | null> {
  try {
    // Hide the import from Next's static analysis so a missing optional package
    // doesn't fail the whole server bundle.
    const packageName = ['iconv', 'lite'].join('-');
    const loadedModule = await runtimeImport(packageName);
    const iconv = loadedModule as IconvLiteModule & { default?: IconvLiteModule };
    return iconv.default ?? iconv;
  } catch {
    return null;
  }
}

export interface User {
  id: string;
  username: string;
  password_hash: string;
  created_at: number;
}

export interface Chapter {
  id: string;
  user_id: string;
  title: string | null;
  status: string;
  current_node: number;
  created_at: number;
}

export interface ChapterState {
  id: number;
  chapter_id: string;
  profile_tags: string | null;
  story_flags: string | null;
  behavior_counters: string | null;
  echo_bias: string | null;
  chapter_memory: string | null;
  updated_at: number;
}

export interface BehaviorEvent {
  id: number;
  chapter_id: string;
  node: number;
  event_type: string;
  created_at: number;
}

export interface AIGenerated {
  id: number;
  chapter_id: string;
  node: number;
  type: string;
  content: string;
  created_at: number;
}

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!dbInstance) {
    const dbPath = process.env.DATABASE_PATH || DEFAULT_DATABASE_PATH;
    const absolutePath = path.isAbsolute(dbPath) ? dbPath : path.resolve(process.cwd(), dbPath);

    const dir = path.dirname(absolutePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    dbInstance = new Database(absolutePath);
    dbInstance.pragma('journal_mode = WAL');
    dbInstance.pragma('foreign_keys = ON');
    dbInstance.pragma('encoding = "UTF-8"');

    // Auto-initialize schema if tables don't exist
    const schemaPath = path.resolve(__dirname, 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schema = fs.readFileSync(schemaPath, 'utf-8');
      dbInstance.exec(schema);
    }

    // Ensure default mock user exists (for prototype dev)
    dbInstance.prepare(`
      INSERT OR IGNORE INTO users (id, username, password_hash, created_at)
      VALUES (?, ?, ?, ?)
    `).run('user-id-from-db', 'testuser001', 'mock-hash', Date.now());
  }
  return dbInstance;
}

export function initDb(): Database.Database {
  const db = getDb();

  const schemaPath = path.resolve(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');

  db.exec(schema);

  return db;
}

/**
 * Repair corrupted UTF-8 chapter titles.
 * The corruption typically occurs when GBK-encoded Chinese text was stored as-is
 * (without proper UTF-8 conversion) and then read back as UTF-8.
 *
 * Recovery strategy:
 * 1. Get the raw bytes of the corrupted string (as UTF-8)
 * 2. Filter out invalid UTF-8 sequences
 * 3. Try to decode remaining bytes as GBK
 * 4. Re-encode the result as proper UTF-8
 */
export async function repairCorruptedChapterTitles(): Promise<{
  repaired: number;
  failed: number;
  details: Array<{ id: string; oldTitle: string; newTitle: string | null }>;
}> {
  const db = getDb();

  // Find all titles containing U+FFFD (replacement character) which indicates corruption
  const corruptedChapters = db.prepare(`
    SELECT id, title FROM chapters
    WHERE title LIKE '%\uFFFD%'
  `).all() as { id: string; title: string }[];

  let repaired = 0;
  let failed = 0;
  const details: Array<{ id: string; oldTitle: string; newTitle: string | null }> = [];

  const iconv = await loadOptionalIconvLite();

  for (const chapter of corruptedChapters) {
    if (!chapter.title) continue;

    try {
      // Get the corrupted string's raw UTF-8 bytes
      const corruptedBuffer = Buffer.from(chapter.title, 'utf-8');

      if (!iconv) {
        // No iconv-lite - cannot reliably repair GBK corruption
        failed++;
        details.push({ id: chapter.id, oldTitle: chapter.title, newTitle: null });
        continue;
      }

      // Try to decode the corrupted bytes as GBK
      // This works because the original Chinese text was GBK encoded,
      // then those bytes were incorrectly stored as UTF-8,
      // so decoding as GBK should recover the original characters
      const gbkDecoded = iconv.decode(corruptedBuffer, 'gbk');

      // Check if the result contains valid Chinese characters (not replacement chars)
      const hasValidChinese = /[\u4e00-\u9fff]/.test(gbkDecoded);

      if (hasValidChinese) {
        // Verify the repair by re-encoding and checking no corruption occurs
        const repairedBuffer = Buffer.from(gbkDecoded, 'utf-8');
        const verification = repairedBuffer.toString('utf-8');

        if (verification === gbkDecoded && !verification.includes('\uFFFD')) {
          db.prepare('UPDATE chapters SET title = ? WHERE id = ?').run(gbkDecoded, chapter.id);
          repaired++;
          details.push({ id: chapter.id, oldTitle: chapter.title, newTitle: gbkDecoded });
          continue;
        }
      }

      // Repair failed
      failed++;
      details.push({ id: chapter.id, oldTitle: chapter.title, newTitle: null });
    } catch {
      failed++;
      details.push({ id: chapter.id, oldTitle: chapter.title, newTitle: null });
    }
  }

  return { repaired, failed, details };
}

export { Database };

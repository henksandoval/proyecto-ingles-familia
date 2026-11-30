import fs from 'fs';
import path from 'path';
import { createClient } from '@libsql/client';
import { VERBS_SEED } from './data/verbsSeed.js';
import { VOCAB_SEED } from './data/vocabSeed.js';

const DB_URL = process.env.TURSO_DATABASE_URL || 'file:./data/ingles-familia.db';
const DB_TOKEN = process.env.TURSO_AUTH_TOKEN || undefined;

// Si es archivo SQLite local, asegurar que el directorio exista
if (DB_URL.startsWith('file:')) {
  const filePath = DB_URL.slice(5);
  const dir = path.dirname(filePath);
  if (dir && dir !== '.') {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export const db = createClient({
  url: DB_URL,
  authToken: DB_TOKEN || undefined,
});

export function getDbMode() {
  return DB_URL.startsWith('file:') ? 'sqlite-local' : 'turso-cloud';
}

export async function initDatabase() {
  const schemaStatements = [
    `CREATE TABLE IF NOT EXISTS profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      avatar TEXT NOT NULL DEFAULT '🦊',
      color TEXT NOT NULL DEFAULT 'indigo',
      role TEXT NOT NULL DEFAULT 'Estudiante',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS module_progress (
      profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      module_id TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      best_score INTEGER NOT NULL DEFAULT 0,
      total_questions INTEGER NOT NULL DEFAULT 0,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (profile_id, module_id)
    )`,
    `CREATE TABLE IF NOT EXISTS practice_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      module_id TEXT NOT NULL,
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE INDEX IF NOT EXISTS ix_practice_profile_created
      ON practice_sessions (profile_id, created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS verbs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      base TEXT NOT NULL UNIQUE,
      spanish TEXT NOT NULL,
      third_person TEXT NOT NULL,
      past TEXT NOT NULL,
      participle TEXT NOT NULL,
      gerund TEXT NOT NULL,
      is_irregular INTEGER NOT NULL DEFAULT 0,
      category TEXT NOT NULL DEFAULT 'General',
      icon TEXT NOT NULL DEFAULT '📘',
      image_url TEXT,
      rank_order INTEGER NOT NULL DEFAULT 9999
    )`,
    `CREATE INDEX IF NOT EXISTS ix_verbs_rank ON verbs (rank_order ASC)`,
    `CREATE TABLE IF NOT EXISTS verb_progress (
      profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      verb_id INTEGER NOT NULL REFERENCES verbs(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'learning',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (profile_id, verb_id)
    )`,
    `CREATE TABLE IF NOT EXISTS vocabulary (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      word TEXT NOT NULL UNIQUE,
      spanish TEXT NOT NULL,
      word_type TEXT NOT NULL DEFAULT 'Sustantivo',
      category TEXT NOT NULL DEFAULT 'General',
      icon TEXT NOT NULL DEFAULT '📘',
      image_url TEXT,
      example_en TEXT,
      rank_order INTEGER NOT NULL DEFAULT 9999
    )`,
    `CREATE INDEX IF NOT EXISTS ix_vocabulary_rank ON vocabulary (rank_order ASC)`,
    `CREATE TABLE IF NOT EXISTS vocab_progress (
      profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      vocab_id INTEGER NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'learning',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (profile_id, vocab_id)
    )`,
    `CREATE TABLE IF NOT EXISTS exam_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      exam_size INTEGER NOT NULL,
      exam_type TEXT NOT NULL DEFAULT 'integral',
      total_score INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      percentage INTEGER NOT NULL,
      passed INTEGER NOT NULL DEFAULT 0,
      grammar_score INTEGER NOT NULL DEFAULT 0,
      grammar_total INTEGER NOT NULL DEFAULT 0,
      verbs_score INTEGER NOT NULL DEFAULT 0,
      verbs_total INTEGER NOT NULL DEFAULT 0,
      vocab_score INTEGER NOT NULL DEFAULT 0,
      vocab_total INTEGER NOT NULL DEFAULT 0,
      reading_score INTEGER NOT NULL DEFAULT 0,
      reading_total INTEGER NOT NULL DEFAULT 0,
      listening_score INTEGER NOT NULL DEFAULT 0,
      listening_total INTEGER NOT NULL DEFAULT 0,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE INDEX IF NOT EXISTS ix_exam_profile_created
      ON exam_attempts (profile_id, created_at DESC)`,
  ];

  await db.batch(schemaStatements, 'write');

  // Migración suave para bases existentes (añadir columnas de Reading/Listening si no existen)
  const alterColumns = [
    `ALTER TABLE exam_attempts ADD COLUMN exam_type TEXT NOT NULL DEFAULT 'integral'`,
    `ALTER TABLE exam_attempts ADD COLUMN reading_score INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE exam_attempts ADD COLUMN reading_total INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE exam_attempts ADD COLUMN listening_score INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE exam_attempts ADD COLUMN listening_total INTEGER NOT NULL DEFAULT 0`,
  ];
  for (const stmt of alterColumns) {
    try {
      await db.execute(stmt);
    } catch {
      // La columna ya existe — ignorar
    }
  }

  // 1. Sembrar los 4 perfiles familiares si está vacío
  const profCount = await db.execute('SELECT COUNT(*) AS count FROM profiles');
  if (Number(profCount.rows[0].count) === 0) {
    await db.batch(
      [
        { sql: 'INSERT INTO profiles (name, avatar, color, role) VALUES (?, ?, ?, ?)', args: ['Papá', '🦁', 'indigo', 'Adulto'] },
        { sql: 'INSERT INTO profiles (name, avatar, color, role) VALUES (?, ?, ?, ?)', args: ['Mamá', '🦉', 'rose', 'Adulto'] },
        { sql: 'INSERT INTO profiles (name, avatar, color, role) VALUES (?, ?, ?, ?)', args: ['Hijo 1', '🚀', 'emerald', 'Junior'] },
        { sql: 'INSERT INTO profiles (name, avatar, color, role) VALUES (?, ?, ?, ?)', args: ['Hijo 2', '⚡', 'amber', 'Junior'] },
      ],
      'write'
    );
  }

  // 2. Sincronizar los 2.505 verbos en lotes rápidos
  const verbCountRes = await db.execute('SELECT COUNT(*) AS count FROM verbs');
  if (Number(verbCountRes.rows[0].count) < VERBS_SEED.length) {
    const CHUNK = 250;
    for (let i = 0; i < VERBS_SEED.length; i += CHUNK) {
      const slice = VERBS_SEED.slice(i, i + CHUNK);
      const stmts = slice.map((v) => ({
        sql: `INSERT INTO verbs (base, spanish, third_person, past, participle, gerund, is_irregular, category, icon, image_url, rank_order)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)
              ON CONFLICT(base) DO UPDATE SET rank_order = excluded.rank_order`,
        args: [
          v.base,
          v.spanish,
          v.thirdPerson,
          v.past,
          v.participle,
          v.gerund,
          v.isIrregular ? 1 : 0,
          v.category,
          v.icon,
          v.rankOrder,
        ],
      }));
      await db.batch(stmts, 'write');
    }
    console.log(`✅ Sincronizados ${VERBS_SEED.length} verbos en ${getDbMode()}.`);
  }

  // 3. Sincronizar las 556 palabras de vocabulario en lotes rápidos
  const vocabCountRes = await db.execute('SELECT COUNT(*) AS count FROM vocabulary');
  if (Number(vocabCountRes.rows[0].count) < VOCAB_SEED.length) {
    const CHUNK = 250;
    for (let i = 0; i < VOCAB_SEED.length; i += CHUNK) {
      const slice = VOCAB_SEED.slice(i, i + CHUNK);
      const stmts = slice.map((item) => ({
        sql: `INSERT INTO vocabulary (word, spanish, word_type, category, icon, image_url, example_en, rank_order)
              VALUES (?, ?, ?, ?, ?, NULL, ?, ?)
              ON CONFLICT(word) DO UPDATE SET rank_order = excluded.rank_order`,
        args: [
          item.word,
          item.spanish,
          item.wordType,
          item.category,
          item.icon,
          item.exampleEn || null,
          item.rankOrder,
        ],
      }));
      await db.batch(stmts, 'write');
    }
    console.log(`✅ Sincronizadas ${VOCAB_SEED.length} palabras de vocabulario en ${getDbMode()}.`);
  }
}

export async function computeProfileStats(profileId) {
  const [progressRes, daysRes, verbsRes, vocabRes, examRes] = await Promise.all([
    db.execute({
      sql: `SELECT module_id, completed, best_score, total_questions, xp_earned, completed_at, updated_at
            FROM module_progress WHERE profile_id = ?`,
      args: [profileId],
    }),
    db.execute({
      sql: `SELECT DISTINCT substr(created_at, 1, 10) AS day
            FROM practice_sessions WHERE profile_id = ? ORDER BY day DESC`,
      args: [profileId],
    }),
    db.execute({
      sql: `SELECT COUNT(*) AS mastered_verbs FROM verb_progress
            WHERE profile_id = ? AND status = 'mastered'`,
      args: [profileId],
    }),
    db.execute({
      sql: `SELECT COUNT(*) AS mastered_vocab FROM vocab_progress
            WHERE profile_id = ? AND status = 'mastered'`,
      args: [profileId],
    }),
    db.execute({
      sql: `SELECT COALESCE(MAX(percentage), 0) AS best_exam, COALESCE(SUM(xp_earned), 0) AS exam_xp
            FROM exam_attempts WHERE profile_id = ?`,
      args: [profileId],
    }),
  ]);

  let streak = 0;
  if (daysRes.rows.length > 0) {
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    const yesterdayStr = new Date(today.getTime() - 86400000).toISOString().slice(0, 10);
    const dayStrings = daysRes.rows.map((r) => String(r.day).slice(0, 10));

    if (dayStrings[0] === todayStr || dayStrings[0] === yesterdayStr) {
      streak = 1;
      let prev = new Date(dayStrings[0] + 'T00:00:00Z');
      for (let i = 1; i < dayStrings.length; i++) {
        const curr = new Date(dayStrings[i] + 'T00:00:00Z');
        const diffDays = Math.round((prev - curr) / 86400000);
        if (diffDays === 1) {
          streak += 1;
          prev = curr;
        } else {
          break;
        }
      }
    }
  }

  const modules = progressRes.rows.map((r) => ({
    module_id: r.module_id,
    completed: Boolean(r.completed),
    best_score: Number(r.best_score || 0),
    total_questions: Number(r.total_questions || 0),
    xp_earned: Number(r.xp_earned || 0),
    completed_at: r.completed_at,
    updated_at: r.updated_at,
  }));

  const masteredVerbs = Number(verbsRes.rows[0]?.mastered_verbs || 0);
  const masteredVocab = Number(vocabRes.rows[0]?.mastered_vocab || 0);
  const bestExam = Number(examRes.rows[0]?.best_exam || 0);
  const examXp = Number(examRes.rows[0]?.exam_xp || 0);
  const totalXp =
    modules.reduce((sum, r) => sum + r.xp_earned, 0) +
    masteredVerbs * 5 +
    masteredVocab * 3 +
    examXp;
  const completedModules = modules.filter((r) => r.completed).length;

  return {
    totalXp,
    completedModules,
    masteredVerbs,
    masteredVocab,
    bestExam,
    streak,
    modules,
  };
}

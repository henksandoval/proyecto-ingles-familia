import express from 'express';
import cookieParser from 'cookie-parser';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { db, initDatabase, computeProfileStats, getDbMode } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const FAMILY_PASSWORD = process.env.FAMILY_PASSWORD || 'familia2026';
const SESSION_SECRET = process.env.SESSION_SECRET || 'clave-secreta-ingles-familia-2026';
const COOKIE_NAME = 'ingles_familia_auth';

app.set('trust proxy', 1);
app.use(express.json());
app.use(cookieParser());

function makeAuthToken() {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`authenticated:${FAMILY_PASSWORD}`)
    .digest('hex');
}

function isAuthenticated(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token || typeof token !== 'string') return false;
  const expected = makeAuthToken();
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function requireAuth(req, res, next) {
  if (!isAuthenticated(req)) {
    return res.status(401).json({ error: 'Acceso restringido. Introduce la contraseña familiar.' });
  }
  next();
}

// Healthcheck
app.get('/api/health', async (_req, res) => {
  try {
    await db.execute('SELECT 1 AS ok');
    res.json({ ok: true, database: getDbMode() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Auth endpoints
app.get('/api/auth/status', (req, res) => {
  res.json({ authenticated: isAuthenticated(req) });
});

app.post('/api/auth/login', (req, res) => {
  const { password } = req.body || {};
  if (typeof password !== 'string' || password.trim() !== FAMILY_PASSWORD) {
    return res.status(401).json({ error: 'Contraseña incorrecta. Intenta de nuevo.' });
  }

  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.cookie(COOKIE_NAME, makeAuthToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 días
  });
  res.json({ authenticated: true });
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.json({ authenticated: false });
});

// Profiles & Family Dashboard
app.get('/api/profiles', requireAuth, async (_req, res) => {
  try {
    const { rows } = await db.execute(
      'SELECT id, name, avatar, color, role, created_at FROM profiles ORDER BY id ASC'
    );
    const enriched = await Promise.all(
      rows.map(async (profile) => {
        const id = Number(profile.id);
        const stats = await computeProfileStats(id);
        return {
          id,
          name: profile.name,
          avatar: profile.avatar,
          color: profile.color,
          role: profile.role,
          created_at: profile.created_at,
          totalXp: stats.totalXp,
          completedModules: stats.completedModules,
          streak: stats.streak,
        };
      })
    );
    res.json({ profiles: enriched });
  } catch (err) {
    console.error('Error fetching profiles:', err);
    res.status(500).json({ error: 'No se pudieron cargar los perfiles.' });
  }
});

app.patch('/api/profiles/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, avatar, color, role } = req.body || {};
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID de perfil inválido.' });
    }
    const trimmedName = typeof name === 'string' ? name.trim().slice(0, 60) : '';
    if (!trimmedName) {
      return res.status(400).json({ error: 'El nombre no puede estar vacío.' });
    }

    const result = await db.execute({
      sql: `UPDATE profiles
            SET name = ?,
                avatar = COALESCE(?, avatar),
                color = COALESCE(?, color),
                role = COALESCE(?, role)
            WHERE id = ?
            RETURNING id, name, avatar, color, role`,
      args: [trimmedName, avatar || null, color || null, role || null, id],
    });

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Perfil no encontrado.' });
    }
    const p = result.rows[0];
    res.json({ profile: { id: Number(p.id), name: p.name, avatar: p.avatar, color: p.color, role: p.role } });
  } catch (err) {
    console.error('Error updating profile:', err);
    res.status(500).json({ error: 'No se pudo actualizar el perfil.' });
  }
});

// Progress for a specific profile
app.get('/api/profiles/:id/progress', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID de perfil inválido.' });
    }
    const stats = await computeProfileStats(id);
    res.json(stats);
  } catch (err) {
    console.error('Error fetching progress:', err);
    res.status(500).json({ error: 'No se pudo cargar el progreso.' });
  }
});

// Save exercise / module completion
app.post('/api/profiles/:id/progress', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { moduleId, score, total } = req.body || {};

    if (!Number.isInteger(id) || id <= 0 || typeof moduleId !== 'string' || !moduleId.trim()) {
      return res.status(400).json({ error: 'Datos inválidos.' });
    }

    const safeTotal = Math.max(1, Number(total) || 1);
    const safeScore = Math.max(0, Math.min(safeTotal, Number(score) || 0));
    const passed = safeScore / safeTotal >= 0.6;
    const xp = safeScore * 20 + (passed ? 50 : 10);

    await db.batch(
      [
        {
          sql: `INSERT INTO practice_sessions (profile_id, module_id, score, total, xp_earned)
                VALUES (?, ?, ?, ?, ?)`,
          args: [id, moduleId.trim(), safeScore, safeTotal, xp],
        },
        {
          sql: `INSERT INTO module_progress (profile_id, module_id, completed, best_score, total_questions, xp_earned, completed_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, CASE WHEN ? = 1 THEN datetime('now') ELSE NULL END, datetime('now'))
                ON CONFLICT(profile_id, module_id) DO UPDATE SET
                  completed = MAX(module_progress.completed, excluded.completed),
                  best_score = MAX(module_progress.best_score, excluded.best_score),
                  total_questions = excluded.total_questions,
                  xp_earned = MAX(module_progress.xp_earned, excluded.xp_earned),
                  completed_at = COALESCE(module_progress.completed_at, excluded.completed_at),
                  updated_at = datetime('now')`,
          args: [id, moduleId.trim(), passed ? 1 : 0, safeScore, safeTotal, xp, passed ? 1 : 0],
        },
      ],
      'write'
    );

    const stats = await computeProfileStats(id);
    res.json({ passed, xpEarned: xp, stats });
  } catch (err) {
    console.error('Error saving progress:', err);
    res.status(500).json({ error: 'No se pudo guardar el progreso.' });
  }
});

// ==================== VERBS MATRIX API ====================
app.get('/api/verbs', requireAuth, async (req, res) => {
  try {
    const profileId = Number(req.query.profileId) || 0;
    const result = await db.execute({
      sql: `SELECT
              v.id,
              v.base,
              v.spanish,
              v.third_person AS thirdPerson,
              v.past,
              v.participle,
              v.gerund,
              v.is_irregular AS isIrregular,
              v.category,
              v.icon,
              v.image_url AS imageUrl,
              v.rank_order AS rankOrder,
              COALESCE(vp.status, 'learning') AS status
            FROM verbs v
            LEFT JOIN verb_progress vp
              ON vp.verb_id = v.id AND vp.profile_id = ?
            ORDER BY v.rank_order ASC, v.base ASC`,
      args: [profileId],
    });

    const verbs = result.rows.map((r) => ({
      id: Number(r.id),
      base: r.base,
      spanish: r.spanish,
      thirdPerson: r.thirdPerson,
      past: r.past,
      participle: r.participle,
      gerund: r.gerund,
      isIrregular: Boolean(r.isIrregular),
      category: r.category,
      icon: r.icon,
      imageUrl: r.imageUrl,
      rankOrder: Number(r.rankOrder),
      status: r.status,
    }));

    res.json({ verbs, total: verbs.length });
  } catch (err) {
    console.error('Error fetching verbs:', err);
    res.status(500).json({ error: 'No se pudieron cargar los verbos.' });
  }
});

app.post('/api/verbs', requireAuth, async (req, res) => {
  try {
    const {
      base,
      spanish,
      thirdPerson,
      past,
      participle,
      gerund,
      isIrregular,
      category,
      icon,
      imageUrl,
    } = req.body || {};

    const cleanBase = typeof base === 'string' ? base.trim().toLowerCase().slice(0, 64) : '';
    const cleanSpanish = typeof spanish === 'string' ? spanish.trim().slice(0, 160) : '';
    if (!cleanBase || !cleanSpanish) {
      return res.status(400).json({ error: 'El verbo base y su significado en español son obligatorios.' });
    }

    const result = await db.execute({
      sql: `INSERT INTO verbs (base, spanish, third_person, past, participle, gerund, is_irregular, category, icon, image_url, rank_order)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 9999)
            RETURNING id, base, spanish, third_person AS thirdPerson, past, participle, gerund,
                      is_irregular AS isIrregular, category, icon, image_url AS imageUrl, rank_order AS rankOrder`,
      args: [
        cleanBase,
        cleanSpanish,
        (thirdPerson || `${cleanBase}s`).trim().slice(0, 64),
        (past || `${cleanBase}ed`).trim().slice(0, 64),
        (participle || past || `${cleanBase}ed`).trim().slice(0, 64),
        (gerund || `${cleanBase}ing`).trim().slice(0, 64),
        isIrregular ? 1 : 0,
        (category || 'Personalizado').trim().slice(0, 40),
        (icon || '📘').trim().slice(0, 16),
        imageUrl ? String(imageUrl).trim().slice(0, 500) : null,
      ],
    });

    const v = result.rows[0];
    res.status(201).json({
      verb: {
        id: Number(v.id),
        base: v.base,
        spanish: v.spanish,
        thirdPerson: v.thirdPerson,
        past: v.past,
        participle: v.participle,
        gerund: v.gerund,
        isIrregular: Boolean(v.isIrregular),
        category: v.category,
        icon: v.icon,
        imageUrl: v.imageUrl,
        rankOrder: Number(v.rankOrder),
        status: 'learning',
      },
    });
  } catch (err) {
    if (String(err.message || '').includes('UNIQUE')) {
      return res.status(409).json({ error: 'Ese verbo ya existe en la tabla.' });
    }
    console.error('Error creating verb:', err);
    res.status(500).json({ error: 'No se pudo guardar el verbo.' });
  }
});

app.patch('/api/verbs/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID de verbo inválido.' });
    }
    const { spanish, icon, imageUrl, category } = req.body || {};
    const result = await db.execute({
      sql: `UPDATE verbs
            SET spanish = COALESCE(?, spanish),
                icon = COALESCE(?, icon),
                image_url = CASE WHEN ? IS NULL THEN image_url WHEN ? = '' THEN NULL ELSE ? END,
                category = COALESCE(?, category)
            WHERE id = ?
            RETURNING id, base, spanish, third_person AS thirdPerson, past, participle, gerund,
                      is_irregular AS isIrregular, category, icon, image_url AS imageUrl`,
      args: [
        typeof spanish === 'string' && spanish.trim() ? spanish.trim().slice(0, 160) : null,
        typeof icon === 'string' && icon.trim() ? icon.trim().slice(0, 16) : null,
        imageUrl === undefined ? null : String(imageUrl).trim().slice(0, 500),
        imageUrl === undefined ? null : String(imageUrl).trim().slice(0, 500),
        imageUrl === undefined ? null : String(imageUrl).trim().slice(0, 500),
        typeof category === 'string' && category.trim() ? category.trim().slice(0, 40) : null,
        id,
      ],
    });

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Verbo no encontrado.' });
    }
    const v = result.rows[0];
    res.json({
      verb: {
        id: Number(v.id),
        base: v.base,
        spanish: v.spanish,
        thirdPerson: v.thirdPerson,
        past: v.past,
        participle: v.participle,
        gerund: v.gerund,
        isIrregular: Boolean(v.isIrregular),
        category: v.category,
        icon: v.icon,
        imageUrl: v.imageUrl,
      },
    });
  } catch (err) {
    console.error('Error updating verb:', err);
    res.status(500).json({ error: 'No se pudo actualizar el verbo.' });
  }
});

app.put('/api/profiles/:id/verbs/:verbId', requireAuth, async (req, res) => {
  try {
    const profileId = Number(req.params.id);
    const verbId = Number(req.params.verbId);
    const { status } = req.body || {};
    const allowed = ['learning', 'review', 'mastered'];
    if (!Number.isInteger(profileId) || !Number.isInteger(verbId) || !allowed.includes(status)) {
      return res.status(400).json({ error: 'Parámetros inválidos.' });
    }

    await db.execute({
      sql: `INSERT INTO verb_progress (profile_id, verb_id, status, updated_at)
            VALUES (?, ?, ?, datetime('now'))
            ON CONFLICT(profile_id, verb_id) DO UPDATE SET
              status = excluded.status,
              updated_at = datetime('now')`,
      args: [profileId, verbId, status],
    });

    const stats = await computeProfileStats(profileId);
    res.json({ ok: true, status, stats });
  } catch (err) {
    console.error('Error updating verb status:', err);
    res.status(500).json({ error: 'No se pudo actualizar el estado del verbo.' });
  }
});

// ==================== VOCABULARY & GRAMMAR WORDS API ====================
app.get('/api/vocab', requireAuth, async (req, res) => {
  try {
    const profileId = Number(req.query.profileId) || 0;
    const result = await db.execute({
      sql: `SELECT
              v.id,
              v.word,
              v.spanish,
              v.word_type AS wordType,
              v.category,
              v.icon,
              v.image_url AS imageUrl,
              v.example_en AS exampleEn,
              v.rank_order AS rankOrder,
              COALESCE(vp.status, 'learning') AS status
            FROM vocabulary v
            LEFT JOIN vocab_progress vp
              ON vp.vocab_id = v.id AND vp.profile_id = ?
            ORDER BY v.rank_order ASC, v.word ASC`,
      args: [profileId],
    });

    const words = result.rows.map((r) => ({
      id: Number(r.id),
      word: r.word,
      spanish: r.spanish,
      wordType: r.wordType,
      category: r.category,
      icon: r.icon,
      imageUrl: r.imageUrl,
      exampleEn: r.exampleEn,
      rankOrder: Number(r.rankOrder),
      status: r.status,
    }));

    res.json({ words, total: words.length });
  } catch (err) {
    console.error('Error fetching vocabulary:', err);
    res.status(500).json({ error: 'No se pudo cargar el vocabulario.' });
  }
});

app.post('/api/vocab', requireAuth, async (req, res) => {
  try {
    const { word, spanish, wordType, category, icon, imageUrl, exampleEn } = req.body || {};
    const cleanWord = typeof word === 'string' ? word.trim().slice(0, 80) : '';
    const cleanSpanish = typeof spanish === 'string' ? spanish.trim().slice(0, 160) : '';
    if (!cleanWord || !cleanSpanish) {
      return res.status(400).json({ error: 'La palabra en inglés y su significado en español son obligatorios.' });
    }

    const result = await db.execute({
      sql: `INSERT INTO vocabulary (word, spanish, word_type, category, icon, image_url, example_en, rank_order)
            VALUES (?, ?, ?, ?, ?, ?, ?, 9999)
            RETURNING id, word, spanish, word_type AS wordType, category, icon, image_url AS imageUrl,
                      example_en AS exampleEn, rank_order AS rankOrder`,
      args: [
        cleanWord,
        cleanSpanish,
        (wordType || 'Sustantivo').trim().slice(0, 32),
        (category || 'Personalizado').trim().slice(0, 40),
        (icon || '📘').trim().slice(0, 16),
        imageUrl ? String(imageUrl).trim().slice(0, 500) : null,
        exampleEn ? String(exampleEn).trim().slice(0, 240) : null,
      ],
    });

    const w = result.rows[0];
    res.status(201).json({
      word: {
        id: Number(w.id),
        word: w.word,
        spanish: w.spanish,
        wordType: w.wordType,
        category: w.category,
        icon: w.icon,
        imageUrl: w.imageUrl,
        exampleEn: w.exampleEn,
        rankOrder: Number(w.rankOrder),
        status: 'learning',
      },
    });
  } catch (err) {
    if (String(err.message || '').includes('UNIQUE')) {
      return res.status(409).json({ error: 'Esa palabra ya existe en el vocabulario.' });
    }
    console.error('Error creating vocab word:', err);
    res.status(500).json({ error: 'No se pudo guardar la palabra.' });
  }
});

app.patch('/api/vocab/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID inválido.' });
    }
    const { spanish, wordType, category, icon, imageUrl, exampleEn } = req.body || {};
    const imgVal = imageUrl === undefined ? null : String(imageUrl).trim().slice(0, 500);
    const exVal = exampleEn === undefined ? null : String(exampleEn).trim().slice(0, 240);

    const result = await db.execute({
      sql: `UPDATE vocabulary
            SET spanish = COALESCE(?, spanish),
                word_type = COALESCE(?, word_type),
                category = COALESCE(?, category),
                icon = COALESCE(?, icon),
                image_url = CASE WHEN ? IS NULL THEN image_url WHEN ? = '' THEN NULL ELSE ? END,
                example_en = CASE WHEN ? IS NULL THEN example_en WHEN ? = '' THEN NULL ELSE ? END
            WHERE id = ?
            RETURNING id, word, spanish, word_type AS wordType, category, icon, image_url AS imageUrl,
                      example_en AS exampleEn, rank_order AS rankOrder`,
      args: [
        typeof spanish === 'string' && spanish.trim() ? spanish.trim().slice(0, 160) : null,
        typeof wordType === 'string' && wordType.trim() ? wordType.trim().slice(0, 32) : null,
        typeof category === 'string' && category.trim() ? category.trim().slice(0, 40) : null,
        typeof icon === 'string' && icon.trim() ? icon.trim().slice(0, 16) : null,
        imgVal,
        imgVal,
        imgVal,
        exVal,
        exVal,
        exVal,
        id,
      ],
    });

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Palabra no encontrada.' });
    }
    const w = result.rows[0];
    res.json({
      word: {
        id: Number(w.id),
        word: w.word,
        spanish: w.spanish,
        wordType: w.wordType,
        category: w.category,
        icon: w.icon,
        imageUrl: w.imageUrl,
        exampleEn: w.exampleEn,
        rankOrder: Number(w.rankOrder),
      },
    });
  } catch (err) {
    console.error('Error updating vocab word:', err);
    res.status(500).json({ error: 'No se pudo actualizar la palabra.' });
  }
});

app.put('/api/profiles/:id/vocab/:vocabId', requireAuth, async (req, res) => {
  try {
    const profileId = Number(req.params.id);
    const vocabId = Number(req.params.vocabId);
    const { status } = req.body || {};
    const allowed = ['learning', 'review', 'mastered'];
    if (!Number.isInteger(profileId) || !Number.isInteger(vocabId) || !allowed.includes(status)) {
      return res.status(400).json({ error: 'Parámetros inválidos.' });
    }

    await db.execute({
      sql: `INSERT INTO vocab_progress (profile_id, vocab_id, status, updated_at)
            VALUES (?, ?, ?, datetime('now'))
            ON CONFLICT(profile_id, vocab_id) DO UPDATE SET
              status = excluded.status,
              updated_at = datetime('now')`,
      args: [profileId, vocabId, status],
    });

    const stats = await computeProfileStats(profileId);
    res.json({ ok: true, status, stats });
  } catch (err) {
    console.error('Error updating vocab status:', err);
    res.status(500).json({ error: 'No se pudo actualizar el estado de la palabra.' });
  }
});

// ==================== INTEGRAL EXAM API ====================
app.get('/api/profiles/:id/exams', requireAuth, async (req, res) => {
  try {
    const profileId = Number(req.params.id);
    if (!Number.isInteger(profileId) || profileId <= 0) {
      return res.status(400).json({ error: 'ID de perfil inválido.' });
    }

    const [historyRes, familyBestRes] = await Promise.all([
      db.execute({
        sql: `SELECT
                id, exam_size AS examSize, exam_type AS examType,
                total_score AS totalScore, total_questions AS totalQuestions,
                percentage, passed,
                grammar_score AS grammarScore, grammar_total AS grammarTotal,
                verbs_score AS verbsScore, verbs_total AS verbsTotal,
                vocab_score AS vocabScore, vocab_total AS vocabTotal,
                reading_score AS readingScore, reading_total AS readingTotal,
                listening_score AS listeningScore, listening_total AS listeningTotal,
                duration_seconds AS durationSeconds, xp_earned AS xpEarned,
                created_at AS createdAt
              FROM exam_attempts
              WHERE profile_id = ?
              ORDER BY created_at DESC
              LIMIT 30`,
        args: [profileId],
      }),
      db.execute(`
        SELECT
          p.id, p.name, p.avatar,
          COALESCE(MAX(e.percentage), 0) AS bestPercentage,
          COUNT(e.id) AS attempts
        FROM profiles p
        LEFT JOIN exam_attempts e ON e.profile_id = p.id
        GROUP BY p.id, p.name, p.avatar
        ORDER BY bestPercentage DESC, p.id ASC
      `),
    ]);

    const attempts = historyRes.rows.map((r) => ({
      id: Number(r.id),
      examSize: Number(r.examSize),
      examType: r.examType || 'integral',
      totalScore: Number(r.totalScore),
      totalQuestions: Number(r.totalQuestions),
      percentage: Number(r.percentage),
      passed: Boolean(r.passed),
      grammarScore: Number(r.grammarScore),
      grammarTotal: Number(r.grammarTotal),
      verbsScore: Number(r.verbsScore),
      verbsTotal: Number(r.verbsTotal),
      vocabScore: Number(r.vocabScore),
      vocabTotal: Number(r.vocabTotal),
      readingScore: Number(r.readingScore || 0),
      readingTotal: Number(r.readingTotal || 0),
      listeningScore: Number(r.listeningScore || 0),
      listeningTotal: Number(r.listeningTotal || 0),
      durationSeconds: Number(r.durationSeconds),
      xpEarned: Number(r.xpEarned),
      createdAt: r.createdAt,
    }));

    const familyBoard = familyBestRes.rows.map((r) => ({
      id: Number(r.id),
      name: r.name,
      avatar: r.avatar,
      bestPercentage: Number(r.bestPercentage),
      attempts: Number(r.attempts),
    }));

    res.json({ attempts, familyBoard });
  } catch (err) {
    console.error('Error fetching exam history:', err);
    res.status(500).json({ error: 'No se pudo cargar el historial de evaluaciones.' });
  }
});

app.post('/api/profiles/:id/exams', requireAuth, async (req, res) => {
  try {
    const profileId = Number(req.params.id);
    if (!Number.isInteger(profileId) || profileId <= 0) {
      return res.status(400).json({ error: 'ID de perfil inválido.' });
    }
    const {
      examSize,
      examType,
      totalScore,
      totalQuestions,
      grammarScore,
      grammarTotal,
      verbsScore,
      verbsTotal,
      vocabScore,
      vocabTotal,
      readingScore,
      readingTotal,
      listeningScore,
      listeningTotal,
      durationSeconds,
    } = req.body || {};

    const safeTotal = Math.max(1, Number(totalQuestions) || 1);
    const safeScore = Math.max(0, Math.min(safeTotal, Number(totalScore) || 0));
    const percentage = Math.round((safeScore / safeTotal) * 100);
    const passed = percentage >= 70;
    const xpEarned = percentage >= 90 ? 200 : passed ? 120 : 40;

    const insertRes = await db.execute({
      sql: `INSERT INTO exam_attempts (
              profile_id, exam_size, exam_type, total_score, total_questions, percentage, passed,
              grammar_score, grammar_total, verbs_score, verbs_total, vocab_score, vocab_total,
              reading_score, reading_total, listening_score, listening_total,
              duration_seconds, xp_earned
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            RETURNING id, exam_size AS examSize, exam_type AS examType,
                      total_score AS totalScore, total_questions AS totalQuestions,
                      percentage, passed, grammar_score AS grammarScore, grammar_total AS grammarTotal,
                      verbs_score AS verbsScore, verbs_total AS verbsTotal,
                      vocab_score AS vocabScore, vocab_total AS vocabTotal,
                      reading_score AS readingScore, reading_total AS readingTotal,
                      listening_score AS listeningScore, listening_total AS listeningTotal,
                      duration_seconds AS durationSeconds, xp_earned AS xpEarned, created_at AS createdAt`,
      args: [
        profileId,
        Number(examSize) || safeTotal,
        typeof examType === 'string' && examType.trim() ? examType.trim().slice(0, 40) : 'integral',
        safeScore,
        safeTotal,
        percentage,
        passed ? 1 : 0,
        Number(grammarScore) || 0,
        Number(grammarTotal) || 0,
        Number(verbsScore) || 0,
        Number(verbsTotal) || 0,
        Number(vocabScore) || 0,
        Number(vocabTotal) || 0,
        Number(readingScore) || 0,
        Number(readingTotal) || 0,
        Number(listeningScore) || 0,
        Number(listeningTotal) || 0,
        Math.max(0, Number(durationSeconds) || 0),
        xpEarned,
      ],
    });

    const a = insertRes.rows[0];
    const stats = await computeProfileStats(profileId);
    res.status(201).json({
      attempt: {
        id: Number(a.id),
        examSize: Number(a.examSize),
        examType: a.examType || 'integral',
        totalScore: Number(a.totalScore),
        totalQuestions: Number(a.totalQuestions),
        percentage: Number(a.percentage),
        passed: Boolean(a.passed),
        grammarScore: Number(a.grammarScore),
        grammarTotal: Number(a.grammarTotal),
        verbsScore: Number(a.verbsScore),
        verbsTotal: Number(a.verbsTotal),
        vocabScore: Number(a.vocabScore),
        vocabTotal: Number(a.vocabTotal),
        readingScore: Number(a.readingScore || 0),
        readingTotal: Number(a.readingTotal || 0),
        listeningScore: Number(a.listeningScore || 0),
        listeningTotal: Number(a.listeningTotal || 0),
        durationSeconds: Number(a.durationSeconds),
        xpEarned: Number(a.xpEarned),
        createdAt: a.createdAt,
      },
      stats,
    });
  } catch (err) {
    console.error('Error saving exam attempt:', err);
    res.status(500).json({ error: 'No se pudo guardar la evaluación.' });
  }
});

// Serve static frontend in production
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Endpoint no encontrado' });
  }
  res.sendFile(path.join(distPath, 'index.html'));
});

async function start() {
  try {
    await initDatabase();
    console.log(`✅ Base de datos lista (${getDbMode()}).`);
  } catch (err) {
    console.error('❌ Error inicializando la base de datos:', err);
    process.exit(1);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Inglés en Familia escuchando en http://0.0.0.0:${PORT}`);
  });
}

start();

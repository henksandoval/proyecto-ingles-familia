import express from 'express';
import cookieParser from 'cookie-parser';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { getPool, initDatabase, computeProfileStats, sql } from './db.js';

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
    const pool = await getPool();
    await pool.request().query('SELECT 1 AS ok');
    res.json({ ok: true, database: 'sqlserver-connected' });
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
    const pool = await getPool();
    const { recordset } = await pool.request().query(
      'SELECT id, name, avatar, color, role, created_at FROM dbo.profiles ORDER BY id ASC'
    );
    const enriched = await Promise.all(
      recordset.map(async (profile) => {
        const stats = await computeProfileStats(profile.id);
        return {
          ...profile,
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

    const pool = await getPool();
    const result = await pool
      .request()
      .input('id', sql.Int, id)
      .input('name', sql.NVarChar(60), trimmedName)
      .input('avatar', sql.NVarChar(16), avatar || null)
      .input('color', sql.NVarChar(32), color || null)
      .input('role', sql.NVarChar(32), role || null)
      .query(`
        UPDATE dbo.profiles
        SET name = @name,
            avatar = COALESCE(@avatar, avatar),
            color = COALESCE(@color, color),
            role = COALESCE(@role, role)
        OUTPUT INSERTED.id, INSERTED.name, INSERTED.avatar, INSERTED.color, INSERTED.role
        WHERE id = @id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Perfil no encontrado.' });
    }
    res.json({ profile: result.recordset[0] });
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
    const ratio = safeScore / safeTotal;
    const passed = ratio >= 0.6;
    const xp = safeScore * 20 + (passed ? 50 : 10);

    const pool = await getPool();

    await pool
      .request()
      .input('profileId', sql.Int, id)
      .input('moduleId', sql.NVarChar(32), moduleId.trim())
      .input('score', sql.Int, safeScore)
      .input('total', sql.Int, safeTotal)
      .input('xp', sql.Int, xp)
      .query(`
        INSERT INTO dbo.practice_sessions (profile_id, module_id, score, total, xp_earned)
        VALUES (@profileId, @moduleId, @score, @total, @xp)
      `);

    await pool
      .request()
      .input('profileId', sql.Int, id)
      .input('moduleId', sql.NVarChar(32), moduleId.trim())
      .input('completed', sql.Bit, passed ? 1 : 0)
      .input('bestScore', sql.Int, safeScore)
      .input('totalQuestions', sql.Int, safeTotal)
      .input('xp', sql.Int, xp)
      .query(`
        IF EXISTS (
          SELECT 1 FROM dbo.module_progress
          WHERE profile_id = @profileId AND module_id = @moduleId
        )
        BEGIN
          UPDATE dbo.module_progress
          SET completed = CASE WHEN completed = 1 OR @completed = 1 THEN 1 ELSE 0 END,
              best_score = CASE WHEN @bestScore > best_score THEN @bestScore ELSE best_score END,
              total_questions = @totalQuestions,
              xp_earned = CASE WHEN @xp > xp_earned THEN @xp ELSE xp_earned END,
              completed_at = COALESCE(completed_at, CASE WHEN @completed = 1 THEN SYSUTCDATETIME() ELSE NULL END),
              updated_at = SYSUTCDATETIME()
          WHERE profile_id = @profileId AND module_id = @moduleId;
        END
        ELSE
        BEGIN
          INSERT INTO dbo.module_progress (
            profile_id, module_id, completed, best_score, total_questions, xp_earned, completed_at, updated_at
          )
          VALUES (
            @profileId, @moduleId, @completed, @bestScore, @totalQuestions, @xp,
            CASE WHEN @completed = 1 THEN SYSUTCDATETIME() ELSE NULL END,
            SYSUTCDATETIME()
          );
        END
      `);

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
    const pool = await getPool();
    const result = await pool
      .request()
      .input('profileId', sql.Int, profileId)
      .query(`
        SELECT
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
          COALESCE(vp.status, N'learning') AS status
        FROM dbo.verbs v
        LEFT JOIN dbo.verb_progress vp
          ON vp.verb_id = v.id AND vp.profile_id = @profileId
        ORDER BY v.rank_order ASC, v.base ASC
      `);

    const verbs = result.recordset.map((r) => ({
      ...r,
      isIrregular: Boolean(r.isIrregular),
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

    const pool = await getPool();
    const result = await pool
      .request()
      .input('base', sql.NVarChar(64), cleanBase)
      .input('spanish', sql.NVarChar(160), cleanSpanish)
      .input('thirdPerson', sql.NVarChar(64), (thirdPerson || `${cleanBase}s`).trim().slice(0, 64))
      .input('past', sql.NVarChar(64), (past || `${cleanBase}ed`).trim().slice(0, 64))
      .input('participle', sql.NVarChar(64), (participle || past || `${cleanBase}ed`).trim().slice(0, 64))
      .input('gerund', sql.NVarChar(64), (gerund || `${cleanBase}ing`).trim().slice(0, 64))
      .input('isIrregular', sql.Bit, isIrregular ? 1 : 0)
      .input('category', sql.NVarChar(40), (category || 'Personalizado').trim().slice(0, 40))
      .input('icon', sql.NVarChar(16), (icon || '📘').trim().slice(0, 16))
      .input('imageUrl', sql.NVarChar(500), imageUrl ? String(imageUrl).trim().slice(0, 500) : null)
      .query(`
        INSERT INTO dbo.verbs (base, spanish, third_person, past, participle, gerund, is_irregular, category, icon, image_url, rank_order)
        OUTPUT INSERTED.id, INSERTED.base, INSERTED.spanish, INSERTED.third_person AS thirdPerson,
               INSERTED.past, INSERTED.participle, INSERTED.gerund, INSERTED.is_irregular AS isIrregular,
               INSERTED.category, INSERTED.icon, INSERTED.image_url AS imageUrl, INSERTED.rank_order AS rankOrder
        VALUES (@base, @spanish, @thirdPerson, @past, @participle, @gerund, @isIrregular, @category, @icon, @imageUrl, 9999)
      `);

    res.status(201).json({
      verb: { ...result.recordset[0], isIrregular: Boolean(result.recordset[0].isIrregular), status: 'learning' },
    });
  } catch (err) {
    if (err.number === 2627 || err.number === 2601) {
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
    const pool = await getPool();
    const result = await pool
      .request()
      .input('id', sql.Int, id)
      .input('spanish', sql.NVarChar(160), typeof spanish === 'string' && spanish.trim() ? spanish.trim().slice(0, 160) : null)
      .input('icon', sql.NVarChar(16), typeof icon === 'string' && icon.trim() ? icon.trim().slice(0, 16) : null)
      .input('imageUrl', sql.NVarChar(500), imageUrl === '' ? '' : imageUrl ? String(imageUrl).trim().slice(0, 500) : null)
      .input('category', sql.NVarChar(40), typeof category === 'string' && category.trim() ? category.trim().slice(0, 40) : null)
      .query(`
        UPDATE dbo.verbs
        SET spanish = COALESCE(@spanish, spanish),
            icon = COALESCE(@icon, icon),
            image_url = CASE WHEN @imageUrl IS NULL THEN image_url WHEN @imageUrl = N'' THEN NULL ELSE @imageUrl END,
            category = COALESCE(@category, category)
        OUTPUT INSERTED.id, INSERTED.base, INSERTED.spanish, INSERTED.third_person AS thirdPerson,
               INSERTED.past, INSERTED.participle, INSERTED.gerund, INSERTED.is_irregular AS isIrregular,
               INSERTED.category, INSERTED.icon, INSERTED.image_url AS imageUrl
        WHERE id = @id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Verbo no encontrado.' });
    }
    res.json({ verb: result.recordset[0] });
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

    const pool = await getPool();
    await pool
      .request()
      .input('profileId', sql.Int, profileId)
      .input('verbId', sql.Int, verbId)
      .input('status', sql.NVarChar(20), status)
      .query(`
        IF EXISTS (SELECT 1 FROM dbo.verb_progress WHERE profile_id = @profileId AND verb_id = @verbId)
        BEGIN
          UPDATE dbo.verb_progress
          SET status = @status, updated_at = SYSUTCDATETIME()
          WHERE profile_id = @profileId AND verb_id = @verbId;
        END
        ELSE
        BEGIN
          INSERT INTO dbo.verb_progress (profile_id, verb_id, status, updated_at)
          VALUES (@profileId, @verbId, @status, SYSUTCDATETIME());
        END
      `);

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
    const pool = await getPool();
    const result = await pool
      .request()
      .input('profileId', sql.Int, profileId)
      .query(`
        SELECT
          v.id,
          v.word,
          v.spanish,
          v.word_type AS wordType,
          v.category,
          v.icon,
          v.image_url AS imageUrl,
          v.example_en AS exampleEn,
          v.rank_order AS rankOrder,
          COALESCE(vp.status, N'learning') AS status
        FROM dbo.vocabulary v
        LEFT JOIN dbo.vocab_progress vp
          ON vp.vocab_id = v.id AND vp.profile_id = @profileId
        ORDER BY v.rank_order ASC, v.word ASC
      `);

    res.json({ words: result.recordset, total: result.recordset.length });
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

    const pool = await getPool();
    const result = await pool
      .request()
      .input('word', sql.NVarChar(80), cleanWord)
      .input('spanish', sql.NVarChar(160), cleanSpanish)
      .input('wordType', sql.NVarChar(32), (wordType || 'Sustantivo').trim().slice(0, 32))
      .input('category', sql.NVarChar(40), (category || 'Personalizado').trim().slice(0, 40))
      .input('icon', sql.NVarChar(16), (icon || '📘').trim().slice(0, 16))
      .input('imageUrl', sql.NVarChar(500), imageUrl ? String(imageUrl).trim().slice(0, 500) : null)
      .input('exampleEn', sql.NVarChar(240), exampleEn ? String(exampleEn).trim().slice(0, 240) : null)
      .query(`
        INSERT INTO dbo.vocabulary (word, spanish, word_type, category, icon, image_url, example_en, rank_order)
        OUTPUT INSERTED.id, INSERTED.word, INSERTED.spanish, INSERTED.word_type AS wordType,
               INSERTED.category, INSERTED.icon, INSERTED.image_url AS imageUrl,
               INSERTED.example_en AS exampleEn, INSERTED.rank_order AS rankOrder
        VALUES (@word, @spanish, @wordType, @category, @icon, @imageUrl, @exampleEn, 9999)
      `);

    res.status(201).json({ word: { ...result.recordset[0], status: 'learning' } });
  } catch (err) {
    if (err.number === 2627 || err.number === 2601) {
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
    const pool = await getPool();
    const result = await pool
      .request()
      .input('id', sql.Int, id)
      .input('spanish', sql.NVarChar(160), typeof spanish === 'string' && spanish.trim() ? spanish.trim().slice(0, 160) : null)
      .input('wordType', sql.NVarChar(32), typeof wordType === 'string' && wordType.trim() ? wordType.trim().slice(0, 32) : null)
      .input('category', sql.NVarChar(40), typeof category === 'string' && category.trim() ? category.trim().slice(0, 40) : null)
      .input('icon', sql.NVarChar(16), typeof icon === 'string' && icon.trim() ? icon.trim().slice(0, 16) : null)
      .input('imageUrl', sql.NVarChar(500), imageUrl === '' ? '' : imageUrl ? String(imageUrl).trim().slice(0, 500) : null)
      .input('exampleEn', sql.NVarChar(240), exampleEn === '' ? '' : exampleEn ? String(exampleEn).trim().slice(0, 240) : null)
      .query(`
        UPDATE dbo.vocabulary
        SET spanish = COALESCE(@spanish, spanish),
            word_type = COALESCE(@wordType, word_type),
            category = COALESCE(@category, category),
            icon = COALESCE(@icon, icon),
            image_url = CASE WHEN @imageUrl IS NULL THEN image_url WHEN @imageUrl = N'' THEN NULL ELSE @imageUrl END,
            example_en = CASE WHEN @exampleEn IS NULL THEN example_en WHEN @exampleEn = N'' THEN NULL ELSE @exampleEn END
        OUTPUT INSERTED.id, INSERTED.word, INSERTED.spanish, INSERTED.word_type AS wordType,
               INSERTED.category, INSERTED.icon, INSERTED.image_url AS imageUrl,
               INSERTED.example_en AS exampleEn, INSERTED.rank_order AS rankOrder
        WHERE id = @id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Palabra no encontrada.' });
    }
    res.json({ word: result.recordset[0] });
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

    const pool = await getPool();
    await pool
      .request()
      .input('profileId', sql.Int, profileId)
      .input('vocabId', sql.Int, vocabId)
      .input('status', sql.NVarChar(20), status)
      .query(`
        IF EXISTS (SELECT 1 FROM dbo.vocab_progress WHERE profile_id = @profileId AND vocab_id = @vocabId)
        BEGIN
          UPDATE dbo.vocab_progress
          SET status = @status, updated_at = SYSUTCDATETIME()
          WHERE profile_id = @profileId AND vocab_id = @vocabId;
        END
        ELSE
        BEGIN
          INSERT INTO dbo.vocab_progress (profile_id, vocab_id, status, updated_at)
          VALUES (@profileId, @vocabId, @status, SYSUTCDATETIME());
        END
      `);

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
    const pool = await getPool();
    const historyRes = await pool
      .request()
      .input('profileId', sql.Int, profileId)
      .query(`
        SELECT TOP 30
          id, exam_size AS examSize, total_score AS totalScore, total_questions AS totalQuestions,
          percentage, passed,
          grammar_score AS grammarScore, grammar_total AS grammarTotal,
          verbs_score AS verbsScore, verbs_total AS verbsTotal,
          vocab_score AS vocabScore, vocab_total AS vocabTotal,
          duration_seconds AS durationSeconds, xp_earned AS xpEarned,
          created_at AS createdAt
        FROM dbo.exam_attempts
        WHERE profile_id = @profileId
        ORDER BY created_at DESC
      `);

    const familyBestRes = await pool.request().query(`
      SELECT
        p.id, p.name, p.avatar,
        COALESCE(MAX(e.percentage), 0) AS bestPercentage,
        COUNT(e.id) AS attempts
      FROM dbo.profiles p
      LEFT JOIN dbo.exam_attempts e ON e.profile_id = p.id
      GROUP BY p.id, p.name, p.avatar
      ORDER BY bestPercentage DESC, p.id ASC
    `);

    const attempts = historyRes.recordset.map((r) => ({
      ...r,
      passed: Boolean(r.passed),
    }));

    res.json({
      attempts,
      familyBoard: familyBestRes.recordset,
    });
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
      totalScore,
      totalQuestions,
      grammarScore,
      grammarTotal,
      verbsScore,
      verbsTotal,
      vocabScore,
      vocabTotal,
      durationSeconds,
    } = req.body || {};

    const safeTotal = Math.max(1, Number(totalQuestions) || 1);
    const safeScore = Math.max(0, Math.min(safeTotal, Number(totalScore) || 0));
    const percentage = Math.round((safeScore / safeTotal) * 100);
    const passed = percentage >= 70;
    const xpEarned = percentage >= 90 ? 200 : passed ? 120 : 40;

    const pool = await getPool();
    const insertRes = await pool
      .request()
      .input('profileId', sql.Int, profileId)
      .input('examSize', sql.Int, Number(examSize) || safeTotal)
      .input('totalScore', sql.Int, safeScore)
      .input('totalQuestions', sql.Int, safeTotal)
      .input('percentage', sql.Int, percentage)
      .input('passed', sql.Bit, passed ? 1 : 0)
      .input('grammarScore', sql.Int, Number(grammarScore) || 0)
      .input('grammarTotal', sql.Int, Number(grammarTotal) || 0)
      .input('verbsScore', sql.Int, Number(verbsScore) || 0)
      .input('verbsTotal', sql.Int, Number(verbsTotal) || 0)
      .input('vocabScore', sql.Int, Number(vocabScore) || 0)
      .input('vocabTotal', sql.Int, Number(vocabTotal) || 0)
      .input('durationSeconds', sql.Int, Math.max(0, Number(durationSeconds) || 0))
      .input('xpEarned', sql.Int, xpEarned)
      .query(`
        INSERT INTO dbo.exam_attempts (
          profile_id, exam_size, total_score, total_questions, percentage, passed,
          grammar_score, grammar_total, verbs_score, verbs_total, vocab_score, vocab_total,
          duration_seconds, xp_earned
        )
        OUTPUT INSERTED.id, INSERTED.exam_size AS examSize, INSERTED.total_score AS totalScore,
               INSERTED.total_questions AS totalQuestions, INSERTED.percentage, INSERTED.passed,
               INSERTED.grammar_score AS grammarScore, INSERTED.grammar_total AS grammarTotal,
               INSERTED.verbs_score AS verbsScore, INSERTED.verbs_total AS verbsTotal,
               INSERTED.vocab_score AS vocabScore, INSERTED.vocab_total AS vocabTotal,
               INSERTED.duration_seconds AS durationSeconds, INSERTED.xp_earned AS xpEarned,
               INSERTED.created_at AS createdAt
        VALUES (
          @profileId, @examSize, @totalScore, @totalQuestions, @percentage, @passed,
          @grammarScore, @grammarTotal, @verbsScore, @verbsTotal, @vocabScore, @vocabTotal,
          @durationSeconds, @xpEarned
        )
      `);

    const stats = await computeProfileStats(profileId);
    res.status(201).json({
      attempt: { ...insertRes.recordset[0], passed: Boolean(insertRes.recordset[0].passed) },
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
  let retries = 15;
  while (retries > 0) {
    try {
      await initDatabase();
      console.log('✅ Base de datos SQL Server conectada e inicializada.');
      break;
    } catch (err) {
      retries -= 1;
      console.log(`⏳ Esperando a SQL Server... (${retries} intentos restantes):`, err?.message || err);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Inglés en Familia escuchando en http://0.0.0.0:${PORT}`);
  });
}

start();

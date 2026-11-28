import express from 'express';
import cookieParser from 'cookie-parser';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool, initDatabase, computeProfileStats } from './db.js';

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
    await pool.query('SELECT 1');
    res.json({ ok: true, database: 'connected' });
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
    const { rows } = await pool.query(
      'SELECT id, name, avatar, color, role, created_at FROM profiles ORDER BY id ASC'
    );
    const enriched = await Promise.all(
      rows.map(async (profile) => {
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

    const { rows } = await pool.query(
      `UPDATE profiles
       SET name = $1,
           avatar = COALESCE($2, avatar),
           color = COALESCE($3, color),
           role = COALESCE($4, role)
       WHERE id = $5
       RETURNING id, name, avatar, color, role`,
      [trimmedName, avatar || null, color || null, role || null, id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Perfil no encontrado.' });
    }
    res.json({ profile: rows[0] });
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

    await pool.query(
      `INSERT INTO practice_sessions (profile_id, module_id, score, total, xp_earned)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, moduleId, safeScore, safeTotal, xp]
    );

    await pool.query(
      `INSERT INTO module_progress (profile_id, module_id, completed, best_score, total_questions, xp_earned, completed_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, CASE WHEN $3 THEN NOW() ELSE NULL END, NOW())
       ON CONFLICT (profile_id, module_id)
       DO UPDATE SET
         completed = module_progress.completed OR EXCLUDED.completed,
         best_score = GREATEST(module_progress.best_score, EXCLUDED.best_score),
         total_questions = EXCLUDED.total_questions,
         xp_earned = GREATEST(module_progress.xp_earned, EXCLUDED.xp_earned),
         completed_at = COALESCE(module_progress.completed_at, EXCLUDED.completed_at),
         updated_at = NOW()`,
      [id, moduleId, passed, safeScore, safeTotal, xp]
    );

    const stats = await computeProfileStats(id);
    res.json({ passed, xpEarned: xp, stats });
  } catch (err) {
    console.error('Error saving progress:', err);
    res.status(500).json({ error: 'No se pudo guardar el progreso.' });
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
  let retries = 10;
  while (retries > 0) {
    try {
      await initDatabase();
      console.log('✅ Base de datos PostgreSQL conectada e inicializada.');
      break;
    } catch (err) {
      retries -= 1;
      console.log(`⏳ Esperando a PostgreSQL... (${retries} intentos restantes): ${err.message}`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Inglés en Familia escuchando en http://0.0.0.0:${PORT}`);
  });
}

start();

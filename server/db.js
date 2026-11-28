import pg from 'pg';

const { Pool } = pg;

export const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    'postgres://ingles_user:ingles_pass_2026@localhost:5432/ingles_familia',
});

export async function initDatabase() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS profiles (
        id SERIAL PRIMARY KEY,
        name VARCHAR(60) NOT NULL,
        avatar VARCHAR(16) NOT NULL DEFAULT '🦊',
        color VARCHAR(32) NOT NULL DEFAULT 'indigo',
        role VARCHAR(32) NOT NULL DEFAULT 'Estudiante',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS module_progress (
        profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        module_id VARCHAR(32) NOT NULL,
        completed BOOLEAN NOT NULL DEFAULT FALSE,
        best_score INTEGER NOT NULL DEFAULT 0,
        total_questions INTEGER NOT NULL DEFAULT 0,
        xp_earned INTEGER NOT NULL DEFAULT 0,
        completed_at TIMESTAMPTZ,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (profile_id, module_id)
      );

      CREATE TABLE IF NOT EXISTS practice_sessions (
        id SERIAL PRIMARY KEY,
        profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        module_id VARCHAR(32) NOT NULL,
        score INTEGER NOT NULL,
        total INTEGER NOT NULL,
        xp_earned INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const { rows } = await client.query('SELECT COUNT(*)::int AS count FROM profiles');
    if (rows[0].count === 0) {
      await client.query(`
        INSERT INTO profiles (name, avatar, color, role) VALUES
          ('Papá', '🦁', 'indigo', 'Adulto'),
          ('Mamá', '🦉', 'rose', 'Adulto'),
          ('Hijo 1', '🚀', 'emerald', 'Junior'),
          ('Hijo 2', '⚡', 'amber', 'Junior')
      `);
    }
  } finally {
    client.release();
  }
}

export async function computeProfileStats(profileId) {
  const progressRes = await pool.query(
    `SELECT module_id, completed, best_score, total_questions, xp_earned, completed_at, updated_at
     FROM module_progress
     WHERE profile_id = $1`,
    [profileId]
  );

  const daysRes = await pool.query(
    `SELECT DISTINCT (created_at AT TIME ZONE 'UTC')::date AS day
     FROM practice_sessions
     WHERE profile_id = $1
     ORDER BY day DESC`,
    [profileId]
  );

  let streak = 0;
  if (daysRes.rows.length > 0) {
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    const yesterday = new Date(today.getTime() - 86400000).toISOString().slice(0, 10);

    const dayStrings = daysRes.rows.map((r) => {
      const d = r.day instanceof Date ? r.day.toISOString().slice(0, 10) : String(r.day).slice(0, 10);
      return d;
    });

    if (dayStrings[0] === todayStr || dayStrings[0] === yesterday) {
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

  const totalXp = progressRes.rows.reduce((sum, r) => sum + (r.xp_earned || 0), 0);
  const completedModules = progressRes.rows.filter((r) => r.completed).length;

  return {
    totalXp,
    completedModules,
    streak,
    modules: progressRes.rows,
  };
}

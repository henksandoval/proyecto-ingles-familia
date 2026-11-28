import sql from 'mssql';

const DB_NAME = (process.env.DB_NAME || 'ingles_familia').replace(/[^a-zA-Z0-9_]/g, '');

function makeConfig(database) {
  return {
    server: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 1433),
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'InglesFamilia!2026',
    database,
    options: {
      encrypt: true,
      trustServerCertificate: true,
    },
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000,
    },
  };
}

let appPool = null;

export async function getPool() {
  if (appPool && appPool.connected) {
    return appPool;
  }
  appPool = await new sql.ConnectionPool(makeConfig(DB_NAME)).connect();
  return appPool;
}

export async function initDatabase() {
  // 1. Conectar a master para crear la base de datos si no existe
  const masterPool = await new sql.ConnectionPool(makeConfig('master')).connect();
  try {
    await masterPool.request().query(`
      IF DB_ID(N'${DB_NAME}') IS NULL
      BEGIN
        CREATE DATABASE [${DB_NAME}];
      END
    `);
  } finally {
    await masterPool.close();
  }

  // 2. Conectar a la base de datos de la app y crear las tablas si no existen
  const pool = await getPool();

  await pool.request().query(`
    IF OBJECT_ID(N'dbo.profiles', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.profiles (
        id INT IDENTITY(1,1) PRIMARY KEY,
        name NVARCHAR(60) NOT NULL,
        avatar NVARCHAR(16) NOT NULL CONSTRAINT DF_profiles_avatar DEFAULT N'🦊',
        color NVARCHAR(32) NOT NULL CONSTRAINT DF_profiles_color DEFAULT N'indigo',
        role NVARCHAR(32) NOT NULL CONSTRAINT DF_profiles_role DEFAULT N'Estudiante',
        created_at DATETIME2 NOT NULL CONSTRAINT DF_profiles_created_at DEFAULT SYSUTCDATETIME()
      );
    END

    IF OBJECT_ID(N'dbo.module_progress', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.module_progress (
        profile_id INT NOT NULL,
        module_id NVARCHAR(32) NOT NULL,
        completed BIT NOT NULL CONSTRAINT DF_module_progress_completed DEFAULT 0,
        best_score INT NOT NULL CONSTRAINT DF_module_progress_best_score DEFAULT 0,
        total_questions INT NOT NULL CONSTRAINT DF_module_progress_total_questions DEFAULT 0,
        xp_earned INT NOT NULL CONSTRAINT DF_module_progress_xp_earned DEFAULT 0,
        completed_at DATETIME2 NULL,
        updated_at DATETIME2 NOT NULL CONSTRAINT DF_module_progress_updated_at DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_module_progress PRIMARY KEY (profile_id, module_id),
        CONSTRAINT FK_module_progress_profiles FOREIGN KEY (profile_id)
          REFERENCES dbo.profiles(id) ON DELETE CASCADE
      );
    END

    IF OBJECT_ID(N'dbo.practice_sessions', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.practice_sessions (
        id INT IDENTITY(1,1) PRIMARY KEY,
        profile_id INT NOT NULL,
        module_id NVARCHAR(32) NOT NULL,
        score INT NOT NULL,
        total INT NOT NULL,
        xp_earned INT NOT NULL CONSTRAINT DF_practice_sessions_xp DEFAULT 0,
        created_at DATETIME2 NOT NULL CONSTRAINT DF_practice_sessions_created DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_practice_sessions_profiles FOREIGN KEY (profile_id)
          REFERENCES dbo.profiles(id) ON DELETE CASCADE
      );

      CREATE INDEX IX_practice_sessions_profile_created
        ON dbo.practice_sessions (profile_id, created_at DESC);
    END
  `);

  const countRes = await pool.request().query('SELECT COUNT(*) AS count FROM dbo.profiles');
  if (countRes.recordset[0].count === 0) {
    await pool.request().query(`
      INSERT INTO dbo.profiles (name, avatar, color, role) VALUES
        (N'Papá', N'🦁', N'indigo', N'Adulto'),
        (N'Mamá', N'🦉', N'rose', N'Adulto'),
        (N'Hijo 1', N'🚀', N'emerald', N'Junior'),
        (N'Hijo 2', N'⚡', N'amber', N'Junior');
    `);
  }
}

export async function computeProfileStats(profileId) {
  const pool = await getPool();

  const progressRes = await pool
    .request()
    .input('profileId', sql.Int, profileId)
    .query(`
      SELECT module_id, completed, best_score, total_questions, xp_earned, completed_at, updated_at
      FROM dbo.module_progress
      WHERE profile_id = @profileId
    `);

  const daysRes = await pool
    .request()
    .input('profileId', sql.Int, profileId)
    .query(`
      SELECT DISTINCT CAST(created_at AS DATE) AS day
      FROM dbo.practice_sessions
      WHERE profile_id = @profileId
      ORDER BY day DESC
    `);

  let streak = 0;
  if (daysRes.recordset.length > 0) {
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    const yesterdayStr = new Date(today.getTime() - 86400000).toISOString().slice(0, 10);

    const dayStrings = daysRes.recordset.map((r) =>
      r.day instanceof Date ? r.day.toISOString().slice(0, 10) : String(r.day).slice(0, 10)
    );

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

  const modules = progressRes.recordset.map((r) => ({
    ...r,
    completed: Boolean(r.completed),
  }));

  const totalXp = modules.reduce((sum, r) => sum + (r.xp_earned || 0), 0);
  const completedModules = modules.filter((r) => r.completed).length;

  return {
    totalXp,
    completedModules,
    streak,
    modules,
  };
}

export { sql };

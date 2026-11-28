import sql from 'mssql';
import { VERBS_SEED } from './data/verbsSeed.js';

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

    IF OBJECT_ID(N'dbo.verbs', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.verbs (
        id INT IDENTITY(1,1) PRIMARY KEY,
        base NVARCHAR(64) NOT NULL,
        spanish NVARCHAR(160) NOT NULL,
        third_person NVARCHAR(64) NOT NULL,
        past NVARCHAR(64) NOT NULL,
        participle NVARCHAR(64) NOT NULL,
        gerund NVARCHAR(64) NOT NULL,
        is_irregular BIT NOT NULL CONSTRAINT DF_verbs_irregular DEFAULT 0,
        category NVARCHAR(40) NOT NULL CONSTRAINT DF_verbs_category DEFAULT N'General',
        icon NVARCHAR(16) NOT NULL CONSTRAINT DF_verbs_icon DEFAULT N'📘',
        image_url NVARCHAR(500) NULL,
        rank_order INT NOT NULL CONSTRAINT DF_verbs_rank DEFAULT 999,
        CONSTRAINT UQ_verbs_base UNIQUE (base)
      );

      CREATE INDEX IX_verbs_rank ON dbo.verbs (rank_order ASC);
      CREATE INDEX IX_verbs_category ON dbo.verbs (category);
    END

    IF OBJECT_ID(N'dbo.verb_progress', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.verb_progress (
        profile_id INT NOT NULL,
        verb_id INT NOT NULL,
        status NVARCHAR(20) NOT NULL CONSTRAINT DF_verb_progress_status DEFAULT N'learning',
        updated_at DATETIME2 NOT NULL CONSTRAINT DF_verb_progress_updated DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_verb_progress PRIMARY KEY (profile_id, verb_id),
        CONSTRAINT FK_verb_progress_profiles FOREIGN KEY (profile_id)
          REFERENCES dbo.profiles(id) ON DELETE CASCADE,
        CONSTRAINT FK_verb_progress_verbs FOREIGN KEY (verb_id)
          REFERENCES dbo.verbs(id) ON DELETE CASCADE
      );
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

  // 3. Sembrar los 500+ verbos en SQL Server con bulk insert si la tabla está vacía
  const verbCountRes = await pool.request().query('SELECT COUNT(*) AS count FROM dbo.verbs');
  if (verbCountRes.recordset[0].count === 0) {
    const table = new sql.Table('dbo.verbs');
    table.create = false;
    table.columns.add('base', sql.NVarChar(64), { nullable: false });
    table.columns.add('spanish', sql.NVarChar(160), { nullable: false });
    table.columns.add('third_person', sql.NVarChar(64), { nullable: false });
    table.columns.add('past', sql.NVarChar(64), { nullable: false });
    table.columns.add('participle', sql.NVarChar(64), { nullable: false });
    table.columns.add('gerund', sql.NVarChar(64), { nullable: false });
    table.columns.add('is_irregular', sql.Bit, { nullable: false });
    table.columns.add('category', sql.NVarChar(40), { nullable: false });
    table.columns.add('icon', sql.NVarChar(16), { nullable: false });
    table.columns.add('image_url', sql.NVarChar(500), { nullable: true });
    table.columns.add('rank_order', sql.Int, { nullable: false });

    for (const v of VERBS_SEED) {
      table.rows.add(
        v.base,
        v.spanish,
        v.thirdPerson,
        v.past,
        v.participle,
        v.gerund,
        v.isIrregular ? 1 : 0,
        v.category,
        v.icon,
        null,
        v.rankOrder
      );
    }

    await pool.request().bulk(table);
    console.log(`✅ Sembrados ${VERBS_SEED.length} verbos en SQL Server.`);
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

  const verbsRes = await pool
    .request()
    .input('profileId', sql.Int, profileId)
    .query(`
      SELECT COUNT(*) AS mastered_verbs
      FROM dbo.verb_progress
      WHERE profile_id = @profileId AND status = N'mastered'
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

  const masteredVerbs = verbsRes.recordset[0]?.mastered_verbs || 0;
  const totalXp = modules.reduce((sum, r) => sum + (r.xp_earned || 0), 0) + masteredVerbs * 5;
  const completedModules = modules.filter((r) => r.completed).length;

  return {
    totalXp,
    completedModules,
    masteredVerbs,
    streak,
    modules,
  };
}

export { sql };

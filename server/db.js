import sql from 'mssql';
import { VERBS_SEED } from './data/verbsSeed.js';
import { VOCAB_SEED } from './data/vocabSeed.js';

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

    IF OBJECT_ID(N'dbo.vocabulary', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.vocabulary (
        id INT IDENTITY(1,1) PRIMARY KEY,
        word NVARCHAR(80) NOT NULL,
        spanish NVARCHAR(160) NOT NULL,
        word_type NVARCHAR(32) NOT NULL CONSTRAINT DF_vocab_type DEFAULT N'Sustantivo',
        category NVARCHAR(40) NOT NULL CONSTRAINT DF_vocab_category DEFAULT N'General',
        icon NVARCHAR(16) NOT NULL CONSTRAINT DF_vocab_icon DEFAULT N'📘',
        image_url NVARCHAR(500) NULL,
        example_en NVARCHAR(240) NULL,
        rank_order INT NOT NULL CONSTRAINT DF_vocab_rank DEFAULT 9999,
        CONSTRAINT UQ_vocabulary_word UNIQUE (word)
      );

      CREATE INDEX IX_vocabulary_rank ON dbo.vocabulary (rank_order ASC);
      CREATE INDEX IX_vocabulary_type ON dbo.vocabulary (word_type);
    END

    IF OBJECT_ID(N'dbo.vocab_progress', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.vocab_progress (
        profile_id INT NOT NULL,
        vocab_id INT NOT NULL,
        status NVARCHAR(20) NOT NULL CONSTRAINT DF_vocab_progress_status DEFAULT N'learning',
        updated_at DATETIME2 NOT NULL CONSTRAINT DF_vocab_progress_updated DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_vocab_progress PRIMARY KEY (profile_id, vocab_id),
        CONSTRAINT FK_vocab_progress_profiles FOREIGN KEY (profile_id)
          REFERENCES dbo.profiles(id) ON DELETE CASCADE,
        CONSTRAINT FK_vocab_progress_vocab FOREIGN KEY (vocab_id)
          REFERENCES dbo.vocabulary(id) ON DELETE CASCADE
      );
    END

    IF OBJECT_ID(N'dbo.exam_attempts', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.exam_attempts (
        id INT IDENTITY(1,1) PRIMARY KEY,
        profile_id INT NOT NULL,
        exam_size INT NOT NULL,
        total_score INT NOT NULL,
        total_questions INT NOT NULL,
        percentage INT NOT NULL,
        passed BIT NOT NULL CONSTRAINT DF_exam_passed DEFAULT 0,
        grammar_score INT NOT NULL DEFAULT 0,
        grammar_total INT NOT NULL DEFAULT 0,
        verbs_score INT NOT NULL DEFAULT 0,
        verbs_total INT NOT NULL DEFAULT 0,
        vocab_score INT NOT NULL DEFAULT 0,
        vocab_total INT NOT NULL DEFAULT 0,
        duration_seconds INT NOT NULL DEFAULT 0,
        xp_earned INT NOT NULL DEFAULT 0,
        created_at DATETIME2 NOT NULL CONSTRAINT DF_exam_created DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_exam_attempts_profiles FOREIGN KEY (profile_id)
          REFERENCES dbo.profiles(id) ON DELETE CASCADE
      );

      CREATE INDEX IX_exam_attempts_profile_created
        ON dbo.exam_attempts (profile_id, created_at DESC);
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

  // 3. Sincronizar los 2.500+ verbos en SQL Server (inserta nuevos y actualiza rank_order sin tocar progreso ni imágenes)
  const verbCountRes = await pool.request().query('SELECT COUNT(*) AS count FROM dbo.verbs');
  const existingCount = verbCountRes.recordset[0].count;
  const maxRankRes = await pool.request().query('SELECT MAX(rank_order) AS max_rank FROM dbo.verbs WHERE rank_order < 9000');
  const needsSync = existingCount < VERBS_SEED.length || (maxRankRes.recordset[0]?.max_rank || 0) < VERBS_SEED.length;

  if (needsSync) {
    await pool.request().query(`
      IF OBJECT_ID(N'dbo.verbs_stage', N'U') IS NOT NULL
        DROP TABLE dbo.verbs_stage;

      CREATE TABLE dbo.verbs_stage (
        base NVARCHAR(64) NOT NULL,
        spanish NVARCHAR(160) NOT NULL,
        third_person NVARCHAR(64) NOT NULL,
        past NVARCHAR(64) NOT NULL,
        participle NVARCHAR(64) NOT NULL,
        gerund NVARCHAR(64) NOT NULL,
        is_irregular BIT NOT NULL,
        category NVARCHAR(40) NOT NULL,
        icon NVARCHAR(16) NOT NULL,
        rank_order INT NOT NULL
      );
    `);

    try {
      const stageTable = new sql.Table('dbo.verbs_stage');
      stageTable.create = false;
      stageTable.columns.add('base', sql.NVarChar(64), { nullable: false });
      stageTable.columns.add('spanish', sql.NVarChar(160), { nullable: false });
      stageTable.columns.add('third_person', sql.NVarChar(64), { nullable: false });
      stageTable.columns.add('past', sql.NVarChar(64), { nullable: false });
      stageTable.columns.add('participle', sql.NVarChar(64), { nullable: false });
      stageTable.columns.add('gerund', sql.NVarChar(64), { nullable: false });
      stageTable.columns.add('is_irregular', sql.Bit, { nullable: false });
      stageTable.columns.add('category', sql.NVarChar(40), { nullable: false });
      stageTable.columns.add('icon', sql.NVarChar(16), { nullable: false });
      stageTable.columns.add('rank_order', sql.Int, { nullable: false });

      for (const v of VERBS_SEED) {
        stageTable.rows.add(
          v.base,
          v.spanish,
          v.thirdPerson,
          v.past,
          v.participle,
          v.gerund,
          v.isIrregular ? 1 : 0,
          v.category,
          v.icon,
          v.rankOrder
        );
      }

      await pool.request().bulk(stageTable);

      await pool.request().query(`
        MERGE dbo.verbs AS target
        USING dbo.verbs_stage AS source
          ON target.base = source.base
        WHEN MATCHED THEN
          UPDATE SET target.rank_order = source.rank_order
        WHEN NOT MATCHED BY TARGET THEN
          INSERT (base, spanish, third_person, past, participle, gerund, is_irregular, category, icon, image_url, rank_order)
          VALUES (source.base, source.spanish, source.third_person, source.past, source.participle, source.gerund, source.is_irregular, source.category, source.icon, NULL, source.rank_order);
      `);

      console.log(`✅ Sincronizados ${VERBS_SEED.length} verbos ordenados por frecuencia en SQL Server.`);
    } finally {
      await pool.request().query(`
        IF OBJECT_ID(N'dbo.verbs_stage', N'U') IS NOT NULL
          DROP TABLE dbo.verbs_stage;
      `);
    }
  }

  // 4. Sincronizar vocabulario esencial en SQL Server
  const vocabCountRes = await pool.request().query('SELECT COUNT(*) AS count FROM dbo.vocabulary');
  if (vocabCountRes.recordset[0].count < VOCAB_SEED.length) {
    await pool.request().query(`
      IF OBJECT_ID(N'dbo.vocab_stage', N'U') IS NOT NULL
        DROP TABLE dbo.vocab_stage;

      CREATE TABLE dbo.vocab_stage (
        word NVARCHAR(80) NOT NULL,
        spanish NVARCHAR(160) NOT NULL,
        word_type NVARCHAR(32) NOT NULL,
        category NVARCHAR(40) NOT NULL,
        icon NVARCHAR(16) NOT NULL,
        example_en NVARCHAR(240) NULL,
        rank_order INT NOT NULL
      );
    `);

    try {
      const vocabStage = new sql.Table('dbo.vocab_stage');
      vocabStage.create = false;
      vocabStage.columns.add('word', sql.NVarChar(80), { nullable: false });
      vocabStage.columns.add('spanish', sql.NVarChar(160), { nullable: false });
      vocabStage.columns.add('word_type', sql.NVarChar(32), { nullable: false });
      vocabStage.columns.add('category', sql.NVarChar(40), { nullable: false });
      vocabStage.columns.add('icon', sql.NVarChar(16), { nullable: false });
      vocabStage.columns.add('example_en', sql.NVarChar(240), { nullable: true });
      vocabStage.columns.add('rank_order', sql.Int, { nullable: false });

      for (const item of VOCAB_SEED) {
        vocabStage.rows.add(
          item.word,
          item.spanish,
          item.wordType,
          item.category,
          item.icon,
          item.exampleEn || null,
          item.rankOrder
        );
      }

      await pool.request().bulk(vocabStage);

      await pool.request().query(`
        MERGE dbo.vocabulary AS target
        USING dbo.vocab_stage AS source
          ON target.word = source.word
        WHEN MATCHED THEN
          UPDATE SET target.rank_order = source.rank_order
        WHEN NOT MATCHED BY TARGET THEN
          INSERT (word, spanish, word_type, category, icon, image_url, example_en, rank_order)
          VALUES (source.word, source.spanish, source.word_type, source.category, source.icon, NULL, source.example_en, source.rank_order);
      `);

      console.log(`✅ Sincronizadas ${VOCAB_SEED.length} palabras de vocabulario en SQL Server.`);
    } finally {
      await pool.request().query(`
        IF OBJECT_ID(N'dbo.vocab_stage', N'U') IS NOT NULL
          DROP TABLE dbo.vocab_stage;
      `);
    }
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

  const vocabRes = await pool
    .request()
    .input('profileId', sql.Int, profileId)
    .query(`
      SELECT COUNT(*) AS mastered_vocab
      FROM dbo.vocab_progress
      WHERE profile_id = @profileId AND status = N'mastered'
    `);

  const examRes = await pool
    .request()
    .input('profileId', sql.Int, profileId)
    .query(`
      SELECT COALESCE(MAX(percentage), 0) AS best_exam, COALESCE(SUM(xp_earned), 0) AS exam_xp
      FROM dbo.exam_attempts
      WHERE profile_id = @profileId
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
  const masteredVocab = vocabRes.recordset[0]?.mastered_vocab || 0;
  const bestExam = examRes.recordset[0]?.best_exam || 0;
  const examXp = examRes.recordset[0]?.exam_xp || 0;
  const totalXp =
    modules.reduce((sum, r) => sum + (r.xp_earned || 0), 0) +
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

export { sql };

const { Pool } = require("pg");

const META_ID = "camiguin_2026";
const VALID_CATEGORIES = [
  "barge",
  "accommodation",
  "food",
  "entrance",
  "boat",
  "other",
];

const DEFAULT_CONTRIBUTORS = [
  { id: "c1", name: "Wildence", paid: 3000, heads: 1 },
  { id: "c2", name: "Marvin", paid: 2500, heads: 1 },
  { id: "c3", name: "Aljun", paid: 2000, heads: 1 },
  { id: "c4", name: "Niel P.", paid: 2500, heads: 1 },
];

let pool = null;
let initPromise = null;

function getConnectionString() {
  const direct =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.NEON_DATABASE_URL ||
    "";
  if (direct) return direct;

  // Also support custom-prefixed Vercel Storage variables (e.g. STORAGE_DATABASE_URL, CAMIGUIN_POSTGRES_URL)
  const fallbackKey = Object.keys(process.env).find(
    (key) =>
      /(?:^|_)(?:DATABASE_URL|POSTGRES_URL|POSTGRES_PRISMA_URL)$/i.test(key) &&
      typeof process.env[key] === "string" &&
      process.env[key].trim().startsWith("postgres")
  );
  return fallbackKey ? process.env[fallbackKey].trim() : "";
}

function getPool() {
  const connectionString = getConnectionString();
  if (!connectionString) {
    throw new Error(
      "Missing DATABASE_URL / POSTGRES_URL environment variable. Connect a Neon or Supabase Postgres database in Vercel Storage."
    );
  }

  if (!pool) {
    const isLocal =
      connectionString.includes("localhost") ||
      connectionString.includes("127.0.0.1");

    pool = new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000,
    });
  }

  return pool;
}

async function ensureSchemaAndSeed() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const db = getPool();
    const client = await db.connect();
    try {
      await client.query("BEGIN");

      await client.query(`
        CREATE TABLE IF NOT EXISTS trip_meta (
          id TEXT PRIMARY KEY,
          version BIGINT NOT NULL DEFAULT 1,
          seeded BOOLEAN NOT NULL DEFAULT FALSE,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS contributors (
          id TEXT PRIMARY KEY,
          name VARCHAR(60) NOT NULL,
          paid NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (paid >= 0),
          heads SMALLINT NOT NULL DEFAULT 1 CHECK (heads IN (1, 2)),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      // Live-safe migrations for existing databases:
      // 1) Add heads column (1 = solo, 2 = couple)
      await client.query(`
        ALTER TABLE contributors
        ADD COLUMN IF NOT EXISTS heads SMALLINT NOT NULL DEFAULT 1;
      `);

      // 2) Drop legacy <= 5000 CHECK constraint so contributions are uncapped
      await client.query(`
        DO $$
        DECLARE
          r RECORD;
        BEGIN
          FOR r IN
            SELECT conname
            FROM pg_constraint
            WHERE conrelid = 'contributors'::regclass
              AND contype = 'c'
              AND pg_get_constraintdef(oid) ILIKE '%5000%'
          LOOP
            EXECUTE format('ALTER TABLE contributors DROP CONSTRAINT IF EXISTS %I', r.conname);
          END LOOP;
        END $$;
      `);

      // 3) Ensure non-negative paid & valid heads constraints exist
      await client.query(`
        ALTER TABLE contributors
        ALTER COLUMN paid TYPE NUMERIC(12, 2);
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS expense_items (
          id TEXT PRIMARY KEY,
          category_id VARCHAR(32) NOT NULL CHECK (
            category_id IN ('barge', 'accommodation', 'food', 'entrance', 'boat', 'other')
          ),
          name VARCHAR(100) NOT NULL,
          amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
          split_mode VARCHAR(16) NOT NULL DEFAULT 'all' CHECK (split_mode IN ('all', 'custom')),
          participant_ids TEXT[] NOT NULL DEFAULT '{}',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      await client.query(
        `INSERT INTO trip_meta (id, version, seeded) VALUES ($1, 1, FALSE) ON CONFLICT (id) DO NOTHING`,
        [META_ID]
      );

      const metaRes = await client.query(
        `SELECT seeded FROM trip_meta WHERE id = $1 FOR UPDATE`,
        [META_ID]
      );

      if (metaRes.rows[0] && !metaRes.rows[0].seeded) {
        for (let i = 0; i < DEFAULT_CONTRIBUTORS.length; i += 1) {
          const person = DEFAULT_CONTRIBUTORS[i];
          await client.query(
            `INSERT INTO contributors (id, name, paid, heads, created_at)
             VALUES ($1, $2, $3, $4, NOW() + ($5 || ' milliseconds')::INTERVAL)
             ON CONFLICT (id) DO NOTHING`,
            [person.id, person.name, person.paid, person.heads || 1, i * 10]
          );
        }
        await client.query(
          `UPDATE trip_meta SET seeded = TRUE, updated_at = NOW() WHERE id = $1`,
          [META_ID]
        );
      }

      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      initPromise = null;
      throw err;
    } finally {
      client.release();
    }
  })();

  return initPromise;
}

async function getMeta(client) {
  const res = await client.query(
    `SELECT version, updated_at FROM trip_meta WHERE id = $1`,
    [META_ID]
  );
  if (!res.rows[0]) {
    return { version: 1, updatedAt: new Date().toISOString() };
  }
  return {
    version: Number(res.rows[0].version),
    updatedAt: res.rows[0].updated_at,
  };
}

async function bumpVersion(client) {
  const res = await client.query(
    `UPDATE trip_meta
     SET version = version + 1, updated_at = NOW()
     WHERE id = $1
     RETURNING version, updated_at`,
    [META_ID]
  );
  return {
    version: Number(res.rows[0].version),
    updatedAt: res.rows[0].updated_at,
  };
}

async function readFullState(client) {
  const meta = await getMeta(client);

  const contribRes = await client.query(
    `SELECT id, name, paid, heads FROM contributors ORDER BY created_at ASC, id ASC`
  );

  const expenseRes = await client.query(
    `SELECT id, category_id, name, amount, split_mode, participant_ids
     FROM expense_items
     ORDER BY created_at ASC, id ASC`
  );

  const contributors = contribRes.rows.map((row) => ({
    id: row.id,
    name: row.name,
    paid: Number(row.paid),
    heads: Number(row.heads) === 2 ? 2 : 1,
  }));

  const expenses = {};
  VALID_CATEGORIES.forEach((cat) => {
    expenses[cat] = [];
  });

  expenseRes.rows.forEach((row) => {
    if (!expenses[row.category_id]) return;
    expenses[row.category_id].push({
      id: row.id,
      name: row.name,
      amount: Number(row.amount),
      splitMode: row.split_mode === "custom" ? "custom" : "all",
      participantIds: Array.isArray(row.participant_ids)
        ? row.participant_ids
        : [],
    });
  });

  return {
    version: meta.version,
    updatedAt: meta.updatedAt,
    contributors,
    expenses,
  };
}

module.exports = {
  META_ID,
  VALID_CATEGORIES,
  DEFAULT_CONTRIBUTORS,
  getPool,
  ensureSchemaAndSeed,
  getMeta,
  bumpVersion,
  readFullState,
};

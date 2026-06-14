import pg from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL nincs beállítva (Postgres connection string)");
}

// Helyi Postgres: SSL ki; managed (Supabase/Neon): SSL be.
const local = /localhost|127\.0\.0\.1/.test(connectionString);
const pool = new pg.Pool({
  connectionString,
  ssl: local ? false : { rejectUnauthorized: false },
});

export async function initDb(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS year_config (
      user_id INTEGER NOT NULL REFERENCES users(id),
      year INTEGER NOT NULL,
      starting_days INTEGER NOT NULL DEFAULT 22,
      weekend_work_limit INTEGER NOT NULL DEFAULT 5,
      PRIMARY KEY (user_id, year)
    );

    CREATE TABLE IF NOT EXISTS day_entries (
      user_id INTEGER NOT NULL REFERENCES users(id),
      date TEXT NOT NULL,
      leave_type TEXT,
      work INTEGER NOT NULL DEFAULT 0,
      note TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (user_id, date)
    );

    CREATE TABLE IF NOT EXISTS custom_holidays (
      user_id INTEGER NOT NULL REFERENCES users(id),
      date TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT 'Munkaszüneti nap',
      PRIMARY KEY (user_id, date)
    );
  `);
}

export default pool;

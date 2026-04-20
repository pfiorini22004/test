require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'crm.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS companies (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    domain     TEXT,
    industry   TEXT,
    website    TEXT,
    phone      TEXT,
    address    TEXT,
    notes      TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS contacts (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name   TEXT NOT NULL,
    last_name    TEXT,
    email        TEXT,
    phone        TEXT,
    title        TEXT,
    company_id   INTEGER REFERENCES companies(id) ON DELETE SET NULL,
    linkedin_url TEXT,
    tags         TEXT,
    created_at   TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS deals (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    title        TEXT NOT NULL,
    contact_id   INTEGER REFERENCES contacts(id) ON DELETE SET NULL,
    company_id   INTEGER REFERENCES companies(id) ON DELETE SET NULL,
    stage        TEXT NOT NULL DEFAULT 'Prospect',
    value        REAL,
    currency     TEXT NOT NULL DEFAULT 'USD',
    close_date   TEXT,
    description  TEXT,
    position     INTEGER NOT NULL DEFAULT 0,
    created_at   TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS notes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    contact_id INTEGER REFERENCES contacts(id) ON DELETE CASCADE,
    deal_id    INTEGER REFERENCES deals(id) ON DELETE CASCADE,
    body       TEXT NOT NULL,
    ai_summary TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    description TEXT,
    contact_id  INTEGER REFERENCES contacts(id) ON DELETE CASCADE,
    deal_id     INTEGER REFERENCES deals(id) ON DELETE CASCADE,
    due_date    TEXT,
    completed   INTEGER NOT NULL DEFAULT 0,
    priority    TEXT NOT NULL DEFAULT 'medium',
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_contacts_company ON contacts(company_id);
  CREATE INDEX IF NOT EXISTS idx_deals_contact    ON deals(contact_id);
  CREATE INDEX IF NOT EXISTS idx_deals_stage      ON deals(stage);
  CREATE INDEX IF NOT EXISTS idx_notes_contact    ON notes(contact_id);
  CREATE INDEX IF NOT EXISTS idx_notes_deal       ON notes(deal_id);
  CREATE INDEX IF NOT EXISTS idx_tasks_contact    ON tasks(contact_id);
  CREATE INDEX IF NOT EXISTS idx_tasks_deal       ON tasks(deal_id);
  CREATE INDEX IF NOT EXISTS idx_tasks_due        ON tasks(due_date);
`);

module.exports = db;

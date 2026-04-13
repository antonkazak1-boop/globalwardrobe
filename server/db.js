import Database from 'better-sqlite3'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DB_PATH = join(__dirname, 'data', 'wardrobe.db')

const db = new Database(DB_PATH)

db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_id   TEXT UNIQUE NOT NULL,
    name          TEXT DEFAULT '',
    phone         TEXT DEFAULT '',
    telegram_username TEXT DEFAULT '',
    country       TEXT DEFAULT '',
    city          TEXT DEFAULT '',
    address       TEXT DEFAULT '',
    zip           TEXT DEFAULT '',
    created_at    TEXT DEFAULT (datetime('now')),
    updated_at    TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS orders (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id       INTEGER NOT NULL REFERENCES users(id),
    status        TEXT DEFAULT 'pending',
    comment       TEXT DEFAULT '',
    created_at    TEXT DEFAULT (datetime('now')),
    updated_at    TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id      INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    url           TEXT DEFAULT '',
    title         TEXT DEFAULT '',
    price         REAL,
    currency      TEXT DEFAULT 'EUR',
    size          TEXT DEFAULT '',
    color         TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS messages (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id      INTEGER REFERENCES orders(id) ON DELETE SET NULL,
    user_id       INTEGER NOT NULL REFERENCES users(id),
    sender        TEXT NOT NULL CHECK(sender IN ('client','admin')),
    text          TEXT NOT NULL,
    created_at    TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_orders_user   ON orders(user_id);
  CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
  CREATE INDEX IF NOT EXISTS idx_items_order   ON order_items(order_id);
  CREATE INDEX IF NOT EXISTS idx_messages_user ON messages(user_id);
`)

function ensureOrderItemColumn(name, ddl) {
  const cols = db.prepare('PRAGMA table_info(order_items)').all()
  if (!cols.some((c) => c.name === name)) db.exec(ddl)
}
ensureOrderItemColumn('screenshot_path', 'ALTER TABLE order_items ADD COLUMN screenshot_path TEXT')
ensureOrderItemColumn('item_note', 'ALTER TABLE order_items ADD COLUMN item_note TEXT')

export default db

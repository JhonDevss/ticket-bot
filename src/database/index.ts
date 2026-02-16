import Database from "better-sqlite3";
import { env } from "#env";
import fs from "node:fs";
import path from "node:path";

const defaultFileName = env.DATABASE_NAME
  ? `${env.DATABASE_NAME}.sqlite`
  : "ticket-bot.sqlite";
const sqlitePath = env.SQLITE_PATH || path.resolve("data", defaultFileName);
const sqliteDir = path.dirname(sqlitePath);

if (!fs.existsSync(sqliteDir)) {
  fs.mkdirSync(sqliteDir, { recursive: true });
}

export const db = new Database(sqlitePath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS ticket_config (
    guildId TEXT PRIMARY KEY,
    mode TEXT NOT NULL DEFAULT 'channel',
    staffRoleIds TEXT NOT NULL DEFAULT '[]',
    openCategoryId TEXT,
    closedCategoryId TEXT,
    threadChannelId TEXT,
    logChannelId TEXT,
    nameTemplate TEXT NOT NULL DEFAULT 'ticket-{counter}',
    ticketCounter INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')),
    updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ticket_panel (
    guildId TEXT PRIMARY KEY,
    type TEXT NOT NULL DEFAULT 'button',
    description TEXT NOT NULL DEFAULT '',
    thumbnailUrl TEXT,
    imageUrl TEXT,
    accentColor TEXT,
    buttonStyle TEXT NOT NULL DEFAULT 'primary',
    items TEXT NOT NULL DEFAULT '[]',
    createdAt TEXT NOT NULL DEFAULT (datetime('now')),
    updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ticket_instance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guildId TEXT NOT NULL,
    channelId TEXT NOT NULL UNIQUE,
    openerId TEXT NOT NULL,
    categoryLabel TEXT,
    claimedById TEXT,
    panelMessageId TEXT,
    originalName TEXT,
    renamedTo TEXT,
    closedAt TEXT,
    buttonStyle TEXT NOT NULL DEFAULT 'primary',
    createdAt TEXT NOT NULL DEFAULT (datetime('now')),
    updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_ticket_instance_guildId ON ticket_instance (guildId);
  CREATE INDEX IF NOT EXISTS idx_ticket_instance_channelId ON ticket_instance (channelId);
`);

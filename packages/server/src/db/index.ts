import Database, { type Database as DB } from 'better-sqlite3';
import { dirname } from 'node:path';
import { mkdirSync } from 'node:fs';
import { CONFIG } from '../config.js';

let _db: DB | null = null;

export function getDb(): DB {
  if (_db) return _db;
  mkdirSync(dirname(CONFIG.databaseUrl), { recursive: true });
  const db = new Database(CONFIG.databaseUrl);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  _db = db;
  return db;
}

export function closeDb(): void {
  if (_db) {
    _db.close();
    _db = null;
  }
}

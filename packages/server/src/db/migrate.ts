import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { getDb, closeDb } from './index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

export function runMigrations(): void {
  const db = getDb();
  const sql = readFileSync(resolve(__dirname, 'schema.sql'), 'utf-8');
  db.exec(sql);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runMigrations();
  closeDb();
  console.log('✨ migrations applied');
}

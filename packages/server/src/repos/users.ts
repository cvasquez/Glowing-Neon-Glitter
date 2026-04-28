import type { PublicCharacter, PublicUser, ResourceBalances } from '@gng/shared';
import { RESOURCE_TYPES } from '@gng/shared';
import { uuidv7 } from '@gng/shared/ids';
import { getDb } from '../db/index.js';
import { hashPassword } from '../auth/passwords.js';

export interface UserRow {
  id: string;
  handle: string;
  email: string;
  password_hash: string | null;
  display_name: string;
  created_at: number;
}

export interface CharacterRow {
  user_id: string;
  name: string;
  body_id: string;
  body_color: string;
  head_id: string;
  eyes_id: string;
  nose_id: string;
  mouth_id: string;
  accessory_ids: string;
  updated_at: number;
}

export function createUser(input: {
  email: string;
  password: string;
  handle: string;
  displayName?: string;
}): UserRow {
  const id = uuidv7();
  const now = Date.now();
  const display = input.displayName?.trim() || input.handle;
  getDb()
    .prepare(
      'INSERT INTO users (id, handle, email, password_hash, display_name, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
    .run(id, input.handle, input.email.toLowerCase(), hashPassword(input.password), display, now);
  return {
    id,
    handle: input.handle,
    email: input.email.toLowerCase(),
    password_hash: null,
    display_name: display,
    created_at: now,
  };
}

export function findUserById(id: string): UserRow | null {
  return (
    (getDb().prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined) ?? null
  );
}

export function findUserByEmail(email: string): UserRow | null {
  return (
    (getDb()
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email.toLowerCase()) as UserRow | undefined) ?? null
  );
}

export function findUserByHandle(handle: string): UserRow | null {
  return (
    (getDb().prepare('SELECT * FROM users WHERE handle = ?').get(handle) as UserRow | undefined) ??
    null
  );
}

export function getCharacter(userId: string): CharacterRow | null {
  return (
    (getDb()
      .prepare('SELECT * FROM characters WHERE user_id = ?')
      .get(userId) as CharacterRow | undefined) ?? null
  );
}

export function upsertCharacter(
  userId: string,
  c: {
    name: string;
    bodyId: string;
    bodyColor: string;
    headId: string;
    eyesId: string;
    noseId: string;
    mouthId: string;
    accessoryIds: string[];
  },
): CharacterRow {
  const now = Date.now();
  const accessory = JSON.stringify(c.accessoryIds);
  getDb()
    .prepare(
      `INSERT INTO characters (user_id, name, body_id, body_color, head_id, eyes_id, nose_id, mouth_id, accessory_ids, updated_at)
       VALUES (@user_id, @name, @body_id, @body_color, @head_id, @eyes_id, @nose_id, @mouth_id, @accessory_ids, @updated_at)
       ON CONFLICT(user_id) DO UPDATE SET
         name = excluded.name,
         body_id = excluded.body_id,
         body_color = excluded.body_color,
         head_id = excluded.head_id,
         eyes_id = excluded.eyes_id,
         nose_id = excluded.nose_id,
         mouth_id = excluded.mouth_id,
         accessory_ids = excluded.accessory_ids,
         updated_at = excluded.updated_at`,
    )
    .run({
      user_id: userId,
      name: c.name,
      body_id: c.bodyId,
      body_color: c.bodyColor,
      head_id: c.headId,
      eyes_id: c.eyesId,
      nose_id: c.noseId,
      mouth_id: c.mouthId,
      accessory_ids: accessory,
      updated_at: now,
    });
  return {
    user_id: userId,
    name: c.name,
    body_id: c.bodyId,
    body_color: c.bodyColor,
    head_id: c.headId,
    eyes_id: c.eyesId,
    nose_id: c.noseId,
    mouth_id: c.mouthId,
    accessory_ids: accessory,
    updated_at: now,
  };
}

export function characterRowToPublic(row: CharacterRow): PublicCharacter {
  let accessory: string[] = [];
  try {
    const parsed = JSON.parse(row.accessory_ids);
    if (Array.isArray(parsed)) accessory = parsed.filter((x) => typeof x === 'string');
  } catch {
    /* fall through */
  }
  return {
    name: row.name,
    bodyId: row.body_id,
    bodyColor: row.body_color,
    headId: row.head_id,
    eyesId: row.eyes_id,
    noseId: row.nose_id,
    mouthId: row.mouth_id,
    accessoryIds: accessory,
  };
}

export function getBalances(userId: string): ResourceBalances {
  const rows = getDb()
    .prepare('SELECT resource_type, balance FROM resource_balances WHERE user_id = ?')
    .all(userId) as { resource_type: string; balance: number }[];
  const out: ResourceBalances = { berries: 0, gold: 0, wood: 0 };
  for (const r of rows) {
    if (RESOURCE_TYPES.includes(r.resource_type as never)) {
      out[r.resource_type as keyof ResourceBalances] = r.balance;
    }
  }
  return out;
}

export function publicUserOf(row: UserRow, includeBalances = false): PublicUser {
  const c = getCharacter(row.id);
  const out: PublicUser = {
    id: row.id,
    handle: row.handle,
    displayName: row.display_name,
    character: c ? characterRowToPublic(c) : null,
  };
  if (includeBalances) out.balances = getBalances(row.id);
  return out;
}

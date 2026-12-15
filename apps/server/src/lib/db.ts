import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Pool } from 'pg';
import { DB_FILE } from '../config.js';
import { normalizeTemplate } from './resume.js';
import type {
  AiSettingsRecord,
  ApplicationRecord,
  ApplicationStage,
  CoverLetterRecord,
  DbShape,
  Resume,
  UserRecord,
} from '../types.js';

const EMPTY_DB: DbShape = {
  users: [],
  resumes: [],
  aiSettings: [],
  applications: [],
  coverLetters: [],
};

export type StorageBackend = 'postgres' | 'supabase' | 'json';

const SUPABASE_URL = (
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  ''
).replace(/\/+$/, '');
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  process.env.SUPABASE_SERVICE_KEY ??
  process.env.SUPABASE_ANON_KEY ??
  '';
const DATABASE_URL =
  process.env.DATABASE_URL ?? process.env.SUPABASE_DB_URL ?? process.env.POSTGRES_URL ?? '';
const SUPABASE_STATE_TABLE = process.env.SUPABASE_STATE_TABLE ?? 'resumepilot_state';
const IMPORT_LOCAL_ON_EMPTY = process.env.SUPABASE_IMPORT_LOCAL !== 'false';

/** 存储后端选择：优先 Supabase Postgres（DATABASE_URL），其次 Supabase REST，最后本地 JSON 文件 */
export const STORAGE_BACKEND: StorageBackend = DATABASE_URL
  ? 'postgres'
  : SUPABASE_URL && SUPABASE_KEY
    ? 'supabase'
    : 'json';

/* ------------------------------------------------------------------ */
/* 本地 JSON 文件                                                       */
/* ------------------------------------------------------------------ */

let cache: DbShape | null = null;
let writeChain: Promise<unknown> = Promise.resolve();

function normalizeDbShape(parsed: Partial<DbShape> | null | undefined): DbShape {
  return {
    users: parsed?.users ?? [],
    resumes: parsed?.resumes ?? [],
    aiSettings: parsed?.aiSettings ?? [],
    applications: parsed?.applications ?? [],
    coverLetters: parsed?.coverLetters ?? [],
  };
}

function isDbEmpty(db: DbShape): boolean {
  return (
    db.users.length === 0 &&
    db.resumes.length === 0 &&
    db.aiSettings.length === 0 &&
    db.applications.length === 0 &&
    db.coverLetters.length === 0
  );
}

async function readLocalDbFile(): Promise<DbShape | null> {
  if (!existsSync(DB_FILE)) return null;
  try {
    const raw = await readFile(DB_FILE, 'utf8');
    return normalizeDbShape(JSON.parse(raw) as Partial<DbShape>);
  } catch {
    return null;
  }
}

async function persistJson(db: DbShape): Promise<void> {
  await mkdir(path.dirname(DB_FILE), { recursive: true });
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  await writeFile(tmpFile, `${JSON.stringify(db, null, 2)}\n`, 'utf8');
  await rename(tmpFile, DB_FILE);
}

async function loadJson(): Promise<DbShape> {
  if (cache) return cache;
  const local = await readLocalDbFile();
  if (local) {
    cache = local;
  } else {
    cache = structuredClone(EMPTY_DB);
    await persistJson(cache);
  }
  return cache;
}

/* ------------------------------------------------------------------ */
/* Supabase Postgres（pg 驱动，自动建表）                                */
/* ------------------------------------------------------------------ */

let pool: Pool | null = null;
let schemaReady: Promise<void> | null = null;

async function getPool(): Promise<Pool> {
  if (pool) return pool;
  const { default: pg } = await import('pg');
  const local = /localhost|127\.0\.0\.1/.test(DATABASE_URL);
  pool = new pg.Pool({
    connectionString: DATABASE_URL,
    max: Number(process.env.DATABASE_POOL_MAX ?? 5),
    ssl: local || process.env.DATABASE_SSL === 'disable' ? undefined : { rejectUnauthorized: false },
    connectionTimeoutMillis: 10_000,
  });
  return pool;
}

const PG_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS resumepilot_users (
  id text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  password_hash text NOT NULL,
  avatar text,
  created_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS resumepilot_resumes (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  title text NOT NULL,
  target_job text NOT NULL DEFAULT '',
  template text NOT NULL DEFAULT 'classic',
  accent text NOT NULL DEFAULT '#0E9F8E',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS resumepilot_resumes_user_idx ON resumepilot_resumes (user_id);
CREATE TABLE IF NOT EXISTS resumepilot_ai_settings (
  user_id text PRIMARY KEY,
  base_url text NOT NULL,
  model text NOT NULL,
  api_key text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS resumepilot_applications (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  company text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  salary text NOT NULL DEFAULT '',
  stage text NOT NULL DEFAULT 'wishlist',
  applied_at text NOT NULL DEFAULT '',
  deadline text NOT NULL DEFAULT '',
  jd text NOT NULL DEFAULT '',
  resume_id text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS resumepilot_applications_user_idx ON resumepilot_applications (user_id);
CREATE TABLE IF NOT EXISTS resumepilot_cover_letters (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  title text NOT NULL DEFAULT '',
  company text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS resumepilot_cover_letters_user_idx ON resumepilot_cover_letters (user_id);
`;

const APPLICATION_STAGES: readonly ApplicationStage[] = [
  'wishlist',
  'applied',
  'screening',
  'interview',
  'offer',
  'closed',
];

function toApplicationStage(value: unknown): ApplicationStage {
  return typeof value === 'string' && (APPLICATION_STAGES as readonly string[]).includes(value)
    ? (value as ApplicationStage)
    : 'wishlist';
}

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function toIsoOrNull(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return toIso(value);
}

async function ensurePgSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const p = await getPool();
      const conn = await p.connect();
      try {
        await conn.query(PG_SCHEMA_SQL);
      } finally {
        conn.release();
      }
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
}

async function loadPg(): Promise<DbShape> {
  const p = await getPool();
  await ensurePgSchema();
  const [users, resumes, settings, applications, letters] = await Promise.all([
    p.query('SELECT * FROM resumepilot_users ORDER BY created_at ASC'),
    p.query('SELECT * FROM resumepilot_resumes ORDER BY created_at ASC'),
    p.query('SELECT * FROM resumepilot_ai_settings ORDER BY updated_at ASC'),
    p.query('SELECT * FROM resumepilot_applications ORDER BY created_at ASC'),
    p.query('SELECT * FROM resumepilot_cover_letters ORDER BY created_at ASC'),
  ]);

  return {
    users: users.rows.map(
      (row): UserRecord => ({
        id: String(row.id),
        email: String(row.email),
        name: String(row.name),
        passwordHash: String(row.password_hash),
        ...(row.avatar ? { avatar: String(row.avatar) } : {}),
        createdAt: toIso(row.created_at),
      }),
    ),
    resumes: resumes.rows.map(
      (row): Resume => ({
        id: String(row.id),
        userId: String(row.user_id),
        title: String(row.title),
        targetJob: String(row.target_job ?? ''),
        template: normalizeTemplate(row.template),
        accent: String(row.accent ?? '#0E9F8E'),
        data: row.data,
        deletedAt: toIsoOrNull(row.deleted_at),
        createdAt: toIso(row.created_at),
        updatedAt: toIso(row.updated_at),
      }),
    ),
    aiSettings: settings.rows.map(
      (row): AiSettingsRecord => ({
        userId: String(row.user_id),
        baseUrl: String(row.base_url),
        model: String(row.model),
        apiKey: String(row.api_key ?? ''),
        updatedAt: toIso(row.updated_at),
      }),
    ),
    applications: applications.rows.map(
      (row): ApplicationRecord => ({
        id: String(row.id),
        userId: String(row.user_id),
        company: String(row.company ?? ''),
        role: String(row.role ?? ''),
        city: String(row.city ?? ''),
        salary: String(row.salary ?? ''),
        stage: toApplicationStage(row.stage),
        appliedAt: String(row.applied_at ?? ''),
        deadline: String(row.deadline ?? ''),
        jd: String(row.jd ?? ''),
        resumeId: String(row.resume_id ?? ''),
        notes: String(row.notes ?? ''),
        createdAt: toIso(row.created_at),
        updatedAt: toIso(row.updated_at),
      }),
    ),
    coverLetters: letters.rows.map(
      (row): CoverLetterRecord => ({
        id: String(row.id),
        userId: String(row.user_id),
        title: String(row.title ?? ''),
        company: String(row.company ?? ''),
        role: String(row.role ?? ''),
        content: String(row.content ?? ''),
        createdAt: toIso(row.created_at),
        updatedAt: toIso(row.updated_at),
      }),
    ),
  };
}

async function persistPg(db: DbShape): Promise<void> {
  const p = await getPool();
  await ensurePgSchema();
  const conn = await p.connect();
  try {
    await conn.query('BEGIN');
    await conn.query(
      'TRUNCATE TABLE resumepilot_users, resumepilot_resumes, resumepilot_ai_settings, resumepilot_applications, resumepilot_cover_letters',
    );
    for (const user of db.users) {
      await conn.query(
        `INSERT INTO resumepilot_users (id, email, name, password_hash, avatar, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [user.id, user.email, user.name, user.passwordHash, user.avatar ?? null, user.createdAt],
      );
    }
    for (const resume of db.resumes) {
      await conn.query(
        `INSERT INTO resumepilot_resumes
           (id, user_id, title, target_job, template, accent, data, deleted_at, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10)`,
        [
          resume.id,
          resume.userId,
          resume.title,
          resume.targetJob,
          resume.template,
          resume.accent,
          JSON.stringify(resume.data),
          resume.deletedAt ?? null,
          resume.createdAt,
          resume.updatedAt,
        ],
      );
    }
    for (const item of db.aiSettings) {
      await conn.query(
        `INSERT INTO resumepilot_ai_settings (user_id, base_url, model, api_key, updated_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [item.userId, item.baseUrl, item.model, item.apiKey, item.updatedAt],
      );
    }
    for (const item of db.applications) {
      await conn.query(
        `INSERT INTO resumepilot_applications
           (id, user_id, company, role, city, salary, stage, applied_at, deadline, jd, resume_id, notes, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [
          item.id,
          item.userId,
          item.company,
          item.role,
          item.city,
          item.salary,
          item.stage,
          item.appliedAt,
          item.deadline,
          item.jd,
          item.resumeId,
          item.notes,
          item.createdAt,
          item.updatedAt,
        ],
      );
    }
    for (const item of db.coverLetters) {
      await conn.query(
        `INSERT INTO resumepilot_cover_letters
           (id, user_id, title, company, role, content, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [item.id, item.userId, item.title, item.company, item.role, item.content, item.createdAt, item.updatedAt],
      );
    }
    await conn.query('COMMIT');
  } catch (error) {
    await conn.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    conn.release();
  }
}

/* ------------------------------------------------------------------ */
/* Supabase REST（service_role key，仅服务端使用）                       */
/* ------------------------------------------------------------------ */

async function supabaseRequest(pathname: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${pathname}`, {
    ...init,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Supabase 请求失败（${response.status}）：${detail.slice(0, 200)}`);
  }
  return response;
}

async function loadSupabaseRest(): Promise<DbShape> {
  const response = await supabaseRequest(
    `${SUPABASE_STATE_TABLE}?id=eq.default&select=data`,
  );
  const rows = (await response.json()) as Array<{ data?: Partial<DbShape> }>;
  const row = rows[0];
  if (!row?.data) return structuredClone(EMPTY_DB);
  return normalizeDbShape(row.data);
}

async function persistSupabaseRest(db: DbShape): Promise<void> {
  await supabaseRequest(`${SUPABASE_STATE_TABLE}?on_conflict=id`, {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ id: 'default', data: db, updated_at: new Date().toISOString() }),
  });
}

/* ------------------------------------------------------------------ */
/* 对外统一接口                                                         */
/* ------------------------------------------------------------------ */

async function loadExternal(): Promise<DbShape> {
  const remote =
    STORAGE_BACKEND === 'postgres' ? await loadPg() : await loadSupabaseRest();
  if (!isDbEmpty(remote)) return remote;

  // 首次接入 Supabase 且远端为空时，把本地 db.json 的数据迁移上去（可用 SUPABASE_IMPORT_LOCAL=false 关闭）
  if (IMPORT_LOCAL_ON_EMPTY) {
    const local = await readLocalDbFile();
    if (local && !isDbEmpty(local)) {
      await (STORAGE_BACKEND === 'postgres' ? persistPg(local) : persistSupabaseRest(local));
      console.log(`[db] 已将本地 JSON 数据迁移到 Supabase（${STORAGE_BACKEND}）`);
      return local;
    }
  }
  return remote;
}

export async function readDb(): Promise<DbShape> {
  if (STORAGE_BACKEND !== 'json') return loadExternal();
  return loadJson();
}

/**
 * 串行的「读-改-写」：同一时间只有一个写入者。
 * - JSON 模式：先写临时文件再 rename，避免进程中断把 db.json 写坏；
 * - Supabase 模式：每次读取远端最新状态，写入在事务/upsert 中完成。
 */
export function mutateDb<T>(mutator: (db: DbShape) => T | Promise<T>): Promise<T> {
  const run = async (): Promise<T> => {
    if (STORAGE_BACKEND === 'json') {
      const db = await loadJson();
      const result = await mutator(db);
      await persistJson(db);
      return result;
    }
    const db = await loadExternal();
    const result = await mutator(db);
    if (STORAGE_BACKEND === 'postgres') await persistPg(db);
    else await persistSupabaseRest(db);
    return result;
  };

  const next = writeChain.then(run, run);
  writeChain = next.catch(() => undefined);
  return next;
}

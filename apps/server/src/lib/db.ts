import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { DB_FILE } from '../config.js';
import type { DbShape } from '../types.js';

const EMPTY_DB: DbShape = { users: [], resumes: [], aiSettings: [], applications: [], coverLetters: [] };

let cache: DbShape | null = null;
let writeChain: Promise<unknown> = Promise.resolve();

async function persist(db: DbShape): Promise<void> {
  await mkdir(path.dirname(DB_FILE), { recursive: true });
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  await writeFile(tmpFile, `${JSON.stringify(db, null, 2)}\n`, 'utf8');
  await rename(tmpFile, DB_FILE);
}

async function load(): Promise<DbShape> {
  if (cache) return cache;
  try {
    const raw = await readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DbShape>;
    cache = {
      users: parsed.users ?? [],
      resumes: parsed.resumes ?? [],
      aiSettings: parsed.aiSettings ?? [],
      applications: parsed.applications ?? [],
      coverLetters: parsed.coverLetters ?? [],
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    cache = structuredClone(EMPTY_DB);
    await persist(cache);
  }
  return cache;
}

export async function readDb(): Promise<DbShape> {
  return load();
}

/**
 * 串行的「读-改-写」：同一时间只有一个写入者，
 * 先写临时文件再 rename，避免进程中断把 db.json 写坏。
 */
export function mutateDb<T>(mutator: (db: DbShape) => T | Promise<T>): Promise<T> {
  const run = async (): Promise<T> => {
    const db = await load();
    const result = await mutator(db);
    await persist(db);
    return result;
  };

  const next = writeChain.then(run, run);
  writeChain = next.catch(() => undefined);
  return next;
}

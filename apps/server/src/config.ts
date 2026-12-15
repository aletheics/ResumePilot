import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

/** src/ 或 dist/ 的上级目录 = apps/server */
const serverRoot = path.resolve(currentDir, '..');

export const PORT = Number(process.env.PORT ?? 4000);
export const DB_FILE = process.env.DB_FILE
  ? path.resolve(serverRoot, process.env.DB_FILE)
  : path.join(serverRoot, 'data', 'db.json');
export const JWT_SECRET = process.env.JWT_SECRET ?? 'resumepilot-dev-secret-change-in-production';
export const CORS_ORIGIN = (
  process.env.CORS_ORIGIN ??
  'http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174'
)
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

/** 开发环境下允许 localhost / 127.0.0.1 任意端口（Vite 发现端口被占用会自动顺延） */
export function isAllowedOrigin(origin: string): boolean {
  if (CORS_ORIGIN.includes('*') || CORS_ORIGIN.includes(origin)) return true;
  if (process.env.NODE_ENV !== 'production') {
    try {
      const { hostname } = new URL(origin);
      if (hostname === 'localhost' || hostname === '127.0.0.1') return true;
    } catch {
      return false;
    }
  }
  return false;
}

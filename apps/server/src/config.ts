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
/** 前端固定端口，与 apps/web/vite.config.ts 的 server.port 保持一致 */
export const FRONTEND_PORT = 5173;

export const CORS_ORIGIN = (process.env.CORS_ORIGIN ?? `http://localhost:${FRONTEND_PORT}`)
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

export function isAllowedOrigin(origin: string): boolean {
  return CORS_ORIGIN.includes('*') || CORS_ORIGIN.includes(origin);
}

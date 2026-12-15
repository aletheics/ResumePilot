import { existsSync } from 'node:fs';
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
/**
 * 前端构建产物目录：部署时后端产物与前端产物同级（<部署根>/index.js 与 <部署根>/web），
 * 本地执行 apps/server/dist 时前端产物在仓库的 apps/web/dist，故依次探测两个位置。
 * 都不存在则返回默认路径，index.ts 检测不到目录就会跳过静态托管，前端仍由 Vite 5173 提供。
 */
export const PUBLIC_DIR = process.env.PUBLIC_DIR
  ? path.resolve(serverRoot, process.env.PUBLIC_DIR)
  : ([path.join(currentDir, 'web'), path.join(serverRoot, 'web')].find((dir) => existsSync(dir)) ??
    path.join(serverRoot, 'web'));

export const CORS_ORIGIN = (process.env.CORS_ORIGIN ?? `http://localhost:${FRONTEND_PORT}`)
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

export function isAllowedOrigin(origin: string): boolean {
  return CORS_ORIGIN.includes('*') || CORS_ORIGIN.includes(origin);
}

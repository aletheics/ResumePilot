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
/**
 * 数据文件放在临时目录（/tmp、TEMP）时，容器重启或重新部署可能被清空。
 * 这里只给出提醒，不阻塞启动：演示环境接受，正式部署请用 DB_FILE 指到挂载卷。
 */
export const DB_FILE_IS_EPHEMERAL =
  /^(?:\/tmp|\/var\/tmp|[a-z]:\\users\\[^\\]+\\appdata\\local\\temp)(?:\\|\/)/i.test(DB_FILE);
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

/**
 * 平台共享 AI：部署方（比赛演示环境）在服务端配置一个模型，
 * 用户没有填自己的 Key 时回落到这里，保证评审打开就能看到真实的大模型效果。
 * Key 只在服务端使用，任何接口都不会把它返回给前端。
 * 三个变量都齐全才启用；缺一个就保持原来的「本地规则兜底」。
 */
export const SHARED_AI = {
  baseUrl: (process.env.SHARED_AI_BASE_URL ?? '').trim(),
  apiKey: (process.env.SHARED_AI_API_KEY ?? '').trim(),
  model: (process.env.SHARED_AI_MODEL ?? '').trim(),
};

export const SHARED_AI_ENABLED = Boolean(SHARED_AI.baseUrl && SHARED_AI.apiKey && SHARED_AI.model);

/** 每个账号每天可以用多少次共享 AI（按北京时间自然日重置），默认 20 次 */
export const SHARED_AI_DAILY_LIMIT = Math.max(
  1,
  Number(process.env.SHARED_AI_DAILY_LIMIT ?? 20) || 20,
);

export function isAllowedOrigin(origin: string): boolean {
  return CORS_ORIGIN.includes('*') || CORS_ORIGIN.includes(origin);
}

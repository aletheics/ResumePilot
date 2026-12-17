import { SHARED_AI, SHARED_AI_DAILY_LIMIT, SHARED_AI_ENABLED } from '../config.js';
import type { AiSettingsRecord } from '../types.js';

export type AiSource = 'user' | 'shared' | 'none';

export type AiProviderConfig = Pick<AiSettingsRecord, 'baseUrl' | 'model' | 'apiKey'>;

export interface ResolvedAi {
  /** 实际要调用的模型配置；为 null 表示没有可用的大模型，调用方应回落到本地规则 */
  settings: AiProviderConfig | null;
  /** user = 用户自己填的 Key；shared = 平台共享 Key；none = 都不可用 */
  source: AiSource;
  /** source 为 shared 时，今天还剩多少次 */
  remaining?: number;
  /** 每日额度上限，仅 shared 时有值 */
  limit?: number;
}

/**
 * 共享额度的按天计数。部署是单实例，进程内 Map 足够；
 * 重启后计数归零，宁可多给几次也不能让评审因为计数丢失而用不了。
 */
const usage = new Map<string, { day: string; count: number }>();

/** 北京时间自然日，格式 YYYY-MM-DD：每天 0 点（UTC+8）重置额度 */
function beijingDay(now = Date.now()): string {
  return new Date(now + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function usedToday(userId: string): number {
  const record = usage.get(userId);
  if (!record || record.day !== beijingDay()) return 0;
  return record.count;
}

/** 只读查询：给设置页显示「今日剩余次数」，不占额度 */
export function sharedQuota(userId: string): { remaining: number; limit: number } {
  return {
    remaining: Math.max(0, SHARED_AI_DAILY_LIMIT - usedToday(userId)),
    limit: SHARED_AI_DAILY_LIMIT,
  };
}

/**
 * 选择本次 AI 调用使用哪套配置。
 * 用户自己配置了 Key 时永远优先用自己的，不消耗平台额度。
 */
export function resolveAi(
  userId: string,
  userSettings: AiSettingsRecord | undefined,
): ResolvedAi {
  if (userSettings?.apiKey) {
    return { settings: userSettings, source: 'user' };
  }
  if (!SHARED_AI_ENABLED) {
    return { settings: null, source: 'none' };
  }
  const quota = sharedQuota(userId);
  return { settings: SHARED_AI, source: 'shared', ...quota };
}

/**
 * 真正发起共享模型调用前扣一次额度。
 * 返回 false 表示今天已经用完，调用方应回落到本地规则并提示用户。
 */
export function consumeSharedQuota(userId: string): boolean {
  const day = beijingDay();
  const record = usage.get(userId);
  const used = !record || record.day !== day ? 0 : record.count;
  if (used >= SHARED_AI_DAILY_LIMIT) return false;
  usage.set(userId, { day, count: used + 1 });
  return true;
}

/** 供健康检查 / 排障看到共享模型是否已启用（不暴露 Key） */
export function sharedAiStatus() {
  return {
    enabled: SHARED_AI_ENABLED,
    model: SHARED_AI_ENABLED ? SHARED_AI.model : '',
    dailyLimit: SHARED_AI_DAILY_LIMIT,
  };
}

/**
 * 轻量的固定窗口限流，用于登录 / 注册这类不该被刷的接口。
 * 单实例部署下进程内 Map 足够，过期条目顺手清理。
 */
const windows = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { ok: true } | { ok: false; retryAfterSeconds: number } {
  const now = Date.now();
  const record = windows.get(key);
  if (!record || record.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (record.count >= limit) {
    return { ok: false, retryAfterSeconds: Math.ceil((record.resetAt - now) / 1000) };
  }
  record.count += 1;
  return { ok: true };
}

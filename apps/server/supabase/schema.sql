-- ResumePilot Supabase 数据库结构
-- 使用方式：在 Supabase Dashboard → SQL Editor 中执行本文件。
--
-- 两种接入方式：
-- 1. 推荐：配置 DATABASE_URL（Supabase 项目 Settings → Database → Connection string，URI 格式）。
--    后端启动时会自动建表，无需手动执行本文件。
-- 2. 只配置 SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY 时：后端使用 REST API 读写下面的
--    resumepilot_state 单表（jsonb 存储全量状态），此时需要先手动执行本文件创建该表。

-- ========== 方式一：Postgres 关系表（DATABASE_URL） ==========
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

-- ========== 方式二：REST 单表状态（SUPABASE_URL + SERVICE_ROLE_KEY） ==========
CREATE TABLE IF NOT EXISTS resumepilot_state (
  id text PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 安全：后端使用 service_role key（可绕过 RLS），请勿在浏览器端暴露该 key。
-- 开启 RLS 且不添加任何公开策略，防止 anon key 读写这些表。
ALTER TABLE resumepilot_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE resumepilot_resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE resumepilot_ai_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE resumepilot_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE resumepilot_cover_letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE resumepilot_state ENABLE ROW LEVEL SECURITY;

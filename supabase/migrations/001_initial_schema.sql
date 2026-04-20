-- ============================================================
-- MindEase — Initial Schema Migration
-- Run this in the Supabase SQL Editor or via supabase db push
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 1. TABLES
-- ============================================================

-- Anonymous user profiles
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alias TEXT NOT NULL,
  language TEXT DEFAULT 'en',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Journal entries with 5-axis NLP scores
CREATE TABLE journal_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  text TEXT,
  voice_url TEXT,
  score_valence FLOAT,
  score_arousal FLOAT,
  score_coping FLOAT,
  score_social FLOAT,
  score_risk FLOAT,
  drift_flag_level INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- EMA rolling baselines per user
CREATE TABLE user_baselines (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  ema_valence FLOAT DEFAULT 0.0,
  ema_arousal FLOAT DEFAULT 0.5,
  ema_coping FLOAT DEFAULT 0.5,
  ema_social FLOAT DEFAULT 0.5,
  ema_risk FLOAT DEFAULT 0.0,
  entry_count INT DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Drift flag events
CREATE TABLE drift_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  level INT NOT NULL,
  triggered_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- Emotional vocabulary frequency tracking
CREATE TABLE word_freq (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  cluster TEXT NOT NULL,
  count INT DEFAULT 1,
  last_seen TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, word)
);

-- Weekly insight cards
CREATE TABLE weekly_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  dominant_cluster TEXT,
  top_words JSONB,
  cluster_percentages JSONB,
  insight_copy TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- CBT exercise sessions
CREATE TABLE cbt_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  exercise_type TEXT,
  messages JSONB,
  mood_before INT,
  mood_after INT,
  dominant_cluster_context TEXT,
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);


-- ============================================================
-- 2. INDEXES
-- ============================================================

-- Journal entries — most queries filter by user + order by date
CREATE INDEX idx_journal_entries_user_date
  ON journal_entries(user_id, created_at DESC);

-- Drift flags — look up active flags per user
CREATE INDEX idx_drift_flags_user_date
  ON drift_flags(user_id, triggered_at DESC);

-- Word freq — look up user's vocabulary
CREATE INDEX idx_word_freq_user
  ON word_freq(user_id);

-- Weekly insights — look up user's insights by week
CREATE INDEX idx_weekly_insights_user_week
  ON weekly_insights(user_id, week_start DESC);

-- CBT sessions — user's session history
CREATE INDEX idx_cbt_sessions_user_date
  ON cbt_sessions(user_id, created_at DESC);


-- ============================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_baselines ENABLE ROW LEVEL SECURITY;
ALTER TABLE drift_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE word_freq ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_sessions ENABLE ROW LEVEL SECURITY;

-- Users: can only read/update own row
CREATE POLICY "users_select_own" ON users
  FOR SELECT USING (id = auth.uid());

CREATE POLICY "users_insert_own" ON users
  FOR INSERT WITH CHECK (id = auth.uid());

CREATE POLICY "users_update_own" ON users
  FOR UPDATE USING (id = auth.uid());

-- Journal entries: user can CRUD own entries
CREATE POLICY "journal_select_own" ON journal_entries
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "journal_insert_own" ON journal_entries
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "journal_update_own" ON journal_entries
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "journal_delete_own" ON journal_entries
  FOR DELETE USING (user_id = auth.uid());

-- User baselines: read own only (writes happen via Edge Function with service role)
CREATE POLICY "baselines_select_own" ON user_baselines
  FOR SELECT USING (user_id = auth.uid());

-- Drift flags: read own only
CREATE POLICY "drift_flags_select_own" ON drift_flags
  FOR SELECT USING (user_id = auth.uid());

-- Word freq: read own only
CREATE POLICY "word_freq_select_own" ON word_freq
  FOR SELECT USING (user_id = auth.uid());

-- Weekly insights: read and update own
CREATE POLICY "insights_select_own" ON weekly_insights
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "insights_update_own" ON weekly_insights
  FOR UPDATE USING (user_id = auth.uid());

-- CBT sessions: user can CRUD own sessions
CREATE POLICY "cbt_select_own" ON cbt_sessions
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "cbt_insert_own" ON cbt_sessions
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "cbt_update_own" ON cbt_sessions
  FOR UPDATE USING (user_id = auth.uid());


-- ============================================================
-- 4. pg_cron STUB — Weekly drift computation
-- ============================================================
-- Uncomment and configure after enabling pg_cron in Supabase dashboard.
-- This runs every Sunday at 02:00 UTC.
--
-- SELECT cron.schedule(
--   'weekly-drift-computation',
--   '0 2 * * 0',
--   $$
--     -- For each user with >= 3 entries in the last 3 days:
--     -- 1. Compute avg of last 3 days' scores
--     -- 2. Compare against EMA baselines
--     -- 3. Insert drift_flags if thresholds exceeded
--     -- 4. Generate weekly_insights row
--     -- (Implemented in a Supabase Edge Function called via pg_net)
--     SELECT net.http_post(
--       url := current_setting('app.settings.supabase_url') || '/functions/v1/weekly-drift',
--       headers := jsonb_build_object(
--         'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key'),
--         'Content-Type', 'application/json'
--       ),
--       body := '{}'::jsonb
--     );
--   $$
-- );

-- ============================================================
-- MindEase — Engine support migration
-- ============================================================

-- Weekly insight upsert key
ALTER TABLE weekly_insights
ADD CONSTRAINT weekly_insights_user_week_unique UNIQUE (user_id, week_start);

-- Allow client-side word frequency writes (owned user rows only)
CREATE POLICY "word_freq_insert_own" ON word_freq
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "word_freq_update_own" ON word_freq
  FOR UPDATE USING (user_id = auth.uid());

-- Allow deleting own CBT sessions
CREATE POLICY "cbt_delete_own" ON cbt_sessions
  FOR DELETE USING (user_id = auth.uid());

-- Weekly drift cron entry (example; enable after pg_cron setup)
-- SELECT cron.schedule(
--   'mindease-weekly-drift',
--   '0 2 * * 0',
--   $$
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

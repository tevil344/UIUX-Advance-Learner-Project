import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

serve(async () => {
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const now = new Date();
    const threeDaysAgo = new Date(now.getTime() - THREE_DAYS_MS).toISOString();

    const { data: baselines, error: baselineError } = await supabase
      .from("user_baselines")
      .select("user_id, ema_valence, ema_coping, ema_risk");

    if (baselineError) {
      throw baselineError;
    }

    let processed = 0;
    for (const baseline of baselines ?? []) {
      try {
        const { data: recentEntries, error: recentError } = await supabase
          .from("journal_entries")
          .select("score_valence, score_coping")
          .eq("user_id", baseline.user_id)
          .gte("created_at", threeDaysAgo);

        if (recentError || !recentEntries || recentEntries.length === 0) {
          continue;
        }

        const avgValence =
          recentEntries.reduce((sum, row) => sum + (row.score_valence ?? 0), 0) /
          recentEntries.length;
        const avgCoping =
          recentEntries.reduce((sum, row) => sum + (row.score_coping ?? 0), 0) /
          recentEntries.length;

        const valenceDrift = avgValence - (baseline.ema_valence ?? 0);
        const copingDrift = avgCoping - (baseline.ema_coping ?? 0);

        let level = 0;
        if (valenceDrift < -0.4 || (baseline.ema_risk ?? 0) > 0.6) level = 3;
        else if (valenceDrift < -0.25) level = 2;
        else if (valenceDrift < -0.15 || copingDrift < -0.12) level = 1;

        if (level > 0) {
          const { data: activeFlag, error: activeFlagError } = await supabase
            .from("drift_flags")
            .select("id")
            .eq("user_id", baseline.user_id)
            .is("resolved_at", null)
            .order("triggered_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (activeFlagError) {
            throw activeFlagError;
          }

          if (!activeFlag?.id) {
            const { error: driftInsertError } = await supabase.from("drift_flags").insert({
              user_id: baseline.user_id,
              level,
            });

            if (driftInsertError) {
              throw driftInsertError;
            }
          }
        }

        const weekStart = getWeekStartDate(now);
        const { data: wordData, error: wordError } = await supabase
          .from("word_freq")
          .select("word, count, cluster, last_seen")
          .eq("user_id", baseline.user_id)
          .gte("last_seen", new Date(now.getTime() - ONE_WEEK_MS).toISOString());

        if (wordError) {
          throw wordError;
        }

        if (wordData && wordData.length > 0) {
          const totalWords =
            wordData.reduce((sum, row) => sum + (row.count ?? 0), 0) || 1;
          const clusterCounts = wordData.reduce<Record<string, number>>((acc, row) => {
            const key = row.cluster ?? "unknown";
            acc[key] = (acc[key] ?? 0) + (row.count ?? 0);
            return acc;
          }, {});

          const dominantCluster =
            Object.entries(clusterCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
          const topWords = wordData
            .sort((a, b) => (b.count ?? 0) - (a.count ?? 0))
            .slice(0, 5)
            .map((row) => ({ word: row.word, count: row.count ?? 0 }));
          const clusterPercentages = Object.fromEntries(
            Object.entries(clusterCounts).map(([k, count]) => [k, (count / totalWords) * 100])
          );

          const copy = `This week, your most-used words were: ${topWords
            .map((w) => `${w.word} (${w.count})`)
            .join(", ")}. Your emotional writing was dominated by ${dominantCluster} language - ${Math.round(
            clusterPercentages[dominantCluster ?? ""] ?? 0
          )}% of your entries.`;

          const { error: insightUpsertError } = await supabase
            .from("weekly_insights")
            .upsert(
              {
                user_id: baseline.user_id,
                week_start: weekStart,
                dominant_cluster: dominantCluster,
                top_words: topWords,
                cluster_percentages: clusterPercentages,
                insight_copy: copy,
              },
              {
                onConflict: "user_id,week_start",
              }
            );

          if (insightUpsertError) {
            throw insightUpsertError;
          }
        }

        processed += 1;
      } catch {
        continue;
      }
    }

    return new Response(
      JSON.stringify({ ok: true, processed }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});

function getWeekStartDate(date: Date): string {
  const current = new Date(date);
  const day = current.getUTCDay();
  const diff = current.getUTCDate() - day;
  current.setUTCDate(diff);
  current.setUTCHours(0, 0, 0, 0);
  return current.toISOString().slice(0, 10);
}

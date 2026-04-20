import { isMockSupabase, supabase } from "@/lib/supabase";
import { CBT_EXERCISES, WORD_TO_CLUSTER, type CbtExerciseType, type EmotionalCluster } from "@/lib/constants";
import { logger } from "@/lib/logger";

const INVOKE_TIMEOUT_MS = 7000;
const MAX_INVOKE_RETRIES = 1;
type FunctionInvokeBody =
  | string
  | Record<string, unknown>
  | FormData
  | File
  | Blob
  | ArrayBuffer
  | ReadableStream<Uint8Array>
  | undefined;

export interface HomeDashboardData {
  todayMood: number | null;
  streak: number;
  driftLevel: number;
  hasUnreadInsight: boolean;
  unreadInsightId: string | null;
}

export interface WeeklyInsightData {
  id: string;
  week_start: string;
  dominant_cluster: string | null;
  top_words: Array<{ word: string; count: number }>;
  cluster_percentages: Record<string, number>;
  insight_copy: string | null;
  is_read: boolean;
}

export interface JournalEntryData {
  id: string;
  text: string | null;
  voice_url: string | null;
  score_valence: number | null;
  score_arousal: number | null;
  score_coping: number | null;
  score_social: number | null;
  score_risk: number | null;
  drift_flag_level: number;
  created_at: string;
}

export interface CbtSessionData {
  id: string;
  exercise_type: CbtExerciseType;
  mood_before: number | null;
  mood_after: number | null;
  completed: boolean;
  dominant_cluster_context: string | null;
  created_at: string;
}

export interface CbtCompanionRequest {
  message: string;
  exerciseType: CbtExerciseType;
  moodScore: number;
  userLanguage: string;
  trend?: "improving" | "stable" | "dipping";
  driftLevel?: number;
  dominantCluster?: string | null;
  topWords?: string[];
  lastExercise?: CbtExerciseType | null;
  daysAgo?: number;
  recentMessages?: Array<{ role: "user" | "assistant"; content: string }>;
}

const RISK_SIGNAL_PATTERN =
  /(kill myself|suicid|self\s*harm|want to die|end my life|hurt myself|not worth living)/i;

const mockCreatedAt = new Date().toISOString();

const mockInsight: WeeklyInsightData = {
  id: "demo-insight",
  week_start: mockCreatedAt.split("T")[0],
  dominant_cluster: "overwhelm",
  top_words: [
    { word: "stuck", count: 4 },
    { word: "tired", count: 3 },
    { word: "better", count: 2 },
    { word: "calm", count: 2 },
    { word: "worried", count: 1 },
  ],
  cluster_percentages: {
    overwhelm: 45,
    fear: 20,
    positive_anchor: 20,
    isolation: 10,
    grief: 5,
  },
  insight_copy:
    "This week, your writing had more overwhelm language than usual. Words like 'stuck' appeared often, while 'better' and 'calm' also showed up as small positive anchors.",
  is_read: false,
};

function mockTimeline() {
  return Array.from({ length: 14 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (13 - index));
    const mood = Math.max(3, Math.min(8, 5 + Math.round(Math.sin(index / 2) * 2)));
    return {
      id: `demo-entry-${index + 1}`,
      created_at: date.toISOString(),
      mood,
      drift_flag_level: index > 9 ? 1 : 0,
    };
  });
}

function clampMood(value: number): number {
  return Math.max(1, Math.min(10, Math.round(value)));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error(`Request timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}

async function invokeFunctionWithRetry<T>(
  functionName: string,
  body: FunctionInvokeBody
): Promise<T | null> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_INVOKE_RETRIES; attempt += 1) {
    try {
      const result = await withTimeout(
        supabase.functions.invoke(functionName, { body }),
        INVOKE_TIMEOUT_MS
      );

      if (result.error) {
        throw result.error;
      }

      return (result.data ?? null) as T | null;
    } catch (error) {
      lastError = error;

      if (attempt < MAX_INVOKE_RETRIES) {
        await sleep(200 * (attempt + 1));
      }
    }
  }

  logger.warn(`Function invoke failed: ${functionName}`, lastError);
  return null;
}

export function valenceToMood(valence: number | null): number | null {
  if (valence === null || Number.isNaN(valence)) return null;
  return clampMood((valence + 1) * 4.5 + 1);
}

export async function fetchHomeDashboardData(
  userId: string
): Promise<HomeDashboardData> {
  if (isMockSupabase) {
    return {
      todayMood: 6,
      streak: 4,
      driftLevel: 1,
      hasUnreadInsight: true,
      unreadInsightId: mockInsight.id,
    };
  }

  const [latestEntryRes, entriesRes, driftRes, insightRes] = await Promise.all([
    supabase
      .from("journal_entries")
      .select("score_valence")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("journal_entries")
      .select("created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("drift_flags")
      .select("level, resolved_at")
      .eq("user_id", userId)
      .is("resolved_at", null)
      .order("triggered_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("weekly_insights")
      .select("id")
      .eq("user_id", userId)
      .eq("is_read", false)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (latestEntryRes.error) throw latestEntryRes.error;
  if (entriesRes.error) throw entriesRes.error;
  if (driftRes.error) throw driftRes.error;
  if (insightRes.error) throw insightRes.error;

  const uniqueDays = new Set(
    (entriesRes.data ?? []).map((entry) =>
      new Date(entry.created_at).toISOString().split("T")[0]
    )
  );

  let streak = 0;
  const cursor = new Date();
  while (true) {
    const day = cursor.toISOString().split("T")[0];
    if (!uniqueDays.has(day)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    todayMood: valenceToMood(latestEntryRes.data?.score_valence ?? null),
    streak,
    driftLevel: driftRes.data?.level ?? 0,
    hasUnreadInsight: Boolean(insightRes.data?.id),
    unreadInsightId: insightRes.data?.id ?? null,
  };
}

export async function submitJournalEntry(params: {
  userId: string;
  text: string;
  mood: number;
  voiceUrl?: string | null;
}): Promise<void> {
  if (isMockSupabase) {
    await new Promise((resolve) => setTimeout(resolve, 450));
    return;
  }

  const defaultScores = {
    valence: (params.mood - 5.5) / 4.5,
    arousal: 0.5,
    coping: 0.5,
    social: 0.5,
    risk: 0.05,
  };
  let scores = defaultScores;
  const trimmedText = params.text.trim();

  if (trimmedText) {
    const scoreResult = await invokeFunctionWithRetry<{ scores?: typeof defaultScores }>(
      "score-entry",
      { text: trimmedText }
    );
    const functionScores = scoreResult?.scores;

    if (
      functionScores &&
      typeof functionScores.valence === "number" &&
      typeof functionScores.arousal === "number" &&
      typeof functionScores.coping === "number" &&
      typeof functionScores.social === "number" &&
      typeof functionScores.risk === "number"
    ) {
      scores = functionScores;
    }
  }

  const { error: insertError } = await supabase.from("journal_entries").insert({
    user_id: params.userId,
    text: trimmedText || null,
    voice_url: params.voiceUrl ?? null,
    score_valence: scores.valence,
    score_arousal: scores.arousal,
    score_coping: scores.coping,
    score_social: scores.social,
    score_risk: scores.risk,
  });

  if (insertError) throw insertError;

  const topWords = getTopEmotionalWords(trimmedText);
  if (topWords.length > 0) {
    const topWordList = topWords.map((wordData) => wordData.word);
    const { data: existingWords, error: fetchWordError } = await supabase
      .from("word_freq")
      .select("word, count")
      .eq("user_id", params.userId)
      .in("word", topWordList);

    if (fetchWordError) throw fetchWordError;

    const existingMap = new Map<string, number>(
      (existingWords ?? []).map((row) => [row.word, row.count ?? 0])
    );

    const nowIso = new Date().toISOString();
    const upsertRows = topWords.map((wordData) => ({
      user_id: params.userId,
      word: wordData.word,
      cluster: wordData.cluster,
      count: (existingMap.get(wordData.word) ?? 0) + wordData.count,
      last_seen: nowIso,
    }));

    const { error: upsertWordError } = await supabase.from("word_freq").upsert(
      upsertRows,
      { onConflict: "user_id,word" }
    );

    if (upsertWordError) throw upsertWordError;
  }

  await invokeFunctionWithRetry("update-baseline", {
    user_id: params.userId,
    scores,
  });
}

function tokenizeText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean);
}

export function getTopEmotionalWords(text: string): Array<{
  word: string;
  count: number;
  cluster: EmotionalCluster;
}> {
  const counts = new Map<
    string,
    { count: number; cluster: EmotionalCluster }
  >();

  for (const token of tokenizeText(text)) {
    const cluster = WORD_TO_CLUSTER[token];
    if (!cluster) continue;
    const current = counts.get(token);
    if (current) {
      current.count += 1;
    } else {
      counts.set(token, { count: 1, cluster });
    }
  }

  return Array.from(counts.entries())
    .map(([word, value]) => ({ word, count: value.count, cluster: value.cluster }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

export async function fetchLatestInsight(
  userId: string
): Promise<WeeklyInsightData | null> {
  if (isMockSupabase) {
    return mockInsight;
  }

  const { data, error } = await supabase
    .from("weekly_insights")
    .select(
      "id, week_start, dominant_cluster, top_words, cluster_percentages, insight_copy, is_read"
    )
    .eq("user_id", userId)
    .order("week_start", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    id: data.id,
    week_start: data.week_start,
    dominant_cluster: data.dominant_cluster,
    top_words: Array.isArray(data.top_words) ? data.top_words : [],
    cluster_percentages:
      data.cluster_percentages && typeof data.cluster_percentages === "object"
        ? (data.cluster_percentages as Record<string, number>)
        : {},
    insight_copy: data.insight_copy,
    is_read: data.is_read,
  };
}

export async function markInsightRead(insightId: string): Promise<void> {
  if (isMockSupabase) {
    await new Promise((resolve) => setTimeout(resolve, 150));
    return;
  }

  const { error } = await supabase
    .from("weekly_insights")
    .update({ is_read: true })
    .eq("id", insightId);

  if (error) throw error;
}

export async function fetchMoodTimeline(userId: string): Promise<
  Array<{
    id: string;
    created_at: string;
    mood: number | null;
    drift_flag_level: number;
  }>
> {
  if (isMockSupabase) {
    return mockTimeline();
  }

  const { data, error } = await supabase
    .from("journal_entries")
    .select("id, created_at, score_valence, drift_flag_level")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(30);

  if (error) throw error;

  return (data ?? []).map((entry) => ({
    id: entry.id,
    created_at: entry.created_at,
    mood: valenceToMood(entry.score_valence),
    drift_flag_level: entry.drift_flag_level ?? 0,
  }));
}

export async function fetchJournalEntry(
  userId: string,
  entryId: string
): Promise<JournalEntryData | null> {
  if (isMockSupabase) {
    return {
      id: entryId,
      text: "I felt stuck in the morning, but the evening felt a little calmer after I stepped away for a few minutes.",
      voice_url: null,
      score_valence: 0.08,
      score_arousal: 0.44,
      score_coping: 0.58,
      score_social: 0.36,
      score_risk: 0.04,
      drift_flag_level: 1,
      created_at: mockCreatedAt,
    };
  }

  const { data, error } = await supabase
    .from("journal_entries")
    .select(
      "id, text, voice_url, score_valence, score_arousal, score_coping, score_social, score_risk, drift_flag_level, created_at"
    )
    .eq("user_id", userId)
    .eq("id", entryId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function fetchCbtSessions(userId: string): Promise<CbtSessionData[]> {
  if (isMockSupabase) {
    return [
      {
        id: "demo-cbt-1",
        exercise_type: "thought_record",
        mood_before: 4,
        mood_after: 5,
        completed: true,
        dominant_cluster_context: "overwhelm",
        created_at: mockCreatedAt,
      },
    ];
  }

  const { data, error } = await supabase
    .from("cbt_sessions")
    .select("id, exercise_type, mood_before, mood_after, completed, dominant_cluster_context, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) throw error;
  return (data ?? []) as CbtSessionData[];
}

export async function saveCbtSession(params: {
  userId: string;
  exerciseType: CbtExerciseType;
  moodBefore: number;
  moodAfter: number;
  dominantClusterContext?: string | null;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
}): Promise<void> {
  if (isMockSupabase) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return;
  }

  const { error } = await supabase.from("cbt_sessions").insert({
    user_id: params.userId,
    exercise_type: params.exerciseType,
    messages: params.messages,
    mood_before: params.moodBefore,
    mood_after: params.moodAfter,
    dominant_cluster_context: params.dominantClusterContext ?? null,
    completed: true,
  });

  if (error) throw error;
}

export async function requestCbtCompanionReply(
  request: CbtCompanionRequest
): Promise<string> {
  const localFallbackReply = buildHumanFallbackReply(request);

  if (isMockSupabase) {
    await new Promise((resolve) => setTimeout(resolve, 450));
    return localFallbackReply;
  }

  const payload = {
    message: request.message.trim(),
    exercise_type: request.exerciseType,
    mood_score: request.moodScore,
    user_language: request.userLanguage,
    trend: request.trend ?? "stable",
    drift_level: request.driftLevel ?? 0,
    dominant_cluster: request.dominantCluster ?? "none",
    top_words: request.topWords ?? [],
    last_exercise: request.lastExercise ?? "none",
    days_ago: request.daysAgo ?? 0,
    messages: request.recentMessages ?? [],
  };

  const result = await invokeFunctionWithRetry<{ reply?: string; error?: string }>(
    "cbt-companion",
    payload
  );

  const reply = result?.reply;
  if (typeof reply === "string" && reply.trim()) {
    return reply.trim();
  }

  return localFallbackReply;
}

function buildHumanFallbackReply(request: CbtCompanionRequest): string {
  const message = request.message.trim();
  const lowered = message.toLowerCase();
  const userTurns = (request.recentMessages ?? []).filter((m) => m.role === "user").length;
  const topWordHint = request.topWords?.[0];
  const hasRiskSignal = RISK_SIGNAL_PATTERN.test(message);

  const validationLead = selectValidationLead(lowered);
  const clusterHint =
    request.dominantCluster && request.dominantCluster !== "none"
      ? ` Given your recent ${request.dominantCluster.replaceAll("_", " ")} pattern, let us keep this gentle and specific.`
      : "";
  const topWordLine = topWordHint
    ? ` I also notice the word "${topWordHint}" has been showing up for you.`
    : "";

  let body = "";

  if (request.exerciseType === "thought_record") {
    if (userTurns <= 1) {
      body =
        "Let us choose one automatic thought from this moment and write it as a short sentence, like: \"I always fail\" or \"I cannot handle this\". What is your exact thought right now?";
    } else if (/always|never|everyone|no one|ruined|disaster|hopeless/.test(lowered)) {
      body =
        "That thought sounds absolute, which usually means your mind is trying to protect you by predicting the worst. What is one piece of evidence that supports this thought, and one piece that does not fully support it?";
    } else {
      body =
        "You are doing the hard part well. Next step: rate how strongly you believe this thought (0-100), then test it with two columns: evidence for and evidence against. After that, we can build a more balanced version together.";
    }
  } else if (request.exerciseType === "cognitive_reframing") {
    body =
      "Let us name the pattern first: is this all-or-nothing, mind-reading, catastrophizing, or self-blame? Once you pick one, we will rewrite the thought into a fairer sentence that is realistic but less punishing.";
  } else if (request.exerciseType === "behavioural_activation") {
    body =
      "When energy is low, tiny actions matter most. Pick one action under 10 minutes that gives either relief or meaning. Examples: step outside for 5 minutes, drink water and stretch, or message one safe person. Which one feels most doable today?";
  } else {
    body =
      "Let us regulate your body first. Try one cycle now: inhale 4, hold 7, exhale 8. Drop your shoulders on the exhale. After 3 rounds, tell me your tension from 1-5 and what changed even slightly.";
  }

  const driftLine =
    (request.driftLevel ?? 0) >= 2
      ? " We can go slowly; small steps are enough today."
      : "";

  const safetyLine = hasRiskSignal
    ? " If you might act on these thoughts or feel unsafe, please contact iCall (9152987821) or Vandrevala Foundation (1860-2662-345) right now."
    : "";

  return `${validationLead}${clusterHint}${topWordLine} ${body}${driftLine}${safetyLine}`.trim();
}

function selectValidationLead(loweredMessage: string): string {
  if (/(afraid|scared|anxious|panic|worried)/.test(loweredMessage)) {
    return "That sounds really anxiety-heavy, and it makes sense your mind is on high alert.";
  }

  if (/(tired|exhausted|drained|burnout|overwhelmed)/.test(loweredMessage)) {
    return "This sounds exhausting, and carrying it alone can feel like too much.";
  }

  if (/(guilt|shame|my fault|failure|worthless|stupid)/.test(loweredMessage)) {
    return "I hear a lot of self-pressure in this, and that can hurt deeply.";
  }

  if (/(alone|lonely|isolated|ignored|abandoned)/.test(loweredMessage)) {
    return "Feeling alone in this can make everything heavier.";
  }

  return "Thank you for sharing this so honestly. I am here with you.";
}

export async function exportUserData(userId: string): Promise<Record<string, unknown>> {
  if (isMockSupabase) {
    return {
      users: [{ id: userId, alias: "DemoAlias", language: "en" }],
      journal_entries: await fetchMoodTimeline(userId),
      weekly_insights: [mockInsight],
      cbt_sessions: await fetchCbtSessions(userId),
    };
  }

  const [entries, insights, sessions] = await Promise.all([
    supabase.from("journal_entries").select("*").eq("user_id", userId),
    supabase.from("weekly_insights").select("*").eq("user_id", userId),
    supabase.from("cbt_sessions").select("*").eq("user_id", userId),
  ]);

  if (entries.error) throw entries.error;
  if (insights.error) throw insights.error;
  if (sessions.error) throw sessions.error;

  return {
    exported_at: new Date().toISOString(),
    journal_entries: entries.data ?? [],
    weekly_insights: insights.data ?? [],
    cbt_sessions: sessions.data ?? [],
  };
}

export async function deleteUserData(userId: string): Promise<void> {
  if (isMockSupabase) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return;
  }

  const deleteResults = await Promise.all([
    supabase.from("cbt_sessions").delete().eq("user_id", userId),
    supabase.from("weekly_insights").delete().eq("user_id", userId),
    supabase.from("word_freq").delete().eq("user_id", userId),
    supabase.from("drift_flags").delete().eq("user_id", userId),
    supabase.from("user_baselines").delete().eq("user_id", userId),
    supabase.from("journal_entries").delete().eq("user_id", userId),
  ]);

  const deleteError = deleteResults.find((result) => result.error)?.error;
  if (deleteError) throw deleteError;

  const { error } = await supabase.from("users").delete().eq("id", userId);
  if (error) throw error;
}

export function getExerciseTitleKey(exercise: CbtExerciseType): string {
  const titleKeys: Record<CbtExerciseType, string> = {
    thought_record: "cbt.thoughtRecord",
    cognitive_reframing: "cbt.cognitiveReframing",
    behavioural_activation: "cbt.behaviouralActivation",
    breathing_478: "cbt.breathing",
  };

  return titleKeys[exercise];
}

export function getExerciseOptions(): CbtExerciseType[] {
  return [...CBT_EXERCISES];
}

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = "gpt-4o-mini";
const MAX_HISTORY_MESSAGES = 8;
const RISK_PATTERN = /(kill myself|suicid|self\s*harm|want to die|end my life|hurt myself|not worth living)/i;

const EXERCISE_PROMPTS: Record<string, string> = {
  thought_record:
    "Guide identification of one automatic negative thought. Examine evidence for and against. Guide toward a balanced alternative via Socratic questions only. One thought per session.",
  cognitive_reframing:
    "Identify likely cognitive distortion gently and reframe using Socratic questioning only. Do not provide the reframe directly.",
  behavioural_activation:
    "Identify one small meaningful or pleasant activity being avoided. Keep the plan under 10 minutes and schedule it for this week.",
  breathing_478:
    "Guide three rounds of 4-7-8 breathing with gentle narration. Ask tension 1-5 before and after.",
};

function buildSystemPrompt(payload: Record<string, unknown>): string {
  const topWords = Array.isArray(payload.top_words)
    ? (payload.top_words as string[]).join(", ")
    : "none";
  const exercise = String(payload.exercise_type ?? "thought_record");
  const exerciseInstructions = EXERCISE_PROMPTS[exercise] ?? EXERCISE_PROMPTS.thought_record;

  return `You are MindEase, a warm and evidence-based CBT companion. You are not a therapist.

USER CONTEXT (derived signals only):
- Current mood score: ${payload.mood_score ?? 5}/10
- 7-day trend: ${payload.trend ?? "stable"}
- Drift level: ${payload.drift_level ?? 0}
- Dominant emotional cluster this week: ${payload.dominant_cluster ?? "none"}
- Top 3 words from weekly vocabulary: ${topWords}
- Last exercise completed: ${payload.last_exercise ?? "none"} (${payload.days_ago ?? 0} days ago)
- Current exercise: ${exercise}

BEHAVIOURAL GUIDELINES:
- If drift_level >= 2, use softer pacing and smaller steps.
- If dominant cluster is self_criticism, validate before questioning beliefs.
- If dominant cluster is isolation, gently suggest low-pressure connection.
- Ask one clear question at a time.
- Keep responses between 70 and 140 words.
- Reflect briefly, then guide the next step of the chosen exercise.
- End with one concrete action to try before tomorrow.
- If user expresses self-harm or suicidal ideation, include iCall (9152987821) and Vandrevala Foundation (1860-2662-345), while staying supportive.

LANGUAGE: Respond in ${payload.user_language ?? "en"}.
EXERCISE: ${exerciseInstructions}`;
}

function getFallbackReply(exercise: string): string {
  if (exercise === "breathing_478") {
    return "Let us do one calm round together: inhale for 4, hold for 7, exhale for 8. Notice your shoulders and jaw softening. After one round, tell me your tension from 1 to 5.";
  }

  if (exercise === "behavioural_activation") {
    return "Thank you for sharing this. Pick one activity that takes less than 10 minutes and feels meaningful, even if motivation is low. What is the smallest version you can do today?";
  }

  if (exercise === "cognitive_reframing") {
    return "That sounds heavy, and it makes sense this thought keeps looping. Which thinking pattern fits best right now: all-or-nothing, mind-reading, or catastrophizing? We can challenge it gently together.";
  }

  return "Thank you for opening up. What is one automatic thought from today that felt strongest? We can check the evidence for and against it step by step.";
}

function getFallbackReplyFromMessage(exercise: string, message: string): string {
  const lower = message.toLowerCase();
  const validationLead = /(afraid|scared|anxious|panic|worried)/.test(lower)
    ? "That sounds anxiety-heavy, and it makes sense you feel activated right now."
    : /(tired|exhausted|drained|overwhelmed)/.test(lower)
      ? "This sounds exhausting, and I am glad you shared it."
      : /(failure|worthless|stupid|guilt|shame|my fault)/.test(lower)
        ? "I hear how hard you are being on yourself right now."
        : "Thank you for sharing this honestly.";

  return `${validationLead} ${getFallbackReply(exercise)}`;
}

function safetyEscalationLine(): string {
  return "If you might act on these thoughts or feel unsafe, please contact iCall (9152987821) or Vandrevala Foundation (1860-2662-345) now.";
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders() });
  }

  try {
    const openAiApiKey = Deno.env.get("OPENAI_API_KEY");
    const payload = (await req.json()) as Record<string, unknown>;
    const message = String(payload.message ?? "").trim();
    if (!message) {
      return new Response(
        JSON.stringify({ error: "Missing message" }),
        { status: 400, headers: jsonHeaders() }
      );
    }

    const exercise = String(payload.exercise_type ?? "thought_record");
    if (!openAiApiKey) {
      return new Response(
        JSON.stringify({
          error: "Missing OPENAI_API_KEY",
          reply: getFallbackReplyFromMessage(exercise, message),
        }),
        { status: 200, headers: jsonHeaders() }
      );
    }

    const history = Array.isArray(payload.messages)
      ? (payload.messages as Array<{ role?: unknown; content?: unknown }>)
          .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
          .slice(-MAX_HISTORY_MESSAGES)
          .map((m) => ({ role: m.role as "user" | "assistant", content: String(m.content) }))
      : [];
    const hasRiskSignal = RISK_PATTERN.test(message) || history.some((m) => RISK_PATTERN.test(m.content));

    const response = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${openAiApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 500,
        messages: [
          { role: "system", content: buildSystemPrompt(payload) },
          ...history,
          { role: "user", content: message }
        ],
      }),
    });

    if (!response.ok) {
      const details = await response.text();
      return new Response(
        JSON.stringify({ error: "OpenAI request failed", details }),
        { status: 502, headers: jsonHeaders() }
      );
    }

    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content;
    const cleanReply =
      typeof reply === "string" && reply.trim()
        ? reply.trim()
        : getFallbackReplyFromMessage(exercise, message);

    return new Response(
      JSON.stringify({
        reply: hasRiskSignal ? `${cleanReply}\n\n${safetyEscalationLine()}` : cleanReply,
      }),
      { headers: jsonHeaders() }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: jsonHeaders() }
    );
  }
});

function jsonHeaders(): HeadersInit {
  return {
    ...corsHeaders(),
    "Content-Type": "application/json",
  };
}

function corsHeaders(): HeadersInit {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
  };
}

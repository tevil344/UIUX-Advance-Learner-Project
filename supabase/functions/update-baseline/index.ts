import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALPHA = 0.15;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders() });
  }

  try {
    const { user_id, scores } = await req.json();

    if (!user_id || !isValidScores(scores)) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid user_id/scores" }),
        { status: 400, headers: jsonHeaders() }
      );
    }

    const url = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: "Server not configured" }),
        { status: 500, headers: jsonHeaders() }
      );
    }

    const supabase = createClient(
      url,
      serviceRoleKey
    );

    const { data: baseline, error: baselineError } = await supabase
      .from("user_baselines")
      .select("*")
      .eq("user_id", user_id)
      .maybeSingle();

    if (baselineError) {
      throw baselineError;
    }

    if (!baseline) {
      // First entry — seed the baseline
      const { error: insertError } = await supabase.from("user_baselines").insert({
        user_id,
        ema_valence: scores.valence,
        ema_arousal: scores.arousal,
        ema_coping: scores.coping,
        ema_social: scores.social,
        ema_risk: scores.risk,
        entry_count: 1,
      });

      if (insertError) {
        throw insertError;
      }
    } else {
      // Update with EMA formula: new = α * current + (1 - α) * previous
      const { error: updateError } = await supabase
        .from("user_baselines")
        .update({
          ema_valence:
            ALPHA * scores.valence + (1 - ALPHA) * baseline.ema_valence,
          ema_arousal:
            ALPHA * scores.arousal + (1 - ALPHA) * baseline.ema_arousal,
          ema_coping:
            ALPHA * scores.coping + (1 - ALPHA) * baseline.ema_coping,
          ema_social:
            ALPHA * scores.social + (1 - ALPHA) * baseline.ema_social,
          ema_risk: ALPHA * scores.risk + (1 - ALPHA) * baseline.ema_risk,
          entry_count: baseline.entry_count + 1,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user_id);

      if (updateError) {
        throw updateError;
      }
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: jsonHeaders(),
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: jsonHeaders() }
    );
  }
});

function isValidScores(value: unknown): value is {
  valence: number;
  arousal: number;
  coping: number;
  social: number;
  risk: number;
} {
  if (!value || typeof value !== "object") return false;

  const candidate = value as Record<string, unknown>;
  return ["valence", "arousal", "coping", "social", "risk"].every(
    (key) => typeof candidate[key] === "number"
  );
}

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

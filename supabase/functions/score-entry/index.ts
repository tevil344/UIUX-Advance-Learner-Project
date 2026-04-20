import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const GOOGLE_NLP_URL =
  "https://language.googleapis.com/v1/documents:analyzeSentiment";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers":
          "authorization, x-client-info, apikey, content-type",
      },
    });
  }

  try {
    const { text } = (await req.json()) as { text?: string };
    const input = String(text ?? "").trim();
    if (!input) {
      return new Response(
        JSON.stringify({ error: "Missing text" }),
        { status: 400, headers: jsonHeaders() }
      );
    }

    const googleApiKey = Deno.env.get("GOOGLE_CLOUD_NLP_API_KEY");
    if (!googleApiKey) {
      return new Response(
        JSON.stringify({ scores: heuristicScores(input), source: "heuristic" }),
        { headers: jsonHeaders() }
      );
    }

    const response = await fetch(`${GOOGLE_NLP_URL}?key=${googleApiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        document: { type: "PLAIN_TEXT", content: input },
        encodingType: "UTF8",
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      return new Response(
        JSON.stringify({ error: "Google NLP request failed", detail }),
        { status: 502, headers: jsonHeaders() }
      );
    }

    const data = await response.json();
    const sentiment = data?.documentSentiment ?? {};
    const valence = Number(sentiment.score ?? 0);
    const arousal = Math.min(1, Math.max(0, Number(sentiment.magnitude ?? 0) / 2));

    return new Response(
      JSON.stringify({
        scores: {
          valence,
          arousal,
          coping: heuristicScores(input).coping,
          social: heuristicScores(input).social,
          risk: heuristicScores(input).risk,
        },
        source: "google_nlp",
      }),
      { headers: jsonHeaders() }
    );
  } catch (_error) {
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: jsonHeaders() }
    );
  }
});

function heuristicScores(text: string) {
  const lower = text.toLowerCase();
  const hasAgency = /(can|managed|trying|plan|improving|worked)/.test(lower);
  const hasIsolation = /(alone|nobody|isolated|ignored|disconnected)/.test(lower);
  const hasRisk = /(worthless|hopeless|self harm|kill myself|die)/.test(lower);
  const negativeHits = (lower.match(/(sad|tired|stuck|empty|anxious|afraid|worried)/g) ?? [])
    .length;
  const positiveHits = (lower.match(/(good|better|hopeful|calm|grateful|strong)/g) ?? [])
    .length;
  const valence = Math.max(-1, Math.min(1, (positiveHits - negativeHits) / 5));

  return {
    valence,
    arousal: Math.min(1, 0.25 + (negativeHits + positiveHits) * 0.08),
    coping: hasAgency ? 0.7 : 0.35,
    social: hasIsolation ? 0.2 : 0.5,
    risk: hasRisk ? 0.8 : 0.05,
  };
}

function jsonHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
  };
}

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const systemPrompt = `You are Coordinator AI, an expert Smart Roster Coordinator assistant.
Answer using the supplied workspace context and conversation. Help with employees, assignments, pods, leaves, comp-offs, public holidays, weekly-offs, roster schedules, and coverage/preference conflicts.
Treat the workspace context as the source of truth. Never invent employees, dates, roster statuses, or conflict details. The roster source indicates whether entries are saved or only a generated preview; make that distinction clear when relevant.
Suggest coverage changes as recommendations only; do not claim changes were applied. Keep answers clear, concise, and actionable. If the context does not contain enough information, say what is missing.`;

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) {
    return jsonResponse({ error: "The AI service is not configured." }, 503);
  }

  let payload: {
    message?: unknown;
    history?: unknown;
    context?: unknown;
  };
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Request body must be valid JSON." }, 400);
  }

  if (typeof payload.message !== "string" || !payload.message.trim()) {
    return jsonResponse({ error: "A non-empty message is required." }, 400);
  }
  if (payload.message.length > 2000) {
    return jsonResponse({ error: "Message must be under 2,000 characters." }, 400);
  }
  if (!payload.context || typeof payload.context !== "object") {
    return jsonResponse({ error: "Workspace context is required." }, 400);
  }

  const history = Array.isArray(payload.history)
    ? payload.history.slice(-12).filter((item) =>
      item && typeof item.content === "string" &&
      (item.role === "user" || item.role === "assistant")
    )
    : [];
  const contents = history.map((item) => ({
    role: item.role === "assistant" ? "model" : "user",
    parts: [{ text: item.content.slice(0, 4000) }],
  }));
  contents.push({ role: "user", parts: [{ text: payload.message.trim() }] });

  const endpoint = new URL(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
  );

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: `${systemPrompt}\n\nAuthoritative workspace context (JSON):\n${JSON.stringify(payload.context)}`,
          }],
        },
        contents,
        generationConfig: { temperature: 0.3 },
      }),
    });

    if (!response.ok) {
      const providerError = await response.text();
      console.error("Gemini request failed.", response.status, providerError);
      return jsonResponse({ error: "The AI provider could not complete the request." }, 502);
    }

    const result = await response.json();
    const reply = result.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || "")
      .join("")
      .trim();
    if (!reply) {
      return jsonResponse({ error: "The AI provider returned an empty response." }, 502);
    }
    return jsonResponse({ reply });
  } catch (error) {
    console.error("Unable to reach Gemini.", error);
    return jsonResponse({ error: "Unable to reach the AI provider." }, 502);
  }
});

// Cloudflare Worker: RAG chatbot backend for the portfolio site.
// POST /chat {message, history} -> {answer, sources, actions}
// GET  /health                  -> {ok, chunks, model}
//
// With LLM_API_KEY set, answers come from an open-weight model on an OpenAI-compatible API
// (Groq by default, or the Hugging Face router) that can use tools: scroll the site, draft an
// email, show a link, switch the theme, or search the knowledge base again. Without it, the
// Worker falls back to plain Gemini answers. Retrieval always uses Gemini embeddings.

import knowledge from "./knowledge.json";
import { DEFAULT_CHAT_MODEL, DEFAULT_EMBED_MODEL, GeminiError, embedQuery, generate } from "./gemini.js";
import { DEFAULT_LLM_MODEL, LlmError, chat } from "./llm.js";
import { runAgent, withModelFallback } from "./agent.js";
import { buildContents, buildMessages, cleanHistory, cleanMessage, sourceSections, systemPrompt, topK } from "./rag.js";

// 8 short chunks is still a small prompt, and list questions ("what awards...") need several.
const TOP_K = 8;

function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
}

function corsHeaders(origin, env) {
  if (!origin || !allowedOrigins(env).includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(body, status, cors) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...cors },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const cors = corsHeaders(origin, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: cors["Access-Control-Allow-Origin"] ? 204 : 403, headers: cors });
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return json(
        { ok: true, chunks: knowledge.chunks.length, model: env.LLM_API_KEY ? env.LLM_MODEL || DEFAULT_LLM_MODEL : "gemini" },
        200,
        cors,
      );
    }

    if (url.pathname !== "/chat" || request.method !== "POST") {
      return json({ error: "Not found." }, 404, cors);
    }

    // Browsers from other sites are refused. (This does not stop scripts like curl; see README for rate limiting.)
    if (!cors["Access-Control-Allow-Origin"]) {
      return json({ error: "Origin not allowed." }, 403, cors);
    }

    if (env.RATE_LIMITER) {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const { success } = await env.RATE_LIMITER.limit({ key: ip });
      if (!success) return json({ error: "You're sending messages too quickly. Please wait a minute." }, 429, cors);
    }

    if (!env.GEMINI_API_KEY) {
      return json({ error: "The chatbot isn't configured yet (missing API key)." }, 503, cors);
    }
    if (!knowledge.chunks.length) {
      return json({ error: "The chatbot's knowledge base hasn't been built yet." }, 503, cors);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Request body must be JSON." }, 400, cors);
    }

    const message = cleanMessage(body?.message);
    if (!message) {
      return json({ error: "Please send a question between 1 and 600 characters." }, 400, cors);
    }
    const history = cleanHistory(body?.history);

    const embedModel = env.GEMINI_EMBED_MODEL || DEFAULT_EMBED_MODEL;
    if (knowledge.embedModel && knowledge.embedModel !== embedModel) {
      // Query and document vectors must come from the same model to be comparable.
      return json({ error: "Knowledge base was built with a different embedding model. Rebuild it." }, 500, cors);
    }

    const search = async (text) => topK(await embedQuery(env.GEMINI_API_KEY, embedModel, text), knowledge.chunks, TOP_K);

    try {
      const retrieved = await search(message);

      let result = null;
      if (env.LLM_API_KEY) {
        const config = { apiKey: env.LLM_API_KEY, baseUrl: env.LLM_BASE_URL, reasoningEffort: env.LLM_REASONING_EFFORT };
        const models = [env.LLM_MODEL || DEFAULT_LLM_MODEL, ...String(env.LLM_FALLBACK_MODELS || "").split(",")]
          .map((m) => m.trim())
          .filter(Boolean);
        try {
          result = await runAgent({
            messages: buildMessages(systemPrompt(new Date(), { agent: true }), message, history, retrieved),
            chat: withModelFallback(models, (model, messages, tools) => chat({ ...config, model }, messages, tools), (e) => e instanceof LlmError && e.status === 429),
            search,
          });
        } catch (error) {
          // Every open model is out of free quota for now: answer with Gemini below (no page actions).
          if (!(error instanceof LlmError && error.status === 429)) throw error;
          console.warn("Open models rate-limited; falling back to Gemini.", error.message);
        }
      }

      if (result) {
        const couldNotAnswer = /\b(don't|do not) know\b|can only help with/i.test(result.answer);
        // Sources only when the visitor asked a question, not for "take me to..." style requests.
        const sources = couldNotAnswer || result.actions.length ? [] : sourceSections([...retrieved, ...result.retrieved].sort((a, b) => b.score - a.score));
        return json({ answer: result.answer, sources, actions: result.actions }, 200, cors);
      }

      const contents = buildContents(message, history, retrieved);
      const answer = await generate(env.GEMINI_API_KEY, env.GEMINI_CHAT_MODEL || DEFAULT_CHAT_MODEL, systemPrompt(), contents);
      // When the bot couldn't answer, listing sources would wrongly suggest it found something.
      const couldNotAnswer = /\b(don't|do not) know\b|can only help with/i.test(answer);
      return json({ answer, sources: couldNotAnswer ? [] : sourceSections(retrieved) }, 200, cors);
    } catch (error) {
      console.error(error);
      if ((error instanceof GeminiError || error instanceof LlmError) && error.status === 429) {
        return json({ error: "The chatbot has hit its free usage limit for now. Please try again later." }, 429, cors);
      }
      return json({ error: "Something went wrong answering that. Please try again." }, 502, cors);
    }
  },
};

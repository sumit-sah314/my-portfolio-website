// Minimal client for OpenAI-compatible chat completion APIs with tool calling.
// Works with Groq (https://api.groq.com/openai/v1) and the Hugging Face router
// (https://router.huggingface.co/v1): both serve open-weight models such as openai/gpt-oss-120b.

export const DEFAULT_LLM_BASE_URL = "https://api.groq.com/openai/v1";
export const DEFAULT_LLM_MODEL = "openai/gpt-oss-120b";

export class LlmError extends Error {
  /** @param {string} message @param {number} status */
  constructor(message, status) {
    super(message);
    this.name = "LlmError";
    this.status = status;
  }
}

/**
 * One chat completion request.
 * @param {{apiKey: string, baseUrl?: string, model?: string, reasoningEffort?: string}} config
 * @param {object[]} messages OpenAI-style messages
 * @param {object[]} [tools] OpenAI-style function tools
 * @returns {Promise<{content: string, toolCalls: {id: string, name: string, arguments: string}[]}>}
 */
export async function chat(config, messages, tools) {
  const baseUrl = (config.baseUrl || DEFAULT_LLM_BASE_URL).replace(/\/+$/, "");
  const body = {
    model: config.model || DEFAULT_LLM_MODEL,
    messages,
    temperature: 0.3,
    max_tokens: 900,
  };
  if (tools?.length) {
    body.tools = tools;
    body.tool_choice = "auto";
  }
  // gpt-oss thinks before answering; "low" keeps replies fast. Leave empty for models without it.
  if (config.reasoningEffort) body.reasoning_effort = config.reasoningEffort;

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}` },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    let detail = "";
    try {
      const data = await response.json();
      detail = data?.error?.message || (typeof data?.error === "string" ? data.error : "");
    } catch {
      // Not JSON; the status is enough.
    }
    throw new LlmError(`Chat completion failed (${response.status})${detail ? `: ${detail}` : ""}`, response.status);
  }

  const data = await response.json();
  const message = data?.choices?.[0]?.message || {};
  return {
    content: typeof message.content === "string" ? message.content.trim() : "",
    toolCalls: (message.tool_calls || [])
      .filter((c) => c?.function?.name)
      .map((c, i) => ({ id: c.id || `call_${i}`, name: c.function.name, arguments: c.function.arguments || "{}" })),
  };
}

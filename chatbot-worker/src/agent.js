// The agent loop: ask the model, run any tools it calls, feed the results back, repeat until it
// answers in words. Browser actions (scroll, email draft, link, theme) are collected and returned
// for the website to carry out; search_site runs here.

import { TOOLS, clientAction, searchQuery } from "./tools.js";
import { formatContext } from "./rag.js";

const MAX_STEPS = 4;

/**
 * @param {object} options
 * @param {object[]} options.messages OpenAI-style messages (system, history, question with context)
 * @param {(messages: object[], tools: object[]) => Promise<{content: string, toolCalls: {id: string, name: string, arguments: string}[]}>} options.chat
 * @param {(query: string) => Promise<{chunk: object, score: number}[]>} options.search
 * @returns {Promise<{answer: string, actions: object[], retrieved: {chunk: object, score: number}[]}>}
 */
export async function runAgent({ messages, chat, search }) {
  const actions = [];
  const retrieved = [];
  const used = new Set(); // each browser action at most once per reply
  const convo = [...messages];

  for (let step = 0; step < MAX_STEPS; step++) {
    // On the last step, take the tools away so the model has to answer in words.
    const last = step === MAX_STEPS - 1;
    const reply = await chat(convo, last ? [] : TOOLS);
    if (!reply.toolCalls.length || last) {
      return { answer: reply.content || fallbackAnswer(actions), actions, retrieved };
    }

    convo.push({
      role: "assistant",
      content: reply.content || "",
      tool_calls: reply.toolCalls.map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: c.arguments } })),
    });

    let searched = false;
    for (const call of reply.toolCalls) {
      let result;
      if (call.name === "search_site") {
        const query = searchQuery(call.arguments);
        if (!query) {
          result = "Error: search_site needs a query.";
        } else {
          const found = await search(query);
          searched = true;
          retrieved.push(...found);
          result = formatContext(found) || "Nothing relevant found.";
        }
      } else if (used.has(call.name)) {
        result = "Already done in this reply.";
      } else {
        const outcome = clientAction(call.name, call.arguments);
        if (outcome.error) {
          result = `Error: ${outcome.error}`;
        } else {
          used.add(call.name);
          actions.push(outcome.action);
          result = outcome.result;
        }
      }
      convo.push({ role: "tool", tool_call_id: call.id, content: result });
    }

    // Page actions need no second model call (the free tier allows few requests): reply with what the
    // model already wrote, or a short line about what was done. Only new search results need another turn.
    if (!searched && actions.length) {
      return { answer: reply.content || fallbackAnswer(actions), actions, retrieved };
    }
  }
  return { answer: fallbackAnswer(actions), actions, retrieved };
}

/** A short reply for the rare case the model acted but wrote nothing. */
export function fallbackAnswer(actions) {
  if (!actions.length) return "Sorry, I couldn't put an answer together. Please try asking another way.";
  const parts = actions.map((a) =>
    a.type === "navigate"
      ? `Here's the ${a.section} section.`
      : a.type === "email"
        ? "Your email draft is ready below. Fill in anything in [brackets], then open it in your email app."
        : a.type === "link"
          ? `Here's ${a.label}.`
          : `Switched to the ${a.theme} theme.`,
  );
  return parts.join(" ");
}

/**
 * Wrap a chat function so a rate-limited model hands over to the next one in the list.
 * @param {string[]} models
 * @param {(model: string, messages: object[], tools: object[]) => Promise<any>} chatWith
 * @param {(error: unknown) => boolean} isRateLimit
 */
export function withModelFallback(models, chatWith, isRateLimit) {
  let start = 0; // once a model is out of quota, skip it for the rest of this request
  return async (messages, tools) => {
    for (let i = start; i < models.length; i++) {
      try {
        return await chatWith(models[i], messages, tools);
      } catch (error) {
        if (!isRateLimit(error) || i === models.length - 1) throw error;
        start = i + 1;
      }
    }
    throw new Error("No models configured.");
  };
}

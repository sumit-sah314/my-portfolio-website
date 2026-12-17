import { test } from "node:test";
import assert from "node:assert/strict";
import { runAgent, fallbackAnswer, withModelFallback } from "../src/agent.js";
import { clientAction, searchQuery, TOOLS } from "../src/tools.js";
import { buildMessages, systemPrompt } from "../src/rag.js";

/** A fake model that plays back scripted replies and records what it was sent. */
function scripted(replies) {
  const calls = [];
  const chat = async (messages, tools) => {
    calls.push({ messages: structuredClone(messages), tools });
    return replies[Math.min(calls.length - 1, replies.length - 1)];
  };
  return { chat, calls };
}

const call = (name, args, id = `c_${name}`) => ({ id, name, arguments: JSON.stringify(args) });
const noSearch = async () => [];

test("a plain question is answered without tools", async () => {
  const { chat, calls } = scripted([{ content: "Sumit interned at Microsoft.", toolCalls: [] }]);
  const out = await runAgent({ messages: [{ role: "user", content: "hi" }], chat, search: noSearch });
  assert.equal(out.answer, "Sumit interned at Microsoft.");
  assert.deepEqual(out.actions, []);
  assert.equal(calls.length, 1);
  assert.ok(calls[0].tools.length > 0);
});

test("page actions return at once, without a second model call", async () => {
  const { chat, calls } = scripted([
    { content: "Here are the projects.", toolCalls: [call("navigate_to_section", { section: "projects" }), call("draft_email", { subject: "Hi", body: "Hello Sumit,\n[Your name]" })] },
  ]);
  const out = await runAgent({ messages: [{ role: "user", content: "x" }], chat, search: noSearch });
  assert.deepEqual(out.actions, [
    { type: "navigate", section: "projects" },
    { type: "email", to: "sahsumit.dsml@gmail.com", subject: "Hi", body: "Hello Sumit,\n[Your name]" },
  ]);
  assert.equal(out.answer, "Here are the projects.");
  assert.equal(calls.length, 1);
});

test("a page action with no text gets a short default reply", async () => {
  const { chat } = scripted([{ content: "", toolCalls: [call("set_theme", { theme: "neural" })] }]);
  const out = await runAgent({ messages: [{ role: "user", content: "x" }], chat, search: noSearch });
  assert.equal(out.answer, "Switched to the neural theme.");
});

test("search_site runs on the server and its results go back to the model", async () => {
  const chunk = { title: "Awards: Integration Bee", text: "Won in 2024.", section: "Awards" };
  const { chat, calls } = scripted([
    { content: "", toolCalls: [call("search_site", { query: "integration bee" })] },
    { content: "Sumit won the Integration Bee in 2024.", toolCalls: [] },
  ]);
  const queries = [];
  const out = await runAgent({
    messages: [{ role: "user", content: "x" }],
    chat,
    search: async (q) => (queries.push(q), [{ chunk, score: 0.9 }]),
  });
  assert.deepEqual(queries, ["integration bee"]);
  assert.match(calls[1].messages.at(-1).content, /Won in 2024/);
  assert.equal(out.retrieved.length, 1);
  assert.deepEqual(out.actions, []);
});

test("bad tool arguments are reported back to the model, not run", async () => {
  const { chat, calls } = scripted([
    { content: "", toolCalls: [call("navigate_to_section", { section: "admin" })] },
    { content: "That section doesn't exist.", toolCalls: [] },
  ]);
  const out = await runAgent({ messages: [{ role: "user", content: "x" }], chat, search: noSearch });
  assert.deepEqual(out.actions, []);
  assert.match(calls[1].messages.at(-1).content, /^Error: Unknown section/);
});

test("a model that keeps searching is made to answer on the last step", async () => {
  const { chat, calls } = scripted([{ content: "", toolCalls: [call("search_site", { query: "x" })] }]);
  const out = await runAgent({ messages: [{ role: "user", content: "x" }], chat, search: noSearch });
  assert.equal(calls.length, 4);
  assert.deepEqual(calls.at(-1).tools, []);
  assert.match(out.answer, /couldn't/);
});

test("withModelFallback moves to the next model only on rate limits", async () => {
  const limited = Object.assign(new Error("429"), { limited: true });
  const tried = [];
  const chat = withModelFallback(["big", "small"], async (model) => {
    tried.push(model);
    if (model === "big") throw limited;
    return { content: model, toolCalls: [] };
  }, (e) => e.limited === true);
  assert.equal((await chat([], [])).content, "small");
  assert.equal((await chat([], [])).content, "small"); // the limited model is skipped afterwards
  assert.deepEqual(tried, ["big", "small", "small"]);

  const broken = withModelFallback(["big", "small"], async () => { throw new Error("500"); }, (e) => e.limited === true);
  await assert.rejects(broken([], []), /500/);
  const allLimited = withModelFallback(["big"], async () => { throw limited; }, (e) => e.limited === true);
  await assert.rejects(allLimited([], []), /429/);
});

test("clientAction validates every tool", () => {
  assert.deepEqual(clientAction("open_link", '{"link":"resume"}').action, { type: "link", label: "Sumit's resume (PDF)", url: "assets/Sumit-Sah-Resume.pdf" });
  assert.ok(clientAction("open_link", '{"link":"https://evil.example"}').error);
  assert.ok(clientAction("set_theme", '{"theme":"pink"}').error);
  assert.ok(clientAction("draft_email", '{"subject":"Hi"}').error);
  assert.ok(clientAction("navigate_to_section", "not json").error);
  assert.ok(clientAction("delete_site", "{}").error);
  assert.equal(clientAction("draft_email", { subject: "x".repeat(500), body: "b" }).action.subject.length, 150);
  assert.equal(searchQuery('{"query":"  awards  "}'), "awards");
});

test("every tool has a name, a description and JSON-schema parameters", () => {
  for (const t of TOOLS) {
    assert.equal(t.type, "function");
    assert.ok(t.function.name && t.function.description);
    assert.equal(t.function.parameters.type, "object");
  }
});

test("buildMessages puts context with the question and keeps history roles", () => {
  const msgs = buildMessages("SYS", "Where did Sumit intern?", [{ role: "assistant", text: "Hi" }], [
    { chunk: { title: "Experience: Intern", text: "Microsoft", source: "resume" }, score: 1 },
  ]);
  assert.deepEqual(msgs.map((m) => m.role), ["system", "assistant", "user"]);
  assert.match(msgs[2].content, /\[1\] Experience: Intern \(source: resume\)\nMicrosoft/);
  assert.match(msgs[2].content, /QUESTION:\nWhere did Sumit intern\?$/);
});

test("the agent prompt describes the tools only when tools are on", () => {
  assert.match(systemPrompt(new Date(), { agent: true }), /draft_email/);
  assert.doesNotMatch(systemPrompt(new Date()), /draft_email/);
});

test("fallbackAnswer covers each action", () => {
  assert.match(fallbackAnswer([{ type: "navigate", section: "awards" }]), /awards section/);
  assert.match(fallbackAnswer([]), /couldn't/);
});

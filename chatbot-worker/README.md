# Portfolio RAG chatbot

"Sigma", the chat on the site. Visitors ask questions and the bot answers using only your website and the files in `knowledge/` (your resume, plus anything you add). It is also an agent: it can scroll the site to a section ("take me to the projects"), draft an email to you for the visitor to send from their own email app, show a link (resume, blog, GitHub, LinkedIn, YouTube), switch the site's theme, and search the knowledge base again when the first search missed.

```
Browser (js/chatbot.js)  ──POST /chat──▶  Cloudflare Worker (src/index.js)
                                            1. embed the question        (Gemini embeddings)
                                            2. find the 8 closest chunks (src/knowledge.json)
                                            3. agent loop (src/agent.js): openai/gpt-oss-120b on Groq,
                                               with tools from src/tools.js
                         ◀── {answer, sources, actions} ──
the widget runs the actions: scroll, email draft card, link button, theme switch
```

The chat model is an open-weight model from Hugging Face (`openai/gpt-oss-120b`, Apache 2.0) called through an OpenAI-compatible API: Groq by default, or the Hugging Face router (see "Changing models"). Without an `LLM_API_KEY`, the Worker falls back to plain Gemini answers with no actions. The API keys live only in the Worker as secrets, never in the site's code.

## What the bot knows

`npm run build-index` reads:

- `knowledge/resume.md`: your resume (copied from `assets/Sumit-Sah-Resume.pdf`), one chunk per `## ` heading
- `knowledge/about-me.md`: anything else about you, one chunk per `## ` heading
- `../index.html`: every website section, one chunk per card (intro, about, featured, experience, projects, awards, social links)
- `../js/script.js`: the photo gallery captions

Run `npm run build-index -- --dry-run` to print the chunks without calling Gemini.
Add `--knowledge-only` to skip the website and use only `knowledge/*.md`.

**Rebuild and redeploy whenever you change the website, the resume, or these files**, or the bot will answer from the old version.

## One-time setup

You need Node.js (already installed) and two free accounts.

1. **Get a Gemini API key**: go to https://aistudio.google.com/apikey, then "Create API key". The free tier needs no card.
2. **Create a Cloudflare account**: https://dash.cloudflare.com/sign-up (free, no card).
3. In this folder:

   ```sh
   cd chatbot-worker
   npm install
   cp .dev.vars.example .dev.vars      # then paste your key into .dev.vars (this file is git-ignored)
   npm run build-index                 # embeds the site content into src/knowledge.json
   npx wrangler login                  # opens the browser to connect Cloudflare
   npx wrangler secret put GEMINI_API_KEY   # paste the same key when asked
   npx wrangler secret put LLM_API_KEY      # your Groq key (console.groq.com/keys), for the agent
   npm run deploy
   ```

   The deploy prints a URL like `https://portfolio-chatbot.<your-subdomain>.workers.dev`.

4. **Connect the site**: in `../index.html`, set the endpoint to that URL plus `/chat`:

   ```html
   <meta name="chatbot-endpoint" content="https://portfolio-chatbot.<your-subdomain>.workers.dev/chat" />
   ```

   While this is empty, the chat bubble only appears on `localhost`, so the live site doesn't show a broken bot.

5. If the site isn't served from `https://sumit-sah314.github.io` (for example, a custom domain), add its origin to `ALLOWED_ORIGINS` in `wrangler.toml` and deploy again.

6. Commit the generated `src/knowledge.json` along with the `index.html` change.

## Running locally

```sh
# terminal 1: the site, from the repo root
python -m http.server 8000

# terminal 2: the Worker (reads the key from .dev.vars)
cd chatbot-worker && npm run dev
```

Open http://localhost:8000. The chat bubble talks to http://localhost:8787 automatically.

## Updating the bot after changing knowledge/

```sh
cd chatbot-worker
npm run build-index
npm run deploy
```

Then commit `src/knowledge.json`.

## Limits and safety

- **Rate limit**: 10 messages per minute per visitor IP (`[[ratelimits]]` in `wrangler.toml`). This protects your free Gemini quota from one person or a script.
- **Allowed sites**: browsers on other websites are refused (`ALLOWED_ORIGINS`). Scripts like curl can still call the Worker directly; the rate limit is what protects the quota.
- **Free-tier quota**: Gemini's free tier has per-minute and per-day limits per model, shared by all visitors. When one is reached, visitors see "hit its free usage limit, try again later" instead of an error. Check your current limits and usage at https://aistudio.google.com/rate-limit. (`gemini-2.5-flash` allowed only 20 answers/day on this key, which is why the bot uses `gemini-3.5-flash-lite`.) Each answer also uses one embedding request (limit: 100/minute).
- **Privacy**: the bot can quote anything in `knowledge/*.md`. Only write what you're happy for any visitor to read.
- **Accuracy**: the bot is told to answer only from the retrieved content and to say it doesn't know otherwise, but it can still make mistakes. The widget says so.

## Changing models

**Chat model.** Set `LLM_MODEL` and `LLM_BASE_URL` in `wrangler.toml`, then put the matching key in the `LLM_API_KEY` secret:

| Host | `LLM_BASE_URL` | Key |
|---|---|---|
| Groq (default, generous free tier) | `https://api.groq.com/openai/v1` | https://console.groq.com/keys |
| Hugging Face router | `https://router.huggingface.co/v1` | https://huggingface.co/settings/tokens (needs "Make calls to Inference Providers") |

The model must support tool calling. `LLM_REASONING_EFFORT` ("low") is for gpt-oss models; set it to "" for others.

**Fallback and embeddings.** Set `GEMINI_CHAT_MODEL` or `GEMINI_EMBED_MODEL` in `wrangler.toml`. If you change the embedding model, rebuild the index with the same model (`GEMINI_EMBED_MODEL=... npm run build-index`). The Worker refuses to answer if the two don't match.

## Tests

```sh
npm test
```

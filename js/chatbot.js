// "Sigma" chat widget (Σ = the sum of Sumit). Talks to the Cloudflare Worker in /chatbot-worker.
// The endpoint comes from <meta name="chatbot-endpoint">. When it's empty, the widget only
// appears on localhost (pointing at `npm run dev` on port 8787) and stays hidden on the live site.

(function initChatbot() {
  const LOCAL_ENDPOINT = "http://localhost:8787/chat";
  const MAX_CHARS = 600;
  const MAX_HISTORY = 6;
  const BOT_NAME = "Sigma";
  const SUGGESTIONS = [
    "What did Sumit work on at Microsoft?",
    "What research has Sumit done?",
    "Take me to the projects",
    "Help me email Sumit about a role",
  ];
  const SECTION_NAMES = {
    about: "Top of the page",
    highlights: "Highlights",
    experience: "Experience",
    education: "Education",
    projects: "Projects",
    awards: "Awards",
    talks: "Talks",
    leadership: "Leadership",
    photos: "Photos",
    contact: "Contact",
  };

  const configured = document.querySelector('meta[name="chatbot-endpoint"]')?.content.trim() || "";
  const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  const endpoint = configured || (isLocal ? LOCAL_ENDPOINT : "");
  if (!endpoint) return;

  /** @type {{role: "user" | "assistant", text: string}[]} */
  const history = [];
  let busy = false;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // ---------- Build the widget ----------

  const toggle = el("button", "chatbot-toggle");
  toggle.type = "button";
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", "chatbot-panel");
  toggle.setAttribute("aria-label", `Chat with ${BOT_NAME}`);
  toggle.innerHTML =
    '<span class="chatbot-orb" aria-hidden="true"><span class="chatbot-orb-sigma">Σ</span>' +
    '<svg class="chatbot-orb-close" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></span>' +
    '<span class="chatbot-toggle-label">' +
    `<span class="chatbot-toggle-title">Ask ${BOT_NAME}</span>` +
    '<span class="chatbot-toggle-sub">AI about Sumit</span>' +
    "</span>";

  const panel = el("section", "chatbot-panel");
  panel.id = "chatbot-panel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", `Chat with ${BOT_NAME}`);

  const ICON = (path) =>
    `<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;

  function iconButton(className, label, path) {
    const button = el("button", `chatbot-icon-btn ${className}`);
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.title = label;
    button.innerHTML = ICON(path);
    return button;
  }

  const header = el("header", "chatbot-header");
  const identity = el("div", "chatbot-identity");
  const headerAvatar = el("span", "chatbot-avatar chatbot-avatar-lg", "Σ");
  headerAvatar.setAttribute("aria-hidden", "true");
  const titleWrap = el("div");
  titleWrap.append(el("p", "chatbot-title", BOT_NAME), el("p", "chatbot-subtitle", "AI assistant · answers from Sumit's resume and site"));
  identity.append(headerAvatar, titleWrap);
  const actions = el("div", "chatbot-actions");
  const resetBtn = iconButton("chatbot-reset", "Start a new chat", '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>');
  const closeBtn = iconButton("chatbot-close", "Close chat", '<path d="M6 6l12 12M18 6L6 18"/>');
  actions.append(resetBtn, closeBtn);
  header.append(identity, actions);

  const log = el("div", "chatbot-log");
  log.setAttribute("aria-live", "polite");

  const suggestions = el("div", "chatbot-suggestions");
  const asked = new Set();
  // Shows the starter questions the visitor hasn't asked yet, so there is always a next step.
  function renderSuggestions() {
    suggestions.replaceChildren(
      ...SUGGESTIONS.filter((q) => !asked.has(q)).map((question) => {
        const chip = el("button", "chatbot-chip", question);
        chip.type = "button";
        chip.addEventListener("click", () => ask(question));
        return chip;
      })
    );
    suggestions.hidden = !suggestions.childElementCount;
  }

  const form = el("form", "chatbot-form");
  const input = el("input", "chatbot-input");
  input.type = "text";
  input.maxLength = MAX_CHARS;
  input.placeholder = "Ask about Sumit, or say “take me to…”";
  input.setAttribute("aria-label", "Your question");
  input.autocomplete = "off";
  const send = el("button", "chatbot-send");
  send.type = "submit";
  send.setAttribute("aria-label", "Send");
  send.innerHTML = ICON('<path d="M5 12h14M13 6l6 6-6 6"/>');
  form.append(input, send);

  const footnote = el("p", "chatbot-footnote", "AI can make mistakes. For anything important, email Sumit.");

  panel.append(header, log, suggestions, form, footnote);
  document.body.append(panel, toggle);

  function greet() {
    log.replaceChildren();
    history.length = 0;
    asked.clear();
    addMessage("assistant", `Hi, I'm ${BOT_NAME}. Σ means "sum", so I'm the sum of everything Sumit: experience, projects, research, and awards. What would you like to know?`);
    renderSuggestions();
  }
  greet();

  // ---------- Behaviour ----------

  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.classList.toggle("is-open", open);
    toggle.setAttribute("aria-label", open ? `Close ${BOT_NAME}` : `Chat with ${BOT_NAME}`);
    if (open) input.focus();
    else toggle.focus();
  }

  // Appends a message row (assistant rows get a Σ avatar) and returns the bubble.
  function appendRow(role, bubble) {
    const row = el("div", `chatbot-row chatbot-row-${role}`);
    if (role === "assistant") {
      const avatar = el("span", "chatbot-avatar", "Σ");
      avatar.setAttribute("aria-hidden", "true");
      row.append(avatar);
    }
    row.append(bubble);
    log.append(row);
    log.scrollTop = log.scrollHeight;
    return row;
  }

  // Builds message text with web links and email addresses made clickable (text nodes only, no HTML).
  function linkify(text) {
    const p = el("p", "chatbot-msg-text");
    const pattern = /(https?:\/\/[^\s)]+[^\s).,;!?]|[\w.+-]+@[\w-]+\.[\w.]+[a-z])/gi;
    let last = 0;
    for (const match of text.matchAll(pattern)) {
      p.append(text.slice(last, match.index));
      const value = match[0];
      const a = el("a", "chatbot-link", value.replace(/^https?:\/\//, ""));
      a.href = value.includes("@") && !value.startsWith("http") ? `mailto:${value}` : value;
      if (a.href.startsWith("http")) {
        a.target = "_blank";
        a.rel = "noopener";
      }
      p.append(a);
      last = match.index + value.length;
    }
    p.append(text.slice(last));
    return p;
  }

  function addMessage(role, text, sources) {
    const bubble = el("div", `chatbot-msg chatbot-msg-${role}`);
    bubble.append(role === "assistant" ? linkify(text) : el("p", "chatbot-msg-text", text));
    if (sources?.length) {
      const list = el("ul", "chatbot-sources");
      list.setAttribute("aria-label", "Sources");
      sources.forEach((source) => list.append(el("li", "", source)));
      bubble.append(list);
    }
    appendRow(role, bubble);
    return bubble;
  }

  // ---------- Actions Sigma can take on the page ----------

  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // On phones the chat covers the whole screen, so it has to close for the visitor to see the page.
  const chatCoversPage = () => window.matchMedia("(max-width: 520px)").matches;

  function goToSection(id) {
    const target = document.getElementById(id);
    if (!target) return;
    if (chatCoversPage()) setOpen(false);
    target.scrollIntoView({ behavior: reduceMotion() ? "instant" : "smooth", block: "start" });
    target.classList.remove("sigma-pointed");
    void target.offsetWidth; // restart the highlight animation
    target.classList.add("sigma-pointed");
    setTimeout(() => target.classList.remove("sigma-pointed"), 2200);
  }

  function setTheme(theme) {
    const button = document.querySelector(`#theme-switch button[data-theme="${theme}"]`);
    if (button) button.click();
  }

  function actionButton(label, onClick) {
    const button = el("button", "chatbot-action", label);
    button.type = "button";
    button.addEventListener("click", onClick);
    return button;
  }

  function emailCard(action) {
    const card = el("div", "chatbot-email");
    card.append(el("p", "chatbot-email-label", "Email draft"));
    const meta = el("dl", "chatbot-email-meta");
    meta.append(el("dt", "", "To"), el("dd", "", action.to), el("dt", "", "Subject"), el("dd", "", action.subject));
    card.append(meta, el("p", "chatbot-email-body", action.body));
    const buttons = el("div", "chatbot-actions-row");
    const open = el("a", "chatbot-action chatbot-action-primary", "Open in email app");
    open.href = `mailto:${action.to}?subject=${encodeURIComponent(action.subject)}&body=${encodeURIComponent(action.body)}`;
    const copy = actionButton("Copy", async () => {
      try {
        await navigator.clipboard.writeText(`Subject: ${action.subject}\n\n${action.body}`);
        copy.textContent = "Copied";
      } catch {
        copy.textContent = "Couldn't copy";
      }
      setTimeout(() => (copy.textContent = "Copy"), 1800);
    });
    buttons.append(open, copy);
    card.append(buttons);
    return card;
  }

  // Carries out what the Worker asked for and leaves a button in the reply to do it again.
  function runActions(actions, bubble) {
    const row = el("div", "chatbot-actions-row");
    for (const action of actions) {
      if (action.type === "navigate" && SECTION_NAMES[action.section]) {
        row.append(actionButton(`Go to ${SECTION_NAMES[action.section]} ↓`, () => goToSection(action.section)));
        goToSection(action.section);
      } else if (action.type === "theme" && typeof action.theme === "string") {
        setTheme(action.theme);
      } else if (action.type === "link" && typeof action.url === "string") {
        const a = el("a", "chatbot-action", `${action.label} ↗`);
        a.href = action.url;
        a.target = "_blank";
        a.rel = "noopener";
        row.append(a);
      } else if (action.type === "email" && action.to && action.subject && action.body) {
        bubble.append(emailCard(action));
      }
    }
    if (row.childElementCount) bubble.append(row);
    log.scrollTop = log.scrollHeight;
  }

  function setBusy(value) {
    busy = value;
    input.disabled = value;
    send.disabled = value;
    suggestions.querySelectorAll("button").forEach((b) => (b.disabled = value));
  }

  async function ask(question) {
    const text = question.trim().slice(0, MAX_CHARS);
    if (!text || busy) return;

    asked.add(text);
    suggestions.hidden = true;
    addMessage("user", text);
    input.value = "";
    setBusy(true);

    const typing = el("div", "chatbot-msg chatbot-msg-assistant chatbot-typing");
    typing.setAttribute("aria-label", `${BOT_NAME} is thinking`);
    typing.append(el("span"), el("span"), el("span"));
    const typingRow = appendRow("assistant", typing);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history: history.slice(-MAX_HISTORY) }),
      });
      const data = await response.json().catch(() => ({}));
      typingRow.remove();

      if (!response.ok || !data.answer) {
        addMessage("assistant", data.error || "Sorry, I couldn't answer that right now. Please try again.").classList.add("chatbot-msg-error");
        return;
      }

      const bubble = addMessage("assistant", data.answer, data.sources);
      runActions(Array.isArray(data.actions) ? data.actions : [], bubble);
      history.push({ role: "user", text }, { role: "assistant", text: data.answer });
    } catch {
      typingRow.remove();
      addMessage("assistant", "I couldn't reach the chatbot service. Please check your connection and try again.").classList.add("chatbot-msg-error");
    } finally {
      setBusy(false);
      renderSuggestions();
      log.scrollTop = log.scrollHeight;
      input.focus();
    }
  }

  toggle.addEventListener("click", () => setOpen(panel.hidden));
  closeBtn.addEventListener("click", () => setOpen(false));
  resetBtn.addEventListener("click", () => {
    if (busy) return;
    greet();
    input.focus();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    ask(input.value);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) setOpen(false);
  });
})();

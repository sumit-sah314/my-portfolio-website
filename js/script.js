// Home page: fills each section from content/*.json (edited through Pages CMS), the favorite-equations card,
// the photo viewer, and the small per-theme figure next to the portrait.

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Pages CMS stores image paths with a leading slash ("/assets/..."). The site is served from a
 * sub-folder on GitHub Pages, so make them relative or they would point at the domain root.
 */
function asset(path) {
  return String(path || "").replace(/^\/+/, "");
}

async function loadJson(name) {
  try {
    const response = await fetch(`content/${name}.json`, { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error(`Could not load content/${name}.json:`, error);
    return [];
  }
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null && text !== "") node.textContent = String(text);
  return node;
}

function link(label, url, className = "") {
  const a = make("a", className, label || url);
  a.href = url;
  return a;
}

function image(src, alt, position, className = "") {
  const img = make("img", className);
  img.src = asset(src);
  img.alt = alt || "";
  img.loading = "lazy";
  if (position) img.style.objectPosition = position;
  return img;
}

function fill(id, items, render) {
  const host = document.getElementById(id);
  if (host) host.replaceChildren(...items.map(render));
}

/** Comma-separated text ("React, Flask") as a list of small tags. */
function tags(text, label) {
  const items = String(text || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  if (!items.length) return null;
  const ul = make("ul", "tags");
  ul.setAttribute("aria-label", label);
  items.forEach((t) => ul.append(make("li", "", t)));
  return ul;
}

// ---------- Favorite equations: math x ML x code ----------

const EQUATIONS = [
  { tex: "P(A\\mid B)=\\frac{P(B\\mid A)\\,P(A)}{P(B)}", meaning: "Bayes' theorem: update a belief after seeing evidence.", code: "posterior = likelihood * prior / evidence" },
  { tex: "\\mathbf{w}\\leftarrow\\mathbf{w}-\\alpha\\,\\nabla L(\\mathbf{w})", meaning: "Gradient descent: calculus run as an algorithm.", code: "w -= lr * w.grad" },
  { tex: "\\frac{d}{dx}f(g(x))=f'(g(x))\\,g'(x)", meaning: "The chain rule, which is all backpropagation is.", code: "loss.backward()" },
  { tex: "\\mathrm{softmax}(z)_i=\\frac{e^{z_i}}{\\sum_j e^{z_j}}", meaning: "Softmax turns scores into a probability distribution.", code: "np.exp(z) / np.exp(z).sum()" },
  { tex: "\\mathrm{Attention}(Q,K,V)=\\mathrm{softmax}\\!\\left(\\tfrac{QK^\\top}{\\sqrt{d_k}}\\right)V", meaning: "Attention: every token takes a weighted look at every other token.", code: "softmax(Q @ K.T / d_k**0.5) @ V" },
  { tex: "L(\\theta)=\\frac{1}{n}\\sum_{i=1}^{n}(y_i-\\hat{y}_i)^2", meaning: "Mean squared error: prediction error as something to minimize.", code: "((y - y_hat) ** 2).mean()" },
  { tex: "\\theta=(X^\\top X)^{-1}X^\\top y", meaning: "The normal equation: least squares in closed form.", code: "np.linalg.solve(X.T @ X, X.T @ y)" },
  { tex: "H(p)=-\\sum_i p_i\\log p_i", meaning: "Entropy measures uncertainty, and hides inside the cross-entropy loss.", code: "-(p * np.log(p)).sum()" },
  { tex: "\\sigma(z)=\\frac{1}{1+e^{-z}}", meaning: "The sigmoid squashes any real number into a probability.", code: "1 / (1 + np.exp(-z))" },
  { tex: "e^{i\\pi}+1=0", meaning: "Euler's identity: five fundamental constants in one line.", code: "cmath.exp(1j * math.pi) + 1  # ~0" },
];

function initEquations() {
  const formula = document.getElementById("eq-formula");
  const meaning = document.getElementById("eq-meaning");
  const code = document.getElementById("eq-code");
  const count = document.getElementById("eq-count");
  const body = document.getElementById("eq-body");
  if (!formula || !meaning || !code) return;

  let index = 0;
  function paint() {
    const eq = EQUATIONS[index];
    if (window.katex?.render) window.katex.render(eq.tex, formula, { throwOnError: false, displayMode: true });
    else formula.textContent = eq.code;
    meaning.textContent = eq.meaning;
    code.textContent = eq.code;
    count.textContent = `(${index + 1} of ${EQUATIONS.length})`;
  }

  paint();
  window.addEventListener("load", paint); // KaTeX loads with `defer`

  document.getElementById("eq-next")?.addEventListener("click", () => {
    const next = () => {
      index = (index + 1) % EQUATIONS.length;
      paint();
      body.classList.remove("is-switching");
    };
    if (reducedMotion()) return next();
    body.classList.add("is-switching");
    window.setTimeout(next, 180);
  });
}

// ---------- Sections ----------

/** Several photos: stacked, one visible, dots to switch. Nothing advances on a timer. */
function slideshow(photos, label) {
  const box = make("div", "slides");
  const imgs = photos.map((p, i) => {
    const img = image(p.image, p.alt, p.position);
    img.classList.toggle("is-active", i === 0);
    return img;
  });
  box.append(...imgs);
  if (imgs.length > 1) {
    const dots = make("div", "slide-dots");
    const buttons = imgs.map((_, i) => {
      const b = make("button");
      b.type = "button";
      b.setAttribute("aria-label", `${label}: photo ${i + 1} of ${imgs.length}`);
      b.addEventListener("click", () => show(i));
      return b;
    });
    function show(n) {
      imgs.forEach((img, i) => img.classList.toggle("is-active", i === n));
      buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === n)));
    }
    dots.append(...buttons);
    box.append(dots);
    show(0);
  }
  return box;
}

function renderHighlight(item) {
  const card = make("article", "highlight");
  const media = make("div", "highlight-media");
  const photos = (item.photos || []).filter((p) => p?.image);
  if (item.video) {
    const video = make("video");
    Object.assign(video, { src: asset(item.video), muted: true, loop: true, playsInline: true, autoplay: !reducedMotion(), preload: "metadata" });
    video.setAttribute("aria-label", item.title);
    media.append(video);
  } else if (photos.length) {
    media.append(slideshow(photos, item.title));
  }
  if (media.childElementCount) card.append(media);

  const body = make("div", "highlight-body");
  const meta = make("p", "kicker");
  meta.append(make("span", "", item.kicker), make("span", "kicker-date", item.date));
  body.append(meta, make("h3", "", item.title), make("p", "", item.text));
  if (item.link) body.append(link(`${item.linkLabel || "More"} →`, item.link, "more-link"));
  card.append(body);
  return card;
}

function renderPost(post) {
  const a = make("a", "post-card");
  a.href = post.url;
  if (post.image) a.append(image(post.image, "", "", "post-card-image"));
  const body = make("div", "post-card-body");
  body.append(make("p", "kicker", post.dateLabel), make("h3", "", post.title));
  if (post.summary) body.append(make("p", "", post.summary));
  a.append(body);
  return a;
}

/** Text with one point per line: a single line is a paragraph, several become a bulleted list. */
function prose(text) {
  const lines = String(text || "")
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return lines.length ? make("p", "", lines[0]) : null;
  const ul = make("ul", "points");
  lines.forEach((l) => ul.append(make("li", "", l)));
  return ul;
}

/** A sideways-scrolling row of cards with previous/next buttons that move one page at a time. */
function initRow(name) {
  const row = document.getElementById(`${name}-list`);
  const prev = document.getElementById(`${name}-prev`);
  const next = document.getElementById(`${name}-next`);
  const count = document.getElementById(`${name}-count`);
  const controls = document.getElementById(`${name}-controls`);
  if (!row || !row.children.length) return;

  const step = () => {
    const cardWidth = row.children[0].getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    // Cards have fractional widths; the small tolerance keeps 3.999 from counting as 3.
    const perPage = Math.max(1, Math.floor((row.clientWidth + gap) / (cardWidth + gap) + 0.01));
    return { width: cardWidth + gap, perPage };
  };
  const update = () => {
    const { width, perPage } = step();
    const max = row.scrollWidth - row.clientWidth;
    controls.hidden = max <= 1;
    prev.disabled = row.scrollLeft <= 1;
    next.disabled = row.scrollLeft >= max - 1;
    const first = Math.round(row.scrollLeft / width) + 1;
    const last = Math.min(row.children.length, first + perPage - 1);
    count.textContent = `${first === last ? first : `${first}–${last}`} of ${row.children.length}`;
  };
  const move = (dir) => {
    const { width, perPage } = step();
    const index = Math.round(row.scrollLeft / width) + dir * perPage;
    const max = row.scrollWidth - row.clientWidth;
    row.scrollTo({ left: Math.max(0, Math.min(max, index * width)) });
    setTimeout(update, 600); // in case the browser sends no scroll event after a smooth scroll
  };
  prev.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  row.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      move(e.key === "ArrowRight" ? 1 : -1);
    }
  });
  let timer = 0;
  row.addEventListener("scroll", () => {
    clearTimeout(timer);
    timer = setTimeout(update, 60);
  });
  row.addEventListener("scrollend", update);
  window.addEventListener("resize", update);
  update();
}

/** One entry of a timeline: experience, leadership, talks and publications. */
function renderTimeline({ title, sub, date, kind, description, image: img, imageAlt, linkLabel, link: url }) {
  const li = make("li", "timeline-item");
  li.append(make("p", "timeline-date", date));
  const body = make("div", "timeline-body");
  if (kind) body.append(make("p", "kicker", kind));
  body.append(make("h3", "", title));
  if (sub) body.append(make("p", "timeline-sub", sub));
  const text = prose(description);
  if (text) body.append(text);
  if (url) body.append(link(`${linkLabel} →`, url, "more-link"));
  if (img) body.append(image(img, imageAlt || title, "", "timeline-image"));
  li.append(body);
  return li;
}

function renderProject(item) {
  const card = make("article", "card");
  const media = make("figure", "card-media");
  if (item.image) {
    media.append(image(item.image, item.imageAlt || item.title, item.imagePosition));
    const credit = imageCredit(item);
    if (credit) media.append(credit);
  } else {
    // No screenshot: a short formula or result set large, styled per theme.
    media.classList.add("is-blank");
    media.setAttribute("aria-hidden", "true");
    media.append(make("span", "card-blank-text", item.cover || item.title));
  }
  card.append(media);
  const body = make("div", "card-body");
  body.append(make("h3", "", item.title));
  if (item.description) body.append(make("p", "", item.description));
  const t = tags(item.tech, "Built with");
  if (t) body.append(t);
  const links = (item.links || []).filter((l) => l?.url);
  if (links.length) {
    const row = make("p", "card-links");
    links.forEach((l) => row.append(link(`${l.label || "Link"} →`, l.url)));
    body.append(row);
  }
  card.append(body);
  return card;
}

/** Small "Image: author, license" credit for pictures from elsewhere, linked to the source. */
function imageCredit(item) {
  if (!item.imageCredit) return null;
  const credit = make("span", "card-credit");
  credit.append(item.imageCreditUrl ? link(item.imageCredit, item.imageCreditUrl) : item.imageCredit);
  return credit;
}

function renderAward(item) {
  const card = make("article", item.image ? "award" : "award no-image");
  if (item.image) {
    card.tabIndex = 0; // tap or focus shows the description on touch screens
    card.append(image(item.image, item.imageAlt || item.title, item.imagePosition, "award-image"));
    const credit = imageCredit(item);
    if (credit) card.append(credit);
  }
  const label = make("div", "award-label");
  label.append(make("p", "kicker", item.year), make("h3", "", item.title));
  card.append(label);
  if (item.description) card.append(make("p", "award-desc", item.description));
  return card;
}

// ---------- Photo grid + viewer ----------

function initPhotos(photos) {
  const grid = document.getElementById("photo-grid");
  const dialog = /** @type {HTMLDialogElement | null} */ (document.getElementById("lightbox"));
  if (!grid || !dialog) return;
  if (!photos.length) {
    document.getElementById("photos").hidden = true;
    return;
  }

  const img = /** @type {HTMLImageElement} */ (document.getElementById("lightbox-image"));
  const caption = document.getElementById("lightbox-caption");
  const location = document.getElementById("lightbox-location");
  const indexEl = document.getElementById("lightbox-index");
  document.getElementById("lightbox-total").textContent = String(photos.length);
  let current = 0;

  grid.replaceChildren(
    ...photos.map((photo, i) => {
      const tile = make("button", "photo-tile");
      tile.type = "button";
      tile.setAttribute("aria-label", `Open photo: ${photo.location || photo.alt}`);
      tile.append(image(photo.src, photo.alt, photo.objectPosition));
      if (photo.location) tile.append(make("span", "photo-label", photo.location));
      tile.addEventListener("click", () => {
        show(i);
        dialog.showModal();
      });
      return tile;
    })
  );

  function show(i) {
    current = (i + photos.length) % photos.length;
    const photo = photos[current];
    img.src = asset(photo.src);
    img.alt = photo.alt;
    caption.textContent = photo.caption;
    location.textContent = photo.location;
    indexEl.textContent = String(current + 1);
  }

  document.getElementById("lightbox-prev").addEventListener("click", () => show(current - 1));
  document.getElementById("lightbox-next").addEventListener("click", () => show(current + 1));
  document.getElementById("lightbox-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close(); // click on the backdrop
  });
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(current - 1);
    if (e.key === "ArrowRight") show(current + 1);
  });
}

// ---------- Profile photos: a deck of flash cards ----------

function initDeck(photos) {
  const deck = document.getElementById("photo-deck");
  const caption = document.getElementById("deck-caption");
  if (!deck || !photos.length) return;

  // order[0] is the card on top.
  let order = photos.map((_, i) => i);
  let busy = false;
  const cards = photos.map((p, i) => {
    const card = make("div", "deck-card");
    const img = image(p.image, p.alt || "Sumit Sah", p.position);
    img.loading = i === 0 ? "eager" : "lazy";
    card.append(img);
    return card;
  });
  deck.replaceChildren(...cards);

  function layout() {
    order.forEach((photoIndex, pos) => {
      const card = cards[photoIndex];
      card.style.setProperty("--pos", String(pos));
      card.style.zIndex = String(photos.length - pos);
      card.classList.toggle("is-top", pos === 0);
      card.setAttribute("aria-hidden", String(pos !== 0));
    });
    const top = photos[order[0]];
    const count = `${order[0] + 1} / ${photos.length}`;
    caption.replaceChildren();
    if (top.caption) caption.append(make("span", "deck-caption-text", top.caption));
    if (photos.length > 1) caption.append(make("span", "deck-count", `↻ ${count}`));
    deck.setAttribute("aria-label", `Photo ${count}${top.caption ? `: ${top.caption}` : ""}. Press for the next photo.`);
  }

  function next() {
    if (busy || photos.length < 2) return;
    const top = cards[order[0]];
    const done = () => {
      order = [...order.slice(1), order[0]];
      top.classList.remove("is-leaving");
      layout();
      busy = false;
    };
    if (reducedMotion()) return done();
    busy = true;
    top.classList.add("is-leaving"); // flick the top card aside, then tuck it under the deck
    window.setTimeout(done, 260);
  }

  if (photos.length > 1) {
    deck.tabIndex = 0;
    deck.setAttribute("role", "button");
    deck.title = "Next photo";
    deck.addEventListener("click", next);
    deck.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        next();
      }
    });
  }
  layout();
}

// ---------- Cover: typewriter ----------

const TYPED_NAME = "Hi, I'm Sumit Sah.";
const TYPED_PHRASES = [
  "I work on machine learning.",
  "I like the math under the models.",
  "I build retrieval systems and LLM agents.",
  "I test whether AI agents can be fooled.",
  "I make math videos with Manim.",
];

function initTypewriter() {
  const nameEl = document.getElementById("type-name");
  const lineEl = document.getElementById("type-line");
  if (!nameEl || !lineEl || reducedMotion()) return; // reduced motion: the text is already there

  const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

  async function type(el, text, speed) {
    el.classList.add("is-typing");
    for (let i = 1; i <= text.length; i++) {
      el.textContent = text.slice(0, i);
      await wait(speed + Math.random() * speed * 0.6); // a little unevenness, like real typing
    }
  }

  async function erase(el, speed) {
    while (el.textContent.length) {
      el.textContent = el.textContent.slice(0, -1);
      await wait(speed);
    }
  }

  (async () => {
    nameEl.textContent = "";
    lineEl.textContent = "";
    await wait(400);
    await type(nameEl, TYPED_NAME, 70);
    nameEl.classList.remove("is-typing");
    await wait(300);
    for (let i = 0; ; i = (i + 1) % TYPED_PHRASES.length) {
      await type(lineEl, TYPED_PHRASES[i], 40);
      await wait(2200);
      await erase(lineEl, 22);
      await wait(350);
    }
  })();
}

// ---------- Theme figures ----------

/** With reduced motion the figures stay still: SVG animations are removed and dots rest at their end point. */
function initFigures() {
  const figures = document.querySelectorAll(".theme-figure");
  if (reducedMotion()) {
    figures.forEach((f) => f.querySelectorAll("animate, animateMotion, animateTransform").forEach((a) => a.remove()));
  } else {
    figures.forEach((f) => f.querySelectorAll(".mover").forEach((m) => m.removeAttribute("transform"))); // animateMotion places them
  }
}

// ---------- Boot ----------

// Settings saved by earlier versions of the site.
try {
  ["portfolio-theme", "portfolio-gallery-photos", "portfolio-gallery-pin-hash"].forEach((key) => localStorage.removeItem(key));
} catch {
  // Storage unavailable; nothing to clean up.
}

initFigures();
initTypewriter();
initEquations();

(async function loadContent() {
  const [profile, highlights, posts, experience, projects, awards, talks, leadership, gallery] = await Promise.all(
    ["profile-photos", "highlights", "posts", "experience", "projects", "awards", "talks", "leadership", "gallery"].map(loadJson)
  );

  initDeck(profile.filter((p) => p.image));

  fill("highlight-list", highlights, renderHighlight);
  document.getElementById("highlights").hidden = highlights.length === 0;

  fill("post-list", posts.slice(0, 3), renderPost);
  document.getElementById("writing").hidden = posts.length === 0;

  const job = (i) => renderTimeline({ title: i.title, sub: i.organization, date: i.dates, description: i.description });
  fill("experience-list", experience, job);
  fill("leadership-list", leadership, job);
  fill("project-list", projects, renderProject);
  fill("award-list", awards, renderAward);
  initRow("project");
  initRow("award");
  fill("talk-list", talks, (i) =>
    renderTimeline({
      title: i.title,
      sub: i.venue,
      date: i.date,
      kind: i.kind,
      description: i.description,
      image: i.image,
      link: i.link,
      linkLabel: i.kind === "Paper" ? "Read the paper" : "Slides / recording",
    })
  );

  initPhotos(
    gallery
      .filter((p) => p.image)
      .map((p) => ({
        src: p.image,
        alt: p.alt || p.location || "Photo",
        caption: p.caption || "",
        location: p.location || "",
        objectPosition: p.imagePosition || "center",
      }))
  );
})();

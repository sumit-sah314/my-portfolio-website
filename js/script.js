// Portfolio page behaviour: theme, navigation, hero, featured slideshows, gallery lightbox.

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// ---------- Theme: "paper" (light), "chalk" (dark), "ocean" (Manim / Intuimation) ----------

const THEME_KEY = "portfolio-theme";
const THEME_META = {
  paper: { label: "paper", next: "chalk", themeColor: "#f5f1e8" },
  chalk: { label: "chalk", next: "ocean", themeColor: "#141a19" },
  ocean: { label: "ocean", next: "gold", themeColor: "#05080d" },
  gold: { label: "gold", next: "paper", themeColor: "#0b0b0f" },
};

function currentTheme() {
  const t = document.documentElement.dataset.theme;
  return t in THEME_META ? t : "paper";
}

function applyTheme(id) {
  document.documentElement.dataset.theme = id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_META[id].themeColor);
  const label = document.getElementById("theme-btn-label");
  const btn = document.getElementById("theme-btn");
  if (label) label.textContent = THEME_META[id].label;
  if (btn) btn.setAttribute("aria-label", `Theme: ${THEME_META[id].label}. Switch to ${THEME_META[id].next}.`);
}

function initTheme() {
  applyTheme(currentTheme());
  document.getElementById("theme-btn")?.addEventListener("click", () => {
    const next = THEME_META[currentTheme()].next;
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Storage blocked: the theme still switches for this visit.
    }
  });
}

// ---------- Mobile navigation ----------

function initMobileNav() {
  const toggle = document.getElementById("menu-toggle");
  const backdrop = document.getElementById("nav-backdrop");
  if (!toggle || !backdrop) return;

  function setNavOpen(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("nav-open", open);
    backdrop.classList.toggle("is-visible", open);
  }

  toggle.addEventListener("click", () => setNavOpen(toggle.getAttribute("aria-expanded") !== "true"));
  backdrop.addEventListener("click", () => setNavOpen(false));
  document.querySelectorAll(".nav-links a").forEach((link) => link.addEventListener("click", () => setNavOpen(false)));
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("nav-open")) setNavOpen(false);
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 960) setNavOpen(false);
  });
}

// ---------- Scroll spy, progress bar, reveal ----------

function initScrollSpy() {
  const links = document.querySelectorAll(".nav-links a");
  const targets = Array.from(document.querySelectorAll("main section[id], footer[id]"));

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      const id = visible[0]?.target.id;
      if (!id) return;
      links.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === `#${id}`));
    },
    { threshold: [0.1, 0.3, 0.5], rootMargin: "-35% 0px -45% 0px" }
  );
  targets.forEach((t) => observer.observe(t));
}

function initScrollProgress() {
  const bar = document.getElementById("scroll-progress-bar");
  if (!bar) return;
  let ticking = false;
  function update() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
    ticking = false;
  }
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  update();
}

function initScrollReveal() {
  const els = document.querySelectorAll(".section-reveal");
  if (prefersReducedMotion()) {
    els.forEach((el) => el.classList.add("is-in-view"));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in-view");
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px" }
  );
  els.forEach((el) => observer.observe(el));
}

// ---------- Hero ----------

/** Filled from content/profile-photos.json. */
let PORTFOLIO_PHOTOS = [];

/** The hero shows one portrait: the first photo in content/profile-photos.json. */
function initHeroPhoto() {
  const img = document.getElementById("hero-slide-img");
  const photo = PORTFOLIO_PHOTOS[0];
  if (!img || !photo) return;
  img.src = photo.src;
  img.alt = photo.alt;
}

const MATH_CS_ML_INSIGHTS = [
  { formula: "P(A\\mid B)=\\frac{P(B\\mid A)P(A)}{P(B)}", fallback: "P(A|B) = P(B|A)P(A) / P(B)", meaning: "Bayes theorem updates beliefs after seeing new evidence." },
  { formula: "L(\\theta)=\\frac{1}{n}\\sum_{i=1}^{n}(y_i-\\hat{y}_i)^2", fallback: "L(theta) = (1/n) sum (y_i - y_hat_i)^2", meaning: "Least squares converts prediction error into an optimization objective." },
  { formula: "\\mathbf{w}\\leftarrow\\mathbf{w}-\\alpha\\nabla L(\\mathbf{w})", fallback: "w <- w - alpha * grad(L(w))", meaning: "Gradient descent is calculus implemented as an iterative algorithm." },
  { formula: "e^{i\\pi}+1=0", fallback: "e^(i*pi) + 1 = 0", meaning: "Euler's formula elegantly links exponential growth, trigonometry, and complex numbers." },
  { formula: "\\hat{y}=\\arg\\max_{c}\\,P(y=c\\mid x)", fallback: "y_hat = argmax_c P(y=c | x)", meaning: "In code, classifiers choose the label with maximum posterior probability." },
  { formula: "\\sigma(z)=\\frac{1}{1+e^{-z}}", fallback: "sigma(z) = 1 / (1 + e^(-z))", meaning: "The sigmoid maps real-valued scores into probabilities." },
  { formula: "\\mathrm{softmax}(z_i)=\\frac{e^{z_i}}{\\sum_j e^{z_j}}", fallback: "softmax(z_i) = e^(z_i) / sum_j e^(z_j)", meaning: "Softmax turns logits into a normalized class distribution." },
  { formula: "\\theta=(X^TX)^{-1}X^Ty", fallback: "theta = (X^T X)^(-1) X^T y", meaning: "The normal equation gives a closed-form least squares solution." },
  { formula: "\\frac{d}{dx}f(g(x))=f'(g(x))g'(x)", fallback: "d/dx f(g(x)) = f'(g(x)) g'(x)", meaning: "The chain rule powers backpropagation through neural networks." },
  { formula: "H(p)=-\\sum_i p_i\\log p_i", fallback: "H(p) = -sum_i p_i log p_i", meaning: "Entropy measures uncertainty and appears in cross-entropy losses." },
  { formula: "J(\\theta)=L(\\theta)+\\lambda\\lVert\\theta\\rVert_2^2", fallback: "J(theta) = L(theta) + lambda ||theta||_2^2", meaning: "L2 regularization controls model complexity and overfitting." },
];

function initEquationNote() {
  const host = document.getElementById("math-cs-ml-widget");
  const formulaEl = document.getElementById("insight-formula");
  const meaningEl = document.getElementById("insight-meaning");
  const tagEl = document.getElementById("insight-tag");
  if (!host || !formulaEl || !meaningEl) return;

  let index = 0;
  function paint() {
    const item = MATH_CS_ML_INSIGHTS[index];
    if (window.katex?.render) {
      window.katex.render(item.formula, formulaEl, { throwOnError: false, displayMode: false });
    } else {
      formulaEl.textContent = item.fallback;
    }
    meaningEl.textContent = item.meaning;
    if (tagEl) {
      tagEl.textContent = `(${index + 1})`;
      tagEl.setAttribute("aria-label", `Equation ${index + 1} of ${MATH_CS_ML_INSIGHTS.length}. Show the next equation.`);
    }
  }

  paint();
  // KaTeX loads with `defer`; repaint once it is available.
  window.addEventListener("load", paint);

  // The equation changes only when the visitor asks for the next one.
  tagEl?.addEventListener("click", () => {
    const next = () => {
      index = (index + 1) % MATH_CS_ML_INSIGHTS.length;
      paint();
      host.classList.remove("is-switching");
    };
    if (prefersReducedMotion()) return next();
    host.classList.add("is-switching");
    window.setTimeout(next, 220);
  });
}

// ---------- Featured slideshows ----------

function initFeaturedCarousel(carouselId, dotsId, photoLabel) {
  const carousel = document.getElementById(carouselId);
  const dotsHost = document.getElementById(dotsId);
  if (!carousel || !dotsHost) return;

  const slides = Array.from(carousel.querySelectorAll(".featured-media-slide"));
  if (slides.length < 2) {
    dotsHost.hidden = true;
    return;
  }

  let index = 0;

  // Slides change only when a dot is clicked; nothing advances on a timer.
  function render(i) {
    index = (i + slides.length) % slides.length;
    // Slides are stacked; the active one fades in over the others (see .featured-media-slide).
    slides.forEach((slide, idx) => {
      slide.classList.toggle("is-active", idx === index);
      slide.setAttribute("aria-hidden", String(idx !== index));
    });
    dotsHost.querySelectorAll("button").forEach((dot, idx) => {
      dot.classList.toggle("is-active", idx === index);
      dot.setAttribute("aria-selected", String(idx === index));
    });
  }

  dotsHost.setAttribute("role", "tablist");
  slides.forEach((_, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("role", "tab");
    dot.setAttribute("aria-label", `Show ${photoLabel} photo ${i + 1} of ${slides.length}`);
    dot.addEventListener("click", () => render(i));
    dotsHost.append(dot);
  });

  render(0);
}

// ---------- Content (edited through Pages CMS, stored in content/*.json) ----------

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
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function renderExperience(items) {
  const host = document.getElementById("experience-list");
  if (!host) return;
  host.replaceChildren(
    ...items.map((item) => {
      const li = make("li", "timeline-item");
      const body = make("div", "timeline-body");
      body.append(make("h3", "", item.title), make("p", "timeline-org", item.organization), make("p", "", item.description));
      li.append(make("span", "timeline-date", item.dates), body);
      return li;
    })
  );
}

function renderProjects(items) {
  const host = document.getElementById("project-list");
  if (!host) return;
  host.replaceChildren(
    ...items.map((item, i) => {
      const card = make("article", "project-card");
      const body = make("div", "project-body");
      body.append(make("h3", "", item.title));
      if (item.image) {
        // The description sits over the image and shows on hover, or on tap/focus (tabindex) on touch screens.
        card.classList.add("has-overlay");
        card.tabIndex = 0;
        const figure = make("figure", "project-media");
        const img = make("img");
        img.src = asset(item.image);
        img.alt = item.imageAlt || item.title || "";
        img.loading = "lazy";
        figure.append(img);
        if (item.description) figure.append(make("p", "project-desc", item.description));
        card.append(figure);
      } else if (item.description) {
        body.append(make("p", "", item.description));
      }
      // "tech" is a comma-separated list, e.g. "React, Flask, Firebase".
      const tech = String(item.tech || "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      if (tech.length) {
        const list = make("ul", "project-tech");
        list.setAttribute("aria-label", "Built with");
        tech.forEach((t) => list.append(make("li", "", t)));
        body.append(list);
      }
      const links = make("div", "project-links");
      (item.links || []).forEach((link) => {
        if (!link?.url) return;
        const a = make("a", "text-link", link.label || link.url);
        a.href = link.url;
        a.target = "_blank";
        a.rel = "noopener";
        links.append(a);
      });
      body.append(links);
      card.append(body);
      return card;
    })
  );
}

function renderAwards(items) {
  const host = document.getElementById("award-list");
  if (!host) return;
  host.replaceChildren(
    ...items.map((item, i) => {
      const card = make("article", "theorem");
      if (item.image) {
        const img = make("img", "theorem-image");
        img.src = asset(item.image);
        img.alt = item.imageAlt || item.title || "";
        img.loading = "lazy";
        if (item.imagePosition) img.style.objectPosition = item.imagePosition;
        card.append(img);
      }
      const body = make("div", "theorem-body");
      if (item.year) {
        const label = make("p", "theorem-label");
        label.append(make("span", "theorem-year", item.year));
        body.append(label);
      }
      body.append(make("h3", "", item.title));
      card.append(body);
      if (item.description) {
        // Shown over the whole card on hover, or on tap/focus on touch screens.
        card.classList.add("has-overlay");
        card.tabIndex = 0;
        card.append(make("p", "theorem-desc", item.description));
      }
      return card;
    })
  );
}

function renderTalks(items) {
  const host = document.getElementById("talk-list");
  if (!host) return;
  host.replaceChildren(
    ...items.map((item) => {
      const li = make("li", "timeline-item");
      const body = make("div", "timeline-body");
      body.append(make("h3", "", item.title), make("p", "timeline-org", item.venue));
      if (item.description) body.append(make("p", "", item.description));
      if (item.link) {
        const p = make("p");
        const a = make("a", "text-link", "Slides / recording");
        a.href = item.link;
        a.target = "_blank";
        a.rel = "noopener";
        p.append(a);
        body.append(p);
      }
      li.append(make("span", "timeline-date", item.date), body);
      return li;
    })
  );
}

async function loadContent() {
  const [profile, gallery, experience, projects, awards, talks] = await Promise.all(
    ["profile-photos", "gallery", "experience", "projects", "awards", "talks"].map(loadJson)
  );

  PORTFOLIO_PHOTOS = profile.filter((p) => p.image).map((p) => ({ src: asset(p.image), alt: p.alt || "Photo of Sumit Sah" }));
  GALLERY_PHOTOS = gallery
    .filter((p) => p.image)
    .map((p) => ({
      src: asset(p.image),
      alt: p.alt || p.location || "Gallery photo",
      caption: p.caption || "",
      location: p.location || "",
      objectPosition: p.imagePosition || "center",
    }));

  renderExperience(experience);
  renderProjects(projects);
  renderAwards(awards);
  renderTalks(talks);
}

// ---------- Gallery grid + lightbox ----------

/** Filled from content/gallery.json. */
let GALLERY_PHOTOS = [];

// Clear data left behind by the old in-browser gallery manager.
try {
  ["portfolio-gallery-photos", "portfolio-gallery-pin-hash"].forEach((key) => localStorage.removeItem(key));
  sessionStorage.removeItem("portfolio-gallery-admin");
} catch {
  // Storage unavailable; nothing to clean up.
}

function initGallery() {
  const grid = document.getElementById("gallery-grid");
  const dialog = /** @type {HTMLDialogElement | null} */ (document.getElementById("lightbox"));
  if (!grid || !dialog) return;

  const img = /** @type {HTMLImageElement} */ (document.getElementById("lightbox-image"));
  const caption = document.getElementById("lightbox-caption");
  const location = document.getElementById("lightbox-location");
  const indexEl = document.getElementById("lightbox-index");
  document.getElementById("lightbox-total").textContent = String(GALLERY_PHOTOS.length);
  let current = 0;

  GALLERY_PHOTOS.forEach((photo, i) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "gallery-tile";
    tile.setAttribute("aria-label", `Open photo: ${photo.location || photo.alt}`);

    const thumb = document.createElement("img");
    thumb.src = photo.src;
    thumb.alt = photo.alt;
    thumb.loading = "lazy";
    thumb.style.objectPosition = photo.objectPosition || "center";

    const label = document.createElement("span");
    label.className = "gallery-tile-label";
    label.textContent = photo.location;

    tile.append(thumb, label);
    tile.addEventListener("click", () => open(i));
    grid.append(tile);
  });

  function show(i) {
    current = (i + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length;
    const photo = GALLERY_PHOTOS[current];
    img.src = photo.src;
    img.alt = photo.alt;
    caption.textContent = photo.caption;
    location.textContent = photo.location || "";
    indexEl.textContent = String(current + 1);
  }

  function open(i) {
    show(i);
    dialog.showModal();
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

// ---------- Backdrop: equations, code and diagrams (math x ML x CS) ----------

const BACKDROP_EQUATIONS = [
  "\\nabla_\\theta \\mathcal{L}",
  "\\mathrm{Attention}(Q,K,V)=\\mathrm{softmax}\\!\\left(\\frac{QK^\\top}{\\sqrt{d_k}}\\right)V",
  "\\frac{\\partial \\mathcal{L}}{\\partial w_{ij}} = \\delta_j\\, a_i",
  "\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}",
  "\\hat{f}(\\xi)=\\int_{-\\infty}^{\\infty} f(x)\\,e^{-2\\pi i x\\xi}\\,dx",
  "p(\\theta\\mid\\mathcal{D}) \\propto p(\\mathcal{D}\\mid\\theta)\\,p(\\theta)",
  "\\mathrm{ReLU}(x)=\\max(0,x)",
  "A = U\\Sigma V^\\top",
  "\\mathbb{E}[X]=\\sum_x x\\,p(x)",
  "D_{\\mathrm{KL}}(P\\Vert Q)=\\sum P\\log\\frac{P}{Q}",
  "h_t = \\tanh(W h_{t-1} + U x_t)",
  "\\det(A-\\lambda I)=0",
  "\\theta_{t+1}=\\theta_t-\\eta\\,\\hat{m}_t/(\\sqrt{\\hat{v}_t}+\\epsilon)",
  "\\mathcal{N}(\\mu,\\sigma^2)",
  "\\lim_{n\\to\\infty}\\left(1+\\frac{1}{n}\\right)^n=e",
  "y = \\sigma(Wx+b)",
  "\\oint_C \\mathbf{F}\\cdot d\\mathbf{r}",
  "\\Sigma",
  "W_2(\\mu,\\nu)",
  "\\arg\\min_\\theta \\; \\mathcal{L}(\\theta)",
];

// Code fragments: every third margin note is code instead of an equation.
const BACKDROP_CODE = [
  "loss.backward()",
  "O(n log n)",
  "for epoch in range(n):",
  'git commit -m "∎"',
  "optimizer.step()",
  "while lo <= hi:",
  "SELECT * FROM proofs;",
  "model.eval()",
  "dist[v] = min(dist[v], dist[u] + w)",
  "with torch.no_grad():",
  "assert P != NP  # TODO",
  "return f(n - 1) + f(n - 2)",
];

// Layer sizes for the little network diagrams.
const BACKDROP_NETS = [
  [3, 5, 5, 2],
  [4, 6, 3],
  [2, 4, 4, 4, 1],
  [3, 4, 2],
];

/** Small deterministic PRNG so the layout is stable between visits. */
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildNetworkSvg(layers, width, height) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  svg.classList.add("bd-net");

  const pad = 14;
  const cols = layers.map((count, li) => {
    const x = pad + (li * (width - 2 * pad)) / (layers.length - 1);
    return Array.from({ length: count }, (_, ni) => ({
      x,
      y: pad + ((ni + 0.5) * (height - 2 * pad)) / count,
    }));
  });

  for (let li = 0; li < cols.length - 1; li++) {
    for (const a of cols[li]) {
      for (const b of cols[li + 1]) {
        const line = document.createElementNS(NS, "line");
        line.setAttribute("x1", a.x);
        line.setAttribute("y1", a.y);
        line.setAttribute("x2", b.x);
        line.setAttribute("y2", b.y);
        line.classList.add("bd-edge");
        svg.append(line);
      }
    }
  }

  cols.flat().forEach((n) => {
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", n.x);
    c.setAttribute("cy", n.y);
    c.setAttribute("r", "4.5");
    c.classList.add("bd-node");
    svg.append(c);
  });
  return svg;
}

function svgEl(tag, attrs, className) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
  if (className) el.setAttribute("class", className);
  return el;
}

function blankSvg(width, height, className) {
  return svgEl("svg", { viewBox: `0 0 ${width} ${height}`, width, height }, `bd-net ${className}`);
}

function svgText(x, y, text, className = "bd-label") {
  const t = svgEl("text", { x, y, "text-anchor": "middle", "dominant-baseline": "central" }, className);
  t.textContent = String(text);
  return t;
}

/** A binary search tree with the path to one key highlighted. */
function buildTreeSvg() {
  const svg = blankSvg(230, 150, "bd-tree");
  const keys = [8, 3, 10, 1, 6, 9, 14];
  const pos = [[115, 22], [60, 72], [170, 72], [30, 124], [90, 124], [145, 124], [200, 124]];
  const onPath = new Set([0, 1, 4]); // searching for 6: 8 -> 3 -> 6
  [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]].forEach(([a, b]) => {
    const hot = onPath.has(a) && onPath.has(b);
    svg.append(svgEl("line", { x1: pos[a][0], y1: pos[a][1], x2: pos[b][0], y2: pos[b][1] }, hot ? "bd-edge bd-hot" : "bd-edge"));
  });
  keys.forEach((k, i) => {
    svg.append(svgEl("circle", { cx: pos[i][0], cy: pos[i][1], r: 13 }, onPath.has(i) ? "bd-node bd-hot" : "bd-node"));
    svg.append(svgText(pos[i][0], pos[i][1], k));
  });
  return svg;
}

/** A small weighted graph, the kind Dijkstra's algorithm runs on. */
function buildGraphSvg() {
  const svg = blankSvg(230, 150, "bd-graph");
  const pos = [[24, 75], [90, 24], [95, 126], [160, 60], [206, 118]];
  const edges = [[0, 1, 4], [0, 2, 2], [1, 3, 5], [2, 3, 8], [2, 4, 10], [3, 4, 2], [1, 2, 1]];
  edges.forEach(([a, b, w]) => {
    svg.append(svgEl("line", { x1: pos[a][0], y1: pos[a][1], x2: pos[b][0], y2: pos[b][1] }, "bd-edge"));
    svg.append(svgText((pos[a][0] + pos[b][0]) / 2 + 7, (pos[a][1] + pos[b][1]) / 2 - 7, w, "bd-label bd-weight"));
  });
  "ABCDE".split("").forEach((name, i) => {
    svg.append(svgEl("circle", { cx: pos[i][0], cy: pos[i][1], r: 12 }, i === 0 ? "bd-node bd-hot" : "bd-node"));
    svg.append(svgText(pos[i][0], pos[i][1], name));
  });
  return svg;
}

/** A sorted array in the middle of a binary search, with lo / mid / hi pointers. */
function buildArraySvg() {
  const values = [2, 5, 8, 12, 16, 23, 38, 56];
  const cell = 26;
  const svg = blankSvg(values.length * cell + 4, 92, "bd-array");
  values.forEach((v, i) => {
    const x = 2 + i * cell;
    svg.append(svgEl("rect", { x, y: 22, width: cell, height: cell }, i === 3 ? "bd-cell bd-hot" : "bd-cell"));
    svg.append(svgText(x + cell / 2, 22 + cell / 2, v));
    svg.append(svgText(x + cell / 2, 10, i, "bd-label bd-index"));
  });
  [[0, "lo"], [3, "mid"], [7, "hi"]].forEach(([i, name]) => {
    const x = 2 + i * cell + cell / 2;
    svg.append(svgEl("line", { x1: x, y1: 76, x2: x, y2: 54 }, "bd-edge bd-hot"));
    svg.append(svgText(x, 86, name, "bd-label bd-pointer"));
  });
  return svg;
}

/** A matrix in brackets: the data every model on this page multiplies. */
function buildMatrixSvg() {
  const svg = blankSvg(150, 110, "bd-matrix");
  svg.append(svgEl("path", { d: "M18 8 H8 V102 H18" }, "bd-edge"));
  svg.append(svgEl("path", { d: "M132 8 H142 V102 H132" }, "bd-edge"));
  [[1, 0, 2], [0, 3, 1], [4, 1, 0]].forEach((row, r) =>
    row.forEach((v, c) => svg.append(svgText(40 + c * 35, 25 + r * 30, v)))
  );
  return svg;
}

/** Margin diagrams, in order down the page: ML, CS and math take turns. */
const BACKDROP_DIAGRAMS = [
  (i) => buildNetworkSvg(BACKDROP_NETS[i % BACKDROP_NETS.length], 230, 150),
  buildTreeSvg,
  buildArraySvg,
  (i) => buildNetworkSvg(BACKDROP_NETS[(i + 1) % BACKDROP_NETS.length], 230, 150),
  buildGraphSvg,
  buildMatrixSvg,
];

function initBackdrop() {
  const host = document.getElementById("backdrop");
  if (!host) return;

  let lastKey = "";

  function layout() {
    const width = document.documentElement.clientWidth;
    // Measure from the footer, not scrollHeight: the backdrop itself would inflate scrollHeight.
    const footer = document.querySelector("footer");
    const height = footer ? footer.offsetTop + footer.offsetHeight : document.body.offsetHeight;
    const key = `${width}x${Math.round(height / 200)}|${Boolean(window.katex)}`;
    if (key === lastKey) return; // nothing meaningful changed
    lastKey = key;

    host.replaceChildren();
    host.style.height = `${height}px`;
    const rand = seededRandom(314159);
    const narrow = width < 900;

    // Content column bounds; decorations prefer the margins outside it.
    const pageWidth = Math.min(width, 1140);
    const left = (width - pageWidth) / 2;
    const right = left + pageWidth;

    // Floating equations, one every ~260px of page height.
    const count = Math.round(height / (narrow ? 380 : 260));
    for (let i = 0; i < count; i++) {
      const tex = BACKDROP_EQUATIONS[i % BACKDROP_EQUATIONS.length];
      const el = document.createElement("span");
      el.className = "bd-eq";
      if (i % 3 === 2) {
        el.classList.add("bd-code");
        el.textContent = BACKDROP_CODE[Math.floor(i / 3) % BACKDROP_CODE.length];
      } else if (window.katex?.render) {
        window.katex.render(tex, el, { throwOnError: false });
      } else {
        el.textContent = tex.replace(/\\[a-zA-Z]+|[{}\\!]/g, " ").replace(/\s+/g, " ");
      }

      const onLeft = i % 2 === 0;
      const y = (i + 0.3 + rand() * 0.4) * (height / count);
      // In the margin when there is room, otherwise hugging the edge behind content.
      const marginRoom = onLeft ? left : width - right;
      const x = marginRoom > 160 ? (onLeft ? 8 + rand() * (left - 150) : right - 40 + rand() * (marginRoom - 120)) : onLeft ? -20 + rand() * width * 0.25 : width * (0.55 + rand() * 0.2);

      el.style.left = `${Math.round(x)}px`;
      el.style.top = `${Math.round(y)}px`;
      el.style.fontSize = `${Math.round(14 + rand() * 12)}px`;
      el.style.setProperty("--rot", `${(rand() * 16 - 8).toFixed(1)}deg`);
      host.append(el);
    }

    // Neural nets: one large behind the title page, then alternating margins down the page.
    const hero = document.getElementById("home");
    if (hero && !narrow) {
      const net = buildNetworkSvg([4, 7, 7, 5, 2], 520, 300);
      net.classList.add("bd-net-hero");
      net.style.left = `${Math.round(left + pageWidth * 0.28)}px`;
      net.style.top = `${Math.round(hero.offsetTop + 70)}px`;
      host.append(net);
    }

    const netEvery = narrow ? 1600 : 1100;
    const nets = Math.max(1, Math.floor(height / netEvery));
    for (let i = 0; i < nets; i++) {
      const net = BACKDROP_DIAGRAMS[i % BACKDROP_DIAGRAMS.length](i);
      const w = Number(net.getAttribute("width"));
      if (narrow) net.style.transform = "scale(0.78)";
      const onLeft = i % 2 === 1;
      const x = onLeft ? Math.max(-60, left - w * 0.75) : Math.min(width - w * 0.3, right - w * 0.25);
      net.style.left = `${Math.round(x)}px`;
      net.style.top = `${Math.round(900 + i * netEvery + rand() * 200)}px`;
      host.append(net);
    }
  }

  layout();
  window.addEventListener("load", layout); // KaTeX + images are ready: re-render with real math
  let timer = null;
  const relayout = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(layout, 200);
  };
  window.addEventListener("resize", relayout);
  new ResizeObserver(relayout).observe(document.body);
}

// ---------- Boot ----------

initTheme();
initMobileNav();
initScrollSpy();
initScrollProgress();
initScrollReveal();
initEquationNote();
initFeaturedCarousel("featured-msft-carousel", "featured-msft-dots", "Microsoft");
initFeaturedCarousel("featured-pytorch-carousel", "featured-pytorch-dots", "PyTorch Conference");
initBackdrop();

loadContent().then(() => {
  initHeroPhoto();
  initGallery();
});

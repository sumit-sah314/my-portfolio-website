// Builds the blog from Markdown posts.
//
//   content/posts/*.md   one post per file: YAML front matter (title, date, summary, image, draft) + Markdown body
//        |
//        v
//   blog/<slug>.html     one page per post (math rendered with KaTeX at build time)
//   blog/index.html      list of all posts
//   blog/feed.xml        RSS feed
//   content/posts.json   post list for the home page's "Recent writing"
//
// Run: npm run blog          (published posts only)
//      npm run blog:drafts   (also builds posts marked draft, for previewing locally)
//
// The GitHub Action in .github/workflows/deploy.yml runs this on every push before deploying.

import { readFile, writeFile, readdir, mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Marked } from "marked";
import katex from "katex";
import YAML from "yaml";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const POSTS_DIR = path.join(ROOT, "content", "posts");
const OUT_DIR = path.join(ROOT, "blog");
const SITE_URL = "https://sumit-sah314.github.io/my-portfolio-website/";
const AUTHOR = "Sumit Sah";
const INCLUDE_DRAFTS = process.argv.includes("--drafts");

const KATEX_VERSION = JSON.parse(await readFile(path.join(ROOT, "node_modules", "katex", "package.json"), "utf8")).version;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// ---------- Markdown ----------

function renderMath(tex, displayMode) {
  return katex.renderToString(tex, { displayMode, throwOnError: false, output: "html" });
}

/** $$...$$ (block) and $...$ (inline) math. A $ followed by a space or a digit-only run like "$5" is left alone. */
const mathExtensions = [
  {
    name: "blockMath",
    level: "block",
    start: (src) => src.match(/^\$\$/m)?.index,
    tokenizer(src) {
      const m = /^\$\$([\s\S]+?)\$\$[^\S\n]*(?:\n|$)/.exec(src);
      if (m) return { type: "blockMath", raw: m[0], text: m[1].trim() };
    },
    renderer: (token) => `<p>${renderMath(token.text, true)}</p>\n`,
  },
  {
    name: "inlineMath",
    level: "inline",
    start: (src) => src.indexOf("$"),
    tokenizer(src) {
      const display = /^\$\$([\s\S]+?)\$\$/.exec(src);
      if (display) return { type: "inlineMath", raw: display[0], text: display[1].trim(), display: true };
      const m = /^\$(?![\s$])((?:\\.|[^\\$\n])+?)(?<!\s)\$(?!\d)/.exec(src);
      if (m) return { type: "inlineMath", raw: m[0], text: m[1], display: false };
    },
    renderer: (token) => renderMath(token.text, token.display),
  },
];

/** Pages CMS writes image paths from the site root ("/assets/..."); posts live one folder down. */
function fromBlog(href) {
  return /^\/(?!\/)/.test(href) ? `..${href}` : href;
}

const marked = new Marked({ gfm: true });
marked.use({
  extensions: mathExtensions,
  renderer: {
    image({ href, title, text }) {
      const t = title ? ` title="${escapeHtml(title)}"` : "";
      return `<img src="${escapeHtml(fromBlog(href))}" alt="${escapeHtml(text)}"${t} loading="lazy" />`;
    },
    link({ href, title, tokens }) {
      const t = title ? ` title="${escapeHtml(title)}"` : "";
      return `<a href="${escapeHtml(fromBlog(href))}"${t}>${this.parser.parseInline(tokens)}</a>`;
    },
  },
});

// ---------- Helpers ----------

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Accepts "2026-12-16", a YAML date, or anything Date can parse. Returns a UTC date at midnight. */
function parseDate(value, file) {
  if (value instanceof Date) return value;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ""));
  if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) throw new Error(`${file}: missing or invalid "date" (use YYYY-MM-DD)`);
  return d;
}

const isoDate = (d) => d.toISOString().slice(0, 10);
const longDate = (d) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
const shortDate = (d) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

function slugify(s) {
  return String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function splitFrontMatter(source, file) {
  const m = /^﻿?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(source);
  if (!m) throw new Error(`${file}: a post must start with front matter between --- lines`);
  return { data: YAML.parse(m[1]) || {}, body: m[2] };
}

/** First paragraph of plain text, for posts without a summary. */
function excerpt(markdown) {
  const para = markdown
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find((p) => p && !/^(#|!\[|```|\$\$|>|\||<)/.test(p));
  if (!para) return "";
  const text = para.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "").replace(/\s+/g, " ");
  return text.length > 200 ? `${text.slice(0, 197).replace(/\s+\S*$/, "")}...` : text;
}

// ---------- Page templates ----------

function page({ title, description, canonical, body, math = false, type = "website", image = "", mainClass = "" }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:type" content="${type}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${canonical}" />${image ? `\n  <meta property="og:image" content="${SITE_URL}${escapeHtml(image)}" />` : ""}
  <link rel="alternate" type="application/rss+xml" title="${AUTHOR}: blog" href="feed.xml" />
  <script src="../js/theme.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..700;1,8..60,400&display=swap" />${
    math ? `\n  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@${KATEX_VERSION}/dist/katex.min.css" />` : ""
  }
  <link rel="stylesheet" href="../css/style.css" />
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>

  <header class="site-header">
    <div class="header-inner">
      <a href="../" class="site-name" aria-label="${AUTHOR}, home"><span class="logo-sigma">Σ</span><span class="logo-paren">(</span><span class="logo-it">it</span><span class="logo-paren">)</span></a>
      <nav class="site-nav" aria-label="Primary">
        <ul>
          <li><a href="../#highlights">Highlights</a></li>
          <li><a href="../#experience">Experience</a></li>
          <li><a href="../#projects">Projects</a></li>
          <li><a href="../#awards">Awards</a></li>
          <li><a href="../#talks">Talks</a></li>
          <li><a href="./" aria-current="page">Blog</a></li>
          <li><a href="../#photos">Photos</a></li>
        </ul>
      </nav>
      <div class="theme-switch" id="theme-switch" role="group" aria-label="Theme"></div>
    </div>
  </header>

  <main id="main-content"${mainClass ? ` class="${mainClass}"` : ""}>
${body}
  </main>

  <footer class="site-footer">
    <div class="footer-inner">
      <p class="footer-links">
        <a href="mailto:sahsumit.dsml@gmail.com">Email</a>
        <a href="https://github.com/sumit-sah314">GitHub</a>
        <a href="https://linkedin.com/in/sumit-sah-4a487622b">LinkedIn</a>
        <a href="https://youtube.com/@intuimation.314">YouTube</a>
        <a href="feed.xml">RSS</a>
      </p>
      <p class="footer-credit">© ${new Date().getUTCFullYear()} ${AUTHOR}</p>
    </div>
  </footer>
</body>
</html>
`;
}

function postPage(post) {
  const cover = post.image ? `\n      <img class="post-cover" src="../${escapeHtml(post.image)}" alt="" />` : "";
  const body = `    <article>
      <header class="post-header">
        <p class="post-meta"><time datetime="${isoDate(post.date)}">${longDate(post.date)}</time>${post.draft ? " · draft" : ""}</p>
        <h1>${escapeHtml(post.title)}</h1>
      </header>${cover}
      <div class="post-body">
${post.html}
      </div>
      <footer class="post-footer">
        <a href="./">← All posts</a>
      </footer>
    </article>`;
  return page({
    title: `${post.title} | ${AUTHOR}`,
    description: post.summary,
    canonical: `${SITE_URL}blog/${post.slug}.html`,
    body,
    math: post.html.includes('class="katex'),
    type: "article",
    image: post.image,
    mainClass: "post-main",
  });
}

function indexPage(posts) {
  const items = posts.length
    ? posts
        .map(
          (p) => `        <a class="post-card" href="${p.slug}.html">${
            p.image ? `\n          <img class="post-card-image" src="../${escapeHtml(p.image)}" alt="" loading="lazy" />` : ""
          }
          <div class="post-card-body">
            <p class="kicker">${shortDate(p.date)}</p>
            <h3>${escapeHtml(p.title)}</h3>${p.summary ? `\n            <p>${escapeHtml(p.summary)}</p>` : ""}
          </div>
        </a>`
        )
        .join("\n")
    : `        <p class="section-note">No posts yet.</p>`;
  const body = `    <section>
      <h2>Blog</h2>
      <p class="section-note">Notes on machine learning, math and code.</p>
      <div class="post-grid">
${items}
      </div>
    </section>`;
  return page({
    title: `Blog | ${AUTHOR}`,
    description: `Writing by ${AUTHOR} on machine learning, math and computer science.`,
    canonical: `${SITE_URL}blog/`,
    body,
  });
}

function feed(posts) {
  const items = posts
    .slice(0, 30)
    .map((p) => {
      const url = `${SITE_URL}blog/${p.slug}.html`;
      return `    <item>
      <title>${escapeHtml(p.title)}</title>
      <link>${url}</link>
      <guid>${url}</guid>
      <pubDate>${p.date.toUTCString()}</pubDate>
      <description>${escapeHtml(p.summary)}</description>
    </item>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${AUTHOR}: blog</title>
    <link>${SITE_URL}blog/</link>
    <description>Writing by ${AUTHOR} on machine learning, math and computer science.</description>
${items}
  </channel>
</rss>
`;
}

// ---------- Build ----------

async function loadPosts() {
  if (!existsSync(POSTS_DIR)) return [];
  const files = (await readdir(POSTS_DIR)).filter((f) => f.endsWith(".md"));
  const posts = [];
  const slugs = new Map();

  for (const file of files) {
    const { data, body } = splitFrontMatter(await readFile(path.join(POSTS_DIR, file), "utf8"), file);
    const draft = data.draft === true || data.draft === "true";
    if (draft && !INCLUDE_DRAFTS) continue;
    if (!data.title) throw new Error(`${file}: missing "title"`);

    // File names look like 2026-12-16-my-post.md; the URL is blog/my-post.html.
    const slug = slugify(data.slug || file.replace(/\.md$/, "").replace(/^\d{4}-\d{2}-\d{2}-/, ""));
    if (!slug) throw new Error(`${file}: could not make a URL from the file name`);
    if (slugs.has(slug)) throw new Error(`${file} and ${slugs.get(slug)} would both be published as blog/${slug}.html`);
    slugs.set(slug, file);

    posts.push({
      slug,
      title: String(data.title),
      date: parseDate(data.date, file),
      summary: String(data.summary || "").trim() || excerpt(body),
      draft,
      image: data.image ? String(data.image).replace(/^\/+/, "") : "",
      html: marked.parse(body),
    });
  }
  return posts.sort((a, b) => b.date - a.date || a.title.localeCompare(b.title));
}

const posts = await loadPosts();

await rm(OUT_DIR, { recursive: true, force: true });
await mkdir(OUT_DIR, { recursive: true });
await Promise.all([
  ...posts.map((p) => writeFile(path.join(OUT_DIR, `${p.slug}.html`), postPage(p))),
  writeFile(path.join(OUT_DIR, "index.html"), indexPage(posts)),
  writeFile(path.join(OUT_DIR, "feed.xml"), feed(posts)),
  writeFile(
    path.join(ROOT, "content", "posts.json"),
    `${JSON.stringify(
      posts.map((p) => ({
        title: p.title,
        date: isoDate(p.date),
        dateLabel: shortDate(p.date),
        summary: p.summary,
        image: p.image,
        url: `blog/${p.slug}.html`,
      })),
      null,
      2
    )}\n`
  ),
]);

console.log(`Built ${posts.length} post${posts.length === 1 ? "" : "s"}${INCLUDE_DRAFTS ? " (drafts included)" : ""} into blog/.`);

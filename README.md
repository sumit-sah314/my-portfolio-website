# my-portfolio-website

Personal site and blog: https://sumit-sah314.github.io/my-portfolio-website/

Plain HTML, CSS and JavaScript, with three themes visitors can switch between: Paper (math), Neural (machine
learning) and Terminal (programming). The home page is filled from `content/*.json` (highlights, experience,
projects, awards, talks, photos); blog posts are Markdown files in
`content/posts/`. Both are edited through [Pages CMS](https://app.pagescms.org) (config: `.pages.yml`) or directly in the repo.

## Writing a blog post

In Pages CMS, open **Blog Posts**, then **Add an entry**: fill in title, date, optional summary, and write the post
in Markdown. Save, and the site is rebuilt and published in a minute or two. Tick **Draft** to save without publishing.

Without the CMS, add a file `content/posts/YYYY-MM-DD-short-title.md`:

```markdown
---
title: What I learned benchmarking RAG
date: 2026-12-16
summary: One or two sentences for the post list and link previews.
image: /assets/images/posts/cover.jpg   # optional cover photo
---

Markdown here. Math: $x^2$ inline, and $$ ... $$ on their own lines for display.
```

The post is published at `blog/short-title.html`. `content/posts/2026-12-16-example-post.md` is a draft showing
everything a post can contain.

## Running locally

```sh
npm install
npm run blog          # or: npm run blog:drafts   (to preview drafts)
python -m http.server 8000
```

Then open http://localhost:8000. Rerun `npm run blog` after editing a post.

## Deploying

`.github/workflows/deploy.yml` builds the blog and publishes the site on every push to `main`.
One-time setup: repository **Settings > Pages > Source: GitHub Actions**.

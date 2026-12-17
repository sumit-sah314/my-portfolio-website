---
title: Example post (formatting reference)
date: 2026-12-16
summary: A reference for what a post can contain. It is a draft, so it is never published.
image: /assets/images/gallery/maa_conf.jpg
draft: true
---

This is a draft, so it is not published. Use it as a reference, then delete it once you have written a real post.

A paragraph is just text. Use **bold**, *italics*, `inline code` and [links](https://github.com/sumit-sah314).

## A section heading

Inline math goes between single dollar signs, like $\nabla_\theta \mathcal{L}(\theta)$. Prices such as $5 are left alone.

Display math goes between double dollar signs:

$$
\theta_{t+1} = \theta_t - \eta \, \nabla_\theta \mathcal{L}(\theta_t)
$$

Code blocks use three backticks and a language name:

```python
for epoch in range(num_epochs):
    loss = criterion(model(x), y)
    optimizer.zero_grad()
    loss.backward()
    optimizer.step()
```

- Lists work
- like this

> Quotes are indented with a line on the left.

| Method | Recall@10 |
| --- | --- |
| Flat | 0.68 |
| Hierarchical | 0.96 |

Images uploaded in Pages CMS look like this: `![What the image shows](/assets/images/posts/photo.jpg)`

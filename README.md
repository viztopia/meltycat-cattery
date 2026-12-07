# MeltyCat Cattery

Cats people made for [MeltyCat](https://meltycat.app). They show up in the [Cattery](https://meltycat.app/cattery/), and anyone can download them into the app.

人们给 MeltyCat 做的猫。它们会出现在 [猫舍](https://meltycat.app/cattery/) 里，谁都可以领回自己的 MeltyCat。

## Add your cat · 投稿

Open a pull request that adds one folder under `cats/`:

```
cats/your-cat-name/
  cat.meltycat   the skin, as saved from the Cattery or the app
  meta.json      the rest
```

```json
{
 "name": {"en": "Sleepy Orange", "zh-CN": "瞌睡橘"},
 "line": {"en": "One line about your cat.", "zh-CN": "一句话介绍你的猫。"},
 "tags": [{"en": "Orange", "zh-CN": "橘猫"}],
 "licence": "CC-BY-4.0",
 "date": "2026-12-07"
}
```

- **Folder name:** lowercase letters and digits joined by hyphens, e.g. `sleepy-orange`.
- **Author** comes from `author` inside `cat.meltycat`. **name** is optional (up to 40 characters); without it, the skin's own `name` is used.
- **line:** up to 80 characters.
- **tags:** optional, 1 to 5, each up to 20 characters, without `#`.
- Each text (`name`, `line`, a tag) is a plain string, or `en`, `zh-CN`, or both.
- **licence:** `CC0-1.0` (anyone, any use), `CC-BY-4.0` (credit the author), or `CC-BY-NC-4.0` (credit the author, not for sale).
- **date:** the day you submit it.
- **One cat per folder.** An exact copy of a cat already here is turned away. Small changes to someone else's cat are fine if its licence allows it; credit them in your `line`.

A check runs on every pull request with the same code meltycat.app uses to draw cats. If it passes, a maintainer looks at the cat and merges it.

To check locally: `node --test tests/build.test.mjs && node scripts/build.mjs` (Node 22).

## How it is served

Cloudflare Pages builds this repository with `node scripts/build.mjs` and serves `dist/` at `data.meltycat.app`: `index.json` lists every cat, newest first, and each skin is at `cats/<id>.meltycat`.

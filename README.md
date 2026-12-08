# MeltyCat Cattery

Cats people made for [MeltyCat](https://meltycat.app). They show up on [Skins](https://meltycat.app/skins/), and anyone can download them into the app.

人们给 MeltyCat 做的猫。它们会出现在 [皮肤](https://meltycat.app/zh/skins/) 页面上，谁都可以领回自己的 MeltyCat。

## Share your cat · 投稿

Three ways, easiest first. 三种方式，越往前越简单。

1. **The form** (a GitHub account, no Git): on [Skins](https://meltycat.app/skins/), press **Copy text** for your cat, then fill in [this form](https://github.com/viztopia/meltycat-cattery/issues/new?template=submit-cat.yml) and paste it in. A maintainer adds it.
   **表单**（要有 GitHub 账号，不用会 Git）：在 [皮肤](https://meltycat.app/zh/skins/) 页面点 **复制文本**，打开 [这个表单](https://github.com/viztopia/meltycat-cattery/issues/new?template=submit-cat.yml) 粘贴进去。维护者会帮你放进来。
2. **Your coding agent** (Claude Code, Codex, …): on Skins, press **Share it with everyone** and copy the prompt for your agent. It has your cat in it; the agent forks this repository, adds the folder below, runs the check and opens a pull request. Or give it this:
   **你的编程 Agent**（Claude Code、Codex 等）：在皮肤页面点 **投稿给大家看**，复制给 Agent 的提示词（里面已经带着你的猫）。Agent 会 fork 这个仓库、加好下面的文件夹、跑检查、开 PR。也可以直接给它下面这段：

   ```
   Please add my MeltyCat cat to the gallery at https://github.com/viztopia/meltycat-cattery by pull request.
   Follow the repository's README: fork it, add cats/<name>/cat.meltycat (my cat, which I'll give you) and
   cats/<name>/meta.json, run `node --test tests/build.test.mjs && node scripts/build.mjs`, fix anything it
   reports, and open the pull request. Ask me for the name, a one-line description, tags and the licence
   (default CC-BY-4.0) if I haven't said them.
   ```
3. **A pull request by hand**, adding one folder under `cats/`:
   **自己开 PR**，在 `cats/` 下加一个文件夹：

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
- **licence:** `CC-BY-4.0`, `CC0-1.0` or `CC-BY-NC-4.0`; see below.
- **date:** the day you submit it.
- **One cat per folder.** An exact copy of a cat already here is turned away. Small changes to someone else's cat are fine if its licence allows it; credit them in your `line`.

A check runs on every pull request with the same code meltycat.app uses to draw cats. If it passes, a maintainer looks at the cat and merges it.

To check locally: `node --test tests/build.test.mjs && node scripts/build.mjs` (Node 22).

## Which licence · 选哪个协议

- **CC BY 4.0** (the default): anyone may use, share and change your cat, as long as they credit you. Good if you'd like your cat to travel and keep your name on it.
  **CC BY 4.0**（默认）：别人可以使用、转发、修改你的猫，但要署上你的名字。想让猫被更多人用、又想留名，选它。
- **CC0**: no conditions at all, not even credit.
  **CC0**：没有任何条件，连署名都不需要。
- **CC BY-NC 4.0**: credit you, and not for commercial use.
  **CC BY-NC 4.0**：要署名，并且不能拿去商用。

The scripts, tests and workflow in this repository are MIT; see [LICENSE](LICENSE).
本仓库里的脚本、测试和工作流是 MIT 协议，见 [LICENSE](LICENSE)。

## How it is served

Cloudflare Pages builds this repository with `node scripts/build.mjs` and serves `dist/` at `data.meltycat.app`: `index.json` lists every cat, newest first, and each skin is at `cats/<id>.meltycat`.

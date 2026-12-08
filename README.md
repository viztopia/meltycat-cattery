# MeltyCat Cattery

Cats and accessories people made for [MeltyCat](https://meltycat.app). They show up on [Skins](https://meltycat.app/skins/): anyone can take a cat home into the app, and try any accessory on any cat.

人们给 MeltyCat 做的猫和配饰。它们会出现在 [皮肤](https://meltycat.app/zh/skins/) 页面上：谁都可以把猫领回自己的 MeltyCat，也可以把任何一件配饰试戴到任何一只猫身上。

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
  cat.meltycat   the skin, as saved from the Skins page or the app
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

## Share an accessory · 投稿配饰

Make one on [Skins](https://meltycat.app/skins/): **Draw with AI → An accessory** gives you a guide for your AI, and its reply goes straight on your cat. Then share it the same three ways as a cat.
在 [皮肤](https://meltycat.app/zh/skins/) 页面上做一件：**请 AI 帮你画 → 一件配饰** 会给你一份给 AI 的指南，AI 的回答直接穿到你的猫身上。然后用和猫一样的三种方式投稿。

1. **The form:** on Skins, while editing a cat that wears it, **Share → Your accessory → Copy it** (or open your .json file and copy its text), then fill in [this form](https://github.com/viztopia/meltycat-cattery/issues/new?template=submit-accessory.yml).
   **表单**：在皮肤页面编辑一只戴着它的猫，点 **投稿 → 你的配饰 → 复制这件**（或者复制 .json 文件里的文字），再填 [这个表单](https://github.com/viztopia/meltycat-cattery/issues/new?template=submit-accessory.yml)。
2. **Your coding agent:** the same dialog has a prompt with your accessory in it.
   **你的编程 Agent**：同一个窗口里有带着你配饰的提示词。
3. **A pull request by hand**, adding one folder under `accessories/`:
   **自己开 PR**，在 `accessories/` 下加一个文件夹：

```
accessories/witch-hat/
  item.json   the accessory, as copied from Skins
  meta.json   the rest
```

```json
{
 "name": {"en": "Witch hat", "zh-CN": "巫师帽"},
 "author": "your name",
 "line": "A pointy hat for October.",
 "tags": ["hat"],
 "licence": "CC-BY-4.0",
 "date": "2026-12-07"
}
```

- `meta.json` is as for a cat, plus **author** (up to 40 characters), since an accessory carries no author of its own. **name** may also come from `item.json`.
- `item.json` is checked with the Skins page's own accessory code (`items.js`): a `slot` (head, face, neck, back or tail), 1 to 3 colour `roles`, 1 to 40 `shapes`. The format is in [the accessory guide](https://meltycat.app/skins/accessory-guide.md).
- The folder name can't be one of the built-in items' (`santa`, `beret`, …). An exact copy of an accessory already here is turned away.
- **from:** an accessory changed from another one says so in `item.json`, as `"from": "<id>"`: a built-in item or an accessory here. Skins fills it in when you copy or download an accessory you changed from one there, and keeps it when you pass a file on. It is how the original maker is credited, and a changed accessory keeps the original's licence or a stricter one (CC0 → CC BY → CC BY-NC). Leave it out for something new.
  **from**：从别的配饰改出来的，要在 `item.json` 里写 `"from": "<id>"`，指向内置单品或这里已有的配饰。在皮肤页面复制或下载时会自动填上，文件传给别人也会一直带着。原作者靠它署名；改编版的协议要和原作一样或者更严（CC0 → CC BY → CC BY-NC）。全新的就不写。
- Changes travel with the accessory: colours, size, place and tilt as tuned on Skins. A recolour can be a fine new accessory, but it has to be more than a copy; that's for the maintainer to judge.
  调整会跟着配饰走：在皮肤页面调的颜色、大小、位置、角度都会带上。换个颜色也可以是一件新配饰，但不能只是照搬；这由维护者判断。
- A cat wears up to eight accessories. A cat that comes with its own accessories keeps them as part of the cat; they aren't split out as separate accessories.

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

Cloudflare Pages builds this repository with `node scripts/build.mjs` and serves `dist/` at `data.meltycat.app`: `index.json` lists every cat and every accessory, newest first; each skin is at `cats/<id>.meltycat` and each accessory at `accessories/<id>.json`.

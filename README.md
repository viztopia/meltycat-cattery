# MeltyCat Cattery

Cats and accessories people made for [MeltyCat](https://meltycat.app). They show up on [Skins](https://meltycat.app/skins/): anyone can take a cat home into the app, and try any accessory on any cat.

人们给 MeltyCat 做的猫和配饰。它们会出现在 [皮肤](https://meltycat.app/zh/skins/) 页面上：谁都可以把猫领回自己的 MeltyCat，也可以把任何一件配饰试戴到任何一只猫身上。

Like it? A ⭐ helps more people find these cats. 喜欢的话点个 Star ⭐，能让更多人看到这些猫。

## Share your cat · 投稿

Three ways, easiest first. 三种方式，越往前越简单。

1. **The form** (a GitHub account, no Git): on [Skins](https://meltycat.app/skins/), press **Share →**. While editing your cat, press **Copy my cat**; with a .meltycat file, press **Choose file…** and then the copy button. Paste it into [this form](https://github.com/viztopia/meltycat-cattery/issues/new?template=submit-cat.yml). A maintainer adds it.
   **表单**（要有 GitHub 账号，不用会 Git）：在 [皮肤](https://meltycat.app/zh/skins/) 页面点 **投稿 →**。正在编辑你的猫，就点 **复制我的猫**；手里是 .meltycat 文件，就点 **选择文件…**，再点复制。然后粘贴到 [这个表单](https://github.com/viztopia/meltycat-cattery/issues/new?template=submit-cat.yml)。维护者会帮你放进来。
2. **Your AI agent** (Claude Code, Codex, WorkBuddy, …, one that can use your computer and Git): in the same **Share →** dialog, copy the prompt for your agent. It opens the pull request for you and sends you its link. Or give it this, with your .meltycat file:
   **你的 AI**（WorkBuddy、豆包电脑版的「工作任务」、Claude Code、Codex 这类能操作电脑的 AI）：在同一个 **投稿 →** 窗口里复制给 AI 的提示词，它会帮你开好 PR，把链接发给你。也可以把 .meltycat 文件和下面这段一起给它：

   ```
   Please submit the MeltyCat cat in the file I give you to the gallery of the open-source repository
   meltycat-cattery (https://github.com/viztopia/meltycat-cattery).

   Before you start, ask me for the file if I haven't given it, for its name, a one-line description and a
   few tags if I haven't said them. Also ask whether I'd like to star the repository ⭐ It makes the
   maker's day and helps more people find these cats.

   Then follow the repository's README and do every step:
   1. Fork and clone the repository (if it is already on this computer, update it to the latest main).
   2. Add cats/<folder>/cat.meltycat with my file, and a meta.json beside it with the name, the line and
      the tags. The licence is CC-BY-4.0 unless I say otherwise; the date is today. The folder name uses
      only lowercase letters, digits and hyphens.
   3. Run `node --test tests/build.test.mjs && node scripts/build.mjs` and fix what it reports until there
      are no errors.
   4. Commit, open a pull request to viztopia/meltycat-cattery, and send me its link.
   ```

   ```
   请帮我把我给你的文件里的 MeltyCat 猫投稿到开源项目 meltycat-cattery（https://github.com/viztopia/meltycat-cattery）的猫列表。

   开始之前，先问我：如果我还没给你文件，先要文件；还没说的名字、一句话介绍和几个标签。也顺便问问我要不要给这个仓库点个 Star ⭐ 作者会很开心，也能让更多人看到这些猫。

   然后按仓库 README 完成以下全部步骤：
   1. Fork 并 clone 这个仓库（电脑上已经有的话，先同步到最新的 main）。
   2. 新建 cats/<文件夹>/cat.meltycat，内容是我给你的文件；旁边加一个 meta.json，写名字、介绍和标签。协议默认 CC-BY-4.0，除非我另外说明；日期写今天。文件夹名只用小写字母、数字和连字符。
   3. 运行 `node --test tests/build.test.mjs && node scripts/build.mjs`，修好它报的问题，直到 0 报错。
   4. 提交，向 viztopia/meltycat-cattery 发起 Pull Request，把 PR 链接发给我。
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
- **In the skin:** `huntTail`, if set, is `"sharp"` or `"gentle"`; `"ears": "folded"` is for shorthair cats only.
- **One cat per folder.** An exact copy of a cat already here is turned away. Small changes to someone else's cat are fine if its licence allows it; credit them in your `line`.

A check runs on every pull request with the same code meltycat.app uses to draw cats. If it passes, a maintainer looks at the cat and merges it.

To check locally: `node --test tests/build.test.mjs && node scripts/build.mjs` (Node 22).

## Share an accessory · 投稿配饰

Make one on [Skins](https://meltycat.app/skins/): **Draw with AI → An accessory** gives you a guide for your AI, and its reply goes straight on your cat. Then share it the same three ways as a cat.
在 [皮肤](https://meltycat.app/zh/skins/) 页面上做一件：**请 AI 帮你画 → 一件配饰** 会给你一份给 AI 的指南，AI 的回答直接穿到你的猫身上。然后用和猫一样的三种方式投稿。

1. **The form:** on Skins, press **Share → Your accessory**. While editing a cat that wears it, choose it and press **Copy it**; with a .json file, press **Choose file…** and then the copy button. Paste it into [this form](https://github.com/viztopia/meltycat-cattery/issues/new?template=submit-accessory.yml).
   **表单**：在皮肤页面点 **投稿 → 你的配饰**。正在编辑一只戴着它的猫，就选好那件、点 **复制这件**；手里是 .json 文件，就点 **选择文件…**，再点复制。然后粘贴到 [这个表单](https://github.com/viztopia/meltycat-cattery/issues/new?template=submit-accessory.yml)。
2. **Your AI agent:** the same dialog has a prompt for your agent, with your accessory in it when you're editing.
   **你的 AI**：同一个窗口里有给 AI 的提示词，编辑时里面已经带着你的配饰。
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
- **colorways** (optional): 1 to 6 more palettes in `item.json`, each with a `name` (up to 20 characters) and `colors` giving every one of the accessory's roles. Skins shows them as buttons beside the original colours.
  **colorways**（可选）：在 `item.json` 里再配 1 到 6 套颜色，每套写 `name`（最多 20 个字符）和 `colors`，`colors` 要把这件配饰的每个颜色都写全。皮肤页面会把它们和原色排在一起，点一下就换。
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

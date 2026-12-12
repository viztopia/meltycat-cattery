import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const CAT_JS = 'https://meltycat.app/cat.js';
const ITEMS_JS = 'https://meltycat.app/skins/items.js';
const LICENCES = ['CC0-1.0', 'CC-BY-4.0', 'CC-BY-NC-4.0'];
const LANGS = ['en', 'zh-CN'];
const LINE_MAX = 80;
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const FILES = ['cat.meltycat', 'meta.json'];
const NAME_MAX = 40, TAG_MAX = 20, TAGS_MAX = 5;
const OUTFIT_KEYS = ['head', 'face', 'face-1', 'face-2', 'face-3', 'neck', 'back', 'tail'];
const ITEM_FILES = ['item.json', 'meta.json'];
const AUTHOR_MAX = 40, MAX_WORN = 8;

// A text is a plain string or one string per language.
function textOk(value, max) {
  const entries = typeof value === 'string' ? [['en', value]] : value && typeof value === 'object' && !Array.isArray(value) ? Object.entries(value) : [];
  return entries.length > 0 && entries.every(([lang, text]) =>
    LANGS.includes(lang) && typeof text === 'string' && text.trim() && !text.startsWith('#') && [...text].length <= max);
}

// Skins are checked by the same parser meltycat.app draws them with, so the gallery never lists a cat the site can't show.
export async function loadParser(source = process.env.MELTYCAT_CAT_JS || CAT_JS) {
  const code = source.startsWith('http') ? await (await fetch(source)).text() : fs.readFileSync(source, 'utf8');
  const context = {TextEncoder, TextDecoder};
  vm.createContext(context);
  vm.runInContext(`${code};globalThis.MeltyCat = MeltyCat;`, context);
  return context.MeltyCat.parseSkin;
}

// Accessories are checked by the Skins page's own wardrobe code, so the gallery never lists one the page can't wear.
export async function loadWardrobe(source = process.env.MELTYCAT_ITEMS_JS || ITEMS_JS) {
  const code = source.startsWith('http') ? await (await fetch(source)).text() : fs.readFileSync(source, 'utf8');
  const context = {};
  vm.createContext(context);
  vm.runInContext(`${code};globalThis.Wardrobe = Wardrobe;`, context);
  return context.Wardrobe;
}

function checkMeta(meta, keys = ['name', 'line', 'tags', 'licence', 'date']) {
  const problems = [];
  for (const key of Object.keys(meta)) if (!keys.includes(key)) problems.push(`${key}: unknown key`);
  if (!LICENCES.includes(meta.licence)) problems.push(`licence: one of ${LICENCES.join(', ')}`);
  const day = /^\d{4}-\d{2}-\d{2}$/.test(meta.date ?? '') && new Date(`${meta.date}T00:00:00Z`);
  if (!day || isNaN(day) || day.toISOString().slice(0, 10) !== meta.date || day > new Date()) problems.push('date: a real past day as YYYY-MM-DD');
  if (!textOk(meta.line, LINE_MAX)) problems.push(`line: a string, or {${LANGS.join(', ')}} strings, each up to ${LINE_MAX} characters`);
  if ('name' in meta && !textOk(meta.name, NAME_MAX)) problems.push(`name: a string, or {${LANGS.join(', ')}} strings, each up to ${NAME_MAX} characters`);
  if ('tags' in meta && !(Array.isArray(meta.tags) && meta.tags.length >= 1 && meta.tags.length <= TAGS_MAX && meta.tags.every(t => textOk(t, TAG_MAX)))) {
    problems.push(`tags: 1 to ${TAGS_MAX} tags, each a string or {${LANGS.join(', ')}} strings up to ${TAG_MAX} characters, without #`);
  }
  return problems;
}

// A folder of exactly the expected files, or what's wrong with it.
function folderProblems(dir, id, at, files) {
  if (!fs.statSync(path.join(dir, id)).isDirectory()) return [`${at}: not a folder`];
  if (!ID.test(id) || id.length > 40) return [`${at}: folder name must be lowercase letters and digits joined by hyphens`];
  const present = fs.readdirSync(path.join(dir, id)).filter(f => !f.startsWith('.'));
  return [...present.filter(f => !files.includes(f)).map(f => `${at}/${f}: not allowed`),
    ...files.filter(f => !present.includes(f)).map(f => `${at}/${f}: missing`)];
}

// A bare cat to try each accessory on.
const MANNEQUIN = {formatVersion: 1, name: 'mannequin', body: 'shorthair', palette: {coat: '#ECE3D8', iris: '#7A8F3A'}};
function collectAccessories(root, parseSkin, wardrobe) {
  const accessories = [], errors = [], seen = new Map();
  const dir = path.join(root, 'accessories');
  if (!fs.existsSync(dir)) return {accessories, errors};
  for (const id of fs.readdirSync(dir).filter(f => !f.startsWith('.')).sort()) {
    const at = `accessories/${id}`;
    const problems = folderProblems(dir, id, at, ITEM_FILES);
    if (problems.length) { errors.push(...problems); continue; }
    if (wardrobe.ITEMS.some(i => i.id === id)) { errors.push(`${at}: the name of a built-in item`); continue; }
    let item;
    try {
      const text = fs.readFileSync(path.join(dir, id, 'item.json'), 'utf8');
      item = wardrobe.checkItem(JSON.parse(text));
      parseSkin(JSON.stringify({...MANNEQUIN, accessories: wardrobe.dress([{item: id}], () => item)}));
    } catch (e) { errors.push(`${at}/item.json: ${e.message}`); continue; }
    const {name: given, ...body} = item;
    const hash = crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex');
    if (seen.has(hash)) { errors.push(`${at}/item.json: same as ${seen.get(hash)}`); continue; }
    seen.set(hash, at);

    let meta;
    try { meta = JSON.parse(fs.readFileSync(path.join(dir, id, 'meta.json'), 'utf8')); } catch (e) { errors.push(`${at}/meta.json: ${e.message}`); continue; }
    const metaProblems = meta && typeof meta === 'object' && !Array.isArray(meta) ? checkMeta(meta, ['name', 'author', 'line', 'tags', 'licence', 'date']) : ['must be a JSON object'];
    if (metaProblems.length === 0 && !(typeof meta.author === 'string' && meta.author.trim() && [...meta.author].length <= AUTHOR_MAX)) metaProblems.push(`author: who made it, up to ${AUTHOR_MAX} characters`);
    if (metaProblems.length === 0 && !meta.name && !given) metaProblems.push('name: in meta.json or item.json');
    if (metaProblems.length) { errors.push(...metaProblems.map(p => `${at}/meta.json: ${p}`)); continue; }

    accessories.push({id, name: meta.name ?? given, ...(item.from && {from: item.from}), author: meta.author, slot: item.slot, line: meta.line,
      ...(meta.tags && {tags: meta.tags}), licence: meta.licence, date: meta.date, file: `accessories/${id}.json`});
  }
  // `from` names what an accessory was changed from: a built-in item, or another accessory here, whose licence it
  // keeps or makes stricter (CC0 → CC BY → CC BY-NC).
  const STRICT = {'CC0-1.0': 0, 'CC-BY-4.0': 1, 'CC-BY-NC-4.0': 2};
  const kept = accessories.filter(a => {
    if (!a.from) return true;
    const at = `accessories/${a.id}/item.json: from`;
    if (a.from === a.id) { errors.push(`${at}: not itself`); return false; }
    if (wardrobe.ITEMS.some(i => i.id === a.from)) return true;
    const source = accessories.find(b => b.id === a.from);
    if (!source) { errors.push(`${at}: no item "${a.from}" in the built-in wardrobe or accessories/`); return false; }
    if (STRICT[a.licence] < STRICT[source.licence]) { errors.push(`accessories/${a.id}/meta.json: licence: changed from ${a.from} (${source.licence}), so ${source.licence} or stricter`); return false; }
    return true;
  });
  return {accessories: kept, errors};
}

export function collect(root, parseSkin, wardrobe) {
  const cats = [], errors = [], seen = new Map();
  const dir = path.join(root, 'cats');
  for (const id of fs.readdirSync(dir).filter(f => !f.startsWith('.')).sort()) {
    const at = `cats/${id}`;
    const problems = folderProblems(dir, id, at, FILES);
    if (problems.length) { errors.push(...problems); continue; }

    const text = fs.readFileSync(path.join(dir, id, 'cat.meltycat'), 'utf8');
    let spec;
    try { spec = parseSkin(text); } catch (e) { errors.push(`${at}/cat.meltycat: ${e.message}`); continue; }
    const raw = JSON.parse(text);
    // The apps read these leniently so older and newer files still load; the gallery takes only what they draw.
    if (raw.huntTail !== undefined && raw.huntTail !== 'sharp' && raw.huntTail !== 'gentle') { errors.push(`${at}/cat.meltycat: huntTail: "sharp" or "gentle"`); continue; }
    if (raw.ears === 'folded' && raw.body !== 'shorthair') { errors.push(`${at}/cat.meltycat: ears: "folded" is for shorthair cats only`); continue; }
    const hash = crypto.createHash('sha256').update(JSON.stringify(raw)).digest('hex');
    if (seen.has(hash)) { errors.push(`${at}/cat.meltycat: same as ${seen.get(hash)}`); continue; }
    seen.set(hash, at);

    // Outfits are the Skins page's wardrobe picks; their items are drawn by the site, so only the shape is checked here:
    // a list of up to eight, or the older object keyed by slot.
    const outfit = raw.outfit, wornOk = w => w && typeof w === 'object' && typeof w.item === 'string';
    if (outfit !== undefined && !(Array.isArray(outfit) ? outfit.length <= MAX_WORN && outfit.every(wornOk)
        : outfit && typeof outfit === 'object' && Object.entries(outfit).every(([k, w]) => OUTFIT_KEYS.includes(k) && wornOk(w)))) {
      errors.push(`${at}/cat.meltycat: outfit: up to ${MAX_WORN} {item: "id", ...}`);
      continue;
    }

    let meta;
    try { meta = JSON.parse(fs.readFileSync(path.join(dir, id, 'meta.json'), 'utf8')); } catch (e) { errors.push(`${at}/meta.json: ${e.message}`); continue; }
    const metaProblems = meta && typeof meta === 'object' && !Array.isArray(meta) ? checkMeta(meta) : ['must be a JSON object'];
    if (metaProblems.length) { errors.push(...metaProblems.map(p => `${at}/meta.json: ${p}`)); continue; }

    cats.push({id, name: meta.name ?? raw.name, author: raw.author, body: spec.body ?? raw.body, line: meta.line,
      ...(meta.tags && {tags: meta.tags}), ...(outfit && {outfit: Object.values(outfit).map(w => w.item)}),
      licence: meta.licence, date: meta.date, file: `cats/${id}.meltycat`});
  }
  const shop = wardrobe ? collectAccessories(root, parseSkin, wardrobe) : {accessories: [], errors: []};
  return {cats, accessories: shop.accessories, errors: [...errors, ...shop.errors]};
}

const newestFirst = (a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id);
export function build(root, out, parseSkin, wardrobe) {
  const {cats, accessories, errors} = collect(root, parseSkin, wardrobe);
  if (errors.length) throw new Error(errors.join('\n'));
  cats.sort(newestFirst);
  accessories.sort(newestFirst);
  fs.rmSync(out, {recursive: true, force: true});
  fs.mkdirSync(path.join(out, 'cats'), {recursive: true});
  fs.mkdirSync(path.join(out, 'accessories'), {recursive: true});
  for (const cat of cats) fs.copyFileSync(path.join(root, 'cats', cat.id, 'cat.meltycat'), path.join(out, cat.file));
  for (const a of accessories) fs.copyFileSync(path.join(root, 'accessories', a.id, 'item.json'), path.join(out, a.file));
  for (const extra of ['_headers', '_redirects']) {
    if (fs.existsSync(path.join(root, extra))) fs.copyFileSync(path.join(root, extra), path.join(out, extra));
  }
  fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify({version: 1, cats, accessories}, null, 1) + '\n');
  return {cats, accessories};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  try {
    // The wardrobe code is only needed once there are accessories to check.
    const [parseSkin, wardrobe] = await Promise.all([loadParser(), fs.existsSync(path.join(root, 'accessories')) ? loadWardrobe() : null]);
    const {cats, accessories} = build(root, path.join(root, 'dist'), parseSkin, wardrobe);
    console.log(`${cats.length} cats, ${accessories.length} accessories → dist/index.json`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

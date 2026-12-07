import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const CAT_JS = 'https://meltycat.app/cat.js';
const LICENCES = ['CC0-1.0', 'CC-BY-4.0', 'CC-BY-NC-4.0'];
const LANGS = ['en', 'zh-CN'];
const LINE_MAX = 80;
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const FILES = ['cat.meltycat', 'meta.json'];
const NAME_MAX = 40, TAG_MAX = 20, TAGS_MAX = 5;
const OUTFIT_KEYS = ['head', 'face', 'face-1', 'face-2', 'face-3', 'neck', 'back', 'tail'];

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

function checkMeta(meta) {
  const problems = [];
  for (const key of Object.keys(meta)) if (!['name', 'line', 'tags', 'licence', 'date'].includes(key)) problems.push(`${key}: unknown key`);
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

export function collect(root, parseSkin) {
  const cats = [], errors = [], seen = new Map();
  const dir = path.join(root, 'cats');
  for (const id of fs.readdirSync(dir).filter(f => !f.startsWith('.')).sort()) {
    const at = `cats/${id}`;
    if (!fs.statSync(path.join(dir, id)).isDirectory()) { errors.push(`${at}: not a folder`); continue; }
    if (!ID.test(id) || id.length > 40) { errors.push(`${at}: folder name must be lowercase letters and digits joined by hyphens`); continue; }
    const present = fs.readdirSync(path.join(dir, id)).filter(f => !f.startsWith('.'));
    const problems = [
      ...present.filter(f => !FILES.includes(f)).map(f => `${at}/${f}: not allowed`),
      ...FILES.filter(f => !present.includes(f)).map(f => `${at}/${f}: missing`)];
    if (problems.length) { errors.push(...problems); continue; }

    const text = fs.readFileSync(path.join(dir, id, 'cat.meltycat'), 'utf8');
    let spec;
    try { spec = parseSkin(text); } catch (e) { errors.push(`${at}/cat.meltycat: ${e.message}`); continue; }
    const raw = JSON.parse(text);
    const hash = crypto.createHash('sha256').update(JSON.stringify(raw)).digest('hex');
    if (seen.has(hash)) { errors.push(`${at}/cat.meltycat: same as ${seen.get(hash)}`); continue; }
    seen.set(hash, at);

    // Outfits are the Cattery's wardrobe picks; their items are drawn by the site, so only the shape is checked here.
    const outfit = raw.outfit;
    if (outfit !== undefined && !(outfit && typeof outfit === 'object' && !Array.isArray(outfit) &&
        Object.entries(outfit).every(([k, w]) => OUTFIT_KEYS.includes(k) && w && typeof w === 'object' && typeof w.item === 'string'))) {
      errors.push(`${at}/cat.meltycat: outfit: slots ${OUTFIT_KEYS.join(', ')}, each {item: "id", ...}`);
      continue;
    }

    let meta;
    try { meta = JSON.parse(fs.readFileSync(path.join(dir, id, 'meta.json'), 'utf8')); } catch (e) { errors.push(`${at}/meta.json: ${e.message}`); continue; }
    const metaProblems = meta && typeof meta === 'object' && !Array.isArray(meta) ? checkMeta(meta) : ['must be a JSON object'];
    if (metaProblems.length) { errors.push(...metaProblems.map(p => `${at}/meta.json: ${p}`)); continue; }

    cats.push({id, name: meta.name ?? raw.name, author: raw.author, body: spec.body ?? raw.body, line: meta.line,
      ...(meta.tags && {tags: meta.tags}), ...(outfit && {outfit: Object.keys(outfit)}),
      licence: meta.licence, date: meta.date, file: `cats/${id}.meltycat`});
  }
  return {cats, errors};
}

export function build(root, out, parseSkin) {
  const {cats, errors} = collect(root, parseSkin);
  if (errors.length) throw new Error(errors.join('\n'));
  cats.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  fs.rmSync(out, {recursive: true, force: true});
  fs.mkdirSync(path.join(out, 'cats'), {recursive: true});
  for (const cat of cats) fs.copyFileSync(path.join(root, 'cats', cat.id, 'cat.meltycat'), path.join(out, cat.file));
  for (const extra of ['_headers', '_redirects']) {
    if (fs.existsSync(path.join(root, extra))) fs.copyFileSync(path.join(root, extra), path.join(out, extra));
  }
  fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify({version: 1, cats}, null, 1) + '\n');
  return cats;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  try {
    const cats = build(root, path.join(root, 'dist'), await loadParser());
    console.log(`${cats.length} cats → dist/index.json`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

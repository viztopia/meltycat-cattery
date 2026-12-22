import {test, before} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {loadParser, loadWardrobe, collect, build} from '../scripts/build.mjs';

let parseSkin, wardrobe;
before(async () => { [parseSkin, wardrobe] = await Promise.all([loadParser(), loadWardrobe()]); });

const skin = (extra = {}) => JSON.stringify({
  format: 'meltycat-skin', formatVersion: 1, name: 'Test', author: 'someone', body: 'shorthair',
  palette: {coat: '#19191D', iris: '#CFF54F', pupil: '#19191D', eyelid: '#9AAB4F', whisker: '#9FA2A5F0', crease: '#838A8CD7', mouth: '#7B5965'},
  marks: [], ...extra});
const meta = (extra = {}) => JSON.stringify({line: {en: 'A test cat.', 'zh-CN': '一只测试猫。'}, licence: 'CC-BY-4.0', date: '2026-12-01', ...extra});

function repo(cats) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cattery-'));
  fs.mkdirSync(path.join(root, 'cats'));
  for (const [id, files] of Object.entries(cats)) {
    fs.mkdirSync(path.join(root, 'cats', id), {recursive: true});
    for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(root, 'cats', id, name), text);
  }
  return root;
}
const errorsOf = cats => collect(repo(cats), parseSkin).errors;

test('a good cat passes and lands in the index', () => {
  const {cats, errors} = collect(repo({'test-cat': {'cat.meltycat': skin(), 'meta.json': meta()}}), parseSkin);
  assert.deepEqual(errors, []);
  assert.deepEqual(cats, [{id: 'test-cat', name: 'Test', author: 'someone', body: 'shorthair',
    line: {en: 'A test cat.', 'zh-CN': '一只测试猫。'}, licence: 'CC-BY-4.0', date: '2026-12-01', file: 'cats/test-cat.meltycat'}]);
});

test('a plain-string line is allowed', () => {
  assert.deepEqual(errorsOf({a: {'cat.meltycat': skin(), 'meta.json': meta({line: 'Hi.'})}}), []);
});

test('a skin cat.js rejects is reported with its folder', () => {
  const errors = errorsOf({broken: {'cat.meltycat': skin({body: 'fluffy'}), 'meta.json': meta()}});
  assert.equal(errors.length, 1);
  assert.match(errors[0], /^cats\/broken\/cat\.meltycat: /);
});

test('huntTail is "sharp" or "gentle"', () => {
  assert.deepEqual(errorsOf({a: {'cat.meltycat': skin({huntTail: 'gentle'}), 'meta.json': meta()}}), []);
  assert.deepEqual(errorsOf({a: {'cat.meltycat': skin({huntTail: 'sharp'}), 'meta.json': meta()}}), []);
  assert.match(errorsOf({a: {'cat.meltycat': skin({huntTail: 'wiggly'}), 'meta.json': meta()}})[0], /^cats\/a\/cat\.meltycat: huntTail/);
  assert.match(errorsOf({a: {'cat.meltycat': skin({huntTail: 3}), 'meta.json': meta()}})[0], /huntTail/);
});

test('folded ears are for shorthair cats only', () => {
  assert.deepEqual(errorsOf({a: {'cat.meltycat': skin({ears: 'folded'}), 'meta.json': meta()}}), []);
  assert.match(errorsOf({a: {'cat.meltycat': skin({body: 'longhair', ears: 'folded'}), 'meta.json': meta()}})[0], /^cats\/a\/cat\.meltycat: ears/);
});

test('folder names are lowercase words joined by hyphens', () => {
  assert.match(errorsOf({'Bad_Name': {'cat.meltycat': skin(), 'meta.json': meta()}})[0], /folder name/);
});

test('a missing or extra file is reported', () => {
  assert.match(errorsOf({a: {'cat.meltycat': skin()}})[0], /meta\.json: missing/);
  assert.match(errorsOf({a: {'cat.meltycat': skin(), 'meta.json': meta(), 'x.png': ''}})[0], /x\.png: not allowed/);
});

test('meta is checked: licence, date, line, unknown keys', () => {
  assert.match(errorsOf({a: {'cat.meltycat': skin(), 'meta.json': meta({licence: 'GPL'})}})[0], /licence/);
  assert.match(errorsOf({a: {'cat.meltycat': skin(), 'meta.json': meta({date: '2026-13-01'})}})[0], /date/);
  assert.match(errorsOf({a: {'cat.meltycat': skin(), 'meta.json': meta({date: '2999-01-01'})}})[0], /date/);
  assert.match(errorsOf({a: {'cat.meltycat': skin(), 'meta.json': meta({line: 'x'.repeat(81)})}})[0], /line/);
  assert.match(errorsOf({a: {'cat.meltycat': skin(), 'meta.json': meta({line: {fr: 'Bonjour.'}})}})[0], /line/);
  assert.match(errorsOf({a: {'cat.meltycat': skin(), 'meta.json': meta({downloads: 5})}})[0], /downloads: unknown/);
});

test('name and tags are optional; the meta name wins over the skin name', () => {
  const root = repo({a: {'cat.meltycat': skin(), 'meta.json': meta({name: {en: 'Uni', 'zh-CN': '海胆'}, tags: [{en: 'Tuxedo', 'zh-CN': '奶牛猫'}, 'cute']})}});
  const {cats, errors} = collect(root, parseSkin);
  assert.deepEqual(errors, []);
  assert.deepEqual(cats[0].name, {en: 'Uni', 'zh-CN': '海胆'});
  assert.deepEqual(cats[0].tags, [{en: 'Tuxedo', 'zh-CN': '奶牛猫'}, 'cute']);
  assert.ok(!('tags' in collect(repo({b: {'cat.meltycat': skin(), 'meta.json': meta()}}), parseSkin).cats[0]));
});

test('bad names and tags are reported', () => {
  assert.match(errorsOf({a: {'cat.meltycat': skin(), 'meta.json': meta({name: 'x'.repeat(41)})}})[0], /name/);
  assert.match(errorsOf({a: {'cat.meltycat': skin(), 'meta.json': meta({tags: []})}})[0], /tags/);
  assert.match(errorsOf({a: {'cat.meltycat': skin(), 'meta.json': meta({tags: ['#black']})}})[0], /tags/);
  assert.match(errorsOf({a: {'cat.meltycat': skin(), 'meta.json': meta({tags: ['a', 'b', 'c', 'd', 'e', 'f']})}})[0], /tags/);
});

test('an outfit in the skin is listed by item and checked for shape, in the older form keyed by slot too', () => {
  const outfit = {head: {item: 'santa'}, 'face-1': {item: 'glasses', colors: {frame: '#C9A24A'}}};
  const {cats, errors} = collect(repo({a: {'cat.meltycat': skin({outfit}), 'meta.json': meta()}}), parseSkin);
  assert.deepEqual(errors, []);
  assert.deepEqual(cats[0].outfit, ['santa', 'glasses']);
  const list = collect(repo({a: {'cat.meltycat': skin({outfit: [{item: 'bow-tie'}, {item: 'my-hat', size: 1.2}]}), 'meta.json': meta()}}), parseSkin);
  assert.deepEqual(list.errors, []);
  assert.deepEqual(list.cats[0].outfit, ['bow-tie', 'my-hat']);
  assert.match(errorsOf({a: {'cat.meltycat': skin({outfit: Array(9).fill({item: 'santa'})}), 'meta.json': meta()}})[0], /outfit/);
  assert.match(errorsOf({a: {'cat.meltycat': skin({outfit: ['santa']}), 'meta.json': meta()}})[0], /outfit/);
  assert.match(errorsOf({a: {'cat.meltycat': skin({outfit: {hat: {item: 'santa'}}}), 'meta.json': meta()}})[0], /outfit/);
  assert.match(errorsOf({a: {'cat.meltycat': skin({outfit: {head: 'santa'}}), 'meta.json': meta()}})[0], /outfit/);
});

test('the same skin twice is a duplicate', () => {
  const errors = errorsOf({a: {'cat.meltycat': skin(), 'meta.json': meta()}, b: {'cat.meltycat': skin(), 'meta.json': meta()}});
  assert.match(errors[0], /cats\/b.*same as cats\/a/);
});

test('build writes the index, the skins, and the headers; newest first', () => {
  const root = repo({
    old: {'cat.meltycat': skin({name: 'Old'}), 'meta.json': meta({date: '2026-11-01'})},
    young: {'cat.meltycat': skin({name: 'Young'}), 'meta.json': meta({date: '2026-12-01'})}});
  fs.writeFileSync(path.join(root, '_headers'), '/*\n  Access-Control-Allow-Origin: *\n');
  const out = path.join(root, 'dist');
  build(root, out, parseSkin);
  const index = JSON.parse(fs.readFileSync(path.join(out, 'index.json'), 'utf8'));
  assert.equal(index.version, 1);
  assert.deepEqual(index.cats.map(c => c.id), ['young', 'old']);
  assert.ok(fs.existsSync(path.join(out, 'cats', 'old.meltycat')));
  assert.ok(fs.existsSync(path.join(out, '_headers')));
});

test('build refuses to write anything when a cat fails', () => {
  const root = repo({a: {'cat.meltycat': skin(), 'meta.json': meta({licence: 'GPL'})}});
  assert.throws(() => build(root, path.join(root, 'dist'), parseSkin), /licence/);
  assert.ok(!fs.existsSync(path.join(root, 'dist')));
});

// Accessories: accessories/<id>/item.json, checked with meltycat.app's wardrobe, and meta.json.
const item = (extra = {}) => JSON.stringify({slot: 'head', roles: {main: '#6A3FA0'}, anchor: [6, -24], tilt: true,
  shapes: [{c: 'main', d: 'M -16 -24 L 28 -24 L 8 -52 Z'}], ...extra});
const itemMeta = (extra = {}) => JSON.stringify({name: {en: 'Witch hat', 'zh-CN': '巫师帽'}, author: 'someone',
  line: 'A pointy hat.', licence: 'CC-BY-4.0', date: '2026-12-02', ...extra});
function shop(accessories, cats = {}) {
  const root = repo(cats);
  for (const [id, files] of Object.entries(accessories)) {
    fs.mkdirSync(path.join(root, 'accessories', id), {recursive: true});
    for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(root, 'accessories', id, name), text);
  }
  return root;
}
const shopErrors = accessories => collect(shop(accessories), parseSkin, wardrobe).errors;

test('a good accessory passes and lands in the index', () => {
  const {accessories, errors} = collect(shop({'witch-hat': {'item.json': item(), 'meta.json': itemMeta()}}), parseSkin, wardrobe);
  assert.deepEqual(errors, []);
  assert.deepEqual(accessories, [{id: 'witch-hat', name: {en: 'Witch hat', 'zh-CN': '巫师帽'}, author: 'someone', slot: 'head',
    line: 'A pointy hat.', licence: 'CC-BY-4.0', date: '2026-12-02', file: 'accessories/witch-hat.json'}]);
});

test('an item the wardrobe rejects is reported with its folder', () => {
  assert.match(shopErrors({a: {'item.json': item({slot: 'ear'}), 'meta.json': itemMeta()}})[0], /^accessories\/a\/item\.json: slot/);
  assert.match(shopErrors({a: {'item.json': item({shapes: Array(41).fill({c: 'main', d: 'M 0 0 L 1 1 Z'})}), 'meta.json': itemMeta()}})[0], /shapes/);
  assert.match(shopErrors({a: {'item.json': '{', 'meta.json': itemMeta()}})[0], /item\.json/);
});

test('an accessory may carry colourways, each giving every one of its colours', () => {
  const two = {roles: {main: '#B92835', inner: '#501923'}, shapes: [{c: 'main', d: 'M 0 0 L 9 0 L 4 -9 Z'}, {c: 'inner', d: 'M 2 -1 L 7 -1 L 4 -6 Z'}]};
  const ways = [{name: {en: 'Peach', 'zh-CN': '蜜桃'}, colors: {main: '#E982AC', inner: '#A65392'}}, {name: 'Night', colors: {main: '#633BA0', inner: '#D0C3E9'}}];
  assert.deepEqual(shopErrors({a: {'item.json': item({...two, colorways: ways}), 'meta.json': itemMeta()}}), []);
  const bad = colorways => shopErrors({a: {'item.json': item({...two, colorways}), 'meta.json': itemMeta()}})[0];
  assert.match(bad([]), /colorways/);
  assert.match(bad(Array(7).fill(ways[0])), /colorways/);
  assert.match(bad([{name: 'Half', colors: {main: '#E982AC'}}]), /colorways\[0\]/);
  assert.match(bad([{name: 'Extra', colors: {main: '#E982AC', inner: '#A65392', edge: '#000000'}}]), /colorways\[0\]/);
  assert.match(bad([{name: 'Bad', colors: {main: 'pink', inner: '#A65392'}}]), /colorways\[0\]/);
  assert.match(bad([{colors: {main: '#E982AC', inner: '#A65392'}}]), /colorways\[0\]/);
  assert.match(bad([{name: 'A name far too long for one colourway', colors: {main: '#E982AC', inner: '#A65392'}}]), /colorways\[0\]/);
  assert.match(bad([{name: 'Same', colors: {main: '#B92835', inner: '#501923'}}]), /colorways\[0\]/);
});

test('an accessory may not take a built-in name', () => {
  assert.match(shopErrors({santa: {'item.json': item(), 'meta.json': itemMeta()}})[0], /built-in/);
});

test('an accessory needs an author and a name; the item name stands in for a missing meta name', () => {
  assert.match(shopErrors({a: {'item.json': item(), 'meta.json': itemMeta({author: undefined})}})[0], /author/);
  assert.match(shopErrors({a: {'item.json': item(), 'meta.json': itemMeta({name: undefined})}})[0], /name/);
  const {accessories, errors} = collect(shop({a: {'item.json': item({name: 'Hat'}), 'meta.json': itemMeta({name: undefined})}}), parseSkin, wardrobe);
  assert.deepEqual(errors, []);
  assert.equal(accessories[0].name, 'Hat');
  assert.match(shopErrors({a: {'item.json': item(), 'meta.json': itemMeta({price: 1})}})[0], /price: unknown/);
  assert.match(shopErrors({a: {'item.json': item(), 'meta.json': itemMeta({licence: 'GPL'})}})[0], /licence/);
});

test('an accessory folder holds item.json and meta.json only', () => {
  assert.match(shopErrors({a: {'item.json': item()}})[0], /meta\.json: missing/);
  assert.match(shopErrors({a: {'item.json': item(), 'meta.json': itemMeta(), 'hat.png': ''}})[0], /hat\.png: not allowed/);
  assert.match(shopErrors({'Bad_Name': {'item.json': item(), 'meta.json': itemMeta()}})[0], /folder name/);
});

test('the same item twice is a duplicate', () => {
  assert.match(shopErrors({a: {'item.json': item(), 'meta.json': itemMeta()}, b: {'item.json': item(), 'meta.json': itemMeta()}})[0], /accessories\/b.*same as accessories\/a/);
});

test('build writes the accessories and lists them newest first', () => {
  const root = shop({
    old: {'item.json': item(), 'meta.json': itemMeta({date: '2026-11-01'})},
    young: {'item.json': item({slot: 'face'}), 'meta.json': itemMeta({date: '2026-12-01'})}},
    {cat: {'cat.meltycat': skin(), 'meta.json': meta()}});
  const out = path.join(root, 'dist');
  build(root, out, parseSkin, wardrobe);
  const index = JSON.parse(fs.readFileSync(path.join(out, 'index.json'), 'utf8'));
  assert.deepEqual(index.accessories.map(a => a.id), ['young', 'old']);
  assert.ok(fs.existsSync(path.join(out, 'accessories', 'old.json')));
  assert.equal(index.cats.length, 1);
});

test('a repo without accessories builds an empty list', () => {
  const root = repo({cat: {'cat.meltycat': skin(), 'meta.json': meta()}});
  build(root, path.join(root, 'dist'), parseSkin, wardrobe);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, 'dist', 'index.json'), 'utf8')).accessories, []);
});

test('from names a built-in item or an accessory here, and is listed', () => {
  const {accessories, errors} = collect(shop({
    'green-santa': {'item.json': item({from: 'santa'}), 'meta.json': itemMeta()},
    'witch-hat': {'item.json': item({roles: {main: '#000000'}}), 'meta.json': itemMeta()},
    'witch-hat-blue': {'item.json': item({from: 'witch-hat', roles: {main: '#2244AA'}}), 'meta.json': itemMeta()}}), parseSkin, wardrobe);
  assert.deepEqual(errors, []);
  assert.equal(accessories.find(a => a.id === 'green-santa').from, 'santa');
  assert.equal(accessories.find(a => a.id === 'witch-hat-blue').from, 'witch-hat');
  assert.ok(!('from' in accessories.find(a => a.id === 'witch-hat')));
  assert.match(shopErrors({a: {'item.json': item({from: 'nowhere'}), 'meta.json': itemMeta()}})[0], /from: no item/);
  assert.match(shopErrors({a: {'item.json': item({from: 'a'}), 'meta.json': itemMeta()}})[0], /from/);
});

test('a changed accessory keeps its source licence or a stricter one', () => {
  const pair = (source, derived) => shopErrors({
    src: {'item.json': item({roles: {main: '#000000'}}), 'meta.json': itemMeta({licence: source})},
    copy: {'item.json': item({from: 'src'}), 'meta.json': itemMeta({licence: derived})}});
  assert.deepEqual(pair('CC-BY-4.0', 'CC-BY-4.0'), []);
  assert.deepEqual(pair('CC-BY-4.0', 'CC-BY-NC-4.0'), []);
  assert.deepEqual(pair('CC0-1.0', 'CC-BY-4.0'), []);
  assert.match(pair('CC-BY-4.0', 'CC0-1.0')[0], /licence/);
  assert.match(pair('CC-BY-NC-4.0', 'CC-BY-4.0')[0], /licence/);
});

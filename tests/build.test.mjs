import {test, before} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {loadParser, collect, build} from '../scripts/build.mjs';

let parseSkin;
before(async () => { parseSkin = await loadParser(); });

const skin = (extra = {}) => JSON.stringify({
  format: 'meltycat-skin', formatVersion: 1, name: 'Test', author: 'someone', body: 'shorthair',
  palette: {coat: '#19191D', iris: '#CFF54F', pupil: '#19191D', eyelid: '#9AAB4F', whisker: '#9FA2A5F0', crease: '#838A8CD7', mouth: '#7B5965'},
  marks: [], ...extra});
const meta = (extra = {}) => JSON.stringify({line: {en: 'A test cat.', 'zh-CN': '一只测试猫。'}, licence: 'CC-BY-4.0', date: '2026-12-01', ...extra});

function repo(cats) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cattery-'));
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

test('an outfit in the skin is listed by slot and checked for shape', () => {
  const outfit = {head: {item: 'santa'}, 'face-1': {item: 'glasses', colors: {frame: '#C9A24A'}}};
  const {cats, errors} = collect(repo({a: {'cat.meltycat': skin({outfit}), 'meta.json': meta()}}), parseSkin);
  assert.deepEqual(errors, []);
  assert.deepEqual(cats[0].outfit, ['head', 'face-1']);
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

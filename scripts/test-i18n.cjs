const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const messages = require('../i18n.js');
const read = file => readFileSync(require.resolve('../' + file), 'utf8');

assert.deepEqual(messages.name, {ja: 'カラバリン ルスラン', en: 'Ruslan Karabalin'});

function check(key, value) {
  assert.equal(typeof value, 'string', key + ' is missing or not a string');
  assert.ok(value.trim(), key + ' is empty');
}

for (const [key, pair] of Object.entries(messages)) {
  for (const lang of ['ja', 'en']) check(key + '.' + lang, pair[lang]);
  assert.deepEqual(Object.keys(pair).sort(), ['en', 'ja'], key);
  assert.deepEqual(pair.ja.match(/\{\w+\}/g), pair.en.match(/\{\w+\}/g), key);
}

// Catch deletion of a whole pair, including keys selected dynamically.
const required = new Set(['rail', 'street', 'tanuki', 'rabbit', 'frog', 'momo']);
for (const file of ['i18n.js', 'game.js', 'route-map.js', 'widgets.js']) {
  for (const [, key] of read(file).matchAll(/\btr\(['"]([^'"]+)['"]/g)) required.add(key);
}
const html = read('index.html');
for (const [, key, fallback] of html.matchAll(/data-copy="([^"]+)">([^<]*)</g)) {
  required.add(key);
  assert.equal(messages[key]?.ja, fallback, key + ' Japanese HTML fallback');
}
for (const key of required) assert.ok(Object.hasOwn(messages, key), key + ' is missing');

// These records have their own update workflows. Check both languages in place.
const {films, x} = require('../data.json');
const route = require('../route.json');
for (const lang of ['ja', 'en']) {
  for (const [i, film] of films.items.entries()) check('film ' + i + '.' + lang, film['title_' + lang]);
  for (const step of route.steps) check('station ' + step.index + '.' + lang, step[lang]);
  check('credit.' + lang, route.credit[lang]);
}
check('x.text', x.text);
check('X translation', x.text_en ?? x.text_ja);
for (const [i, line] of require('../lines.json').entries()) {
  for (const key of ['boke', 'en', 'tsukkomi', 'tsukkomi_en']) check('line ' + i + '.' + key, line[key]);
}
console.log(Object.keys(messages).length + ' UI pairs and all bilingual content records passed');

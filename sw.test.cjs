const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

const source = readFileSync(require.resolve('./sw.js'), 'utf8');

test('updating the app preserves other GitHub Pages caches and only reads its own', async () => {
  const listeners = {};
  const location = { origin: 'https://example.github.io' };
  const self = {
    location, clients: { claim() {} }, skipWaiting() {},
    addEventListener(type, fn) { listeners[type] = fn; },
  };
  const other = ['lesson-book-v5', 'score-keeper-videos', 'unrelated'];
  const names = new Set([...other, 'score-keeper-v0']);
  let current;
  const caches = {
    async open(name) {
      names.add(name);
      return { addAll() { current = name; }, delete() {} };
    },
    async keys() { return [...names]; },
    async delete(name) { return names.delete(name); },
    async match(req, options) {
      // An earlier cache could have a different response for this URL.
      return options?.cacheName === current ? 'own' : 'foreign';
    },
  };
  runInNewContext(source, {
    self, location, caches, URL,
    fetch: async () => { throw new Error('offline'); },
  });
  await new Promise(resolve => listeners.install({ waitUntil: resolve }));
  await new Promise(resolve => listeners.activate({ waitUntil: resolve }));
  assert.deepEqual(names, new Set([...other, current]));

  const request = { url: location.origin + '/score-keeper/app.js', method: 'GET' };
  const response = await new Promise(resolve => listeners.fetch({ request, respondWith: resolve }));
  assert.equal(response, 'own');
});

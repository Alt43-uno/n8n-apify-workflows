const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const budgets = { prices: 0.02, pdf: 0.03, rss: 0.01, video: 0.024, zip: 0.02 };
const flow = key => JSON.parse(readFileSync(join(__dirname, '..', 'flows', key, 'workflow.json'), 'utf8'));
const input = json => ({ first: () => ({ json }), all: () => [{ json }] });
const wrappedResponses = new Set([
  'Fetch changed rows', 'Extract pages with Apify', 'Read new entries',
  'Extract scenes in Apify', 'Build ZIP in Apify',
]);

// Only execute the checked-in Code nodes. HTTP requests are never executed.
function call(key, name, json, references = {}, state = {}) {
  const node = flow(key).nodes.find(n => n.name === name);
  const fn = new Function('$input', '$', '$getWorkflowStaticData', '$execution', node.parameters.jsCode);
  return fn(input(json), ref => input(references[ref]), () => state, {mode: 'production'}).map(x => x.json);
}

for (const [key, budget] of Object.entries(budgets)) {
  test(key + ' has a connected, inactive graph and one bounded paid request', () => {
    const w = flow(key);
    assert.equal(w.active, false);
    assert.deepEqual(w.pinData ?? {}, {});
    assert.equal(new Set(w.nodes.map(n => n.id)).size, w.nodes.length);
    const names = new Set(w.nodes.map(n => n.name));
    assert.equal(names.size, w.nodes.length);
    const triggers = w.nodes.filter(n => n.type.endsWith('Trigger'));
    assert.equal(triggers.length, key === 'rss' ? 2 : 1);
    const seen = new Set(triggers.map(n => n.name));
    for (const name of seen) {
      assert.ok(names.has(name));
      for (const edge of (w.connections[name]?.main ?? []).flat()) seen.add(edge.node);
    }
    let posts = 0;
    for (const n of w.nodes) {
      assert.ok(n.type.startsWith('n8n-nodes-base.'));
      assert.ok(!n.credentials);
      if (!n.type.endsWith('.stickyNote')) assert.ok(seen.has(n.name), n.name);
      if (!n.type.endsWith('.httpRequest')) continue;
      const p = n.parameters;
      assert.match(p.url, /^=?https:\/\/api\.apify\.com\/v2\//);
      assert.equal(p.authentication, 'genericCredentialType');
      assert.equal(p.genericAuthType, 'httpHeaderAuth');
      assert.equal(p.options.redirect.redirect.followRedirects, false);
      // Keep arrays in one item under json.body, including an empty result.
      const response = p.options.response.response;
      assert.equal(response.responseFormat, 'json');
      assert.equal(response.fullResponse ?? false, wrappedResponses.has(n.name), n.name);
      assert.ok(!n.retryOnFail);
      if (p.method === 'POST') {
        posts++;
        const url = new URL(p.url);
        for (const pair of p.queryParameters?.parameters ?? []) url.searchParams.set(pair.name, pair.value);
        assert.equal(Number(url.searchParams.get('maxTotalChargeUsd')), budget);
      }
    }
    assert.equal(posts, 1);
  });
}

test('Price report separates additions and removals and flags incomplete pages', () => {
  const summary = {
    totals: {added: 1, removed: 1, changed: 1, unchanged: 1},
    eligible: 3, emitted: 3, offset: 0, nextOffset: null, truncated: false, budgetLimited: false,
    jsonUrl: 'https://api.apify.com/v2/key-value-stores/ExampleStore00001/records/changes.json',
  };
  const nodes = {'Read comparison summary': call('prices', 'Read comparison summary', summary)[0]};
  assert.ok(!nodes['Read comparison summary'].jsonUrl);
  const body = [
    {status: 'changed', before: {sku: 'A42', price: 25}, after: {sku: 'A42', price: 20},
      deltas: {price: {absolute: -5, percent: -20}}},
    {status: 'added', after: {sku: 'D35', price: 18}},
    {status: 'removed', before: {sku: 'C27', price: 50}},
  ];
  const report = () => call('prices', 'Supplier price report', {body}, nodes)[0];
  assert.equal(report().priceDrops[0].percent, -20);
  assert.equal(report().newProducts[0].sku, 'D35');
  assert.equal(report().missingProducts[0].sku, 'C27');
  assert.equal(report().complete, true);
  Object.assign(nodes['Read comparison summary'], {eligible: 4, truncated: true, nextOffset: 3});
  assert.equal(report().complete, false);
  body.pop();
  assert.throws(report, /number of returned rows/);
});

test('PDF chunks keep citations and reject missing pages', () => {
  const settings = flow('pdf').nodes.find(n => n.name === 'Choose PDF and pages').parameters;
  const fields = Object.fromEntries(settings.assignments.assignments.map(x => [x.name, x.value]));
  const nodes = {'Prepare PDF request': call('pdf', 'Prepare PDF request', fields)[0]};
  const body = [{page: 2, method: 'ocr', text: 'Поставка принята'}, {page: 1, method: 'native', text: 'Packing list'}];
  const chunks = () => call('pdf', 'Build Markdown chunks', {body}, nodes);
  assert.equal(chunks()[1].chunkId, 'packing-list-demo:p2:c1');
  assert.match(chunks()[1].markdown, /Поставка принята/);
  body.pop();
  assert.throws(chunks, /Missing pages/);
});

test('A feed checkpoint survives a quiet second execution', () => {
  const settings = JSON.parse(flow('rss').nodes.find(n => n.name === 'Feed settings').parameters.jsonOutput);
  const state = {};
  const id = 'a'.repeat(64);
  const nodes = {
    'Check completed run': {runId: 'test'},
    'Read state.json': {version: 1, seen: [id]},
    'Read source report': {emitted: 1, successfulFeeds: 2, sources: [{status: 'ok'}, {status: 'ok'}]},
  };
  const prepare = () => call('rss', 'Prepare feed input', settings, nodes, state)[0];
  const digest = body => call('rss', 'Build digest and checkpoint', {body}, nodes, state)[0];
  nodes['Prepare feed input'] = prepare();
  assert.equal(digest([{id, title: 'Release', url: 'https://example.org/release'}]).newCount, 1);
  nodes['Prepare feed input'] = prepare();
  assert.deepEqual(nodes['Prepare feed input'].input.previousState.seen, [id]);
  nodes['Read source report'].emitted = 0;
  assert.equal(digest([]).newCount, 0);
});

const store = 'https://api.apify.com/v2/key-value-stores/example/records/';
test('Video shots are sorted and a shot starting at 3s falls outside the opening', () => {
  const body = [2, 1].map(index => ({
    index, startSeconds: (index - 1) * 3, durationSeconds: 3, endSeconds: index * 3,
    timecode: index === 1 ? '00:00.000' : '00:03.000', imageUrl: store + index + '.jpg',
    sheetUrl: store + 'sheet.jpg', archiveUrl: store + 'frames.zip', markersUrl: store + 'markers.csv',
  }));
  const shots = call('video', 'Review storyboard', {body, statusCode: 201});
  assert.deepEqual(shots.map(s => s.startsInFirst3s), [true, false]);
});

test('The ZIP report counts a repeated URL once', () => {
  const body = [
    {index: 1, status: 'saved', sha256: 'e'.repeat(64), entry: 'a.pdf', sizeBytes: 12},
    {index: 2, status: 'duplicate_url', duplicateOf: 1},
  ].map(row => ({archiveUrl: store + 'archive.zip', host: 'example.org', ...row}));
  const [report] = call('zip', 'Review download report', {body, statusCode: 201});
  assert.equal(report.saved, 1);
  assert.equal(report.skippedCount, 1);
  assert.equal(report.nextKnownHashes.length, 1);
});

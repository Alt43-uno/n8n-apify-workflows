// Offline tests for the exported n8n Code nodes. No credentials or network access.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const workflow = require('./workflow.json');
const nodes = Object.fromEntries(workflow.nodes.map(n => [n.name, n.parameters]));
const item = json => ({first: () => ({json})});

function evaluate(name, input, outputs) {
  const fn = new Function('$input', '$', nodes[name].jsCode);
  return fn(item(input), key => item(outputs[key]))[0].json;
}

const id = 'a'.repeat(64);
const release = {id, title:'Version 1.0', url:'https://pypi.org/project/apify/1.0/'};
function prepare(body, emitted, seen) {
  return evaluate('Prepare release rows', body, {
    'Prepare feed input': {spreadsheetId:'demo', allowedLinkHosts:['pypi.org'],
      input:{maxItems:5,previousState:{seen:[]}}},
    'Check completed run': {runId:'runExample'},
    'Read source report': {successfulFeeds:1,sources:[{sourceIndex:1,status:'ok'}],emitted},
    'Read state.json': {version:1,seen}
  });
}
const report = (output, updates) => evaluate('Delivery report', {updates}, {'Prepare release rows':output});

test('A quiet poll reaches the report and skips the append', () => {
  assert.equal(nodes['Read new entries'].options.response.response.fullResponse, true);
  const rows = prepare({body:[]}, 0, []);
  assert.deepEqual(rows.values, []);
  assert.equal(nodes['Any new releases'].conditions.conditions[0].leftValue, '={{ $json.values.length > 0 }}');
  assert.deepEqual(workflow.connections['Any new releases'].main.map(branch => branch.map(edge => edge.node)),
    [['Append Releases'],['Delivery report']]);
  assert.equal(report(rows).status, 'no_new_rows');
});

test('A missing array and an incomplete response must stop the workflow', () => {
  assert.throws(() => prepare({}, 0, []), /disagree/);
  assert.throws(() => prepare({body:[]}, 1, [id]), /disagree/);
  assert.throws(() => prepare({body:[release]}, 1, []), /checkpoint/);
});

test('A successful write must acknowledge the exact row values', () => {
  const rows = prepare({body:[release]}, 1, [id]);
  assert.equal(rows.values.length, 1);
  const result = report(rows,{updatedRows:1,updatedData:{values:rows.values}});
  assert.equal(result.status, 'saved');
  assert.throws(() => report(rows,{updatedRows:1,updatedData:{values:[['changed']]}}), /Unconfirmed/);
});

test('Publisher text cannot opt into a spreadsheet formula or a different link host', () => {
  const row = prepare({body:[{...release,title:'  =42',url:'https://other.example.com/'}]},1,[id]);
  assert.equal(row.values[0][3], "'=42");
  assert.equal(row.values[0][4], '');
});

// Offline contract tests for the actual n8n Code nodes. No credentials or network.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const workflow = require('./workflow.json');
const node = name => workflow.nodes.find(n => n.name === name);
const csv = name => fs.readFileSync(path.join(__dirname, 'samples', name+'.csv'), 'utf8').trim().split(/\r?\n/).map(line => line.split(','));
const cfg = {spreadsheetId:'sample_sheet_01', folderId:'sample_folder_01', allowedHosts:['images.supplier.test'], runActors:true};
const tables = () => ({spreadsheetId:cfg.spreadsheetId, valueRanges:['Catalog','PhotoState','Hashes'].map(name => ({values: csv(name).map(r => r.map(x => x.replace('supplier.example','supplier.test')))}))});
const url = n => tables().valueRanges[0].values[n][1];
const hash = c => c.repeat(64);
const driveId = 'sample_file_01';
const entry = c => 'files/'+hash(c)+'.bin';
const ap = 'https://api.apify.com/v2/key-value-stores/ExampleStore00001/records/';
function run(name, input, prev={}) {
  const steps = {'Check settings':cfg, ...prev};
  const f = new Function('$input', '$', node(name).parameters.jsCode);
  return f({first: () => ({json:input})}, key => ({first: () => ({json:steps[key]})}))[0].json;
}
function initial() {
  const t = tables();
  const data = run('Validate snapshots', t);
  const totals = {added:3, changed:0, removed:0, unchanged:0};
  const result = {previous:{rows:0},current:{rows:3},totals,offset:0,emitted:3,eligible:3,truncated:false,budgetLimited:false,nextOffset:null,jsonUrl:ap+'changes.json'};
  const steps = {'Validate snapshots':data};
  steps['Check Diff'] = run('Check Diff', result, steps);
  const body = data.diffInput.currentRows.map(after => ({status:'added',before:null,after}));
  steps['Plan photo checks'] = run('Plan photo checks', {body}, steps);
  return {t, steps, result};
}
const saved = (index,c) => ({index,status:'saved',entry:entry(c),sha256:hash(c),sizeBytes:20,contentType:'image/png'});
function reconcile(steps, rows) {
  const saved = rows.filter(r => r.status === 'saved').length;
  const statusCounts = {};
  for (const r of rows) statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
  steps['Check ZIP'] = run('Check ZIP', {requested:rows.length, saved, savedBytes:saved*20, archiveBytes:1000, statusCounts, archiveUrl:ap+'archive.zip',manifestUrl:ap+'manifest.json'},steps);
  return steps['Reconcile SKUs'] = run('Reconcile SKUs', {body:rows}, steps);
}
function firstWrite() {
  const {t, steps} = initial();
  const rows = [saved(1,'a'),saved(2,'b'),{...saved(3,'b'),status:'duplicate_url',duplicateOf:2}];
  reconcile(steps,rows);
  const write = run('Build update',{driveFileId:driveId,result:'uploaded'},steps);
  const [state,registry] = write.body.data;
  t.valueRanges[1].values.push(...state.values.filter(r => r[0]));
  t.valueRanges[2].values.push(...registry.values);
  return {write, t, steps};
}

test('Inactive, read-only defaults and fixed credential destinations', () => {
  assert.equal(workflow.active,false);
  assert.equal(JSON.parse(node('Settings').parameters.jsonOutput).runActors,false);
  for (const n of workflow.nodes.filter(n => n.type.endsWith('.httpRequest'))) {
    assert.equal(n.credentials,undefined);
    assert.equal(n.retryOnFail,false);
    const p = n.parameters;
    assert.equal(p.options.redirect.redirect.followRedirects,false);
    if (p.genericAuthType === 'httpHeaderAuth') {
      assert.match(p.url,/^=?https:\/\/api\.apify\.com\/v2\//);
      if (p.method === 'POST') assert.match(p.url,/maxTotalChargeUsd=0\.0[12]$/);
    } else if (p.nodeCredentialType === 'googleDriveOAuth2Api') assert.match(p.url,/^=?https:\/\/www\.googleapis\.com\//);
    else {
      assert.equal(p.nodeCredentialType,'googleSheetsOAuth2Api');
      assert.match(p.url,/^=?https:\/\/sheets\.googleapis\.com\//);
    }
  }
});

test('Preview accepts the sample workbook but a paid run rejects the reserved host', () => {
  const t = tables();
  t.valueRanges[0].values = csv('Catalog');
  const settings = {...cfg, allowedHosts:['images.supplier.example'],runActors:false};
  const preview = run('Validate snapshots', t, {'Check settings':settings});
  assert.equal(run('Preview only',preview).currentSKUs,3);
  assert.throws(() => run('Validate snapshots',t,{'Check settings':{...settings,runActors:true}}));
});

test('Empty snapshots, duplicates, oversized inputs and private links stop before Apify', () => {
  for (const bad of [[], [['A',url(1)],['A',url(2)]], Array.from({length:9},(_,i) => ['A'+i,url(1)]),
    [['A',url(1)+'?token=test']], [['A','https://user@images.supplier.test/photo.jpg']], [['A','https://127.0.0.1/a.jpg']],[[42,url(1)]]]) {
    const t=tables(); t.valueRanges[0].values.splice(1,3,...bad);
    assert.throws(() => run('Validate snapshots',t));
  }
  const t=tables();
  for (let i=0; i<498; i++) t.valueRanges[2].values.push([String(i).padStart(64,'0'),driveId,'image/jpeg']);
  assert.throws(() => run('Validate snapshots',t),/capacity/);
});

test('Partial Diff, missing changes and untrusted record URLs fail closed', () => {
  const {steps,result} = initial();
  for (const bad of [{truncated:true},{budgetLimited:true},{emitted:1},{jsonUrl:'https://invalid.example/changes.json'}])
    assert.throws(() => run('Check Diff',{...result,...bad},steps));
  assert.throws(() => run('Plan photo checks',{body:[]},steps));
});

test('Shared URL records one file for both SKUs and idle runs skip Drive', () => {
  const {write,t,steps} = firstWrite();
  assert.equal(write.body.valueInputOption,'RAW');
  assert.equal(write.body.data[1].values.length,2);
  assert.equal(write.report.rows[2].entry,entry('b'));
  steps['Validate snapshots'] = run('Validate snapshots',t);
  steps['Plan photo checks'].changes=[];
  const r = reconcile(steps,['a','b','b'].map((c,i) => ({...saved(i+1,c),status:i===2?'duplicate_url':'unchanged',duplicateOf:i===2?2:null})));
  assert.equal(r.needsDrive,false);
  assert.equal(run('Build update',r,steps).body.data.length,1);
});

test('Same URL, new bytes, duplicate content and retry preserve the last good version', () => {
  const {t,steps} = firstWrite();
  steps['Validate snapshots'] = run('Validate snapshots',t);
  steps['Plan photo checks'].changes=[];
  const r = reconcile(steps,[saved(1,'c'),{index:2,status:'timeout',sha256:''},{index:3,status:'duplicate_url',duplicateOf:2,sha256:''}]);
  assert.deepEqual(r.output.map(x=>x[6]),['changed','retry','retry']);
  assert.equal(r.output[1][2],hash('b'));
  assert.throws(() => run('Build update',{},steps));
  const other = reconcile(steps,[saved(1,'c'),{...saved(2,'c'),status:'duplicate_content',duplicateOf:1},{...saved(3,'c'),status:'duplicate_url',duplicateOf:2}]);
  assert.equal(other.newFiles.length,1);
  assert.equal(other.output[2][4],entry('c'));
});

test('An exhausted ZIP budget does not advance failed SKUs', () => {
  const {steps} = initial();
  const r = reconcile(steps,[saved(1,'c'),{index:2,status:'budget'},{index:3,status:'duplicate_url',duplicateOf:2}]);
  const write = run('Build update',{driveFileId:driveId,result:'uploaded'},steps);
  assert.equal(write.report.complete,false);
  assert.equal(write.report.retry.length,2);
  assert.equal(r.output[1][2],'');
  assert.equal(write.body.data[1].values.length,1);
});

test('Refuse malformed manifests and unsupported files', () => {
  const {steps} = initial();
  for (const bad of [{index:3},{contentType:'application/pdf'},{sha256:'bad'},{status:'unchanged'}]) {
    assert.throws(() => reconcile(steps,[{...saved(1,'a'),...bad},saved(2,'b'),{...saved(3,'b'),status:'duplicate_url',duplicateOf:2}]));
  }
});

test('A prior matching Drive upload is reusable only with its original checksum', () => {
  const steps = {'Fingerprint file set':{batchHash:hash('a')}, 'Check ZIP':{savedBytes:20}};
  const file = {name:'catalog-'+hash('a')+'.zip',id:driveId,size:'1030',mimeType:'application/zip',appProperties:{catalogSet:hash('a'),catalogZip:hash('b')},sha256Checksum:hash('b')};
  assert.equal(run('Check existing ZIP',{files:[file]},steps).upload,false);
  assert.throws(() => run('Check existing ZIP',{files:[file,file]},steps));
  assert.throws(() => run('Check existing ZIP',{files:[{...file,sha256Checksum:hash('c')}]},steps));
});

test('A changed spreadsheet blocks the write', () => {
  const {steps,t} = initial();
  t.valueRanges[0].values.pop();
  assert.throws(() => run('Detect concurrent edits',t,steps),/changed/);
});

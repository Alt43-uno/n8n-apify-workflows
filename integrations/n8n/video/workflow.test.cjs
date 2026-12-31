// Offline tests. Only the exported JavaScript nodes run. No HTTP requests.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const workflow = require('./workflow.json');
const nodes = Object.fromEntries(workflow.nodes.map(node => [node.name, node]));
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const mock = json => ({ first: () => ({ json }) });
const config = { spreadsheetId:'ExampleSheetID', folderId:'ExampleFolderID', sheetTab:'VideoQueue', hosts:['media.example.org'] };
const header = ['job_id','source_url','max_frames','status','run_id','file_id','drive_url','note'];
const row = ['sample', 'https://media.example.org/sample.mp4', '10', 'READY'];
const runId = 'ExampleRun1234567', fileId = 'ExampleFile123456';
const run = { id:runId, actId:'BfEm6Me4APQqgBAar', defaultKeyValueStoreId:'ExampleStoreID', defaultDatasetId:'ExampleDatasetID' };
async function call(name, json, refs={}, bytes) {
  const fn = new AsyncFunction('$input','$','$execution',nodes[name].parameters.jsCode);
  const helpers = {
    prepareBinaryData: async (data,fileName,mimeType) => ({data,fileName,mimeType}),
    getBinaryDataBuffer: async () => bytes,
  };
  return fn.call({ helpers },mock(json),ref => mock(refs[ref]),{id:'offline'});
}
const choose = (...rows) => call('Select one job',{values:[header,...rows]},{'Validate settings':config});
const first = async () => (await choose(row))[0].json;

test('manual only, no embedded credentials, one capped Apify start and no retries', () => {
  assert.equal(workflow.active,false);
  assert.deepEqual(workflow.nodes.filter(n => n.type.endsWith('Trigger')).map(n => n.name),['Run one job']);
  const starts = workflow.nodes.filter(n => n.parameters.method === 'POST' && n.name.startsWith('Apify'));
  assert.equal(starts.length,1);
  assert.equal(new URL(starts[0].parameters.url).searchParams.get('maxTotalChargeUsd'),'0.02');
  for (const node of workflow.nodes.filter(n => n.type.endsWith('httpRequest'))) {
    assert.equal(node.credentials,undefined);
    assert.equal(node.retryOnFail,false);
    assert.equal(node.parameters.options.redirect.redirect.followRedirects,false);
    assert.match(node.parameters.url,/^=?https:\/\/(?:api\.apify\.com|(?:www|sheets)\.googleapis\.com)\//);
  }
});

test('skip held and completed jobs, block stale locks and duplicate requests',async () => {
  assert.deepEqual(await choose([...row.slice(0,3),'HOLD'],[...row.slice(0,3),'DONE']),[]);
  await assert.rejects(choose([...row.slice(0,3),'RUNNING']),/locked/);
  await assert.rejects(choose([...row,runId]),/READY/);
  await assert.rejects(choose(row,['other',...row.slice(1)]),/Duplicate/);
  await assert.rejects(choose(row,row),/unique/);
});

test('reject unapproved sources and excessive selections before spending',async () => {
  for (const url of ['http://media.example.org/x','https://media.example.org.attacker.org/x','https://media.example.org/x?key=secret','https://media.example.org@attacker.org/x','https://127.0.0.1/x']) {
    await assert.rejects(choose([row[0],url,...row.slice(2)]),/HTTPS/);
  }
  for (const value of ['', '0', '-2','11']) await assert.rejects(choose([...row.slice(0,2),value,'READY']));
  const job = await first();
  assert.equal(job.start,true);
  assert.deepEqual(job.input,{videoUrl:row[1],maxFrames:10,mode:'scenes',sceneThreshold:0.16});
});

test('resume CHECK ahead of READY without starting a second run',async () => {
  const check = ['resume','demo','8','CHECK',runId,fileId,'','Waiting'];
  const job = (await choose(row,check))[0].json;
  assert.equal(job.start,false);
  assert.equal(job.row,3);
  const refs = {'Select one job':job};
  const saved = (await call('Resume saved run',{values:[check]},refs))[0].json;
  const inspect = status => call('Inspect run',{data:{...run,status}},{'Resume saved run':saved});
  assert.equal((await inspect('RUNNING'))[0].json.status,'CHECK');
  assert.equal((await inspect('FAILED'))[0].json.status,'REVIEW');
  assert.equal((await inspect('SUCCEEDED'))[0].json.finished,true);
  await assert.rejects(call('Match run input',{},{'Inspect run':saved}),/different input/);
});

test('check row ownership before charging and verify the reserved Drive file on retry',async () => {
  const job = await first();
  const claim = (await call('Prepare claim',{ids:[fileId]},{'Select one job':job}))[0].json;
  const refs = {'Prepare claim':claim};
  const locked = [...row.slice(0,3),...claim.values[0]];
  assert.deepEqual((await call('Verify lock',{values:[locked]},refs))[0].json.input,job.input);
  await assert.rejects(call('Verify lock',{values:[row]},refs),/worker/);
  const results = {'Match run input':{...job,fileId,runId}};
  const build = bytes => call('Build Drive upload',{},results,bytes);
  await assert.rejects(build(Buffer.from('bad image')),/JPEG/);
  const bytes = Buffer.from([255,216,255,...Buffer.alloc(60),255,217]);
  const upload = (await build(bytes))[0];
  assert.equal(upload.json.status,'DONE');
  assert.ok(upload.binary.data.data.includes(bytes));
  assert.equal(upload.json.meta.mimeType,'image/jpeg');
  const replay = await call('Accept upload or conflict',{statusCode:409},{'Build Drive upload':upload.json});
  const meta = {...upload.json.meta,trashed:false,size:upload.json.size};
  const existing = {'Accept upload or conflict':replay[0].json};
  const final = (await call('Verify Drive file',meta,existing))[0].json;
  assert.equal(final.link,'https://drive.google.com/file/d/'+fileId+'/view');
  await assert.rejects(call('Verify Drive file',{...meta,appProperties:{}},existing),/differs/);
});

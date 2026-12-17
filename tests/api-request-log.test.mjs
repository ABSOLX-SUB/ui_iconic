import test from 'node:test';
import assert from 'node:assert/strict';

import {
  validateApiRequestLogs,
  getApiRequestLogs
} from '../Main Web/assets/platform-ui/api-request-log-client.js';

globalThis.window = new EventTarget();

const {initApiWorkspace} = await import(
  '../Main Web/assets/platform-ui/api-workspace.js'
);

const record = {
  id: 'log-1',
  requestId: 'request-1',
  service: 'tts',
  method: 'POST',
  endpoint: '/v1/text-to-speech',
  statusCode: 200,
  durationMs: 150,
  errorCode: null,
  createdAt: '2026-12-17T10:00:00.000Z'
};

test('Request logs: valid response', () => {
  assert.deepEqual(
    validateApiRequestLogs({items:[record]}),
    {items:[record]}
  );
});

test('Request logs: empty response', () => {
  assert.deepEqual(
    validateApiRequestLogs({items:[]}),
    {items:[]}
  );
});

test('Request logs: unexpected fields excluded', () => {
  const result = validateApiRequestLogs({
    items:[{
      ...record,
      apiKeyId:'private-key-id',
      workspaceId:'private-workspace',
      text:'private-content'
    }]
  });

  assert.deepEqual(result.items[0], record);
});

for (const [name, value] of [
  ['invalid service', {...record,service:'unknown'}],
  ['invalid endpoint', {...record,endpoint:'/other'}],
  ['invalid method', {...record,method:'GET'}],
  ['invalid status', {...record,statusCode:999}],
  ['negative duration', {...record,durationMs:-1}],
  ['invalid timestamp', {...record,createdAt:'invalid'}],
  ['invalid identifier', {...record,id:'<script>'}],
  ['invalid error code', {...record,statusCode:500,errorCode:'PRIVATE'}],
  ['missing error code', {...record,statusCode:500}],
  ['unexpected success error', {...record,errorCode:'INTERNAL_ERROR'}]
]) {
  test('Request logs: rejects ' + name, () => {
    assert.throws(() =>
      validateApiRequestLogs({items:[value]})
    );
  });
}

test('Request logs: rejects duplicate IDs', () => {
  assert.throws(() =>
    validateApiRequestLogs({items:[record,record]})
  );
});

test('Request logs: rejects more than 100 records', () => {
  assert.throws(() =>
    validateApiRequestLogs({
      items:Array.from({length:101},(_,i)=>({
        ...record,id:'log-'+i
      }))
    })
  );
});

test('Request logs: valid failed request', () => {
  const failed = {
    ...record,
    statusCode:503,
    errorCode:'SERVICE_UNAVAILABLE'
  };

  assert.deepEqual(
    validateApiRequestLogs({items:[failed]}),
    {items:[failed]}
  );
});

test('Request logs: actual client uses Platform proxy', async (t) => {
  const original = globalThis.fetch;
  t.after(() => {globalThis.fetch = original;});

  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/api/platform/v1/api-logs');
    assert.equal(options.credentials, 'same-origin');
    assert.equal(options.cache, 'no-store');
    assert.equal(options.method ?? 'GET', 'GET');

    return new Response(
      JSON.stringify({items:[record]}),
      {
        status:200,
        headers:{'content-type':'application/json'}
      }
    );
  };

  assert.deepEqual(
    await getApiRequestLogs(),
    {items:[record]}
  );
});

function dashboard(state) {
  return initApiWorkspace({
    config:{},
    icon:()=> '',
    esc:value=>String(value)
      .replaceAll('&','&amp;')
      .replaceAll('<','&lt;')
      .replaceAll('>','&gt;'),
    copy:()=>{},
    readKeys:()=>[],
    readAnalytics:()=>({}),
    readApiRequestLogs:()=>state,
    refreshApiRequestLogs:async()=>{}
  }).views['api-logs']();
}

test('Dashboard: loading state', () => {
  assert.match(
    dashboard({loading:true}),
    /Loading request logs/
  );
});

test('Dashboard: empty state', () => {
  assert.match(
    dashboard({data:{items:[]}}),
    /No API requests recorded yet/
  );
});

test('Dashboard: escaped error state', () => {
  const html = dashboard({error:'<private-error>'});
  assert.ok(html.includes('&lt;private-error&gt;'));
  assert.ok(!html.includes('<private-error>'));
});

test('Dashboard: renders actual request metadata', () => {
  const html = dashboard({data:{items:[record]}});

  for (const value of [
    'request-1',
    'Text to speech',
    '/v1/text-to-speech',
    '200',
    '150 ms',
    'aw-refresh-logs'
  ]) {
    assert.ok(html.includes(value));
  }
});

test('Dashboard: renders actual failed request', () => {
  const html = dashboard({
    data:{items:[{
      ...record,
      statusCode:503,
      errorCode:'SERVICE_UNAVAILABLE'
    }]}
  });

  assert.ok(html.includes('503'));
  assert.ok(html.includes('SERVICE_UNAVAILABLE'));
  assert.ok(html.includes('Server error'));
});

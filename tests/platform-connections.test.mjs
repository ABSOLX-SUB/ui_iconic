import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {platformProxy} from '../server/platform-proxy.mjs';
import {createRecordStore, recordPayload} from '../Main Web/assets/platform-ui/workspace-record-client.js';
import {contactPayload, salesPayload} from '../Main Web/assets/platform-ui/public-request-client.js';
import {getConversation} from '../Main Web/assets/platform-ui/conversation-client.js';
import {validateApiRequestLogs} from '../Main Web/assets/platform-ui/api-request-log-client.js';
import {bindEnterprise} from '../Main Web/assets/platform-ui/enterprise.js';

// Asks the proxy about a route without contacting Platform: 413 means the route is
// allowed (the body is too large), 404 means it is blocked.
function allowed(method, path) {
  const res = {headersSent: false, writeHead(status) { this.status = status; }, end() {}};
  platformProxy(Object.assign(new EventEmitter(), {
    url: '/api/platform' + path,
    method,
    socket: {remoteAddress: '127.0.0.1'},
    headers: {host: 'localhost:5173', origin: 'http://localhost:5173', 'content-length': '99999999'}
  }), res);
  return res.status === 413;
}

test('proxy opens only the connected Platform functions', () => {
  for (const kind of ['tickets', 'leads', 'product-sheets', 'campaigns']) {
    assert.ok(allowed('POST', '/v1/' + kind));
    for (const method of ['GET', 'PATCH', 'DELETE']) assert.ok(allowed(method, `/v1/${kind}/abc-1`));
  }
  for (const [method, path] of [
    ['POST', '/v1/contact/requests'], ['POST', '/v1/sales/requests'],
    ['PATCH', '/v1/workspace/settings'], ['DELETE', '/v1/workspace/members/u1'],
    ['POST', '/v1/workspace/invitations'], ['PATCH', '/v1/support/tickets/SUP-1'],
    ['PATCH', '/v1/admin/users/u1/role'], ['PATCH', '/v1/admin/token-packs/pack_1'], ['GET', '/v1/voices']
  ]) assert.ok(allowed(method, path), method + path);
  for (const [method, path] of [
    ['DELETE', '/v1/admin/users/u1'], ['PUT', '/v1/tickets/abc'], ['GET', '/v1/tickets/a/b'],
    ['POST', '/v1/payments/payhere/notify'], ['POST', '/v1/admin/buyers']
  ]) assert.equal(allowed(method, path), false, method + path);
});

test('record payload keeps accepted fields and lets a field be cleared', () => {
  assert.deepEqual(
    recordPayload('product-sheets', {id: 'x', name: 'Room', rate: '15000', from: 'a', to: 'b', description: '', updated: 'z'}),
    {name: 'Room', rate: 15000, from: 'a', to: 'b', description: ''}
  );
  assert.deepEqual(recordPayload('campaigns', {name: 'A', contacts: [{phone: '1'}], status: 'Draft'}), {name: 'A', status: 'Draft'});
});

test('record store loads once, saves, removes and reports failures', async () => {
  let loads = 0, changes = 0;
  const client = {
    list: async () => { loads++; return [{id: '1', name: 'Old'}]; },
    create: async (_kind, record) => { if (record.name === 'bad') throw new Error('refused'); return {...record, id: 'n-' + record.name}; },
    update: async (_kind, id, record) => ({...record, id}),
    remove: async () => ({})
  };
  const store = createRecordStore({enabled: true, onChange: () => changes++, client});

  store.ensure('leads'); store.ensure('leads');
  await new Promise(setImmediate);
  assert.equal(loads, 1); assert.equal(changes, 1); assert.equal(store.status('leads'), 'ready');

  await store.save('leads', {name: 'New name'}, '1');
  assert.deepEqual(store.items('leads').map(x => x.name), ['New name']);
  await store.remove('leads', '1');
  assert.deepEqual(store.items('leads'), []);

  const failed = await store.importLocal('leads', [{name: 'good'}, {name: 'bad'}]);
  assert.deepEqual(failed.map(f => f.record.name), ['bad']);
  assert.deepEqual(store.items('leads').map(x => x.id), ['n-good']);

  const broken = createRecordStore({enabled: true, onChange() {}, client: {list: async () => { throw new Error('offline'); }}});
  broken.ensure('tickets'); await new Promise(setImmediate); broken.ensure('tickets');
  assert.equal(broken.status('tickets'), 'error'); assert.equal(broken.error('tickets'), 'offline');

  assert.equal(createRecordStore({enabled: false, onChange() {}}).handles('leads'), false);
  assert.equal(store.handles('orders'), false);
});

test('website forms match the format Platform accepts', () => {
  const contact = new FormData();
  for (const [k, v] of Object.entries({name: ' Nimal ', email: 'a@b.lk', company: '', service: 'Voice API', message: 'Hi'})) contact.set(k, v);
  assert.deepEqual(contactPayload(contact, 'Starter'), {name: 'Nimal', email: 'a@b.lk', company: '', service: 'Voice API', message: 'Selected offering: Starter\n\nHi'});

  const sales = new FormData();
  for (const [k, v] of Object.entries({organization: 'Bank', email: 'a@b.lk', sector: 'Banking', volume: '10,000–50,000', hosting: 'Recommend a deployment', timeline: '', requirements: ''})) sales.set(k, v);
  sales.append('languages', 'Sinhala'); sales.append('languages', 'Tamil');
  const payload = salesPayload(sales, 'id-1');
  assert.equal(payload.volume, '10,000-50,000');
  assert.deepEqual(payload.languages, ['Sinhala', 'Tamil']);
  assert.deepEqual(payload.priorities, []);
});

test('call summary is shown only when it is finished', async () => {
  const original = globalThis.fetch;
  const body = {sessionId: 's1', agentName: 'A', language: 'si', status: 'completed', startedAt: '2026-12-31T00:00:00Z', endedAt: null, durationSeconds: 1, llmTokensUsed: 1, transcript: [], summary: 'Asked for hours.', outcome: 'resolved', followUpActions: [{type: 'lead', reason: 'Call back'}]};
  try {
    globalThis.fetch = async () => Response.json({...body, analysisStatus: 'completed'});
    const done = await getConversation('s1');
    assert.equal(done.summary, 'Asked for hours.');
    assert.deepEqual(done.followUpActions, ['Lead: Call back']);
    globalThis.fetch = async () => Response.json({...body, analysisStatus: 'processing'});
    const waiting = await getConversation('s1');
    assert.equal(waiting.summary, null); assert.equal(waiting.outcome, null); assert.deepEqual(waiting.followUpActions, []);
  } finally { globalThis.fetch = original; }
});

test('request log accepts a request refused for low balance', () => {
  const {items} = validateApiRequestLogs({items: [{
    id: 'log-1', requestId: 'req-1', service: 'tts', method: 'POST', endpoint: '/v1/text-to-speech',
    statusCode: 402, durationMs: 12, errorCode: 'INSUFFICIENT_BALANCE', createdAt: '2026-12-31T11:00:00.000Z'
  }]});
  assert.equal(items[0].errorCode, 'INSUFFICIENT_BALANCE');
});

test('one click sends one Enterprise request when the page is bound twice', async t => {
  const node = () => Object.assign(new EventTarget(), {disabled: false, focus() {}, setCustomValidity() {}});
  const button = node(), form = node(), review = node();
  review.querySelector = () => ({});
  form.querySelector = node;
  const parts = {'.en-page': {}, '[data-en-send]': button, '[data-en-status]': {}, '#en-brief': form, '#en-review': review};
  const root = {querySelector: selector => parts[selector] || null, querySelectorAll: () => []};
  let sent = 0;
  t.mock.method(globalThis, 'fetch', async () => { sent += 1; return new Response('{}', {status: 202, headers: {'content-type': 'application/json'}}); });
  const RealFormData = globalThis.FormData;
  globalThis.FormData = class extends RealFormData {
    constructor() { super(); this.append('organization', 'Demo Bank'); this.append('languages', 'Sinhala'); }
  };
  try {
    bindEnterprise(root);
    bindEnterprise(root);
    form.dispatchEvent(new Event('submit', {cancelable: true}));
    button.dispatchEvent(new Event('click'));
    await new Promise(resolve => setTimeout(resolve, 20));
  } finally {
    globalThis.FormData = RealFormData;
  }
  assert.equal(sent, 1);
});

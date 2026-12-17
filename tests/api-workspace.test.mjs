import test from 'node:test';
import assert from 'node:assert/strict';
import {apiSnippet,initApiWorkspace} from '../Main Web/assets/platform-ui/api-workspace.js';
import {escapeHTML} from '../Main Web/core.js';
const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;

function executableSnippet(snippet) {
  const statement = 'import { readFile, writeFile } from "node:fs/promises";';
  assert.ok(snippet.includes(statement));
  return snippet.replace(statement, '');
}

test('TTS example sends the Platform v1 contract', async () => {
  const text = 'Hello. It is "your" voice.\nNew line <script> & more';
  let captured;
  let output;

  const snippet = apiSnippet('tts', 'javascript', text, 1, 'wav');

  await new AsyncFunction(
    'fetch', 'process', 'readFile', 'writeFile',
    executableSnippet(snippet)
  )(
    async (url, options) => {
      captured = { url, ...options };
      return {
        ok: true,
        json: async () => ({
          audioBase64: Buffer.alloc(44).toString('base64'),
          audioFormat: 'wav',
          tokensUsed: 0
        }),
        headers: new Headers({ 'content-type': 'audio/wav' })
      };
    },
    { env: { ICORENIC_API_KEY: 'test-placeholder' } },
    async () => { throw new Error('Unexpected read'); },
    async (...args) => { output = args; }
  );

  assert.match(captured.url, /\/v1\/text-to-speech$/);
  assert.equal(captured.method, 'POST');
  assert.equal(captured.headers.Authorization, 'Bearer test-placeholder');
  assert.equal(captured.headers['Content-Type'], 'application/json');

  const body = JSON.parse(captured.body);
  assert.equal(body.text, text);
  assert.equal(body.language, 'si');
  assert.equal(body.voiceId, 'default');
  assert.ok(output);
});

test('STT example sends Base64 WAV using the Platform v1 contract', async () => {
  let captured;
  const recording = Buffer.alloc(44);
  recording.write('RIFF', 0);
  recording.write('WAVE', 8);

  await new AsyncFunction(
    'fetch', 'process', 'readFile', 'writeFile',
    executableSnippet(apiSnippet('stt'))
  )(
    async (url, options) => {
      captured = { url, ...options };
      return { ok: true, json: async () => ({ text: 'Hello' }) };
    },
    { env: { ICORENIC_API_KEY: 'test-placeholder' } },
    async () => recording,
    async () => { throw new Error('Unexpected write'); }
  );

  assert.match(captured.url, /\/v1\/speech-to-text$/);
  assert.equal(captured.method, 'POST');
  assert.equal(captured.headers.Authorization, 'Bearer test-placeholder');
  assert.equal(captured.headers['Content-Type'], 'application/json');

  assert.deepEqual(JSON.parse(captured.body), {
    audioBase64: recording.toString('base64'),
    audioFormat: 'wav',
    language: 'si'
  });
});

test('Dashboard escapes key names and renders Platform analytics without inventing usage', () => {
  let analytics = { data: null, loading: false, error: null };

  const api = initApiWorkspace({
    config: {},
    icon: () => '<svg></svg>',
    esc: escapeHTML,
    copy: () => {},
    readAnalytics: () => analytics,
    readKeys: () => [
      {
        id: '1',
        name: '<img src=x onerror=alert(1)>',
        scopes: ['tts:write'],
        prefix: 'ic_live_test',
        created: '2026-12-08',
        revoked: false
      },
      {
        id: '2',
        name: 'Retired',
        scopes: [],
        prefix: 'ic_live_retired',
        created: '2026-12-08',
        revoked: true
      }
    ]
  });

  const html = api.views['api-keys']();

  assert.ok(html.includes('&lt;img'));
  assert.ok(!html.includes('<img src=x'));
  assert.match(html, /Active/);
  assert.match(html, /Revoked/);

  const unavailable = api.views['developer-hub']();

  assert.match(unavailable, /Available tokens<\/span><strong>Unavailable/);
  assert.match(unavailable, /Recorded LLM tokens<\/span><strong>Unavailable/);

  analytics = {
    loading: false,
    error: null,
    data: {
      usage: {
        availableTokenBalance: 850,
        recordedLlmTokens: 420,
        billableTokensConsumed: 150
      }
    }
  };

  const overview = api.views['developer-hub']();

  assert.match(overview, /Available tokens<\/span><strong>850/);
  assert.match(overview, /Recorded LLM tokens<\/span><strong>420/);
  assert.match(overview, /Billable tokens consumed<\/span><strong>150/);
  assert.doesNotMatch(overview, /Preview keys/);
});

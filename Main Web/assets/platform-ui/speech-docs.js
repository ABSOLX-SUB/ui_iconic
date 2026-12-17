import {intro,link,notice,footer,esc} from './components.js';
import {
  PLATFORM_API,
  platformSnippet
} from './platform-api-contract.js';

const wrap = html =>
  '<div class="suite-page speech-docs">' + html + footer() + '</div>';

const endpoints = [
  {
    method: 'POST',
    path: PLATFORM_API.ttsPath,
    title: 'Text to speech',
    request: {
      text: '\u0d86\u0dba\u0dd4\u0db6\u0ddd\u0dc0\u0db1\u0dca.',
      voiceId: 'default',
      language: 'si'
    },
    response: {
      audioBase64: '<base64 WAV audio>',
      audioFormat: 'wav',
      tokensUsed: 0
    },
    description:
      'Generate Sinhala speech using the default voice. ' +
      'Accepts up to 1,000 characters. Returns WAV audio ' +
      'encoded as base64 inside a JSON response.',
    quickstart: 'tts'
  },
  {
    method: 'POST',
    path: PLATFORM_API.sttPath,
    title: 'Speech to text',
    request: {
      audioBase64: '<base64 WAV recording>',
      audioFormat: 'wav',
      language: 'si'
    },
    response: {
      text: '<Sinhala transcript>',
      tokensUsed: 0
    },
    description:
      'Transcribe Sinhala WAV recordings. The decoded audio ' +
      'must not exceed 5 MiB. Send JSON, not multipart form data.',
    quickstart: 'stt'
  }
];

const json = value => esc(JSON.stringify(value, null, 2));

export function docs() {
  return wrap(
    intro(
      'API REFERENCE - V1',
      'Build with ICORENIC Platform.',
      'Current Platform speech endpoints and integration requirements.'
    ) +
    `<div class="suite-docs">
      <nav class="suite-docnav" aria-label="Documentation">
        <a href="#quickstart">Quick start</a>
        <a href="#developer-hub">API dashboard</a>
        <a href="#docs" data-doc-anchor="auth">Authentication</a>
        ${endpoints.map((e,i) =>
          `<a href="#docs" data-doc-anchor="endpoint-${i}">
            ${esc(e.title)}
          </a>`
        ).join('')}
        <a href="#docs" data-doc-anchor="limits">Limits</a>
        <a href="#docs" data-doc-anchor="errors">Errors</a>
        <a href="#docs" data-doc-anchor="platform-contracts">
          Platform services
        </a>
      </nav>
      <div>
        <section class="suite-endpoint" id="auth">
          <h2>Connect from your server</h2>
          <p>Local development Platform base URL</p>
          <pre>${esc(PLATFORM_API.baseURL)}</pre>
          <p>Use your configured Platform URL when deploying an integration.</p>
          <pre>Authorization: Bearer $ICORENIC_API_KEY</pre>
          <p>Create a workspace API key from the API keys page.
             The complete key is shown only once.</p>
          <p>Store the key in a server environment variable.
             Never embed it in public browser code or source control.</p>
          ${link('Manage API keys','api-keys')}
          ${notice(
            'Speech endpoints currently require explicitly enabled ' +
            'non-production loopback test mode. A production API URL ' +
            'has not been configured for these examples.'
          )}
        </section>

        ${endpoints.map((e,i) =>
          `<section class="suite-endpoint" id="endpoint-${i}">
            <span class="suite-tag">${e.method}</span>
            <h2>${esc(e.title)}</h2>
            <code>${esc(e.path)}</code>
            <p>${esc(e.description)}</p>
            <h3>Request - application/json</h3>
            <pre>${json(e.request)}</pre>
            <h3>Response - HTTP 200</h3>
            <pre>${json(e.response)}</pre>
            <p>Illustrative response. Placeholder values are not
               executable audio or actual transcripts.</p>
            ${link('Open quick start','quickstart/'+e.quickstart)}
          </section>`
        ).join('')}

        <section class="suite-endpoint" id="limits">
          <h2>Limits and availability</h2>
          <p>Text to speech: up to 1,000 characters.</p>
          <p>Speech to text: up to 5 MiB of decoded WAV audio.</p>
          <p>Language: Sinhala (si). Synthesis voice: default.</p>
          <p>Adjustable speed, additional voices, other audio formats,
             and streaming are not exposed by these speech endpoints.</p>
          <p>Provider throttling may return HTTP 429.
             Configurable per-key quotas are not available yet.</p>
        </section>

        <section class="suite-endpoint" id="errors">
          <h2>Handle errors clearly</h2>
          <pre>${json({
            error: {
              code: 'INVALID_REQUEST',
              message: 'Invalid speech request.'
            }
          })}</pre>
          <p>400: invalid request or unsupported input.</p>
          <p>401: missing, invalid or revoked API key.</p>
          <p>413: request body too large.</p>
          <p>429: service throttled.</p>
          <p>500: unexpected server error.</p>
          <p>503: speech provider unavailable.</p>
          <p>Respect Retry-After when supplied. Do not automatically
             repeat potentially billable requests.</p>
        </section>

        <section class="suite-endpoint" id="platform-contracts">
          <h2>Platform services</h2>
          <p>Account authentication, workspace API keys, saved agents,
             knowledge management, conversation history, analytics,
             token balance and usage history are connected to Platform.</p>
          <p>Browser voice-agent sessions use a separate runtime contract.
             They are not streaming versions of these speech endpoints.</p>
          <p>Standalone speech billing is not enabled.
             The current speech implementation returns tokensUsed: 0.</p>
          <p>Granular API key scopes, separate test/live key modes,
             request logging, payment processing and MCP connections
             are not available in this integration yet.</p>
          ${link('Developer dashboard','developer-hub')}
        </section>
      </div>
    </div>`
  );
}

export function quickstart() {
  const raw = typeof location === 'undefined'
    ? 'tts'
    : location.hash.split('/')[1];

  const model = raw === 'stt' ? 'stt' : 'tts';

  return wrap(
    intro(
      'QUICK START - V1',
      model === 'stt'
        ? 'Your first Sinhala transcript.'
        : 'Your first Sinhala voice.',
      'Run these examples on your server with a Platform workspace API key.'
    ) +
    `<nav class="suite-actions" aria-label="Quick-start service">
      ${link('Text to speech','quickstart/tts')}
      ${link('Speech to text','quickstart/stt')}
      ${link('Full reference','docs')}
    </nav>

    <div class="suite-two">
      <section class="panel">
        <h2>01. Prepare your environment</h2>
        <p>Set <code>ICORENIC_API_KEY</code> as a server
           environment variable.</p>
        <p>Set <code>ICORENIC_BASE_URL</code> to your Platform
           server address. The examples default to:</p>
        <pre>${esc(PLATFORM_API.baseURL)}</pre>
        ${link('Create or manage API keys','api-keys')}

        <h2>02. Prepare your request</h2>
        <p>${model === 'stt'
          ? 'Place a Sinhala WAV recording named recording.wav in your working directory. Maximum decoded size: 5 MiB.'
          : 'Send up to 1,000 Sinhala characters. The example decodes the response and saves voice.wav.'
        }</p>

        <h2>03. Handle errors</h2>
        <p>Check the HTTP response status before using the result.
           Handle authentication, invalid input, throttling and
           temporary provider errors.</p>

        ${notice(
          'JavaScript uses Node.js fetch. Python uses the standard ' +
          'library. The cURL example requires Bash and jq. ' +
          'These examples target the local development Platform.'
        )}

        ${notice(
          'Standalone speech billing is not enabled. ' +
          'Production availability is not established.'
        )}
      </section>

      <div>
        ${[
          ['javascript','JavaScript - Node.js'],
          ['python','Python - standard library'],
          ['curl','cURL - Bash']
        ].map(([lang,title]) =>
          `<section class="panel section-gap">
            <h2>${title}</h2>
            <pre id="quick-${lang}">${esc(
              platformSnippet(model,lang)
            )}</pre>
            <button class="btn light"
                    data-suite="copy-example"
                    data-target="quick-${lang}">
              Copy example
            </button>
          </section>`
        ).join('')}
      </div>
    </div>`
  );
}

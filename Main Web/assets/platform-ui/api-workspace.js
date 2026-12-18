import {readBilling,formatTokens} from './billing-client.js';
import {
  platformSnippet,
  PLATFORM_API,
  DEFAULT_SPEECH_TEXT
} from './platform-api-contract.js';

import {
  generateSpeech,
  transcribeSpeech,
  setSpeechKey,
  clearSpeechKey,
  hasSpeechKey
} from './speech-client.js';
import {developerOverview,mcpContent,BUILD_PROMPT} from './developer-overview.js';
export const API_PAGES={'developer-hub':'Overview','api-mcp':'MCP','api-keys':'API keys','api-playground':'Request builder','api-usage':'Usage','api-logs':'Request log','api-settings':'API settings',balance:'Billing'};
const MODELS = {
  tts: {
    name: 'Text to speech',
    icon: 'wave',
    description: 'Generate Sinhala WAV speech.',
    method: PLATFORM_API.ttsPath
  },
  stt: {
    name: 'Speech to text',
    icon: 'mic',
    description: 'Transcribe Sinhala WAV recordings.',
    method: PLATFORM_API.sttPath
  }
};
export const apiSnippet=platformSnippet;
export function initApiWorkspace({config,icon,esc,copy,readKeys,readAnalytics,readApiRequestLogs,refreshApiRequestLogs}){
 let model='tts',language='javascript';
 const keys=()=>readKeys();
 const button=(text,href,primary=false)=>'<a class="aw-button '+(primary?'is-primary':'')+'" href="#'+href+'">'+text+'</a>';
 const createKey=()=>'<button class="aw-button is-primary" data-suite="new-key">'+icon('plus')+' Create API key</button>';
 const badge=()=>'<span class="aw-badge"><i></i> Development workspace</span>';
 const heading=(title,desc,action='')=>'<header class="aw-heading"><div><span class="aw-eyebrow">ICORENIC API</span><h1>'+title+'</h1><p>'+desc+'</p></div><div class="aw-actions">'+action+'</div></header>';
 const tabs=route=>'<nav class="aw-tabs" aria-label="API dashboard">'+[['developer-hub','Overview'],['api-keys','API keys'],['api-usage','Usage'],['api-logs','Request log'],['api-settings','Settings']].map(([id,label])=>'<a href="#'+id+'" '+(route===id?'aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav>';
 const page=(route,title,desc,content,action='')=>'<div class="aw-page">'+heading(title,desc,action)+tabs(route)+content+'</div>';
 const empty=(glyph,title,desc,action='')=>'<div class="aw-empty">'+icon(glyph)+'<h3>'+title+'</h3><p>'+desc+'</p>'+action+'</div>';
 const modelCards=()=>'<div class="adx-sheet adx-models">'+Object.entries(MODELS).map(([id,m])=>'<a class="adx-model" href="#api-playground/'+id+'"><span class="adx-model-icon">'+icon(m.icon)+'</span><strong>'+m.name+'</strong><p>'+m.description+'</p><span class="adx-model-meta"><code>'+m.method+'</code><small class="aw-status">'+'Platform API'+'</small></span><span class="adx-go">'+icon('arrow')+'</span></a>').join('')+'</div>';
 const snippetPanel=()=>'<section class="aw-code-panel"><div class="aw-code-toolbar"><div class="aw-segment" role="group" aria-label="Code language">'+[['javascript','JavaScript'],['python','Python'],['curl','cURL']].map(([id,name])=>'<button data-aw-language="'+id+'" aria-pressed="'+(language===id)+'">'+name+'</button>').join('')+'</div><button class="aw-copy" data-aw-copy aria-label="Copy request example">'+icon('copy')+' <span>Copy</span></button></div><pre tabindex="0" aria-label="Request example"><code id="aw-code">'+esc(apiSnippet(model,language))+'</code></pre><footer><span>Server example · not a live request</span><a href="#quickstart/'+model+'">Quick start '+icon('arrow')+'</a></footer></section>';
 const connectionRows=()=>Object.values(MODELS).map(m=>'<div class="aw-connection-row"><span>'+icon(m.icon)+m.name+'</span><span class="aw-status">'+'Development access'+'</span></div>').join('');
 const metrics=()=> {
   const b = readBilling();
   const {data,loading,error}=readAnalytics(); const value=n=>loading?"Loading...":error||n==null?"Unavailable":formatTokens(n);

   return '<div class="adx-metrics">'+[
     [
       'Recent deduction records',
       b.loaded ? String(b.items.length) : 'Unavailable',
       'Up to 100 recent records'
     ],
     [
       'Available tokens',
       value(data?.usage.availableTokenBalance),
       'Platform wallet'
     ],
     [
       'Recorded LLM tokens',
       value(data?.usage.recordedLlmTokens),
       'Known raw LLM usage only'
     ],
     [
       'Billable tokens consumed',
       value(data?.usage.billableTokensConsumed),
       'All recorded workspace deductions'
     ]
   ].map(([title,value,note])=>
     '<section><span>'+esc(title)+'</span><strong>'+
     esc(value)+'</strong><small>'+esc(note)+
     '</small></section>'
   ).join('')+'</div>';
 };
 const overview=()=>page('developer-hub','MCP and API','Connect your assistants and build with the ICORENIC speech API.',developerOverview({icon,esc,button,metrics,modelCards}),button('API pricing','pricing')+button('Documentation '+icon('arrow'),'docs'));
 const mcp=()=>page('api-mcp','MCP connections','A place to prepare your assistant integrations.',mcpContent({icon,button}),button('API reference','docs'));
 const keyPage=()=>page('api-keys','API keys','Keep access to your applications organized.',
 '<div class="aw-notice">'+icon('shield')+'<span><strong>Workspace API keys.</strong> Create, copy and revoke keys issued by the Platform backend.</span></div><div class="aw-section-heading"><h2>Your keys <span class="aw-count">'+keys().length+'</span></h2><label class="aw-search">'+icon('search')+'<input id="aw-key-search" type="search" placeholder="Search keys…" aria-label="Search keys"></label></div><div id="aw-key-results">'+keyTable(keys())+'</div><p class="aw-footnote">Secrets are shown once. Key metadata is retrieved from the Platform backend.</p>',createKey());
 function keyTable(rows){return rows.length?'<div class="aw-table-wrap"><table><thead><tr><th>Name</th><th>Permissions</th><th>Key prefix</th><th>Created</th><th>Status</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>'+rows.map(k=>'<tr><td><strong>'+esc(k.name)+'</strong><small>Workspace</small></td><td>'+k.scopes.map(s=>'<code class="aw-scope">'+esc(s)+'</code>').join(' ')+'</td><td><code>'+esc(k.prefix)+'</code></td><td>'+esc(new Date(k.created).toLocaleDateString('en-GB'))+'</td><td><span class="aw-status">'+(k.revoked?'Revoked':'Active')+'</span></td><td>'+(k.revoked?'':'<button class="aw-copy" data-suite="revoke-key" data-id="'+esc(k.id)+'">Revoke</button>')+'</td></tr>').join('')+'</tbody></table></div>':empty('code','No matching API keys.','Create a key to authenticate your API requests.');}
 const usage=()=>page(
   'api-usage',
   'Usage',
   'Recorded workspace token usage.',
   '<div class="adx-sheet adx-usage-strip">'+metrics()+
   '</div><section class="aw-panel">'+
   '<h2>Token usage history</h2>'+
   '<p>View recent deductions and service breakdowns.</p>'+
   button('View usage history','usage',true)+
   '</section>',
   button('Billing','balance')
 );
 const logs = () => {
   const {data, loading, error} = readApiRequestLogs();
   const items = data?.items ?? [];

   const refreshButton = `
     <button type="button"
       class="aw-button"
       id="aw-refresh-logs"
       ${loading ? 'disabled' : ''}>
       ${loading ? 'Loading...' : 'Refresh'}
     </button>`;

   const notice = `
     <div class="aw-notice">
       ${icon('book')}
       <span>
         Latest 100 authenticated speech API requests.
         Request content, audio and API secrets are not stored
         in these request records.
         Logging is best-effort and is not a billing ledger.
       </span>
     </div>`;

   let content;

   if (loading) {
     content = empty(
       'book',
       'Loading request logs...',
       'Retrieving records from the Platform backend.'
     );
   } else if (error) {
     content = empty(
       'book',
       'Request logs unavailable',
       esc(error)
     );
   } else if (!data) {
     content = empty(
       'book',
       'Request logs not loaded',
       'Select Refresh to retrieve workspace records.'
     );
   } else if (!items.length) {
     content = empty(
       'code',
       'No API requests recorded yet',
       'Send a speech API request to populate this log.',
       button('Open request builder','api-playground',true)
     );
   } else {
     const rows = items.map(item => `
       <tr>
         <td>
           <code>${esc(item.requestId)}</code>
         </td>
         <td>${item.service === 'tts'
           ? 'Text to speech'
           : 'Speech to text'}</td>
         <td>${esc(item.method)}</td>
         <td><code>${esc(item.endpoint)}</code></td>
         <td>
           <strong>${item.statusCode}</strong>
           ${item.statusCode < 300
             ? 'Success'
             : item.statusCode < 400
               ? 'Redirect'
               : item.statusCode < 500
                 ? 'Client error'
                 : 'Server error'}
         </td>
         <td>${item.durationMs.toLocaleString()} ms</td>
         <td>${esc(item.errorCode ?? '-')}</td>
         <td>${esc(new Date(item.createdAt).toLocaleString())}</td>
       </tr>
     `).join('');

     content = `
       <div class="aw-table-wrap" style="overflow-x:auto">
         <table>
           <thead>
             <tr>
               <th>Request ID</th>
               <th>Service</th>
               <th>Method</th>
               <th>Endpoint</th>
               <th>Status</th>
               <th>Duration</th>
               <th>Error code</th>
               <th>Local time</th>
             </tr>
           </thead>
           <tbody>${rows}</tbody>
         </table>
       </div>`;
   }

   return page(
     'api-logs',
     'Request log',
     'Inspect recorded speech API responses in your workspace.',
     notice + `
       <section class="aw-panel" aria-live="polite">
         <div class="aw-section-heading">
           <h2>Recent requests</h2>
           <span class="aw-muted">
             ${data && !loading && !error
               ? items.length + ' records'
               : ''}
           </span>
         </div>
         ${content}
       </section>`,
     refreshButton + button('API settings','api-settings')
   );
 };
 const settings = () => page(
   'api-settings',
   'API settings',
   'Platform connections and workspace API configuration.',
   `<section class="aw-panel">
     <div class="aw-section-heading">
       <h2>Platform API connection</h2>
       ${badge()}
     </div>

     <p class="aw-muted">
       Speech requests are routed through the Platform backend.
       Provider credentials are managed on the server.
     </p>

     <div class="aw-setting-row">
       <div>
         <strong>Local Platform base URL</strong>
         <code>${esc(PLATFORM_API.baseURL)}</code>
       </div>
       <span class="aw-status">Development</span>
     </div>

     <div class="aw-setting-row">
       <div>
         <strong>Browser API proxy</strong>
         <code>/api/platform</code>
       </div>
       <span class="aw-status">Same origin</span>
     </div>

     ${Object.values(MODELS).map(m =>
       `<div class="aw-setting-row">
         <span class="aw-model-icon">${icon(m.icon)}</span>
         <div>
           <strong>${esc(m.name)}</strong>
           <code>POST ${esc(m.method)}</code>
         </div>
         <span class="aw-status">Development access</span>
       </div>`
     ).join('')}

     <p class="aw-footnote">
       These are configured integration details, not live health
       indicators. Use the Request Builder to verify speech access.
     </p>

     ${button('Open request builder','api-playground',true)}
   </section>

   <div class="aw-bottom-grid">
     <section class="aw-panel">
       <h2>Authentication</h2>
       <p>
         Workspace API keys are issued and revoked by Platform.
         Complete secrets are displayed only once.
       </p>
       <p>
         The Request Builder holds its connected key in memory.
         Granular scopes and separate test/live modes are pending.
       </p>
       ${button('Manage API keys','api-keys')}
     </section>

     <section class="aw-panel">
       <h2>Usage and billing</h2>
       <p>
         Workspace token balance and recorded deductions are
         retrieved from Platform.
       </p>
       <p>
         Standalone speech billing, configurable per-key quotas
         and payment processing are not enabled here.
       </p>
       ${button('View billing','balance')}
     </section>
   </div>

   <section class="aw-panel">
     <h2>Service limits</h2>
     <div class="aw-setting-row">
       <strong>Text to speech</strong>
       <span>1,000 characters</span>
     </div>
     <div class="aw-setting-row">
       <strong>Speech to text</strong>
       <span>5 MiB WAV</span>
     </div>
     <div class="aw-setting-row">
       <strong>Language</strong>
       <span>Sinhala (si)</span>
     </div>
     <div class="aw-setting-row">
       <strong>Voice</strong>
       <span>Default</span>
     </div>
     <div class="aw-setting-row">
       <strong>Streaming speech API</strong>
       <span>Not supported</span>
     </div>
     <div class="aw-setting-row">
       <strong>MCP server</strong>
       <span>Not connected</span>
     </div>
     <div class="aw-setting-row">
       <strong>Production speech access</strong>
       <span>Not configured</span>
     </div>
   </section>`,
   button('API documentation','docs')
 );
 function playground() {
   const selected = typeof location === 'undefined'
     ? ''
     : location.hash.split('/')[1];

   if (Object.hasOwn(MODELS, selected)) model = selected;

   return `<div class="aw-page">
     ${heading(
       'API Request Builder',
       'Send Sinhala speech requests to the Platform backend.',
       button('Back to overview','developer-hub')
     )}

     <div class="aw-notice">
       ${icon('shield')}
       <span>
         Local development speech access only.
         Standalone speech billing is not enabled.
       </span>
     </div>

     <div class="aw-builder">
       <section class="aw-panel">
         <h2>Configure a request</h2>

         <label class="aw-field">
           Service
           <select id="aw-model">
             <option value="tts" ${model==='tts'?'selected':''}>
               Text to speech
             </option>
             <option value="stt" ${model==='stt'?'selected':''}>
               Speech to text
             </option>
           </select>
         </label>

         <label class="aw-field">
           Workspace API key
           <input id="aw-api-key"
                  type="password"
                  autocomplete="off"
                  spellcheck="false"
                  placeholder="Enter your Platform API key">
         </label>

         <div class="aw-actions">
           <button type="button"
                   class="aw-button"
                   id="aw-connect-key">
             Connect key
           </button>
           <button type="button"
                   class="aw-button"
                   id="aw-clear-key">
             Clear key
           </button>
         </div>

         <p id="aw-key-status" role="status" class="aw-muted">
           ${hasSpeechKey()
             ? 'Key held in memory. Validity checked on request.'
             : 'No API key connected.'}
         </p>

         <label class="aw-field">
           Language
           <select disabled>
             <option>Sinhala (si)</option>
           </select>
         </label>

         <div id="aw-tts-fields" ${model==='stt'?'hidden':''}>
           <label class="aw-field">
             Your text
             <textarea id="aw-text"
                       rows="6"
                       maxlength="1000">${esc(DEFAULT_SPEECH_TEXT)}</textarea>
           </label>

           <label class="aw-field">
             Voice
             <select disabled>
               <option>Default</option>
             </select>
           </label>

           <label class="aw-field">
             Output format
             <select disabled>
               <option>WAV</option>
             </select>
           </label>
         </div>

         <div id="aw-stt-fields" ${model==='tts'?'hidden':''}>
           <label class="aw-field">
             WAV recording
             <input id="aw-audio-file"
                    type="file"
                    accept=".wav,audio/wav,audio/x-wav">
           </label>
           <p class="aw-muted">
             Maximum decoded audio size: 5 MiB.
           </p>
         </div>

         <p id="aw-builder-status"
            role="status"
            class="aw-muted">
           Ready to configure a request.
         </p>

         <div class="aw-actions">
           <button type="button"
                   class="aw-button is-primary"
                   id="aw-send-request">
             Send request
           </button>

           <button type="button"
                   class="aw-button"
                   id="aw-cancel-request"
                   disabled>
             Cancel
           </button>
         </div>

         <p class="aw-footnote">
           The key is kept in memory only.
           Connecting a key does not verify its validity.
         </p>
       </section>

       ${snippetPanel()}
     </div>

     <section class="aw-panel" id="aw-result" hidden>
       <h2>Response</h2>

       <p id="aw-response-status"
          role="status"
          class="aw-muted"></p>

       <div id="aw-audio-result" hidden>
         <audio id="aw-response-audio"
                controls
                preload="none"></audio>

         <div class="aw-actions">
           <a id="aw-download-audio"
              class="aw-button"
              download="voice.wav">
             Download WAV
           </a>
         </div>
       </div>

       <div id="aw-transcript-result" hidden>
         <pre id="aw-response-text"></pre>
         <button type="button"
                 class="aw-button"
                 id="aw-copy-transcript">
           Copy transcript
         </button>
       </div>
     </section>
   </div>`;
 }
 function bind(route) {
   if (!Object.hasOwn(API_PAGES, route)) return ()=>{};

   const root = document.querySelector('#main');
   const controller = new AbortController();
   const {signal} = controller;
   const $ = selector => root.querySelector(selector);

   let pending = null;
   let audioURL = null;

   function clearResult() {
     if (audioURL) {
       URL.revokeObjectURL(audioURL);
       audioURL = null;
     }

     const audio = $('#aw-response-audio');

     if (audio) {
       audio.pause();
       audio.removeAttribute('src');
       audio.load();
     }

     $('#aw-download-audio')?.removeAttribute('href');

     if ($('#aw-response-text')) {
       $('#aw-response-text').textContent = '';
     }

     for (const id of [
       '#aw-result',
       '#aw-audio-result',
       '#aw-transcript-result'
     ]) {
       if ($(id)) $(id).hidden = true;
     }
   }

   function setBusy(busy) {
     for (const id of [
       '#aw-model',
       '#aw-api-key',
       '#aw-connect-key',
       '#aw-clear-key',
       '#aw-text',
       '#aw-audio-file',
       '#aw-send-request'
     ]) {
       if ($(id)) $(id).disabled = busy;
     }

     if ($('#aw-cancel-request')) {
       $('#aw-cancel-request').disabled = !busy;
     }
   }

   function refresh() {
     const code = $('#aw-code');
     if (!code) return;

     try {
       code.textContent = platformSnippet(
         model,
         language,
         $('#aw-text')?.value ?? DEFAULT_SPEECH_TEXT
       );

       $('[data-aw-copy]').disabled = false;

       const status = $('#aw-builder-status');

       if (status && !pending) {
         status.textContent =
           'Example ready. Select Send request to execute.';
       }
     } catch (error) {
       const status = $('#aw-builder-status');

       if (status) status.textContent = error.message;

       $('[data-aw-copy]').disabled = true;
     }

     root.querySelectorAll('[data-aw-language]').forEach(b =>
       b.setAttribute(
         'aria-pressed',
         String(b.dataset.awLanguage === language)
       )
     );
   }

   root.addEventListener('click', async e => {
     if (e.target.closest('[data-aw-prompt]')) {
       await copy(BUILD_PROMPT);
       return;
     }

     const lang = e.target.closest('[data-aw-language]');

     if (lang) {
       language = lang.dataset.awLanguage;
       refresh();
     }

     if (e.target.closest('[data-aw-copy]')) {
       await copy($('#aw-code').textContent);
     }
   }, {signal});

   $('#aw-refresh-logs')?.addEventListener('click', () => {
     void refreshApiRequestLogs();
   }, {signal});

   $('#aw-key-search')?.addEventListener('input', e => {
     $('#aw-key-results').innerHTML = keyTable(
       keys().filter(k =>
         (k.name + ' ' + k.scopes.join(' '))
           .toLowerCase()
           .includes(e.target.value.toLowerCase())
       )
     );
   }, {signal});

   $('#aw-model')?.addEventListener('change', e => {
     model = e.target.value;

     $('#aw-tts-fields').hidden = model === 'stt';
     $('#aw-stt-fields').hidden = model === 'tts';

     const link = $('.aw-code-panel footer a');

     if (link) link.href = '#quickstart/' + model;

     clearResult();
     refresh();
   }, {signal});

   $('#aw-text')?.addEventListener('input', refresh, {signal});

   $('#aw-connect-key')?.addEventListener('click', () => {
     const input = $('#aw-api-key');
     const status = $('#aw-key-status');

     try {
       setSpeechKey(input.value);
       status.textContent =
         'Key held in memory. Validity checked on request.';
     } catch (error) {
       status.textContent =
         error.message +
         (hasSpeechKey() ? ' Previous key retained.' : '');
     } finally {
       input.value = '';
     }
   }, {signal});

   $('#aw-clear-key')?.addEventListener('click', () => {
     clearSpeechKey();
     $('#aw-api-key').value = '';
     $('#aw-key-status').textContent = 'No API key connected.';
   }, {signal});

   $('#aw-cancel-request')?.addEventListener('click', () => {
     pending?.abort();
   }, {signal});

   $('#aw-copy-transcript')?.addEventListener('click', async () => {
     await copy($('#aw-response-text').textContent);
   }, {signal});

   $('#aw-send-request')?.addEventListener('click', async () => {
     if (pending) return;

     const status = $('#aw-builder-status');
     const keyInput = $('#aw-api-key');

     if (keyInput.value.trim()) {
       try {
         setSpeechKey(keyInput.value);

         $('#aw-key-status').textContent =
           'Key held in memory. Validity checked on request.';
       } catch (error) {
         status.textContent = error.message;
         return;
       } finally {
         keyInput.value = '';
       }
     }

     if (!hasSpeechKey()) {
       status.textContent = 'Connect a workspace API key first.';
       return;
     }

     const service = model;
     const text = $('#aw-text')?.value;
     const file = $('#aw-audio-file')?.files?.[0];

     clearResult();

     const request = new AbortController();
     pending = request;

     const started = performance.now();

     const timeout = setTimeout(
       () => request.abort(),
       175000
     );

     setBusy(true);
     status.textContent = 'Sending request to Platform...';

     try {
       const result = service === 'tts'
         ? await generateSpeech(text, request.signal)
         : await transcribeSpeech(file, request.signal);

       if (signal.aborted || request.signal.aborted) return;

       const duration =
         ((performance.now() - started) / 1000).toFixed(2);

       $('#aw-result').hidden = false;
       $('#aw-response-status').textContent =
         `Success - ${duration}s elapsed`;

       if (service === 'tts') {
         audioURL = URL.createObjectURL(result);

         $('#aw-response-audio').src = audioURL;
         $('#aw-download-audio').href = audioURL;
         $('#aw-audio-result').hidden = false;
       } else {
         $('#aw-response-text').textContent = result;
         $('#aw-transcript-result').hidden = false;
       }

       status.textContent = 'Request completed successfully.';
     } catch (error) {
       if (signal.aborted) return;

       const duration =
         ((performance.now() - started) / 1000).toFixed(2);

       if (request.signal.aborted) {
         status.textContent =
           'Request cancelled or timed out. Server work may continue.';
       } else {
         const http = Number.isInteger(error.status)
           ? `HTTP ${error.status} - `
           : '';

         status.textContent =
           http + (error.message || 'Request failed.') +
           ` (${duration}s elapsed)`;
       }
     } finally {
       clearTimeout(timeout);

       if (pending === request) pending = null;

       if (!signal.aborted) setBusy(false);
     }
   }, {signal});

   if (route === 'api-playground') refresh();

   return () => {
     controller.abort();
     pending?.abort();
     clearResult();
   };
 }
 return {views:{'developer-hub':overview,'api-mcp':mcp,'api-keys':keyPage,'api-playground':playground,'api-usage':usage,'api-logs':logs,'api-settings':settings},bind,routes:[['api-mcp','MCP connections','plug',''],['api-playground','API request builder','code',''],['api-usage','API usage','chart',''],['api-logs','API request log','book',''],['api-settings','API settings','settings','']]};
}

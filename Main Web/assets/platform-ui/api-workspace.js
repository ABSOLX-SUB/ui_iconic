import {readBilling,formatTokens} from './billing-client.js';
import {hostedSnippet} from './speech-contract.js';
import {developerOverview,mcpContent,BUILD_PROMPT} from './developer-overview.js';
export const API_PAGES={'developer-hub':'Overview','api-mcp':'MCP','api-keys':'API keys','api-playground':'Request builder','api-usage':'Usage','api-logs':'Request log','api-settings':'API settings',balance:'Billing'};
const MODELS={tts:{name:'Text to speech',icon:'wave',description:'Turn your words into expressive speech.',config:'ttsEndpoint',route:'api-playground',method:'sinhala-tts-1'},stt:{name:'Speech to text',icon:'mic',description:'Transcribe clear Sinhala speech into text.',config:'sttEndpoint',route:'api-playground',method:'sinhala-asr-1'}};
export const apiSnippet=hostedSnippet;
export function initApiWorkspace({config,icon,esc,copy,readKeys,readAnalytics}){
 let model='tts',language='javascript';
 const keys=()=>readKeys();
 const button=(text,href,primary=false)=>'<a class="aw-button '+(primary?'is-primary':'')+'" href="#'+href+'">'+text+'</a>';
 const createKey=()=>'<button class="aw-button is-primary" data-suite="new-key">'+icon('plus')+' Create API key</button>';
 const badge=()=>'<span class="aw-badge"><i></i> Development workspace</span>';
 const heading=(title,desc,action='')=>'<header class="aw-heading"><div><span class="aw-eyebrow">ICORENIC API</span><h1>'+title+'</h1><p>'+desc+'</p></div><div class="aw-actions">'+action+'</div></header>';
 const tabs=route=>'<nav class="aw-tabs" aria-label="API dashboard">'+[['developer-hub','Overview'],['api-keys','API keys'],['api-usage','Usage'],['api-logs','Request log'],['api-settings','Settings']].map(([id,label])=>'<a href="#'+id+'" '+(route===id?'aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav>';
 const page=(route,title,desc,content,action='')=>'<div class="aw-page">'+heading(title,desc,action)+tabs(route)+content+'</div>';
 const empty=(glyph,title,desc,action='')=>'<div class="aw-empty">'+icon(glyph)+'<h3>'+title+'</h3><p>'+desc+'</p>'+action+'</div>';
 const modelCards=()=>'<div class="adx-sheet adx-models">'+Object.entries(MODELS).map(([id,m])=>'<a class="adx-model" href="#api-playground/'+id+'"><span class="adx-model-icon">'+icon(m.icon)+'</span><strong>'+m.name+'</strong><p>'+m.description+'</p><span class="adx-model-meta"><code>'+m.method+'</code><small class="aw-status">'+(config[m.config]?'Adapter configured':'Adapter not connected')+'</small></span><span class="adx-go">'+icon('arrow')+'</span></a>').join('')+'</div>';
 const snippetPanel=()=>'<section class="aw-code-panel"><div class="aw-code-toolbar"><div class="aw-segment" role="group" aria-label="Code language">'+[['javascript','JavaScript'],['python','Python'],['curl','cURL']].map(([id,name])=>'<button data-aw-language="'+id+'" aria-pressed="'+(language===id)+'">'+name+'</button>').join('')+'</div><button class="aw-copy" data-aw-copy aria-label="Copy request example">'+icon('copy')+' <span>Copy</span></button></div><pre tabindex="0" aria-label="Request example"><code id="aw-code">'+esc(apiSnippet(model,language))+'</code></pre><footer><span>Server example · not a live request</span><a href="#api-playground/'+model+'">Customize '+icon('arrow')+'</a></footer></section>';
 const connectionRows=()=>Object.values(MODELS).map(m=>'<div class="aw-connection-row"><span>'+icon(m.icon)+m.name+'</span><span class="aw-status">'+(config[m.config]?'Configured · unverified':'Not connected')+'</span></div>').join('');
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
 const logs=()=>page('api-logs','Request log','Follow requests from your application to the response.',
 '<div class="aw-notice">'+icon('plug')+'<span>Request logging is not connected. Device speech previews and scripted agent tests are not API requests.</span></div><div class="aw-table-wrap"><table><thead><tr><th>Request</th><th>Service</th><th>Status</th><th>Duration</th><th>Time</th></tr></thead></table>'+empty('code','Ready for your first request.','Connect server-side request events to inspect results and troubleshoot your integration.',button('Open request builder','api-playground',true))+'</div>',button('API settings','api-settings'));
 const settings=()=>page('api-settings','API settings','The connections behind your workspace.',
 '<section class="aw-panel"><div class="aw-section-heading"><h2>Service adapters</h2>'+badge()+'</div><p class="aw-muted">Public adapter URLs are configured in <code>config.js</code>. Credentials belong on your server.</p>'+Object.values(MODELS).map(m=>'<div class="aw-setting-row"><span class="aw-model-icon">'+icon(m.icon)+'</span><div><strong>'+m.name+'</strong><code>'+m.config+'</code></div><span class="aw-status">'+(config[m.config]?'Configured · unverified':'Not connected')+'</span></div>').join('')+'<p class="aw-footnote">A configured URL has not been health-checked. Test it explicitly in Speech Studio or Transcription.</p></section><div class="aw-bottom-grid"><section class="aw-panel"><h2>Authentication</h2><p>API keys are issued and revoked by the Platform backend.</p>'+button('Manage API keys','api-keys')+'</section><section class="aw-panel"><h2>Usage & billing</h2><p>Connect metering and billing to show request totals, limits, and charges for your applications.</p>'+button('View billing','balance')+'</section></div>',button('Adapter documentation','docs'));
 function playground(){const selected=typeof location==='undefined'?'':location.hash.split('/')[1];if(Object.hasOwn(MODELS,selected))model=selected;return '<div class="aw-page">'+heading('Request builder','Shape your integration before connecting a service.',button('Back to overview','developer-hub'))+'<div class="aw-builder"><section class="aw-panel"><div class="aw-section-heading"><h2>Configure a request</h2></div><label class="aw-field">Service<select id="aw-model">'+Object.entries(MODELS).map(([id,m])=>'<option value="'+id+'" '+(model===id?'selected':'')+'>'+m.name+'</option>').join('')+'</select></label><div id="aw-tts-fields" '+(model==='stt'?'hidden':'')+'><label class="aw-field">Language<select id="aw-locale"><option value="si">Sinhala</option></select></label><label class="aw-field">Your text<textarea id="aw-text" rows="6" maxlength="1000">ආයුබෝවන්. ඔබේ ඊළඟ අදහසට හඬක් දෙමු.</textarea></label></div><p id="aw-stt-note" '+(model==='tts'?'hidden':'')+' class="aw-muted">Send a recording as multipart form data. The adapter returns JSON with a text field. Sinhala only · up to 25 MB and 10 minutes. Model: sinhala-asr-1.</p><div id="aw-output-fields" '+(model==='stt'?'hidden':'')+'><label class="aw-field">Voice<select disabled><option>Default · Sinhala v1</option></select></label><label class="aw-field">Output format<select id="aw-format"><option value="mp3">MP3</option><option value="wav">WAV</option><option value="flac">FLAC</option><option value="pcm">PCM · 24 kHz, 16-bit</option></select></label><label class="aw-field">Speed<input id="aw-speed" type="number" min="0.5" max="2" step="0.1" value="1"></label></div><p id="aw-builder-status" role="status" class="aw-muted">'+(model==='stt'?'Sinhala only · 25 MB · 10 minutes · no streaming.':'Sinhala only · 1,000 characters · one default voice · no streaming.')+'</p><p class="aw-footnote">This builder creates example code. It does not send requests or use credits.</p><a id="aw-open-tool" class="aw-button is-primary" href="#'+MODELS[model].route+'">Open '+(model==='tts'?'Speech Studio':'Transcription')+' '+icon('arrow')+'</a></section>'+snippetPanel()+'</div></div>';}
 function bind(route){if(!Object.hasOwn(API_PAGES,route))return ()=>{};const root=document.querySelector('#main'),controller=new AbortController(),{signal}=controller;
 const refresh=()=>{const code=root.querySelector('#aw-code');if(code){try{code.textContent=apiSnippet(model,language,root.querySelector('#aw-text')?.value,Number(root.querySelector('#aw-speed')?.value||1),root.querySelector('#aw-format')?.value||'mp3');root.querySelector('[data-aw-copy]').disabled=false;const status=root.querySelector('#aw-builder-status');if(status)status.textContent='Server-side example · Sinhala only · no requests sent.';}catch(error){const status=root.querySelector('#aw-builder-status');if(status)status.textContent=error.message;root.querySelector('[data-aw-copy]').disabled=true;}}root.querySelectorAll('[data-aw-language]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.awLanguage===language)));};
 root.addEventListener('click',async e=>{if(e.target.closest('[data-aw-prompt]')){await copy(BUILD_PROMPT);return;}const lang=e.target.closest('[data-aw-language]');if(lang){language=lang.dataset.awLanguage;refresh();}const c=e.target.closest('[data-aw-copy]');if(c){await copy(root.querySelector('#aw-code').textContent);}},{signal});
 root.querySelector('#aw-key-search')?.addEventListener('input',e=>{root.querySelector('#aw-key-results').innerHTML=keyTable(keys().filter(k=>(k.name+' '+k.scopes.join(' ')).toLowerCase().includes(e.target.value.toLowerCase())));},{signal});
 root.querySelector('#aw-model')?.addEventListener('change',e=>{model=e.target.value;root.querySelector('#aw-tts-fields').hidden=model==='stt';root.querySelector('#aw-output-fields').hidden=model==='stt';root.querySelector('#aw-stt-note').hidden=model==='tts';const link=root.querySelector('#aw-open-tool');link.href='#'+MODELS[model].route;link.innerHTML='Open '+(model==='tts'?'Speech Studio':'Transcription')+' '+icon('arrow');root.querySelector('.aw-code-panel footer a').href='#api-playground/'+model;refresh();},{signal});
 for(const id of ['#aw-text','#aw-locale','#aw-format','#aw-speed'])root.querySelector(id)?.addEventListener('input',refresh,{signal});
 return ()=>controller.abort();}
 return {views:{'developer-hub':overview,'api-mcp':mcp,'api-keys':keyPage,'api-playground':playground,'api-usage':usage,'api-logs':logs,'api-settings':settings},bind,routes:[['api-mcp','MCP connections','plug',''],['api-playground','API request builder','code',''],['api-usage','API usage','chart',''],['api-logs','API request log','book',''],['api-settings','API settings','settings','']]};
}

import {uiIcon} from './ui-icons.js';
import {mountCodeLoop} from './code-loop.js';
import {metaballMarkup,mountApiMetaball} from './api-metaball.js';
export {creativeDetails} from './creative-studio.js';
import {bindCreativeStudio} from './creative-studio.js';
const snippets={
 javascript:`const response = await fetch(
  process.env.ICORENIC_BASE_URL + '/v1/text-to-speech',
  {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + process.env.ICORENIC_API_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      text: 'Ayubowan. Your next idea starts here.',
      voice_id: '<voice-id>', language: 'si'
    })
  }
);
if (!response.ok) throw new Error('Speech request failed');
const audio = await response.arrayBuffer();`,
 python:`import os
import requests

response = requests.post(
    os.environ['ICORENIC_BASE_URL'] + '/v1/text-to-speech',
    headers={
        'Authorization': 'Bearer ' + os.environ['ICORENIC_API_KEY']
    },
    json={
        'text': 'Ayubowan. Your next idea starts here.',
        'voice_id': '<voice-id>', 'language': 'si'
    },
    timeout=30,
)
response.raise_for_status()
audio = response.content`
};
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const apiCapabilities=[
 {id:'speech',name:'Text to speech',detail:'Give words a voice.',endpoint:'/v1/text-to-speech',input:'Your words',output:'Expressive audio',format:'audio / mpeg'},
 {id:'transcription',name:'Speech to text',detail:'Make every word useful.',endpoint:'/v1/speech-to-text',input:'Your recording',output:'Readable text',format:'application / json'},
 {id:'session',name:'Voice sessions',detail:'Start a conversation.',endpoint:'/v1/browser-sessions',input:'Your application',output:'A voice connection',format:'application / json'}
];
function apiSnippet(capability,language){
 if(capability===0)return snippets[language].replace('Ayubowan. Your next idea starts here.','Your next idea starts here.').replace("language: 'si'","language: 'en'").replace("'language': 'si'","'language': 'en'");
 if(capability===1)return language==='javascript'?`import { readFile } from 'node:fs/promises';

const form = new FormData();
form.append('audio', new Blob([
  await readFile('meeting.wav')
]), 'meeting.wav');
form.append('language', 'en');

const response = await fetch(
  process.env.ICORENIC_BASE_URL + '/v1/speech-to-text',
  {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.ICORENIC_API_KEY },
    body: form
  }
);
if (!response.ok) throw new Error('Transcription failed');
const transcript = await response.json();`:`import os
import requests

with open('meeting.wav', 'rb') as audio:
    response = requests.post(
        os.environ['ICORENIC_BASE_URL'] + '/v1/speech-to-text',
        headers={
            'Authorization': 'Bearer ' + os.environ['ICORENIC_API_KEY']
        },
        files={'audio': audio},
        data={'language': 'en'},
        timeout=30,
    )

response.raise_for_status()
transcript = response.json()`;
 return language==='javascript'?`// Create the session on your server.
const response = await fetch(
  process.env.ICORENIC_BASE_URL + '/v1/browser-sessions',
  {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + process.env.ICORENIC_API_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      mode: 'test',
      language: 'en'
    })
  }
);
if (!response.ok) throw new Error('Session request failed');
const session = await response.json();`:`import os
import requests

# Create the session on your server.
response = requests.post(
    os.environ['ICORENIC_BASE_URL'] + '/v1/browser-sessions',
    headers={
        'Authorization': 'Bearer ' + os.environ['ICORENIC_API_KEY']
    },
    json={'mode': 'test', 'language': 'en'},
    timeout=30,
)
response.raise_for_status()
session = response.json()`;
}
function highlightedCode(source){
 const token=/('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\/\/[^\n]*|#[^\n]*|\b(?:const|await|if|throw|new|import|from|with|as)\b|\b\d+\b)/g;
 return source.split('\n').map(line=>'<span class="hd-code-line">'+line.split(token).map((part,i)=>{
  if(i%2===0)return escape(part);
  const type=/^['"]/.test(part)?'string':/^(\/\/|#)/.test(part)?'comment':/^\d/.test(part)?'number':'keyword';
  return '<span class="hd-syntax-'+type+'">'+escape(part)+'</span>';
 }).join('')+'</span>').join('\n');
}
export function developerDetails(){return `<section class="hd-developer-band"><div class="h-section hd-api-showcase hd-duo" aria-labelledby="hd-developer-title">
 <header class="hd-duo-heading h-reveal"><div><h2 id="hd-developer-title">Agents and APIs.<br>Built around your business.</h2><a class="hd-duo-primary" href="#contact">Talk to sales</a></div><p>Create customer conversations with ICORENIC Agent Space, or bring speech and transcription into your own product.</p></header>
 <div class="hd-duo-grid h-reveal">
  <article class="hd-product-card hd-agent-card" aria-labelledby="hd-agent-title">
   <a class="hd-product-name" href="#product/agents"><span class="hd-product-mark hd-agent-mark" aria-hidden="true"></span>ICORENIC Agent Space</a>
   <div class="hd-product-copy"><h3 id="hd-agent-title">Make every conversation count.</h3><p>A familiar welcome, a helpful answer, a clear next step. Shape conversations around your business.</p></div>
   <div class="hd-agent-demo"><div class="hd-agent-art">${metaballMarkup()}</div><button class="hd-duo-primary hd-agent-start" type="button" data-open-agent-demo>Try a conversation</button><p class="hd-agent-hint">Explore a guided conversation with icorenic.</p><div class="hd-agent-demo-footer"><div><strong>ICORENIC guide</strong><span>Interactive demo</span></div><a href="#product/agents">Explore Agent Space</a></div></div>
  </article>
  <article class="hd-product-card hd-api-card" aria-labelledby="hd-api-card-title">
   <a class="hd-product-name" href="#product/api"><span class="hd-product-mark hd-api-mark" aria-hidden="true"></span>ICORENIC API</a>
   <div class="hd-product-copy"><h3 id="hd-api-card-title">Bring voice into your product.</h3><p>Turn text into speech, audio into words, and build a voice experience that fits your app.</p></div>
   <div class="hd-code-deck">
    <div class="hd-duo-tabs" role="tablist" aria-label="API capability">${apiCapabilities.map((item,i)=>`<button type="button" role="tab" id="hd-capability-${i}" data-api-capability="${i}" aria-selected="${i===0}" aria-controls="hd-api-preview" tabindex="${i===0?0:-1}">${uiIcon(['wave','mic','code'][i])}${item.name}</button>`).join('')}</div>
    <div class="hd-duo-editor" id="hd-api-preview" role="tabpanel" aria-labelledby="hd-capability-0">
     <div class="hd-duo-endpoint"><span>POST</span><code data-hd-endpoint>${apiCapabilities[0].endpoint}</code><span>Example</span></div>
     <div id="hd-code-panel" role="tabpanel" aria-labelledby="hd-code-javascript" tabindex="0"><pre><code>${highlightedCode(apiSnippet(0,'javascript'))}</code></pre></div>
     <div class="hd-duo-code-controls"><div class="hd-duo-languages" role="tablist" aria-label="Code language"><button type="button" role="tab" id="hd-code-javascript" data-code-language="javascript" aria-selected="true" aria-controls="hd-code-panel">JavaScript</button><button type="button" role="tab" id="hd-code-python" data-code-language="python" aria-selected="false" aria-controls="hd-code-panel" tabindex="-1">Python</button></div></div>
    </div>
   </div>
   <div class="hd-duo-api-footer"><span class="hd-copy-status" role="status" aria-live="polite"></span><a href="#quickstart">Read the quick start</a></div>
  </article>
 </div>
 </div></section>`;}
export function bindHomeDetails(root){
 const controller=new AbortController();let language='javascript',capability=0;
 let disposeMetaball=mountApiMetaball(root);
 const disposeCreative=bindCreativeStudio(root);
 const codeLoop=mountCodeLoop(root,()=>apiSnippet(capability,language),highlightedCode);
 root.addEventListener('click',e=>{
  if(e.target.closest('[data-open-agent-demo]'))document.dispatchEvent(new CustomEvent('icorenic:open-guide',{detail:{trigger:e.target.closest('[data-open-agent-demo]')}}));
  const mode=e.target.closest('[data-api-capability]');
  if(mode){capability=Number(mode.dataset.apiCapability);root.querySelectorAll('[data-api-capability]').forEach(b=>{const selected=b===mode;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;});root.querySelector('#hd-api-preview').setAttribute('aria-labelledby',mode.id);root.querySelector('[data-hd-endpoint]').textContent=apiCapabilities[capability].endpoint;codeLoop.restart();root.querySelector('.hd-copy-status').textContent='';}
  const code=e.target.closest('[data-code-language]');
  if(code){language=code.dataset.codeLanguage;root.querySelectorAll('[data-code-language]').forEach(b=>{const selected=b===code;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;});const panel=root.querySelector('#hd-code-panel');panel.setAttribute('aria-labelledby',code.id);codeLoop.restart();root.querySelector('.hd-copy-status').textContent='';}
 },{signal:controller.signal});
 root.addEventListener('keydown',e=>{if(!e.target.matches('[data-code-language],[data-api-capability]'))return;const buttons=[...e.target.closest('[role="tablist"]').querySelectorAll('[role="tab"]')],index=buttons.indexOf(e.target);let next;if(e.key==='ArrowRight')next=(index+1)%buttons.length;else if(e.key==='ArrowLeft')next=(index+buttons.length-1)%buttons.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=buttons.length-1;else return;e.preventDefault();buttons[next].click();buttons[next].focus();},{signal:controller.signal});
 return ()=>{controller.abort();codeLoop.destroy();disposeMetaball();disposeCreative();};
}

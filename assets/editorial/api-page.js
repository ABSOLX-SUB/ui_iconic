import {bindProductScroll} from './product-scroll.js';
import {siteFooter} from './site-chrome.js';
import {uiIcon} from './ui-icons.js';

// The API page shares the Enterprise / Agent Space family (.ex-*, .agp-* glass rows): an
// illustrated sky, a grey story column. Its own pieces (.apix-*) show one request at work.
// Everything here describes the proposed contract; the page never makes a live API call.
const landscape='assets/editorial/api-sky.webp';
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(text,href,light=false)=>`<a class="ap-button${light?' ap-button-light':''}" href="#${href}">${text}</a>`;
const row=(a,b,state='')=>`<div class="ex-row"><span>${a}</span><b class="${state}">${b}</b></div>`;
const itemRow=(glyph,title,meta)=>`<div class="agp-row"><span class="agp-ico">${uiIcon(glyph)}</span><strong>${title}</strong><em>${meta}</em></div>`;
const headRow=(glyph,name,sub,pill)=>`<div class="agp-row"><span class="agp-ico">${uiIcon(glyph)}</span><strong>${name}<small>${sub}</small></strong>${pill?`<span class="agp-pill">${pill}</span>`:''}</div>`;
const wave=()=>`<div class="apix-wave" aria-hidden="true">${Array.from({length:40},(_,i)=>`<i style="--h:${14+Math.round(Math.abs(Math.sin(i*.7)*Math.cos(i*.23))*86)}%;--d:${-i*.07}s"></i>`).join('')}</div>`;

// Hero: one text-to-speech request, step by step.
const runSteps=[
 ['Your app sends the words',`${row('text','“Welcome. Make yourself at home.”')}${row('voice_id','&lt;voice-id&gt;')}${row('language','en')}`],
 ['Your server adds the key',`<span class="ex-tag" style="--c:#14946b"><i></i>Kept on your server</span>${row('Authorization','Bearer ••••••••')}${row('Key scope','Text to speech')}${row('Mode','Test')}`],
 ['ICORENIC returns audio',`${wave()}${row('Content type','audio/mpeg')}`],
 ['Usage is recorded',`${row('Status','200 OK','is-green')}${row('Characters','31')}${row('Recorded to','Your workspace')}<span class="ex-core-foot">One request, visible to your team.</span>`]
];
const runBody=i=>`<div class="agp-run-inner">${runSteps[i][1]}</div>`;

// Sticky story art.
const scenes=[
 `${headRow('code','Your product','Voice capabilities','Choose one')}${itemRow('wave','Speech','Words in, audio out')}${itemRow('mic','Transcription','Audio in, text out')}${itemRow('phone','Voice sessions','A live conversation')}<div class="agp-card agp-quote">Start with the experience your customer needs.</div>`,
 `${headRow('video','Your website or app','The customer experience','Step 1')}<div class="agp-card">${row('Your server','Authentication and request','is-blue')}${row('Permanent key','Environment variable')}${row('Browser sessions','Short-lived token')}<span class="ex-core-foot">The secret key stays here.</span></div>${headRow('wave','ICORENIC API','Speech, text, or a session','Step 3')}`,
 `${headRow('check','One request','From arrival to record','Lifecycle')}<div class="agp-card">${row('Request received','Validate input')}${row('Access checked','Key and scope')}${row('Response returned','Audio or JSON','is-green')}${row('Usage recorded','Workspace billing')}</div>${itemRow('shield','When a service is unavailable','A clear message and retry guidance')}`
];
const chapters=[
 {tag:'Choose a capability',title:'A voice layer for<br>what you’re building.',copy:'A spoken welcome. An audio note turned into text. A conversation inside your app. Start with the experience your customer needs.',
  steps:[['One focused integration at a time','Explore speech, transcription, and browser-session contracts on their own.'],['Keep your interface simple','Your product stays yours. Your server handles the connection.'],['Start small','One endpoint is enough for a first release.']],
  list:[['Speech','/v1/text-to-speech'],['Transcription','/v1/speech-to-text'],['Voice sessions','/v1/browser-sessions']],link:['Read the quick start','quickstart']},
 {tag:'Connect your server',title:'Your experience.<br>Your integration.',copy:'Choose the voice and language, prepare the request, and handle the response in the product you already have.',
  steps:[['Keep the secret on your server','Use an environment variable for your permanent API key.'],['Short-lived tokens for the browser','Plan browser voice experiences around a session token with server-enforced limits.'],['Use the tools you know','Standard HTTP from JavaScript, Python, or cURL.']],
  cards:[['shield','Server-side keys','Permanent keys never reach browser code.'],['code','Plain HTTP','No SDK package needed to start.'],['mic','Voices and languages','Read the available IDs from your service.'],['check','Test mode','Try the flow before a live service.']],link:['Explore the API contract','docs']},
 {tag:'Keep usage in view',title:'Build with a clear<br>view of what happens.',copy:'Make room for successful requests, usage limits, and the moments when a service is unavailable. A useful integration handles all three.',
  steps:[['Make the next step clear','Plan a helpful error message and respect retry guidance.'],['Connect usage to your workspace','Request records, character counts, and balance in one place.'],['Test the recovery','Define the limits, then try the flow before enabling a live service.']],
  list:[['Successful request','Audio or JSON'],['Usage limit reached','A clear message'],['Service unavailable','Retry guidance']],link:['Open usage','usage']}
];
const chapterBody=c=>`<div class="ex-steps">${c.steps.map(([t,d])=>`<div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>${c.cards?`<div class="ex-cards">${c.cards.map(([g,t,d])=>`<article>${uiIcon(g)}<h4>${t}</h4><p>${d}</p></article>`).join('')}</div>`:''}${c.list?`<ul class="ex-list apix-paths">${c.list.map(([a,b])=>`<li><span>${a}</span><b>${b}</b></li>`).join('')}</ul>`:''}<a class="ex-link apix-chapter-link" href="#${c.link[1]}">${c.link[0]}</a>`;

// Three ways to connect.
const endpoints=[
 {name:'Speech',glyph:'wave',path:'/v1/text-to-speech',title:'Give your words a voice.',copy:'Turn written content into spoken experiences for your app, website, or service.',request:'{\n  "text": "Welcome. Make yourself at home.",\n  "voice_id": "<voice-id>",\n  "language": "en"\n}',output:`${wave()}${row('Returns','audio/mpeg')}`,route:'studio',cta:'Explore Speech Studio'},
 {name:'Transcription',glyph:'mic',path:'/v1/speech-to-text',title:'Make spoken words useful.',copy:'Plan searchable transcripts, audio notes, and accessible content around the words people share.',request:'multipart/form-data\n\n  audio: meeting.wav\n  language: en',output:`<p class="apix-quote">“Let’s meet at the Colombo showroom on Saturday afternoon.”</p>${row('Returns','application/json')}`,route:'transcribe',cta:'Explore transcription'},
 {name:'Voice sessions',glyph:'phone',path:'/v1/browser-sessions',title:'Open a conversation.',copy:'Design a browser voice experience with a short-lived session, a clear time limit, and an easy way to end.',request:'{\n  "mode": "test",\n  "language": "en"\n}',output:`${row('Session token','&lt;short-lived-token&gt;')}${row('Mode','Test')}${row('Expiry and limits','Issued by your server')}`,route:'try-voice',cta:'Explore voice-to-voice'}
];
const caseCopy=i=>{const e=endpoints[i];return `<h3>${e.title}</h3><p>${e.copy}</p>${link(e.cta,e.route)}`;};
const casePanel=i=>{const e=endpoints[i];return `<div class="ex-call apix-req"><div class="ex-call-head"><span>${uiIcon(e.glyph)}</span><strong><em>POST</em> ${e.path}</strong><small>Request</small></div><pre>${escape(e.request)}</pre><div class="apix-out"><small>Example response</small>${e.output}</div></div><p class="ex-call-note">Proposed contract. No live request is made.</p>`;};

const examples={
 JavaScript:"const response = await fetch(\n  `${process.env.ICORENIC_BASE_URL}/v1/text-to-speech`,\n  {\n    method: 'POST',\n    headers: {\n      Authorization: `Bearer ${process.env.ICORENIC_API_KEY}`,\n      'Content-Type': 'application/json'\n    },\n    body: JSON.stringify({\n      text: 'Welcome. Make yourself at home.',\n      voice_id: '<voice-id>',\n      language: 'en'\n    })\n  }\n);\nif (!response.ok) throw new Error(await response.text());\nconst audio = await response.arrayBuffer();",
 Python:'import os\nimport requests\n\nresponse = requests.post(\n    os.environ["ICORENIC_BASE_URL"] + "/v1/text-to-speech",\n    headers={\n        "Authorization": "Bearer " + os.environ["ICORENIC_API_KEY"]\n    },\n    json={\n        "text": "Welcome. Make yourself at home.",\n        "voice_id": "<voice-id>",\n        "language": "en"\n    },\n    timeout=30,\n)\nresponse.raise_for_status()\nwith open("welcome.mp3", "wb") as audio:\n    audio.write(response.content)',
 cURL:'curl --fail-with-body \\\n  "$ICORENIC_BASE_URL/v1/text-to-speech" \\\n  -H "Authorization: Bearer $ICORENIC_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d \'{\n    "text": "Welcome. Make yourself at home.",\n    "voice_id": "<voice-id>",\n    "language": "en"\n  }\' \\\n  --output welcome.mp3'
};
const languages=Object.keys(examples);

const foundation=[
 ['Access','Keys with a purpose.','Explore key creation, scopes, test mode, and revocation in the workspace preview.',[['API keys','Create, scope and revoke','api-keys'],['Quick start','Your first request','quickstart']]],
 ['Visibility','Understand the usage.','Plan around request records, character counts, and the usage your backend reports.',[['Usage','Requests and characters','usage'],['API reference','The proposed contract','docs']]],
 ['Planning','A plan for your product.','Review proposed speech pricing and discuss transcription or live voice requirements.',[['Pricing','Pay as you go','pricing'],['Talk to us','Scope your integration','contact']]]
];
const faqs=[
 ['Is the API available to call now?','The website currently presents proposed API contracts and workspace previews. Request access to confirm the backend, supported endpoints, and service availability for your project. This page does not make live API calls.'],
 ['What can I build?','Plan spoken content, transcription workflows, and browser voice experiences. Music generation, voice cloning, and dubbing are not part of the API presented here.'],
 ['How do I authenticate?','The proposed contract uses a bearer API key from your server. Keep permanent keys out of browser code. Browser voice sessions should use short-lived tokens with limits enforced by the backend.'],
 ['Can I use JavaScript or Python?','Yes, the examples show standard HTTP requests in JavaScript and Python, plus cURL. Dedicated SDKs are planned; these examples do not require an ICORENIC SDK package.'],
 ['How are voice and language choices selected?','Use the voices endpoint to retrieve the IDs and languages available from your connected service. Confirm pronunciation and output quality with your own content before launch.'],
 ['How do usage and pricing work?','Review the proposed text-to-speech pricing on the pricing page. Transcription and live voice are scoped separately. Production usage, balances, deductions, and limits must be enforced by your connected backend.']
];

export function apiPage(icon){return `<article class="ap-page ex-page agp-page apix-page"><div class="ps-journey">
 <section class="ap-hero ps-hero" aria-labelledby="apix-title"><img class="ap-landscape ps-landscape" src="${landscape}" alt="" width="1920" height="1086" fetchpriority="high" data-still><div class="ap-hero-inner ps-intro">
  <div class="ap-demo ps-demo"><div class="agp-run apix-run" role="img" aria-label="Illustration: your app sends words, your server adds the key, ICORENIC returns audio, and the usage is recorded"><div class="agp-row"><span class="agp-ico">${uiIcon('code')}</span><strong>Text to speech<small>POST /v1/text-to-speech</small></strong><span class="agp-pill"><b data-apix-step-n>1</b><span data-apix-step-label>${runSteps[0][0]}</span></span></div><div class="agp-card agp-run-body" data-apix-run-body>${runBody(0)}</div><p class="agp-note">Illustrative request. This page makes no live API call.</p></div></div>
  <div class="ap-hero-copy ps-copy"><span class="ap-eyebrow">ICORENIC API</span><h1 id="apix-title">Your product.<br>A world<br>of voice.</h1><p>Bring speech, transcription, and conversation into the experiences you build.</p><div class="ap-actions">${link('Start building','sign-up/api',true)}<button type="button" class="ex-down" data-apix-scroll="apix-story" aria-label="Explore the API">↓</button></div></div>
 </div><div class="ap-story-art ps-art"><div class="ap-flow-scenes">${scenes.map((s,i)=>`<div class="ap-flow-scene agp-stack" data-apix-scene="${i}" aria-hidden="${i!==0}">${s}</div>`).join('')}</div><div class="ap-story-progress" aria-hidden="true">${chapters.map(c=>`<span><i></i>${c.tag}</span>`).join('')}</div></div></section>

 <section class="ap-story ps-story" id="apix-story" aria-label="Building with ICORENIC API"><div class="ap-story-copy">${chapters.map((c,i)=>`<section class="ap-chapter ps-chapter ex-chapter" data-apix-chapter="${i}"><div class="ap-mobile-scene agp-stack" aria-hidden="true">${scenes[i]}</div><span class="ap-eyebrow">${c.tag}</span><h2>${c.title}</h2><p class="ex-lede">${c.copy}</p>${chapterBody(c)}</section>`).join('')}</div></section>
 </div>
 <section class="ex-cases" id="apix-capabilities" aria-labelledby="apix-cases-title"><div class="ex-wrap ex-cases-grid">
  <div class="ex-cases-side"><h2 id="apix-cases-title">Voice, built into<br>your product.</h2><p class="ex-sub">From the first spoken word to a useful conversation. Choose the connection your experience needs.</p>
   <div class="ex-case-tabs" role="tablist" aria-orientation="vertical" aria-label="API capabilities">${endpoints.map((e,i)=>`<button type="button" role="tab" id="apix-case-${i}" data-apix-case="${i}" aria-selected="${i===0}" aria-controls="apix-case-panel" tabindex="${i===0?0:-1}"><span>${e.name}</span>${uiIcon(e.glyph)}</button>`).join('')}</div>
   <div class="ex-case-copy" id="apix-case-copy">${caseCopy(0)}</div></div>
  <div class="ex-case-stage" id="apix-case-panel" role="tabpanel" aria-labelledby="apix-case-0">${casePanel(0)}</div>
 </div></section>
 <section class="apix-code" id="apix-code" aria-labelledby="apix-code-title"><div class="ex-wrap apix-code-grid">
  <div><h2 id="apix-code-title">A few lines.<br>A new possibility.</h2><p class="ex-sub">Explore the request shape in a language you know. Set your server URL, add a server-issued key, and choose a supported voice.</p><p class="apix-code-note">These examples describe the proposed API. They need a connected backend and are not live requests. They use HTTP directly; SDKs are planned.</p><div class="ap-actions">${link('Read the quick start','quickstart',true)}<a class="apix-light-link" href="#docs">API reference</a></div></div>
  <div class="apix-window"><div class="apix-window-bar"><div class="apix-langs" role="tablist" aria-label="Code language">${languages.map((l,i)=>`<button type="button" role="tab" id="apix-lang-${i}" data-apix-lang="${i}" aria-selected="${i===0}" aria-controls="apix-lang-panel" tabindex="${i===0?0:-1}">${l}</button>`).join('')}</div><button type="button" class="apix-copy" data-apix-copy>Copy code</button></div><pre id="apix-lang-panel" role="tabpanel" aria-labelledby="apix-lang-0" tabindex="0"><code data-apix-code>${escape(examples.JavaScript)}</code></pre><div class="apix-window-foot"><span>POST /v1/text-to-speech</span><span data-apix-copy-status role="status">Server-side example</span></div></div>
 </div></section>
 <section class="ex-controls" aria-labelledby="apix-base-title"><div class="ex-wrap"><div class="ex-head"><h2 id="apix-base-title">Give your integration<br>a clear foundation.</h2><p class="ex-sub">Prepare access, test the journey, and keep the service visible to your team.</p></div>
  <div class="ex-ledger agp-ledger">${foundation.map(([name,title,copy,tools])=>`<article><h3><small>${name}</small>${title}</h3><p>${copy}</p><ul class="agp-links">${tools.map(([t,d,r])=>`<li><a href="#${r}"><span>${t}<small>${d}</small></span>${uiIcon('check')}</a></li>`).join('')}</ul></article>`).join('')}</div>
  <p class="ex-fine">Want agents your team can configure without code? <a class="agp-inline" href="#product/agents">Explore Agent Space</a>. Need a workspace set up with our team? <a class="agp-inline" href="#product/enterprise">Explore Enterprise</a>.</p></div></section>
 <section class="ex-faq apix-faq" aria-labelledby="apix-faq-title"><div class="ex-wrap ex-faq-grid"><div><h2 id="apix-faq-title">Before<br>you build.</h2><p class="ex-sub">Good questions, clear answers.</p><a class="ex-link" href="#contact">Talk about your integration</a></div>
  <div class="ex-faq-list">${faqs.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div></section>
 <section class="ap-final ex-final"><div><h2>What will you<br>build with voice?</h2><div class="ap-actions">${link('Start building','sign-up/api',true)}<a href="#contact">Talk about your integration</a></div></div><p>Speech, transcription, and voice sessions.</p></section>
 </article>${siteFooter(icon)}`;}

export function bindApiPage(root){
 if(!root)return()=>{};
 const controller=new AbortController(),{signal}=controller,reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const caseTabs=[...root.querySelectorAll('[data-apix-case]')],langTabs=[...root.querySelectorAll('[data-apix-lang]')],run=root.querySelector('.apix-run');
 const stepN=root.querySelector('[data-apix-step-n]'),stepLabel=root.querySelector('[data-apix-step-label]'),runBodyEl=root.querySelector('[data-apix-run-body]'),copyStatus=root.querySelector('[data-apix-copy-status]');
 let selectedCase=0,selectedLang=0,step=0,timer=0,onScreen=false,disposed=false;
 const setStep=i=>{step=i;stepN.textContent=String(i+1);stepLabel.textContent=runSteps[i][0];runBodyEl.innerHTML=runBody(i);};
 // The hero request advances by itself while it is on screen; with reduced motion it rests on the outcome.
 const sync=()=>{const play=onScreen&&!document.hidden&&!reduced.matches;if(play&&!timer)timer=setInterval(()=>setStep((step+1)%runSteps.length),2800);if(!play&&timer){clearInterval(timer);timer=0;}if(reduced.matches&&step!==runSteps.length-1)setStep(runSteps.length-1);};
 const observer=new IntersectionObserver(entries=>{onScreen=entries[0].isIntersecting;sync();},{threshold:.3});observer.observe(run);
 reduced.addEventListener('change',sync,{signal});document.addEventListener('visibilitychange',sync,{signal});
 const mark=(tabs,i)=>tabs.forEach((b,n)=>{b.setAttribute('aria-selected',String(n===i));b.tabIndex=n===i?0:-1;});
 const setCase=i=>{selectedCase=i;mark(caseTabs,i);const panel=root.querySelector('#apix-case-panel');panel.setAttribute('aria-labelledby',`apix-case-${i}`);panel.innerHTML=casePanel(i);root.querySelector('#apix-case-copy').innerHTML=caseCopy(i);};
 const setLang=i=>{selectedLang=i;mark(langTabs,i);root.querySelector('#apix-lang-panel').setAttribute('aria-labelledby',`apix-lang-${i}`);root.querySelector('[data-apix-code]').textContent=examples[languages[i]];copyStatus.textContent='Server-side example';};
 root.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-apix-case'))setCase(Number(b.dataset.apixCase));
  if(b.hasAttribute('data-apix-lang'))setLang(Number(b.dataset.apixLang));
  if(b.hasAttribute('data-apix-scroll'))root.querySelector(`#${b.dataset.apixScroll}`)?.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
  if(b.hasAttribute('data-apix-copy')){try{await navigator.clipboard.writeText(examples[languages[selectedLang]]);if(!disposed)copyStatus.textContent='Code copied';}catch{if(!disposed)copyStatus.textContent='Copy unavailable. Select the code to copy.';}}
 },{signal});
 const keys=(tabs,current,select,vertical)=>e=>{const fwd=vertical?['ArrowRight','ArrowDown']:['ArrowRight'],back=vertical?['ArrowLeft','ArrowUp']:['ArrowLeft'];if(![...fwd,...back,'Home','End'].includes(e.key))return;e.preventDefault();const i=e.key==='Home'?0:e.key==='End'?tabs.length-1:(current()+(fwd.includes(e.key)?1:-1)+tabs.length)%tabs.length;select(i);tabs[i].focus();};
 root.querySelector('.ex-case-tabs').addEventListener('keydown',keys(caseTabs,()=>selectedCase,setCase,true),{signal});
 root.querySelector('.apix-langs').addEventListener('keydown',keys(langTabs,()=>selectedLang,setLang,false),{signal});
 const stopScroll=bindProductScroll(root,{chapters:[...root.querySelectorAll('[data-apix-chapter]')],layers:[...root.querySelectorAll('[data-apix-scene]')],markers:[...root.querySelectorAll('.ap-story-progress i')]});
 return()=>{disposed=true;if(timer)clearInterval(timer);stopScroll();observer.disconnect();controller.abort();};
}

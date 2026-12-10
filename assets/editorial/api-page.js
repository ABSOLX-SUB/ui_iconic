import {uiIcon} from './ui-icons.js';
import {siteFooter} from './site-chrome.js';
import {mountProductWater} from './product-water.js';
import {scenePresentation} from './product-scroll.js';

const skyline='assets/editorial/creative-colombo-v1.png';
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(text,route,light=false)=>`<a class="ip-button${light?' ip-button-light':''}" href="#${route}">${text}</a>`;
const wave=()=>`<div class="ip-wave" aria-hidden="true">${Array.from({length:44},(_,i)=>`<i style="--size:${12+Math.round(Math.abs(Math.sin(i*.7)*Math.cos(i*.23))*48)}px;--delay:${-i*.07}s"></i>`).join('')}</div>`;
const endpoints=[
 {name:'Speech',path:'/v1/text-to-speech',title:'Give your words a voice.',description:'Turn written content into spoken experiences for your app, website, or service.',request:'{\n  "text": "Welcome. Make yourself at home.",\n  "voice_id": "<voice-id>",\n  "language": "en"\n}',output:`<span class="ip-small">EXAMPLE AUDIO OUTPUT</span>${wave()}<div class="ip-output-meta"><span>Welcome. Make yourself at home.</span><b>audio / mpeg</b></div>`,route:'studio',cta:'Explore Speech Studio'},
 {name:'Transcription',path:'/v1/speech-to-text',title:'Make spoken words useful.',description:'Plan searchable transcripts, audio notes, and accessible content around the words people share.',request:'multipart/form-data\n\n  audio: meeting.wav\n  language: en',output:'<span class="ip-small">EXAMPLE TRANSCRIPT</span><p class="ip-transcript">“Let’s meet at the Colombo showroom on Saturday afternoon.”</p><div class="ip-output-meta"><span>meeting.wav</span><b>application / json</b></div>',route:'transcribe',cta:'Explore transcription'},
 {name:'Voice sessions',path:'/v1/browser-sessions',title:'Open a conversation.',description:'Design a browser voice experience with a short-lived session, a clear time limit, and an easy way to end.',request:'{\n  "mode": "test",\n  "language": "en"\n}',output:'<span class="ip-small">EXAMPLE SESSION RESPONSE</span><div class="ip-session-row"><span>Session token</span><strong>&lt;short-lived-token&gt;</strong></div><div class="ip-session-row"><span>Mode</span><strong>Test</strong></div><div class="ip-session-row"><span>Expiry & limits</span><strong>Issued by your server</strong></div>',route:'try-voice',cta:'Explore voice-to-voice'}
];
const requestPreview=i=>`<div class="ip-endpoint"><span>POST</span><code>${endpoints[i].path}</code></div><pre>${escape(endpoints[i].request)}</pre>`;
const tabs=(items,prefix,label)=>`<div class="ip-tabs" role="tablist" aria-label="${label}">${items.map((s,i)=>`<button type="button" role="tab" id="${prefix}-${i}" data-${prefix}="${i}" aria-selected="${i===0}" aria-controls="${prefix}-panel" tabindex="${i===0?0:-1}">${s}</button>`).join('')}</div>`;
const stages=[
 {label:'Choose a capability',title:'A voice layer for<br>what you’re building.',copy:'A spoken welcome. An audio note turned into text. A conversation inside your app. Start with the experience your customer needs.',detail:'One focused integration at a time.',body:'Explore speech, transcription, and browser-session contracts. Keep your interface simple while your server handles the connection.',visual:`<div class="ip-visual-label">YOUR PRODUCT / VOICE CAPABILITIES</div><div class="ip-cap-row"><span>A few words</span><strong>Speech</strong></div><div class="ip-cap-row"><span>An audio recording</span><strong>Transcription</strong></div><div class="ip-cap-row"><span>A live interaction</span><strong>Voice sessions</strong></div><div class="ip-visual-foot">Your interface. A more human experience.</div>`},
 {label:'Connect your server',title:'Your experience.<br>Your integration.',copy:'Choose the voice and language, prepare the request, and handle the response in the product you already have.',detail:'Keep the secret on your server.',body:'Use an environment variable for your permanent API key. For browser experiences, plan a short-lived session token with server-enforced limits.',visual:`<div class="ip-visual-label">A SIMPLE CONNECTION</div><div class="ip-system"><small>YOUR WEBSITE OR APP</small><strong>The customer experience</strong></div><div class="ip-connector"></div><div class="ip-system ip-system-blue"><small>YOUR SERVER</small><strong>Authentication & request</strong><span>Secret key stays here</span></div><div class="ip-connector"></div><div class="ip-system"><small>ICORENIC API</small><strong>Speech, text, or a session</strong></div>`},
 {label:'Keep usage in view',title:'Build with a clear<br>view of what happens.',copy:'Make room for successful requests, usage limits, and the moments when a service is unavailable. A useful integration handles all three.',detail:'Make the next step clear.',body:'Plan a helpful error message, respect retry guidance, and connect usage and balance records to your workspace. Test the flow before enabling a live service.',visual:`<div class="ip-visual-label">REQUEST LIFECYCLE / ILLUSTRATIVE</div><div class="ip-request-row"><span>Request received</span><b>Validate input</b></div><div class="ip-request-row"><span>Access checked</span><b>Key & scope</b></div><div class="ip-request-row"><span>Response returned</span><b>Audio or JSON</b></div><div class="ip-request-row"><span>Usage recorded</span><b>Workspace billing</b></div><div class="ip-visual-foot">Define the limits. Test the recovery.</div>`}
];
const examples={
 JavaScript:"const response = await fetch(\n  `${process.env.ICORENIC_BASE_URL}/v1/text-to-speech`,\n  {\n    method: 'POST',\n    headers: {\n      Authorization: `Bearer ${process.env.ICORENIC_API_KEY}`,\n      'Content-Type': 'application/json'\n    },\n    body: JSON.stringify({\n      text: 'Welcome. Make yourself at home.',\n      voice_id: '<voice-id>',\n      language: 'en'\n    })\n  }\n);\nif (!response.ok) throw new Error(await response.text());\nconst audio = await response.arrayBuffer();",
 Python:'import os\nimport requests\n\nresponse = requests.post(\n    os.environ["ICORENIC_BASE_URL"] + "/v1/text-to-speech",\n    headers={\n        "Authorization": "Bearer " + os.environ["ICORENIC_API_KEY"]\n    },\n    json={\n        "text": "Welcome. Make yourself at home.",\n        "voice_id": "<voice-id>",\n        "language": "en"\n    },\n    timeout=30,\n)\nresponse.raise_for_status()\nwith open("welcome.mp3", "wb") as audio:\n    audio.write(response.content)',
 cURL:'curl --fail-with-body \\\n  "$ICORENIC_BASE_URL/v1/text-to-speech" \\\n  -H "Authorization: Bearer $ICORENIC_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d \'{\n    "text": "Welcome. Make yourself at home.",\n    "voice_id": "<voice-id>",\n    "language": "en"\n  }\' \\\n  --output welcome.mp3'
};
const languages=Object.keys(examples);
const capabilityMedia=[
 {file:'api-speech-higgsfield-v1.webp',alt:'A silver studio microphone on a cobalt stand with a flowing blue ribbon',label:'TEXT TO SPEECH',title:'Make words speak.',copy:'Give articles, lessons, and product experiences a voice people can listen to.',action:'Explore speech'},
 {file:'api-transcription-higgsfield-v1.webp',alt:'A silver audio recorder on cream paper beside a blue pencil',label:'SPEECH TO TEXT',title:'Turn audio into ideas.',copy:'Bring recorded conversations into searchable notes, transcripts, and useful content.',action:'Explore transcription'},
 {file:'api-sessions-higgsfield-v1.webp',alt:'Silver and navy headphones with a microphone beside a laptop in soft daylight',label:'VOICE SESSIONS',title:'Make room for conversation.',copy:'Plan voice experiences that let people speak, ask a question, and find their next step.',action:'Explore voice sessions'}
];

export function apiPage(icon){return `<article class="ip-page"><div class="ip-journey">
 <section class="ip-hero" aria-labelledby="ip-title"><img class="ip-landscape" src="${skyline}" alt="" width="1672" height="941" fetchpriority="high"><div class="ip-hero-inner">
  <div class="ip-demo"><div class="ip-demo-caption"><span>ICORENIC API</span><span>Your first connection</span></div><div class="ip-demo-window">${tabs(endpoints.map(x=>x.name),'ip-capability','API capabilities')}<div id="ip-capability-panel" role="tabpanel" aria-labelledby="ip-capability-0"><div data-ip-request>${requestPreview(0)}</div><div class="ip-response" data-ip-response>${endpoints[0].output}</div></div><div class="ip-demo-bottom"><span>Contract preview · no API call</span><button type="button" data-ip-run>Preview response</button></div><span class="ip-live sr-only" data-ip-feedback role="status"></span></div><p class="ip-demo-note">Proposed API contracts. Live access requires backend setup.</p></div>
  <div class="ip-hero-copy"><span class="ip-eyebrow">ICORENIC API / FOR DEVELOPERS</span><h1 id="ip-title">Your product.<br>A world<br>of voice.</h1><p>Bring speech, transcription, and conversation into the experiences you build.</p><div class="ip-actions">${button('Start building','sign-up/api',true)}<a class="ip-text-link" href="#sign-up/api">Create an API account</a></div></div>
 </div><div class="ip-story-art"><div class="ip-story-window">${stages.map((s,i)=>`<div class="ip-scene" data-ip-scene="${i}" aria-hidden="${i!==0}">${s.visual}</div>`).join('')}</div><div class="ip-stage-nav" aria-label="Integration stages">${stages.map((s,i)=>`<button type="button" data-ip-step="${i}" ${i===0?'aria-current="step"':''}>${s.label}</button>`).join('')}</div><span class="ip-art-foot">A LITTLE CODE. A CLOSER CONNECTION.</span></div><span class="ip-hero-foot">BUILT FOR YOUR NEXT IDEA.</span></section>

 <section class="ip-story" id="ip-story" aria-label="Building with ICORENIC API"><div>${stages.map((s,i)=>`<section class="ip-chapter" data-ip-chapter="${i}"><div class="ip-mobile-visual" aria-hidden="true">${s.visual}</div><span class="ip-eyebrow">${s.label.toUpperCase()}</span><h2>${s.title}</h2><p>${s.copy}</p><div class="ip-detail"><h3>${s.detail}</h3><p>${s.body}</p></div>${i===0?'<div class="ip-chips"><span>Text to speech</span><span>Speech to text</span><span>Voice sessions</span></div>':i===1?'<a class="ip-inline" href="#quickstart">Read the quick start</a>':'<a class="ip-inline" href="#docs">Explore the API contract</a>'}</section>`).join('')}</div></section>
 </div>
 <section class="ip-section ip-capabilities" id="ip-capabilities"><div class="ip-heading"><div><span class="ip-eyebrow">THREE WAYS TO CONNECT</span><h2>Voice, built into<br>your product.</h2></div><p>From the first spoken word to a useful conversation. Choose the connection your experience needs.</p></div><div class="ip-cap-grid">${capabilityMedia.map((m,i)=>`<article class="ip-cap-card" style="--ip-card-delay:${i*80}ms"><div class="ip-cap-art"><img src="assets/editorial/${m.file}" alt="${m.alt}" width="1024" height="688" loading="lazy" decoding="async"></div><div class="ip-cap-copy"><span class="ip-eyebrow">${m.label}</span><h3>${uiIcon(['wave','mic','phone'][i])}${m.title}</h3><p>${m.copy}</p><a class="ip-inline" href="#${endpoints[i].route}">${m.action}</a></div></article>`).join('')}</div></section>
 <section class="ip-code-section" id="ip-code"><div class="ip-section ip-code-layout"><div class="ip-code-copy"><span class="ip-eyebrow">FROM AN IDEA TO A REQUEST</span><h2>A few lines.<br>A new possibility.</h2><p>Explore the request shape in a language you know. Set your server URL, add a server-issued key, and choose a supported voice.</p><p class="ip-contract-note">These examples describe the proposed API. They require a connected backend and are not live requests. JavaScript and Python examples use HTTP directly; SDKs are planned.</p><div class="ip-actions">${button('Read the quick start','quickstart',true)}<a href="#docs" class="ip-text-link">API reference</a></div></div><div class="ip-code-window">${tabs(languages,'ip-language','Code language')}<div class="ip-code-toolbar"><span>SERVER-SIDE EXAMPLE</span><button type="button" data-ip-copy>Copy code</button></div><pre id="ip-language-panel" role="tabpanel" aria-labelledby="ip-language-0" tabindex="0"><code data-ip-code>${escape(examples.JavaScript)}</code></pre><div class="ip-code-foot"><span>POST /v1/text-to-speech</span><span data-ip-copy-status role="status">Proposed contract</span></div></div></div></section>
 <section class="ip-section ip-build"><div class="ip-heading"><div><span class="ip-eyebrow">THE DETAILS BEHIND THE EXPERIENCE</span><h2>Give your integration<br>a clear foundation.</h2></div><p>Prepare access, test the journey, and keep the service visible to your team.</p></div><div class="ip-build-grid"><a href="#api-keys"><span>ACCESS</span><h3>Keys with a purpose.</h3><p>Explore key creation, scopes, test mode, and revocation in the workspace preview.</p><b>Explore API keys</b></a><a href="#usage"><span>VISIBILITY</span><h3>Understand the usage.</h3><p>Plan around request records, character counts, and the usage your backend reports.</p><b>Open usage</b></a><a href="#pricing"><span>PLANNING</span><h3>A plan for your product.</h3><p>Review proposed speech pricing and discuss transcription or live voice requirements.</p><b>Explore pricing</b></a></div></section>
 <section class="ip-section ip-faq"><div><span class="ip-eyebrow">BEFORE YOU BUILD</span><h2>Good questions.<br>Clear answers.</h2></div><div>${[
 ['Is the API available to call now?','The website currently presents proposed API contracts and workspace previews. Request access to confirm the backend, supported endpoints, and service availability for your project. This page does not make live API calls.'],
 ['What can I build?','Plan spoken content, transcription workflows, and browser voice experiences. Music generation, voice cloning, and dubbing are not part of the API presented here.'],
 ['How do I authenticate?','The proposed contract uses a bearer API key from your server. Keep permanent keys out of browser code. Browser voice sessions should use short-lived tokens with limits enforced by the backend.'],
 ['Can I use JavaScript or Python?','Yes, the examples show standard HTTP requests in JavaScript and Python, plus cURL. Dedicated SDKs are planned; these examples do not require an ICORENIC SDK package.'],
 ['How are voice and language choices selected?','Use the voices endpoint to retrieve the IDs and languages available from your connected service. Confirm pronunciation and output quality with your own content before launch.'],
 ['How do usage and pricing work?','Review the proposed text-to-speech pricing on the pricing page. Transcription and live voice are scoped separately. Production usage, balances, deductions, and limits must be enforced by your connected backend.']
 ].map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>
 <section class="ip-final"><span class="ip-eyebrow">YOUR PRODUCT. YOUR NEXT POSSIBILITY.</span><h2>What will you<br>build with voice?</h2><div class="ip-actions">${button('Start building','sign-up/api',true)}${button('Talk about your integration','contact')}</div></section>
 </article>${siteFooter(icon)}`;}

export function bindApiPage(root){
 if(!root)return()=>{};
 const controller=new AbortController(),{signal}=controller,reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const water=mountProductWater(root);
 const capabilityTabs=[...root.querySelectorAll('[data-ip-capability]')],languageTabs=[...root.querySelectorAll('[data-ip-language]')],chapters=[...root.querySelectorAll('[data-ip-chapter]')],scenes=[...root.querySelectorAll('[data-ip-scene]')],steps=[...root.querySelectorAll('[data-ip-step]')];
 let capability=0,language=0,frame=0,previewTimer=0,disposed=false;
 const selectTabs=(tabs,index,panel)=>{tabs.forEach((b,i)=>{b.setAttribute('aria-selected',String(i===index));b.tabIndex=i===index?0:-1;});root.querySelector(`#${panel}`).setAttribute('aria-labelledby',tabs[index].id);};
 const setCapability=i=>{clearTimeout(previewTimer);root.querySelector('[data-ip-run]').disabled=false;root.querySelector('[data-ip-run]').textContent='Preview response';root.querySelector('.ip-response').classList.remove('is-previewing');capability=i;selectTabs(capabilityTabs,i,'ip-capability-panel');root.querySelector('[data-ip-request]').innerHTML=requestPreview(i);root.querySelector('[data-ip-response]').innerHTML=endpoints[i].output;root.querySelector('[data-ip-feedback]').textContent='';};
 const setLanguage=i=>{language=i;selectTabs(languageTabs,i,'ip-language-panel');root.querySelector('[data-ip-code]').textContent=examples[languages[i]];root.querySelector('[data-ip-copy-status]').textContent='Proposed contract';};
 const scrollTo=el=>el?.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
 root.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-ip-capability'))setCapability(Number(b.dataset.ipCapability));if(b.hasAttribute('data-ip-language'))setLanguage(Number(b.dataset.ipLanguage));if(b.hasAttribute('data-ip-scroll'))scrollTo(root.querySelector(`#${b.dataset.ipScroll}`));if(b.hasAttribute('data-ip-step'))scrollTo(chapters[Number(b.dataset.ipStep)]);
  if(b.hasAttribute('data-ip-run')){clearTimeout(previewTimer);b.disabled=true;b.textContent='Previewing…';root.querySelector('.ip-response').classList.add('is-previewing');previewTimer=setTimeout(()=>{if(disposed)return;b.disabled=false;b.textContent='Preview again';root.querySelector('.ip-response').classList.remove('is-previewing');root.querySelector('[data-ip-feedback]').textContent=`${endpoints[capability].name} sample response shown. No live request was made.`;},reduced.matches?0:1100);}
  if(b.hasAttribute('data-ip-copy')){const status=root.querySelector('[data-ip-copy-status]');try{await navigator.clipboard.writeText(examples[languages[language]]);if(!disposed)status.textContent='Code copied';}catch{if(!disposed)status.textContent='Copy unavailable. Select the code to copy.';}}
 },{signal});
 const keys=(e,tabs,index,select)=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;select(next);tabs[next].focus();};
 root.querySelector('[aria-label="API capabilities"]').addEventListener('keydown',e=>keys(e,capabilityTabs,capability,setCapability),{signal});root.querySelector('[aria-label="Code language"]').addEventListener('keydown',e=>keys(e,languageTabs,language,setLanguage),{signal});
 const clamp=n=>Math.max(0,Math.min(1,n));
 const journey=root.querySelector('.ip-journey'),heroInner=root.querySelector('.ip-hero-inner'),art=root.querySelector('.ip-story-art');
 const desktop=matchMedia('(min-width: 801px)');
 let targetOpening=0,targetProgress=0,opening=0,progress=0,lastTime=0;
 const smoothstep=n=>{const t=clamp(n);return t*t*(3-2*t);};
 const measure=()=>{
  const top=0,height=Math.max(innerHeight,530);
  targetOpening=clamp((top-journey.getBoundingClientRect().top)/(height*.8));
  const center=top+height*.5;
  const centers=chapters.map(el=>{const r=el.getBoundingClientRect();return r.top+r.height/2;});
  targetProgress=0;
  for(let i=0;i<centers.length-1;i++)if(center>=centers[i])targetProgress=i+clamp((center-centers[i])/(centers[i+1]-centers[i]));
 };
 const update=time=>{
  if(disposed)return;
  frame=0;
  const dt=lastTime?Math.min(time-lastTime,64):16.67;
  lastTime=time;
  // Time-based damping smooths mouse-wheel steps without intercepting scrolling.
  const blend=reduced.matches||!desktop.matches?1:1-Math.exp(-dt/110);
  opening+=(targetOpening-opening)*blend;
  progress+=(targetProgress-progress)*blend;
  const pending=Math.abs(targetOpening-opening)>.0001||Math.abs(targetProgress-progress)>.0001;
  if(!pending){opening=targetOpening;progress=targetProgress;}
  const reveal=reduced.matches?Number(opening>.5):smoothstep(opening);
  const introAlpha=1-smoothstep(opening/.65);
  const demoAlpha=1-smoothstep((opening-.06)/.2);
  const sceneAlpha=smoothstep((opening-.28)/.2);
  water.setProgress(opening);
  journey.style.setProperty('--ip-close',`${reveal*50}%`);
  journey.style.setProperty('--ip-intro-alpha',String(introAlpha));
  journey.style.setProperty('--ip-demo-alpha',String(demoAlpha));
  journey.style.setProperty('--ip-intro-y',`${reduced.matches?0:-opening*55}px`);
  journey.style.setProperty('--ip-scene-alpha',String(sceneAlpha));
  journey.style.setProperty('--ip-landscape-x',`${reduced.matches?0:-opening*7}%`);
  heroInner.inert=desktop.matches&&demoAlpha<.05;
  art.inert=!desktop.matches||sceneAlpha<.05;
  heroInner.setAttribute('aria-hidden',String(heroInner.inert));
  art.setAttribute('aria-hidden',String(art.inert));
  const active=Math.round(progress);
  scenes.forEach((el,i)=>{
   const {alpha,y}=scenePresentation(progress,i,reduced.matches);
   el.style.opacity=String(alpha);
   el.style.visibility=alpha<.001?'hidden':'visible';
   el.style.transform=`translate3d(0,${y}px,0)`;
   el.setAttribute('aria-hidden',String(i!==active));
  });
  steps.forEach((b,i)=>{if(i===active)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
  if(pending)frame=requestAnimationFrame(update);else lastTime=0;
 };
 const schedule=()=>{measure();if(!frame)frame=requestAnimationFrame(update);};
 const reset=()=>{measure();opening=targetOpening;progress=targetProgress;lastTime=0;if(!frame)frame=requestAnimationFrame(update);};
 window.addEventListener('scroll',schedule,{passive:true,signal});window.addEventListener('resize',reset,{signal});reduced.addEventListener('change',reset,{signal});reset();
 const cardObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('ip-in-view');cardObserver.unobserve(entry.target);}}),{threshold:.16});root.querySelectorAll('.ip-cap-card').forEach(card=>cardObserver.observe(card));
 return()=>{disposed=true;controller.abort();cardObserver.disconnect();cancelAnimationFrame(frame);clearTimeout(previewTimer);water();};
}

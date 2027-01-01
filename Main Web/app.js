import {getApiRequestLogs} from './assets/platform-ui/api-request-log-client.js';
import {getWorkspaceAnalytics} from './assets/platform-ui/analytics-client.js';
import {initKnowledgePersistence,isServerKnowledge} from './assets/platform-ui/knowledge-persistence.js';
import {createRecordStore,CAMPAIGN_PURPOSES,CAMPAIGN_LANGUAGES} from './assets/platform-ui/workspace-record-client.js';
import {listConversations, getConversation, summaryMessage} from './assets/platform-ui/conversation-client.js';

import { initAgentPersistence } from './assets/platform-ui/agent-persistence.js';
import { isServerAgent } from './assets/platform-ui/agent-mapping.js';
import {generateSpeech,transcribeSpeech,connectSpeechKey,clearSpeechKey} from './assets/platform-ui/speech-client.js';
import {refreshBilling,updateCreditDisplay} from './assets/platform-ui/billing-client.js';
import {resolveProductRoute} from './assets/platform-ui/product-scope.js';
import {speechPayload,transcriptionForm,speechError} from './assets/platform-ui/speech-contract.js';
import {initApiWorkspace} from './assets/platform-ui/api-workspace.js';
import {initAgentWorkspace} from './assets/platform-ui/agent-workspace.js';
import {initAgentLlmPanel} from './assets/platform-ui/agent-llm-panel.js';
initAgentLlmPanel();
import {initWorkspaceShell} from './assets/platform-ui/workspace-shell.js';
import {getAccount,platformRequest} from './assets/platform-ui/auth-client.js';
import {initSuite} from './assets/platform-ui/suite.js';
import {initPlatform} from './platform.js';
import {LANGUAGES as LANG,escapeHTML as esc,safeURL,detectLanguage,validateAgent,parseCSV,csvCell,summarizeCalls} from './core.js';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const iconPaths={home:'M3 10 12 3l9 7v10H3z M9 20v-7h6v7',wave:'M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4',library:'M4 4h5v16H4z M12 4h3v16h-3z M18 4l3 15',agent:'M5 8h14v12H5z M12 4v4 M9 12v2m6-2v2 M9 17h6',phone:'M7 3 3 6c1 8 7 14 15 15l3-4-5-4-3 2-4-4 2-3z',flow:'M4 3h6v5H4z M14 16h6v5h-6z M3 16h6v5H3z M7 8v4h10v4 M6 12v4',chart:'M4 20V4 M4 20h17 M8 15v-4m5 4V6m5 9v-6',book:'M3 4h7l2 2 2-2h7v16h-7l-2 1-2-1H3z M12 6v15',plug:'M8 3v5m8-5v5 M5 8h14v3a7 7 0 0 1-7 7v4 M12 18a7 7 0 0 1-7-7',code:'m8 6-6 6 6 6m8-12 6 6-6 6 M14 3l-4 18',settings:'M9 3h6l1 4 4 1v6l-4 2-1 5H9l-1-5-5-2V8l5-1z M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0',search:'M16 16l5 5 M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0',help:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20 M9 8a3 3 0 1 1 5 2c-2 1-2 2-2 3 M12 17h.01',menu:'M4 6h16M4 12h16M4 18h16',close:'m6 6 12 12M6 18 18 6',arrow:'M5 12h14m-5-5 5 5-5 5',plus:'M12 5v14M5 12h14',check:'m5 12 4 4L19 6',play:'m8 4 12 8-12 8z',save:'M4 3h13l4 4v14H3V3z M7 3v6h9V3 M7 21v-8h10v8',download:'M12 3v12m-5-5 5 5 5-5 M4 16v5h16v-5',upload:'M12 16V3m-5 5 5-5 5 5 M4 16v5h16v-5',trash:'M4 6h16M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7m4-7v7',copy:'M8 8h13v13H8z M16 8V3H3v13h5',bookmark:'M6 3h12v18l-6-4-6 4z',calendar:'M4 5h16v16H4z M8 2v6m8-6v6M4 10h16',shield:'M12 2 3 6v6c0 6 9 10 9 10s9-4 9-10V6z M8 12l3 3 5-6',mic:'M9 4a3 3 0 0 1 6 0v8a3 3 0 0 1-6 0z M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3 M8 22h8',globe:'M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0 M2 12h20 M12 2c-6 6-6 14 0 20 6-6 6-14 0-20',monitor:'M3 3h18v13H3z M12 16v5 M7 21h10',spark:'m12 2 2 7 8 3-8 3-2 7-2-7-8-3 8-3z'};
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${iconPaths[name]||iconPaths.spark}"/></svg>`;
const uid=()=>crypto.randomUUID();
const activeAccount = await getAccount().catch(() => null);
const key = activeAccount
  ? 'icorenic.workspace.v2.' + activeAccount.id + '.' + activeAccount.workspaceId
  : 'icorenic.workspace.guest.v2';

const protectedRoutes = new Set([
  'home', 'studio', 'voices', 'transcribe',
  'agent-home', 'agents', 'agent', 'agent-call',
  'campaigns', 'workflows', 'analytics', 'monitoring',
  'knowledge', 'integrations', 'developers',
  'developer-hub', 'api-mcp', 'api-keys',
  'api-playground', 'api-usage', 'api-logs',
  'api-settings', 'balance', 'usage', 'settings',
  'documents', 'product-sheets', 'knowledge-test',
  'buyers', 'records', 'workspace', 'plans'
]);

function needsAccount(path) {
  const page = path.split('/')[0];
  return protectedRoutes.has(page) || page.startsWith('creator-');
}

function enforceAccount(path) {
  if (activeAccount || !needsAccount(path)) return true;

  const product = /^(api-|developer|balance|usage)/.test(path)
    ? 'api'
    : 'agent';

  history.replaceState(null, '', '#sign-in/' + product);
  return false;
}
const initial=()=>({version:2,workspace:{name:'My workspace',owner:'Your workspace',email:'',language:'si',plan:'Explore'},agents:[],scripts:[],campaigns:[],knowledge:[],workflows:[],calls:[],savedVoices:[],integrations:{},reviews:{}});
let state;try{const parsed=JSON.parse(localStorage.getItem(key)||'null');state=parsed?.version===2?{...initial(),...parsed}:initial();}catch{state=initial();}
if(activeAccount){state.workspace.owner=activeAccount.name;state.workspace.email=activeAccount.email;}
let storageOK=true,toastTimer,cleanups=[],route='home',currentEditor=null,editorTab='identity',homeFilter='all',voiceFilter={language:'all',category:'all',query:'',saved:false},callFilter={source:'own',language:'all',status:'all',query:'',days:'30'},plan='Explore';
const config=window.ICORENIC_CONFIG||{};
function save(){try{localStorage.setItem(key,JSON.stringify(state));storageOK=true;return true;}catch{storageOK=false;toast('Storage is full or unavailable. Export your workspace to keep your changes.');return false;}}
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),4000);}
function download(content,name,type='application/json'){const blob=content instanceof Blob?content:new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
async function copy(text){try{await navigator.clipboard.writeText(text);toast('Copied to clipboard.');}catch{toast('Clipboard unavailable. Select and copy the text instead.');}}
function btn(label,action,kind='dark',id='',symbol='arrow'){return `<button class="btn ${kind}" data-action="${action}" ${id?`data-id="${esc(id)}"`:''}>${label}${symbol?icon(symbol):''}</button>`;}
function link(label,to,kind='dark',symbol='arrow'){return `<a class="btn ${kind}" href="#${to}">${label}${symbol?icon(symbol):''}</a>`;}
function pill(text,color=''){return `<span class="pill ${color}">${esc(text)}</span>`;}
function notice(text,type=''){return `<div class="notice ${type}">${icon('help')}<span>${text}</span></div>`;}
function heading(title,subtitle,actions=''){return `<div class="page-heading"><div><h1>${title}</h1><p>${subtitle}</p></div><div class="heading-actions">${actions}</div></div>`;}
function empty(title,text,action=''){return `<div class="empty">${icon('spark')}<h3>${title}</h3><p>${text}</p>${action}</div>`;}
const langName=id=>LANG.find(l=>l.id===id)?.name||id;
function options(values,current){return values.map(v=>{const [id,label]=Array.isArray(v)?v:[v,v];return `<option value="${esc(id)}" ${current===id?'selected':''}>${esc(label)}</option>`;}).join('');}
function field(label,name,value='',type='text',extra=''){return `<label class="field"><span>${label}</span><input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;}
function select(label,name,values,current,extra=''){return `<label class="field"><span>${label}</span><select name="${name}" ${extra}>${options(values,current)}</select></label>`;}
function textarea(label,name,value,extra=''){return `<label class="field"><span>${label}</span><textarea name="${name}" ${extra}>${esc(value)}</textarea></label>`;}
const routes=[['agents','Voice Agents','agent','CONVERSE'],['campaigns','Campaigns','phone',''],['workflows','Workflows','flow',''],['analytics','Call Analytics','chart',''],['monitoring','Agent Monitoring','shield',''],['knowledge','Knowledge Base','book','CONNECT'],['integrations','Integrations','plug',''],['developers','API & Developers','code','']];
function renderNav(){$('#side-nav').innerHTML=routes.map(([id,title,ic,group])=>`${group?`<span class="nav-group-title">${group}</span>`:''}<a class="nav-item ${location.hash.slice(1)===id||(route==='agent'&&id==='agents')?'active':''}" href="#${id}" ${location.hash.slice(1)===id?'aria-current="page"':''}>${icon(ic)}<span>${title}</span>${id==='agents'&&state.agents.length?`<span class="nav-badge">${state.agents.length}</span>`:''}</a>`).join('');$('#workspace-name').textContent=state.workspace.name;$('#profile-name').textContent=state.workspace.owner;$$('.avatar').forEach(el=>el.textContent=(state.workspace.owner||'I').slice(0,1).toUpperCase());$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));}
function modal(title,intro,body,wide=false){$('#modal-body').innerHTML=`<div class="modal-eyebrow">ICORENIC WORKSPACE</div><h2 id="modal-title">${title}</h2>${intro?`<p class="modal-intro">${intro}</p>`:''}${body}`;$('#modal').classList.toggle('wide',wide);if(!$('#modal').open)$('#modal').showModal();document.body.style.overflow='hidden';}
function closeModal(){$('#modal').close();}
$('#modal').addEventListener('close',()=>{document.body.style.overflow='';if(testSession){testSession=null;}});
$('.modal-close').addEventListener('click',closeModal);
$('#modal').addEventListener('click',e=>{if(e.target!==$('#modal'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();});
const mobileQuery=window.matchMedia('(max-width:640px)');
function mobileNav(open){$('#sidebar').classList.toggle('open',open);$('#sidebar').inert=mobileQuery.matches&&!open;$('#nav-scrim').hidden=!open;$('#menu-toggle').setAttribute('aria-expanded',String(open));}
mobileQuery.addEventListener('change',()=>mobileNav(false));
$('.skip').addEventListener('click',e=>{e.preventDefault();$('#main').focus();window.scrollTo({top:0,behavior:'instant'});});
$('#menu-toggle').addEventListener('click',()=>mobileNav(!$('#sidebar').classList.contains('open')));$('#nav-scrim').addEventListener('click',()=>mobileNav(false));
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch();}if(e.key==='Escape')mobileNav(false);});

const serviceTiles=[{id:'studio',title:'Text to<br>something human.',desc:'Turn Sinhala words into a voice worth listening to.',tag:'TEXT TO SPEECH',group:'create',art:0},{id:'agents',title:'Your next<br>great conversation.',desc:'Build an agent that speaks your customer’s language.',tag:'VOICE AGENTS',group:'converse',art:1},{id:'voices',title:'Find your<br>signature voice.',desc:'Explore voices, styles, and a little personality.',tag:'VOICE LIBRARY',group:'create',art:2},{id:'campaigns',title:'Every call.<br>A new possibility.',desc:'Plan campaigns that connect, follow up, and care.',tag:'CAMPAIGNS',group:'converse',art:3},{id:'workflows',title:'Make the next<br>step effortless.',desc:'Shape the journey, from first hello to follow-up.',tag:'WORKFLOWS',group:'converse',art:4},{id:'analytics',title:'Listen closer.<br>Learn more.',desc:'Transcripts, outcomes, and the full conversation.',tag:'CALL ANALYTICS',group:'converse',art:5}];
const heroLanguages = {
 si: {name:'Sinhala',label:'සිංහල',greeting:'ආයුබෝවන්!',message:'මම ICORENIC සහායකයා. අද ඔබට උදව් කළ හැක්කේ කෙසේද?',customer:'මට හමුවීමක් වෙන් කරගන්න පුළුවන්ද?',translation:'Hello! I’m your ICORENIC assistant. How can I help you today?'},
 ta: {name:'Tamil',label:'தமிழ்',greeting:'வணக்கம்!',message:'நான் ICORENIC உதவியாளர். இன்று உங்களுக்கு எப்படி உதவ முடியும்?',customer:'நான் ஒரு சந்திப்பை முன்பதிவு செய்யலாமா?',translation:'Hello! I’m your ICORENIC assistant. How can I help you today?'},
 en: {name:'English',label:'English',greeting:'Hello there!',message:'I’m your ICORENIC assistant. How can I help you today?',customer:'Could I book an appointment, please?',translation:'One agent. A conversation in the language you choose.'}
};
let heroLanguage='si';
function heroConversation(){const l=heroLanguages[heroLanguage];return `<div class="call-message agent-message"><span class="message-label">ICORENIC AGENT</span><strong lang="${heroLanguage}">${l.greeting}</strong><p lang="${heroLanguage}">${l.message}</p><small>${l.translation}</small></div><div class="call-message caller-message"><span class="message-label">CUSTOMER</span><p lang="${heroLanguage}">${l.customer}</p></div>`;}
function home(){return `<div class="welcome-heading"><div><h1>Your voice. Your workspace.</h1><p>Built for the way Sri Lanka speaks.</p></div><span class="home-edition">THE ICORENIC PLATFORM <span>01 / OVERVIEW</span></span></div><section class="call-hero" aria-labelledby="call-hero-title"><div class="call-hero-copy"><span class="hero-kicker"><i></i> SINHALA-FIRST VOICE AI</span><h2 id="call-hero-title">Your next<br>call agent.<br><span>Speaks Sinhala.</span></h2><p>Make every conversation feel closer. Sinhala-first voice agents for customer support, COD orders, recruitment, and finance.</p><div class="call-hero-actions">${btn('Try the '+heroLanguages[heroLanguage].name+' agent','hero-test','hero-primary','','phone')}${btn('Build your agent','new-agent','hero-secondary','','arrow')}</div><div class="hero-language-line"><span lang="si">සිංහල</span><span lang="ta">தமிழ்</span><span>English</span><b>Sinhala · Tamil · English</b></div></div><div class="call-stage"><div class="signal-grid" aria-hidden="true"></div><span class="stage-caption">LOCAL LANGUAGE. HUMAN CONNECTION.</span><div class="hero-call-card"><div class="call-card-heading"><span class="call-agent-symbol">${icon('agent')}</span><div><strong>Meet your AI call agent</strong><span>ICORENIC / CONVERSATION PREVIEW</span></div><span class="preview-dot" title="Interactive preview"></span></div><div class="call-language-tabs" aria-label="Preview language">${Object.entries(heroLanguages).map(([key,l])=>`<button data-action="hero-language" data-id="${key}" lang="${key}" aria-pressed="${heroLanguage===key}" class="${heroLanguage===key?'active':''}">${l.label}</button>`).join('')}</div><div class="hero-conversation" id="hero-conversation" aria-live="polite">${heroConversation()}</div><div class="call-wave" aria-hidden="true">${Array.from({length:35},(_,i)=>`<i style="--bar:${10+Math.round(Math.abs(Math.sin(i*1.7))*25)}px;--delay:${i*.045}s"></i>`).join('')}</div><div class="call-card-footer"><span>${icon('globe')}<span id="hero-detected">${heroLanguages[heroLanguage].name} selected</span></span><button data-action="hero-test" aria-label="Test selected language agent">${icon('arrow')}</button></div></div><span class="hero-preview-note">Interactive text preview · no live call</span></div></section><div class="hero-capabilities"><a href="#agents"><span>01</span><div><strong>Start in their language.</strong><small>Sinhala, Tamil & English agent setup</small></div>${icon('arrow')}</a><a href="#workflows"><span>02</span><div><strong>Keep the conversation going.</strong><small>Calling journeys & follow-up workflows</small></div>${icon('arrow')}</a><a href="#analytics"><span>03</span><div><strong>Make every call count.</strong><small>Transcripts, durations & conversation insights</small></div>${icon('arrow')}</a></div><div class="section-toolbar"><h2>One platform. Every conversation.</h2><div class="segmented" aria-label="Filter tools">${[['all','All tools'],['create','Create'],['converse','Converse']].map(([v,t])=>`<button data-action="home-filter" data-id="${v}" class="${homeFilter===v?'active':''}" aria-pressed="${homeFilter===v}">${t}</button>`).join('')}</div></div><div class="service-grid">${serviceTiles.filter(t=>homeFilter==='all'||t.group===homeFilter).map(t=>`<a class="service-card" href="#${t.id}"><div class="service-art art-${t.art}"></div><span class="service-tag">${t.tag}</span><div class="service-card-content"><span class="service-num">0${t.art+1}</span><h3>${t.title}</h3><p>${t.desc}</p><span class="service-arrow">↗</span></div></a>`).join('')}</div><div class="home-bottom"><section class="panel"><div class="panel-title"><h3>Pick up where inspiration left off.</h3><a class="text-btn" href="#agents">View all ↗</a></div>${state.agents.length?state.agents.slice(0,3).map(a=>`<a class="recent-row" href="#agent/${a.id}"><span class="soft-icon">${icon('agent')}</span><div><strong>${esc(a.name)}</strong><small>${a.languages.map(langName).join(' · ')}</small></div><span>${a.persistence==="server"?"Platform":"Local draft"} ↗</span></a>`).join(''):`<a class="recent-row" href="#agents"><span class="soft-icon">${icon('agent')}</span><div><strong>Your first multilingual teammate</strong><small>Start with a customer support template</small></div><span>Explore ↗</span></a><a class="recent-row" href="#studio"><span class="soft-icon peach">${icon('wave')}</span><div><strong>A story waiting for its voice</strong><small>Open the Sinhala speech playground</small></div><span>Create ↗</span></a><a class="recent-row" href="#analytics"><span class="soft-icon blue">${icon('chart')}</span><div><strong>What a conversation can tell you</strong><small>Explore recorded workspace conversation data</small></div><span>Discover ↗</span></a>`}</section><section class="panel"><div class="panel-title"><h3>A good place to start.</h3><span class="pill">${[state.workspace.owner!=='Your workspace',!!state.agents.length,!!state.scripts.length].filter(Boolean).length} / 3</span></div><a class="quick-row ${state.workspace.owner!=='Your workspace'?'complete':''}" href="#settings"><span>${state.workspace.owner!=='Your workspace'?'✓':'1'}</span>Make this space yours<span>↗</span></a><a class="quick-row ${state.scripts.length?'complete':''}" href="#studio"><span>${state.scripts.length?'✓':'2'}</span>Create your first voice project<span>↗</span></a><a class="quick-row ${state.agents.length?'complete':''}" href="#agents"><span>${state.agents.length?'✓':'3'}</span>Meet your first AI agent<span>↗</span></a></section></div><div class="welcome-strip"><span>✧</span><p><strong>Designed for your voice. Ready for your services.</strong>Saved agents and knowledge sources use Platform storage. Unsaved drafts remain on this device. Connect your voice and calling services when you’re ready.</p><a class="text-btn" href="#integrations">Explore integrations ↗</a></div>`;}

const greetings={si:'ආයුබෝවන්! අද අපට ඔබට උදව් කළ හැක්කේ කෙසේද?',ta:'வணக்கம்! இன்று உங்களுக்கு எப்படி உதவ முடியும்?',en:'Hello! How can I help you today?'};
const scripts={si:{welcome:'ආයුබෝවන්! ඔබේ ව්‍යාපාරයට නව හඬක් දෙන්න. අපි ඔබේ පාරිභෝගිකයන් සමඟ ඔවුන්ගේම භාෂාවෙන් කතා කරමු.',story:'හැම කතාවකටම ආරම්භයක් තියෙනවා. ඔබේ අදහස් වචන බවටත්, ඒ වචන මතකයේ රැඳෙන හඬක් බවටත් පත් කරන්න.',care:greetings.si},ta:{welcome:'வணக்கம்! உங்கள் வணிகத்திற்கு ஒரு புதிய குரலைக் கொடுங்கள். உங்கள் வாடிக்கையாளர்களுடன் அவர்களின் சொந்த மொழியில் பேசுவோம்.',story:'ஒவ்வொரு கதைக்கும் ஒரு தொடக்கம் உண்டு. உங்கள் எண்ணங்களுக்கு ஒரு புதிய குரலைக் கொடுங்கள்.',care:greetings.ta},en:{welcome:'Hello, and welcome to ICORENIC. Your words have a world of possibility. Give your ideas a voice, and make every connection a little more human.',story:'Every great story begins with a few words. A spark of imagination. A moment worth sharing. Give your story a voice, and see how far it travels.',care:greetings.en}};
let studioDraft={id:null,title:'Untitled voice project',language:'si',text:scripts.si.welcome,speed:1,pitch:1,style:'natural',format:'mp3',voice:'auto'},audioBlob=null,speechHandle=null,speechController=null,speechToken=0,playing=false;
function stopSpeech(){speechToken++;if(speechController)speechController.abort();speechController=null;if('speechSynthesis'in window)speechSynthesis.cancel();if(speechHandle instanceof Audio){speechHandle.pause();if(speechHandle.src.startsWith('blob:'))URL.revokeObjectURL(speechHandle.src);}speechHandle=null;playing=false;const button=$('#play-speech');if(button)button.innerHTML=`${icon('play')} Generate speech`;}
function studio(){return heading('Make something worth hearing.','Your words, your pace, your language. A studio for every story.',btn('Save project','save-script','light','','save'))+`<div class="studio-layout"><section class="panel studio-editor"><div class="editor-header"><input id="script-title" aria-label="Project title" maxlength="80" value="${esc(studioDraft.title)}">${pill('VOICE STUDIO','purple')}</div><textarea id="speech-text" lang="${studioDraft.language}" aria-label="Text to speak" maxlength="1000">${esc(studioDraft.text)}</textarea><div class="editor-tools"><div class="script-chips">${[['welcome','Welcome'],['story','Storytelling'],['care','Customer care']].map(([id,t])=>`<button data-action="sample-script" data-id="${id}">${t}</button>`).join('')}</div><span id="char-count">${studioDraft.text.length} / 1,000</span></div><div class="studio-player"><div><strong>Your next spoken moment.</strong><small id="speech-status" role="status">${config.ttsEndpoint?'Your connected speech endpoint is ready.':'Sinhala speech generation requires a workspace API key.'}</small></div><button class="btn dark" id="play-speech" data-action="play-speech">${icon('play')} Generate speech</button></div></section><aside class="panel studio-settings"><div class="panel-title"><h3>A little personality.</h3>${icon('settings')}</div>${select('Language','studio-language',LANG.map(l=>[l.id,`${l.native} · ${l.name}`]),studioDraft.language)}<label class="field"><span>Voice</span><select id="device-voice" aria-label="Voice"></select><small id="voice-info"></small></label>${select('Delivery style','studio-style',[['natural','Natural & conversational'],['warm','Warm & welcoming'],['bright','Bright & expressive']],studioDraft.style)}<label class="field"><span class="range-label">Speed <output id="speed-label">${studioDraft.speed.toFixed(1)}×</output></span><input id="speed" type="range" min="0.5" max="2" step="0.1" value="${studioDraft.speed}" aria-label="Speech speed"><span class="range-ends"><span>Take your time</span><span>A little faster</span></span></label><label class="field"><span class="range-label">Pitch <output id="pitch-label">${studioDraft.pitch.toFixed(1)}</output></span><input id="pitch" type="range" min="0.5" max="1.5" step="0.1" value="${studioDraft.pitch}" aria-label="Voice pitch"></label>${field('Pause between sentences · not supported in v1','studio-pause',studioDraft.pauseMs||0,'number','min="0" max="3000" step="100"')}${select('Audio format','studio-format',[['mp3','MP3 · compressed'],['wav','WAV · uncompressed'],['flac','FLAC · lossless'],['pcm','PCM · 24 kHz, 16-bit']],studioDraft.format)}${notice('Sinhala v1 supports the default voice and WAV output. Additional voice controls are not enabled.')}</aside></div><div class="section-title section-gap"><h2>Your voice projects.</h2>${btn('Download audio','download-audio','light small','','download')}</div>${state.scripts.length?`<div class="table-wrap"><table><thead><tr><th>Project</th><th>Language</th><th>Characters</th><th>Last updated</th><th></th></tr></thead><tbody>${state.scripts.map(s=>`<tr><td>${esc(s.title)}</td><td>${langName(s.language)}</td><td>${s.text.length}</td><td>${new Date(s.updated).toLocaleDateString('en-GB')}</td><td>${btn('Open','open-script','light small',s.id,'')}${btn('Delete','delete-script','light small',s.id,'')}</td></tr>`).join('')}</tbody></table></div>`:empty('A blank page. Endless possibilities.','Save your first script to find it here next time.')}`;}
function bindStudio() {
  studioDraft.language = 'si';
  studioDraft.format = 'wav';
  studioDraft.voice = 'default';
  studioDraft.speed = 1;
  studioDraft.pitch = 1;
  studioDraft.style = 'natural';
  studioDraft.pauseMs = 0;

  const language = $('[name=studio-language]');
  language.value = 'si';
  language.disabled = true;

  const format = $('[name=studio-format]');
  format.innerHTML = '<option value="wav">WAV - uncompressed</option>';
  format.value = 'wav';

  format.disabled = true;

  const voice = $('#device-voice');
  voice.innerHTML = '<option value="default">Default Sinhala voice</option>';
  voice.disabled = true;

  $('#voice-info').textContent = 'ICORENIC Sinhala v1';

  for (const selector of [
    '[name=studio-style]',
    '#speed',
    '#pitch',
    '[name=studio-pause]'
  ]) {
    const input = $(selector);

    if (input) {
      input.disabled = true;
      input.closest('.field').hidden = true;
    }
  }

  $('#speech-text').lang = 'si';

  $('#speech-text').addEventListener('input', () => {
    studioDraft.text = $('#speech-text').value;
    $('#char-count').textContent =
      studioDraft.text.length + ' / 1,000';

    audioBlob = null;
    stopSpeech();
  });

  $('#script-title').addEventListener('input', () => {
    studioDraft.title = $('#script-title').value;
  });

  $('#play-speech').innerHTML =
    icon('play') + ' Generate speech';

  $('#speech-status').textContent =
    'Sinhala v1 - WAV audio. Workspace API key required.';
}
function populateVoices(){if(!$('#device-voice'))return;const voices='speechSynthesis'in window?speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith(studioDraft.language)):[];$('#device-voice').innerHTML=config.ttsEndpoint?'<option value="auto">Connected service · default voice</option>':voices.length?voices.map(v=>`<option value="${esc(v.name)}" ${studioDraft.voice===v.name?'selected':''}>${esc(v.name)}</option>`).join(''):'<option value="auto">No matching device voice</option>';$('#device-voice').disabled=!!config.ttsEndpoint||!voices.length;$('#voice-info').textContent=config.ttsEndpoint?'Sinhala v1 · one default voice. Pitch, delivery style and pauses apply to device previews only.':voices.length?`${voices.length} matching device voices available.`:`No ${langName(studioDraft.language)} device voice is installed. Try English or connect your service.`;$('#device-voice').onchange=e=>{studioDraft.voice=e.target.value;stopSpeech();audioBlob=null;};}
if('speechSynthesis'in window)speechSynthesis.addEventListener('voiceschanged',populateVoices);
async function playSpeech() {
  if (playing) {
    stopSpeech();
    $('#speech-status').textContent = 'Playback stopped.';
    return;
  }

  if (!studioDraft.text.trim()) {
    $('#speech-status').textContent = 'Add some words first.';
    return;
  }

  if (studioDraft.language !== 'si') {
    $('#speech-status').textContent = 'Only Sinhala is currently supported.';
    return;
  }

  try {
    if (!connectSpeechKey()) {
      $('#speech-status').textContent = 'API key connection cancelled.';
      return;
    }
  } catch (error) {
    $('#speech-status').textContent = error.message;
    return;
  }

  stopSpeech();

  audioBlob = null;
  studioDraft.format = 'wav';

  const token = speechToken;
  const controller = new AbortController();

  speechController = controller;
  playing = true;

  const status = text => {
    if (token === speechToken && $('#speech-status')) {
      $('#speech-status').textContent = text;
    }
  };

  $('#play-speech').innerHTML = 'Stop';

  const timer = setTimeout(() => controller.abort(), 185000);

  try {
    status('Generating Sinhala speech...');

    const blob = await generateSpeech(
      studioDraft.text,
      controller.signal
    );

    if (token !== speechToken) return;

    audioBlob = blob;

    const audio = new Audio(URL.createObjectURL(blob));
    speechHandle = audio;

    audio.onended = () => {
      if (token === speechToken) {
        status('Audio ready. Download your WAV recording.');
        stopSpeech();
      }
    };

    audio.onerror = () => {
      if (token === speechToken) {
        status('Playback failed. You can still download the WAV file.');
        stopSpeech();
      }
    };

    status('Playing generated Sinhala speech.');

    try {
      await audio.play();
    } catch {
      if (token === speechToken) {
        status('Audio generated. Download the WAV file to play it.');
        stopSpeech();
      }
    }

  } catch (error) {
    if (token === speechToken) {
      if (error.status === 401) clearSpeechKey();

      status(error.name === 'AbortError'
        ? 'Speech request timed out.'
        : error.message || 'Speech generation failed.');

      stopSpeech();
    }
  } finally {
    clearTimeout(timer);
  }
}
const voicesCatalog=[{id:'v1',name:'Seya',language:'si',category:'Conversational',art:0,desc:'Warm, familiar, and easy to listen to.'},{id:'v2',name:'Kavindu',language:'si',category:'Narration',art:2,desc:'A thoughtful voice for your next story.'},{id:'v3',name:'Anjali',language:'ta',category:'Conversational',art:1,desc:'A welcoming start to every connection.'},{id:'v4',name:'Arun',language:'ta',category:'Professional',art:4,desc:'Clear delivery for everyday information.'},{id:'v5',name:'Maya',language:'en',category:'Narration',art:5,desc:'A bright voice for a world of ideas.'},{id:'v6',name:'Alex',language:'en',category:'Professional',art:3,desc:'An even, reassuring presence.'}];
function voices(){const list=voicesCatalog.filter(v=>(voiceFilter.language==='all'||v.language===voiceFilter.language)&&(voiceFilter.category==='all'||v.category===voiceFilter.category)&&(!voiceFilter.saved||state.savedVoices.includes(v.id))&&`${v.name} ${v.desc}`.toLowerCase().includes(voiceFilter.query.toLowerCase()));return heading('Find your kind of voice.','Explore a curated voice direction for every language and every moment.')+`<div class="filters"><label class="search-input">${icon('search')}<input id="voice-search" aria-label="Search voices" placeholder="Find a voice…" value="${esc(voiceFilter.query)}"></label><select id="voice-language" aria-label="Filter voice language">${options([['all','All languages'],...LANG.map(l=>[l.id,l.name])],voiceFilter.language)}</select><select id="voice-category" aria-label="Filter voice style">${options([['all','All styles'],'Conversational','Narration','Professional'],voiceFilter.category)}</select><button class="btn light small" data-action="saved-voices" aria-pressed="${voiceFilter.saved}">${icon('bookmark')} ${voiceFilter.saved?'Saved voices':'Show saved'}</button></div><div class="library-grid">${list.map(v=>`<article class="voice-card"><div class="voice-image art-${v.art}"><button class="bookmark ${state.savedVoices.includes(v.id)?'saved':''}" data-action="save-voice" data-id="${v.id}" aria-label="${state.savedVoices.includes(v.id)?'Unsave':'Save'} ${v.name}" aria-pressed="${state.savedVoices.includes(v.id)}">${icon('bookmark')}</button>${pill(langName(v.language))}</div><div class="voice-body"><div class="voice-body-top"><h3>${v.name}</h3><span class="muted">↗</span></div><p>${v.desc}</p><div class="voice-tags">${pill(v.category)}${pill('Voice concept')}</div>${btn('Explore in studio','use-voice','light small',v.id,'play')}</div></article>`).join('')}</div>${!list.length?empty('No voices found.','Try another language, style, or search.'):''}<div class="section-gap">${notice('These are voice concepts for your future ICORENIC catalog. Studio previews use installed device voices until your voice service is connected.')}</div>`;}

const templates=[{id:'support',name:'Customer care',description:'A helpful first hello, with a clear handoff to your team.',prompt:'You are a helpful customer support agent. Answer using the provided knowledge. Ask one question at a time. Never invent account details. Transfer to a person when the request needs human assistance.',art:1},{id:'appointment',name:'Appointment assistant',description:'Confirm the details and help people find their next available moment.',prompt:'Help customers confirm or request an appointment. Collect their preferred date and time. Do not promise availability without checking a connected calendar. Summarize their request before ending.',art:5},{id:'orders',name:'Order confirmation',description:'Confirm an order, check an address, and keep customers informed.',prompt:'Confirm customer order details. Check the delivery address and preferred delivery time. Read order data only from connected tools. Ask for confirmation before changing details.',art:3},{id:'sales',name:'Lead qualification',description:'Learn what a caller needs and prepare the next conversation.',prompt:'Ask about the customer’s needs, timeframe, and preferred follow-up. Give accurate product information from the knowledge base. Offer a handoff to the sales team.',art:2},{id:'recruitment',name:'Candidate screening',description:'A structured introduction and a consistent set of questions.',prompt:'Introduce the role and ask the approved screening questions consistently. Capture answers without making hiring decisions. Refer eligibility and final decisions to the recruiting team.',art:4},{id:'reminder',name:'Payment reminders',description:'A respectful reminder with clear next steps and human support.',prompt:'Identify yourself clearly, verify the intended recipient before sharing account-specific information, and provide a polite reminder based on connected records. Never threaten or invent fees. Offer human support.',art:0}];
function freshAgent(template=templates[0]){return {id:uid(),name:template.name,template:template.id,prompt:template.prompt,languages:['si','en'],primary:'si',mode:'auto',greetings:{...greetings},voices:{si:'default',ta:'default',en:'default'},transcribers:{si:'default',ta:'default',en:'default'},guardrails:'Do not invent facts. Ask for clarification when unsure. Identify yourself as an AI assistant. Hand off to a human when requested.',handoff:'',interruptions:true,shortReplyGuard:true,maxDuration:10,knowledge:[],steps:['Greet the caller','Understand the request','Check connected information','Confirm the next step'],status:'Draft',updated:new Date().toISOString()};}
function agents(){return heading('A voice. A purpose. A teammate.','Build multilingual agents around the way your business speaks.',btn('Create agent','new-agent','dark','','plus'))+(state.agents.length?`<div class="agent-grid">${state.agents.map(a=>`<article class="agent-card"><div class="agent-card-top"><span class="soft-icon">${icon('agent')}</span>${pill(a.status,'purple')}</div><h3>${esc(a.name)}</h3><p>${esc(a.prompt.slice(0,105))}${a.prompt.length>105?'…':''}</p><div class="lang-pills">${a.languages.map(l=>pill(langName(l))).join('')}</div><div class="card-bottom">${link('Edit agent','agent/'+a.id,'light small','')}${btn('Test','test-agent','purple small',a.id,'play')}<button class="icon-button" data-action="clone-agent" data-id="${a.id}" aria-label="Duplicate ${esc(a.name)}">${icon('copy')}</button><button class="icon-button" data-action="delete-agent" data-id="${a.id}" aria-label="Delete ${esc(a.name)}">${icon('trash')}</button></div></article>`).join('')}</div>`:empty('Your next teammate starts here.','Choose a template below or create an agent from a blank canvas.',btn('Create your first agent','new-agent','dark','','plus')))+`<div class="section-title section-gap"><div><h2>A head start for every conversation.</h2><p>Templates you can make your own.</p></div>${pill('6 starting points')}</div><div class="library-grid">${templates.map(t=>`<article class="voice-card"><div class="voice-image art-${t.art}">${pill('Agent template')}</div><div class="voice-body"><h3>${t.name}</h3><p>${t.description}</p>${btn('Use this template','use-template','light small',t.id)}</div></article>`).join('')}</div>`;}
function newAgentModal(templateId){const template=templates.find(t=>t.id===templateId)||templates[0];modal('Meet your next teammate.','Give your agent a name and a starting point. You can fine-tune everything in the editor.',`<form id="new-agent-form">${field('Agent name','name',template.name,'text','required maxlength="80"')}${select('Start with a template','template',templates.map(t=>[t.id,t.name]),template.id)}<div class="modal-actions"><button class="btn dark" type="submit">Create agent ${icon('arrow')}</button></div></form>`);$('#new-agent-form').onsubmit=e=>{e.preventDefault();const data=new FormData(e.currentTarget);const a=freshAgent(templates.find(t=>t.id===data.get('template')));a.name=data.get('name').trim();if(!a.name)return;state.agents.unshift(a);save();closeModal();location.hash='agent/'+a.id;toast('Your agent draft is ready to shape.');};}
let platformVoices=null;
// Voices the voice engine can really use, from GET /v1/voices.
async function loadPlatformVoices(){
  if(platformVoices)return;
  platformVoices=[];
  try{
    const result=await platformRequest('/v1/voices');
    platformVoices=(result.items||[]).filter(v=>typeof v.id==='string'&&typeof v.name==='string');
    if(route==='agent'&&editorTab==='languages'){collectAgent();render();}
  }catch{platformVoices=null;}
}
const voiceLabel=language=>{
  const list=(platformVoices||[]).filter(v=>v.language===language);
  return list.length?`Voice ID · available: ${list.map(v=>`${esc(v.name)} (${esc(v.id)})`).join(', ')}`:platformVoices?.length?'Voice ID · no live voice yet':'Voice ID (provider mapping)';
};
const voiceOptions=language=>`<datalist id="platform-voices-${language}">${(platformVoices||[]).filter(v=>v.language===language).map(v=>`<option value="${esc(v.id)}">${esc(v.name)}</option>`).join('')}</datalist>`;
function agentEditor(){const a=currentEditor;if(!a)return empty('Agent not found.','Return to your agents to create or choose a draft.',link('Voice agents','agents'));return heading(esc(a.name),'Shape the conversation, language by language.',btn('Test conversation','test-editor','light','','play')+btn('Save changes','save-agent','dark','','save'))+`<div class="editor-tabs" aria-label="Agent settings">${[['identity','Instructions'],['languages','Languages & voices'],['flow','Conversation flow'],['knowledge','Knowledge'],['settings','Call settings'],['brain','AI brain'],['versions','Version history']].map(([id,t])=>`<button data-action="editor-tab" data-id="${id}" class="${editorTab===id?'active':''}" aria-pressed="${editorTab===id}">${t}</button>`).join('')}</div><div class="agent-editor-grid"><div class="agent-settings"><section class="panel" id="agent-form">${agentTab(a)}</section><div class="section-gap">${notice('Save your configuration before testing. Live Sinhala browser conversations use the connected voice runtime. Telephone calling is not enabled.')}</div></div><aside class="agent-preview"><div class="agent-preview-art"><h3 id="agent-preview-name">${esc(a.name)}</h3></div><div class="agent-preview-body">${pill('Draft · not deployed','purple')}<p>Live browser voice currently supports Sinhala. Other language configurations remain drafts.</p><div class="config-summary"><div><span>Primary language</span><strong>${langName(a.primary)}</strong></div><div><span>Enabled languages</span><strong>${a.languages.length}</strong></div><div><span>Language switching</span><strong>${a.mode==='auto'?'Automatic':'Fixed'}</strong></div><div><span>Knowledge sources</span><strong>${a.knowledge.length}</strong></div><div><span>Browser voice</span><strong>Sinhala supported</strong></div></div>${btn('Export configuration','export-agent','light','','download')}${btn('Deployment checklist','deploy-agent','purple','','arrow')}</div></aside></div>`;}
function agentTab(a){if(editorTab==='brain')return `<div id="agent-llm-panel" data-agent-id="${esc(a.id)}" data-server="${isServerAgent(a)?'1':''}"></div>`;if(editorTab==='versions')return `<h3>Saved versions</h3><p>Previous saved configurations, kept locally (latest 20).</p>${(a.versions||[]).length?`<div class="table-wrap"><table><thead><tr><th>Saved</th><th>Agent name</th><th>Instructions</th></tr></thead><tbody>${a.versions.map(v=>`<tr><td>${new Date(v.updated).toLocaleString('en-GB')}</td><td>${esc(v.name)}</td><td>${esc(v.prompt?.slice(0,180)||'')}</td></tr>`).join('')}</tbody></table></div>`:notice('Save a change to an existing agent to create its first historical version.')}`;if(editorTab==='identity')return `<h3>A little direction goes a long way.</h3><p>Tell your agent who it is, how it should help, and where its boundaries are.</p>${field('Agent name','name',a.name,'text','maxlength="80" required')}${textarea('Instructions & personality','prompt',a.prompt,'rows="8" maxlength="12000"')}${textarea('Guardrails','guardrails',a.guardrails,'rows="4" maxlength="4000"')}${select('Politeness level','politeness',['Formal and respectful','Casual and friendly'],a.politeness||'Formal and respectful')}${select('Prompt script','scriptMode',['Sinhala script','English','Romanized Sinhala','Mixed'],a.scriptMode||'Mixed')}<label class="upload-box">${icon('upload')}<strong>Start from a call script or SOP</strong><small>Import a plain text file. Its contents become your instructions.</small><input type="file" id="agent-script-upload" accept=".txt,text/plain" aria-label="Import agent instructions"></label>`;
if(editorTab==='languages')void loadPlatformVoices();if(editorTab==='languages')return `<h3>Speak their language. Naturally.</h3><p>One primary language. A greeting, voice, and transcriber for each.</p>${select('Primary language','primary',LANG.map(l=>[l.id,l.name]),a.primary)}${select('Switching behavior','mode',[['auto','Switch on a full sentence in an enabled language'],['fixed','Keep the primary language']],a.mode)}${LANG.map(l=>`<div class="language-config"><header><h4>${l.native} <span class="muted small">${l.name}</span></h4><label class="check-line"><input type="checkbox" name="lang-${l.id}" ${a.languages.includes(l.id)?'checked':''}> Enabled</label></header>${textarea('Opening greeting',`greeting-${l.id}`,a.greetings[l.id],'rows="2" maxlength="1000"')}<div class="form-grid">${field(voiceLabel(l.id),`voice-${l.id}`,a.voices[l.id],'text',`maxlength="100" list="platform-voices-${l.id}"`)}${voiceOptions(l.id)}${field('Transcriber ID',`transcriber-${l.id}`,a.transcribers[l.id],'text','maxlength="100"')}</div></div>`).join('')}<label class="switch-row"><span><strong>Protect short replies and numbers</strong><small>Keep the current language for “okay,” numbers, and short acknowledgments.</small></span><input type="checkbox" name="shortReplyGuard" ${a.shortReplyGuard?'checked':''}></label>`;
if(editorTab==='flow')return `<h3>Give every conversation a path.</h3><p>Edit or reorder the steps. This configuration is exported for your future agent runtime.</p><div class="flow-board">${a.steps.map((s,i)=>`${i?'<div class="flow-arrow">↓</div>':''}<div class="flow-node"><span class="node-number">${i+1}</span><div><strong>Conversation step</strong><input value="${esc(s)}" data-step="${i}" aria-label="Step ${i+1}" maxlength="250"></div><button class="icon-button" data-action="move-step" data-id="${i}" aria-label="Move step ${i+1} up" ${i===0?'disabled':''}>↑</button><button class="icon-button" data-action="delete-step" data-id="${i}" aria-label="Remove step ${i+1}" ${a.steps.length<=1?'disabled':''}>${icon('close')}</button></div>`).join('')}<button class="btn light small flow-add" data-action="add-step">${icon('plus')} Add step</button></div>`;
if(editorTab==='knowledge')return `<h3>Give your agent something to know.</h3><p>Select up to 20 knowledge sources, with a maximum of 2,000 characters each. Save the agent to update its runtime knowledge snapshot.</p>${state.knowledge.length?state.knowledge.map(k=>`<label class="switch-row"><span><strong>${esc(k.name)}</strong><small>${[...k.text].length.toLocaleString()} characters · ${isServerKnowledge(k)?"Platform source":"Local draft"}</small></span><input type="checkbox" name="kb-${k.id}" ${a.knowledge.includes(k.id)?'checked':''}></label>`).join(''):empty('A little knowledge helps.','Add a document or text source to your knowledge base.',link('Open knowledge base','knowledge','light'))}`;
return `<h3>Make space for real conversations.</h3><p>Configure the behavior your live runtime will need to support.</p>${field('Human handoff number (optional)','handoff',a.handoff,'tel','placeholder="+94…" maxlength="30"')}${field('Maximum call duration (minutes)','maxDuration',a.maxDuration,'number','min="1" max="60"')}<label class="switch-row"><span><strong>Allow natural interruptions</strong><small>Let the caller interrupt the agent’s response.</small></span><input type="checkbox" name="interruptions" ${a.interruptions?'checked':''}></label><div class="section-gap">${notice('Handoff, interruptions, and duration limits are configuration only until a live runtime is connected.')}</div>`;}
function collectAgent(){if(!currentEditor||!$('#agent-form'))return;const a=currentEditor;const value=n=>$(`[name="${n}"]`,$('#agent-form'));if(editorTab==='identity'){a.name=value('name').value;a.prompt=value('prompt').value;a.guardrails=value('guardrails').value;a.politeness=value('politeness').value;a.scriptMode=value('scriptMode').value;}if(editorTab==='languages'){a.primary=value('primary').value;a.mode=value('mode').value;a.languages=LANG.filter(l=>value('lang-'+l.id).checked).map(l=>l.id);a.shortReplyGuard=value('shortReplyGuard').checked;LANG.forEach(l=>{a.greetings[l.id]=value('greeting-'+l.id).value;a.voices[l.id]=value('voice-'+l.id).value;a.transcribers[l.id]=value('transcriber-'+l.id).value;});}if(editorTab==='flow')a.steps=$$('[data-step]').map(el=>el.value);if(editorTab==='knowledge')a.knowledge=state.knowledge.filter(k=>value('kb-'+k.id)?.checked).map(k=>k.id);if(editorTab==='settings'){a.handoff=value('handoff').value;a.maxDuration=Math.min(60,Math.max(1,Number(value('maxDuration').value)||10));a.interruptions=value('interruptions').checked;}}

let testSession=null;
function bubble(m){return `<div class="bubble ${m.role==='customer'?'customer':''}"><small>${m.role==='customer'?'YOU':'AGENT'} · ${langName(m.language)}</small><p lang="${m.language}">${esc(m.text)}</p></div>`;}
function openTest(agent){const errors=validateAgent(agent);if(errors.length){toast(errors[0]);return;}testSession={agent:structuredClone(agent),language:agent.primary,switches:0,started:Date.now(),messages:[{role:'agent',language:agent.primary,text:agent.greetings[agent.primary]}]};modal('A conversation, before the call.','Try a sample conversation with prepared replies. This text demo does not place a call or use your microphone.',`<div class="call-detail-meta">${pill(agent.name,'purple')}<span id="test-lang">${pill(langName(agent.primary))}</span></div><div class="transcript" id="test-transcript">${bubble(testSession.messages[0])}</div><form id="test-form" class="test-footer"><div class="form-grid"><label class="field"><span>Try a message in an enabled language</span><input id="test-input" placeholder="I would like to book an appointment." maxlength="500" required autocomplete="off"></label><button class="btn dark" type="submit">Send ${icon('arrow')}</button></div><div class="script-chips"><button type="button" data-action="test-preset" data-id="si">සිංහල</button><button type="button" data-action="test-preset" data-id="ta">தமிழ்</button><button type="button" data-action="test-preset" data-id="en">English</button><button type="button" data-action="test-preset" data-id="short">Try “okay”</button><button type="button" data-action="test-preset" data-id="number">Try a number</button></div></form><div class="modal-actions">${btn('Save test transcript','save-test','light','','save')}</div>`);$('#test-form').onsubmit=e=>{e.preventDefault();if(!testSession)return;const input=$('#test-input').value.trim();if(!input)return;const t=testSession;let next=detectLanguage(input,t.language,t.agent.mode,t.agent.languages);if(!t.agent.shortReplyGuard&&t.agent.mode==='auto'){const detected=/[\u0D80-\u0DFF]/.test(input)?'si':/[\u0B80-\u0BFF]/.test(input)?'ta':'en';next=t.agent.languages.includes(detected)?detected:t.language;}if(next!==t.language)t.switches++;t.language=next;t.messages.push({role:'customer',language:next,text:input});const replies={si:'ඔබේ ඉල්ලීම සටහන් කර ගත්තා. ඔබට උදව් කිරීමට තවත් තොරතුරු ලබා දිය හැකිද?',ta:'உங்கள் கோரிக்கை பதிவு செய்யப்பட்டது. மேலும் விவரங்களைப் பகிர முடியுமா?',en:'Thanks for sharing. Could you tell me a little more about what you need?'};t.messages.push({role:'agent',language:next,text:replies[next]});$('#test-transcript').innerHTML=t.messages.map(bubble).join('');$('#test-lang').innerHTML=pill(langName(next));$('#test-input').value='';$('#test-transcript').scrollTop=$('#test-transcript').scrollHeight;};}

const sampleCalls=Array.from({length:12},(_,i)=>{const language=['si','en','si','ta'][i%4];return {id:'sample-'+(i+1),name:['Appointment assistant','Customer care','Order confirmation'][i%3],contact:`Example caller ${String(i+1).padStart(2,'0')}`,language,status:i===4||i===9?'Needs review':'Completed',duration:64+i*13,switches:i%3===0?1:0,date:new Date(Date.now()-(i%7)*86400000-i*180000).toISOString(),source:'Sample',score:i===4?58:i===9?66:88+(i%10),summary:i===4?'Example issue: the caller asked for a human, but the handoff was not confirmed.':i===9?'Example issue: the last response needs a clearer next step.':'Example conversation: customer intent was captured and the next step was confirmed.',messages:[{role:'agent',language,text:greetings[language]},{role:'customer',language:'en',text:'Can I confirm my appointment for tomorrow?'},{role:'agent',language:'en',text:'Let’s check your preferred time and confirm the details together.'}]};});
let platformHistory = null;
let historyLoading = false;
let historyError = '';
let historyRequest = 0;
let detailRequest = 0;

function historyDuration(seconds) {
  return seconds === null
    ? 'Unavailable'
    : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

function historyStatus(status) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

async function refreshConversationHistory() {
  if (historyLoading) return;

  const request = ++historyRequest;
  historyLoading = true;
  historyError = '';

  if (route === 'analytics') render();

  try {
    const items = await listConversations();

    if (request !== historyRequest) return;

    platformHistory = items.map(item => ({
      id: item.sessionId,
      name: item.agentName ?? 'Unnamed agent',
      language: item.language,
      status: historyStatus(item.status),
      duration: item.durationSeconds,
      date: item.startedAt,
      endedAt: item.endedAt,
      resultReady: item.resultReady,
      source: 'Platform'
    }));
  } catch {
    if (request !== historyRequest) return;

    platformHistory = null;
    historyError = 'Unable to load conversation history. Please refresh.';
  } finally {
    if (request === historyRequest) {
      historyLoading = false;

      if (route === 'analytics') render();
    }
  }
}

function filteredCalls() {
  return (platformHistory ?? []).filter(c =>
    (callFilter.language === 'all' ||
      c.language === callFilter.language) &&
    (callFilter.status === 'all' ||
      c.status === callFilter.status) &&
    `${c.name} ${c.id}`.toLowerCase()
      .includes(callFilter.query.toLowerCase()) &&
    (Date.now() - new Date(c.date).getTime() <=
      Number(callFilter.days) * 86400000)
  );
}

function callsTable(calls) {
  return `<div class="table-wrap"><table>
    <thead><tr>
      <th>Conversation</th>
      <th>Language</th>
      <th>Status</th>
      <th>Duration</th>
      <th>Source</th>
      <th></th>
    </tr></thead>
    <tbody>${calls.length ? calls.map(c => `
      <tr>
        <td>${esc(c.name)}
          <small>${new Date(c.date).toLocaleString('en-GB')}</small>
        </td>
        <td>${c.language ? esc(langName(c.language)) : 'Unavailable'}</td>
        <td>${pill(c.status, c.status === 'Completed' ? 'green' : 'orange')}</td>
        <td>${historyDuration(c.duration)}</td>
        <td>${pill(c.source)}</td>
        <td>${c.resultReady
          ? btn('View', 'call-detail', 'light small', c.id, 'arrow')
          : '<small>Result not ready</small>'}</td>
      </tr>`).join('')
      : '<tr class="table-empty"><td colspan="6">No conversations match these filters.</td></tr>'}
    </tbody>
  </table></div>`;
}

let apiRequestLogs = null;
let apiRequestLogsLoading = false;
let apiRequestLogsError = '';

function readApiRequestLogs() {
  return {
    data: apiRequestLogs,
    loading: apiRequestLogsLoading,
    error: apiRequestLogsError
  };
}

async function refreshApiRequestLogs() {
  if (!activeAccount || apiRequestLogsLoading) return;

  apiRequestLogsLoading = true;
  apiRequestLogsError = '';
  apiRequestLogs = null;

  if (route === 'api-logs') render();

  try {
    apiRequestLogs = await getApiRequestLogs();
  } catch (error) {
    apiRequestLogs = null;

    if (error.status === 401) {
      apiRequestLogsError =
        'Your session has expired. Please sign in again.';
    } else if (error.status === 403) {
      apiRequestLogsError =
        'Only workspace owners and administrators can view request logs.';
    } else if (error.status === 429) {
      apiRequestLogsError =
        'Too many requests. Please wait before refreshing.';
    } else {
      apiRequestLogsError =
        'Unable to load API request logs. Please refresh.';
    }
  } finally {
    apiRequestLogsLoading = false;

    if (route === 'api-logs') render();
  }
}

let workspaceAnalytics = null;
let workspaceAnalyticsLoading = false;
let workspaceAnalyticsError = '';

function readAnalytics() {
  return {
    data: workspaceAnalytics,
    loading: workspaceAnalyticsLoading,
    error: workspaceAnalyticsError
  };
}

function isAnalyticsDashboard(page) {
  return ['analytics', 'agent-home', 'developer-hub', 'api-usage']
    .includes(page);
}

async function refreshWorkspaceAnalytics() {
  if (!activeAccount || workspaceAnalyticsLoading) return;

  workspaceAnalyticsLoading = true;
  workspaceAnalyticsError = '';

  if (isAnalyticsDashboard(route)) render();

  try {
    workspaceAnalytics = await getWorkspaceAnalytics();
  } catch {
    workspaceAnalytics = null;
    workspaceAnalyticsError =
      'Unable to load workspace analytics. Please refresh.';
  } finally {
    workspaceAnalyticsLoading = false;
    if (isAnalyticsDashboard(route)) render();
  }
}

async function refreshAnalyticsPage() {
  await Promise.all([
    refreshWorkspaceAnalytics(),
    refreshConversationHistory()
  ]);
}

function workspaceAnalyticsSummary() {
  if (workspaceAnalyticsLoading) {
    return notice('Loading workspace analytics...');
  }

  if (workspaceAnalyticsError) {
    return notice(esc(workspaceAnalyticsError));
  }

  if (!workspaceAnalytics) {
    return notice('Workspace analytics have not been loaded.');
  }

  const a = workspaceAnalytics;
  const c = a.conversations;
  const u = a.usage;

  const number = value => value === null
    ? 'Unavailable'
    : value.toLocaleString('en-GB');

  const duration = value => value === null
    ? 'Unavailable'
    : (value / 60).toFixed(1) + ' min';

  const metrics = [
    ['Total conversations', number(c.total)],
    ['Completed', number(c.completed)],
    ['Failed', number(c.failed)],
    ['Cancelled', number(c.cancelled)],
    ['Active', number(c.active)],
    ['Completion rate', c.completionRate === null
      ? 'Unavailable'
      : c.completionRate.toFixed(1) + '%'],
    ['Total duration', duration(c.totalDurationSeconds)],
    ['Average duration', duration(c.averageDurationSeconds)],
    ['Recorded LLM tokens', number(u.recordedLlmTokens)],
    ['Billable tokens consumed', number(u.billableTokensConsumed)],
    ['Available tokens', number(u.availableTokenBalance)],
    ['Saved agents', number(a.resources.savedAgents)],
    ['Knowledge sources', number(a.resources.knowledgeSources)]
  ];

  const max = Math.max(
    1,
    ...a.dailyConversations.map(d => d.total)
  );

  return `
    <div class="section-title">
      <h2>Workspace analytics</h2>
      ${pill('Platform data', 'purple')}
    </div>

    <p>All-time workspace totals, independent of history filters.</p>

    <div class="stat-grid">
      ${metrics.map(([title,value]) => `
        <div class="stat">
          <span>${esc(title)}</span>
          <strong>${esc(value)}</strong>
          <small>Platform data</small>
        </div>
      `).join('')}
    </div>

    <section class="panel">
      <h3>Conversation activity - Last 30 days (UTC)</h3>

      <div style="overflow-x:auto">
        <div style="display:flex;align-items:flex-end;
          gap:5px;min-width:780px;height:180px">

          ${a.dailyConversations.map(d => `
            <div style="flex:1;text-align:center;
              min-width:20px;font-size:10px"
              title="${esc(d.date)}: ${number(d.total)}">

              <div>${number(d.total)}</div>

              <div style="height:${d.total / max * 120}px;
                background:#7965e8;border-radius:3px 3px 0 0">
              </div>

              <span>${esc(d.date.slice(5))}</span>
            </div>
          `).join('')}

        </div>
      </div>

      <small>Dates are displayed in UTC.</small>
    </section>

    <section class="panel">
      <h3>Token usage coverage</h3>

      <p>Turns with recorded usage:
        ${number(u.turnsWithTokenUsage)}</p>

      <p>Turns without recorded usage:
        ${number(u.turnsWithoutTokenUsage)}</p>

      <small>Raw LLM tokens and billable wallet tokens
        are different measurements.</small>

      <p><small>Updated:
        ${esc(new Date(a.generatedAt).toLocaleString('en-GB'))}
      </small></p>
    </section>

    <div class="section-title">
      <h2>Conversation history</h2>
    </div>

    <p>Filters and exports apply to up to 100 recent
      recorded conversations.</p>
  `;
}

function analytics() {
  const refresh = btn('Refresh', 'refresh-analytics', 'light');

  const pageHeading = heading(
    'Every conversation has a story.',
    'Review actual conversations recorded by Platform.',
    refresh
  );

  if (historyLoading) {
    return pageHeading + workspaceAnalyticsSummary() + notice('Loading conversation history...');
  }

  if (historyError) {
    return pageHeading + workspaceAnalyticsSummary() + notice(esc(historyError));
  }

  if (platformHistory === null) {
    return pageHeading + workspaceAnalyticsSummary() + notice('Conversation history has not been loaded.');
  }

  const calls = filteredCalls();

  const knownDuration = calls
    .filter(c => c.duration !== null)
    .reduce((sum, c) => sum + c.duration, 0);

  const completed = calls.filter(c => c.status === 'Completed').length;
  const active = calls.filter(c => c.status === 'Active').length;

  const dayCounts = Array.from({length: 7}, (_, i) => {
    const date = new Date(Date.now() - (6 - i) * 86400000);

    return {
      label: date.toLocaleDateString('en-GB', {weekday: 'short'}),
      count: calls.filter(c =>
        new Date(c.date).toDateString() === date.toDateString()
      ).length
    };
  });

  const max = Math.max(1, ...dayCounts.map(d => d.count));

  return pageHeading + workspaceAnalyticsSummary() + `
    <div class="filters">
      ${pill('Platform history', 'purple')}
      <label class="search-input">
        ${icon('search')}
        <input id="call-search"
          placeholder="Search conversations..."
          aria-label="Search calls"
          value="${esc(callFilter.query)}">
      </label>
      <select id="call-language" aria-label="Call language">
        ${options([['all','All languages'], ...LANG.map(l => [l.id,l.name])], callFilter.language)}
      </select>
      <select id="call-status" aria-label="Call status">
        ${options([['all','All statuses'],'Completed','Active','Failed','Cancelled'], callFilter.status)}
      </select>
      <select id="call-days" aria-label="Date range">
        ${options([['7','Last 7 days'],['30','Last 30 days'],['365','Last year']], callFilter.days)}
      </select>
      ${btn('Export CSV','export-calls','light','','download')}
    </div>
    <div class="stat-grid">
      ${[
        ['Filtered conversations', calls.length, 'Within loaded history'],
        ['Filtered completed', completed, 'Within loaded history'],
        ['Filtered minutes', (knownDuration / 60).toFixed(1), 'Known loaded durations'],
        ['Filtered active', active, 'Within loaded history']
      ].map(([title,value,desc]) => `
        <div class="stat">
          <span>${title}</span>
          <strong>${value}</strong>
          <small>${desc}</small>
        </div>`).join('')}
    </div>
    <div class="content-grid">
      <section class="panel">
        <div class="panel-title">
          <h3>Conversation activity</h3>${pill('Last 7 days')}
        </div>
        <div class="chart" role="img"
          aria-label="${dayCounts.map(d => `${d.label}: ${d.count} conversations`).join(', ')}">
          ${dayCounts.map(d => `
            <div class="chart-column">
              <strong>${d.count}</strong>
              <div class="bar" style="--height:${d.count / max * 115}px"></div>
              <span>${d.label}</span>
            </div>`).join('')}
        </div>
      </section>
      <section class="panel">
        <div class="panel-title">
          <h3>Conversation languages</h3>${icon('globe')}
        </div>
        <div class="language-stats">
          ${LANG.map(l => {
            const count = calls.filter(c => c.language === l.id).length;

            return `<div>
              <div><span>${esc(l.name)}</span><span>${count} conversations</span></div>
              <div class="track">
                <i style="width:${calls.length ? count / calls.length * 100 : 0}%"></i>
              </div>
            </div>`;
          }).join('')}
          <small>${calls.filter(c => c.language === null).length} with unknown language</small>
        </div>
      </section>
    </div>
    <div class="section-title section-gap">
      <h2>The conversation log.</h2>
      ${pill('Platform records','purple')}
    </div>
    <p>Showing up to 100 recent workspace conversations. Filters apply to loaded records.</p>
    ${callsTable(calls)}`;
}

async function callDetail(id) {
  const item = platformHistory?.find(c => c.id === id);

  if (!item?.resultReady) {
    toast('Conversation result is not ready.');
    return;
  }

  const request = ++detailRequest;

  modal('Conversation details', esc(item.name),
    notice('Loading transcript...'));

  try {
    const c = await getConversation(id);

    if (request !== detailRequest ||
        route !== 'analytics' ||
        !document.querySelector('#modal')?.open) return;

    modal('Inside the conversation.', esc(c.agentName ?? 'Unnamed agent'), `
      <div class="call-detail-meta">
        ${pill('Platform','purple')}
        ${pill(historyStatus(c.status))}
        ${pill(historyDuration(c.durationSeconds))}
        ${pill(c.llmTokensUsed === null
          ? 'LLM tokens unavailable'
          : `${c.llmTokensUsed.toLocaleString()} LLM tokens`)}
      </div>
      <div class="call-summary">
        <strong>Call summary</strong>
        <p>${esc(c.summary ?? summaryMessage(c.analysisStatus))}</p>
        ${c.outcome ? `<p>Outcome: ${esc(c.outcome.replaceAll('_',' '))}</p>` : ''}
        ${c.followUpActions.length ? `<p>Next steps:</p><ul>${c.followUpActions.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}
      </div>
      <div class="call-summary">
        <strong>Session information</strong>
        <p>Session ID: ${esc(c.sessionId)}</p>
        <p>Started: ${new Date(c.startedAt).toLocaleString('en-GB')}</p>
        <p>Ended: ${c.endedAt ? new Date(c.endedAt).toLocaleString('en-GB') : 'Unavailable'}</p>
      </div>
      <div class="transcript">
        ${c.transcript.length ? c.transcript.map(m => `
          <div class="ag-bubble ${m.speaker === 'user' ? 'ag-bubble-user' : ''}">
            <small>${m.speaker === 'user' ? 'User' : 'Agent'} · ${new Date(m.timestamp).toLocaleTimeString('en-GB')}</small>
            <p>${esc(m.text)}</p>
          </div>`).join('') : notice('No conversation turns were recorded.')}
      </div>
      ${notice('Summaries are written by AI and may contain mistakes. Audio recordings are not available. LLM token usage is not a wallet charge.')}
      <div class="modal-actions">
        ${btn('Export transcript','export-platform-transcript','light',c.sessionId,'download')}
      </div>`);
  } catch {
    if (request !== detailRequest ||
        route !== 'analytics' ||
        !document.querySelector('#modal')?.open) return;

    modal('Conversation details', esc(item.name),
      notice('Unable to retrieve this conversation. Please refresh history.'));
  }
}



function monitoring(){const flagged=sampleCalls.filter(c=>c.status==='Needs review');return heading('A little attention. A better agent.','Review conversations, keep notes, and shape the next version.')+notice('Monitoring shows two sample issues. Review decisions are saved locally; they do not modify or retrain a live agent.')+`<div class="section-gap stack">${flagged.map(c=>`<section class="panel"><div class="panel-title"><h3>${c.name}</h3>${pill(state.reviews[c.id]?.status||'Needs review',state.reviews[c.id]?.status==='Reviewed'?'green':'orange')}</div><p class="muted small">${esc(c.summary)}</p><div class="call-detail-meta">${pill('Sample issue')}${pill('Quality score '+c.score+'/100')}${pill(langName(c.language))}</div>${textarea('Reviewer notes',`review-${c.id}`,state.reviews[c.id]?.notes||'','rows="2" maxlength="1000"')}<div class="heading-actions">${btn('Read transcript','call-detail','light small',c.id)}${btn('Mark reviewed','review-call','purple small',c.id,'check')}</div></section>`).join('')}</div>`;}

let campaignDraft=null,workflowDraft=null;
const recordStore=createRecordStore({enabled:Boolean(activeAccount),onChange:kind=>{
  // Redraw only pages that show these records, so typing elsewhere is never interrupted.
  const pages={tickets:['records','workspace'],leads:['records','workspace'],'product-sheets':['product-sheets'],campaigns:['campaigns']}[kind]||[];
  if(pages.includes(route))render();
}});
// The campaign itself is saved in the account. Its contact list and schedule stay in this browser.
function campaignList(){
  const plans=new Map(state.campaigns.map(c=>[c.id,c]));
  const saved=recordStore.items('campaigns').map(c=>({agent:'',contacts:[],schedule:'',retries:2,retryGap:30,followup:'None',...plans.get(c.id),...c,persistence:'server'}));
  return [...saved,...state.campaigns.filter(c=>c.persistence!=='server')];
}
const findCampaign=id=>campaignList().find(c=>c.id===id);
function campaignNotice(){
  recordStore.ensure('campaigns');
  const status=recordStore.status('campaigns');
  if(status==='loading')return notice('Loading campaigns from your account…');
  if(status==='error')return notice('Campaigns could not be loaded. '+esc(recordStore.error('campaigns')))+btn('Try again','reload-campaigns','light small','','');
  return '';
}
function campaignDelete(id){
  const c=findCampaign(id);
  if(c)modal('Delete this campaign draft?',c.persistence==='server'?`${esc(c.name)} will be deleted from your account.`:`${esc(c.name)} will be removed from this browser.`,`<div class="modal-actions">${btn('Cancel','close-modal','light','','')}${btn('Delete campaign','confirm-delete-campaign','dark',id,'trash')}</div>`);
}
async function confirmCampaignDelete(id,target){
  target.disabled=true;
  try{
    if(findCampaign(id)?.persistence==='server')await recordStore.remove('campaigns',id);
    state.campaigns=state.campaigns.filter(c=>c.id!==id);
    save();closeModal();render();toast('Campaign draft deleted.');
  }catch(error){
    target.disabled=false;
    toast(error.status===403?'Only the workspace owner or an admin can delete campaigns.':error.message);
  }
}
function campaigns(){const list=campaignList(),message=campaignNotice();return heading('More connections. Less repetition.','Build a contact list, choose an agent, and plan your next campaign.',btn('New campaign','new-campaign','dark','','plus'))+message+(list.length?`<div class="table-wrap"><table><thead><tr><th>Campaign</th><th>Agent</th><th>Contacts</th><th>Planned schedule</th><th>Status</th><th></th></tr></thead><tbody>${list.map(c=>`<tr><td>${esc(c.name)}<small>${c.persistence==='server'?`${esc(c.purpose)} · ${esc(c.language)}`:'Only in this browser. Edit and save to keep it in your account.'}</small></td><td>${esc(state.agents.find(a=>a.id===c.agent)?.name||(c.agent?'Agent removed':'Not chosen'))}</td><td>${c.contacts.length}</td><td>${c.schedule?esc(c.schedule.replace('T',' ')):'Not scheduled'}<small>Asia/Colombo · draft only</small></td><td>${pill(c.status,'purple')}</td><td>${btn('Edit','edit-campaign','light small',c.id,'')}${btn('Preview','preview-campaign','purple small',c.id,'')}${btn('Export','export-campaign','light small',c.id,'download')}${btn('Delete','delete-campaign','light small',c.id,'')}</td></tr>`).join('')}</tbody></table></div>`:empty('Your next campaign starts with a hello.','Import contacts, select an agent, and define a thoughtful follow-up plan.',btn('Create a campaign','new-campaign','dark','','plus')))+`<div class="content-grid section-gap"><section class="panel"><div class="panel-title"><h3>A little structure. A lot of possibility.</h3>${icon('flow')}</div><ul class="checklist">${['CSV import with contact validation and deduplication','Preferred language for each contact','Retry intervals and follow-up planning','Scheduled start, saved as a draft','Calling-hour and daily attempt-limit planning','Export with current Do Not Call exclusions applied'].map(t=>`<li>${icon('check')}${t}</li>`).join('')}</ul></section><section class="panel"><div class="panel-title"><h3>Before the first call.</h3>${icon('phone')}</div><p class="muted small">Your campaigns stay as drafts until a calling service is connected. No phone calls, messages, or scheduled jobs run from this workspace.</p><div class="section-gap">${link('Connect your services','integrations','light')}${btn('Download CSV template','csv-template','purple small','','download')}</div></section></div>`;}
function campaignModal(id){if(!id&&!state.agents.length){modal('First, give the campaign a voice.','Create an agent before building a calling campaign.',`<div class="modal-actions">${btn('Create an agent','new-agent')}</div>`);return;}campaignDraft=id?structuredClone(findCampaign(id)):{id:uid(),name:'',purpose:'',language:'Sinhala',audience:'',instructions:'',agent:state.agents[0].id,contacts:[],schedule:'',retries:2,retryGap:30,followup:'None',workflow:'',variant:'',split:50,status:'Draft'};const c=campaignDraft;modal(id?'Refine your campaign.':'A new set of connections.','The campaign is saved in your account. Nobody is called or messaged.',`<form id="campaign-form"><div class="form-grid">${field('Campaign name','name',c.name,'text','required minlength="3" maxlength="120" placeholder="For example, January follow-up"')}${select('Voice agent','agent',[['','Choose later'],...state.agents.map(a=>[a.id,a.name])],c.agent)}${select('Purpose','purpose',CAMPAIGN_PURPOSES,c.purpose||CAMPAIGN_PURPOSES[0])}${select('Language','language',CAMPAIGN_LANGUAGES,c.language||'Sinhala')}</div>${field('Who will you call?','audience',c.audience||'','text','required minlength="3" maxlength="500" placeholder="For example, customers who asked for a quote"')}${textarea('What should the agent say and do?','instructions',c.instructions||'','rows="4" required minlength="10" maxlength="4000"')}<p class="muted small section-gap">The contact list, chosen agent and schedule below stay in this browser.</p><div class="section-gap"><label class="upload-box">${icon('upload')}<strong>Bring your contacts</strong><small>CSV · phone, name, language · max 2 MB · international numbers</small><input id="contacts-file" type="file" accept=".csv,text/csv" aria-label="Import contacts CSV"></label><p class="small muted" id="contact-import-status" role="status" style="margin-top:10px">${c.contacts.length} contacts in this draft.</p></div><div class="form-grid section-gap">${field('Planned start · Asia/Colombo','schedule',c.schedule,'datetime-local')}${field('Calling hours start · Asia/Colombo','windowStart',c.windowStart||'09:00','time','required')}${field('Calling hours end · Asia/Colombo','windowEnd',c.windowEnd||'18:00','time','required')}${field('Daily call limit','dailyLimit',c.dailyLimit||100,'number','min="1" max="100000" required')}${field('Retry attempts','retries',c.retries,'number','min="0" max="10" required')}${field('Minutes between retries','retryGap',c.retryGap,'number','min="1" max="10080" required')}${select('Follow-up after no answer','followup',['None','SMS draft','WhatsApp draft','Viber draft','Human callback'],c.followup)}</div><label class="check-line section-gap"><input type="checkbox" name="permission" required> I have permission to contact this list when the campaign goes live.</label><div id="campaign-error" class="modal-error" role="alert"></div><div class="modal-actions"><button class="btn dark" type="submit">Save campaign draft ${icon('save')}</button></div></form>`);$('#contacts-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;if(file.size>2*1024*1024){$('#contact-import-status').textContent='Choose a CSV smaller than 2 MB.';return;}try{const result=parseCSV(await file.text());if(result.errors.length){$('#contact-import-status').textContent=result.errors.slice(0,3).join(' ')+' Fix these rows and import again.';return;}campaignDraft.contacts=result.contacts;$('#contact-import-status').textContent=`${result.contacts.length} unique contacts imported. The list stays on this device.`;}catch(error){$('#contact-import-status').textContent=error.message;}};$('#campaign-form').onsubmit=async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));if(data.windowStart>=data.windowEnd){$('#campaign-error').textContent='Calling hours must end after they start.';return;}if(data.variant&&data.variant===data.agent){$('#campaign-error').textContent='Choose a different agent for the A/B variant.';return;}Object.assign(campaignDraft,data,{retries:Number(data.retries),retryGap:Number(data.retryGap),split:Number(data.split||50),dailyLimit:Number(data.dailyLimit),updated:new Date().toISOString(),status:'Draft'});delete campaignDraft.permission;const draft=campaignDraft,form=e.currentTarget,submit=form.querySelector('[type=submit]'),oldId=draft.id;submit.disabled=true;$('#campaign-error').textContent='';try{const saved=await recordStore.save('campaigns',draft,draft.persistence==='server'?draft.id:undefined);Object.assign(draft,saved,{persistence:'server'});}catch(error){const text=error.status===403?'Only the workspace owner or an admin can save campaigns.':error.message;if(form.isConnected){submit.disabled=false;$('#campaign-error').textContent=text;}else toast('Campaign was not saved. '+text);return;}const index=state.campaigns.findIndex(item=>item.id===oldId);if(index<0)state.campaigns.unshift(draft);else state.campaigns[index]=draft;save();if(form.isConnected)closeModal();render();toast('Campaign saved in your account. No calls have been scheduled.');};}
function campaignPreview(id){const c=findCampaign(id);if(!c)return;modal('A preview of the plan.',`${esc(c.name)} · ${c.contacts.length} contacts · no calls will be placed`,`${notice('This is a planning preview. Scheduling, calling-hour limits, retries, and follow-ups need your connected campaign runtime.')}<div class="config-summary"><div><span>Agent</span><strong>${esc(state.agents.find(a=>a.id===c.agent)?.name||'Not chosen')}</strong></div><div><span>Purpose</span><strong>${esc(c.purpose||'Not specified')}</strong></div><div><span>Who to call</span><strong>${esc(c.audience||'Not specified')}</strong></div><div><span>Instructions</span><strong>${esc(c.instructions||'Not specified')}</strong></div><div><span>Retries</span><strong>${c.retries} · every ${c.retryGap} minutes</strong></div><div><span>Follow-up</span><strong>${esc(c.followup)}</strong></div><div><span>Calling hours · Asia/Colombo</span><strong>${esc(c.windowStart||'09:00')}–${esc(c.windowEnd||'18:00')}</strong></div><div><span>Daily call limit</span><strong>${Number(c.dailyLimit)||100}</strong></div><div><span>Do-not-call exclusions</span><strong>${platform.filterContacts(c.contacts).excluded.length} excluded from export</strong></div><div><span>Planned start</span><strong>${esc(c.schedule||'Not specified')}</strong></div></div><div class="section-gap table-wrap"><table><thead><tr><th>Contact</th><th>Phone</th><th>Language</th></tr></thead><tbody>${c.contacts.slice(0,20).map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.phone)}</td><td>${langName(p.language)}</td></tr>`).join('')}</tbody></table></div><div class="modal-actions">${btn('Export configuration','export-campaign','dark',id,'download')}</div>`);}
function workflows(){return heading('Make the next step feel natural.','Design the path from first hello to a thoughtful follow-up.',btn('New workflow','new-workflow','dark','','plus'))+(state.workflows.length?`<div class="agent-grid">${state.workflows.map(w=>`<article class="agent-card"><div class="agent-card-top"><span class="soft-icon">${icon('flow')}</span>${pill('Draft','purple')}</div><h3>${esc(w.name)}</h3><p>${w.steps.length} steps · ${esc(w.trigger)} trigger</p><div class="card-bottom">${btn('Edit flow','edit-workflow','light small',w.id)}${btn('Export','export-workflow','purple small',w.id,'download')}${btn('Delete','delete-workflow','light small',w.id,'')}</div></article>`).join('')}</div>`:empty('A flow that follows your thinking.','Build call, condition, wait, webhook, and follow-up steps.',btn('Create a workflow','new-workflow','dark','','plus')))+`<div class="section-gap panel"><div class="panel-title"><h3>One possible path.</h3>${pill('Example flow')}</div><div class="flow-board"><div class="flow-node"><span class="node-number">1</span><div><strong>Start an AI call</strong><span class="muted small">Use the contact’s preferred language</span></div></div><div class="flow-arrow">↓</div><div class="flow-node"><span class="node-number">2</span><div><strong>Check the call outcome</strong><span class="muted small">Answered, no answer, or needs a person</span></div></div><div class="flow-branch"><span>Answered → Update CRM</span><span>No answer → Wait & retry</span><span>Needs help → Human handoff</span></div></div></div>`;}
function workflowModal(id){workflowDraft=id?structuredClone(state.workflows.find(w=>w.id===id)):{id:uid(),name:'My workflow',trigger:'Campaign',steps:[{type:'AI call',detail:'Call using the assigned agent'},{type:'Condition',detail:'If no answer, continue to retry'},{type:'Wait',detail:'30 minutes'},{type:'Retry',detail:'Retry once, then end'}]};drawWorkflowModal();}
function drawWorkflowModal(){const w=workflowDraft;modal('A little flow. A lot of clarity.','Save the sequence and rules for your future workflow runtime. These steps do not execute here.',`<form id="workflow-form">${field('Workflow name','name',w.name,'text','required maxlength="100"')}${select('Trigger','trigger',['Campaign','Inbound call','Webhook','Manual'],w.trigger)}<div id="workflow-nodes">${w.steps.map((s,i)=>`<div class="language-config"><header><h4>Step ${i+1}</h4><div><button type="button" class="icon-button" data-action="workflow-up" data-id="${i}" aria-label="Move workflow step ${i+1} up" ${i===0?'disabled':''}>↑</button><button type="button" class="icon-button" data-action="workflow-remove" data-id="${i}" aria-label="Remove workflow step ${i+1}" ${w.steps.length===1?'disabled':''}>${icon('close')}</button></div></header>${select('Action',`type-${i}`,['AI call','Condition','Wait','Retry','Webhook','SMS draft','WhatsApp draft','Human handoff','End'],s.type)}${field('Instructions or condition',`detail-${i}`,s.detail,'text','maxlength="500"')}</div>`).join('')}</div><button type="button" class="btn light small" data-action="workflow-add">${icon('plus')} Add step</button><div class="modal-actions"><button type="submit" class="btn dark">Save workflow ${icon('save')}</button></div></form>`);$('#workflow-form').onsubmit=e=>{e.preventDefault();collectWorkflow();const index=state.workflows.findIndex(x=>x.id===w.id);if(index<0)state.workflows.unshift(w);else state.workflows[index]=w;save();closeModal();render();toast('Workflow draft saved.');};}
function collectWorkflow(){const f=$('#workflow-form');if(!f)return;workflowDraft.name=$('[name=name]',f).value;workflowDraft.trigger=$('[name=trigger]',f).value;workflowDraft.steps=workflowDraft.steps.map((_,i)=>({type:$(`[name=type-${i}]`,f).value,detail:$(`[name=detail-${i}]`,f).value}));}

function knowledge(){return heading('Good conversations start with context.','Create a knowledge source, then attach it to your agents.',btn('Add knowledge','new-knowledge','dark','','plus'))+(state.knowledge.length?`<div class="table-wrap"><table><thead><tr><th>Source</th><th>Characters</th><th>Used by</th><th>Storage</th><th></th></tr></thead><tbody>${state.knowledge.map(k=>`<tr><td>${esc(k.name)}</td><td>${k.text.length.toLocaleString()}</td><td>${state.agents.filter(a=>a.knowledge.includes(k.id)).length} agents</td><td>${pill(isServerKnowledge(k)?'Platform':'Local draft')}</td><td>${btn('Edit','edit-knowledge','light small',k.id,'')}${btn('Delete','delete-knowledge','light small',k.id,'')}</td></tr>`).join('')}</tbody></table></div>`:empty('Give your agents a little context.','Add FAQs, product details, business hours, or a plain text document.',btn('Add your first source','new-knowledge','dark','','plus')))+`<div class="section-gap">${notice('Platform sources are saved in your workspace. Local drafts remain on this device. Saved agents use knowledge snapshots; save the agent again to apply source changes. Semantic indexing is not enabled.')}</div>`;}
async function knowledgeModal(id){
  const k=id
    ? state.knowledge.find(source=>source.id===id)
    : {name:'',text:''};

  if(!k){
    toast('Knowledge source not found.');
    return;
  }

  modal(
    'A little knowledge goes a long way.',
    'Paste text or import a TXT or Markdown document. Maximum 100,000 characters.',
    `<form id="knowledge-form">
      ${field('Source name','name',k.name,'text','required maxlength="100"')}
      ${textarea('Knowledge content','text',k.text,'rows="10" required')}
      <label class="field">
        <span>Import a TXT or Markdown file</span>
        <input type="file" id="knowledge-file" accept=".txt,.md,text/plain,text/markdown">
      </label>
      <div class="modal-actions">
        <button class="btn dark" type="submit">
          Save source ${icon('save')}
        </button>
      </div>
    </form>`
  );

  const form=$('#knowledge-form');
  const fileInput=$('#knowledge-file');
  const submit=form.querySelector('[type=submit]');

  fileInput.onchange=async e=>{
    const file=e.target.files[0];
    if(!file)return;

    if(!/\.(txt|md)$/i.test(file.name)||file.size>400000){
      toast('Choose a TXT or Markdown file under 400 KB.');
      return;
    }

    submit.disabled=true;

    try{
      const text=await file.text();

      if(!form.isConnected)return;

      if(!text.trim()||[...text.trim()].length>100000){
        toast('The document must contain 1-100,000 characters.');
        return;
      }

      form.elements.namedItem('text').value=text;

      if(!form.elements.namedItem('name').value){
        form.elements.namedItem('name').value=file.name;
      }
    }catch{
      toast('The document could not be read.');
    }finally{
      submit.disabled=false;
    }
  };

  form.onsubmit=async e=>{
    e.preventDefault();

    if(submit.disabled)return;

    const data=new FormData(form);
    submit.disabled=true;
    fileInput.disabled=true;

    try{
      await knowledgePersistence.saveSource({
        name:String(data.get('name')??''),
        content:String(data.get('text')??'')
      },id);

      if(form.isConnected){
        closeModal();
        render();
      }

      toast(
        id&&!isServerKnowledge(k)
          ? 'Platform copy saved. Original local draft retained.'
          : 'Knowledge source saved to Platform.'
      );
    }catch(error){
      toast(
        error.status
          ? 'Platform could not save the knowledge source.'
          : error.message||'Knowledge could not be saved.'
      );
    }finally{
      submit.disabled=false;
      fileInput.disabled=false;
    }
  };
}

const integrationsList=[['tts','Speech generation','Connect your Sinhala TTS backend and audio generation.','wave'],['stt','Speech recognition','Connect multilingual transcription and language recognition.','mic'],['llm','Agent runtime','Map your language model, reasoning, and tool calls.','agent'],['telephony','Telephony & SIP','Connect your carrier, inbound number, or SIP trunk.','phone'],['crm','CRM & webhooks','Plan customer record updates and call outcome webhooks.','plug'],['calendar','Calendar & bookings','Connect availability and appointment confirmation tools.','calendar'],['messaging','WhatsApp, SMS & Viber','Configure consent-based follow-ups after a conversation or missed call.','flow'],['webcall','Browser calls','Connect a live voice experience for your website or app.','globe'],['enterprise','Private deployment','Plan team access, data residency, audit logs, and self-hosting.','shield']];
function integrations(){return heading('Your tools. In good company.','Leave the right connection points for your voice, calling, and business services.')+`<div class="integration-grid">${integrationsList.map(([id,title,desc,ic])=>`<article class="integration-card"><div class="integration-heading"><span class="connection-icon">${icon(ic)}</span>${pill(state.integrations[id]?'Draft saved':'Not connected',state.integrations[id]?'purple':'')}</div><h3>${title}</h3><p>${desc}</p>${btn('Configure connection','configure-integration','light',id)}</article>`).join('')}</div><div class="section-gap">${notice('Connection drafts store public URLs and notes only. They do not authenticate, provision services, or send data. Runtime adapters belong on your server; credentials must never be stored here.')}</div>`;}
function integrationModal(id){const item=integrationsList.find(i=>i[0]===id);if(!item)return;const draft=state.integrations[id]||{};modal(item[1],'Reserve your public connection details. No credentials or secret keys are needed in this preview.',`<form id="integration-form">${field('Provider or service name','provider',draft.provider||'','text','placeholder="Your provider" maxlength="100"')}${field('Public backend URL (optional)','url',draft.url||'','url','placeholder="https://your-backend.example.com" maxlength="500"')}${textarea('Setup notes & requirements','notes',draft.notes||'','rows="5" maxlength="3000"')}${notice('Saving this draft does not establish a live connection. Add production adapters and keys on your server.')}<div class="modal-actions"><button class="btn dark" type="submit">Save connection draft ${icon('save')}</button></div></form>`);$('#integration-form').onsubmit=e=>{e.preventDefault();state.integrations[id]=Object.fromEntries(new FormData(e.currentTarget));save();closeModal();render();toast('Connection details saved as a draft.');};}
let transcriptFile=null;
function transcribe(){return heading('Speech to Text','Turn your Sinhala recordings into clear, editable transcripts.')+`<div class="cr-transcribe"><div class="cx-tabs"><span class="cx-tab-current">Transcription</span></div><section class="panel cr-transcription-upload"><label class="upload-box">${icon('upload')}<strong>Upload your audio</strong><small>Choose a recording to transcribe</small><input id="transcription-file" type="file" accept=".wav,audio/wav,audio/x-wav" aria-label="Choose audio recording"><small>WAV only - up to 5 MiB</small></label><div class="cr-transcription-controls">${select('Spoken language','transcript-language',[['si','Sinhala · v1']],'si')}<div><p id="transcription-status" class="muted small" role="status">${config.sttEndpoint?'Choose a recording to start.':'Choose a Sinhala WAV recording. Workspace API key required.'}</p>${btn('Transcribe audio','transcribe-audio')}</div></div></section><section class="cr-transcript-result"><div class="section-title"><h2>Your transcript</h2>${btn('Download transcript','download-transcript','light','','download')}</div><textarea id="transcript-result" aria-label="Transcript result" placeholder="Your transcript will appear here after transcription." rows="10"></textarea><p class="muted small">Sinhala ASR v1 · single-speaker recordings. Live streaming and speaker labels are not available.</p></section></div>`;}

async function transcribeAudio() {
  const status = $('#transcription-status');
  const button = $('[data-action=transcribe-audio]');
  const output = $('#transcript-result');

  if (!transcriptFile) {
    status.textContent = 'Choose a WAV recording first.';
    return;
  }

  try {
    if (!connectSpeechKey()) {
      status.textContent = 'API key connection cancelled.';
      return;
    }
  } catch (error) {
    status.textContent = error.message;
    return;
  }

  const file = transcriptFile;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 185000);

  cleanups.push(() => controller.abort());

  button.disabled = true;
  output.value = '';
  status.textContent = 'Transcribing your Sinhala recording...';

  try {
    const text = await transcribeSpeech(
      file,
      controller.signal
    );

    if (controller.signal.aborted || !output.isConnected) return;

    output.value = text;
    status.textContent = 'Transcript ready.';

  } catch (error) {
    if (error.status === 401) clearSpeechKey();

    if (status.isConnected) {
      status.textContent = error.name === 'AbortError'
        ? 'Transcription cancelled or timed out.'
        : error.message || 'Transcription failed.';
    }

  } finally {
    clearTimeout(timer);

    if (button.isConnected) button.disabled = false;
  }
}

let codeLanguage='JavaScript';
const codeExamples={JavaScript:`// Adapter example: implement this route on your server.\nconst response = await fetch('/api/tts', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json' },\n  body: JSON.stringify({\n    text: 'ආයුබෝවන්!',\n    language: 'si-LK',\n    style: 'natural',\n    speed: 1.0,\n    format: 'mp3'\n  })\n});\nif (!response.ok) throw new Error('Speech failed');\nconst audio = await response.blob();`,Python:`# Set TTS_ENDPOINT to your backend adapter URL.\nimport os\nimport requests\n\nresponse = requests.post(\n    os.environ['TTS_ENDPOINT'],\n    json={\n        'text': 'ආයුබෝවන්!',\n        'language': 'si-LK',\n        'speed': 1.0, 'format': 'mp3'\n    }, timeout=30\n)\nresponse.raise_for_status()\nopen('voice.mp3', 'wb').write(response.content)`,cURL:`# Set TTS_ENDPOINT to your backend adapter URL.\ncurl --fail "$TTS_ENDPOINT" \\\n  -H 'Content-Type: application/json' \\\n  -d '{\n    "text": "ආයුබෝවන්!",\n    "language": "si-LK",\n    "speed": 1.0,\n    "format": "mp3"\n  }' \\\n  --output voice.mp3\n\n# Keep provider credentials on the server.`};
function developers(){return heading('Your next feature has a voice.','Start with a clear contract. Connect the service that makes it real.',btn('Export workspace schema','export-workspace','light','','download'))+`<div class="api-layout"><section class="panel"><div class="panel-title"><h3>Built around your backend.</h3>${icon('code')}</div><p class="muted small">These are proposed adapter contracts for this workspace, not published ICORENIC API endpoints.</p><div class="endpoint-list">${[['POST','/api/tts','JSON → audio bytes'],['POST','/api/transcribe','multipart audio → { text }'],['POST','/api/agents','Agent configuration → runtime'],['POST','/api/campaigns','Campaign draft → orchestrator'],['POST','/api/webhooks','Call events → your business tools']].map(([method,path,desc])=>`<div class="endpoint-row"><b>${method}</b><span><code>${path}</code><br><small>${desc}</small></span></div>`).join('')}</div><div class="section-gap">${notice('Only configured TTS and transcription endpoints are called by this frontend. Other contracts are implementation guidance.')}</div></section><section class="code-box"><div class="code-top"><div class="segmented">${Object.keys(codeExamples).map(lang=>`<button data-action="code-language" data-id="${lang}" class="${codeLanguage===lang?'active':''}" aria-pressed="${codeLanguage===lang}">${lang}</button>`).join('')}</div><button class="icon-button" data-action="copy-code" aria-label="Copy code example">${icon('copy')}</button></div><pre><code>${esc(codeExamples[codeLanguage])}</code></pre><div class="code-note">EXAMPLE ADAPTER · KEEP API KEYS ON YOUR SERVER</div></section></div><div class="integration-grid section-gap">${[['Streaming speech','Reserve a WebSocket or SSE endpoint for low-latency audio chunks. Implement reconnects and cancellation in your backend.','wave'],['API access & keys','Provide authenticated accounts and server-issued API keys before enabling production access. No fake keys are generated here.','shield'],['SDKs & WebSocket APIs','Python and JavaScript SDKs, REST and WebSocket documentation, and streaming examples are planned. No SDK package is published in this preview.','globe']].map(([title,desc,ic])=>`<section class="integration-card"><span class="connection-icon">${icon(ic)}</span><h3>${title}</h3><p>${desc}</p>${btn('Plan the connection','configure-integration','light small',ic==='wave'?'tts':ic==='shield'?'enterprise':'webcall')}</section>`).join('')}</div>`;}
const planOptions={Explore:{title:'Start with a little possibility.',price:'Local preview',desc:'Explore agent configuration and conversation workflows. No account or payment required.',benefits:['Agent configuration & scripted tests','Campaign and workflow drafts','Sample analytics & local exports']},Team:{title:'Make room for more.',price:'Pricing to be added',desc:'A proposed plan for call agents and growing teams. Choose the direction; commercial pricing and limits are still to be configured.',benefits:['Agent configuration and knowledge','Conversation testing','Developer API access','Usage reporting and team access']},Enterprise:{title:'Built around your business.',price:'Let’s shape it together',desc:'A proposed enterprise offering. Scope, service levels, security, hosting, and support must be agreed before production.',benefits:['Multilingual call orchestration','Carrier, CRM & workflow integrations','Private deployment planning','Team access & audit requirements']}};
function plans(){const p=planOptions[plan];return `<section class="plan-layout"><div class="plan-header"><h1>Pick your next possibility.</h1><p>A little space to explore. Room to grow into something extraordinary.</p><div class="segmented">${Object.keys(planOptions).map(name=>`<button data-action="plan" data-id="${name}" class="${plan===name?'active':''}" aria-pressed="${plan===name}">${name}</button>`).join('')}</div></div><div class="plan-hero"><div><span class="eyebrow">${plan.toUpperCase()} WORKSPACE</span><h2 style="margin-top:18px">${p.title}</h2><div class="price">${p.price}</div><p>${p.desc}</p>${btn(plan==='Explore'?'Continue exploring':'Save plan preference','choose-plan','dark',plan)}</div><div class="plan-art"></div></div><div class="plan-benefits">${p.benefits.map((t,i)=>`<div class="plan-benefit"><div class="plan-benefit-art art-${[1,5,4,3][i]}"></div><p>${t}</p></div>`).join('')}</div><div class="section-gap">${notice('Plan selections save a preference only. There is no checkout, billing, subscription, credit allocation, or published pricing in this preview.')}</div></section>`;}
function settings(){return heading('Make this space yours.','A few details to make the workspace feel a little more familiar.',btn('Export workspace','export-workspace','light','','download'))+`<div class="content-grid"><section class="panel"><div class="panel-title"><h3>Your workspace</h3>${icon('settings')}</div><form id="settings-form">${field('Workspace name','name',state.workspace.name,'text','required maxlength="60"')}${field('Your name','owner',state.workspace.owner,'text','required maxlength="60"')}${field('Email (local profile only)','email',state.workspace.email,'email','maxlength="150"')}${select('Preferred language','language',LANG.map(l=>[l.id,l.name]),state.workspace.language)}<div class="modal-actions"><button type="submit" class="btn dark">Save preferences ${icon('save')}</button></div></form></section><div class="stack"><section class="panel"><div class="panel-title"><h3>Your data.</h3>${icon('shield')}</div><p class="muted small">Agents, knowledge, tickets, leads, product sheets, and campaigns are saved in your account. Contact lists, scripts, unsaved drafts, and these preferences stay in this browser.</p><div class="config-summary"><div><span>Agents</span><strong>${state.agents.length}</strong></div><div><span>Voice projects</span><strong>${state.scripts.length}</strong></div><div><span>Campaigns</span><strong>${campaignList().length}</strong></div><div><span>Pricing</span><strong>Usage + solution subscription · quote required</strong></div></div><div class="section-gap">${btn('Privacy & storage','privacy','light small','','shield')}</div></section><section class="panel"><div class="panel-title"><h3>Team, branding & support</h3>${icon('agent')}</div><p class="muted small">Invite your team, set your company name and colours, and ask ICORENIC for help in the client workspace.</p><div class="section-gap"><a class="btn dark small" href="/Client%20Dashboard/#team">Open client workspace</a></div></section><section class="panel"><div class="panel-title"><h3>Production connections</h3>${icon('plug')}</div><p class="muted small">Your public email, booking link, documentation URL, voice API, transcription API, and live call link have reserved settings in config.js.</p><div class="section-gap">${link('View integrations','integrations','light small')}</div></section></div></div>`;}
function workspaceModal(){modal('Your next chapter starts here.','Personalize this local workspace. This does not create a cloud account.',`<div class="onboarding-layout"><div class="onboarding-art"><h3>A space for<br>your kind of voice.</h3><div class="onboarding-steps"><span><b>01</b>Make it yours</span><span><b>02</b>Find your voice</span><span><b>03</b>Start a conversation</span></div></div><form id="workspace-form">${field('Your name','owner',state.workspace.owner==='Your workspace'?'':state.workspace.owner,'text','required maxlength="60" placeholder="Your name"')}${field('Workspace name','name',state.workspace.name==='My workspace'?'':state.workspace.name,'text','required maxlength="60" placeholder="Your business or project"')}${field('Email (optional)','email',state.workspace.email,'email','maxlength="150" placeholder="you@company.com"')}${select('Primary language','language',LANG.map(l=>[l.id,l.name]),state.workspace.language)}<p class="muted small">No password needed. Your profile stays on this device.</p><div class="modal-actions"><button class="btn dark" type="submit">Make it mine ${icon('arrow')}</button></div></form></div>`,true);$('#workspace-form').onsubmit=e=>{e.preventDefault();Object.assign(state.workspace,Object.fromEntries(new FormData(e.currentTarget)));save();closeModal();render();toast('Welcome to your workspace.');};}

function openSearch(){modal('Find your next possibility.','Jump to an agent, a call workflow, or a developer tool.',`<label class="search-input">${icon('search')}<input id="global-search" aria-label="Search the workspace" placeholder="Try agents, MCP, API, or campaigns…" autocomplete="off"></label><div class="modal-search-list" id="search-results"></div>`);const update=()=>{const query=$('#global-search').value.toLowerCase();const items=[...routes.map(([id,title,ic])=>({title,url:id,ic,type:'Tool'})),...state.agents.map(a=>({title:a.name,url:'agent/'+a.id,ic:'agent',type:'Agent'}))].filter(x=>x.title.toLowerCase().includes(query));$('#search-results').innerHTML=items.map(x=>`<a href="#${x.url}" data-action="close-modal">${icon(x.ic)}<span>${esc(x.title)}</span><small>${x.type}</small></a>`).join('')||'<p class="muted small">No matching tools or agents.</p>';};$('#global-search').oninput=update;update();$('#global-search').focus();}
function privacy(){modal('A clear view of your data.','No hidden submissions. No pretend cloud account.',`<div class="privacy-copy"><h3>Local storage</h3><p>Workspace profiles, scripts, agents, imported contact lists, knowledge text, and test transcripts are saved in this browser’s local storage. They remain until the site’s browser data is cleared. Export the workspace before clearing browser data.</p><h3>Voice and transcription</h3><p>Browser speech previews use your device voices; some voices may use the browser vendor’s online service. A configured speech endpoint receives text and settings when you press Generate. A configured transcription endpoint receives your selected audio file only when you press Transcribe.</p><h3>Calls and integrations</h3><p>Test conversations are scripted simulations. No telephone calls or follow-up messages are sent. Integration drafts are stored locally and do not connect or authenticate services.</p><h3>External resources</h3><p>Fonts load from Google Fonts, which receives normal connection details. No analytics or advertising trackers are included. Add your production privacy policy, consent, retention, and account controls before a public service launch.</p></div>`);}
function deploymentChecklist(){collectAgent();modal('From a draft to a real conversation.','Your agent configuration is ready to export. These services are still needed for deployment.',`<ul class="checklist">${['Agent runtime with language-model and tool execution','Sinhala, Tamil, and English voices and transcribers','An inbound number, SIP trunk, or browser call connection','Secure account access, billing, and server-side credentials','Knowledge retrieval, recording storage, and call events','Business-approved handoff and conversation policies'].map(t=>`<li>${icon('help')}${t}</li>`).join('')}</ul><div class="modal-actions">${btn('Export agent draft','export-agent','dark','','download')}${link('View integrations','integrations','light')}</div>`);}
async function deleteKnowledgeSource(id){
  const source=state.knowledge.find(item=>item.id===id);

  if(!source){
    toast('Knowledge source not found.');
    return;
  }

  if(!window.confirm(
    'Delete this knowledge source? Existing saved agent runtime snapshots will not change.'
  ))return;

  try{
    await knowledgePersistence.removeSource(id);
    render();
    toast('Knowledge source deleted.');
  }catch{
    toast('Knowledge source could not be deleted.');
  }
}
function confirmDelete(kind,id){
  const collection={
    agent:'agents',
    script:'scripts',
    campaign:'campaigns',
    workflow:'workflows',
    knowledge:'knowledge'
  }[kind];

  const item=state[collection].find(x=>x.id===id);

  if(!item)return;

  const remote=kind==='agent'&&isServerAgent(item);

  modal(
    remote?'Delete saved agent?':'Remove this local draft?',
    remote
      ? `${esc(item.name)} will be deleted from your Platform workspace.`
      : `${esc(item.name||item.title)} will be removed from this browser.`,
    `${notice('Export a copy first if you want to retain this configuration.')}
    <div class="modal-actions">
      ${btn('Cancel','close-modal','light','','')}
      ${btn(remote?'Delete agent':'Remove draft','confirm-delete','dark',kind+':'+id,'trash')}
    </div>`
  );
}
const agentPersistence = initAgentPersistence({
  state,
  freshAgent,
  save,
  toast
});

async function saveAgent(){
  collectAgent();

  if(!currentEditor)return false;

  const errors=validateAgent(currentEditor);

  if(errors.length){
    toast(errors[0]);
    return false;
  }

  if(agentPersistence.isBusy()){
    toast('Another agent operation is in progress.');
    return false;
  }

  const draft=structuredClone(currentEditor);
  const previous=state.agents.find(a=>a.id===draft.id);

  if(previous){
    const version=structuredClone(previous);
    delete version.versions;

    draft.versions=[
      version,
      ...(previous.versions||[])
    ].slice(0,20);
  }

  try{
    const result=await agentPersistence.saveAgent(draft);

    if(currentEditor?.id===draft.id){
      currentEditor=structuredClone(result.agent);

      if(result.agent.id!==draft.id){
        location.hash='agent/'+encodeURIComponent(result.agent.id);
      }else{
        render();
      }
    }

    toast(result.localSaved
      ? 'Agent runtime settings saved to Platform.'
      : 'Runtime settings saved. Local editor storage was not confirmed.');

    return true;
  }catch(error){
    toast(error.message||'Agent could not be saved.');
    return false;
  }
}
const actions={
 'workspace':workspaceModal,'help':()=>modal('A place for every voice.','Create locally now. Connect production services when they’re ready.',`<ul class="checklist"><li>${icon('wave')}Save scripts and preview installed device voices.</li><li>${icon('agent')}Create agents, define languages, and test scripted conversations.</li><li>${icon('phone')}Import contact lists and save campaign plans.</li><li>${icon('chart')}Inspect sample calls and your own saved test transcripts.</li><li>${icon('plug')}Reserve integration details without exposing credentials.</li></ul><div class="modal-actions">${link('Open settings','settings','light')}${btn('Personalize workspace','workspace')}</div>`),
 'privacy':privacy,'search':openSearch,'close-modal':closeModal,
 'home-filter':id=>{homeFilter=id;render();},
 'hero-language':id=>{if(!heroLanguages[id])return;heroLanguage=id;$$('[data-action="hero-language"]').forEach(b=>{b.classList.toggle('active',b.dataset.id===id);b.setAttribute('aria-pressed',String(b.dataset.id===id));});$('#hero-conversation').innerHTML=heroConversation();$('#hero-detected').textContent=heroLanguages[id].name+' selected';$('.call-hero-actions [data-action="hero-test"]').innerHTML='Try the '+heroLanguages[id].name+' agent '+icon('phone');},
 'hero-test':()=>{const a=freshAgent();a.name='ICORENIC '+heroLanguages[heroLanguage].name+' call agent';a.primary=heroLanguage;a.languages=[...new Set([...a.languages,heroLanguage])];openTest(a);},
 'new-agent':()=>newAgentModal(),'use-template':newAgentModal,
  'save-agent':async()=>{await saveAgent();},
 'editor-tab':id=>{collectAgent();editorTab=id;render();},
 'export-agent':()=>{collectAgent();if(currentEditor)download(JSON.stringify({...currentEditor,knowledgeSources:state.knowledge.filter(k=>currentEditor.knowledge.includes(k.id))},null,2),'icorenic-agent.json');},
 'deploy-agent':deploymentChecklist,
 'test-editor':()=>{
    collectAgent();

    if(!currentEditor)return;

    const errors=validateAgent(currentEditor);

    if(errors.length){
      toast(errors[0]);
      return;
    }

    if(currentEditor.primary!=='si'){
      toast('Live voice currently supports Sinhala only.');
      return;
    }

    const saved=state.agents.find(a=>a.id===currentEditor.id);

    if(!saved||JSON.stringify(saved)!==JSON.stringify(currentEditor)){
      toast('Save your agent changes before starting a live conversation.');
      return;
    }

    location.hash='agent-call/'+encodeURIComponent(saved.id);
  },
 'test-agent':id=>{
    const agent=state.agents.find(a=>a.id===id);

    if(!agent)return;

    if(agent.primary!=='si'){
      toast('Live voice currently supports Sinhala only.');
      return;
    }

    location.hash='agent-call/'+encodeURIComponent(agent.id);
  },
  'clone-agent':async id=>{
    try{
      const result=await agentPersistence.duplicateAgent(id);
      render();

      toast(result.localSaved
        ? 'Agent duplicated on Platform.'
        : 'Agent duplicated. Local editor storage was not confirmed.');
    }catch(error){
      toast(error.message||'Agent could not be duplicated.');
    }
  },
 'delete-agent':id=>confirmDelete('agent',id),'delete-script':id=>confirmDelete('script',id),'delete-campaign':campaignDelete,'confirm-delete-campaign':confirmCampaignDelete,'reload-campaigns':()=>{void recordStore.refresh('campaigns');render();},'delete-workflow':id=>confirmDelete('workflow',id),'delete-knowledge':deleteKnowledgeSource,
  'confirm-delete':async value=>{
    const [kind,id]=value.split(':');

    if(kind==='agent'){
      try{
        const agent=state.agents.find(a=>a.id===id);
        const serverBacked=isServerAgent(agent);
        const result=await agentPersistence.removeAgent(id);

        closeModal();
        render();

        toast(result.localSaved
          ? (serverBacked
              ? 'Agent removed from Platform.'
              : 'Local agent draft removed.')
          : 'Agent removed. Local storage was not confirmed.');
      }catch(error){
        toast(error.message||'Agent could not be removed.');
      }

      return;
    }

    const collection={
      script:'scripts',
      campaign:'campaigns',
      workflow:'workflows',
      knowledge:'knowledge'
    }[kind];

    if(!collection)return;

    state[collection]=state[collection].filter(
      item=>item.id!==id
    );

    if(kind==='knowledge'){
      state.agents.forEach(a=>{
        a.knowledge=a.knowledge.filter(k=>k!==id);
      });
    }

    if(kind==='script'&&studioDraft.id===id){
      studioDraft.id=null;
    }

    save();
    closeModal();
    render();
    toast('Local draft removed.');
  },
 'add-step':()=>{collectAgent();currentEditor.steps.push('New step');render();},
 'delete-step':id=>{collectAgent();if(currentEditor.steps.length>1)currentEditor.steps.splice(Number(id),1);render();},
 'move-step':id=>{collectAgent();const i=Number(id);if(i>0)[currentEditor.steps[i-1],currentEditor.steps[i]]=[currentEditor.steps[i],currentEditor.steps[i-1]];render();},
 'test-preset':id=>{if(!$('#test-input'))return;$('#test-input').value=({si:'මට හමුවීමක් වෙන් කර ගැනීමට අවශ්‍යයි.',ta:'நான் ஒரு சந்திப்பை பதிவு செய்ய விரும்புகிறேன்.',en:'I would like to book an appointment.',short:'okay',number:'123456'})[id];$('#test-input').focus();},
 'save-test':()=>{if(!testSession)return;if(testSession.messages.length<3){toast('Send a message before saving your test.');return;}const t=testSession;state.calls.unshift({id:uid(),name:t.agent.name,contact:'Local browser test',language:t.agent.primary,status:'Completed',duration:Math.max(1,Math.round((Date.now()-t.started)/1000)),switches:t.switches,date:new Date().toISOString(),source:'Scripted test',summary:'A scripted local test of greeting and language-switching settings. This was not an AI-generated or telephone conversation.',messages:structuredClone(t.messages)});save();closeModal();toast('Test transcript saved in Call Analytics → My test calls.');},
 'play-speech':playSpeech,'sample-script':id=>{studioDraft.text=scripts[studioDraft.language][id];audioBlob=null;render();},
 'save-script':()=>{if(!studioDraft.text.trim()){toast('Add a script before saving.');return;}studioDraft.title=studioDraft.title.trim()||'Untitled voice project';studioDraft.id ||= uid();const item={...studioDraft,updated:new Date().toISOString()};const i=state.scripts.findIndex(s=>s.id===item.id);if(i<0)state.scripts.unshift(item);else state.scripts[i]=item;save();render();toast('Voice project saved.');},
 'open-script':id=>{const item=state.scripts.find(s=>s.id===id);if(item){studioDraft={...item};audioBlob=null;render();}},
 'download-audio':()=>{if(!audioBlob){toast('Generate audio with your connected voice service first. Device previews cannot be downloaded.');return;}const ext=['pcm','mulaw'].includes(studioDraft.format)?studioDraft.format:audioBlob.type.includes('wav')?'wav':audioBlob.type.includes('ogg')?'ogg':'mp3';download(audioBlob,'icorenic-voice.'+ext);},
 'save-voice':id=>{state.savedVoices=state.savedVoices.includes(id)?state.savedVoices.filter(x=>x!==id):[...state.savedVoices,id];save();render();},
 'saved-voices':()=>{voiceFilter.saved=!voiceFilter.saved;render();},
 'use-voice':id=>{const v=voicesCatalog.find(v=>v.id===id);if(!v)return;studioDraft.language=v.language;studioDraft.text=scripts[v.language].welcome;studioDraft.style=v.category==='Professional'?'natural':'warm';studioDraft.voice='auto';audioBlob=null;location.hash='studio';toast(v.name+' is a voice concept. Preview uses your matching device voice.');},
 'new-campaign':()=>campaignModal(),'edit-campaign':campaignModal,'preview-campaign':campaignPreview,
 'export-campaign':id=>{const c=findCampaign(id);if(c){const screened=platform.filterContacts(c.contacts);download(JSON.stringify({...c,contacts:screened.eligible,excludedCount:screened.excluded.length,doNotCallCheckedAt:new Date().toISOString()},null,2),'icorenic-campaign.json');}},
 'csv-template':()=>download('name,phone,language\nExample contact,+94771234567,si\nExample contact two,+94779876543,ta\n','contacts-template.csv','text/csv;charset=utf-8'),
 'new-workflow':()=>workflowModal(),'edit-workflow':workflowModal,
 'workflow-add':()=>{collectWorkflow();workflowDraft.steps.push({type:'End',detail:'End this path'});drawWorkflowModal();},
 'workflow-remove':id=>{collectWorkflow();if(workflowDraft.steps.length>1)workflowDraft.steps.splice(Number(id),1);drawWorkflowModal();},
 'workflow-up':id=>{collectWorkflow();const i=Number(id);if(i>0)[workflowDraft.steps[i-1],workflowDraft.steps[i]]=[workflowDraft.steps[i],workflowDraft.steps[i-1]];drawWorkflowModal();},
 'export-workflow':id=>{const w=state.workflows.find(w=>w.id===id);if(w)download(JSON.stringify(w,null,2),'icorenic-workflow.json');},
 'new-knowledge':()=>knowledgeModal(),'edit-knowledge':knowledgeModal,
 'refresh-conversations':refreshConversationHistory,
  'refresh-analytics':refreshAnalyticsPage,
 'call-detail':callDetail,
 'export-platform-transcript':async id=>{
   try {
     const c = await getConversation(id);
     download(JSON.stringify(c,null,2),
       `icorenic-conversation-${c.sessionId}.json`,
       'application/json');
   } catch {
     toast('Unable to export conversation transcript.');
   }
 },
 'export-calls':()=>{
   const calls = filteredCalls();
   const headers = ['id','name','language','status','duration','date','endedAt','source'];
   const safeCell = value => {
     const text = String(value ?? '');
     return csvCell(/^[\s]*[=+\-@]/.test(text) ? "'" + text : text);
   };
   download([
     headers.map(safeCell).join(','),
     ...calls.map(c=>headers.map(k=>safeCell(c[k])).join(','))
   ].join('\r\n'),'icorenic-call-log.csv','text/csv;charset=utf-8');
 },
 'export-transcript':id=>{const c=[...state.calls,...sampleCalls].find(c=>c.id===id);if(c)download(`${c.name}\nSource: ${c.source}\n${c.summary}\n\n`+c.messages.map(m=>`${m.role.toUpperCase()} [${langName(m.language)}]\n${m.text}`).join('\n\n'),'icorenic-transcript.txt','text/plain;charset=utf-8');},
 'review-call':id=>{state.reviews[id]={status:'Reviewed',notes:$(`[name="review-${id}"]`).value,updated:new Date().toISOString()};save();render();toast('Review saved. No live agent was changed.');},
 'configure-integration':integrationModal,'transcribe-audio':transcribeAudio,
 'download-transcript':()=>{const text=$('#transcript-result')?.value;if(!text){toast('Generate a transcript first.');return;}download(text,'icorenic-transcript.txt','text/plain;charset=utf-8');},
 'code-language':id=>{codeLanguage=id;render();},'copy-code':()=>copy(codeExamples[codeLanguage]),
 'export-workspace':()=>download(JSON.stringify({...state,platform:platform.export()},null,2),'icorenic-workspace.json'),
 'plan':id=>{plan=id;render();},'choose-plan':id=>{state.workspace.plan=id;save();toast(id==='Explore'?'Your local workspace is ready to explore.':id+' preference saved. No subscription or payment was created.');if(id==='Explore')location.hash='home';}
};
document.addEventListener('click',e=>{const target=e.target.closest('[data-action]');if(!target)return;const action=actions[target.dataset.action];if(action)action(target.dataset.id,target);});
document.addEventListener('click',e=>{if(e.target.closest('#modal a[href^="#"]'))closeModal();});
function bindFilter(selector,obj,key){$(selector)?.addEventListener('input',e=>{const caret=e.target.selectionStart;obj[key]=e.target.value;render();const input=$(selector);input?.focus();if(typeof caret==='number'&&input?.setSelectionRange)input.setSelectionRange(caret,caret);});}
function render(){cleanups.forEach(fn=>fn());cleanups=[];stopSpeech();const requestedPath=location.hash.slice(1);
const speechRoutes=['studio','transcribe'];
let path=speechRoutes.includes(requestedPath)
  ? requestedPath
  : resolveProductRoute(location.hash);if(!enforceAccount(path))path=location.hash.slice(1);if(path!==location.hash.slice(1))history.replaceState(null,'','#'+path);const raw=path.split('/');route=raw[0];if(creator.retiredRoutes.includes(route)&&!speechRoutes.includes(route)){route='agent-home';raw[0]='agent-home';history.replaceState(null,'','#agent-home');}mobileNav(false);let content;if(route==='agent'){if(!currentEditor||currentEditor.id!==raw[1]){const found=state.agents.find(a=>a.id===raw[1]);currentEditor=found?structuredClone(found):null;editorTab='identity';}content=agentEditor();}else{const views={home,studio,voices,agents,campaigns,workflows,analytics,monitoring,knowledge,integrations,developers,plans,settings,transcribe,...platform.views,...suite.views,...creator.views,...agentWorkspace.views,...apiWorkspace.views};content=views[route]?views[route]():empty('This page is taking a different path.','Head back to your workspace.',link('Back to overview','agent-home'));}$('#main').innerHTML=content;platform.afterRender(route);$('#page-name').textContent=routes.find(r=>r[0]===location.hash.slice(1))?.[1]||({agent:'Agent editor',settings:'Settings',plans:'Plans',website:'Voice platform',products:'Products',product:'Product',solutions:'Solutions',solution:'Solution',pricing:'LKR pricing',contact:'Contact us',faq:'Common questions',resources:'Common questions',roadmap:'Common questions',status:'Common questions',records:'Solution records',workspace:'Solution workspace'})[route]||'Workspace';document.title=`${$('#page-name').textContent} — ICORENIC`;renderNav();$('#route-announcement').textContent=$('#page-name').textContent+' loaded';suite.afterRender(route);creator.afterRender(route);if(activeAccount)updateCreditDisplay();if(route==='studio')bindStudio();if(route==='analytics'){bindFilter('#call-search',callFilter,'query');[['#call-language','language'],['#call-status','status'],['#call-days','days']].forEach(([s,k])=>$(s)?.addEventListener("change",e=>{callFilter[k]=e.target.value;render();}));}if(route==='agent'&&$('#agent-script-upload'))$('#agent-script-upload').onchange=async e=>{const file=e.target.files[0];if(!file)return;if(file.size>50000){toast('Choose a plain text file smaller than 50 KB.');return;}const text=await file.text();if(text.length>12000){toast('Keep agent instructions under 12,000 characters.');return;}$('[name=prompt]',$('#agent-form')).value=text;collectAgent();toast('Instructions imported. Save changes to keep them.');};if(route==='transcribe'){transcriptFile=null;$('#transcription-file').onchange=e=>{const file=e.target.files[0];if(!file)return;if(file.size>5*1024*1024){transcriptFile=null;$('#transcription-status').textContent='Choose a WAV file no larger than 5 MiB.';return;}transcriptFile=file;$('#transcription-status').textContent=`${file.name} · ${(file.size/1024/1024).toFixed(2)} MB · not uploaded`;};}if(route==='settings')$('#settings-form').onsubmit=e=>{e.preventDefault();Object.assign(state.workspace,Object.fromEntries(new FormData(e.currentTarget)));save();render();toast('Workspace preferences saved.');};}
const platform=initPlatform({recordStore,accountScope:key,state,icon,link,heading,modal,closeModal,toast,download,copy,render,config,newAgent:newAgentModal,setPlan:name=>{state.workspace.plan=name;save();},hero:()=>{const html=home(),start=html.indexOf('<section class="call-hero"');return html.slice(start,html.indexOf('</section>',start)+10);}});
const knowledgePersistence=initKnowledgePersistence({state,save,toast});
const suite=initSuite({recordStore,accountScope:key,state,save,render,modal,closeModal,toast,copy,download,knowledgePersistence});
routes.splice(0,routes.length,...platform.routes,...suite.routes);
const agentWorkspace=initAgentWorkspace({state,icon,esc,templates,save,toast,readAnalytics});
if(activeAccount){
  await Promise.all([
    suite.refreshKeys(),
    refreshBilling(),
    knowledgePersistence.refresh().catch(error=>{
      console.warn('Knowledge synchronization failed:',error.status||'unavailable');
      toast('Knowledge could not be synchronized. Local sources retained.');
    }).then(()=>agentPersistence.refresh()).catch(error=>{
      console.warn('Agent synchronization failed:',error.status||'unavailable');

      toast(
        'Saved agents could not be synchronized. Local configurations have been retained.'
      );
    })
  ]);
}
const apiWorkspace=initApiWorkspace({
  config,
  icon,
  esc,
  copy,
  readKeys:suite.readApiKeys,
  readAnalytics,
  readApiRequestLogs,
  refreshApiRequestLogs
});
const creator=initWorkspaceShell({state,icon,esc,save,toast,agentWorkspace,apiWorkspace,startScript:draft=>{studioDraft={id:null,speed:1,pitch:1,style:'natural',format:'mp3',voice:'auto',...draft};audioBlob=null;location.hash='studio';},openScript:id=>{const item=state.scripts.find(s=>s.id===id);if(item){studioDraft={...item};audioBlob=null;location.hash='studio';}}});
routes.unshift(['agent-home','Agent overview','agent',''],['agent-call','Call agent','phone',''],...creator.routes,...apiWorkspace.routes);
function loadHistoryOnNavigation() {
  if (!activeAccount) return;

  const page = resolveProductRoute(location.hash).split('/')[0];

  if (page === 'api-logs') {
    void refreshApiRequestLogs();
  } else if (page === 'analytics') {
    void refreshAnalyticsPage();
  } else if (isAnalyticsDashboard(page)) {
    void refreshWorkspaceAnalytics();
  }
}
window.addEventListener('hashchange', loadHistoryOnNavigation);
loadHistoryOnNavigation();

window.addEventListener('hashchange',()=>{if(route==='agent')collectAgent();if($('#modal').open)closeModal();render();window.scrollTo({top:0,behavior:'instant'});});window.addEventListener('pagehide',stopSpeech);render();

document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();document.querySelector('#main').focus();document.querySelector('#main').scrollIntoView();});

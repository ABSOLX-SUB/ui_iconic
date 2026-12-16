import {uiIcon} from './ui-icons.js';
import {siteFooter} from './site-chrome.js';
import {bindProductScroll} from './product-scroll.js';

// ---- Sticky story art: a connected map of glass cards on the sky. ----
// Each chapter is one map: a core card in the middle, four linked nodes around it, and a
// row of the sources underneath. Thin lines carry small pulses from the nodes to the core.
const node=(n,i)=>`<div class="ex-node ex-node-${i}" style="--i:${i}"><span class="ex-tag" style="--c:${n.c}"><i></i>${n.tag}</span><strong>${n.value}</strong>${n.note?`<small>${n.note}</small>`:''}</div>`;
const links=`<svg class="ex-links" viewBox="0 0 540 500" preserveAspectRatio="none" aria-hidden="true">
 <circle cx="270" cy="250" r="118"/><circle cx="270" cy="250" r="200"/>
 ${['M270 250 C 230 170, 150 160, 125 92','M270 250 C 310 170, 390 160, 415 92','M270 250 C 230 330, 150 340, 125 408','M270 250 C 310 330, 390 340, 415 408'].map((d,i)=>`<path class="ex-line" d="${d}"/><path class="ex-pulse" d="${d}" style="--i:${i}"/>`).join('')}
</svg>`;
const sources=list=>`<div class="ex-sources">${list.map(([g,l])=>`<span title="${l}">${uiIcon(g)}<b>${l}</b></span>`).join('')}</div>`;
const map=({core,nodes,from})=>`<div class="ex-map">${links}${nodes.map(node).join('')}<div class="ex-core">${core}</div></div>${sources(from)}`;
const coreHead=(tag,title,c='#026dcc')=>`<span class="ex-tag" style="--c:${c}"><i></i>${tag}</span><strong class="ex-core-title">${title}</strong>`;
const line=(a,b,state='')=>`<div class="ex-row"><span>${a}</span><b class="${state}">${b}</b></div>`;
const SOURCES=[['wave','CRM'],['book','Knowledge'],['phone','Telephony'],['code','ERP'],['shield','Identity'],['calendar','Booking']];

const scenes=[
 map({core:`${coreHead('Incoming call','A customer, recognised.')}${line('Caller','Verified')}${line('Account','C-1182','is-blue')}${line('Open order','SO-2207')}<span class="ex-core-foot">One record, from four systems</span>`,
  nodes:[{tag:'CRM',value:'Customer C-1182',note:'Profile and history',c:'#026dcc'},{tag:'ERP',value:'Order SO-2207',note:'Status and delivery',c:'#6b5bd2'},{tag:'Knowledge',value:'148 approved answers',note:'Policies and services',c:'#14946b'},{tag:'Telephony',value:'Main line',note:'Your existing numbers',c:'#d08a17'}],from:SOURCES}),
 map({core:`${coreHead('Who sees what','Access, agreed in advance.','#6b5bd2')}${line('Sales','Contacts and orders')}${line('Support','Cases and answers')}${line('Finance','Payments only')}${line('Sensitive changes','A person approves','is-amber')}`,
  nodes:[{tag:'Sales',value:'Sales access',c:'#026dcc'},{tag:'Support',value:'Support access',c:'#14946b'},{tag:'Identity',value:'Caller verified',note:'Before personal details',c:'#6b5bd2'},{tag:'Retention',value:'Your policy',note:'Agreed storage',c:'#d08a17'}],from:SOURCES}),
 map({core:`${coreHead('In conversation','A familiar voice answers.','#14946b')}<p class="ex-say ex-say-in" lang="si">මට ලබන සතියට වෙලාවක් ගන්න පුළුවන්ද?</p><p class="ex-say ex-say-out">Of course. Let me check the connected schedule for next week.</p>`,
  nodes:[{tag:'Intent',value:'Booking request',c:'#026dcc'},{tag:'Language',value:'සිංහල → English',c:'#14946b'},{tag:'Schedule',value:'3 open times',note:'From your booking system',c:'#6b5bd2'},{tag:'Handover',value:'A person, if needed',note:'With the full summary',c:'#d08a17'}],from:SOURCES}),
 map({core:`${coreHead('After the call','The work moves forward.','#d08a17')}${line('Summary','Shared with Support')}${line('CRM follow-up','Created','is-green')}${line('ERP update','Awaiting confirmation','is-amber')}${line('Owner','Support team')}`,
  nodes:[{tag:'CRM',value:'Follow-up created',note:'Confirmed',c:'#14946b'},{tag:'ERP',value:'Update pending',note:'Visible to your team',c:'#d08a17'},{tag:'Team',value:'Assigned to Support',c:'#026dcc'},{tag:'Insight',value:'Call minutes, outcomes',note:'When telemetry is live',c:'#6b5bd2'}],from:SOURCES})
];

const chapters=[
 {tag:'01 / CONNECT',title:'From scattered systems<br>to one conversation.',copy:'Bring voice to the tools your people already use. Start with your customer records, approved knowledge, and existing phone numbers.',
  steps:[['You connect your systems','CRM and ERP APIs, private database gateways, knowledge uploads and telephony, scoped with your team.'],['ICORENIC links them','The agent recognises the caller and brings the right records into one view, only through the access you approve.'],['Your systems stay in charge','Each record keeps its owner. The agent reads and updates only what you agree.']],
  cards:[['wave','Customer records','Profile, history, and open requests.'],['code','Business systems','Orders, bookings, and service status.'],['book','Approved knowledge','The answers your team stands behind.'],['phone','Your phone lines','Existing numbers, IVR, and routing.']]},
 {tag:'02 / DEFINE',title:'Your knowledge.<br>Your boundaries.',copy:'Give each department a shared understanding of your services, with clear rules for who can see what and when a person should step in.',
  steps:[['Access by department','Sales, Support, and Finance each see what their role needs.'],['Verify before personal details','Agree the identity checks that come before any account information.'],['Sensitive changes go to people','Decide which actions always need an authorised team member.']],
  cards:[['shield','Department access','Role-based permissions.'],['check','Caller verification','Checks you define.'],['book','Retention policies','Recording and storage, agreed.'],['wave','Client-hosted options','Assessed for each implementation.']]},
 {tag:'03 / CONVERSE',title:'A familiar voice.<br>A useful conversation.',copy:'Welcome enquiries, understand intent, ask the right questions, and guide people towards a result. Keep your human team within reach.',
  steps:[['Sinhala, Tamil, and English','Plan single-language and mixed-language journeys around the way your customers speak.'],['Grounded in your systems','Answers come from approved knowledge and the records the caller is allowed to see.'],['A person, when it matters','Hand over with the summary and context, so nobody has to repeat themselves.']],
  list:[['Your agent identity','Voice, name, and tone'],['IVR and routing','Your existing flows'],['Human handover','With the full summary']]},
 {tag:'04 / FOLLOW THROUGH',title:'The call ends.<br>The work moves forward.',copy:'Connect the outcome to your CRM or ERP, so the next team sees the request, the conversation summary, and who owns the follow-up.',
  steps:[['Every outcome, recorded','Confirmed actions are kept apart from requests, failures, and pending updates.'],['The next team is ready','The summary and owner arrive where your people already work.'],['See what actually happened','Review call minutes, response times, credits, and outcomes once live telemetry is connected.']],
  list:[['Follow-up created','Confirmed'],['ERP update','Pending'],['Failed actions','Always visible']]}
];
const chapterBody=c=>`<div class="ex-steps">${c.steps.map(([t,d])=>`<div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>${c.cards?`<div class="ex-cards">${c.cards.map(([g,t,d])=>`<article>${uiIcon(g)}<h4>${t}</h4><p>${d}</p></article>`).join('')}</div>`:''}${c.list?`<ul class="ex-list">${c.list.map(([a,b])=>`<li><span>${a}</span><b>${b}</b></li>`).join('')}</ul>`:''}`;

// ---- Hero: a glass card that assembles the connected view on the sky. ----
const builder=`<div class="ex-builder" aria-label="Illustration: ICORENIC links four business systems into one call">
 <div class="ex-builder-head"><span class="ex-builder-mark" aria-hidden="true"></span><strong>ICORENIC connects the call</strong><span class="ex-builder-status"><i></i>Linking systems</span></div>
 <div class="ex-builder-grid">${[['wave','Customer','CRM · C-1182'],['code','Open order','ERP · SO-2207'],['book','Policy','Knowledge · KB-14'],['phone','Main line','Telephony · 011']].map(([g,a,b],i)=>`<div class="ex-chip" style="--i:${i}"><span>${uiIcon(g)}</span><div><strong>${a}</strong><small>${b}</small></div></div>`).join('')}</div>
 <div class="ex-builder-foot"><span>Incoming call</span><i aria-hidden="true"></i><strong>One connected conversation</strong></div>
</div>`;

const useCases=[
 {name:'Sales & enquiries',title:'Give interest somewhere to go.',copy:'Understand the need, qualify an enquiry using your rules, and send the context to the right sales team.',steps:['Capture the enquiry','Check approved product information','Create a CRM follow-up'],result:'A qualified next conversation',glyph:'phone'},
 {name:'Bookings',title:'Make the next appointment easier.',copy:'Check availability through an approved booking integration, collect the required details, and confirm only after the booking system accepts.',steps:['Understand the service request','Check a connected schedule','Confirm the accepted booking'],result:'A booking with a clear status',glyph:'calendar'},
 {name:'Customer support',title:'Help people get things sorted.',copy:'Use approved guidance and verified account context to resolve routine questions. Pass exceptions to a person with the full summary.',steps:['Understand the problem','Follow the approved support path','Resolve or hand over with context'],result:'An answer, or an owned follow-up',glyph:'book'},
 {name:'Information services',title:'A clearer answer for every caller.',copy:'Organize information across departments. Share the right requirements, opening hours, and next steps from approved sources.',steps:['Find the right department','Retrieve approved guidance','Explain the next step'],result:'Useful, traceable information',glyph:'shield'}
];
const exchanges=[
 ['I’d like to know which service is right for us.','Let’s understand what you need, then connect you with the right team.'],
 ['Could I book a visit for next week?','Let’s find a suitable service and check the connected schedule.'],
 ['Can you help me sort out a problem?','Tell me what happened. We’ll work through the next step together.'],
 ['What do I need before I visit?','Let’s find the right department and its approved requirements.']
];
const controls=[
 ['Access by department','Give people the workspace permissions their role needs.',[['Sales team','Sales access'],['Support team','Support access'],['Workspace owner','Full oversight']]],
 ['Your brand and knowledge','Your identity, service information, and approved answers.',[['Agent name and voice','Chosen by you'],['Service information','Approved by you'],['Answers','From your knowledge']]],
 ['Your integration strategy','Connect through agreed APIs and private access gateways.',[['CRM and ERP','Agreed APIs'],['Private data','Access gateway'],['Source of truth','Your systems']]],
 ['Your operating picture','Review conversations, follow-ups, usage, and service health.',[['Call summary','For every call'],['Outcome and next step','Recorded'],['Usage and service health','In one view']]]
];
const rollout=[
 ['Discover','Agree your users, call journeys, systems, and success measures.','Your success brief'],
 ['Configure','Prepare knowledge, agent behaviour, permissions, and integrations.','Your configured workspace'],
 ['Validate','Test language quality, business actions, latency, and handover with your team.','Your validated pilot'],
 ['Activate','Approve the pilot, enable agreed services, and review results.','Your launch plan']
];
const faqs=[
 ['Do we need to replace our CRM or ERP?','No. We scope connections to your existing business systems. The system that owns each record remains the source of truth.'],
 ['Can our data stay in our environment?','We assess private gateways and client-hosted deployment requirements with your team. Data access, storage, and retention must be agreed before activation.'],
 ['How do we get access?','Enterprise starts with a conversation, a scoped implementation, and a validated pilot. Your team is invited to its workspace once access is prepared.'],
 ['How are languages and usage confirmed?','Language capability is tested against your call journeys and selected providers. Credit allowances, usage rates, and capacity are agreed in your commercial scope.']
];
const caseCopy=i=>{const c=useCases[i];return `<h3>${c.title}</h3><p>${c.copy}</p><a class="ap-button" href="#contact/enterprise">Plan this workflow</a>`;};
const casePanel=i=>{const c=useCases[i];return `<div class="ex-call"><div class="ex-call-head"><span>${uiIcon(c.glyph)}</span><strong>${c.name}</strong><small>Example call</small></div><p class="ex-say ex-say-in"><small>Your customer</small>${exchanges[i][0]}</p><p class="ex-say ex-say-out"><small>Your voice agent</small>${exchanges[i][1]}</p><ol class="ex-call-steps">${c.steps.map(s=>`<li>${s}</li>`).join('')}</ol><div class="ex-call-result">${uiIcon('check')}<div><small>Intended outcome</small><strong>${c.result}</strong></div></div></div><p class="ex-call-note">Needs an approved integration and a confirmed response from your system.</p>`;};

export function enterpriseProduct(icon){return `<article class="ap-page ep-page ex-page"><div class="ps-journey">
<section class="ap-hero ps-hero" aria-labelledby="ep-title"><img class="ap-landscape ps-landscape" src="assets/editorial/enterprise-sky.webp" alt="" width="1920" height="1086" fetchpriority="high" data-still>
 <div class="ap-hero-inner ps-intro"><div class="ap-demo ps-demo">${builder}</div>
  <div class="ap-hero-copy ps-copy"><span class="ap-eyebrow">ICORENIC Enterprise</span><h1 id="ep-title">One connected<br>conversation.</h1><p>Voice agents shaped around your people, your knowledge, and the systems that keep your business moving.</p><div class="ap-actions"><a class="ap-button ap-button-light" href="#contact/enterprise">Talk to our team</a><button type="button" class="ex-down" data-ep-scroll="ep-story" aria-label="Explore Enterprise">↓</button></div></div></div>
 <div class="ap-story-art ps-art"><div class="ap-flow-scenes">${scenes.map((s,i)=>`<div class="ap-flow-scene" data-ep-scene="${i}" aria-hidden="${i!==0}">${s}</div>`).join('')}</div><div class="ap-story-progress" aria-hidden="true">${['Connect','Define','Converse','Follow through'].map(s=>`<span><i></i>${s}</span>`).join('')}</div></div>
</section>
<section class="ap-story ps-story" id="ep-story" aria-label="How Enterprise works"><div class="ap-story-copy">${chapters.map((c,i)=>`<section class="ap-chapter ps-chapter ex-chapter" data-ep-chapter="${i}"><div class="ap-mobile-scene" aria-hidden="true">${scenes[i]}</div><span class="ap-eyebrow">${c.tag}</span><h2>${c.title}</h2><p class="ex-lede">${c.copy}</p>${chapterBody(c)}</section>`).join('')}</div></section></div>
<section class="ex-cases" aria-labelledby="ex-cases-title"><div class="ex-wrap ex-cases-grid">
 <div class="ex-cases-side"><h2 id="ex-cases-title">What should your<br>next call achieve?</h2><p class="ex-sub">Start with a workflow your team knows well. Define the result, connect the right systems, and validate it together.</p>
  <div class="ex-case-tabs" role="tablist" aria-orientation="vertical" aria-label="Enterprise use cases">${useCases.map((c,i)=>`<button type="button" role="tab" data-ep-case="${i}" id="ep-case-${i}" aria-controls="ep-case-panel" aria-selected="${i===0}" tabindex="${i===0?0:-1}"><span>${c.name}</span>${uiIcon(c.glyph)}</button>`).join('')}</div>
  <div class="ex-case-copy" id="ep-case-copy">${caseCopy(0)}</div></div>
 <div class="ex-case-stage" id="ep-case-panel" role="tabpanel" aria-labelledby="ep-case-0">${casePanel(0)}</div>
</div></section>
<section class="ex-controls" aria-labelledby="ex-controls-title"><div class="ex-wrap"><div class="ex-head"><h2 id="ex-controls-title">A workspace that<br>feels like your business.</h2><p class="ex-sub">Agree the deployment and service boundaries with your technical and operations teams.</p></div>
 <div class="ex-ledger">${controls.map(([t,d,f])=>`<article><h3>${t}</h3><p>${d}</p><dl>${f.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></article>`).join('')}</div></div></section>
<section class="ex-path" aria-labelledby="ex-path-title"><div class="ex-wrap"><div class="ex-head"><h2 id="ex-path-title">Start focused.<br>Grow with confidence.</h2><a class="ap-button" href="#contact/enterprise">Prepare your requirements</a></div>
 <ol class="ex-timeline">${rollout.map(([t,d,g],i)=>`<li><span class="ex-step-n" aria-hidden="true">${i+1}</span><h3>${t}</h3><p>${d}</p><small>You get<b>${g}</b></small></li>`).join('')}</ol>
 <p class="ex-fine">Live calling, integrations, deployment options, and language capabilities depend on the services agreed and tested for your implementation.</p></div></section>
<section class="ex-faq" aria-labelledby="ex-faq-title"><div class="ex-wrap ex-faq-grid"><div><h2 id="ex-faq-title">Before we begin.</h2><p class="ex-sub">The practical details, before your next chapter.</p><a class="ex-link" href="#contact/enterprise">Talk it through with us</a></div>
 <div class="ex-faq-list">${faqs.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div></section>
<section class="ap-final ex-final"><div><h2>Tell us which conversation<br>your team wants to improve.</h2><div class="ap-actions"><a class="ap-button ap-button-light" href="#contact/enterprise">Let’s plan your Enterprise</a><a href="#contact/enterprise">Prepare your brief</a></div></div><p>Custom scope. A shared plan. Your organization at the centre.</p></section></article>${siteFooter(icon)}`;}

export function bindEnterpriseProduct(root){
 const controller=new AbortController(),{signal}=controller,reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const cases=[...root.querySelectorAll('[data-ep-case]')];
 function setCase(i){cases.forEach((b,j)=>{b.setAttribute('aria-selected',String(j===i));b.tabIndex=j===i?0:-1;});const panel=root.querySelector('#ep-case-panel');panel.innerHTML=casePanel(i);root.querySelector('#ep-case-copy').innerHTML=caseCopy(i);panel.setAttribute('aria-labelledby',cases[i].id);}
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-ep-case'))setCase(Number(b.dataset.epCase));if(b.dataset.epScroll)root.querySelector('#'+b.dataset.epScroll)?.scrollIntoView({behavior:reduce.matches?'instant':'smooth'});},{signal});
 cases[0]?.parentElement.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const current=cases.indexOf(document.activeElement);const next=e.key==='Home'?0:e.key==='End'?cases.length-1:(current+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+cases.length)%cases.length;setCase(next);cases[next].focus();},{signal});
 const stop=bindProductScroll(root,{chapters:[...root.querySelectorAll('[data-ep-chapter]')],layers:[...root.querySelectorAll('[data-ep-scene]')],markers:[...root.querySelectorAll('.ap-story-progress i')]});
 return()=>{stop();controller.abort();};
}

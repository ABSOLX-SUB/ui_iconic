import {bindProductScroll} from './product-scroll.js';
import {siteFooter} from './site-chrome.js';
import {uiIcon} from './ui-icons.js';

// Agent Space shares Enterprise's visual family (.ex-*): an illustrated sky, glass cards,
// a grey story column. Its own pieces (.agp-*) show one agent, Nethmi, at work.
const landscape='assets/editorial/agent-sky.webp';
const link=(text,href,light=false)=>`<a class="ap-button${light?' ap-button-light':''}" href="#${href}">${text}</a>`;
const row=(a,b,state='')=>`<div class="ex-row"><span>${a}</span><b class="${state}">${b}</b></div>`;
const agentRow=(initial,name,sub,pill,dark=false)=>`<div class="agp-row"><span class="agp-avatar${dark?' agp-avatar-dark':''}">${initial}</span><strong>${name}<small>${sub}</small></strong>${pill?`<span class="agp-pill">${pill}</span>`:''}</div>`;
const itemRow=(glyph,title,meta)=>`<div class="agp-row"><span class="agp-ico">${uiIcon(glyph)}</span><strong>${title}</strong><em>${meta}</em></div>`;
const profile=`<div class="agp-profile"><img src="assets/editorial/dinithi-profile-higgsfield.webp" alt="" width="40" height="40"><div><strong>Dinithi Perera</strong><small>Website enquiry</small></div></div>`;

// Hero: the agent works through one enquiry, step by step.
const runSteps=[
 ['Hears the question',`${profile}${row('Interested in','Living room collection')}${row('Language','Sinhala')}${row('Request','See the fabrics first')}`],
 ['Checks your showroom guide',`<span class="ex-tag" style="--c:#14946b"><i></i>Approved showroom guide</span>${row('Fabric samples','At the showroom')}${row('Collection','Living room')}${row('Visits','By request')}`],
 ['Asks for a day',`<p class="ex-say ex-say-out"><small>Nethmi</small>You can compare the fabric samples at the showroom. Which day would suit you?</p><p class="ex-say ex-say-in"><small>Dinithi</small>Saturday afternoon, if possible.</p>`],
 ['Hands over to Kasun',`${row('Visit preference','Saturday afternoon')}${row('Follow-up owner','Kasun Fernando')}${row('Status','Awaiting confirmation','is-amber')}<span class="ex-core-foot">Visit requested. Your team confirms the time.</span>`]
];
const runBody=i=>`<div class="agp-run-inner">${runSteps[i][1]}</div>`;

// Sticky story art: Nethmi's setup as a stack of glass rows.
const scenes=[
 `${agentRow('N','Nethmi','Showroom agent','Draft')}${itemRow('check','Purpose','Prepare showroom visits')}${itemRow('book','Product knowledge','Living room collection')}${itemRow('calendar','Business information','Hours and location')}${itemRow('mic','Conversation style','Warm, clear, helpful')}`,
 `${agentRow('N','Nethmi','In conversation with Dinithi','Preview')}<div class="agp-card"><p class="ex-say ex-say-in"><small>Dinithi</small>Can I see the fabrics before choosing?</p><p class="ex-say ex-say-out"><small>Nethmi</small>You can compare the fabric samples at the showroom. Which day would suit you?</p></div>${itemRow('book','Answer from','Approved showroom guide')}`,
 `${agentRow('N','Nethmi','What it may do','Your rules')}<div class="agp-card">${row('Answer product questions','On its own','is-green')}${row('Collect a visit preference','Prepares a request','is-blue')}${row('Confirm an appointment','Team review','is-amber')}</div><div class="agp-card agp-quote">“I’ll share your preferred time with our team so they can confirm it with you.”</div>`,
 `${agentRow('K','Kasun Fernando','Showroom follow-up','Next',true)}<div class="agp-card">${row('Customer','Dinithi Perera')}${row('Preference','Saturday afternoon')}${row('Interest','Sofa fabric options')}${row('Status','Awaiting confirmation','is-amber')}</div>${itemRow('phone','Next action','Confirm a time with Dinithi')}`
];
const chapters=[
 {tag:'Your knowledge',title:'Tell it what a<br>helpful call looks like.',copy:'A good conversation starts before the first hello. Give your agent a purpose, the right information, and a clear idea of what comes next.',
  steps:[['Give it a purpose','Say what the agent is for and what a good outcome looks like.'],['Add what your team approves','Product details, service information, opening hours, and answers to everyday questions.'],['Set the tone','Choose how it greets people and how it sounds.']],
  cards:[['book','Product sheets','What you sell, in your words.'],['calendar','Business documents','Hours, locations, and policies.'],['mic','Conversation guidance','Greeting, tone, and questions to ask.'],['check','Approved answers','The replies your team stands behind.']]},
 {tag:'The conversation',title:'Familiar words.<br>Thoughtful answers.',copy:'Start with the customer’s question. Ask for the details that matter, explain the next step, and make space for a natural response.',
  steps:[['Start with the question','Listen first, then ask only for what the next step needs.'],['Made for the way we speak','Plan conversations in Sinhala, Tamil, and English, around your customers.'],['Test before you connect','Try the experience in a scripted preview before connecting a live service.']],
  list:[['Sinhala','සිංහල'],['Tamil','தமிழ்'],['English','English']]},
 {tag:'Your boundaries',title:'Your rules.<br>Your team’s judgment.',copy:'Decide what your agent can answer, what it should prepare, and when a person needs to step in. A helpful agent knows the limits of its role.',
  steps:[['What it answers','Everyday questions, from approved information only.'],['What it prepares','Requests your team will confirm, like a visit or a change.'],['When a person steps in','For appointments, changes, and exceptions, define a review step.']],
  list:[['Answer product questions','On its own'],['Collect a visit preference','Prepares a request'],['Confirm an appointment','Team review']]},
 {tag:'The next step',title:'The conversation ends.<br>The context stays.',copy:'A name. A preference. A question that needs an answer. Bring the important details together so your team can pick up where the customer left off.',
  steps:[['One clear next step','Every call ends with what happens next and who owns it.'],['The context travels with it','Your team sees the request and the conversation behind it.'],['Plan the connection','Link your live voice service to the information your team works with.']],
  cards:[['wave','Call summaries','What was asked and agreed.'],['check','Tickets and leads','Requests ready for your team.'],['phone','Follow-up owners','A named person for each one.'],['book','Call records','Saved conversations to review.']]}
];
const chapterBody=c=>`<div class="ex-steps">${c.steps.map(([t,d])=>`<div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>${c.cards?`<div class="ex-cards">${c.cards.map(([g,t,d])=>`<article>${uiIcon(g)}<h4>${t}</h4><p>${d}</p></article>`).join('')}</div>`:''}${c.list?`<ul class="ex-list">${c.list.map(([a,b])=>`<li><span>${a}</span><b>${b}</b></li>`).join('')}</ul>`:''}`;

// One workspace: what you can open today.
const workspace=[
 ['Build','Give your agent a purpose.','Start with a template or configure an agent from scratch. Bring its instructions, languages, and approved business knowledge together.',[['Agent builder','Purpose, greeting and instructions','agents'],['Knowledge base','Business documents and answers','knowledge'],['Test conversation','Check the greeting and language flow','agent-call']]],
 ['Connect','Prepare every connection.','Plan the calling service and business tools your agent needs. Live calls and business actions need configured providers and verified connections.',[['Calling connections','Phone service and integration setup','integrations'],['Campaigns','Prepare outbound calling plans','campaigns'],['MCP connections','Approved tools and business actions','api-mcp']]],
 ['Review','Make the next conversation better.','Review saved conversations and the context they capture. Saved test conversations are labelled separately from live customer activity.',[['Call history','Review saved test conversations','analytics'],['Knowledge test','Check the information behind answers','knowledge-test'],['Workspace overview','See your agents and local activity','agent-home']]]
];
const cases=[
 {name:'Customer support',glyph:'book',agent:'Nethmi',title:'Start with a helpful answer.',copy:'Welcome everyday questions, use approved support information, and prepare the details for a person when a request needs a closer look.',customer:'My delivery hasn’t arrived. Can you help?',reply:'Of course. Could you share your order number so we can prepare an update request?',outcome:'Support request prepared',next:'Check the delivery with the support team'},
 {name:'Order confirmation',glyph:'check',agent:'Kasun',title:'Get the little details right.',copy:'Plan a focused conversation around an existing order: confirm what the customer requested, check address details, and capture changes for your team.',customer:'Can you ask the driver to call before arriving?',reply:'I can add that to the delivery request for your team to review.',outcome:'Delivery preference captured',next:'Team reviews the delivery note'},
 {name:'Sales enquiries',glyph:'phone',agent:'Dinuka',title:'Turn interest into a next step.',copy:'Understand what someone is looking for, answer from your product information, and pass a useful enquiry to the right person.',customer:'I’d like to compare the options in person.',reply:'Which day would suit you for a showroom visit? I can share your preference with our team.',outcome:'Visit preference captured',next:'Sales team confirms a suitable time'},
 {name:'Payment reminders',glyph:'calendar',agent:'Tharushi',title:'Keep the conversation considerate.',copy:'Design polite reminders around verified account information, with an easy route to a person for questions or a disputed balance.',customer:'I have a question about this invoice.',reply:'I’ll note your question for the accounts team. They can check the details with you.',outcome:'Account question noted',next:'Accounts team reviews the enquiry'}
];
const caseCopy=i=>{const c=cases[i];return `<h3>${c.title}</h3><p>${c.copy}</p>${link('Explore the browser demo','call-demo')}`;};
const casePanel=i=>{const c=cases[i];return `<div class="ex-call"><div class="ex-call-head"><span>${uiIcon(c.glyph)}</span><strong>${c.agent}, ICORENIC agent</strong><small>Example call</small></div><p class="ex-say ex-say-in"><small>Customer</small>${c.customer}</p><p class="ex-say ex-say-out"><small>${c.agent}</small>${c.reply}</p><div class="ex-call-result agp-result">${uiIcon('check')}<div><small>${c.next}</small><strong>${c.outcome}</strong></div></div></div><p class="ex-call-note">Illustrative dialogue with a fictional customer.</p>`;};
const launch=[
 ['Prepare the knowledge','Give your agent a clear, focused brief.','A draft agent'],
 ['Try the conversation','Listen for clarity, tone, and useful questions.','A tested preview'],
 ['Plan your launch','Agree on the service, limits, and team handoffs.','A launch plan']
];
const faqs=[
 ['What is Agent Space?','Agent Space is the workspace for building and managing your own agents. Configure a draft, add knowledge, and run a scripted conversation preview. Live voice, telephony, and generated answers need configured providers before activation.'],
 ['How is it different from Enterprise?','Agent Space gives your team the tools to configure agents. Enterprise is a scoped implementation with the ICORENIC team, including an organization workspace, access arrangements, and business integrations. API is for developers adding voice to their own products.'],
 ['Which languages can I plan for?','ICORENIC Agent Space is being shaped around Sinhala, Tamil, and English. Actual voice and language availability depends on your connected voice service and the scope agreed for your business.'],
 ['How does the agent use my business information?','Start with product sheets, service details, and approved answers. The workspace includes knowledge preparation tools; a production agent needs the knowledge and engine integration configured and tested.'],
 ['Can a person take over?','Human review and follow-up should be part of your conversation design. Live call transfers, phone lines, and routing depend on the deployed call-center setup and are not provided by this page.'],
 ['How do plans work?','Explore the call-center plans, then share your expected call volume, languages, and use cases. Your live service, connections, and limits are agreed before launch.']
];

export function agentPage(icon){return `<article class="ap-page ex-page agp-page"><div class="ps-journey">
 <section class="ap-hero ps-hero" aria-labelledby="ap-title"><img class="ap-landscape ps-landscape" src="${landscape}" alt="" width="1920" height="1086" fetchpriority="high" data-still><div class="ap-hero-inner ps-intro">
  <div class="ap-demo ps-demo"><div class="agp-run" role="img" aria-label="Illustration: the agent Nethmi hears a question, checks the showroom guide, asks for a day, and hands over to Kasun"><div class="agp-row">${`<span class="agp-avatar">N</span><strong>Nethmi<small>Showroom agent</small></strong><span class="agp-pill"><b data-agp-step-n>1</b><span data-agp-step-label>${runSteps[0][0]}</span></span>`}</div><div class="agp-card agp-run-body" data-agp-run-body>${runBody(0)}</div><p class="agp-note">Illustrative journey with a fictional customer and business.</p></div></div>
  <div class="ap-hero-copy ps-copy"><span class="ap-eyebrow">ICORENIC Agent Space</span><h1 id="ap-title">Your agents.<br>Your ideas.<br>Your space.</h1><p>Build and manage your own voice agents. Give them a purpose, connect your knowledge, and shape every conversation.</p><div class="ap-actions">${link('Open Agent Space','agents',true)}<button type="button" class="ex-down" data-ap-scroll="ap-story" aria-label="Explore Agent Space">↓</button></div></div>
 </div><div class="ap-story-art ps-art"><div class="ap-flow-scenes">${scenes.map((s,i)=>`<div class="ap-flow-scene agp-stack" data-ap-scene="${i}" aria-hidden="${i!==0}">${s}</div>`).join('')}</div><div class="ap-story-progress" aria-hidden="true">${chapters.map(c=>`<span><i></i>${c.tag}</span>`).join('')}</div></div></section>

 <section class="ap-story ps-story" id="ap-story" aria-label="How ICORENIC Agent Space works"><div class="ap-story-copy">${chapters.map((c,i)=>`<section class="ap-chapter ps-chapter ex-chapter" data-ap-chapter="${i}"><div class="ap-mobile-scene agp-stack" aria-hidden="true">${scenes[i]}</div><span class="ap-eyebrow">${c.tag}</span><h2>${c.title}</h2><p class="ex-lede">${c.copy}</p>${chapterBody(c)}</section>`).join('')}</div></section>
 </div>
 <section class="ex-controls" id="agent-space-tour" aria-labelledby="agp-space-title"><div class="ex-wrap"><div class="ex-head"><h2 id="agp-space-title">One workspace.<br>From idea to better calls.</h2><p class="ex-sub">A place for your agents, their knowledge, and the connections behind each conversation.</p></div>
  <div class="ex-ledger agp-ledger">${workspace.map(([name,title,copy,tools])=>`<article><h3><small>${name}</small>${title}</h3><p>${copy}</p><ul class="agp-links">${tools.map(([t,d,r])=>`<li><a href="#${r}"><span>${t}<small>${d}</small></span>${uiIcon('check')}</a></li>`).join('')}</ul></article>`).join('')}</div>
  <p class="ex-fine">Building voice into your application? <a class="agp-inline" href="#product/api">Explore ICORENIC API</a>. Want a workspace configured with our team? <a class="agp-inline" href="#product/enterprise">Explore Enterprise</a>.</p></div></section>
 <section class="ex-cases" id="ap-use-cases" aria-labelledby="agp-cases-title"><div class="ex-wrap ex-cases-grid">
  <div class="ex-cases-side"><h2 id="agp-cases-title">Start with one call.<br>Make it a better one.</h2><p class="ex-sub">Choose a familiar customer moment and explore how your agent could help.</p>
   <div class="ex-case-tabs" role="tablist" aria-orientation="vertical" aria-label="Call agent use cases">${cases.map((c,i)=>`<button type="button" role="tab" id="ap-case-${i}" data-ap-case="${i}" aria-selected="${i===0}" aria-controls="ap-case-panel" tabindex="${i===0?0:-1}"><span>${c.name}</span>${uiIcon(c.glyph)}</button>`).join('')}</div>
   <div class="ex-case-copy" id="ap-case-copy">${caseCopy(0)}</div></div>
  <div class="ex-case-stage" id="ap-case-panel" role="tabpanel" aria-labelledby="ap-case-0">${casePanel(0)}</div>
 </div></section>
 <section class="ex-path" aria-labelledby="agp-path-title"><div class="ex-wrap"><div class="ex-head"><h2 id="agp-path-title">A more prepared team.<br>A more personal experience.</h2>${link('Plan your call agent','contact')}</div>
  <ol class="ex-timeline agp-timeline">${launch.map(([t,d,g],i)=>`<li><span class="ex-step-n" aria-hidden="true">${i+1}</span><h3>${t}</h3><p>${d}</p><small>You get<b>${g}</b></small></li>`).join('')}</ol>
  <p class="ex-fine">Start small. Agree on the questions your agent should handle, test the conversation, review the outcomes, and shape the next version with your team.</p></div></section>
 <section class="ex-faq" aria-labelledby="agp-faq-title"><div class="ex-wrap ex-faq-grid"><div><h2 id="agp-faq-title">Before the<br>first hello.</h2><p class="ex-sub">Good questions, clear answers.</p><a class="ex-link" href="#contact">Talk it through with us</a></div>
  <div class="ex-faq-list">${faqs.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div></section>
 <section class="ap-final ex-final"><div><h2>What could a better<br>hello do for you?</h2><div class="ap-actions">${link('Open Agent Space','agents',true)}<a href="#call-center">Explore call-center plans</a></div></div><p>Sinhala, Tamil, and English.</p></section>
 </article>${siteFooter(icon)}`;}

export function bindAgentPage(root){
 if(!root)return()=>{};
 const controller=new AbortController(),{signal}=controller,reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const caseTabs=[...root.querySelectorAll('[data-ap-case]')],run=root.querySelector('.agp-run');
 const stepN=root.querySelector('[data-agp-step-n]'),stepLabel=root.querySelector('[data-agp-step-label]'),runBodyEl=root.querySelector('[data-agp-run-body]');
 let selectedCase=0,step=0,timer=0,onScreen=false;
 const setStep=i=>{step=i;stepN.textContent=String(i+1);stepLabel.textContent=runSteps[i][0];runBodyEl.innerHTML=runBody(i);};
 // The hero agent advances by itself while it is on screen; with reduced motion it rests on the outcome.
 const sync=()=>{const play=onScreen&&!document.hidden&&!reduced.matches;if(play&&!timer)timer=setInterval(()=>setStep((step+1)%runSteps.length),2800);if(!play&&timer){clearInterval(timer);timer=0;}if(reduced.matches&&step!==runSteps.length-1)setStep(runSteps.length-1);};
 const observer=new IntersectionObserver(entries=>{onScreen=entries[0].isIntersecting;sync();},{threshold:.3});observer.observe(run);
 reduced.addEventListener('change',sync,{signal});document.addEventListener('visibilitychange',sync,{signal});
 const setCase=i=>{selectedCase=i;caseTabs.forEach((b,n)=>{b.setAttribute('aria-selected',String(n===i));b.tabIndex=n===i?0:-1;});const panel=root.querySelector('#ap-case-panel');panel.setAttribute('aria-labelledby',`ap-case-${i}`);panel.innerHTML=casePanel(i);root.querySelector('#ap-case-copy').innerHTML=caseCopy(i);};
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-ap-case'))setCase(Number(b.dataset.apCase));if(b.hasAttribute('data-ap-scroll'))root.querySelector(`#${b.dataset.apScroll}`)?.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});},{signal});
 root.querySelector('.ex-case-tabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const i=e.key==='Home'?0:e.key==='End'?caseTabs.length-1:(selectedCase+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+caseTabs.length)%caseTabs.length;setCase(i);caseTabs[i].focus();},{signal});
 const stopScroll=bindProductScroll(root,{chapters:[...root.querySelectorAll('[data-ap-chapter]')],layers:[...root.querySelectorAll('[data-ap-scene]')],markers:[...root.querySelectorAll('.ap-story-progress i')]});
 return()=>{if(timer)clearInterval(timer);stopScroll();observer.disconnect();controller.abort();};
}

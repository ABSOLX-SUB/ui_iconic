import {solutionCatalog,solutionGroups,getSolution} from './solutions-data.js';
import {siteFooter} from './site-chrome.js';
import {uiIcon} from './ui-icons.js';
import {escapeHTML as esc} from '../../core.js';
import {supportPage,bindSupportPage} from './support-page.js';
import {bindSolutionScroll} from './solution-scroll.js';

const pill=(text,route,light=false)=>`<a class="sl-button${light?' sl-button-light':''}" href="#${route}">${text}</a>`;
const card=s=>`<a class="sl-card" href="#solution/${s.id}" data-sl-group="${s.group}"><div class="sl-card-image"><img src="${s.image}" alt="${s.alt}" width="1200" height="675" loading="lazy"><span>${s.group==='Industries'?'Industry':s.group==='Teams'?'For your team':'Use case'}</span></div><div class="sl-card-copy"><h3>${s.name}</h3><p>${s.tag}</p><span class="sl-card-link">Explore ${s.short.toLowerCase()}</span></div></a>`;
const commonFaq=[
 ['Which languages can we plan for?','ICORENIC Agent is designed around Sinhala, Tamil, and English conversations. Confirm voice and language availability for your setup with the team.'],
 ['Can this connect to our existing systems?','Start by mapping the information, permissions, and actions your workflow needs. CRM, booking, telephony, and other production connections need a configured backend and implementation review.'],
 ['How do we get started?','Choose one focused use case, prepare approved information, and agree on when a person should take over. Explore the browser demo, then contact us to discuss the implementation.']
];
export function solutionsPage(){const groupCount=g=>solutionCatalog.filter(s=>s.group===g).length;const photo='assets/editorial/solution-finance.webp';return `<article class="sl-page sl-overview ex-page slx-page" data-sl-title="Solutions">
 <section class="slx-hero" aria-labelledby="slx-title"><img src="${photo}" alt="" width="1600" height="900" fetchpriority="high">
  <div class="slx-brief"><div class="agp-run" role="img" aria-label="Illustration: solutions grouped by industry, use case and team"><div class="agp-row"><span class="agp-avatar">N</span><strong>Nethmi<small>ICORENIC agent</small></strong><span class="agp-pill">${solutionCatalog.length} starting points</span></div><div class="agp-card">${solutionGroups.map(g=>row(g,`${groupCount(g)} solutions`)).join('')}${row('Languages','Sinhala, Tamil, English')}<span class="ex-core-foot">Approved knowledge, with your people in the loop.</span></div><p class="agp-note">Illustrative workflows, not live integrations.</p></div></div>
  <div class="slx-hero-copy"><h1 id="slx-title">Your world.<br>A more human<br>conversation.</h1><p>From a first enquiry to a lasting connection. Find the voice experience for your industry, your team, and the people you serve.</p><div class="slx-actions"><button class="sl-button sl-button-light" type="button" data-sl-scroll="sl-directory">Find your solution</button><a class="slx-light-link" href="#contact">Talk to our team</a></div></div></section>
 <section class="slx-directory" id="sl-directory" aria-labelledby="slx-directory-title"><div class="ex-wrap"><div class="ex-head"><h2 id="slx-directory-title">Every industry.<br>Its own conversation.</h2><p class="ex-sub">Choose a starting point. Explore practical workflows and see how ICORENIC could fit the way your team works.</p></div>
  <div class="slx-filterbar"><div class="slx-filter" role="group" aria-label="Filter solutions">${['All solutions',...solutionGroups].map((n,i)=>`<button type="button" data-sl-filter="${i===0?'all':n}" aria-pressed="${i===0}">${n}</button>`).join('')}</div><span data-sl-count role="status">${solutionCatalog.length} solutions</span></div>
  <div class="slx-grid">${solutionCatalog.map(card).join('')}</div></div></section>
 <section class="ex-controls" aria-labelledby="slx-platform-title"><div class="ex-wrap"><div class="ex-head"><h2 id="slx-platform-title">A voice for the work<br>you do every day.</h2><p class="ex-sub">Build call agents, plan customer conversations, and connect your business tools.</p></div>${platformLedger()}</div></section>
 <section class="ex-path" aria-labelledby="slx-path-title"><div class="ex-wrap"><div class="ex-head"><h2 id="slx-path-title">Start with one<br>good conversation.</h2><p class="ex-sub">Whichever solution you choose, the first steps are the same.</p></div>${approachTimeline()}</div></section>
 ${faqSection(commonFaq)}
 <section class="slx-final" style="background-image:url('${photo}')"><div><h2>What could a better<br>conversation do for you?</h2><div class="slx-actions">${pill('Let’s talk about your business','contact',true)}<a class="slx-light-link" href="#product/agents">Meet ICORENIC Agent Space</a></div></div><p>Sinhala, Tamil, and English.</p></section>
 </article>${siteFooter()}`;}
// Solution detail pages share the product pages' family (.ex-*, .agp-* glass rows); each keeps
// its own photograph instead of the illustrated sky. Page-specific pieces are .slx-*.
const row=(a,b)=>`<div class="ex-row"><span>${a}</span><b>${b}</b></div>`;
const workflowItems=t=>t.items.map(([title,copy])=>`<div><h3>${title}</h3><p>${copy}</p></div>`).join('');
const workflowIntro=t=>`<p>${t.intro}</p><a class="ex-link" href="#call-demo">Try the agent demo</a>`;
const conversation=(s,t)=>`<div class="ex-call"><div class="ex-call-head"><span>${uiIcon('phone')}</span><strong>Nethmi, ICORENIC agent</strong><small>${t.name}</small></div><p class="ex-say ex-say-in"><small>Customer</small>${t.customer}</p><p class="ex-say ex-say-out"><small>Nethmi</small>${t.reply}</p><div class="ex-call-result agp-result">${uiIcon('check')}<div><small>Next step</small><strong>${t.outcome}</strong></div></div></div><p class="ex-call-note">Illustrative dialogue with fictional names. Live actions need a connected service.</p>`;
const approach=[
 ['Shape the conversation','Choose a focused customer moment. Agree on the questions, the information to use, and the outcome your team wants to prepare.','A focused script'],
 ['Keep your team in the loop','Decide where a person needs to take over. Prepare the question, the context, and the customer’s preference so the next conversation continues naturally.','A clear handover'],
 ['Review before you connect','Test the script, language, handoffs, and system requirements. Agree on data handling and responsibilities before enabling a production service.','A reviewed plan']
];
const platform=[
 ['Agent Space','A helpful next step for every enquiry.','Plan customer conversations with your knowledge and your team.',[['Explore Agent Space','Build and manage your agents','product/agents'],['Browser demo','Hear an example call','call-demo']]],
 ['API','Your product, with a voice.','Explore speech, transcription, and voice-session contracts.',[['Explore the API','For developers','product/api'],['Quick start','Your first request','quickstart']]],
 ['Enterprise','A workspace set up with our team.','Scope the implementation, access, and business connections together.',[['Explore Enterprise','For larger organisations','product/enterprise'],['Contact sales','Talk about your business','contact']]]
];

const platformLedger=()=>`<div class="ex-ledger agp-ledger">${platform.map(([name,title,copy,tools])=>`<article><h3><small>${name}</small>${title}</h3><p>${copy}</p><ul class="agp-links">${tools.map(([t,d,r])=>`<li><a href="#${r}"><span>${t}<small>${d}</small></span></a></li>`).join('')}</ul></article>`).join('')}</div>`;
const approachTimeline=()=>`<ol class="ex-timeline agp-timeline">${approach.map(([t,d,g],i)=>`<li><span class="ex-step-n" aria-hidden="true">${i+1}</span><h3>${t}</h3><p>${d}</p><small>You get<b>${g}</b></small></li>`).join('')}</ol>`;
const faqSection=items=>`<section class="ex-faq" id="sl-faq" aria-labelledby="slx-faq-title"><div class="ex-wrap ex-faq-grid"><div><h2 id="slx-faq-title">Your questions,<br>answered.</h2><p class="ex-sub">A little more clarity before you start.</p><a class="ex-link" href="#contact">Talk to our team</a></div><div class="ex-faq-list">${items.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div></section>`;

export function solutionPage(id){
 if(id==='support')return supportPage();
 const s=getSolution(id);if(!s)return solutionsPage();
 const related=solutionCatalog.filter(x=>x.id!==id&&x.group===s.group).slice(0,3);
 return `<article class="sl-page sl-detail ex-page slx-page" data-sl-id="${s.id}" data-sl-title="${esc(s.name)}">
 <section class="slx-hero" aria-labelledby="slx-title"><img src="${s.image}" alt="${s.alt}" width="1600" height="900" fetchpriority="high">
  <div class="slx-brief"><div class="agp-run" role="img" aria-label="Illustration: an agent brief for ${esc(s.name.toLowerCase())}, listing ${s.tabs.map(t=>esc(t.name)).join(', ')}"><div class="agp-row"><span class="agp-avatar">N</span><strong>Nethmi<small>${s.short} agent</small></strong><span class="agp-pill">${s.status||'Example brief'}</span></div><div class="agp-card">${s.tabs.map(t=>row(t.name,t.items[0][0])).join('')}${row('Languages','Sinhala, Tamil, English')}<span class="ex-core-foot">A person steps in where your team decides.</span></div><p class="agp-note">Illustrative brief. Nothing here is a live integration.</p></div></div>
  <div class="slx-hero-copy"><a class="slx-back" href="#solutions">All solutions</a><h1 id="slx-title">ICORENIC for<br>${s.short}</h1><p>${s.description}</p><div class="slx-actions">${pill('Contact sales','contact',true)}<button type="button" class="ex-down" data-sl-scroll="slx-workflows" aria-label="Explore ${esc(s.name.toLowerCase())} workflows">↓</button></div></div></section>
 <section class="slx-benefits" aria-labelledby="slx-benefits-title"><div class="ex-wrap"><div class="ex-head"><h2 id="slx-benefits-title">${s.headline}</h2><p class="ex-sub">${s.tag}</p></div>
  <div class="slx-three">${s.benefits.map(([h,p])=>`<div><h3>${h}</h3><p>${p}</p></div>`).join('')}</div>
  <p class="ex-fine">Planned around Sinhala, Tamil, and English, your customers, and your way of working. <a class="agp-inline" href="#contact">Discuss your workflow</a>.</p></div></section>
 <section class="ex-cases" id="slx-workflows" aria-labelledby="slx-cases-title"><div class="ex-wrap"><div class="ex-cases-grid">
  <div class="ex-cases-side"><h2 id="slx-cases-title">The right conversation.<br>At the right moment.</h2><p class="ex-sub">Choose a workflow to see how the conversation changes.</p>
   <div class="ex-case-tabs" role="tablist" aria-orientation="vertical" aria-label="${esc(s.name)} workflows">${s.tabs.map((t,i)=>`<button type="button" role="tab" id="sl-tab-${i}" data-sl-tab="${i}" aria-selected="${i===0}" aria-controls="sl-use-panel" tabindex="${i===0?0:-1}"><span>${t.name}</span></button>`).join('')}</div>
   <div class="ex-case-copy" data-sl-intro>${workflowIntro(s.tabs[0])}</div></div>
  <div class="ex-case-stage slx-stage" id="sl-use-panel" role="tabpanel" aria-labelledby="sl-tab-0" data-sl-conversation style="background-image:url('${s.image}')">${conversation(s,s.tabs[0])}</div>
 </div><div class="slx-items" data-sl-items>${workflowItems(s.tabs[0])}</div></div></section>
 <section class="ex-controls" aria-labelledby="slx-platform-title"><div class="ex-wrap"><div class="ex-head"><h2 id="slx-platform-title">One platform.<br>More ways to connect.</h2><p class="ex-sub">The tools behind the experience, for the way your team wants to work.</p></div>
  ${platformLedger()}</div></section>
 <section class="ex-path" aria-labelledby="slx-path-title"><div class="ex-wrap"><div class="ex-head"><h2 id="slx-path-title">Start with one<br>good conversation.</h2><p class="ex-sub">A useful experience begins with a clear purpose, the right information, and people who know what happens next.</p></div>
  ${approachTimeline()}</div></section>
 ${faqSection([[s.question,s.answer],...commonFaq])}
 <section class="slx-related" aria-labelledby="slx-related-title"><div class="ex-wrap"><div class="ex-head"><h2 id="slx-related-title">More ways to<br>use ICORENIC.</h2><a class="ex-link" href="#solutions">Explore all solutions</a></div><div class="sl-related-grid">${related.map(card).join('')}</div></div></section>
 <section class="slx-final" style="background-image:url('${s.image}')"><div><h2>What could a better<br>conversation do for you?</h2><div class="slx-actions">${pill('Let’s talk about your business','contact',true)}<a class="slx-light-link" href="#product/agents">Meet ICORENIC Agent Space</a></div></div><p>Sinhala, Tamil, and English.</p></section>
 </article>${siteFooter()}`;
}

export function bindSolutionsPage(root){
 if(!root)return()=>{};
 if(root.classList.contains('slx-support')){const stopSupport=bindSupportPage(root),stopMotion=bindSolutionScroll(root);return()=>{stopSupport();stopMotion();};}
 const controller=new AbortController(),{signal}=controller;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const s=getSolution(root.dataset.slId),tabs=[...root.querySelectorAll('[data-sl-tab]')];
 const stopMotion=bindSolutionScroll(root);
 let current=0;
 const select=index=>{current=index;const t=s.tabs[index];tabs.forEach((b,i)=>{b.setAttribute('aria-selected',String(i===index));b.tabIndex=i===index?0:-1;});const panel=root.querySelector('#sl-use-panel');panel.innerHTML=conversation(s,t);panel.setAttribute('aria-labelledby',`sl-tab-${index}`);root.querySelector('[data-sl-intro]').innerHTML=workflowIntro(t);root.querySelector('[data-sl-items]').innerHTML=workflowItems(t);};
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-sl-scroll'))root.querySelector(`#${b.dataset.slScroll}`)?.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
  if(b.hasAttribute('data-sl-tab'))select(Number(b.dataset.slTab));
  if(b.hasAttribute('data-sl-filter')){const value=b.dataset.slFilter;root.querySelectorAll('[data-sl-filter]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));let count=0;root.querySelectorAll('[data-sl-group]').forEach(c=>{c.hidden=value!=='all'&&c.dataset.slGroup!==value;c.classList.remove('slx-rv','is-in');if(!c.hidden)count++;});root.querySelector('[data-sl-count]').textContent=`${count} solutions`;}
 },{signal});
 root.querySelector('[role=tablist]')?.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const index=e.key==='Home'?0:e.key==='End'?tabs.length-1:(current+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+tabs.length)%tabs.length;select(index);tabs[index].focus();},{signal});
 return()=>{stopMotion();controller.abort();};
}

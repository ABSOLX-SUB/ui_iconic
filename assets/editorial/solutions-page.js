import {solutionCatalog,solutionGroups,getSolution} from './solutions-data.js';
import {siteFooter} from './site-chrome.js';
import {escapeHTML as esc} from '../../core.js';
import {supportPage,bindSupportPage} from './support-page.js';

const pill=(text,route,light=false)=>`<a class="sl-button${light?' sl-button-light':''}" href="#${route}">${text}</a>`;
const wave=()=>`<span class="sl-wave" aria-hidden="true">${Array.from({length:36},(_,i)=>`<i style="--height:${16+Math.round(Math.abs(Math.sin(i*.73)*Math.cos(i*.29))*37)}px;--delay:${i*-.045}s"></i>`).join('')}</span>`;
const card=s=>`<a class="sl-card" href="#solution/${s.id}" data-sl-group="${s.group}"><div class="sl-card-image"><img src="${s.image}" alt="${s.alt}" width="1200" height="675" loading="lazy"><span>${s.group==='Industries'?'Industry':s.group==='Teams'?'For your team':'Use case'}</span></div><div class="sl-card-copy"><h3>${s.name}</h3><p>${s.tag}</p><span class="sl-card-link">Explore ${s.short.toLowerCase()}</span></div></a>`;
const closing=()=>`<section class="sl-closing"><span class="sl-eyebrow">LOCAL VOICES. CLOSER CONNECTIONS.</span><h2>What could a better<br>conversation do for you?</h2><div class="sl-actions">${pill('Let’s talk about your business','contact',true)}<a href="#product/agents">Meet ICORENIC Agent Space</a></div><div class="sl-closing-line" aria-hidden="true"></div></section>`;
const commonFaq=[
 ['Which languages can we plan for?','ICORENIC Agent is designed around Sinhala, Tamil, and English conversations. Confirm voice and language availability for your setup with the team.'],
 ['Can this connect to our existing systems?','Start by mapping the information, permissions, and actions your workflow needs. CRM, booking, telephony, and other production connections need a configured backend and implementation review.'],
 ['How do we get started?','Choose one focused use case, prepare approved information, and agree on when a person should take over. Explore the browser demo, then contact us to discuss the implementation.']
];
const faq=items=>`<section class="sl-section sl-faq" id="sl-faq"><div><span class="sl-eyebrow">A LITTLE MORE CLARITY</span><h2>Your questions,<br>answered.</h2><a class="sl-text-link" href="#contact">Talk to our team</a></div><div>${items.map(([q,a])=>`<details><summary>${q}<span aria-hidden="true"></span></summary><p>${a}</p></details>`).join('')}</div></section>`;

export function solutionsPage(){return `<article class="sl-page sl-overview" data-sl-title="Solutions">
 <section class="sl-overview-hero"><img src="assets/editorial/solution-finance.webp" alt="" width="1600" height="900" fetchpriority="high"><div class="sl-overview-copy"><span class="sl-eyebrow">ICORENIC SOLUTIONS</span><h1>Your world.<br>A more human<br>conversation.</h1><p>From a first enquiry to a lasting connection. Find the voice experience for your industry, your team, and the people you serve.</p><div class="sl-actions"><button class="sl-button sl-button-light" type="button" data-sl-scroll="sl-directory">Find your solution</button><a href="#contact">Talk to our team</a></div></div><div class="sl-overview-note"><span>MADE FOR THE WAY WE SPEAK</span><p>Sinhala. Tamil. English.<br>And the conversations in between.</p></div></section>
 <div class="sl-language-strip"><span>Built around your business</span><p>Familiar language</p><p>Approved knowledge</p><p>Your people, in the loop</p></div>
 <section class="sl-section sl-directory" id="sl-directory"><div class="sl-section-head"><div><span class="sl-eyebrow">FIND YOUR WAY IN</span><h2>Every industry.<br>Its own conversation.</h2></div><p>Choose a starting point. Explore practical workflows and see how ICORENIC could fit the way your team works.</p></div><div class="sl-filterbar"><div class="sl-filter" aria-label="Filter solutions">${['All solutions',...solutionGroups].map((n,i)=>`<button type="button" data-sl-filter="${i===0?'all':n}" aria-pressed="${i===0}">${n}</button>`).join('')}</div><span data-sl-count role="status">${solutionCatalog.length} solutions</span></div><div class="sl-directory-grid">${solutionCatalog.map(card).join('')}</div></section>
 <section class="sl-platform sl-section"><div class="sl-section-head"><div><span class="sl-eyebrow">ONE CONNECTED PLATFORM</span><h2>A voice for the work<br>you do every day.</h2></div><p>Build call agents, plan customer conversations, and connect your business tools.</p></div>${platformCards()}</section>
 ${faq(commonFaq)}${closing()}</article>${siteFooter()}`;}

function platformCards(){return `<div class="sl-platform-grid">${[
 ['Agent','A helpful next step for every enquiry.','Plan customer conversations with your knowledge and your team.','agents','start-agent-higgsfield.webp'],
 ['API','Your product, with a voice.','Explore speech, transcription, and voice-session contracts.','api','api-sessions-higgsfield-v1.webp']
 ].map(([name,title,copy,id,img])=>`<a href="#product/${id}" class="sl-platform-card"><img src="assets/editorial/${img}" alt="" width="800" height="600" loading="lazy"><div><span class="sl-eyebrow">ICORENIC ${name.toUpperCase()}</span><h3>${title}</h3><p>${copy}</p><span class="sl-card-link">Explore ${name}</span></div></a>`).join('')}</div>`;}

function useCasePanel(s,index){const t=s.tabs[index];return `<p class="sl-tab-intro">${t.intro}</p><div class="sl-feature-grid">${t.items.map(([title,copy])=>`<div><h3>${title}</h3><p>${copy}</p></div>`).join('')}</div>`;}
function conversation(s,index){const t=s.tabs[index];return `<div class="sl-conversation-top"><div><span class="sl-avatar" aria-hidden="true">N</span><div><strong>Nethmi</strong><span>ICORENIC Agent Space · ${s.short}</span></div></div><span class="sl-example-label">EXAMPLE CONVERSATION</span></div><div class="sl-dialogue" data-sl-dialogue><div class="sl-message sl-customer"><span>CUSTOMER</span><p>${t.customer}</p></div><div class="sl-message sl-agent"><span>NETHMI</span><p>${t.reply}</p></div><div class="sl-conversation-result"><span>Next step</span><strong>${t.outcome}</strong></div></div><div class="sl-conversation-bottom">${wave()}<button type="button" data-sl-replay>Replay example</button></div>`;}

export function solutionPage(id){
 if(id==='support')return supportPage();
 const s=getSolution(id);if(!s)return solutionsPage();
 const related=solutionCatalog.filter(x=>x.id!==id&&x.group===s.group).slice(0,3);
 return `<article class="sl-page sl-detail" data-sl-id="${s.id}" data-sl-title="${esc(s.name)}">
 <section class="sl-hero"><img src="${s.image}" alt="${s.alt}" width="1600" height="900" fetchpriority="high"><div class="sl-hero-top"><a href="#solutions">All solutions</a><span>${s.status||s.group}</span></div><h1><span>icorenic for</span><span>${s.short}</span></h1><div class="sl-hero-bottom"><p>${s.description}</p>${pill('Contact sales','contact',true)}</div></section>
 <section class="sl-section sl-benefits"><div class="sl-section-head"><div><span class="sl-eyebrow">${s.tag}</span><h2>${s.headline}</h2></div><a class="sl-text-link" href="#contact">Discuss your workflow</a></div><div class="sl-benefit-grid">${s.benefits.map(([h,p])=>`<div><h3>${h}</h3><p>${p}</p></div>`).join('')}</div><div class="sl-principles"><span>FAMILIAR LANGUAGE</span><p>Sinhala · Tamil · English</p><span>LOCAL CONTEXT</span><p>Your customers. Your way of working.</p></div></section>
 <section class="sl-section sl-opportunities" id="sl-opportunities"><div class="sl-centered-heading"><span class="sl-eyebrow">BUILT AROUND YOUR DAY</span><h2>The right conversation.<br>At the right moment.</h2></div><div class="sl-tabs" role="tablist" aria-label="${s.name} workflows">${s.tabs.map((t,i)=>`<button type="button" role="tab" id="sl-tab-${i}" data-sl-tab="${i}" aria-selected="${i===0}" aria-controls="sl-use-panel" tabindex="${i===0?0:-1}">${t.name}</button>`).join('')}</div><div class="sl-use-panel" id="sl-use-panel" role="tabpanel" aria-labelledby="sl-tab-0" tabindex="0">${useCasePanel(s,0)}</div></section>
 <section class="sl-section sl-conversation" id="sl-conversation"><div class="sl-conversation-copy"><span class="sl-eyebrow">A CONVERSATION, WITH CONTEXT</span><h2>Familiar words.<br>A useful next step.</h2><p>Explore an example from ${s.name.toLowerCase()}. Choose a workflow above to see how the conversation changes.</p><a class="sl-text-link" href="#call-demo">Try the agent demo</a><small>Illustrative dialogue with fictional names. Live actions require a connected service.</small></div><div class="sl-conversation-stage"><div class="sl-conversation-window" data-sl-conversation>${conversation(s,0)}</div><span class="sl-stage-caption" data-sl-caption>${s.tabs[0].name} / ${s.short}</span></div></section>
 <section class="sl-section sl-approach"><div><span class="sl-eyebrow">FROM AN IDEA TO A WORKING FLOW</span><h2>Start with one<br>good conversation.</h2><p>A useful experience begins with a clear purpose, the right information, and people who know what happens next.</p>${pill('Meet ICORENIC Agent Space','product/agents')}</div><div class="sl-approach-steps"><details open><summary>Shape the conversation<span aria-hidden="true"></span></summary><p>Choose a focused customer moment. Agree on the questions, the information to use, and the outcome your team wants to prepare.</p><div class="sl-mini-flow"><span>Your knowledge</span><i aria-hidden="true"></i><span>The conversation</span><i aria-hidden="true"></i><span>A clear next step</span></div></details><details><summary>Keep your team in the loop<span aria-hidden="true"></span></summary><p>Decide where a person needs to take over. Prepare the question, relevant context, and customer preference so the next conversation can continue naturally.</p></details><details><summary>Review before you connect<span aria-hidden="true"></span></summary><p>Test the script, language, handoffs, and system requirements. Agree on data handling and responsibilities before enabling a production service.</p></details></div></section>
 <section class="sl-section sl-platform"><div class="sl-section-head"><div><span class="sl-eyebrow">THE TOOLS BEHIND THE EXPERIENCE</span><h2>One platform.<br>More ways to connect.</h2></div></div>${platformCards()}</section>
 ${faq([[s.question,s.answer],...commonFaq])}
 <section class="sl-section sl-related"><div class="sl-section-head"><h2>More ways to use ICORENIC.</h2><a class="sl-text-link" href="#solutions">Explore all solutions</a></div><div class="sl-related-grid">${related.map(card).join('')}</div></section>
 ${closing()}</article>${siteFooter()}`;
}

export function bindSolutionsPage(root){
 if(!root)return()=>{};
 if(root.classList.contains('cs-page'))return bindSupportPage(root);
 const controller=new AbortController(),{signal}=controller;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const s=getSolution(root.dataset.slId),tabs=[...root.querySelectorAll('[data-sl-tab]')];
 let current=0,timers=[];
 const stopReplay=()=>{timers.forEach(clearTimeout);timers=[];root.querySelectorAll('.sl-replaying').forEach(e=>e.classList.remove('sl-replaying'));root.querySelectorAll('[data-sl-replay]').forEach(b=>{b.disabled=false;b.textContent='Replay example';});};
 const select=index=>{stopReplay();current=index;tabs.forEach((b,i)=>{b.setAttribute('aria-selected',String(i===index));b.tabIndex=i===index?0:-1;});const panel=root.querySelector('#sl-use-panel');panel.innerHTML=useCasePanel(s,index);panel.setAttribute('aria-labelledby',`sl-tab-${index}`);root.querySelector('[data-sl-conversation]').innerHTML=conversation(s,index);root.querySelector('[data-sl-caption]').textContent=`${s.tabs[index].name} / ${s.short}`;};
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-sl-scroll'))root.querySelector(`#${b.dataset.slScroll}`)?.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
  if(b.hasAttribute('data-sl-tab'))select(Number(b.dataset.slTab));
  if(b.hasAttribute('data-sl-filter')){const value=b.dataset.slFilter;root.querySelectorAll('[data-sl-filter]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));let count=0;root.querySelectorAll('[data-sl-group]').forEach(c=>{c.hidden=value!=='all'&&c.dataset.slGroup!==value;if(!c.hidden)count++;});root.querySelector('[data-sl-count]').textContent=`${count} solutions`;}
  if(b.hasAttribute('data-sl-replay')){stopReplay();if(reduced.matches)return;const window=root.querySelector('[data-sl-conversation]');window.classList.add('sl-replaying');b.disabled=true;b.textContent='Playing example…';timers.push(setTimeout(stopReplay,3600));}
 },{signal});
 root.querySelector('[role=tablist]')?.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const index=e.key==='Home'?0:e.key==='End'?tabs.length-1:(current+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;select(index);tabs[index].focus();},{signal});
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('sl-in-view');observer.unobserve(entry.target);}}),{threshold:.06});
 if(!reduced.matches)root.querySelectorAll('.sl-benefit-grid>div,.sl-platform-card,.sl-approach').forEach(el=>{el.classList.add('sl-reveal');observer.observe(el);});
 reduced.addEventListener('change',()=>{stopReplay();if(reduced.matches)root.querySelectorAll('.sl-reveal').forEach(el=>el.classList.add('sl-in-view'));},{signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopReplay();},{signal});
 return()=>{stopReplay();observer.disconnect();controller.abort();};
}

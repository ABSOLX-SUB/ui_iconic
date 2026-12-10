import {uiIcon} from './ui-icons.js';
import {mountActivityOrb} from './activity-orb.js';
import {callStages,callPhone} from './agent-call-phone.js';

export function agentJourney(){return `<section class="aj-band" aria-labelledby="aj-heading"><div class="h-section aj-section">
<header class="aj-heading"><div><span class="h-kicker">ICORENIC AGENT · HOW IT WORKS</span><h2 id="aj-heading">A simple call.<br>A complete journey.</h2></div><p>A familiar voice. A clear next step. Follow Dinithi’s booking in Sinhala, with English translations alongside.</p></header>
<div class="aj-workspace">
<div class="aj-story"><ol class="aj-timeline" id="aj-timeline" role="presentation">
${callStages.map((stage,i)=>{const number=String(i+1).padStart(2,'0');return `<li class="aj-step" id="aj-panel-${number}" role="tabpanel" aria-labelledby="aj-tab-${number}" tabindex="0" ${i===0?'':'hidden'}><article class="aj-card"><div class="aj-copy"><div class="aj-panel-meta"><span>${stage.label}</span><time>${stage.time}</time></div><h3>${stage.title}</h3><p>${stage.copy}</p><div class="aj-profile"><img src="assets/editorial/dinithi-profile-higgsfield.webp" alt="" width="48" height="48" loading="lazy"><div><strong>Dinithi’s story</strong><p>A mother booking care for her child</p></div></div><div class="aj-status">${uiIcon('check')}${stage.status}</div></div></article></li>`;}).join('')}
</ol><div class="aj-nav" role="tablist" aria-label="Appointment journey steps" aria-orientation="horizontal">${callStages.map((stage,i)=>{const number=String(i+1).padStart(2,'0');return `<button type="button" id="aj-tab-${number}" role="tab" aria-controls="aj-panel-${number}" aria-selected="${i===0}" tabindex="${i===0?'0':'-1'}" data-journey-step="${i}"><span class="aj-nav-number">${number}</span><strong>${stage.name}</strong></button>`;}).join('')}</div><footer class="aj-story-footer"><span class="aj-progress" aria-live="polite"><b data-journey-current>01</b> / 06 <span>Illustrative hospital booking</span></span><div><button type="button" data-journey-prev disabled>Previous</button><button type="button" data-journey-next>Next step</button></div></footer></div><div class="aj-phone-gallery">${callStages.map((stage,i)=>`<div class="aj-phone-slide" data-journey-phone="${i}" ${i===0?'':'hidden'}>${callPhone(i)}</div>`).join('')}</div></div>
</div></section>`;}

export function bindAgentJourney(root){
 const section=root.querySelector('.aj-section');if(!section)return ()=>{};
 const tabs=[...section.querySelectorAll('[data-journey-step]')],panels=[...section.querySelectorAll('.aj-step')];
 const phones=[...section.querySelectorAll('[data-journey-phone]')];
 const previous=section.querySelector('[data-journey-prev]'),next=section.querySelector('[data-journey-next]'),current=section.querySelector('[data-journey-current]');
 const controller=new AbortController(),{signal}=controller,mobile=matchMedia('(max-width:760px)');
 const orbs=[...section.querySelectorAll('[data-journey-orb]')].map(host=>mountActivityOrb(host));
 const reducedMotion=matchMedia('(prefers-reduced-motion:reduce)');
 let active=0,timer=null,visible=false;
 const schedule=()=>{
  clearTimeout(timer);timer=null;
  section.dataset.journeyPlaying=String(visible&&!document.hidden);
  if(!visible||document.hidden||reducedMotion.matches)return;
  timer=setTimeout(()=>show((active+1)%panels.length,false,true),3000);
 };
 const orientation=()=>section.querySelector('[role=tablist]').setAttribute('aria-orientation','horizontal');
 const show=(index,focus=false,automatic=false)=>{
  current.parentElement.setAttribute('aria-live',automatic?'off':'polite');
  active=Math.max(0,Math.min(panels.length-1,index));
  tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===active));tab.tabIndex=i===active?0:-1;});
  panels.forEach((panel,i)=>{panel.hidden=i!==active;});
  phones.forEach((phone,i)=>{phone.hidden=i!==active;});
  previous.disabled=active===0;next.textContent=active===panels.length-1?'Start again':'Next step';
  current.textContent=String(active+1).padStart(2,'0');
  if(focus)tabs[active].focus();
  schedule();
 };
 tabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>show(i),{signal});
  tab.addEventListener('keydown',event=>{
   let target=null;
   if(event.key==='ArrowRight'||event.key==='ArrowDown')target=(active+1)%tabs.length;
   if(event.key==='ArrowLeft'||event.key==='ArrowUp')target=(active+tabs.length-1)%tabs.length;
   if(event.key==='Home')target=0;
   if(event.key==='End')target=tabs.length-1;
   if(target!==null){event.preventDefault();show(target,true);}
  },{signal});
 });
 previous.addEventListener('click',()=>show(active-1),{signal});
 next.addEventListener('click',()=>show((active+1)%panels.length),{signal});
 mobile.addEventListener('change',orientation,{signal});orientation();show(0);
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule();},{threshold:.15});
 observer.observe(section.querySelector('.aj-workspace'));
 document.addEventListener('visibilitychange',schedule,{signal});
 reducedMotion.addEventListener('change',schedule,{signal});
 return ()=>{clearTimeout(timer);observer.disconnect();controller.abort();orbs.forEach(orb=>orb.destroy());};
}

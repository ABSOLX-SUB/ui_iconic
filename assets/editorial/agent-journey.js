import {uiIcon} from './ui-icons.js';
import {callStages} from './agent-call-phone.js';

// One call, six short scenes. Each scene plays by itself: the call's lines rise out
// of the phone on the desk as glass caption cards, pushing the earlier ones up, and
// the step's outcome lands last. On wide screens the scene pins and the mouse wheel
// moves to the next step; elsewhere the steps advance on their own while in view.
const pad=n=>String(n+1).padStart(2,'0');
const photo='assets/editorial/dinithi-profile-higgsfield.webp';

const card=(s,i,[speaker,sinhala,english])=>{
 const agent=speaker==='Nethmi';
 return `<article class="aj-note ${agent?'is-agent':'is-caller'}" data-card="${s}:${i}">
  <span class="aj-note-icon" aria-hidden="true">${agent?'<i></i>':`<img src="${photo}" alt="" width="40" height="40" loading="lazy">`}</span>
  <div class="aj-note-body"><header><strong>${agent?'Nethmi · iCare Hospital':'Dinithi'}</strong><time>now</time></header>
   <span class="aj-note-typing" aria-hidden="true"><i></i><i></i><i></i></span>
   <p lang="si">${sinhala}</p><p lang="en">${english}</p></div>
  <em class="aj-note-sign" aria-hidden="true">${agent?'ICORENIC Agent':'Caller'}</em>
 </article>`;
};
const outcome=(stage,s)=>`<article class="aj-note is-result" data-card="${s}:r">
 <span class="aj-note-icon" aria-hidden="true">${uiIcon('check')}</span>
 <div class="aj-note-body"><header><strong>Booking update</strong><time>${stage.time}</time></header><p>${stage.result}</p><p lang="en">${stage.status}</p></div>
 <em class="aj-note-sign" aria-hidden="true">ICORENIC Agent</em>
</article>`;

export function agentJourney(){return `<section class="aj-band" aria-labelledby="aj-heading"><div class="h-section aj-section">
<header class="aj-heading"><div><span class="h-kicker">ICORENIC AGENT · HOW IT WORKS</span><h2 id="aj-heading">A simple call.<br>A complete journey.</h2></div><p>A familiar voice. A clear next step. Follow Dinithi’s booking in Sinhala, with English translations alongside.</p></header>
<div class="aj-track"><div class="aj-workspace">
<div class="aj-story">
 <div class="aj-byline"><img src="${photo}" alt="" width="40" height="40" loading="lazy"><div><strong>Dinithi’s story</strong><span>A mother booking care for her child</span></div></div>
 <ol class="aj-timeline" role="presentation">${callStages.map((s,i)=>`<li class="aj-step" id="aj-panel-${pad(i)}" role="tabpanel" aria-labelledby="aj-tab-${pad(i)}" tabindex="0" ${i?'hidden':''}><div class="aj-panel-meta"><span>${s.label}</span><time>${s.time}</time></div><h3>${s.title}</h3><p>${s.copy}</p><p class="aj-sr">${s.status}</p></li>`).join('')}</ol>
 <div class="aj-nav" role="tablist" aria-label="Appointment journey steps" aria-orientation="vertical">${callStages.map((s,i)=>`<button type="button" id="aj-tab-${pad(i)}" role="tab" aria-controls="aj-panel-${pad(i)}" aria-selected="${!i}" tabindex="${i?-1:0}" data-journey-step="${i}"><span class="aj-nav-number">${pad(i)}</span><strong>${s.name}</strong><time>${s.time}</time><i class="aj-nav-bar" aria-hidden="true"></i></button>`).join('')}</div>
</div>
<figure class="aj-scene" aria-label="Illustrative call between Nethmi and Dinithi, in Sinhala with English captions">

 <div class="aj-float"><div class="aj-stack">
  ${callStages.map((s,i)=>s.lines.map((line,j)=>card(i,j,line)).join('')+outcome(s,i)).join('')}
 </div></div>
</figure>
</div></div>
</div></section>`;}

// Scene timing in seconds: a short typing pause, then the line; the outcome lands last.
const timing=stage=>{
 const lines=stage.lines.map((_,i)=>{const typing=.5+i*2.6;return {typing,at:typing+.85};});
 const result=lines.at(-1).at+1.9;
 return {lines,result,length:result+1.6};
};

export function bindAgentJourney(root){
 const section=root.querySelector('.aj-section');if(!section)return ()=>{};
 const tabs=[...section.querySelectorAll('[data-journey-step]')],panels=[...section.querySelectorAll('.aj-step')];
 const track=section.querySelector('.aj-track'),workspace=section.querySelector('.aj-workspace'),scene=section.querySelector('.aj-scene');
 const stack=section.querySelector('.aj-stack');
 const cards=[...section.querySelectorAll('[data-card]')].map(el=>{const [s,k]=el.dataset.card.split(':');return {el,step:+s,key:k};});
 const controller=new AbortController(),{signal}=controller;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),wide=matchMedia('(min-width: 1000px)');
 const times=callStages.map(timing);
 const PER=.7,GAP=12;
 let active=0,t=0,prev=null,raf=0,visible=false,pinned=false,travel=0,top=96,scrollFrame=0;

 // Paint the active scene at time t: which cards are out, which is typing, where each sits.
 const paint=()=>{
  const still=reduced.matches,T=still?Infinity:t,tm=times[active];
  const shown=[];
  cards.forEach(c=>{
   // One conversation: earlier steps' lines stay in the stack and drift up.
   let arrived=c.step<active,typing=false;
   if(c.step===active){
    if(c.key==='r')arrived=T>=tm.result;
    else{const l=tm.lines[+c.key];arrived=T>=l.typing;typing=arrived&&T<l.at;}
   }
   c.el.classList.toggle('is-in',arrived);
   c.el.classList.toggle('is-typing',typing);
   if(arrived)shown.push(c);
  });
  // Newest sits just above the phone; each earlier card is pushed up by the ones after it.
  // Cards far above the visible area are dropped from rendering.
  let y=0;const reach=stack.parentElement.offsetHeight;
  for(let i=shown.length-1;i>=0;i--){const c=shown[i];c.el.style.setProperty('--y',`${-y}px`);c.el.classList.toggle('is-far',y>reach);y+=c.el.offsetHeight+GAP;}
  cards.forEach(c=>{if(!c.el.classList.contains('is-in'))c.el.classList.remove('is-far');});
  const p=still?1:Math.min(1,t/tm.length);
  scene.style.setProperty('--push',p.toFixed(3));
  tabs.forEach((b,i)=>b.style.setProperty('--p',i<active?1:i===active?p.toFixed(3):0));
 };

 const show=(index,{focus=false}={})=>{
  index=(index+callStages.length)%callStages.length;
  active=index;t=0;
  tabs.forEach((b,i)=>{b.setAttribute('aria-selected',String(i===active));b.tabIndex=i===active?0:-1;});
  panels.forEach((p,i)=>{p.hidden=i!==active;});
  if(focus)tabs[active].focus({preventScroll:true});
  paint();kick();
 };

 const frame=now=>{
  raf=0;const dt=prev===null?0:Math.min(.05,(now-prev)/1000);prev=now;
  if(!section.closest('.h-motion-paused'))t+=dt;
  const length=times[active].length;
  // Pinned: hold the finished scene until the wheel moves on. Unpinned: move on by itself.
  if(!pinned&&t>length+2.2){show(active+1);return;}
  if(pinned)t=Math.min(t,length);
  paint();
  if(visible&&!document.hidden&&!reduced.matches)raf=requestAnimationFrame(frame);else prev=null;
 };
 const kick=()=>{if(!raf&&visible&&!document.hidden&&!reduced.matches){prev=null;raf=requestAnimationFrame(frame);}};

 // A gentle tilt toward the pointer, like turning the phone in your hand.
 const tilt=e=>{if(reduced.matches||e.pointerType==='touch')return;const r=scene.getBoundingClientRect();scene.style.setProperty('--tx',((e.clientX-r.left)/r.width-.5).toFixed(3));scene.style.setProperty('--ty',((e.clientY-r.top)/r.height-.5).toFixed(3));};
 const untilt=()=>{scene.style.setProperty('--tx',0);scene.style.setProperty('--ty',0);};

 // Pinning: the workspace sticks and each step gets PER viewport heights of scroll.
 const trackStart=()=>track.getBoundingClientRect().top+scrollY-top;
 const onScroll=()=>{scrollFrame=0;if(!pinned)return;const progress=Math.max(0,Math.min(.9999,(top-track.getBoundingClientRect().top)/travel));const index=Math.floor(progress*callStages.length);if(index!==active)show(index);};
 const request=()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(onScroll);};
 const measure=()=>{
  const nav=document.getElementById('public-nav')?.offsetHeight||80;
  // The call plays by itself, step after step; scrolling only moves the page.
  pinned=false;
  section.classList.toggle('aj-pinned',pinned);
  // The panel stays in the page flow (right under the heading) and sticks, centred, once it gets there.
  top=nav+Math.max(16,(innerHeight-nav-workspace.offsetHeight)/2);
  section.style.setProperty('--aj-top',`${top}px`);
  travel=Math.round(innerHeight*PER*callStages.length);
  track.style.height=pinned?`${workspace.offsetHeight+travel}px`:'';
  paint();request();
 };
 const go=index=>{
  index=(index+callStages.length)%callStages.length;
  if(pinned)window.scrollTo({top:trackStart()+travel*(index+.5)/callStages.length,behavior:'instant'});
  show(index);
 };

 tabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>go(i),{signal});
  tab.addEventListener('keydown',e=>{
   let n=null;
   if(e.key==='ArrowRight'||e.key==='ArrowDown')n=active+1;
   if(e.key==='ArrowLeft'||e.key==='ArrowUp')n=active-1;
   if(e.key==='Home')n=0;if(e.key==='End')n=callStages.length-1;
   if(n!==null){e.preventDefault();go(n);tabs[active].focus({preventScroll:true});}
  },{signal});
 });
 scene.addEventListener('pointermove',tilt,{signal});scene.addEventListener('pointerleave',untilt,{signal});
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)kick();},{threshold:.15});io.observe(workspace);
 const ro=new ResizeObserver(measure);ro.observe(workspace);ro.observe(stack);
 addEventListener('scroll',request,{passive:true,signal});addEventListener('resize',measure,{signal});
 document.addEventListener('visibilitychange',kick,{signal});
 reduced.addEventListener('change',()=>{measure();kick();},{signal});wide.addEventListener('change',measure,{signal});
 show(0);measure();
 return ()=>{cancelAnimationFrame(raf);cancelAnimationFrame(scrollFrame);io.disconnect();ro.disconnect();controller.abort();};
}

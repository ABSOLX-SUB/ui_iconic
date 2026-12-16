import {uiIcon} from './ui-icons.js';
import {mountMotion} from './platform-motion.js';
const products = [
  {name:'ICORENIC Enterprise',short:'Enterprise',icon:'shield',type:'Managed call centers',label:'For teams with established workflows',copy:'Connect your call center to the tools your teams already use. Set department permissions and decide when an agent should hand a call to a person.',link:'#product/enterprise'},
  {name:'ICORENIC Agent Space',short:'Agent Space',icon:'wave',type:'Self-service voice agents',label:'For teams building their own agents',copy:'Choose a voice, add your business information and try a conversation. Review the answers before you connect a phone number.',link:'#product/agents'},
  {name:'ICORENIC API',short:'API',icon:'code',type:'Speech tools for developers',label:'For developers building voice into apps',copy:'Turn text into speech, transcribe audio or add a voice conversation to your product through the ICORENIC API.',link:'#product/api'}
];
const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const node=(i,on,label,title,extra='')=>`<div class="ovf-node" data-node="${i}" data-on="${on}"><small>${label}</small><strong>${title}</strong>${extra}</div>`;

// Each preview is a three-part film. Text inside the stage is decorative, so a
// plain summary is given to assistive technology instead.
const films=[
 {film:'enterprise',summary:'Example: a caller asks about a service in Sinhala and English and requests a callback. The voice agent hands the request to the sales team, the CRM accepts it, and the week’s callbacks appear on a chart.',body:`
  <div class="ovf-shot ovf-center" data-on="0" data-off="4.6">
   <span class="ovf-kicker"><i class="ovf-live"></i>Incoming call</span>
   <p class="ovf-say" lang="si" data-type=".6,3.2" data-accent="call me back tomorrow?">ආයුබෝවන්! Can someone from sales call me back tomorrow?</p>
   <div class="ovf-pills"><span data-on=".9">Sinhala</span><span data-on="2.1">English</span><span class="ovf-pill-strong" data-on="3.3">Callback requested</span></div>
  </div>
  <div class="ovf-shot" data-on="4.6" data-off="10">
   ${node(0,4.9,'Call','Service enquiry')}
   ${node(1,6,'Agent','Voice agent answers')}
   ${node(2,7.3,'Request','Callback, tomorrow 10:00')}
   ${node(3,8.6,'System','Your CRM','<em class="ovf-pending" data-on="8.6" data-off="9.1">Pending</em><em class="ovf-done" data-on="9.1">Accepted</em>')}
   <span class="ovf-foot">Every handover has an owner.</span>
  </div>
  <div class="ovf-shot ovf-dash" data-on="10" data-off="15">
   <div class="ovf-kpis">
    <div><b data-count="10.3,11.5,128">0</b><small>Calls handled</small></div>
    <div><b data-count="10.5,11.7,75">0</b><small><i class="ovf-key ovf-key-dash"></i>Callbacks requested</small></div>
    <div><b data-count="10.7,11.9,49">0</b><small><i class="ovf-key"></i>Confirmed by CRM</small></div>
   </div>
   <span class="ovf-foot">Example data, this week</span>
  </div>`},
 {film:'agent',summary:'Example: a team describes an agent that books sales callbacks in Sinhala and English. Agent Space sets its purpose, voice, languages and knowledge, then runs a test call that is kept apart from live calls.',body:`
  <div class="ovf-shot ovf-center" data-on="0" data-off="4.4">
   <div class="ovf-prompt">
    <p data-type=".4,3" data-accent="in Sinhala and English">An agent that books sales callbacks in Sinhala and English</p>
    <span class="ovf-send" data-on="3.4" data-off="3.75">${arrow}</span>
   </div>
  </div>
  <div class="ovf-shot" data-on="4.4" data-off="8.4">
   <span class="ovf-kicker ovf-top" data-on="4.6" data-off="7.2">Building your agent</span>
   <span class="ovf-kicker ovf-top ovf-ready" data-on="7.2">Ready to test</span>
   <div class="ovf-node ovf-tag" data-node="0" data-on="5.2"><small>Purpose</small><strong>Sales callbacks</strong></div>
   <div class="ovf-node ovf-tag" data-node="1" data-on="5.6"><small>Voice</small><strong>Warm and clear</strong></div>
   <div class="ovf-node ovf-tag" data-node="2" data-on="6"><small>Languages</small><strong><span lang="si">සිංහල</span> · English</strong></div>
   <div class="ovf-node ovf-tag" data-node="3" data-on="6.4"><small>Knowledge</small><strong>Approved price list</strong></div>
  </div>
  <div class="ovf-shot" data-on="8.4" data-off="14">
   <div class="ovf-bubble ovf-bubble-caller" data-on="8.9"><small>Caller</small><span lang="si">හෙට මට call එකක් දෙන්න පුළුවන්ද?</span></div>
   <div class="ovf-bubble ovf-bubble-agent" data-on="11.1"><small>Your agent</small>Of course. What time suits you tomorrow?</div>
   <span class="ovf-state" data-on="8.8" data-off="10.5">Listening</span><span class="ovf-state ovf-state-speak" data-on="11" data-off="13.2">Speaking</span>
   <span class="ovf-chip-done" data-on="13.2">Transcript ready to review</span>
   <span class="ovf-foot">Test call, kept apart from live calls</span>
  </div>`},
 {film:'api',summary:'Example: a developer sends text in Sinhala and English to the text to speech API and receives audio, then sends audio to speech to text and receives a timed transcript.',body:`
  <div class="ovf-shot ovf-center" data-on="0" data-off="4">
   <span class="ovf-kicker">Example request</span>
   <div class="ovf-code">
    <p class="ovf-method" data-type=".2,.8">POST /v1/text-to-speech</p>
    <p data-type=".85,.95">{</p>
    <p lang="si" data-type="1,2">  "text": "ආයුබෝවන්! Your order ships today.",</p>
    <p data-type="2.05,2.4">  "language": "si-LK",</p>
    <p data-type="2.45,2.75">  "format": "mp3"</p>
    <p data-type="2.8,2.9">}</p>
    <span class="ovf-run" data-on="3.2">Send request ${arrow}</span>
   </div>
  </div>
  <div class="ovf-shot" data-on="4" data-off="9.5">
   <span class="ovf-tag-line" style="--x:8%;--y:14%">Your text</span>
   <span class="ovf-tag-api" data-on="5.4" data-off="7.4">ICORENIC API</span>
   <span class="ovf-tag-line" style="--x:8%;--y:88%" data-on="7.3">Your audio · MP3</span>
  </div>
  <div class="ovf-shot" data-on="9.5" data-off="14">
   <span class="ovf-tag-line" style="--x:8%;--y:12%">Speech to text</span>
   <div class="ovf-lines">
    <p data-on="10.1"><time>00:00.4</time><span lang="si" data-type="10.1,10.8">ආයුබෝවන්!</span></p>
    <p data-on="10.9"><time>00:01.2</time><span data-type="10.9,12.4">Your order ships today.</span></p>
   </div>
   <div class="ovf-pills ovf-pills-low"><span data-on="10.3">Sinhala</span><span data-on="11.1">English</span></div>
   <span class="ovf-foot ovf-foot-right">Example response</span>
  </div>`}
];
function scene(index){
 const p=products[index],f=films[index];
 return `<div class="ov-window-top"><span class="ov-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>${p.name}</span><span class="ov-preview-label">PRODUCT PREVIEW</span></div><div class="ovf" data-film="${f.film}"><p class="ovf-sr">${f.summary}</p><div class="ovf-stage" aria-hidden="true"><canvas></canvas>${f.body}</div></div>`;
}
export function platformOverview(){return `<section class="ov-section h-reveal" id="h-platform" aria-labelledby="ov-heading"><div class="ov-heading"><span class="h-kicker">THE ICORENIC PLATFORM</span><h2 id="ov-heading">One platform. <em>Three ways in.</em></h2></div><div class="ov-layout"><div class="ov-select"><div class="ov-tabs" role="tablist" aria-label="Our products" aria-orientation="vertical">${products.map((p,i)=>`<button type="button" role="tab" id="ov-tab-${i}" data-overview="${i}" aria-controls="ov-panel" aria-selected="${i===0}" tabindex="${i===0?0:-1}"><span class="ov-product-name"><span class="ov-prefix">ICORENIC </span>${p.short}<small>${p.type}</small></span></button>`).join('')}</div><div class="ov-description"><h3>${products[0].label}</h3><p>${products[0].copy}</p><a href="${products[0].link}">Explore Enterprise →</a></div></div><div class="ov-panel" id="ov-panel" role="tabpanel" aria-labelledby="ov-tab-0" tabindex="0"><img class="ov-backdrop" src="assets/editorial/colombo-hero-v3.png" loading="lazy" alt="" aria-hidden="true"><div class="ov-window">${scene(0)}</div></div></div></section>`;}
export function bindOverview(root){
 const section=root.querySelector('.ov-section');if(!section)return ()=>{};
 const tabs=[...section.querySelectorAll('[data-overview]')],panel=section.querySelector('.ov-panel'),description=section.querySelector('.ov-description');
 const layout=section.querySelector('.ov-layout'),heading=section.querySelector('.ov-heading'),track=document.createElement('div'),stage=document.createElement('div');
 track.className='ov-scroll-track';stage.className='ov-stage';heading.before(track);track.append(stage);stage.append(heading,layout);
 // Reserve room for the tallest preview so switching products doesn't unpin the section.
 // Each film plays by itself like a video. On wide screens the section pins and the
 // mouse wheel moves to the next product: each one gets PER viewport heights of scroll.
 const media=matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)');
 const PER=.85;
 let active=0,frame=0,enabled=false,travel=0,top=100;
 const win=section.querySelector('.ov-window'),chapters=section.querySelector('.ov-chapters');
 const trackStart=()=>track.getBoundingClientRect().top+scrollY-top;
 const play=()=>mountMotion(win,{section,chapters,autoplay:true});
 let film=play();
 const select=index=>{if(index===active)return;active=index;const p=products[index];tabs.forEach((b,i)=>{b.setAttribute('aria-selected',String(i===index));b.tabIndex=i===index?0:-1;});panel.setAttribute('aria-labelledby',`ov-tab-${index}`);film.stop();win.innerHTML=scene(index);film=play();description.querySelector('h3').textContent=p.label;description.querySelector('p').textContent=p.copy;const link=description.querySelector('a');link.href=p.link;link.textContent='Explore '+p.short+' →';panel.classList.remove('ov-pop');void panel.offsetWidth;panel.classList.add('ov-pop');};
 const clamp01=v=>Math.max(0,Math.min(1,v));
 const update=()=>{
  frame=0;
  if(enabled){
   const progress=clamp01((top-track.getBoundingClientRect().top)/travel),index=Math.min(2,Math.floor(progress*3));
   section.style.setProperty('--ov-progress',progress);select(index);
  }
 };
 const request=()=>{if(!frame)frame=requestAnimationFrame(update);};
 const measure=()=>{section.querySelector('.ov-tabs').setAttribute('aria-orientation', innerWidth<=760?'horizontal':'vertical');const navHeight=document.getElementById('public-nav')?.offsetHeight||80;enabled=media.matches&&innerHeight>=stage.offsetHeight+navHeight+32;section.classList.toggle('ov-scroll-enabled',enabled);top=navHeight+Math.max(16,(innerHeight-navHeight-stage.offsetHeight)/2);section.style.setProperty('--ov-sticky-top',`${top}px`);travel=Math.round(innerHeight*PER*3);track.style.height=enabled?`${stage.offsetHeight+travel}px`:'';request();};
 const choose=index=>{select(index);if(enabled)window.scrollTo({top:trackStart()+travel*(index+.5)/3,behavior:'instant'});else request();};
 const click=e=>{const tab=e.target.closest('[data-overview]');if(tab)choose(Number(tab.dataset.overview));const motion=e.target.closest('[data-overview-motion]');if(motion){const paused=section.classList.toggle('ov-paused');motion.setAttribute('aria-pressed',String(paused));motion.setAttribute('aria-label',`${paused?'Resume':'Pause'} product preview animation`);motion.textContent=paused?'▶':'Ⅱ';}};
 const key=e=>{const i=tabs.indexOf(e.target);if(i<0)return;let n;if(['ArrowDown','ArrowRight'].includes(e.key))n=(i+1)%3;else if(['ArrowUp','ArrowLeft'].includes(e.key))n=(i+2)%3;else if(e.key==='Home')n=0;else if(e.key==='End')n=2;else return;e.preventDefault();choose(n);tabs[n].focus({preventScroll:true});};
 const resize=new ResizeObserver(measure);resize.observe(stage);window.addEventListener('scroll',request,{passive:true});window.addEventListener('resize',measure);media.addEventListener('change',measure);measure();
 section.addEventListener('click',click);section.addEventListener('keydown',key);
 return ()=>{film.stop();cancelAnimationFrame(frame);resize.disconnect();window.removeEventListener('scroll',request);window.removeEventListener('resize',measure);media.removeEventListener('change',measure);section.removeEventListener('click',click);section.removeEventListener('keydown',key);};
}

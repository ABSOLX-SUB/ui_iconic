import {industryProof} from './industry-proof.js';
import {mountDotVoice} from './dot-voice.js';
import {siteNav,siteFooter} from './site-chrome.js';
import {platformOverview,bindOverview} from './platform-overview.js';
import {developerDetails,bindHomeDetails} from './home-details.js';
import {startingPoints} from './home-discovery.js';
import {agentJourney,bindAgentJourney} from './agent-journey.js';
import {closingInvitation} from './closing-invitation.js';
import {mountRibbonGradient} from './ribbon-gradient.js';
import {testimonialSection,bindTestimonials} from './testimonials.js';
import {conversationStories,bindConversationStories} from './conversation-stories.js';

const arrow='';
const action=(text,href,light=false)=>`<a class="h-button${light?' h-button-light':''}" href="${href}">${text}${arrow}</a>`;
const downArrow = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v16m-7-7 7 7 7-7"/></svg>';
export const experienceNav=icon=>siteNav(icon,true);
export function homeExperience(icon){
 const statement='Give callers a familiar voice, a clear answer and a way to reach your team.';
 return `<div class="h-home">
 <section class="h-journey" aria-labelledby="h-hero-title"><div class="h-stage">
  <div class="p-landscape" data-scene="colombo" aria-hidden="true"><img src="assets/editorial/colombo-hero-v3.png" alt="" width="1672" height="941" fetchpriority="high"><canvas></canvas></div><div class="h-atmosphere" aria-hidden="true"></div>
  <div class="h-hero-intro">
   <h1 id="h-hero-title">Big conversations.<br>A world of <em>possibility.</em></h1>
   <p>Build AI voice agents that answer calls, book appointments<br> and follow up in the languages Sri Lanka speaks.</p>
   <div class="h-hero-actions">
    <a class="h-button h-button-light" href="#product/agents">Explore Agent Space <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a>
    <button type="button" data-home-scroll="h-platform">Our products ${downArrow}</button>
   </div>
  </div>
  <div class="h-manifesto" aria-hidden="true"><span class="h-kicker">ONE PLATFORM. CLOSER CONNECTIONS.</span><p aria-label="${statement}">${statement.split(' ').map((w,i)=>`<span aria-hidden="true" style="--word:${i}">${w} </span>`).join('')}</p><button data-home-scroll="h-platform" type="button">Meet the platform <span aria-hidden="true">↓</span></button></div>
  <div class="h-hero-foot"><div><span lang="si">සිංහල</span><span lang="ta">தமிழ்</span><span>English</span></div></div>
  <div class="h-scroll-cue" aria-hidden="true">${downArrow} Scroll to discover</div>
 </div></section>
 <div class="h-sheet">${platformOverview()}
 ${conversationStories()}
 ${agentJourney()}
 ${developerDetails()}
 ${industryProof()}
 ${startingPoints()}
 ${testimonialSection()}
 <section class="h-section h-faq" id="h-faq"><div><span class="h-kicker">A LITTLE MORE CLARITY</span><h2>Good questions.<br>Clear answers.</h2>${action('Talk to us','#contact',true)}</div><div>${[
 ['Which product should I start with?','Choose Agent Space to build and manage your own voice agents. Choose API to integrate voice into your application. Choose Enterprise for an organization workspace configured with the ICORENIC team. MCP connects approved tools within these workflows.'],
 ['Which languages do you support?','Call agents are designed for Sinhala, Tamil and English conversations. Confirm language availability for your connected engine.'],
 ['Can I test an agent?','Open Call agent to try a conversation. The local demo is scripted; a live voice session requires a connected engine.'],
 ['Can an agent work with my business information?','Plan answers around your approved product information, FAQs, and service policies. Include a person or callback as the next step for questions that need human judgement.'],
 ['Is the call example a live phone call?','The animated examples show possible conversation flows. The agent demo offers sample voice and text replies. Contact us to arrange a live calling service for your business.'],
 ['How do I get started?','Explore a product, open the workspace to prepare a draft, or contact us to discuss your needs. Nothing on this page starts a paid subscription.']
 ].map(([q,a])=>`<details><summary>${q}<span aria-hidden="true">+</span></summary><p>${a}</p></details>`).join('')}</div></section>
 ${closingInvitation()}
 ${siteFooter(icon)}
 </div></div>`;
}

export function bindExperience(root,nav){
 if(!root)return ()=>{};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),journey=root.querySelector('.h-journey'),stage=root.querySelector('.h-stage'),intro=root.querySelector('.h-hero-intro'),story=root.querySelector('.h-manifesto'),words=[...story.querySelectorAll('p span')];
 let frame=0,disposed=false;
 const cleanup=[bindOverview(root),bindHomeDetails(root),bindAgentJourney(root),mountRibbonGradient(root),bindTestimonials(root),bindConversationStories(root),mountDotVoice(root)];const on=(el,event,fn,opts)=>{el.addEventListener(event,fn,opts);cleanup.push(()=>el.removeEventListener(event,fn,opts));};
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 const update=()=>{frame=0;const r=journey.getBoundingClientRect(),height=stage.offsetHeight,p=clamp(-r.top/Math.max(1,r.height-height));root.style.setProperty('--journey',p);const isReduced=reduced.matches;const a=isReduced?1:1-clamp(p/.36),b=isReduced?1:clamp((p-.25)/.30);intro.style.opacity=a;intro.style.transform=`translate3d(0,${isReduced?0:-p*100}px,0)`;intro.inert=!isReduced&&a<.15;story.style.opacity=b;story.style.transform=`translate3d(0,${isReduced?0:(1-b)*65}px,0)`;story.inert=!isReduced&&b<.15;story.setAttribute('aria-hidden',String(!isReduced&&b<.15));words.forEach((w,i)=>w.style.opacity=isReduced?1:Math.max(.32,clamp((p-.35)*3.4-i/words.length+0.8)));nav.classList.toggle('h-nav-solid',r.bottom<height*.6);};
 const request=()=>{if(!frame)frame=requestAnimationFrame(update);};on(window,'scroll',request,{passive:true});on(window,'resize',request);on(reduced,'change',request);update();
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{e.target.classList.toggle('h-in-view',e.isIntersecting);if(e.isIntersecting)e.target.classList.add('h-revealed');}),{threshold:.12});root.querySelectorAll('.h-reveal,.h-process-grid article,.h-case-scene').forEach(el=>observer.observe(el));
 const menu=nav.querySelector('#h-mobile-menu'),menuButton=nav.querySelector('.h-menu-button');
 const closeMenu=()=>{menu.hidden=true;menuButton.setAttribute('aria-expanded','false');nav.classList.remove('h-menu-open');};
 const scrollToSection=id=>{closeMenu();nav.querySelectorAll('details').forEach(d=>d.open=false);const el=id==='top'?journey:document.getElementById(id);if(el)window.scrollTo({top:el.getBoundingClientRect().top+scrollY-(id==='top'?0:85),behavior:reduced.matches?'instant':'smooth'});};
 const click=e=>{const target=e.target.closest('button,a');if(!target)return;if(target.hasAttribute('data-home-scroll')){e.preventDefault();scrollToSection(target.dataset.homeScroll);}if(target===menuButton||target.closest('.h-menu-button')){const expanded=menuButton.getAttribute('aria-expanded')!=='true';menu.hidden=!expanded;menuButton.setAttribute('aria-expanded',String(expanded));nav.classList.toggle('h-menu-open',expanded);}};
 on(root,'click',click);on(nav,'click',click);
 on(document,'click',e=>{if(!nav.contains(e.target)){closeMenu();nav.querySelectorAll('details').forEach(d=>d.open=false);}});
 on(document,'keydown',e=>{if(e.key==='Escape'){const wasOpen=!menu.hidden;closeMenu();nav.querySelectorAll('details').forEach(d=>d.open=false);if(wasOpen)menuButton.focus();}});
 on(root,'toggle',e=>{if(e.target.matches('.h-faq details')&&e.target.open)root.querySelectorAll('.h-faq details').forEach(d=>{if(d!==e.target)d.open=false;});},true);
 return ()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();cleanup.forEach(fn=>fn());nav.classList.remove('h-nav-solid','h-menu-open');};
}


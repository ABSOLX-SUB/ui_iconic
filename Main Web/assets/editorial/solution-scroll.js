// Scroll effects shared by the solution pages (.slx-page):
//  - the hero photograph drifts and the headline eases away as you leave the hero;
//  - sections rise into place the first time they enter the viewport;
//  - the conversation card drifts a little against its photograph;
//  - the timeline line draws itself as you pass it.
// Nothing here intercepts scrolling, and all of it is skipped with reduced motion.
const REVEAL='.ex-head,.slx-three>div,.ex-cases-side,.ex-case-stage,.slx-items,.ex-ledger article,.ex-timeline li,.ex-faq-grid>div,.sl-card,.slx-final>div,.slx-filterbar,.abt-lang>div,.abt-journey-head';
const clamp=n=>Math.max(0,Math.min(1,n));

export function bindSolutionScroll(root){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(!root||reduced.matches)return()=>{};
 const controller=new AbortController(),{signal}=controller;
 const hero=root.querySelector('.slx-hero'),stages=[...root.querySelectorAll('.slx-stage')],timelines=[...root.querySelectorAll('.ex-timeline')];
 // Statement text ([data-slx-words]) lights up word by word as it crosses the viewport.
 const statements=[...root.querySelectorAll('[data-slx-words]')].map(el=>{const text=el.textContent;el.innerHTML=text.split(/\s+/).map(w=>`<span>${w}</span>`).join(' ');return {el,text,words:[...el.children],lit:-1};});
 let frame=0,disposed=false;const timers=new Set();
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(!entry.isIntersecting)return;const el=entry.target;observer.unobserve(el);el.classList.add('is-in');
  // Hand the element back to its own hover transitions once it has arrived.
  const t=setTimeout(()=>{timers.delete(t);el.classList.remove('slx-rv','is-in');el.style.removeProperty('--slx-i');},1400);timers.add(t);
 }),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
 root.querySelectorAll(REVEAL).forEach(el=>{
  if(el.getBoundingClientRect().top<innerHeight*.9)return; // already on screen: leave it be
  const siblings=[...el.parentElement.children];el.style.setProperty('--slx-i',String(Math.min(siblings.indexOf(el),5)));el.classList.add('slx-rv');observer.observe(el);
 });
 const update=()=>{
  frame=0;if(disposed)return;const vh=innerHeight;
  if(hero){const r=hero.getBoundingClientRect(),p=clamp(-r.top/r.height);hero.style.setProperty('--slx-hero-y',`${(p*r.height*.28).toFixed(1)}px`);hero.style.setProperty('--slx-hero-scale',(1.04+p*.06).toFixed(4));hero.style.setProperty('--slx-copy-y',`${(-p*70).toFixed(1)}px`);hero.style.setProperty('--slx-copy-a',(1-clamp(p/.7)).toFixed(3));}
  stages.forEach(el=>{const r=el.getBoundingClientRect();if(r.bottom<0||r.top>vh)return;const p=clamp((vh-r.top)/(vh+r.height));el.style.setProperty('--slx-card-y',`${((.5-p)*44).toFixed(1)}px`);});
  statements.forEach(s=>{const r=s.el.getBoundingClientRect(),lit=Math.round(clamp((vh*.86-r.top)/(r.height+vh*.42))*s.words.length);if(lit===s.lit)return;s.lit=lit;s.words.forEach((w,i)=>w.classList.toggle('is-on',i<lit));});
  timelines.forEach(el=>{const r=el.getBoundingClientRect();el.style.setProperty('--slx-p',clamp((vh*.82-r.top)/(r.height+vh*.3)).toFixed(3));});
 };
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
 addEventListener('scroll',schedule,{passive:true,signal});addEventListener('resize',schedule,{signal});
 root.classList.add('slx-motion');update();
 return()=>{disposed=true;controller.abort();observer.disconnect();cancelAnimationFrame(frame);timers.forEach(clearTimeout);statements.forEach(s=>{s.el.textContent=s.text;});root.classList.remove('slx-motion');};
}

// Adapted from the user's Reading Morph Card: measured faces, reversible spring,
// and two clipped inks keep the image-to-reading transition sharp and legible.
const stories = [
 {id:'support',category:'Customer support',title:'A little help.\nA clear next step.',copy:'Welcome the question, gather the details, and give your team the context to take it from here.',question:'Can you help me with my order?',reply:'Of course. Let’s start with your order number.',outcome:'From question to clarity',image:'story-support-modern.jpg',alt:'Headset, laptop and phone on a desk in a sunlit customer support office'},
 {id:'appointments',category:'Appointments',title:'Make time for\nwhat matters.',copy:'Help callers find the right service, share their preferred time, and prepare the next step in their booking.',question:'When can I see the children’s specialist?',reply:'Let’s check a suitable time for your visit.',outcome:'From hello to a visit',image:'story-appointments-modern.jpg',alt:'Bright clinic reception with a comfortable family waiting area'},
 {id:'commerce',category:'E-commerce',title:'Every order has\na story.',copy:'Collect order details, delivery questions, and address changes so your team can keep things moving.',question:'Can I change my delivery address?',reply:'Please share the new address and a nearby landmark.',outcome:'From checkout to doorstep',image:'story-commerce-modern.jpg',alt:'Customer parcel, label printer and scanner at an online shop packing desk'},
 {id:'sales',category:'Sales enquiries',title:'An enquiry.\nA new possibility.',copy:'Understand what someone is looking for and help your team follow up with a more personal conversation.',question:'Could I arrange a showroom visit?',reply:'Certainly. Which day would work best for you?',outcome:'From interest to connection',image:'story-sales-modern.jpg',alt:'Furniture showroom with a product catalogue displayed on a tablet'}
];
const title=s=>s.title.replace('\n','<br>');
const reading=s=>`<p class="sc-copy">${s.copy}</p><div class="sc-exchange"><span>ONE POSSIBLE CONVERSATION</span><p>“${s.question}”</p><p>“${s.reply}”</p></div>`;
const ink=(cls,html)=>`<div class="sc-live sc-ink ${cls}"><span class="sc-light">${html}</span><span class="sc-dark" aria-hidden="true">${html}</span></div>`;
function card(s){return `<article class="sc-card" data-story="${s.id}" data-open="false" aria-labelledby="sc-title-${s.id}">
 <div class="sc-ghost sc-rest" aria-hidden="true"><span class="sc-category">${s.category}</span><div class="sc-rest-bottom"><span class="sc-heading">${title(s)}</span><span class="sc-outcome">${s.outcome}</span></div></div>
 <div class="sc-ghost sc-reading" aria-hidden="true"><div class="sc-measure-image"></div><div class="sc-reading-body"><span class="sc-category">${s.category}</span><span class="sc-heading">${title(s)}</span>${reading(s)}<span class="sc-measure-link">Explore agents</span></div></div>
 <div class="sc-frame"><img src="assets/editorial/${s.image}" alt="${s.alt}" width="880" height="1168" loading="lazy" decoding="async" draggable="false"><div class="sc-scrim"></div></div>
 ${ink('sc-live-category',s.category)}${ink('sc-live-title',title(s))}
 <h3 class="sc-sr" id="sc-title-${s.id}">${s.category}: ${s.title.replace('\n',' ')}</h3>
 <span class="sc-live sc-live-outcome" aria-hidden="true">${s.outcome}</span>
 <div class="sc-live sc-details" id="sc-details-${s.id}" aria-hidden="true">${reading(s)}</div>
 <button class="sc-toggle" type="button" aria-expanded="false" aria-controls="sc-details-${s.id}" aria-label="Explore ${s.category.toLowerCase()} story"></button>
 <a class="sc-live sc-link" href="#product/agents" tabindex="-1" aria-hidden="true">Explore agents</a>
 </article>`;}
export function conversationStories(){return `<section class="h-section sc-section" id="h-use-cases" aria-labelledby="sc-heading"><header class="h-section-heading"><div><span class="h-kicker">CONVERSATIONS THAT GO SOMEWHERE</span><h2 id="sc-heading">Every call is<br>someone’s next step.</h2></div><div class="sc-intro"><p>A question answered. A visit arranged. A little less distance between your business and the people who need it.</p><a href="#product/agents">Discover ICORENIC Agent Space</a></div></header><div class="sc-caption"><span>Four everyday conversations</span><span>Hover or tap to explore</span></div><div class="sc-grid">${stories.map(card).join('')}</div><div class="sc-section-foot"><span>Local voices. Thoughtful conversations.</span><span>Sinhala · Tamil · English</span></div></section>`;}

const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>{n=clamp(n);return n*n*(3-2*n);};
const mix=(a,b,t)=>a+(b-a)*t;
export function springStep(x,v,target,dt){const d=x-target,c=v+8*d,e=Math.exp(-8*dt);return [target+(d+c*dt)*e,(v-8*c*dt)*e];}
export function bindConversationStories(root){
 const host=root.querySelector('.sc-section');if(!host)return ()=>{};
 const controller=new AbortController(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const listen=(node,event,fn)=>node.addEventListener(event,fn,{signal:controller.signal});
 const states=[...host.querySelectorAll('.sc-card')].map(card=>{
  const rest=card.querySelector('.sc-rest'),reading=card.querySelector('.sc-reading'),frame=card.querySelector('.sc-frame'),scrim=card.querySelector('.sc-scrim'),toggle=card.querySelector('.sc-toggle'),details=card.querySelector('.sc-details'),link=card.querySelector('.sc-link');
  const category=card.querySelector('.sc-live-category'),heading=card.querySelector('.sc-live-title'),outcome=card.querySelector('.sc-live-outcome');
  let boxes,x=0,v=0,target=0,raf=0,last=0,hover=false,focused=false,pinned=false,dismissed=false,disposed=false;
  const box=el=>{const a=el.getBoundingClientRect(),b=card.getBoundingClientRect();return {x:a.left-b.left,y:a.top-b.top,w:a.width,h:a.height};};
  const at=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),w:mix(a.w,b.w,t),h:mix(a.h,b.h,t)});
  const place=(el,b)=>{el.style.transform=`translate3d(${b.x}px,${b.y}px,0)`;el.style.width=b.w+'px';};
  const draw=()=>{
   if(!boxes)return;
   const p=ease(x),lead=1-Math.pow(1-p,1.7),f=at(boxes.frame[0],boxes.frame[1],lead),bottom=f.y+f.h;
   place(frame,f);frame.style.height=f.h+'px';frame.style.borderRadius=mix(15,9,lead)+'px';scrim.style.opacity=1-ease(p/.6);
   for(const [el,pair] of [[category,boxes.category],[heading,boxes.heading]]){
    const b=at(pair[0],pair[1],p);place(el,b);const cut=Math.max(0,Math.min(b.h,bottom-b.y));
    el.querySelector('.sc-light').style.clipPath=`inset(0 -2px ${b.h-cut}px -2px)`;
    el.querySelector('.sc-dark').style.clipPath=`inset(${cut}px -2px 0 -2px)`;
   }
   place(outcome,boxes.outcome);outcome.style.opacity=1-ease(p/.3);
   const reveal=ease((p-.65)/.35);place(details,{...boxes.details,y:boxes.details.y+(1-reveal)*10});details.style.opacity=reveal;
   place(link,boxes.link);link.style.opacity=reveal;
  };
  const measure=()=>{if(disposed)return;boxes={frame:[{x:-1,y:-1,w:card.clientWidth+2,h:card.clientHeight+2},box(reading.querySelector('.sc-measure-image'))],category:[box(rest.querySelector('.sc-category')),box(reading.querySelector('.sc-category'))],heading:[box(rest.querySelector('.sc-heading')),box(reading.querySelector('.sc-heading'))],outcome:box(rest.querySelector('.sc-outcome')),details:box(reading.querySelector('.sc-copy')),link:box(reading.querySelector('.sc-measure-link'))};draw();};
  const step=now=>{const dt=last?Math.min((now-last)/1000,1/30):1/60;last=now;[x,v]=reduced.matches?[target,0]:springStep(x,v,target,dt);const settled=Math.abs(x-target)<.0005&&Math.abs(v)<.005;if(settled){x=target;v=0;}draw();raf=settled?0:requestAnimationFrame(step);};
  const sync=()=>{target=!dismissed&&(hover||focused||pinned)?1:0;card.dataset.open=String(!!target);toggle.setAttribute('aria-expanded',String(!!target));toggle.setAttribute('aria-label',(target?'Close ':'Explore ')+card.querySelector('.sc-category').textContent.toLowerCase()+' story');details.setAttribute('aria-hidden',String(!target));link.setAttribute('aria-hidden',String(!target));link.tabIndex=target?0:-1;if(!raf){last=0;raf=requestAnimationFrame(step);}};
  listen(card,'pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;dismissed=false;sync();}});
  listen(card,'pointerleave',()=>{hover=false;dismissed=false;sync();});
  listen(toggle,'click',()=>{pinned=!target;hover=false;focused=false;dismissed=!pinned;sync();});
  listen(card,'focusin',e=>{if(e.target.matches(':focus-visible')){focused=true;dismissed=false;sync();}});
  listen(card,'focusout',e=>{if(!card.contains(e.relatedTarget)){focused=false;sync();}});
  listen(card,'keydown',e=>{if(e.key==='Escape'){e.preventDefault();pinned=false;focused=false;hover=false;dismissed=true;sync();toggle.focus({preventScroll:true});dismissed=true;focused=false;sync();}});
  listen(document,'pointerdown',e=>{if(!card.contains(e.target)){pinned=false;focused=false;sync();}});
  listen(reduced,'change',sync);
  const observer=new ResizeObserver(measure);observer.observe(card);measure();document.fonts.ready.then(measure);
  return ()=>{disposed=true;observer.disconnect();cancelAnimationFrame(raf);};
 });
 return ()=>{controller.abort();states.forEach(destroy=>destroy());};
}

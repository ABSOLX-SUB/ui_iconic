// Product messages, not customer endorsements.
export const testimonials=[
 {title:'A helpful first hello',product:'Agent',copy:'Welcome the question, understand the need, and help every caller find a useful next step.'},
 {title:'Conversations with context',product:'Enterprise',copy:'Bring your approved knowledge and business systems into the conversation, with a clear route to your team.'},
 {title:'Voice, inside your product',product:'API',copy:'Shape a voice experience around the way people use your application.'},
 {title:'Make room for your people',product:'Agent',copy:'Give routine enquiries a place to start, and pass the important details to a person when needed.'},
 {title:'Build around your idea',product:'API',copy:'Explore speech experiences that make your product easier to talk to and understand.'}
];
export function card(t){return `<article class="ht-card"><span class="ht-product">ICORENIC ${t.product==='Agent'?'Agent Space':t.product}</span><p class="ht-message">${t.copy}</p><h3 class="ht-message-title">${t.title}</h3></article>`;}
function columns(count){return Array.from({length:count},(_,column)=>{
 const items=testimonials.filter((_,index)=>index%count===column).map(card).join('');
 return `<div class="ht-column"><div class="ht-track"><div class="ht-group">${items}</div><div class="ht-group ht-clone" aria-hidden="true" inert>${items}</div></div></div>`;
}).join('');}
export function testimonialSection(){return `<section class="h-section ht-section" aria-labelledby="ht-title"><header class="ht-heading"><span class="h-kicker">DESIGNED FOR YOUR BUSINESS</span><h2 id="ht-title">A familiar voice.<br>A lasting impression.</h2><p>For the customers we serve, the people we help,<br>and the things we build next.</p></header><div class="ht-wall" aria-label="ICORENIC product perspectives">${columns(3)}</div></section>`;}

export function bindTestimonials(root){
 const host=root.querySelector('.ht-section');if(!host)return ()=>{};
 const wall=host.querySelector('.ht-wall');
 const media=matchMedia('(prefers-reduced-motion: reduce)'),controller=new AbortController();
 let animations=[],count=0,visible=false,disposed=false;
 const listen=(el,event,fn)=>el.addEventListener(event,fn,{signal:controller.signal});
 const sync=()=>{animations.forEach(a=>{if(visible&&!document.hidden&&!media.matches)a.play();else a.pause();});};
 const build=()=>{
  if(disposed)return;
  const next=host.clientWidth<=600?1:host.clientWidth<=1000?2:3;
  if(next!==count){count=next;wall.innerHTML=columns(count);}
  animations.forEach(a=>a.cancel());animations=[];host.classList.toggle('ht-reduced',media.matches);
  if(!media.matches){wall.querySelectorAll('.ht-track').forEach((track,i)=>{
   const distance=track.querySelector('.ht-group').getBoundingClientRect().height;
   const animation=track.animate([{transform:'translateY(0)'},{transform:`translateY(-${distance}px)`}],{duration:distance/[30,50,35][i]*1000,iterations:Infinity,easing:'linear'});
   animation.pause();animations.push(animation);
  });}
  sync();
 };
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});observer.observe(host);
 const sizes=new ResizeObserver(build);sizes.observe(wall);
 listen(document,'visibilitychange',sync);listen(media,'change',build);
 listen(wall,'pointerenter',e=>{if(e.pointerType==='mouse')animations.forEach(a=>a.updatePlaybackRate(.5));});
 listen(wall,'pointerleave',()=>animations.forEach(a=>a.updatePlaybackRate(1)));
 build();document.fonts.ready.then(()=>{if(!disposed)build();});
 return ()=>{disposed=true;animations.forEach(a=>a.cancel());observer.disconnect();sizes.disconnect();controller.abort();};
}

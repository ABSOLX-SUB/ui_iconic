// Native touch/trackpad scrolling, with mouse dragging and keyboard browsing.
export function bindVoiceRail(root,{onLeading=()=>{},onLeave=()=>{}}={}){
 const track=root.querySelector('.v-library-track');
 if(!track)return ()=>{};
 const controller=new AbortController(),options={signal:controller.signal};
 const cards=[...track.querySelectorAll('[data-voice-sample]')];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const centered=track.hasAttribute('data-centered-voices');
 const position=card=>centered?card.offsetLeft+card.offsetWidth/2-track.clientWidth/2:card.offsetLeft-cards[0].offsetLeft;
 let pointer=null,startX=0,startScroll=0,dragging=false,suppressUntil=0,timer=0,loopFrame=0,leading=null,visible=false,disposed=false;
 const nearest=()=>cards.reduce((best,item)=>Math.abs(position(item)-track.scrollLeft)<Math.abs(position(best)-track.scrollLeft)?item:best,cards[0]);
 // Recycle the same cards, retaining their audio and animation state. Compensating
 // the scroll offset keeps every visible orb in place while the ends wrap around.
 const wrap=(card,edgeOnly=false)=>{
  if(!centered||cards.length<5)return;
  const ordered=[...track.querySelectorAll('[data-voice-sample]')],index=ordered.indexOf(card);
  if(edgeOnly?index>0&&index<ordered.length-1:index>=2&&index<=ordered.length-3)return;
  const before=position(card),left=track.scrollLeft,focused=document.activeElement;
  const shift=index-Math.floor(ordered.length/2);
  track.classList.add('v-recycling');
  if(shift>0)ordered.slice(0,shift).forEach(item=>track.append(item));
  else ordered.slice(shift).reverse().forEach(item=>track.prepend(item));
  const delta=position(card)-before;
  track.scrollLeft=left+delta;
  if(pointer!==null)startScroll+=delta;
  if(track.contains(focused))focused.focus({preventScroll:true});
  cancelAnimationFrame(loopFrame);
  loopFrame=requestAnimationFrame(()=>track.classList.remove('v-recycling'));
 };
 const select=()=>{
  clearTimeout(timer);
  if(disposed||dragging||!cards.length)return;
  const card=nearest();wrap(card);
  const changed=leading!==card;leading=card;
  cards.forEach(item=>item.classList.toggle('v-leading',item===card));
  if(changed&&visible&&!document.hidden)onLeading(card);
 };
 const settle=()=>{clearTimeout(timer);timer=setTimeout(select,160);};
 if(centered){leading=cards.find(card=>card.dataset.voiceSample==='0')||cards[0];track.scrollLeft=position(leading);}
 select();
 const viewport=new IntersectionObserver(entries=>{
  const next=entries[0].isIntersecting&&entries[0].intersectionRatio>=.35;
  if(next===visible)return;visible=next;
  if(visible){select();if(leading&&!document.hidden)onLeading(leading);}else onLeave();
 },{threshold:[0,.35]});
 viewport.observe(track);
 const resize=new ResizeObserver(()=>{
  if(!cards.length)return;
  track.style.setProperty('--rail-card-width',`${cards[0].offsetWidth}px`);
  if(centered&&leading&&!dragging)track.scrollLeft=position(leading);
  settle();
 });
 resize.observe(track);
 track.addEventListener('scroll',()=>{wrap(nearest(),true);settle();},{...options,passive:true});
 const finish=()=>{
  if(dragging)suppressUntil=performance.now()+350;
  const id=pointer;pointer=null;dragging=false;
  track.classList.remove('v-dragging');
  if(id!==null&&track.hasPointerCapture(id))track.releasePointerCapture(id);
  settle();
 };
 track.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||e.button!==0)return;
  pointer=e.pointerId;startX=e.clientX;startScroll=track.scrollLeft;
 },options);
 track.addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer)return;
  if(!e.buttons){finish();return;}
  const distance=e.clientX-startX;
  if(!dragging&&Math.abs(distance)<6)return;
  if(!dragging){dragging=true;track.classList.add('v-dragging');track.setPointerCapture(pointer);}
  e.preventDefault();track.scrollLeft=startScroll-distance;
 },options);
 track.addEventListener('pointerup',finish,options);
 track.addEventListener('pointercancel',finish,options);
 track.addEventListener('lostpointercapture',finish,options);
 track.addEventListener('pointerleave',()=>{if(!dragging)pointer=null;},options);
 track.addEventListener('click',e=>{
  if(performance.now()<suppressUntil&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();}
  else if(centered){const card=e.target.closest('[data-voice-sample]');if(card&&card!==leading){e.preventDefault();e.stopImmediatePropagation();track.scrollTo({left:position(card),behavior:reduced.matches?'instant':'smooth'});}}
 },{...options,capture:true});
 track.addEventListener('dragstart',e=>e.preventDefault(),options);
 track.addEventListener('wheel',e=>{
  if(e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?track.clientWidth:1);
  const max=track.scrollWidth-track.clientWidth;
  if((delta>0&&track.scrollLeft>=max-1)||(delta<0&&track.scrollLeft<=1))return;
  e.preventDefault();track.scrollLeft+=delta;
 },{...options,passive:false});
 track.addEventListener('keydown',e=>{
  const ordered=[...track.querySelectorAll('[data-voice-sample]')];
  const focused=ordered.indexOf(e.target.closest('[data-voice-sample]'));
  const current=focused<0?Math.max(0,ordered.indexOf(leading)):focused;
  let next;
  if(e.key==='ArrowRight')next=Math.min(ordered.length-1,current+1);
  else if(e.key==='ArrowLeft')next=Math.max(0,current-1);
  else if(e.key==='Home')next=ordered.indexOf(cards[0]);
  else if(e.key==='End')next=ordered.indexOf(cards[cards.length-1]);
  else return;
  e.preventDefault();ordered[next].focus({preventScroll:true});
  track.scrollTo({left:position(ordered[next]),behavior:reduced.matches?'instant':'smooth'});
 },options);
 return ()=>{disposed=true;finish();clearTimeout(timer);cancelAnimationFrame(loopFrame);viewport.disconnect();resize.disconnect();controller.abort();};
}

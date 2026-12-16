export function mountCodeLoop(root, source, highlight) {
 const panel=root.querySelector('#hd-code-panel');
 if(!panel)return {restart(){},destroy(){}};
 const pre=panel.querySelector('pre'),code=pre.querySelector('code');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const abort=new AbortController();
 const accessible=document.createElement('span');
 accessible.className='hd-code-accessible';
 panel.append(accessible);
 code.setAttribute('aria-hidden','true');
 let text='',previous='',count=0,hold=0,last=0,raf=0,visible=false,disposed=false,painted=-1;
 function render(){
  const end=Math.floor(count);
  if(end!==painted){
   code.innerHTML=highlight(previous+text.slice(0,end));
   painted=end;
  }
 }
 function frame(now){
  raf=0;
  const dt=last?Math.min((now-last)/1000,.08):0;last=now;
  if(count<text.length){count=Math.min(text.length,count+dt*15);render();}
  else if((hold+=dt)>1.6){
   // Retain the completed example while the next pass types below it.
   previous=text+'\n\n';count=0;hold=0;painted=-1;render();
  }
  const target=Math.max(0,pre.scrollHeight-pre.clientHeight);
  pre.scrollTop+=(target-pre.scrollTop)*Math.min(1,dt*12);
  if(!disposed)raf=requestAnimationFrame(frame);
 }
 function sync(){
  cancelAnimationFrame(raf);last=0;
  panel.classList.toggle('hd-code-typing',!reduced.matches);
  if(reduced.matches){code.innerHTML=highlight(text);pre.scrollTop=0;}
  else if(visible&&!document.hidden&&!disposed){painted=-1;render();raf=requestAnimationFrame(frame);}
 }
 function restart(){
  text=source();accessible.textContent=text;previous='';count=0;hold=0;painted=-1;pre.scrollTop=0;sync();
 }
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
 observer.observe(panel);
 document.addEventListener('visibilitychange',sync,{signal:abort.signal});
 reduced.addEventListener('change',sync,{signal:abort.signal});
 restart();
 return {restart,destroy(){disposed=true;cancelAnimationFrame(raf);observer.disconnect();abort.abort();accessible.remove();}};
}

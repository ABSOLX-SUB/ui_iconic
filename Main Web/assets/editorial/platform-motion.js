// Code-drawn product films for the platform showcase. Each film is a pure
// function of time split into chapters, so it loops like a short video,
// can be paused or scrubbed, and shows a still frame for reduced motion.
const TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const vis=(t,a,b,f=.4)=>seg(t,a,a+f)*(1-seg(t,b-f,b));
const rng=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const split=s=>typeof Intl!=='undefined'&&Intl.Segmenter?[...new Intl.Segmenter('si',{granularity:'grapheme'}).segment(s)].map(x=>x.segment):Array.from(s);
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const BLUE='#0a6fd6',INK='#0b2139';

/* ---------- drawing helpers ---------- */
export function orb(ctx,x,y,R,t,amp=0){
 if(R<1)return;
 ctx.save();
 ctx.shadowColor='rgba(12,104,220,.38)';ctx.shadowBlur=R*.7;ctx.shadowOffsetY=R*.12;
 ctx.beginPath();ctx.arc(x,y,R,0,TAU);ctx.fillStyle='#1d63c9';ctx.fill();
 ctx.restore();
 ctx.save();ctx.beginPath();ctx.arc(x,y,R,0,TAU);ctx.clip();
 const base=ctx.createRadialGradient(x-R*.35,y-R*.45,R*.05,x,y,R*1.05);
 base.addColorStop(0,'#e4f6ff');base.addColorStop(.4,'#3c9df0');base.addColorStop(1,'#143c97');
 ctx.fillStyle=base;ctx.fillRect(x-R,y-R,R*2,R*2);
 ctx.globalCompositeOperation='screen';
 [['127,224,255',.6],['91,124,255',.5],['190,170,255',.42],['255,255,255',.35]].forEach(([c,a],i)=>{
  const ang=t*(.55+i*.21)+i*1.9,bx=x+Math.cos(ang)*R*.48,by=y+Math.sin(ang*1.27+i)*R*.42;
  const rr=R*(.62+.12*Math.sin(t*1.3+i*2)+amp*.22),g=ctx.createRadialGradient(bx,by,0,bx,by,rr);
  g.addColorStop(0,`rgba(${c},${a})`);g.addColorStop(1,`rgba(${c},0)`);
  ctx.fillStyle=g;ctx.fillRect(x-R,y-R,R*2,R*2);
 });
 ctx.globalCompositeOperation='source-over';
 const gloss=ctx.createLinearGradient(x,y-R,x,y);
 gloss.addColorStop(0,'rgba(255,255,255,.55)');gloss.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=gloss;ctx.beginPath();ctx.ellipse(x-R*.12,y-R*.5,R*.62,R*.36,-.35,0,TAU);ctx.fill();
 ctx.restore();
 ctx.beginPath();ctx.arc(x,y,R-.5,0,TAU);ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=1;ctx.stroke();
}
const curve=(a,b,bend=.18)=>{const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=b[0]-a[0],dy=b[1]-a[1];return [a,[mx-dy*bend,my+dx*bend],b];};
const qp=([a,c,b],p)=>{const q=1-p;return [q*q*a[0]+2*q*p*c[0]+p*p*b[0],q*q*a[1]+2*q*p*c[1]+p*p*b[1]];};
function partial(ctx,path,p){
 if(p<=0)return;ctx.beginPath();ctx.moveTo(...path[0]);
 for(let i=1;i<=28;i++){const pp=p*i/28;ctx.lineTo(...qp(path,pp));}
 ctx.stroke();
}
function comet(ctx,path,p,color,size=3){
 if(p<=0||p>=1)return;
 for(let i=12;i>=0;i--){
  const pp=p-i*.02;if(pp<0)continue;const [x,y]=qp(path,pp);
  ctx.beginPath();ctx.arc(x,y,size*(1-i/14),0,TAU);ctx.fillStyle=`rgba(${color},${(1-i/13)*.9})`;ctx.fill();
 }
 const [x,y]=qp(path,p),g=ctx.createRadialGradient(x,y,0,x,y,size*5);
 g.addColorStop(0,`rgba(${color},.4)`);g.addColorStop(1,`rgba(${color},0)`);
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,size*5,0,TAU);ctx.fill();
}
function ripple(ctx,x,y,r,t,at,color='10,111,214'){
 const p=seg(t,at,at+1.1);if(p<=0||p>=1)return;
 ctx.beginPath();ctx.arc(x,y,r+p*r*2.4,0,TAU);ctx.strokeStyle=`rgba(${color},${(1-p)*.5})`;ctx.lineWidth=1.5;ctx.stroke();
}
// A soft light and slow sonar rings around whatever the story is focused on.
function spotlight(ctx,w,h,x,y,amb){
 const m=Math.max(w,h),g=ctx.createRadialGradient(x,y,0,x,y,m*.42);
 g.addColorStop(0,'rgba(10,111,214,.10)');g.addColorStop(.5,'rgba(10,111,214,.035)');g.addColorStop(1,'rgba(10,111,214,0)');
 ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 ctx.lineWidth=1;
 for(let k=0;k<3;k++){
  const p=(amb*.18+k/3)%1;
  ctx.beginPath();ctx.arc(x,y,24+p*m*.3,0,TAU);ctx.strokeStyle=`rgba(10,111,214,${(1-p)*.12})`;ctx.stroke();
 }
}
function line(ctx,x0,x1,y,H,t,level){
 const N=Math.max(40,Math.round((x1-x0)/6)),bw=(x1-x0)/N;
 for(let i=0;i<N;i++){
  const f=i/N,env=Math.sin(Math.PI*f)**.7;
  const n=Math.abs(Math.sin(i*.61+t*7)*Math.cos(i*.23-t*4.3));
  const bh=Math.max(1.5,H*env*(.08+level*n));
  ctx.fillStyle=`rgba(10,111,214,${.25+level*n*.7})`;
  ctx.fillRect(x0+i*bw+bw*.25,y-bh,bw*.5,bh*2);
 }
}

/* ---------- Enterprise: the call, the handover, the outcome ---------- */
const enterprise={
 loop:15,still:9.6,
 chapters:[{at:0,to:4.6,label:'The call',still:3.9},{at:4.6,to:10,label:'The handover',still:9.6},{at:10,to:15,label:'The outcome',still:14.2}],
 layout:w=>({nodes:w<560?[[.07,.17],[.07,.39],[.07,.61],[.07,.83]]:[[.05,.27],[.27,.66],[.49,.27],[.67,.66]]}),
 camera:t=>1+.05*ease(seg(t,4.8,9.7))*(1-seg(t,9.7,10.4)),
 draw(ctx,w,h,t,s){
  const a1=vis(t,0,4.6),a2=vis(t,4.6,10),a3=vis(t,10,15),amb=s.amb||0;
  if(a1>0){ctx.globalAlpha=a1;spotlight(ctx,w,h,w*.5,h*.85,amb);line(ctx,w*.08,w*.92,h*.85,h*.06,amb,seg(t,.5,.9)*(1-seg(t,3.3,3.8)));}
  if(a2>0){
   ctx.globalAlpha=a2;
   const P=s.layout.nodes.map(([x,y])=>[x*w,y*h]),cols=['10,111,214','139,108,246','240,138,36','22,160,133'];
   const f=clamp((t-4.9)/1.3,0,3),k=Math.floor(Math.min(f,2.999)),fr=ease(clamp(f-k)),A=P[k],B=P[Math.min(3,k+1)];
   spotlight(ctx,w,h,A[0]+(B[0]-A[0])*fr,A[1]+(B[1]-A[1])*fr,amb);
   ctx.lineWidth=1.5;
   for(let i=0;i<3;i++){
    const path=curve(P[i],P[i+1],w<560?.22:(i%2?.2:-.2)),start=5.2+i*1.3;
    ctx.strokeStyle='rgba(10,111,214,.5)';partial(ctx,path,ease(seg(t,start,start+.7)));
    if(t>start+.7)comet(ctx,path,(amb*.5+i*.33)%1,'10,111,214',2.4);
   }
   P.forEach(([x,y],i)=>{
    const on=ease(seg(t,4.9+i*1.3,5.25+i*1.3));if(!on)return;
    const done=i===3&&t>9.1,c=done?'0,120,100':cols[i];
    ctx.beginPath();ctx.arc(x,y,9*on,0,TAU);ctx.fillStyle=`rgba(${c},.18)`;ctx.fill();
    ctx.beginPath();ctx.arc(x,y,5.5*on,0,TAU);ctx.fillStyle=`rgb(${c})`;ctx.fill();
    if(i)ripple(ctx,x,y,6,t,4.6+i*1.3,c);
   });
   ripple(ctx,...P[3],6,t,9.1,'0,120,100');
  }
  if(a3>0){ctx.globalAlpha=a3;spotlight(ctx,w,h,w*.62,h*.55,amb);chart(ctx,w,h,t);}
  ctx.globalAlpha=1;
 }
};
function chart(ctx,w,h,t){
 const x0=w*.07,x1=w*.93,y0=h*.44,y1=h*.8,days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
 const req=[9,14,12,18,22],ok=[5,8,9,12,15],max=25,X=i=>x0+(x1-x0)*i/6,Y=v=>y1-(y1-y0)*v/max;
 ctx.strokeStyle='rgba(11,33,57,.08)';ctx.lineWidth=1;ctx.setLineDash([2,4]);
 for(let k=0;k<=2;k++){const y=y0+(y1-y0)*k/2;ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1,y);ctx.stroke();}
 ctx.setLineDash([]);
 const upto=4*ease(seg(t,10.6,12.6));
 const pts=v=>{const out=[];for(let i=0;i<=Math.floor(upto);i++)out.push([X(i),Y(v[i])]);const f=upto%1,i=Math.floor(upto);if(f>0&&i<4)out.push([X(i+f),Y(v[i]+(v[i+1]-v[i])*f)]);return out;};
 const pr=pts(req),po=pts(ok);
 if(po.length>1){
  const g=ctx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'rgba(10,111,214,.22)');g.addColorStop(1,'rgba(10,111,214,0)');
  ctx.beginPath();ctx.moveTo(po[0][0],y1);po.forEach(p=>ctx.lineTo(...p));ctx.lineTo(po[po.length-1][0],y1);ctx.fillStyle=g;ctx.fill();
  ctx.beginPath();po.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=BLUE;ctx.lineWidth=2.4;ctx.stroke();
  ctx.beginPath();pr.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle='rgba(10,111,214,.5)';ctx.setLineDash([4,4]);ctx.lineWidth=1.6;ctx.stroke();ctx.setLineDash([]);
  const end=po[po.length-1];ctx.beginPath();ctx.arc(...end,4,0,TAU);ctx.fillStyle=BLUE;ctx.fill();
 }
 const today=seg(t,12.5,12.9);
 if(today>0){ctx.strokeStyle=`rgba(11,33,57,${.25*today})`;ctx.beginPath();ctx.moveTo(X(4),y0-8);ctx.lineTo(X(4),y1);ctx.stroke();}
 ctx.font=`${clamp(w*.016,10,12)}px Inter,sans-serif`;ctx.textAlign='center';ctx.textBaseline='top';
 days.forEach((d,i)=>{ctx.fillStyle=i===4&&today>0?INK:'rgba(80,97,118,.8)';ctx.font=`${i===4&&today>0?600:400} ${clamp(w*.016,10,12)}px Inter,sans-serif`;ctx.fillText(i===4&&today>0?'Today':d,X(i),y1+10);});
 ctx.textAlign='start';
}

/* ---------- Agent Space: describe, build, test ---------- */
const agent={
 loop:14,still:12.8,
 chapters:[{at:0,to:4.4,label:'Describe',still:3.9},{at:4.4,to:8.4,label:'Build',still:7.9},{at:8.4,to:14,label:'Test',still:12.8}],
 layout:w=>({nodes:w<560?[[.27,.22],[.73,.22],[.27,.82],[.73,.82]]:[[.17,.2],[.83,.2],[.17,.8],[.83,.8]]}),
 camera:t=>1+.04*ease(seg(t,.3,4.1))*(1-seg(t,4.1,4.8)),
 draw(ctx,w,h,t,s){
  const x=w*.5,y=h*.5,R=Math.min(w*.13,h*.19),amb=s.amb||0;
  const a1=vis(t,0,4.4);
  if(a1>0){const g=ctx.createRadialGradient(x,y,0,x,y,w*.5);g.addColorStop(0,`rgba(10,111,214,${.12*a1})`);g.addColorStop(1,'rgba(10,111,214,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
  const grow=ease(seg(t,4.5,5.4))*(1-seg(t,13.6,14));if(grow<=0)return;
  const a2=vis(t,4.4,8.4);
  if(a2>0){
   ctx.globalAlpha=a2;ctx.setLineDash([3,5]);ctx.lineWidth=1.2;ctx.strokeStyle='rgba(10,111,214,.45)';
   s.layout.nodes.forEach(([nx,ny],i)=>{
    const p=ease(seg(t,5.3+i*.4,5.8+i*.4)),sx=nx*w,sy=ny*h,ang=Math.atan2(sy-y,sx-x),ex=x+Math.cos(ang)*R*1.3,ey=y+Math.sin(ang)*R*1.3;
    if(p>0){ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+(ex-sx)*p,sy+(ey-sy)*p);ctx.stroke();}
   });
   ctx.setLineDash([]);ctx.globalAlpha=1;
  }
  const n=(Math.sin(amb*13)*.5+.5)*(Math.sin(amb*5.3+1)*.5+.5);
  const caller=seg(t,8.8,9.1)*(1-seg(t,10.2,10.5))*(.15+.25*n),a=seg(t,11,11.3)*(1-seg(t,12.9,13.2))*(.45+.55*n),level=Math.max(caller,a);
  ctx.setLineDash([1.5,6]);ctx.lineWidth=1;
  for(let k=1;k<=3;k++){ctx.beginPath();ctx.arc(x,y,R*(1.3+k*.3)*grow,0,TAU);ctx.strokeStyle=`rgba(10,111,214,${(.2-k*.04)*grow})`;ctx.stroke();}
  ctx.setLineDash([]);
  if(level>.01){
   ctx.lineCap='round';ctx.lineWidth=2;
   for(let i=0;i<120;i++){
    const ang=i/120*TAU-Math.PI/2,q=Math.abs(Math.sin(i*.61+amb*6)*Math.cos(i*.23-amb*3.7)),len=3+level*R*.42*q,r0=R*1.12;
    ctx.beginPath();ctx.moveTo(x+Math.cos(ang)*r0,y+Math.sin(ang)*r0);ctx.lineTo(x+Math.cos(ang)*(r0+len),y+Math.sin(ang)*(r0+len));
    ctx.strokeStyle=a>caller?`rgba(10,111,214,${.25+q*.6})`:`rgba(110,130,160,${.2+q*.4})`;ctx.stroke();
   }
   ctx.lineCap='butt';
  }
  if(grow>0)spotlight(ctx,w,h,x,y,amb);orb(ctx,x,y,R*grow*(1+a*.035),amb*1.2,a);
 }
};

/* ---------- API: request, text to speech, speech to text ---------- */
const TEXT=split('ආයුබෝවන්! Your order ships today.');
function tts(ctx,w,h,t){
 const fs=clamp(w*.04,15,26),x0=w*.08,ty=h*.3,wx0=w*.08,wx1=w*.92,wy=h*.66,N=72,bw=(wx1-wx0)/N;
 ctx.font=`500 ${fs}px Inter,"Nirmala UI","Iskoola Pota",sans-serif`;ctx.textBaseline='middle';
 const shown=Math.round(TEXT.length*seg(t,.2,1.4));let x=x0;
 TEXT.forEach((g,i)=>{
  const cw=ctx.measureText(g).width;
  if(i<shown){
   const emit=seg(t,1.5+i*.02,2.3+i*.02);
   ctx.fillStyle=`rgba(11,33,57,${1-emit*.55})`;ctx.fillText(g,x,ty);
   if(emit>0&&emit<1){
    const tx=wx0+(i/TEXT.length)*(wx1-wx0);
    for(let k=0;k<3;k++){
     const p=ease(clamp(emit*1.15-k*.08)),[px,py]=qp([[x+cw/2,ty+fs*.4],[(x+tx)/2+(k-1)*30,(ty+wy)/2-20],[tx+k*4,wy]],p);
     ctx.beginPath();ctx.arc(px,py,1.8,0,TAU);ctx.fillStyle=`rgba(10,111,214,${(1-p)*.9})`;ctx.fill();
    }
   }
  }
  x+=cw;
 });
 if(shown<TEXT.length&&Math.floor(t*3)%2===0){ctx.fillStyle=BLUE;ctx.fillRect(x0+ctx.measureText(TEXT.slice(0,shown).join('')).width+2,ty-fs*.6,1.5,fs*1.2);}
 const build=seg(t,1.9,3.3),play=seg(t,3.5,5.3),H=h*.15;
 ctx.fillStyle='rgba(10,111,214,.15)';ctx.fillRect(wx0,wy-.5,wx1-wx0,1);
 for(let i=0;i<N;i++){
  const f=i/N,v=clamp((build-f)*8);if(v<=0)continue;
  const base=(.22+.78*Math.abs(Math.sin(i*.53)*Math.cos(i*.19+.4)))*Math.sin(Math.PI*f)**.6,near=1-clamp(Math.abs(f-play)*14);
  const bh=Math.max(2,H*base*v*(1+near*.35*Math.sin(t*20+i)));
  ctx.fillStyle=f<play?BLUE:'rgba(10,111,214,.28)';ctx.fillRect(wx0+i*bw+bw*.2,wy-bh,bw*.6,bh*2);
 }
 if(play>0&&play<1){const px=wx0+play*(wx1-wx0);ctx.fillStyle=INK;ctx.fillRect(px-.75,wy-H*1.35,1.5,H*2.7);ctx.beginPath();ctx.arc(px,wy-H*1.35,3.5,0,TAU);ctx.fill();}
}
function stt(ctx,w,h,t,amb=0){
 const x0=w*.08,x1=w*.92,y=h*.32,N=72,bw=(x1-x0)/N,H=h*.1,scan=seg(t,9.9,12.6);
 for(let i=0;i<N;i++){
  const f=i/N,base=(.22+.78*Math.abs(Math.sin(i*.47+1)*Math.cos(i*.17)))*Math.sin(Math.PI*f)**.6,bh=Math.max(2,H*base);
  ctx.fillStyle=f<scan?'rgba(10,111,214,.22)':BLUE;ctx.fillRect(x0+i*bw+bw*.2,y-bh,bw*.6,bh*2);
 }
 if(scan>0&&scan<1){
  const px=x0+scan*(x1-x0);ctx.fillStyle=INK;ctx.fillRect(px-.75,y-H*1.4,1.5,H*2.8);
  for(let k=0;k<6;k++){const p=((amb*1.6+k/6)%1),py=y+H+p*h*.14;ctx.beginPath();ctx.arc(px+Math.sin(k*2+t*3)*8*p,py,1.6,0,TAU);ctx.fillStyle=`rgba(10,111,214,${(1-p)*.8})`;ctx.fill();}
 }
}
const api={
 loop:14,still:8.9,
 chapters:[{at:0,to:4,label:'Request',still:3.6},{at:4,to:9.5,label:'Text to speech',still:8.9},{at:9.5,to:14,label:'Speech to text',still:13.4}],
 draw(ctx,w,h,t,s){
  const a2=vis(t,4,9.5),a3=vis(t,9.5,14);
  if(a2>0){ctx.globalAlpha=a2;tts(ctx,w,h,t-4);}
  if(a3>0){ctx.globalAlpha=a3;stt(ctx,w,h,t,s.amb);}
  ctx.globalAlpha=1;
 }
};

const FILMS={enterprise,agent,api};

/* ---------- typed text, counters and the player ---------- */
function prepType(el){
 const [a,b]=el.dataset.type.split(',').map(Number),full=el.textContent,g=split(full);
 const accent=el.dataset.accent,acc=accent&&full.includes(accent)?split(full.slice(0,full.indexOf(accent))).length:Infinity;
 el.textContent='';
 const shown=document.createElement('span'),caret=document.createElement('i'),rest=document.createElement('span');
 caret.className='ovf-caret';rest.className='ovf-rest';el.append(shown,caret,rest);
 const render=n=>{const head=g.slice(0,Math.min(n,acc)).join(''),tail=n>acc?g.slice(acc,n).join(''):'';shown.innerHTML=esc(head)+(tail?`<em>${esc(tail)}</em>`:'');rest.textContent=g.slice(n).join('');};
 return {el,a,b,len:g.length,render,last:-1};
}
export function mountMotion(win,{section,chapters,onChapter,autoplay=false}={}){
 const host=win.querySelector('[data-film]');if(!host)return {loop:1,setTime(){},stop(){}};
 const film=FILMS[host.dataset.film],canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const timed=[...host.querySelectorAll('[data-on]')].map(el=>({el,on:+el.dataset.on,off:el.dataset.off?+el.dataset.off:Infinity}));
 const typed=[...host.querySelectorAll('[data-type]')].map(prepType);
 const counts=[...host.querySelectorAll('[data-count]')].map(el=>{const [a,b,v]=el.dataset.count.split(',').map(Number);return {el,a,b,v,last:-1};});
 const nodes=[...host.querySelectorAll('[data-node]')];
 const state=film.init?.()||{};
 // autoplay: the film plays and loops by itself like a video while it is on screen.
 // Otherwise story time follows a target (setTime) and the shown time eases toward it.
 // A separate ambient clock keeps orbs, pulses and light softly alive.
 let w=0,h=0,raf=0,prev=null,visible=true,target=reduce.matches?film.still:0,clock=target;
 state.amb=0;
 if(chapters)chapters.innerHTML=film.chapters.map((c,i)=>`<button type="button" data-chapter="${i}" aria-label="Show part ${i+1} of 3: ${c.label}"><i aria-hidden="true"></i><span>${c.label}</span></button>`).join('');
 const chapBtns=chapters?[...chapters.children]:[];
 const paint=()=>{
  const t=clamp(clock,0,film.loop-.001);
  ctx.clearRect(0,0,w,h);film.draw(ctx,w,h,t,state);
  timed.forEach(o=>o.el.classList.toggle('is-on',t>=o.on&&t<o.off));
  typed.forEach(o=>{const n=Math.round(o.len*seg(t,o.a,o.b));if(n!==o.last){o.last=n;o.render(n);}o.el.classList.toggle('is-typing',t>o.a-.4&&t<o.b+.5&&!reduce.matches);});
  counts.forEach(o=>{const n=Math.round(o.v*ease(seg(t,o.a,o.b)));if(n!==o.last){o.last=n;o.el.textContent=n.toLocaleString('en-LK');}});
  win.style.scale=film.camera&&!reduce.matches&&w>=560?film.camera(t).toFixed(4):'';
  section?.style.setProperty('--ov-film',(t/film.loop).toFixed(4));
  chapBtns.forEach((b,i)=>{const c=film.chapters[i],cur=t>=c.at&&t<c.to;b.style.setProperty('--p',seg(t,c.at,c.to).toFixed(3));if(b.getAttribute('aria-current')!==String(cur))b.setAttribute('aria-current',String(cur));});
 };
 const frame=now=>{
  raf=0;const dt=prev===null?0:Math.min(.05,(now-prev)/1000);prev=now;
  if(!host.closest('.h-motion-paused,.ov-paused'))state.amb+=dt;
  const held=host.closest('.h-motion-paused,.ov-paused');
  if(autoplay){if(!held){clock=(clock+dt)%film.loop;target=clock;}}
  else{clock+=(target-clock)*Math.min(1,dt*8);if(Math.abs(target-clock)<.002)clock=target;}
  paint();
  if(visible&&!reduce.matches&&!document.hidden)raf=requestAnimationFrame(frame);else prev=null;
 };
 const kick=()=>{if(!raf&&visible&&!reduce.matches)raf=requestAnimationFrame(frame);};
 const size=()=>{
  const d=Math.min(2,(devicePixelRatio||1)*1.1);
  w=host.clientWidth;h=host.clientHeight;
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);
  if(film.layout){state.layout=film.layout(w,h);nodes.forEach(el=>{const p=state.layout.nodes[+el.dataset.node];el.style.setProperty('--x',`${p[0]*100}%`);el.style.setProperty('--y',`${p[1]*100}%`);});}
  paint();
 };
 const setTime=(t,snap=false)=>{target=clamp(t,0,film.loop-.001);if(snap||reduce.matches)clock=target;paint();kick();};
 const choose=e=>{const b=e.target.closest('[data-chapter]');if(!b)return;const i=+b.dataset.chapter,c=film.chapters[i];if(reduce.matches)return setTime(c.still,true);onChapter?onChapter(c.at+.15):setTime(c.at+.15);};
 const wake=()=>{prev=null;kick();};document.addEventListener('visibilitychange',wake);
 chapters?.addEventListener('click',choose);
 const ro=new ResizeObserver(size);ro.observe(host);
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)kick();});io.observe(host);
 const motion=()=>{if(reduce.matches)setTime(film.still,true);else kick();};reduce.addEventListener('change',motion);
 size();kick();
 return {loop:film.loop,setTime,stop(){cancelAnimationFrame(raf);ro.disconnect();io.disconnect();reduce.removeEventListener('change',motion);document.removeEventListener('visibilitychange',wake);chapters?.removeEventListener('click',choose);win.style.scale='';}};
}

import {mountProductWater} from './product-water.js';

// Sequential fades keep text readable even when scrolling stops mid-transition.
export function scenePresentation(position,index,reduced=false){
 const distance=position-index,active=Math.round(position);
 const t=Math.max(0,Math.min(1,(Math.abs(distance)-.34)/.16));
 const alpha=reduced?Number(index===active):1-t*t*(3-2*t);
 return {alpha,y:reduced?0:-Math.sign(distance)*(1-alpha)*18,active:index===active};
}

// Shared scroll choreography for Creative and Agent. Native scroll stays intact.
export function bindProductScroll(root,{chapters,layers,markers,onFrame=()=>{}}){
 const controller=new AbortController(),{signal}=controller;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),desktop=matchMedia('(min-width: 801px)');
 const journey=root.querySelector('.ps-journey'),intro=root.querySelector('.ps-intro'),art=root.querySelector('.ps-art');
 const water=mountProductWater(root);
 const clamp=n=>Math.max(0,Math.min(1,n));
 const ease=n=>{const t=clamp(n);return t*t*(3-2*t);};
 let opening=0,position=0,targetOpening=0,targetPosition=0,frame=0,lastTime=0,disposed=false;
 const measure=()=>{
  const top=0,height=Math.max(innerHeight,530),center=height*.5;
  targetOpening=clamp((top-journey.getBoundingClientRect().top)/(height*.8));
  const centers=chapters.map(el=>{const r=el.getBoundingClientRect();return r.top+r.height/2;});
  targetPosition=0;
  for(let i=0;i<centers.length-1;i++)if(center>=centers[i])targetPosition=i+clamp((center-centers[i])/(centers[i+1]-centers[i]));
 };
 const render=time=>{
  if(disposed)return;
  frame=0;
  const dt=lastTime?Math.min(time-lastTime,64):16.67;
  lastTime=time;
  const blend=reduced.matches||!desktop.matches?1:1-Math.exp(-dt/110);
  opening+=(targetOpening-opening)*blend;
  position+=(targetPosition-position)*blend;
  const pending=Math.abs(targetOpening-opening)>.0001||Math.abs(targetPosition-position)>.0001;
  if(!pending){opening=targetOpening;position=targetPosition;}
  const reveal=reduced.matches?Number(opening>.5):ease(opening);
  const demoAlpha=1-ease((opening-.06)/.2),sceneAlpha=ease((opening-.28)/.2);
  water.setProgress(opening);
  journey.style.setProperty('--ps-close',`${reveal*50}%`);
  journey.style.setProperty('--ps-copy-alpha',String(1-ease(opening/.65)));
  journey.style.setProperty('--ps-demo-alpha',String(demoAlpha));
  journey.style.setProperty('--ps-art-alpha',String(sceneAlpha));
  journey.style.setProperty('--ps-intro-y',`${reduced.matches?0:-opening*55}px`);
  journey.style.setProperty('--ps-landscape-x',`${reduced.matches?0:-opening*7}%`);
  intro.inert=desktop.matches&&demoAlpha<.05;
  art.inert=!desktop.matches||sceneAlpha<.05;
  intro.setAttribute('aria-hidden',String(intro.inert));
  art.setAttribute('aria-hidden',String(art.inert));
  const active=Math.round(position);
  layers.forEach((el,i)=>{
   const {alpha,y}=scenePresentation(position,i,reduced.matches);
   el.style.opacity=String(alpha);
   el.style.visibility=alpha<.001?'hidden':'visible';
   el.style.transform=`translate3d(0,${y}px,0)`;
   el.setAttribute('aria-hidden',String(i!==active));
  });
  markers.forEach((el,i)=>el.style.transform=`scaleX(${clamp(position-i+1)})`);
  onFrame({position,active,reduced:reduced.matches,hidden:intro.inert});
  if(pending)frame=requestAnimationFrame(render);else lastTime=0;
 };
 const schedule=()=>{measure();if(!frame)frame=requestAnimationFrame(render);};
 const reset=()=>{measure();opening=targetOpening;position=targetPosition;lastTime=0;if(!frame)frame=requestAnimationFrame(render);};
 window.addEventListener('scroll',schedule,{signal,passive:true});
 window.addEventListener('resize',reset,{signal});
 reduced.addEventListener('change',reset,{signal});
 reset();
 return()=>{disposed=true;controller.abort();cancelAnimationFrame(frame);water();};
}

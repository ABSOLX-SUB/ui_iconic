export function mountainScene(){return `<div class="m-scene" aria-hidden="true"><picture><source media="(max-width: 900px)" srcset="assets/editorial/mountain/mobile.webp"><img class="m-poster" src="assets/editorial/mountain/hero.webp" width="1672" height="941" alt="" fetchpriority="high"></picture><div class="m-cloud m-cloud-one"></div><div class="m-cloud m-cloud-two"></div><div class="m-mist"></div><img class="m-meadow" src="assets/editorial/mountain/foreground.webp" width="2172" height="724" alt="" decoding="async"><div class="m-butterfly m-butterfly-one"><i></i><b></b></div><div class="m-butterfly m-butterfly-two"><i></i><b></b></div></div>`;}

export function bindMountain(hero){
 if(!hero)return ()=>{};
 const media=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(pointer:fine)'),button=hero.querySelector('[data-mountain-motion]');
 let paused=media.matches,visible=true;
 const sync=()=>{hero.classList.toggle('m-still',paused||media.matches||!visible||document.hidden);button.setAttribute('aria-pressed',String(paused||media.matches));button.setAttribute('aria-label',media.matches?'Reduced motion':paused?'Resume animation':'Pause animation');button.disabled=media.matches;};
 const toggle=()=>{paused=!paused;sync();};
 const move=e=>{if(paused||media.matches||!fine.matches)return;const box=hero.getBoundingClientRect();hero.style.setProperty('--mx',`${(e.clientX/box.width-.5)*5}px`);hero.style.setProperty('--my',`${((e.clientY-box.top)/box.height-.5)*3}px`);};
 const leave=()=>{hero.style.setProperty('--mx','0px');hero.style.setProperty('--my','0px');};
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:.03});observer.observe(hero);
 const image=hero.querySelector('.m-poster'),failed=()=>hero.classList.add('m-image-failed');image.addEventListener('error',failed);
 button.addEventListener('click',toggle);hero.addEventListener('pointermove',move,{passive:true});hero.addEventListener('pointerleave',leave);media.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);sync();
 return ()=>{observer.disconnect();button.removeEventListener('click',toggle);hero.removeEventListener('pointermove',move);hero.removeEventListener('pointerleave',leave);media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);image.removeEventListener('error',failed);};
}

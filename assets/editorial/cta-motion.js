const actions='.h-button,.h-nav-cta,.h-nav-sales,.hd-duo-primary,.cs-primary,.v-product-cta,.proof-source,.h-final-primary,.h-final-secondary,.r-button';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
document.addEventListener('click',event=>{
 const button=event.target.closest(actions);
 if(!document.body.classList.contains('public-view')||!button||reduced.matches||button.matches(':disabled,[aria-disabled="true"]')||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 const rect=button.getBoundingClientRect(),burst=document.createElement('span');
 burst.className='cta-click-burst';burst.setAttribute('aria-hidden','true');
 burst.style.left=(rect.left+rect.width/2)+'px';burst.style.top=(rect.top+rect.height/2)+'px';
 for(let i=0;i<8;i++){
  const particle=document.createElement('i'),side=i%2?1:-1;
  particle.style.setProperty('--start-x',side*rect.width*.35+'px');
  particle.style.setProperty('--end-x',side*(rect.width*.5+14+(i%3)*9)+'px');
  particle.style.setProperty('--end-y',(i<4?-1:1)*(18+(i%4)*9)+'px');
  particle.style.setProperty('--turn',side*(60+i*25)+'deg');
  particle.style.setProperty('--particle-color',['#0074d9','#78b8f9','#5667ff'][i%3]);
  burst.append(particle);
 }
 document.querySelector('.cta-click-burst')?.remove();
 document.body.append(burst);setTimeout(()=>burst.remove(),700);
},{capture:true});

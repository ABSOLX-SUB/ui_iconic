import {testimonials,card} from '../editorial/testimonials.js';
import {escapeHTML as esc} from '../../core.js';

// Shared design examples, not verified customer endorsements.
export function accountTestimonials(product){
  const items=[...testimonials.filter(item=>item.product.toLowerCase()===product),...testimonials.filter(item=>item.product.toLowerCase()!==product)];
  const columns=[0,1].map(column=>{
    const cards=items.filter((_,index)=>index%2===column).map(card).join('');
    return `<div class="ht-column"><div class="ht-track"><div class="ht-group">${cards}</div><div class="ht-group ht-clone" aria-hidden="true" inert>${cards}</div></div></div>`;
  }).join('');
  return `<section class="ia-testimonials ia-react-wall ia-home-wall" data-account-testimonials aria-label="Sample ${esc(product)} testimonial collection"><div class="ht-wall" tabindex="0" aria-label="Scrolling sample testimonials. Focus or hover to pause.">${columns}</div></section>`;
}

export async function bindAccountTestimonials(page,product,signal){
  const host=page.querySelector('[data-account-testimonials]');
  if(!host)return;
  try{
    const {mountAccountTestimonials}=await import('../vendor/account-testimonials.js');
    if(signal.aborted||!host.isConnected)return;
    const items=[...testimonials.filter(item=>item.product.toLowerCase()===product),...testimonials.filter(item=>item.product.toLowerCase()!==product)];
    const dispose=mountAccountTestimonials(host,items);
    signal.addEventListener('abort',dispose,{once:true});
  }catch(error){console.error('Unable to load testimonial presentation',error);}
}

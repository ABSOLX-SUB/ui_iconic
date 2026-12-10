// Give each ICORENIC voice bar its own motion, including logos mounted by routing.
const selector='.h-logo>svg,.brand>svg,.welcome-wordmark>svg';
function prepare(root){
 const logos=[...(root.matches?.(selector)?[root]:[]),...root.querySelectorAll(selector)];
 for(const logo of logos){
  if(logo.classList.contains('icorenic-voice-mark'))continue;
  const box=logo.viewBox.baseVal, width=box.width||24, height=box.height||24;
  const bars=[.26,.68,.94,.52,.26].map((size,i)=>{
   const path=document.createElementNS('http://www.w3.org/2000/svg','path');
   const x=width*(.12+i*.19),length=height*size;
   path.setAttribute('d',`M${x} ${(height-length)/2}v${length}`);
   path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');
   path.setAttribute('stroke-width',logo.getAttribute('stroke-width')||'1.7');
   path.setAttribute('stroke-linecap','round');return path;
  });
  logo.classList.add('icorenic-voice-mark');logo.replaceChildren(...bars);
 }
}
prepare(document);
new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1)prepare(node);}).observe(document.body,{childList:true,subtree:true});

// Lazy adapter for the user's saved React animation. No simulated listening.
export function mountActivityOrb(host,initial='idle'){
 let state=initial,disposed=false,instance=null;
 import('../vendor/activity-orb.js').then(module=>{
  if(disposed||!host?.isConnected)return;
  host.classList.add('activity-orb-mounted');
  instance=module.mountActivityOrb(host,state);
 }).catch(()=>{}); // The static fallback remains if the optional visual cannot load.
 return {update(next){state=next;instance?.update(next);},destroy(){disposed=true;instance?.destroy();}};
}

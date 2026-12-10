// Decorative product illustrations. These never represent usage or live telemetry.
const drawings={
 agent:'<path d="M32 12v6m-3-6h6"/><rect x="15" y="20" width="34" height="27" rx="10"/><path d="M10 30v9m44-9v9M25 39q7 6 14 0"/><circle cx="25" cy="30" r="1.5"/><circle cx="39" cy="30" r="1.5"/>',
 conversation:'<path d="M36 38H22l-9 7V20a7 7 0 0 1 7-7h23a7 7 0 0 1 7 7v9"/><path d="M33 29h18a5 5 0 0 1 5 5v17l-7-5H33a5 5 0 0 1-5-5v-7a5 5 0 0 1 5-5Z"/><path d="M22 23h18m-5 14h13"/>',
 knowledge:'<path d="M13 18q9-5 19 1 10-6 19-1v29q-10-5-19 0-10-5-19 0Z"/><path d="M32 19v28m-13-20 7 1m-7 7 7 1m12-8 7-1m-7 9 7-1"/>',
 connection:'<rect x="25" y="25" width="14" height="14" rx="4"/><circle cx="13" cy="13" r="5"/><circle cx="51" cy="13" r="5"/><circle cx="13" cy="51" r="5"/><circle cx="51" cy="51" r="5"/><path d="m17 17 8 8m14 0 8-8m-8 22 8 8m-22-8-8 8"/>',
 code:'<path d="m23 19-13 13 13 13m18-26 13 13-13 13m-5-33-8 40"/>',
 audio:'<path d="M12 27v10m8-18v26m8-34v42m8-34v26m8-30v34m8-22v10"/>',
 key:'<circle cx="23" cy="25" r="12"/><path d="m32 34 19 19m-8-8 6-6m-13-1 6-6"/><circle cx="20" cy="22" r="2"/>',
 wallet:'<rect x="10" y="18" width="44" height="32" rx="8"/><path d="M14 18v-3a5 5 0 0 1 5-5h27v8m8 12H41a5 5 0 0 0 0 10h13"/><circle cx="43" cy="35" r="1"/>'
};
export function mountWorkspacePolish(root,{product,route}){
 const cards=[...root.querySelectorAll('.el-agent-overview .ag-metrics>a,.el-api-overview .aw-metrics>section')];
 const kinds=product==='api'?['code','audio','key','wallet']:['agent','conversation','knowledge','connection'];
 cards.forEach((card,index)=>{
  const art=document.createElement('span');art.className='wp-metric-art';art.setAttribute('aria-hidden','true');
  art.innerHTML='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+drawings[kinds[index]]+'</svg>';
  card.classList.add('wp-illustrated');card.append(art);
 });
 // Only the introductory icon moves on entry. Other illustrations respond to intent.
 cards[0]?.querySelector('.wp-metric-art')?.classList.add('wp-intro-art');
 root.dataset.polishRoute=route;
 return ()=>{cards.forEach(card=>{card.classList.remove('wp-illustrated');card.querySelector('.wp-metric-art')?.remove();});delete root.dataset.polishRoute;};
}

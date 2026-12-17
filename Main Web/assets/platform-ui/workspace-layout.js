import {escapeHTML as esc} from '../../core.js';
export const WORKSPACES={
 enterprise:{name:'Enterprise',home:'enterprise',primary:[['enterprise','Overview','home'],['enterprise-customize','Customization brief','settings'],['enterprise-rollout','Deployment & access','shield']],tools:[['product/enterprise','Product information','book'],['contact/enterprise','Contact sales','phone']],tabs:[]},
 agent:{name:'Agent Space',home:'agent-home',primary:[['agent-home','Overview','home'],['agents','Agent builder','agent'],['agent-call','Call agent','phone'],['analytics','Call history','chart']],tools:[['knowledge','Knowledge base','book'],['product-sheets','Product sheets','book'],['documents','Documents','upload'],['knowledge-test','Knowledge test','search'],['records/tickets','Tickets','book'],['records/leads','Leads','agent'],['buyers','Plan requests','chart'],['campaigns','Campaigns','phone'],['integrations','Connections','plug'],['api-mcp','MCP connections','plug'],['developer-hub','Developer API','code']],tabs:[['agent-home','Overview'],['agents','Agents'],['agent-call','Call agent'],['analytics','Call history']]},
 api:{name:'API',home:'developer-hub',primary:[['developer-hub','Overview','home'],['api-keys','API keys','code'],['api-usage','Usage','chart'],['api-logs','Request log','book']],tools:[['api-mcp','MCP connections','plug'],['api-playground','Request builder','code'],['api-settings','Connections','plug'],['balance','Billing','chart']],tabs:[['developer-hub','Overview'],['api-mcp','MCP'],['api-keys','API keys'],['api-usage','Usage'],['api-logs','Request log'],['api-settings','Connections']]}
};
export const SHARED_WORKSPACE_PAGES={'product-catalog':'Function catalog','product-roadmap':'Proposed roadmap',settings:'Workspace settings','language-tools':'Language tools',connections:'Connections',governance:'Governance',usage:'Token usage history',documents:'Documents','knowledge-test':'Knowledge test','product-sheets':'Product sheets',buyers:'Plan requests','try-voice':'Try voice',records:'Records',workspace:'Solution workspace'};
// API pages that use the sky banner layout (api-dashboard.css).
const API_LAYOUT=new Set(['developer-hub','api-mcp','api-keys','api-usage','api-logs','api-settings','api-playground','balance']);
const productKey='icorenic.workspace.product';
export function readWorkspaceProduct(){try{const saved=sessionStorage.getItem(productKey);return Object.hasOwn(WORKSPACES,saved)?saved:'agent';}catch{return 'agent';}}
export function rememberWorkspaceProduct(value){try{sessionStorage.setItem(productKey,value);}catch{}}
export function resolveWorkspaceProduct(route,previous='agent'){
 if(route==='enterprise'||route.startsWith('enterprise-'))return 'enterprise';
 if(route==='buyers')return 'agent';
 if(Object.hasOwn(SHARED_WORKSPACE_PAGES,route)||route==='balance')return Object.hasOwn(WORKSPACES,previous)?previous:'agent';
 if(route.startsWith('api-')||route==='developer-hub')return 'api';
 if(['agent-home','agents','agent','agent-call','analytics','knowledge','integrations','campaigns','workflows','monitoring'].includes(route))return 'agent';
 if(['home','studio','voices','transcribe'].includes(route)||route.startsWith('creator-'))return 'agent';
 return Object.hasOwn(WORKSPACES,previous)?previous:'agent';
}
export function workspaceNav(product,route,icon){if(route==='product-roadmap')route='product-catalog';const item=([id,name,glyph])=>'<a class="nav-item '+(id===route||(route==='agent'&&id==='agents')?'active':'')+'" href="#'+id+'" '+(id===route||(route==='agent'&&id==='agents')?'aria-current="page"':'')+'>'+icon(glyph)+'<span>'+name+'</span></a>';const p=WORKSPACES[product]||WORKSPACES.agent;return p.primary.map(item).join('')+item(['product-catalog','Catalog & roadmap','library'])+'<span class="nav-group-title">'+({enterprise:'Enterprise services',agent:'Build & connect',api:'Developer tools'}[product])+'</span>'+p.tools.map(item).join('');}
export function workspaceCards(items,icon){return '<div class="ws-start-cards">'+items.map(i=>'<a class="ws-start-card" href="#'+esc(i.route)+'"><span class="ws-card-icon">'+icon(i.icon)+'</span><span><strong>'+esc(i.title)+'</strong><small>'+esc(i.description)+'</small></span>'+icon('arrow')+'</a>').join('')+'</div>';}
export function workspaceMetrics(items){return '<div class="ws-metrics">'+items.map(i=>'<a href="#'+esc(i.route)+'"><span>'+esc(i.label)+'</span><strong>'+esc(i.value)+'</strong><small>'+esc(i.note)+'</small></a>').join('')+'</div>';}
export function mountWorkspaceLayout(root,{product,route}){
 const p=WORKSPACES[product]||WORKSPACES.agent;root.classList.add('ws-content');
 // Preserve actual nodes and their listeners when bringing older tools into the shared header.
 const title=root.querySelector('h1');const old=title?.closest('header,.page-heading,.cx-brief-hero');
 if(old){
  const header=document.createElement('header');header.className='ws-page-header';
  const copy=document.createElement('div');copy.className='ws-header-copy';
  const label=document.createElement('span');label.className='ws-eyebrow';label.textContent='ICORENIC '+p.name.toUpperCase();copy.append(label,title);
  const description=old.querySelector('p');if(description)copy.append(description);
  const actions=document.createElement('div');actions.className='ws-header-actions';
  old.querySelectorAll(':scope > button,:scope > a,:scope > label,:scope > .heading-actions > *,:scope > .ag-heading-actions > *,:scope > .aw-actions > *').forEach(action=>actions.append(action));
  header.append(copy,actions);old.replaceWith(header);
  root.querySelectorAll('.aw-tabs').forEach(nav=>nav.remove());

 }
 root.querySelectorAll('.aw-metrics,.ag-metrics').forEach(node=>node.classList.add('ws-metrics'));
 let navigation,back,bar;
 if(product==='api'){
  root.querySelectorAll('.aw-tabs,nav[aria-label="Developer sections"]').forEach(node=>node.remove());
  navigation=document.createElement('nav');navigation.className='el-tabs ws-api-navigation';navigation.setAttribute('aria-label','API sections');
  for(const [id,name] of WORKSPACES.api.tabs){
   const link=document.createElement('a');link.href='#'+id;link.textContent=name;
   if(route===id)link.setAttribute('aria-current','page');navigation.append(link);
  }
  const header=root.querySelector('.ws-page-header');
  if(header&&!API_LAYOUT.has(route))header.after(navigation);else root.prepend(navigation);
  if(route!=='developer-hub'){
   back=document.createElement('a');back.className='ws-api-back';back.href='#developer-hub';back.textContent='← API overview';
   if(header)header.before(back);else navigation.before(back);
  }
  if(API_LAYOUT.has(route)){
   root.classList.add('adx');
   bar=document.createElement('div');bar.className='adx-bar';bar.append(navigation);if(back)bar.append(back);
   if(header)header.before(bar);else root.prepend(bar);
   // On narrow screens the tabs scroll sideways, so keep the current one in view.
   const current=navigation.querySelector('[aria-current]');
   if(current)navigation.scrollLeft=current.offsetLeft-(navigation.clientWidth-current.offsetWidth)/2;
  }
 }
 return ()=>{root.classList.remove('ws-content','adx');navigation?.remove();back?.remove();bar?.remove();};
}



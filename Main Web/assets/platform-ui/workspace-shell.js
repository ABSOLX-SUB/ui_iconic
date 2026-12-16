import {ENTERPRISE_PAGES,enterpriseView,bindEnterprise,enterpriseMailto} from './enterprise.js';
import {catalogView,bindCatalog} from './product-catalog.js';
import {workspaceCards,workspaceMetrics,workspaceNav,readWorkspaceProduct,rememberWorkspaceProduct,resolveWorkspaceProduct,SHARED_WORKSPACE_PAGES,mountWorkspaceLayout} from './workspace-layout.js';
import {API_PAGES} from './api-workspace.js';
import {AGENT_PAGES} from './agent-workspace.js';
import {readCreatorTheme, setCreatorTheme} from './creator-theme.js';


import {mountWorkspacePolish} from './workspace-polish.js';
import {mountActivityOrb} from '../editorial/activity-orb.js';

export function initWorkspaceShell({state,icon,esc,save,toast,startScript,openScript,agentWorkspace,apiWorkspace}){
  let cleanup=()=>{},libraryTab='quickstarts',theme=readCreatorTheme(),product=readWorkspaceProduct();
  const extra={routes:[],views:{},bind:()=>()=>{}};
  const originalTop=document.querySelector('.top-actions').innerHTML;
  const pageNames={...ENTERPRISE_PAGES,settings:'Settings',developers:'Developer API'};
  function afterRender(route){
    cleanup();cleanup=()=>{};
    product=resolveWorkspaceProduct(route,product);
    const isAgent=product==='agent',isApi=product==='api',isEnterprise=product==='enterprise',productName=isEnterprise?'Enterprise':isApi?'API':'Agent Space';
    const active=Object.hasOwn(pageNames,route)||Object.hasOwn(AGENT_PAGES,route)||Object.hasOwn(API_PAGES,route)||Object.hasOwn(SHARED_WORKSPACE_PAGES,route);
    document.body.classList.toggle('workspace-ui',active);
    document.body.classList.toggle('api-workspace',active&&isApi);
    document.body.classList.toggle('agent-workspace',active&&isAgent);
    document.body.classList.toggle('creator-workspace',active);
    if(!active)return;
    rememberWorkspaceProduct(product);document.body.dataset.workspaceProduct=product;document.body.dataset.creativeScreen=product==='creative'?route:'';
    document.body.dataset.creatorTheme=theme;
    const nav=document.querySelector('#side-nav');
    nav.innerHTML=workspaceNav(product,route==='records'?location.hash.slice(1):route,icon);
    const productSwitcher=document.createElement('details');productSwitcher.className='el-product-switcher';
    productSwitcher.innerHTML='<summary><span class="el-product-dot el-dot-'+product+'"></span><strong>ICORENIC '+productName+'</strong><span class="el-switch-label">Switch</span></summary><nav aria-label="Choose your product">'+[['enterprise','enterprise','Enterprise','Custom call centers · Contact sales'],['agent','agent-home','Agent Space','Build and test conversational agents'],['api','developer-hub','API','Connect and build with speech APIs']].map(([id,url,name,desc])=>'<a href="#'+url+'" '+(id===product?'aria-current="page"':'')+'><span class="el-product-dot el-dot-'+id+'"></span><span><strong>ICORENIC '+name+'</strong><small>'+desc+'</small></span></a>').join('')+'</nav>';
    document.querySelector('.sidebar-bottom').append(productSwitcher);
    const banner=document.createElement('a');banner.className='iv-side-banner';
    const bannerCopy=isEnterprise?['enterprise-customize','BUILT AROUND YOUR BUSINESS','Your Enterprise setup.','Configure the scope with our sales team.','Prepare your brief','shield']:isApi?['api-playground','BUILD WITH ICORENIC','From idea to API.','Explore speech requests and code examples.','Open request builder','code']:isAgent?['agents','YOUR NEXT CONVERSATION','Give your business a voice.','Start with an agent and shape its instructions.','Explore agents','agent']:['voices','MEET YOUR NEXT VOICE','Voices made to connect.','Sinhala, Tamil & English. Find your shortlist.','Browse the collection','wave'];
    banner.href='#'+bannerCopy[0];banner.innerHTML='<span class="iv-banner-art" aria-hidden="true">'+icon(bannerCopy[5])+'</span><small>'+bannerCopy[1]+'</small><strong>'+bannerCopy[2]+'</strong><p>'+bannerCopy[3]+'</p><span class="iv-banner-link">'+bannerCopy[4]+' '+icon('arrow')+'</span>';nav.append(banner);
    document.querySelector('#page-name').textContent=SHARED_WORKSPACE_PAGES[route]||API_PAGES[route]||AGENT_PAGES[route]||pageNames[route];
    document.title=`${document.querySelector('#page-name').textContent} · ICORENIC ${productName}`;
    const productLabel=document.createElement('span');productLabel.className='ws-top-product';productLabel.textContent=productName;document.querySelector('#page-name').before(productLabel);
    const root=document.querySelector('#main'),controller=new AbortController(),{signal}=controller;
    const stopEnterprise=bindEnterprise(root);
    const stopTools=extra.bind(route);
    const stopAgent=agentWorkspace.bind(route);
    const stopApi=apiWorkspace.bind(route);
    const top=document.querySelector('.top-actions');
    top.innerHTML=`<button class="search-trigger" data-action="search" aria-label="Search workspace">${icon('search')}<span>Search everything…</span><kbd>Ctrl K</kbd></button><a class="cx-top-link" href="#docs">Docs</a>${isAgent?`<button class="cx-top-link" data-action="new-agent">${icon('plus')} Create agent</button>`:`<a class="cx-top-link" href="#api-playground">${icon('wave')} Create</a>`}<a class="cx-icon" href="${isAgent?'#knowledge':'#api-keys'}" aria-label="${isAgent?'Open knowledge base':'Open assets'}">${icon('library')}</a><a class="ic-credit-status" href="#balance" aria-label="Credits: remaining unavailable, limit unavailable. Billing not connected. Open balance and top-up."><span class="ic-credit-title">Credits <small>Not connected</small></span><span class="ic-credit-values">Remaining <b>—</b><i></i>Limit <b>—</b></span></a><div class="cx-account"><button class="avatar ic-credit-avatar" id="cx-account-button" title="Credit usage unavailable — billing not connected" aria-label="Account and workspace. Credit usage unavailable; billing not connected." aria-expanded="false" aria-controls="cx-account-panel"><svg class="ic-credit-ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-width="2.5"/></svg><span class="ic-avatar-initial">${esc((state.workspace.owner==='Your workspace'?'I':state.workspace.owner).slice(0,1).toUpperCase())}</span></button><div class="cx-account-panel" id="cx-account-panel" hidden><section class="ic-credit-detail"><header><strong>Credit limits</strong><a href="#balance">Manage</a></header><dl><div><dt>Total allowance</dt><dd>—</dd></div><div><dt>Remaining credits</dt><dd>—</dd></div></dl><small>Billing not connected</small></section><div class="cx-account-summary"><small>CURRENT WORKSPACE</small><strong>${esc(state.workspace.name)}</strong><span>Local ${isApi?'API':isAgent?'agent':'creative'} workspace</span></div><div class="cx-account-count"><span>${isAgent?'Saved agents':'Saved scripts'} <b>${isAgent?state.agents.length:state.scripts.length}</b></span><span>${isAgent?'Test transcripts':'API access'} <b id="cx-account-voices">${isAgent?state.calls.length:'Shortlist'}</b></span></div><button class="cw-theme-toggle" id="cw-theme-toggle" type="button"></button><a href="#settings">${icon('settings')} Workspace settings</a>${isAgent?`<a href="#agents">${icon('agent')} My agents</a>`:`<a href="#api-keys">${icon('book')} API keys</a>`}<a href="#pricing">${icon('chart')} Plans & pricing</a><a href="#developer-hub">${icon('code')} API & integrations</a><button data-action="export-workspace">${icon('download')} Export workspace</button><a href="#website">${icon('globe')} Back to website</a><p>Cloud account and usage are not connected.</p></div></div>`;
    if(isApi){
      const create=top.querySelector('a.cx-top-link[href="#api-playground"]');if(create){create.href='#api-playground';create.innerHTML=icon('code')+' Build';}
      const assets=top.querySelector('a.cx-icon');assets.href='#api-keys';assets.setAttribute('aria-label','Manage API keys');assets.innerHTML=icon('shield');
      top.querySelector('.cx-account-count').innerHTML='<span>API environment <b>Development</b></span><span>Service access <b id="cx-account-voices">Not connected</b></span>';
      const projects=top.querySelector('.cx-account-panel a[href="#api-keys"]');projects.href='#api-keys';projects.innerHTML=icon('code')+' API keys';
    }
    if(isEnterprise){
      const create=top.querySelector('a.cx-top-link[href="#api-playground"]');create.href=enterpriseMailto();create.textContent='Contact sales';
      const assets=top.querySelector('a.cx-icon');assets.href='#enterprise-customize';assets.setAttribute('aria-label','Prepare Enterprise requirements');assets.innerHTML=icon('settings');
      top.querySelector('.cx-account-summary span').textContent='Enterprise product preview';
      top.querySelector('.cx-account-count').innerHTML='<span>Access <b>Arranged with sales</b></span><span>Deployment <b id="cx-account-voices">Not provisioned</b></span>';
      const keys=top.querySelector('.cx-account-panel a[href="#api-keys"]');keys.href='#enterprise-customize';keys.innerHTML=icon('book')+' Customization brief';
      const pricing=top.querySelector('.cx-account-panel a[href="#pricing"]');pricing.href=enterpriseMailto();pricing.innerHTML=icon('chart')+' Request a custom quote';
    }
    const themeButton=top.querySelector('#cw-theme-toggle');
    const refreshThemeButton=()=>{themeButton.innerHTML=`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${theme==='dark'?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>':'<path d="M20.8 13A9 9 0 0 1 11 3.2 9 9 0 1 0 20.8 13Z"/>'}</svg><span>${theme==='dark'?'Light mode':'Dark mode'}</span>`;themeButton.setAttribute('aria-label','Switch to '+(theme==='dark'?'light':'dark')+' mode');themeButton.setAttribute('title',themeButton.getAttribute('aria-label'));};
    refreshThemeButton();
    themeButton.addEventListener('click',()=>{theme=theme==='dark'?'light':'dark';setCreatorTheme(theme);refreshThemeButton();},{signal});
    const account=top.querySelector('#cx-account-button'),accountPanel=top.querySelector('#cx-account-panel');
    const closeAccount=()=>{account.setAttribute('aria-expanded','false');accountPanel.hidden=true;};
    account.addEventListener('click',()=>{const open=accountPanel.hidden;top.querySelector('#cx-account-voices').textContent=isEnterprise?'Not provisioned':isApi?'Not connected':isAgent?state.calls.length:'Shortlist';accountPanel.hidden=!open;account.setAttribute('aria-expanded',String(open));},{signal});
    document.addEventListener('click',e=>{if(!e.target.closest('.cx-account'))closeAccount();},{signal});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!accountPanel.hidden){closeAccount();account.focus();}},{signal});
    bindCatalog(root,route,signal);
    const stopLayout=mountWorkspaceLayout(root,{product,route});
    const stopPolish=mountWorkspacePolish(root,{product,route});
    const orbHost=root.querySelector('[data-cw-orb]'),orb=orbHost?mountActivityOrb(orbHost):null;
    document.addEventListener('click',e=>{if(!productSwitcher.contains(e.target))productSwitcher.open=false;},{signal});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&productSwitcher.open){productSwitcher.open=false;productSwitcher.querySelector('summary').focus();}},{signal});
    cleanup=()=>{root.classList.remove('cw-studio-page');controller.abort();productSwitcher.remove();productLabel.remove();stopAgent();stopApi();stopEnterprise();stopPolish();stopLayout();orb?.destroy();stopTools();top.innerHTML=originalTop;};
  }
  return {afterRender,views:{...Object.fromEntries(Object.keys(ENTERPRISE_PAGES).map(route=>[route,()=>enterpriseView(icon,route)])),'product-catalog':()=>catalogView(),'product-roadmap':()=>catalogView(true)},routes:[...Object.entries(ENTERPRISE_PAGES).map(([route,name])=>[route,name,'shield','']),['product-catalog','Function catalog','library',''],['product-roadmap','Proposed roadmap','flow','']],retiredRoutes:[]};
}

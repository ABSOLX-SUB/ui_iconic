import {catalogView,bindCatalog} from './product-catalog.js';
import {workspaceCards,workspaceMetrics,workspaceNav,readWorkspaceProduct,rememberWorkspaceProduct,resolveWorkspaceProduct,SHARED_WORKSPACE_PAGES,mountWorkspaceLayout} from './workspace-layout.js';
import {API_PAGES} from './api-workspace.js';
import {AGENT_PAGES} from './agent-workspace.js';
import {readCreatorTheme, setCreatorTheme} from './creator-theme.js';
import {RETIRED_CREATOR_ROUTES} from './creator-model.js';
import {initCreatorTools} from './creator-tools.js';
import {mountActivityOrb} from '../editorial/activity-orb.js';

const templates = [
  {id:'video',name:'A voice for your video',type:'VIDEO VOICEOVER',icon:'monitor',image:'creative-videos-creator.jpg',description:'Give your next reel a story worth staying for.',text:'හැම කතාවකටම ආරම්භයක් තියෙනවා. අද අපි ඔබව එක්ක යන්නේ අලුත් අත්දැකීමක් සොයාගෙන. අවසානය දක්වා අපිත් එක්ක රැඳී සිටින්න.'},
  {id:'ad',name:'Make your next ad speak',type:'PRODUCT AD',icon:'spark',image:'creative-ads-creator.jpg',description:'Introduce your product. Make the next step clear.',text:'ඔබේ දවසට අලුත් වෙනසක්. ඔබ කැමතිම දේ දැන් ඔබට තවත් සමීපයි. වැඩි විස්තර දැනගන්න අදම අප හා සම්බන්ධ වන්න.'},
  {id:'book',name:'Turn a page into a story',type:'BOOK EXPLAINER',icon:'book',image:'creative-books-creator.jpg',description:'Bring a useful idea to life, one sentence at a time.',text:'අද අපි කතා කරන්නේ ජීවිතයට වැදගත් අදහසක් ගැන. ලොකු වෙනසක් ආරම්භ වෙන්නේ පුංචි පියවරකින්. ඒ පළමු පියවර අදම තබමු.'}
];

export function initCreatorWorkspace({state,icon,esc,save,toast,startScript,openScript,agentWorkspace,apiWorkspace}){
  let cleanup=()=>{},libraryTab='quickstarts',theme=readCreatorTheme(),product=readWorkspaceProduct();
  const extra=initCreatorTools({state,icon,esc,save,toast,startScript,openScript});
  const originalTop=document.querySelector('.top-actions').innerHTML;
  const pageNames={home:'Home','creator-projects':'My projects',studio:'Text to Speech',voices:'Voices',transcribe:'Speech to Text',settings:'Settings',...Object.fromEntries(extra.routes.map(r=>[r[0],r[1]]))};
  const shortcuts=[['studio','Text to speech','wave'],['voices','Voice library','library'],['creator-producer','Script planner','book'],['transcribe','Transcribe','mic'],['creator-voice-cloner','Voice Cloner','mic'],['creator-audiobooks','Audiobooks','book'],['creator-tools','Templates','plus']];
  const projectCards=()=>state.scripts.length?`<div class="cw-project-grid">${[...state.scripts].sort((a,b)=>new Date(b.updated)-new Date(a.updated)).map(s=>`<button class="cw-project" data-cw-project="${esc(s.id)}">${icon('wave')}<strong>${esc(s.title)}</strong><span>${esc(s.language==='si'?'Sinhala':s.language==='ta'?'Tamil':'English')} · ${s.text.length} characters</span><small>Edited ${esc(new Date(s.updated).toLocaleDateString('en-GB',{day:'numeric',month:'short'}))}</small></button>`).join('')}</div>`:`<div class="cw-empty">${icon('book')}<h3>Your next creation starts here.</h3><p>Save a script in Speech Studio and it will appear here.</p><a href="#studio" class="cw-button">Create a script</a></div>`;
  const quickstarts=()=>`<div class="cw-quickstarts">${templates.map(t=>`<button class="cw-template" data-cw-template="${t.id}"><div class="cw-template-art"><img src="assets/editorial/${t.image}" alt="" loading="lazy"><span>${icon(t.icon)}</span></div><div class="cw-template-copy"><small>${t.type}</small><h3>${t.name}</h3><p>${t.description}</p><span class="cw-template-language">සිංහල · Sinhala script</span></div></button>`).join('')}</div>`;
  function home(){return `<div class="cw-home el-home"><section class="el-create"><h1>What would you like to create?</h1><form id="cw-compose"><div class="el-prompt"><span class="el-prompt-art" aria-hidden="true"></span><label class="sr-only" for="cw-script">Your script</label><textarea id="cw-script" rows="1" maxlength="1000" placeholder="Write a voiceover, tell a story, bring an idea to life…" required></textarea><button type="submit" aria-label="Open script in Speech Studio">${icon('arrow')}</button></div><div class="el-prompt-options"><label class="sr-only" for="iv-script-language">Script language</label><select id="iv-script-language"><option value="si">සිංහල · Sinhala</option><option value="ta">தமிழ் · Tamil</option><option value="en">English</option></select><span id="cw-count">0 / 1,000</span><span>Continue in Speech Studio</span></div></form></section>
  <nav class="el-shortcuts" aria-label="Creative tools">${shortcuts.map(([r,t,i])=>`<a href="#${r}"><span>${icon(i)}</span>${t}</a>`).join('')}</nav>
  <section class="el-promotion" aria-label="Workspace highlights"><div class="el-banner cr-home-banner" data-el-slide="0"><ul><li>Voices close to home</li><li>Sinhala, Tamil and English</li><li>For stories, lessons and conversations</li></ul><section><h2>Your words. A voice of their own.</h2><p>Find the sound for your next idea.</p><div><a href="#voices" class="el-banner-primary">Explore voices</a><a href="#studio">Open Speech Studio ${icon('arrow')}</a></div></section><div class="cr-banner-orbs" aria-hidden="true"><i></i><i></i><i></i></div></div><div class="el-banner el-banner-green" data-el-slide="1" hidden><span>BUILD YOUR NEXT CONVERSATION</span><h2>A familiar voice for your business.</h2><p>Create an agent, add your knowledge, and try a conversation.</p><div><a href="#agents" class="el-banner-primary">Explore agents</a><a href="#agent-call">Try an agent ${icon('arrow')}</a></div></div><div class="el-banner el-banner-neutral" data-el-slide="2" hidden><span>START WITH YOUR STORY</span><h2>A little inspiration goes a long way.</h2><p>Ready-to-edit Sinhala scripts for videos, ads, and storytelling.</p><div><a href="#creator-tools" class="el-banner-primary">Browse templates</a><a href="#creator-producer">Plan your script ${icon('arrow')}</a></div></div><div class="el-banner-dots" role="group" aria-label="Choose a highlight">${['Voice collection','Agent workspace','Script templates'].map((t,i)=>`<button data-el-banner="${i}" aria-label="${t}" aria-pressed="${i===0}"></button>`).join('')}</div></section>
  <section class="cw-library"><div class="cw-library-head"><div role="tablist" aria-label="Your creations"><button role="tab" id="cw-recents" aria-controls="cw-library-panel" aria-selected="${libraryTab==='recents'}" data-cw-tab="recents">Recents</button><button role="tab" id="cw-quickstarts" aria-controls="cw-library-panel" aria-selected="${libraryTab==='quickstarts'}" data-cw-tab="quickstarts">Quickstarts</button></div><a href="#creator-projects">All projects ${icon('arrow')}</a></div><div id="cw-library-panel" role="tabpanel" aria-labelledby="cw-${libraryTab}">${libraryTab==='quickstarts'?quickstarts():projectCards()}</div></section></div>`;}
  function projects(){return `<div class="cw-projects-page cr-projects"><section class="cr-project-intro"><h1>What would you like to create?</h1><a class="cr-project-prompt" href="#creator-producer">${icon('plus')} Plan a voiceover, a story, or your next chapter… ${icon('arrow')}</a></section><div class="cx-section-label"><h2>Start with a template</h2><a href="#creator-tools">Explore templates ${icon('arrow')}</a></div>${quickstarts()}<div class="cr-project-toolbar"><div class="cx-tabs"><span class="cx-tab-current">My projects</span></div><div><a href="#creator-assets" class="cr-outline">${icon('upload')} Upload</a><button class="cw-button" data-cx-new-script>${icon('plus')} New project</button></div></div><label class="cx-search">${icon('search')}<input id="cr-project-search" aria-label="Search projects" placeholder="Search recent projects…"></label><div class="cr-project-list">${projectCards()}</div><p id="cr-project-empty" hidden>No projects match your search.</p><p class="cw-storage-note">Scripts saved on this device.</p></div>`;}
  function afterRender(route){
    cleanup();cleanup=()=>{};
    product=resolveWorkspaceProduct(route,product);
    const isAgent=product==='agent',isApi=product==='api',productName=isApi?'API':isAgent?'Agent':'Creative';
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
    productSwitcher.innerHTML='<summary><span class="el-product-dot el-dot-'+product+'"></span><strong>ICORENIC '+productName+'</strong><span class="el-switch-label">Switch</span></summary><nav aria-label="Choose your product">'+[['creative','home','Creative','Create and manage voice content'],['agent','agent-home','Agent','Build and test conversational agents'],['api','developer-hub','API','Connect and build with speech APIs']].map(([id,url,name,desc])=>'<a href="#'+url+'" '+(id===product?'aria-current="page"':'')+'><span class="el-product-dot el-dot-'+id+'"></span><span><strong>ICORENIC '+name+'</strong><small>'+desc+'</small></span></a>').join('')+'</nav>';
    document.querySelector('.sidebar-bottom').append(productSwitcher);
    const banner=document.createElement('a');banner.className='iv-side-banner';
    const bannerCopy=isApi?['api-playground','BUILD WITH ICORENIC','From idea to API.','Explore speech requests and code examples.','Open request builder','code']:isAgent?['agents','YOUR NEXT CONVERSATION','Give your business a voice.','Start with an agent and shape its instructions.','Explore agents','agent']:['voices','MEET YOUR NEXT VOICE','Voices made to connect.','Sinhala, Tamil & English. Find your shortlist.','Browse the collection','wave'];
    banner.href='#'+bannerCopy[0];banner.innerHTML='<span class="iv-banner-art" aria-hidden="true">'+icon(bannerCopy[5])+'</span><small>'+bannerCopy[1]+'</small><strong>'+bannerCopy[2]+'</strong><p>'+bannerCopy[3]+'</p><span class="iv-banner-link">'+bannerCopy[4]+' '+icon('arrow')+'</span>';if(isApi || route==='studio' || route==='transcribe'){
  const speechNav=document.createElement('div');
  speechNav.style.cssText='display:grid;gap:6px;padding:12px 8px;';

  const label=document.createElement('small');
  label.textContent='SPEECH TOOLS';
  speechNav.append(label);

  for(const [destination,title,symbol] of [
    ['studio','Text to Speech','wave'],
    ['transcribe','Speech to Text','mic']
  ]){
    const item=document.createElement('a');
    item.href='#'+destination;
    item.className='cx-top-link';
    item.style.cssText='display:flex;align-items:center;gap:8px;padding:8px;';
    item.innerHTML=icon(symbol)+'<span>'+title+'</span>';

    if(route===destination){
      item.setAttribute('aria-current','page');
      item.style.fontWeight='600';
    }

    speechNav.append(item);
  }

  nav.append(speechNav);
}
nav.append(banner);
    document.querySelector('#page-name').textContent=SHARED_WORKSPACE_PAGES[route]||API_PAGES[route]||AGENT_PAGES[route]||pageNames[route];
    document.title=`${document.querySelector('#page-name').textContent} · icorenic ${productName}`;
    const productLabel=document.createElement('span');productLabel.className='ws-top-product';productLabel.textContent=productName;document.querySelector('#page-name').before(productLabel);
    const root=document.querySelector('#main'),controller=new AbortController(),{signal}=controller;
    const stopTools=extra.bind(route);
    const stopAgent=agentWorkspace.bind(route);
    const stopApi=apiWorkspace.bind(route);
    const top=document.querySelector('.top-actions');
    top.innerHTML=`<button class="search-trigger" data-action="search" aria-label="Search workspace">${icon('search')}<span>Search everything…</span><kbd>Ctrl K</kbd></button><a class="cx-top-link" href="#docs">Docs</a>${isAgent?`<button class="cx-top-link" data-action="new-agent">${icon('plus')} Create agent</button>`:`<a class="cx-top-link" href="#studio">${icon('wave')} Create</a>`}<a class="cx-icon" href="${isAgent?'#knowledge':'#creator-assets'}" aria-label="${isAgent?'Open knowledge base':'Open assets'}">${icon('library')}</a><a class="ic-credit-status" href="#balance" aria-label="Credits: remaining unavailable, limit unavailable. Billing not connected. Open balance and top-up."><span class="ic-credit-title">Credits <small>Not connected</small></span><span class="ic-credit-values">Remaining <b>—</b><i></i>Limit <b>—</b></span></a><div class="cx-account"><button class="avatar ic-credit-avatar" id="cx-account-button" title="Credit usage unavailable — billing not connected" aria-label="Account and workspace. Credit usage unavailable; billing not connected." aria-expanded="false" aria-controls="cx-account-panel"><svg class="ic-credit-ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-width="2.5"/></svg><span class="ic-avatar-initial">${esc((state.workspace.owner==='Your workspace'?'I':state.workspace.owner).slice(0,1).toUpperCase())}</span></button><div class="cx-account-panel" id="cx-account-panel" hidden><section class="ic-credit-detail"><header><strong>Credit limits</strong><a href="#balance">Manage</a></header><dl><div><dt>Total allowance</dt><dd>—</dd></div><div><dt>Remaining credits</dt><dd>—</dd></div></dl><small>Billing not connected</small></section><div class="cx-account-summary"><small>CURRENT WORKSPACE</small><strong>${esc(state.workspace.name)}</strong><span>Local ${isApi?'API':isAgent?'agent':'creative'} workspace</span></div><div class="cx-account-count"><span>${isAgent?'Saved agents':'Saved scripts'} <b>${isAgent?state.agents.length:state.scripts.length}</b></span><span>${isAgent?'Test transcripts':'Saved voices'} <b id="cx-account-voices">${isAgent?state.calls.length:'Shortlist'}</b></span></div><button class="cw-theme-toggle" id="cw-theme-toggle" type="button"></button><a href="#settings">${icon('settings')} Workspace settings</a>${isAgent?`<a href="#agents">${icon('agent')} My agents</a>`:`<a href="#creator-projects">${icon('book')} My projects</a>`}<a href="#pricing">${icon('chart')} Plans & pricing</a><a href="#developer-hub">${icon('code')} API & integrations</a><button data-action="export-workspace">${icon('download')} Export workspace</button><a href="#website">${icon('globe')} Back to website</a><p>Cloud account and usage are not connected.</p></div></div>`;
    if(isApi){
      const create=top.querySelector('a.cx-top-link[href="#studio"]');if(create){create.href='#api-playground';create.innerHTML=icon('code')+' Build';}
      const assets=top.querySelector('a.cx-icon');assets.href='#api-keys';assets.setAttribute('aria-label','Manage API keys');assets.innerHTML=icon('shield');
      top.querySelector('.cx-account-count').innerHTML='<span>API environment <b>Development</b></span><span>Service access <b id="cx-account-voices">Not connected</b></span>';
      const projects=top.querySelector('a[href="#creator-projects"]');projects.href='#api-keys';projects.innerHTML=icon('code')+' API keys';
    }
    const themeButton=top.querySelector('#cw-theme-toggle');
    const refreshThemeButton=()=>{themeButton.innerHTML=`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${theme==='dark'?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>':'<path d="M20.8 13A9 9 0 0 1 11 3.2 9 9 0 1 0 20.8 13Z"/>'}</svg><span>${theme==='dark'?'Light mode':'Dark mode'}</span>`;themeButton.setAttribute('aria-label','Switch to '+(theme==='dark'?'light':'dark')+' mode');themeButton.setAttribute('title',themeButton.getAttribute('aria-label'));};
    refreshThemeButton();
    themeButton.addEventListener('click',()=>{theme=theme==='dark'?'light':'dark';setCreatorTheme(theme);refreshThemeButton();},{signal});
    const account=top.querySelector('#cx-account-button'),accountPanel=top.querySelector('#cx-account-panel');
    const closeAccount=()=>{account.setAttribute('aria-expanded','false');accountPanel.hidden=true;};
    account.addEventListener('click',()=>{const open=accountPanel.hidden;top.querySelector('#cx-account-voices').textContent=isApi?'Not connected':isAgent?state.calls.length:'Shortlist';accountPanel.hidden=!open;account.setAttribute('aria-expanded',String(open));},{signal});
    document.addEventListener('click',e=>{if(!e.target.closest('.cx-account'))closeAccount();},{signal});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!accountPanel.hidden){closeAccount();account.focus();}},{signal});
    if(route==='studio'){
      root.classList.add('cw-studio-page');
      root.querySelector(':scope > .page-heading')?.remove();
      root.insertAdjacentHTML('afterbegin',`<header class="cr-studio-toolbar"><span>Text to Speech</span><button class="cr-outline" data-action="save-script">${icon('save')} Save project</button></header>`);
      root.querySelector(':scope > .panel.section-gap')?.remove();
      const projectsTitle=root.querySelector('.section-title h2');if(projectsTitle)projectsTitle.textContent='Saved projects';
      const download=root.querySelector('[data-action="download-audio"]');
      if(download){download.classList.add('cw-download');root.querySelector('.studio-player').append(download);}
      root.querySelectorAll('[data-action="delete-script"]').forEach(button=>{button.classList.add('cw-delete');button.setAttribute('aria-label','Delete '+button.closest('tr').querySelector('td').textContent);button.innerHTML=icon('trash')+'<span>Delete</span>';});

      const settings=root.querySelector('.studio-settings');
      if(settings)settings.insertAdjacentHTML('afterbegin','<a class="iv-studio-library" href="#voices"><span>'+icon('library')+'</span><strong>Find your voice<small>Sinhala · Tamil · English</small></strong>'+icon('arrow')+'</a>');
      if(settings){const title=settings.querySelector('.panel-title');title.innerHTML='<h3>Settings</h3><a href="#creator-projects">Saved projects ↗</a>';
        const advanced=document.createElement('details');advanced.className='cx-advanced';advanced.innerHTML='<summary>Advanced settings</summary>';
        for(const selector of ['#pitch','[name=studio-pause]','[name=studio-format]']){const field=settings.querySelector(selector)?.closest('.field');if(field)advanced.append(field);}
        advanced.insertAdjacentHTML('beforeend','<a class="cw-pronunciation" href="#language-tools">Pronunciation dictionary <span aria-hidden="true">↗</span></a>');
        settings.insertBefore(advanced,settings.querySelector('.notice'));
      }
    }
    if(route==='studio'){
      const history=document.createElement('details');history.className='cr-studio-history';history.innerHTML='<summary>Saved projects</summary>';
      const heading=root.querySelector(':scope > .section-title');if(heading){let next=heading.nextElementSibling;if(next)history.append(next);heading.remove();root.append(history);}
    }
    bindCatalog(root,route,signal);
    const stopLayout=mountWorkspaceLayout(root,{product,route});
    const orbHost=root.querySelector('[data-cw-orb]'),orb=orbHost?mountActivityOrb(orbHost):null;
    document.addEventListener('click',e=>{if(!productSwitcher.contains(e.target))productSwitcher.open=false;},{signal});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&productSwitcher.open){productSwitcher.open=false;productSwitcher.querySelector('summary').focus();}},{signal});
    root.addEventListener('click',e=>{
      const bannerButton=e.target.closest('[data-el-banner]');if(bannerButton){root.querySelectorAll('[data-el-slide]').forEach(s=>s.hidden=s.dataset.elSlide!==bannerButton.dataset.elBanner);root.querySelectorAll('[data-el-banner]').forEach(b=>b.setAttribute('aria-pressed',String(b===bannerButton)));}

      const template=e.target.closest('[data-cw-template]');
      if(template){const t=templates.find(t=>t.id===template.dataset.cwTemplate);if(t)startScript({title:t.name,text:t.text,language:'si'});}
      if(e.target.closest('[data-cx-new-script]'))startScript({title:'Untitled voice project',text:'',language:'si'});
      const project=e.target.closest('[data-cw-project]');if(project)openScript(project.dataset.cwProject);
      const tab=e.target.closest('[data-cw-tab]');if(tab){libraryTab=tab.dataset.cwTab;root.querySelectorAll('[data-cw-tab]').forEach(b=>b.setAttribute('aria-selected',String(b===tab)));const panel=root.querySelector('#cw-library-panel');panel.setAttribute('aria-labelledby',tab.id);panel.innerHTML=libraryTab==='quickstarts'?quickstarts():projectCards();}
    },{signal});
    root.querySelector('.cw-library [role=tablist]')?.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=[...root.querySelectorAll('[data-cw-tab]')],index=tabs.indexOf(document.activeElement);const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[next].focus();tabs[next].click();},{signal});
    root.querySelector('#cr-project-search')?.addEventListener('input',e=>{const rows=[...root.querySelectorAll('.cr-project-list .cw-project')];rows.forEach(r=>r.hidden=!r.querySelector('strong').textContent.toLowerCase().includes(e.target.value.trim().toLowerCase()));root.querySelector('#cr-project-empty').hidden=!rows.length||rows.some(r=>!r.hidden);},{signal});
    root.querySelector('#cw-script')?.addEventListener('input',e=>{root.querySelector('#cw-count').textContent=`${e.target.value.length} / 1,000`;},{signal});
    root.querySelector('#cw-compose')?.addEventListener('submit',e=>{e.preventDefault();const text=root.querySelector('#cw-script').value.trim();if(!text)return;startScript({title:'Untitled voice project',text,language:root.querySelector('#iv-script-language')?.value||'si'});},{signal});
    cleanup=()=>{root.classList.remove('cw-studio-page');controller.abort();productSwitcher.remove();productLabel.remove();stopAgent();stopApi();stopLayout();orb?.destroy();stopTools();top.innerHTML=originalTop;};
  }
  return {home,projects,afterRender,views:{...extra.views,'product-catalog':()=>catalogView(),'product-roadmap':()=>catalogView(true)},routes:[...extra.routes,['product-catalog','Function catalog','library',''],['product-roadmap','Proposed roadmap','flow','']],retiredRoutes:RETIRED_CREATOR_ROUTES};
}

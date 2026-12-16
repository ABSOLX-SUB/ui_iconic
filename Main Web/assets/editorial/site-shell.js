import {siteNav} from './site-chrome.js';
import {bindScrollNavigation} from './scroll-navigation.js';
import {mountVoiceChat} from './voice-chat.js';

let controller;
const nextSteps={
  products:['Build your next customer conversation.','Explore agents','product/agents'],
  product:['Connect your business.','Open Agent Space','agent-home'],
  solutions:['Your business. Your conversation.','Meet the call agents','product/agents'],
  solution:['Let’s make the next conversation count.','Explore call agents','product/agents'],
  pricing:['Start with a little hello.','Try an agent','agent-call'],
  'voice-samples':['Found your kind of voice?','Open Speech Studio','studio'],
  'call-center':['Hear how a conversation could work.','Try the demo','call-demo'],
  faq:['Have something else in mind?','Talk to us','contact']
};

// One public shell, regardless of which page module owns the content.
export function mountSiteShell(route){
  controller?.abort();controller=new AbortController();
  const {signal}=controller,body=document.body,main=document.querySelector('#main');
  const home=route==='website',pub=body.classList.contains('public-view');
  const creative=Boolean(main.querySelector('.cr-page'));
  body.classList.toggle('site-creative',creative);
  const agent=Boolean(main.querySelector('.ap-page'));body.classList.toggle('site-agent',agent);
  const api=Boolean(main.querySelector('.apix-page'));body.classList.toggle('site-api',api);
  const solutionPage=main.querySelector('.sl-page');body.classList.toggle('site-solutions',Boolean(solutionPage));
  const resourcePage=main.querySelector('.rp-page');body.classList.toggle('site-resources',Boolean(resourcePage));
  const pricingPage=main.querySelector('.pr-page');body.classList.toggle('site-pricing',Boolean(pricingPage));
  if(pricingPage){document.title='Pricing — ICORENIC';document.querySelector('#page-name').textContent='Pricing';document.querySelector('#route-announcement').textContent='Pricing loaded';}
  if(resourcePage){const title=resourcePage.dataset.resourceTitle;document.title=title+' — ICORENIC';document.querySelector('#page-name').textContent=title;document.querySelector('#route-announcement').textContent=title+' loaded';}
  if(solutionPage){const title=solutionPage.dataset.slTitle||'Solutions';document.title=title+' — ICORENIC';document.querySelector('#page-name').textContent=title;document.querySelector('#route-announcement').textContent=title+' loaded';}
  if(api){document.title='API — ICORENIC';document.querySelector('#page-name').textContent='API';document.querySelector('#route-announcement').textContent='API loaded';}
  if(agent&&!api){document.title='Agent Space — ICORENIC';document.querySelector('#page-name').textContent='Agent Space';document.querySelector('#route-announcement').textContent='Agent Space loaded';}
  if(main.querySelector('.ep-page')){document.title='Enterprise — ICORENIC';document.querySelector('#page-name').textContent='Enterprise';document.querySelector('#route-announcement').textContent='Enterprise loaded';}
  if(creative){document.title='Creative — ICORENIC';document.querySelector('#page-name').textContent='Creative';document.querySelector('#route-announcement').textContent='Creative loaded';}
  body.classList.toggle('site-inner',pub&&!home);
  body.classList.toggle('site-hero-nav',pub&&(home||creative||agent||api||resourcePage||pricingPage||Boolean(main.querySelector('.sl-overview-hero,.sl-hero,.slx-hero'))));
  body.classList.toggle('site-workspace',!pub);
  body.classList.toggle('site-auth',pub&&['sign-in','sign-up','reset-password','update-password','sign-out'].includes(route));
  const nav=document.querySelector('#public-nav');
  if(pub&&!home){
    nav.innerHTML=siteNav();
    const accountProduct=creative?'creative':agent?'agent':api?'api':null;
    if(accountProduct)nav.querySelectorAll('a[href="#sign-in"]').forEach(a=>a.href='#sign-in/'+accountProduct);
    nav.classList.remove('h-menu-open');
    nav.classList.add('h-nav-solid');
    nav.querySelectorAll('a').forEach(a=>{if(a.hash===location.hash)a.setAttribute('aria-current','page');});
    const toggle=nav.querySelector('.h-menu-button'),menu=nav.querySelector('#h-mobile-menu');
    toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Close website menu':'Open website menu');menu.hidden=!open;nav.classList.toggle('h-menu-open',open);},{signal});
  }
  if(pub){
    bindScrollNavigation(nav,signal);
    if(!body.classList.contains('site-auth'))mountVoiceChat(signal);
    const dropdowns=[...nav.querySelectorAll('.h-desktop-nav>.h-nav-dropdown')];
    const hoverMenu=matchMedia('(hover:hover) and (pointer:fine) and (min-width:1200px)');
    let closeTimer;
    const cancelClose=()=>clearTimeout(closeTimer);
    const positionMenu=dropdown=>{
      const panel=dropdown.querySelector('.h-dropdown-panel');
      if(panel.classList.contains('h-solutions-panel'))return;
      const bounds=nav.getBoundingClientRect(),trigger=dropdown.querySelector('summary').getBoundingClientRect();
      const left=Math.max(16,Math.min(trigger.left-bounds.left-20,bounds.width-panel.offsetWidth-16));
      panel.style.setProperty('--nav-panel-left',`${left}px`);
    };
    const openMenu=dropdown=>{cancelClose();dropdowns.forEach(d=>d.open=d===dropdown);positionMenu(dropdown);};
    dropdowns.forEach(dropdown=>{
      dropdown.addEventListener('pointerenter',event=>{if(hoverMenu.matches&&event.pointerType==='mouse')openMenu(dropdown);},{signal});
      dropdown.addEventListener('pointerleave',event=>{if(!hoverMenu.matches||event.pointerType!=='mouse')return;cancelClose();closeTimer=setTimeout(()=>{dropdown.open=false;},180);},{signal});
      dropdown.addEventListener('toggle',()=>{if(!dropdown.open)return;dropdowns.forEach(d=>{if(d!==dropdown)d.open=false;});positionMenu(dropdown);},{signal});
      dropdown.querySelector('summary').addEventListener('click',event=>{if(hoverMenu.matches&&event.detail>0){event.preventDefault();openMenu(dropdown);}},{signal});
      dropdown.addEventListener('focusout',event=>{if(!dropdown.contains(event.relatedTarget)){cancelClose();dropdown.open=false;}},{signal});
    });
    signal.addEventListener('abort',cancelClose,{once:true});
    window.addEventListener('resize',()=>dropdowns.filter(d=>d.open).forEach(positionMenu),{signal,passive:true});
    document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;nav.querySelectorAll('details[open]').forEach(d=>d.open=false);const toggle=nav.querySelector('.h-menu-button');if(toggle?.getAttribute('aria-expanded')==='true'){toggle.click();toggle.focus();}},{signal});
    document.addEventListener('click',e=>{
      nav.querySelectorAll('details[open]').forEach(d=>{if(!d.contains(e.target))d.open=false;});
      if(e.target.closest('[data-site-top]'))window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
    },{signal});
    const footer=main.querySelector('.h-footer');
    if(!home&&footer){
      // Keep the footer outside narrow article/form containers.
      main.append(footer);
      const next=main.querySelector('.en-page')||creative||agent||api||solutionPage||resourcePage||pricingPage?null:nextSteps[route];
      if(next){const section=document.createElement('section');section.className='site-next';section.innerHTML=`<div><span class="h-kicker">LOCAL VOICES. CLOSER CONNECTIONS.</span><h2>${next[0]}</h2><a class="h-button h-button-light" href="#${next[2]}">${next[1]}</a></div>`;footer.before(section);}
    }
    if(body.classList.contains('site-auth')){
      const form=main.querySelector('.suite-auth');
      if(form){const art=document.createElement('aside');art.className='site-account-art';art.setAttribute('aria-label','Colombo, Sri Lanka');art.innerHTML='<span class="h-kicker">THE VOICE OF POSSIBILITY</span><h2>Local voices.<br>Closer connections.</h2><p>Sinhala · Tamil · English</p>';form.after(art);form.parentElement.classList.add('site-account-layout');}
    }
  }
}

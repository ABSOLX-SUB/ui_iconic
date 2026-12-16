import {createAgentOperations} from './agent-operations.js';
import {createWelcome} from './onboarding.js';
import {createActivityController} from './call-activity.js';
import {createCRMController} from './connections.js';
import {createWorkController,workspaceNav,allWorkspaceNav,menuEditor} from './operations.js';
import {normalizeLayout,layoutEditor} from './overview-layout.js';
import {createAssistant} from './assistant.js';
import {authConfigured,getAuthClient,connect,dashboard,save,request} from './api.js';
import {shell,authPage,icon,modalHeader,badge} from './views.js';
import {esc,navigation,routeName,roles,canManage,date,csv,brandTheme} from './model.js';

const root=document.querySelector('#app'),modal=document.querySelector('#modal'),notice=document.querySelector('#notice');
const state={route:routeName(location.hash),workspaces:[],data:null,error:''};
let busy=false,version=0,noticeTimer,layoutDraft=null;
const previewId=new URLSearchParams(location.search).get('preview')||'';
let selectedDepartment='';
let sampleMode=false;
const assistant=createAssistant();
const welcome=createWelcome({root,request,getAuthClient,authConfigured,load,stopAssistant:()=>assistant.update(null)});
document.addEventListener('click',e=>welcome.click(e));
document.addEventListener('submit',e=>welcome.submit(e));
const workController=createWorkController({request,getData:()=>state.data,getRoute:()=>state.route,render,reload:()=>load(state.data.workspace.org_id),show,close:()=>modal.close(),notice:toast});
document.addEventListener('click',e=>void workController.click(e));
const activityController=createActivityController({getData:()=>state.data,request,show,close:()=>modal.close(),notice:toast,render,admin:!!previewId});
document.addEventListener('click',e=>void activityController.click(e));
document.addEventListener('submit',e=>void activityController.submit(e));
document.addEventListener('change',e=>void activityController.change(e));
const agentOperations=createAgentOperations({getData:()=>state.data,request,show,notice:toast,admin:!!previewId});
document.addEventListener('click',e=>agentOperations.click(e));
document.addEventListener('submit',e=>void agentOperations.submit(e));
document.addEventListener('reset',e=>agentOperations.reset(e));
const crmController=createCRMController({getData:()=>state.data,request,show,reload:()=>load(state.data.workspace.org_id),notice:toast,close:()=>modal.close()});
document.addEventListener('click',e=>void crmController.click(e));
document.addEventListener('submit',e=>void crmController.submit(e));
document.addEventListener('change',e=>workController.change(e));
document.addEventListener('submit',e=>void workController.submit(e));
// The invitation secret stays in memory, not local storage, query strings or reports.
let invitation=new URLSearchParams(location.hash.slice(1)).get('invitation')||'';
if(invitation){history.replaceState(null,'',location.pathname+location.search+'#overview');state.route='overview';}
function toast(text){notice.textContent=text;notice.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.hidden=true,6500);}
function render(){if(welcome.active())return;if(state.data){const theme=brandTheme(state.data.branding);document.body.classList.toggle('company-branded',!!state.data.branding.brand_enabled);for(const [key,value] of Object.entries(theme))document.body.style.setProperty('--brand-'+key,value);root.innerHTML=shell(state);root.querySelector('.nav-item.active')?.scrollIntoView({block:'nearest',inline:'center'});assistant.update(state.data);document.title=allWorkspaceNav().find(n=>n[0]===state.route)[1]+' · ICORENIC Workspace';}}
function show(title,body,sub=''){modal.classList.toggle('layout-customizer',title==='Customize overview');modal.classList.toggle('menu-customizer',title==='Customize dashboard');modal.innerHTML=modalHeader(title,sub)+`<div class="modal-body">${body}</div>`;if(!modal.open)modal.showModal();}
function errorMessage(message){const target=modal.querySelector('[data-form-status]');if(target)target.textContent=message;else toast(message);}
async function run(fn){if(busy)return;busy=true;const buttons=[...modal.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);modal.setAttribute('aria-busy','true');try{await fn();}catch(e){errorMessage(e.message);}finally{busy=false;buttons.forEach(b=>b.disabled=false);modal.removeAttribute('aria-busy');}}
async function load(id){
 const generation=++version;assistant.update(null);
 try{const data=await dashboard(id,selectedDepartment,!!previewId,sampleMode);if(generation!==version)return;state.data=data;state.error='';if(!welcome.enter(data))render();}
 catch(e){if(generation!==version)return;if(state.data&&state.data.workspace.org_id===id){state.error=e.message;render();}else{state.data=null;root.innerHTML=`<div class="boot"><h1>Couldn’t open this workspace</h1><p>${esc(e.message)}</p><button class="button primary" data-action="reconnect">Try again</button></div>`;}}
}
async function start(){
 try{
  if(invitation){const value=invitation;invitation='';await welcome.invitation(value);return;}
  if(new URLSearchParams(location.search).get('welcome')==='1'){welcome.preview();return;}
  if(authConfigured()){
   const auth=await getAuthClient(),{data,error}=await auth.auth.getSession();
   if(error)throw error;
   if(!data.session){assistant.update(null);root.innerHTML=authPage('',!!invitation);return;}
  }
  const result=await connect();state.workspaces=result.items;
  if(previewId){await load(previewId);return;}
  if(!result.items.length){root.innerHTML=authConfigured()?authPage('Your account is signed in but has no company membership. Open your invitation to join.',!!invitation):`<div class="boot"><h1>No company workspace yet</h1><p>Onboard your first client in Super Admin, then invite their team to access this dashboard.</p><a class="button primary" href="../Super%20Admin/index.html#onboarding">Open Super Admin</a></div>`;}
  else await load(result.items[0].id);
  if(invitation)showAcceptance();
 }catch(e){root.innerHTML=authConfigured()?authPage(e.message,!!invitation):`<div class="boot"><span class="blue-icon">${icon('link')}</span><h1>Let’s connect your workspace.</h1><p>${esc(e.message)}</p><button class="button primary" data-action="reconnect">Retry connection</button><p class="footnote">The local API must be running to open this dashboard.</p></div>`;}
}
function showAcceptance(){
 show('Accept your workspace invitation',`<p>This invitation is linked to a specific company and email address. Continue with the verified account it was sent to.</p><p class="form-status" data-form-status role="status"></p>${!authConfigured()?'<div class="callout"><p>Local preview invitations cannot grant membership. Configure verified company sign-in and email delivery before accepting a real invitation.</p></div>':`<button class="button primary full" data-action="accept">Join company workspace ${icon('arrow')}</button>`}`);
}
function supportForm(){if(state.data.workspace.preview)return toast('Administrator preview is read-only.');show('How can we help?',`<form id="support-form">${departmentFields()}<label>Subject<input name="subject" required minlength="3" maxlength="160" placeholder="A short description of what you need"></label><div class="form-grid"><label>Category<select name="category">${['Technical issue','Agent configuration','Billing','Integration','General'].map(o=>`<option>${o}</option>`).join('')}</select></label><label>Priority<select name="priority"><option>Normal</option><option>High</option><option>Urgent</option></select></label></div><label>Details<textarea name="message" required minlength="10" maxlength="4000" rows="5" placeholder="What happened, when, and what would you like us to help with?"></textarea></label><p class="footnote">Exclude passwords and sensitive customer information. Requests are saved in this workspace; email notifications and live chat are not connected.</p><p data-form-status class="form-status" role="status"></p><div class="modal-actions"><button type="button" class="button" data-action="close">Cancel</button><button class="button primary" type="submit">Create support request ${icon('arrow')}</button></div></form>`,'A clear description helps your team resolve the request.');}
function campaignForm(){if(!canManage(state.data.workspace.role))return toast('Your role can view campaigns. Ask a workspace administrator to create one.');show('Plan a campaign',`<form id="campaign-form">${departmentFields()}<label>Campaign name<input name="name" minlength="3" maxlength="120" required placeholder="e.g. Appointment reminders"></label><div class="form-grid"><label>Purpose<select name="purpose">${['Appointment reminders','Lead follow-up','Customer feedback','Service updates','Cold outreach'].map(o=>`<option>${o}</option>`).join('')}</select></label><label>Language<select name="language"><option>Sinhala</option><option>Tamil</option><option>English</option><option>Multilingual</option></select></label></div><label>Intended audience<textarea name="audience" minlength="3" maxlength="500" required rows="2" placeholder="Describe the audience; do not paste customer contact details."></textarea></label><label>Agent instructions<textarea name="instructions" minlength="10" maxlength="4000" required rows="4" placeholder="What should the agent say, confirm and achieve? When should it hand over?"></textarea></label><div class="callout">${icon('shield')}<p>This creates a draft only. Audience import, consent review, calling hours, budget approval and live calling must be configured before launch.</p></div><p data-form-status class="form-status" role="status"></p><div class="modal-actions"><button type="button" class="button" data-action="close">Cancel</button><button class="button primary" type="submit">Save campaign draft ${icon('arrow')}</button></div></form>`);}
function departmentFields(){
 const b=state.data.branding,w=state.data.workspace;return '<div class="form-grid"><label>Department<select name="department_id" '+(w.access?.mode==='selected'?'required':'')+'><option value="">'+(w.access?.mode==='selected'?'Choose department':'Organization-wide')+'</option>'+b.departments.map(d=>'<option value="'+esc(d.id)+'" '+(selectedDepartment===d.id?'selected':'')+'>'+esc(d.name)+'</option>').join('')+'</select></label><label>Service<select name="service_id"><option value="">General request</option>'+b.services.filter(s=>s.department_id===selectedDepartment).map(s=>'<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>').join('')+'</select></label></div>';
}
function sampleCall(id){const c=state.data.sample?.calls.find(c=>c.id===id);if(!c)return;const issues=(state.data.sample?.support_cases||[]).filter(x=>x.call_id===id);show('Sample call · '+c.id,`<div class="callout"><p>Fictional example. This is not a real customer call.</p></div><h3>${esc(c.service)}</h3><p>${esc(c.summary)}</p><div class="record-details"><p><strong>Department:</strong> ${esc(c.department)}</p><p><strong>Agent:</strong> ${esc(c.agent)} · ${esc(c.language)}</p><p><strong>Call details:</strong> ${esc(c.direction)} · ${Math.floor(c.duration_seconds/60)}m ${c.duration_seconds%60}s${c.started_at?` · ${esc(new Date(c.started_at).toLocaleString('en-GB',{timeZone:'Asia/Colombo'}))} (Sri Lanka)`:``}</p><p><strong>Outcome:</strong> ${esc(c.outcome)}</p>${issues.map(x=>`<section class="callout"><h3>Customer problem & resolution</h3><p><strong>Problem:</strong> ${esc(x.issue)}</p><p><strong>Agent action:</strong> ${esc(x.action)}</p><p><strong>Status:</strong> ${esc(x.state==='Resolved'&&!x.customer_confirmed?'Awaiting confirmation':x.state)}</p><p><strong>Customer confirmation:</strong> ${esc(x.confirmation||'No confirmation yet')}</p><p><strong>Next action:</strong> ${esc(x.next_action)}</p><p><strong>Owner:</strong> ${esc(x.owner)}</p></section>`).join('')}${c.business_outcome?`<p><strong>Customer intent:</strong> ${esc(c.customer_intent)}</p><p><strong>Business outcome:</strong> ${esc(c.business_outcome)}</p><p><strong>Next action:</strong> ${esc(c.next_action)}</p><p><strong>Owner:</strong> ${esc(c.owner)}</p><p><strong>Review:</strong> ${esc(c.review_status)}</p><p><strong>Evidence:</strong> ${esc(c.evidence)}</p>`:''}${c.transcript.map(t=>`<p><strong>${esc(t.speaker)}:</strong> ${esc(t.text)}</p>`).join('')}</div><p class="footnote">${esc(c.recording)}</p>`);}
function recordDetail(id){const record=state.data.records.find(r=>r.id===id);if(!record)return;show(record.payload.subject||record.payload.name,`${badge(record.state,'blue')}<div class="record-details">${Object.entries(record.payload).filter(([k])=>!['subject','name','replies'].includes(k)).map(([k,v])=>`<div><span class="eyebrow">${esc(k)}</span><p>${esc(v)}</p></div>`).join('')}</div>${(record.payload.replies||[]).map(reply=>`<div class="callout"><div><strong>ICORENIC support</strong><p>${esc(reply.message)}</p><small>${esc(date(reply.at))}</small></div></div>`).join('')}<p class="footnote">${esc(date(record.created))} · ${esc(record.id)}</p>`);}
async function account(){
 const local=state.data?.workspace.local;
 show('Your account',`<div class="account-summary"><span class="avatar">${icon('users')}</span><div><h3>${local?'Local operator':esc(state.data.onboarding?.display_name||'Company account')}</h3><p>${esc(roles[state.data?.workspace.role]||'Invited member')}</p>${state.data.onboarding?.username?`<small>@${esc(state.data.onboarding.username)}</small>`:''}</div></div>${local?'<div class="callout"><p>This is a local development workspace. No client password or customer access is created by this session.</p></div>':`<form id="password-form"><label>Current password<input name="current" type="password" autocomplete="current-password" required></label><label>New password<input name="password" type="password" autocomplete="new-password" required minlength="12" maxlength="128"></label><label>Confirm new password<input name="confirmation" type="password" autocomplete="new-password" required minlength="12" maxlength="128"></label><p data-form-status class="form-status" role="status"></p><button class="button primary" type="submit">Change password</button></form><hr><button class="button" data-action="welcome-tour">Replay welcome & product tour</button><button class="button" data-action="signout">${icon('logout')}Sign out</button>`}`);
}
function customizeOverview(){layoutDraft=normalizeLayout(state.data);showLayout();}
function showLayout(){show('Customize overview',layoutEditor(state.data,layoutDraft),'Choose what matters. Put it in your order.');}
function search(){show('Find your way',`<label>Search workspace pages<input type="search" id="page-search" placeholder="Calls, credits, support…" autocomplete="off"></label><div id="search-results">${pageResults('')}</div>`);modal.querySelector('input').focus();}
function pageResults(q){const items=workspaceNav(state.data).filter(n=>n[1].toLowerCase().includes(q.toLowerCase()));return items.length?items.map(([id,label,ic])=>`<a class="search-result" href="#${id}">${icon(ic)}${label}${icon('arrow')}</a>`).join(''):'<p>No matching pages. Try “calls” or “support”.</p>';}
function exportStatus(){const w=state.data.workspace;const rows=[['ICORENIC workspace status'],['Organization',w.name],['Workspace',w.org_id],['Exported at',new Date().toISOString()],['Data view',state.data.sample?'Fictional sample data':'Actual connection state'],['Runtime connected','No'],['Call metrics',state.data.call_activity?.items?.length&&!state.data.sample?'Stored events':'Unavailable'],['Billing ledger','Not connected'],['Campaign drafts',state.data.records.filter(r=>r.kind==='campaign').length],['Support requests',state.data.records.filter(r=>r.kind==='support').length]];const activity=state.data.call_activity;if(!state.data.sample&&activity){rows.push([],['Stored call metrics'],['Environment',activity.mode],['Period','Last '+activity.days+' days'],['Scope',activity.scope],...Object.entries(activity.metrics||{}).filter(([k])=>k!=='hours').map(([k,v])=>[k,v??'Unavailable']),[],['Call','Started','Department','Agent','Language','Direction','State','Outcome','Seconds','Input tokens','Output tokens','Response ms'],...(activity.items||[]).map(c=>[c.external_id,c.started_at,c.department_id,c.agent_name,c.language,c.direction,c.state,c.outcome,c.duration_seconds??'Unavailable',c.input_tokens??'Unavailable',c.output_tokens??'Unavailable',c.response_ms??'Unavailable']));}const outcome=state.data.sample?.outcomes;if(outcome){rows.push([],['Customer outcomes — FICTIONAL SAMPLE'],['Period',outcome.date+' · Asia/Colombo'],['Focus',outcome.focus],...Object.entries(outcome.metrics),[],['Record','Department','Stage','Source','Evidence'],...outcome.cases.map(c=>[c.id,c.department,c.stage,c.source,c.evidence]),[],['Task','Owner','Due','State'],...outcome.tasks.map(t=>[t.title,t.owner,t.due,t.state]));}const url=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='icorenic-workspace-status.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Report exported. Sample outcomes are labelled; unavailable metrics stay unknown.');}
document.addEventListener('click',e=>{
 if(e.target.closest('.search-result'))modal.close();
 const move=e.target.closest('[data-layout-move]');if(move&&layoutDraft){const index=layoutDraft.widgets.indexOf(move.dataset.layoutMove),next=index+Number(move.dataset.direction);if(index>=0&&next>=0&&next<layoutDraft.widgets.length){[layoutDraft.widgets[index],layoutDraft.widgets[next]]=[layoutDraft.widgets[next],layoutDraft.widgets[index]];const id=move.dataset.layoutMove,direction=move.dataset.direction;showLayout();modal.querySelector(`[data-layout-move="${id}"][data-direction="${direction}"]`)?.focus();}return;}
 const action=e.target.closest('[data-action]')?.dataset.action;if(!action)return;
 if(action==='close'){if(!busy&&!workController.isBusy()&&!activityController.isBusy())modal.close();return;}
 if(action==='reconnect'){void start();return;}
 if(action==='accept'){void run(async()=>{await request('/v1/client-invitations/accept','POST',{token:invitation});invitation='';modal.close();await start();toast('You have joined your company workspace.');});return;}
 if(action==='signout'){void run(async()=>{const auth=await getAuthClient();const {error}=await auth.auth.signOut();if(error)throw error;version++;state.data=null;assistant.update(null);modal.close();root.innerHTML=authPage('',!!invitation);});return;}
 if(!state.data)return;
 if(action==='refresh'){if(!busy){busy=true;const b=e.target.closest('button');b.disabled=true;void load(state.data.workspace.org_id).finally(()=>{busy=false;b.disabled=false;});}return;}
 if(action==='department'){const id=e.target.closest('[data-department]').dataset.department;if(state.data.branding.departments.some(d=>d.id===id)){selectedDepartment=id;void load(state.data.workspace.org_id);}return;}
 if(action==='customize-dashboard')show('Customize dashboard',menuEditor(state.data));
 if(action==='menu-all')modal.querySelectorAll('[name="menu-page"]').forEach(el=>el.checked=true);
 if(action==='customize-overview')customizeOverview();
 if(action==='layout-reset'){layoutDraft=normalizeLayout(state.data,null);showLayout();}
 if(action==='support')supportForm();
 if(action==='campaign')campaignForm();
 if(action==='sample-call')sampleCall(e.target.closest('[data-id]').dataset.id);
 if(action==='record')recordDetail(e.target.closest('[data-id]').dataset.id);
 if(action==='search')search();
 if(action==='account')void account();
 if(action==='welcome-tour'){modal.close();welcome.enter(state.data,true);}
 if(action==='export')exportStatus();
 if(action==='notifications')show('Workspace notifications',`<div class="empty">${icon('bell')}<h3>You’re up to date</h3><p>No live notification service is connected. Your saved support requests can be reviewed under Help & support.</p></div>`);
});
document.addEventListener('input',e=>{if(e.target.id==='page-search')modal.querySelector('#search-results').innerHTML=pageResults(e.target.value);});
document.addEventListener('change',e=>{
 if(e.target.name==='layout-widget'||e.target.name==='layout-metric'){const field=e.target.name==='layout-widget'?'widgets':'metrics';layoutDraft[field]=e.target.checked?[...layoutDraft[field],e.target.value]:layoutDraft[field].filter(x=>x!==e.target.value);const name=e.target.name,value=e.target.value;showLayout();modal.querySelector(`[name="${name}"][value="${value}"]`)?.focus();return;}

 if(e.target.id==='sample-data-toggle'){sampleMode=e.target.checked;void load(state.data.workspace.org_id);return;}
 if(e.target.id==='department-picker'){selectedDepartment=e.target.value;void load(state.data.workspace.org_id);return;}
 if(e.target.name==='department_id'){const select=modal.querySelector('[name=service_id]');select.innerHTML='<option value="">General request</option>'+state.data.branding.services.filter(s=>s.department_id===e.target.value).map(s=>'<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>').join('');return;}
 if(e.target.id==='workspace-picker'){selectedDepartment='';}
 if(e.target.id==='workspace-picker'){state.data=null;root.innerHTML='<div class="boot" role="status">Opening workspace…</div>';void load(e.target.value);}});
document.addEventListener('submit',e=>{
 const form=e.target;
 if(form.id==='dashboard-menu-form'){
  e.preventDefault();const selected=new Set(new FormData(form).getAll('menu-page'));
  const hidden_pages=allWorkspaceNav().map(n=>n[0]).filter(id=>!['overview','support','settings'].includes(id)&&!selected.has(id));
  void run(async()=>{const saved=await request((state.data.workspace.preview?'/v1/client-workspaces/':'/v1/client-portal/')+encodeURIComponent(state.data.workspace.org_id)+'/menu-preferences','PUT',{hidden_pages});state.data.overview_preferences=saved;modal.close();render();toast('Your dashboard menu is saved. Hidden sections keep their data.');});return;
 }
 if(form.id==='overview-layout-form'){e.preventDefault();if(!layoutDraft.widgets.length||!layoutDraft.metrics.length){errorMessage('Choose at least one section and one key number.');return;}const org=state.data.workspace.org_id;void run(async()=>{const saved=await request((state.data.workspace.preview?'/v1/client-workspaces/':'/v1/client-portal/')+encodeURIComponent(org)+'/overview-preferences','PUT',layoutDraft);state.data.overview_preferences=saved;modal.close();render();toast('Your overview layout is saved for this workspace.');});return;}if(!['support-form','campaign-form','auth-form','password-form'].includes(form.id))return;e.preventDefault();
 const values=Object.fromEntries(new FormData(form));const isSignup=e.submitter?.name==='signup';
 if(form.id==='auth-form'){
  if(busy)return;busy=true;form.querySelectorAll('button').forEach(b=>b.disabled=true);
  void (async()=>{try{const auth=await getAuthClient();let result;if(isSignup){if(values.password.length<12)throw Error('Choose a password with at least 12 characters.');const url=new URL('./index.html',location.href);result=await auth.auth.signUp({email:values.email,password:values.password,options:{emailRedirectTo:url.href}});}else result=await auth.auth.signInWithPassword(values);
   if(result.error)throw result.error;if(isSignup&&!result.data.session){form.querySelector('#auth-message').textContent='Check your email to verify your account. Then reopen your invitation and sign in.';form.querySelector('[name=password]').value='';}else await start();
  }catch(error){form.querySelector('#auth-message').textContent=error.message;}finally{busy=false;form.querySelectorAll('button').forEach(b=>b.disabled=false);}})();return;
 }
 void run(async()=>{
  if(form.id==='password-form'){
   if(values.password!==values.confirmation)throw Error('The new passwords do not match.');
   const auth=await getAuthClient(),{data,error}=await auth.auth.getUser();if(error)throw error;
   const reauth=await auth.auth.signInWithPassword({email:data.user.email,password:values.current});if(reauth.error)throw reauth.error;
   const result=await auth.auth.updateUser({password:values.password});if(result.error)throw result.error;modal.close();toast('Your password has been changed.');return;
  }
  const id=state.data.workspace.org_id;await save(id,form.id==='support-form'?'support':'campaigns',values);modal.close();
  location.hash=form.id==='support-form'?'support':'campaigns';await load(id);toast(form.id==='support-form'?'Support request saved to your workspace.':'Campaign draft saved. No calls have been placed.');
 });
});
modal.addEventListener('cancel',e=>{if(busy||workController.isBusy()||activityController.isBusy())e.preventDefault();});
window.addEventListener('hashchange',()=>{state.route=routeName(location.hash);render();window.scrollTo(0,0);});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&state.data){e.preventDefault();search();}});
void start();

import {esc,canManage,navigation} from './model.js';

export const workFilters={module:'',status:'',query:'',mode:'',date:'',calendar:'week'};
export const operationRoutes=['operations','bookings','orders','tracking','calendar','followups'];
const sections={bookings:'Bookings & appointments',orders:'Orders',tracking:'Progress & tracking',leads:'Leads & admissions',jobs:'Service jobs',followups:'Follow-ups'};
const clock=iso=>iso?new Date(iso).toLocaleString('en-GB',{timeZone:'Asia/Colombo',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'Not scheduled';
const localDate=iso=>new Date(new Date(iso).getTime()+330*60000).toISOString().slice(0,10);
const localInput=iso=>iso?new Date(new Date(iso).getTime()+330*60000).toISOString().slice(0,16):'';
const option=(v,label,selected)=>`<option value="${esc(v)}" ${v===selected?'selected':''}>${esc(label)}</option>`;
const chip=(state)=>`<span class="work-status work-${state.toLowerCase().replaceAll(' ','-')}"><i></i>${esc(state)}</span>`;
const active=r=>!['Completed','Cancelled'].includes(r.state);
const overdue=r=>active(r)&&r.payload.due_at&&Date.parse(r.payload.due_at)<Date.now();
const bookFor=(data,id)=>data.operations?.catalogue.find(x=>x.id===id);
const modeFor=data=>workFilters.mode||(data.sample?'sample':'saved');
export function workItems(data){return modeFor(data)==='sample'?(data.operations?.examples||[]):(data.operations?.items||[]);}
export function visibleWork(data,route){
 return workItems(data).filter(r=>{
  const p=r.payload,query=workFilters.query.toLowerCase();
  return (!workFilters.module||p.module===workFilters.module)&&(!workFilters.status||r.state===workFilters.status)&&(!query||[p.reference,p.title,p.owner,p.source_call,...Object.values(p.details||{})].join(' ').toLowerCase().includes(query))&&(route==='bookings'?p.section==='bookings':route==='orders'?p.section==='orders':route==='tracking'?['orders','tracking','jobs'].includes(p.section):route==='followups'?active(r)&&(p.section==='followups'||p.next_action||p.due_at):true);
 });
}
export function workPresentation(){
 return {group:'Customer work',operations:'Requests & tasks',bookings:'Appointments & bookings',orders:'Orders',tracking:'Order tracking',trackingIcon:'inbox',calendar:'Calendar',followups:'Follow-ups',summary:'See customer requests, responsible teams and completed work.',schedule:'Appointments, bookings and follow-up deadlines.',trackingHelp:'Order updates, fulfilment progress and the next action.'};
}
export function operationNav(){
 const p=workPresentation();
 return operationRoutes.map(id=>[id,p[id],{operations:'inbox',bookings:'calendar',orders:'inbox',tracking:'inbox',calendar:'calendar',followups:'clock'}[id],p.group]);
}
export function allWorkspaceNav(){return navigation.filter(n=>!operationRoutes.includes(n[0]));}
const fixedPages=['overview','support','settings'];
export function workspaceNav(data){
 const hidden=data?.overview_preferences?.hidden_pages||[];
 return allWorkspaceNav().filter(n=>fixedPages.includes(n[0])||!hidden.includes(n[0]));
}
export function menuEditor(data){
 const hidden=data.overview_preferences?.hidden_pages||[];
 const descriptions={connections:'Connect your CRM and review record delivery.',calls:'Call history, summaries and recordings.',enquiries:'Questions and enquiries that need a response.',agents:'Your call agents and their responsibilities.',operations:'Requests, owners and next actions.',bookings:'Appointments, visits and reservations.',orders:'Orders, confirmations and fulfilment.',tracking:'Order status and delivery updates.',calendar:'Scheduled work and upcoming dates.',followups:'Callbacks and outstanding actions.',services:'Your departments and service responsibilities.',knowledge:'Approved information and business connections.',campaigns:'Outbound campaigns and reminders.',reports:'Results and performance.',credits:'Credit balance and usage.',team:'Workspace members and access.'};
 return `<form id="dashboard-menu-form"><p>Choose what appears in your menu. Choose from the call-agent features. Business tasks are managed in your CRM or ERP. Hidden sections keep their data and remain available through direct links.</p><p class="footnote">This is your personal menu for ${esc(data.branding.short_name)}. It does not change company permissions or activate a service.</p><div class="layout-options">${allWorkspaceNav().filter(n=>!fixedPages.includes(n[0])).map(([id,label])=>`<article class="layout-option"><label><input type="checkbox" name="menu-page" value="${id}" ${hidden.includes(id)?'':'checked'}><span><strong>${esc(label)}</strong><small>${descriptions[id]}</small></span></label></article>`).join('')}</div><p class="footnote">Overview, Help & support and Workspace settings always stay visible.</p><p data-form-status role="status"></p><div class="modal-actions"><button type="button" class="button" data-action="menu-all">Show all</button><button type="button" class="button" data-action="close">Cancel</button><button type="submit" class="button primary">Save my menu</button></div></form>`;
}
export function workHeading(data,route){
 const p=workPresentation();
 const descriptions={operations:p.summary,bookings:'Requests, confirmed times, changes and cancellations.',orders:'Order requests, confirmations and outstanding actions.',tracking:p.trackingHelp,calendar:p.schedule+' Times are shown in Sri Lanka time.',followups:'Who needs a callback, who is responsible and when it is due.'};
 return [p[route]||p.operations,descriptions[route]||p.summary];
}
function toolbar(data){return `<div class="work-toolbar"><label>Search work<input type="search" data-work-filter="query" value="${esc(workFilters.query)}" placeholder="Reference, owner, call or service"></label>${data.operations.enabled.length>1?`<label>Service<select data-work-filter="module">${option('','All services',workFilters.module)}${(data.operations?.catalogue||[]).filter(p=>data.operations.enabled.includes(p.id)).map(p=>option(p.id,p.name,workFilters.module)).join('')}</select></label>`:''}<label>Status<select data-work-filter="status">${option('','All statuses',workFilters.status)}${(data.operations?.states||[]).map(s=>option(s,s,workFilters.status)).join('')}</select></label>${data.workspace.local||data.workspace.preview?`<label>Records<select data-work-filter="mode">${option('saved','Saved work',modeFor(data))}${data.operations?.examples?.length?option('sample','Fictional examples',modeFor(data)):''}</select></label>`:''}<button class="button" data-work-action="reset">Reset filters</button></div>`;}
function card(label,n,sub){return `<article class="panel work-metric"><span>${label}</span><strong>${n}</strong><small>${sub}</small></article>`;}
function table(rows,data,route){return rows.length?`<div class="table-wrap"><table class="work-table"><thead><tr><th>Request / reference</th><th>Service & team</th><th>Schedule / next action</th><th>Owner</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(r=>{const p=r.payload,b=bookFor(data,p.module),dept=data.branding.departments.find(d=>d.id===p.department_id);return `<tr><td><strong>${esc(p.title)}</strong><small>${esc(p.reference)}${r.sample?' · Example':''}</small></td><td>${esc(b?.name||p.module)}<small>${esc(dept?.name||'Assigned department')}</small></td><td>${esc(clock(route==='followups'?p.due_at:p.start_at||p.due_at))}<small>${esc(p.next_action||'Next action not assigned')}</small>${overdue(r)?'<span class="work-overdue">Follow-up overdue</span>':''}</td><td>${esc(p.owner||'Unassigned')}</td><td>${chip(r.state)}<small>${r.sample?'Fictional outcome':'Staff record'}</small></td><td><button class="button" data-work-action="detail" data-id="${esc(r.id)}">Open</button></td></tr>`;}).join('')}</tbody></table></div>`:`<div class="empty"><h3>No matching work yet</h3><p>Record a customer request, assign its owner and track it through to an evidenced outcome.</p></div>`;}
function calendar(rows,data){
 const selected=workFilters.date||localDate(new Date()),base=new Date(selected+'T00:00:00+05:30');
 const days=Array.from({length:workFilters.calendar==='day'?1:7},(_,i)=>localDate(new Date(base.getTime()+i*86400000)));
 const dated=rows.filter(active).flatMap(r=>[
  ...(r.payload.start_at?[{...r,eventAt:r.payload.start_at,eventEnd:r.payload.end_at,eventKind:workPresentation(data).bookings}]:[]),
  ...(r.payload.due_at?[{...r,eventAt:r.payload.due_at,eventEnd:null,eventKind:'Follow-up due'}]:[])
 ]);
 return `<section class="panel work-calendar"><div class="section-head"><div><h2>The week ahead</h2><p>${esc(workPresentation(data).schedule)} Requested times are tentative.</p></div><div class="work-calendar-controls"><button class="button" data-work-action="previous" aria-label="Previous calendar period">←</button><label>Starting date<input type="date" data-work-filter="date" value="${selected}"></label><button class="button" data-work-action="next" aria-label="Next calendar period">→</button><button class="button" data-work-action="today">Today</button><label>View<select data-work-filter="calendar">${option('week','Week',workFilters.calendar)}${option('day','Day',workFilters.calendar)}</select></label></div></div><div class="work-calendar-grid" style="--calendar-days:${days.length}">${days.map(day=>{const matches=dated.filter(r=>{return r.eventEnd?localDate(r.eventAt)<=day&&localDate(new Date(Date.parse(r.eventEnd)-1))>=day:localDate(r.eventAt)===day;});return `<section class="work-day ${day===localDate(new Date())?'is-today':''}"><h3>${new Date(day+'T12:00:00+05:30').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'Asia/Colombo'})}</h3><small>${matches.length} items</small>${matches.map(r=>`<button class="work-event" data-work-action="detail" data-id="${esc(r.id)}"><strong>${esc(r.payload.title)}</strong><span>${esc(clock(r.eventAt))} · ${esc(r.eventKind)}</span>${chip(r.state)}<small>${esc(r.payload.owner||'Unassigned')}</small></button>`).join('')||'<p class="footnote">No scheduled work</p>'}</section>`;}).join('')}</div><p class="footnote">${rows.filter(active).filter(r=>!r.payload.start_at&&!r.payload.due_at).length} open items have no date. External availability is not connected.</p></section>`;
}
export function operationsView(route,data){
 if(!operationRoutes.includes(route))return '';
 if(!data.operations)return '<section class="panel"><h2>Requests unavailable</h2><p>Please refresh to load your company requests.</p></section>';
 const nav=operationNav(data);
 if(!nav.some(n=>n[0]===route))return '<section class="panel"><h2>This section is not used by your company</h2><p><a href="#operations">Return to your requests</a></p></section>';
 const p=workPresentation(data),rows=visibleWork(data,route),open=rows.filter(active),sample=modeFor(data)==='sample',manageable=canManage(data.workspace.role)&&!data.workspace.preview;
 const enabled=data.operations.catalogue.filter(b=>data.operations.enabled.includes(b.id));
 const newLabel=route==='bookings'?'New booking request':route==='orders'?'New order request':'New request';
 const supported=requestChoices(data,route).length>0;
 return `<div class="work-intro"><p>${sample?'You are viewing fictional examples.':'Your team’s saved requests and updates.'}</p><button class="button primary" data-work-action="new" ${!manageable||!supported?'disabled':''}>+ ${newLabel}</button></div>${!supported?`<p class="callout">This feature is available in your menu but is not configured for this company yet. <a href="#support">Ask your setup team to connect it</a>.</p>`:''}${toolbar(data)}<div class="work-metrics">${card('Total requests',rows.length,sample?'Fictional examples':'In this view')}${card('In progress',rows.filter(r=>['In review','Confirmed','In progress'].includes(r.state)).length,'Assigned or confirmed')}${card('Completed',rows.filter(r=>r.state==='Completed').length,'With a recorded outcome')}${card('Needs attention',open.filter(r=>overdue(r)||!r.payload.owner||r.state==='Needs attention').length,'Overdue, unassigned or waiting')}</div>${data.workspace.preview?'<p class="footnote">Read-only preview. Your setup team can manage these requests in Super Admin.</p>':''}${route==='calendar'?calendar(rows,data):`<section class="panel"><div class="section-head"><div><h2>${esc(p[route])}</h2><p>${route==='tracking'?esc(p.trackingHelp):route==='followups'?'Callbacks and next steps that still need attention.':'Open a request to see its details, assigned team and latest update.'}</p></div></div>${table(rows,data,route)}</section>`}${data.operations.has_more?'<p role="status">Showing the latest 500 saved requests. Older records remain stored.</p>':''}`;
}

export function requestChoices(data,route){
 const section=route==='bookings'||route==='calendar'?'bookings':route==='orders'?'orders':route==='tracking'?'tracking':route==='followups'?'followups':null;
 return (data.operations?.catalogue||[]).filter(b=>data.operations.enabled.includes(b.id)).map(b=>({...b,actions:b.actions.filter(a=>!section||a.section===section)})).filter(b=>b.actions.length);
}
export function createWorkController({getData,getRoute=()=> 'operations',render,reload,show,close,notice,request,admin=false}){
 const path=()=>`${admin?'/v1/client-workspaces/':'/v1/client-portal/'}${encodeURIComponent(getData().workspace.org_id)}/operations`;
 const canWrite=()=>admin||(!getData().workspace.preview&&canManage(getData().workspace.role));
 const field=(label,name,value='',type='text',required=false,max=160)=>`<label>${esc(label)}<input name="${esc(name)}" type="${type}" value="${esc(value)}" ${required?'required':''} maxlength="${max}"></label>`;
 const select=(label,name,items,value)=>`<label>${esc(label)}<select name="${name}">${items.map(x=>option(x.id??x,x.name??x,value)).join('')}</select></label>`;
 const detailsFields=p=>bookFor(getData(),p.module)?.fields.map(f=>f.options.length?select(f.label,'detail.'+f.key,[{id:'',name:'Choose…'},...f.options],p.details?.[f.key]):field(f.label,'detail.'+f.key,p.details?.[f.key]||'','text',f.required,300)).join('')||'';
 let editing=null,busy=false,key='';
 function edit(row=null){
  if(!canWrite()||row?.sample)return;
  editing=row;key=crypto.randomUUID();const data=getData(),choices=requestChoices(data,getRoute()),p=row?.payload||{module:choices[0]?.id,details:{},department_id:data.workspace.department||data.branding.departments[0]?.id};
  const b=bookFor(data,p.module);if(!b)return notice('Enable a company service first.');
  const route=getRoute();if(!row)p.action=b.actions.find(a=>route==='bookings'||route==='calendar'?a.section==='bookings':route==='orders'?a.section==='orders':route==='tracking'?a.section==='tracking':route==='followups'?a.section==='followups':true)?.id||b.actions[0].id;
  show(row?'Update request':'New request',`<form id="work-form"><div class="form-grid">${row?`<div><strong>${esc(b.name)}</strong><p>${esc(b.actions.find(a=>a.id===p.action)?.name)}</p></div>`:select('Service','module',choices,p.module)+`<div data-work-actions>${select('Request type','action',row?b.actions:choices.find(x=>x.id===p.module).actions,p.action||b.actions[0].id)}</div>`}${row?`<div><strong>Department</strong><p>${esc(data.branding.departments.find(d=>d.id===p.department_id)?.name)}</p></div>`:select('Department','department_id',data.branding.departments,p.department_id)}${field('Request title','title',p.title||'','text',true)}${field(p.module==='clinic'?'Patient / hospital request reference':'Customer request reference','reference',p.reference||'','text',true,100)}${field('Assigned owner / team','owner',p.owner||'','text',false,100)}${select('Priority','priority',['Normal','High','Urgent'],p.priority||'Normal')}${select('Language','language',['Sinhala','Tamil','English','Mixed'],p.language||'English')}${field('Source call reference','source_call',p.source_call||'','text',false,100)}</div><h3>Service details</h3><div class="form-grid" data-work-details>${detailsFields(p)}</div><h3>Scheduled time (optional)</h3><p class="footnote">${p.module==='hotel'?'For a stay, enter check-in and check-out.':'For an appointment or visit, enter the scheduled time.'} Use the follow-up date below for callbacks. All times are Sri Lanka time.</p><div class="form-grid">${field('Start · Sri Lanka','start_at',localInput(p.start_at),'datetime-local')}${field('End · Sri Lanka','end_at',localInput(p.end_at),'datetime-local')}${field('Resource / calendar reference','resource',p.resource||'','text',false,100)}</div><h3>Next action</h3><div class="form-grid">${field('Next action','next_action',p.next_action||'','text',false,500)}${field('Follow-up due · Sri Lanka','due_at',localInput(p.due_at),'datetime-local')}</div>${row?`<h3>Record the outcome</h3><div class="form-grid">${select('Status','state',[row.state,...(data.operations.transitions[row.state]||[])],row.state)}${field('Client-system evidence reference','evidence_reference',p.evidence_reference||'','text',false,160)}</div><label>Outcome evidence<textarea name="evidence" maxlength="600" rows="2">${esc(p.evidence||'')}</textarea></label><label>What changed?<textarea name="change_note" required minlength="3" maxlength="500" rows="2"></textarea></label>`:''}<p class="callout">Keep private customer details in the company system. Use references here. Saving records staff work; it does not reserve a slot, place an order, charge a customer or contact anyone.</p><p data-work-error role="status"></p><div class="modal-actions"><button class="button primary" type="submit">${row?'Save update':'Save request'}</button></div></form>`);
 }
 function detail(id){
  const data=getData(),row=[...(data.operations.items||[]),...(data.operations.examples||[])].find(r=>r.id===id);if(!row)return;
  const p=row.payload,b=bookFor(data,p.module);
  show(esc(p.title),`<div class="work-detail-summary">${chip(row.state)}<span>${row.sample?'Fictional example':'Staff-recorded outcome · not independently verified by an integration'}</span></div><p>${esc(p.reference)} · ${esc(b?.name||p.module)}</p><div class="work-detail-grid"><section><h3>Who owns the next step?</h3><p><strong>${esc(p.owner||'Unassigned')}</strong></p><p>${esc(p.next_action||'No next action recorded')}</p><p>${esc(clock(p.due_at))}${overdue(row)?' · Overdue':''}</p></section><section><h3>Booking / source</h3><p>${esc(clock(p.start_at))}${p.end_at?' → '+esc(clock(p.end_at)):''}</p><p>${esc(p.resource||'No resource assigned')}</p><p>Call: ${esc(p.source_call||'Not linked')}</p></section></div><h3>Service details</h3><dl class="work-details">${Object.entries(p.details||{}).map(([k,v])=>`<div><dt>${esc(b?.fields.find(f=>f.key===k)?.label||k)}</dt><dd>${esc(v||'—')}</dd></div>`).join('')}</dl><h3>CRM connection</h3><p>${esc(data.crm?.syncs?.find(j=>j.record_id===row.id)?.state||'Not sent to CRM')} · <a href="#connections">Review connection & sync history →</a></p><h3>Outcome evidence</h3><p>${esc(p.evidence||'No confirmation evidence recorded')}</p><p>${esc(p.evidence_reference||'')}</p><h3>Status history</h3><ol class="work-timeline">${(p.history||[]).map(h=>`<li>${chip(h.state)}<strong>${esc(clock(new Date(h.at*1000)))}</strong><p>${esc(h.note)}</p></li>`).join('')}</ol>${canWrite()&&!row.sample&&active(row)?`<button class="button primary" data-work-action="edit" data-id="${esc(row.id)}">Update / reschedule</button>`:''}`);
 }
 async function click(event){
  const button=event.target.closest('[data-work-action]');if(!button)return;const action=button.dataset.workAction;
  if(action==='new')edit();
  else if(action==='detail')detail(button.dataset.id);
  else if(action==='edit')edit(getData().operations.items.find(r=>r.id===button.dataset.id));
  else{if(action==='reset')Object.assign(workFilters,{module:'',status:'',query:'',mode:'',date:'',calendar:'week'});if(action==='today')workFilters.date=localDate(new Date());if(action==='previous'||action==='next')workFilters.date=localDate(new Date(new Date((workFilters.date||localDate(new Date()))+'T00:00:00+05:30').getTime()+(action==='next'?1:-1)*(workFilters.calendar==='day'?1:7)*86400000));render();}
 }
 function change(event){
  const el=event.target;if(el.dataset.workFilter){workFilters[el.dataset.workFilter]=el.value;render();return;}
  if(el.name==='module'&&el.closest('#work-form')){const b=requestChoices(getData(),getRoute()).find(b=>b.id===el.value);el.form.querySelector('[data-work-actions]').innerHTML=select('Request type','action',b.actions,b.actions[0].id);el.form.querySelector('[data-work-details]').innerHTML=detailsFields({module:b.id,details:{}});}
 }
 async function submit(event){
  const form=event.target;if(form.id!=='work-form')return;event.preventDefault();if(busy||!canWrite())return;
  const values=Object.fromEntries(new FormData(form)),details=Object.fromEntries(Object.entries(values).filter(([k])=>k.startsWith('detail.')).map(([k,v])=>[k.slice(7),v]));
  for(const k of Object.keys(values))if(k.startsWith('detail.'))delete values[k];
  for(const k of ['start_at','end_at','due_at'])values[k]=values[k]?values[k]+':00+05:30':null;
  if(editing)Object.assign(values,{module:editing.payload.module,action:editing.payload.action,department_id:editing.payload.department_id,revision:editing.payload.revision});else values.request_key=key;
  busy=true;form.querySelector('button[type=submit]').disabled=true;form.setAttribute('aria-busy','true');
  try{await request(path()+(editing?'/'+encodeURIComponent(editing.id):''),editing?'PUT':'POST',{...values,details});workFilters.mode='saved';await reload();close();notice('Request saved. No external action or message was sent.');}
  catch(error){form.querySelector('[data-work-error]').textContent=error.message;}
  finally{busy=false;form.querySelector('button[type=submit]').disabled=false;form.removeAttribute('aria-busy');}
 }
 return {click,change,submit,isBusy:()=>busy};
}

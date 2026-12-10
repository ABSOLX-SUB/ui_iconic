import {esc} from './model.js';
const blank={name:'Company CRM',mode:'sandbox',base_url:'',health_path:'/health',records_path:'/records',response_id:'id',response_status:'status',enabled:false};
const stamp=n=>n?new Date(n*1000).toLocaleString('en-GB',{timeZone:'Asia/Colombo'}):'Not yet';
const editable=data=>!data.workspace.preview&&data.workspace.role==='workspace_admin'&&data.workspace.access?.mode!=='selected';
const field=(label,name,value,extra='')=>`<label>${label}<input name="${name}" value="${esc(value)}" ${extra}></label>`;
export function businessSystemLink(data){
 const value=data.crm?.connection?.config?.portal_url;
 try{const u=new URL(value);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash)return `<a class="button primary" href="${esc(u.href)}" target="_blank" rel="noopener noreferrer">Open CRM / ERP ↗</a>`;}catch{}
 return '<a class="button" href="#connections">Set CRM / ERP link ↗</a>';
}
export function connectionsView(data,{admin=false}={}){
 const crm=data.crm||{},row=crm.connection,c=row?.config||blank,manage=editable(data),jobs=crm.syncs||[],saved=data.operations?.items||[];
 return `<section class="panel"><div class="section-head"><div><h2>${esc(c.name)}</h2><p>Customer work stays connected to your company's system.</p></div><span class="work-status">${row?c.mode==='sandbox'?'Local simulator':'Custom REST API':'Not configured'}</span></div>
 <div class="actions">${businessSystemLink(data)}</div><p class="footnote">The workspace link opens your company’s system in a new tab. It does not sign you in or enable API synchronization.</p>
 <div class="crm-journey"><div><b>1</b><strong>Connect</strong><p>Approve the endpoint and set credentials on the server.</p></div><div><b>2</b><strong>Map & test</strong><p>Choose the fields your CRM accepts and check connectivity.</p></div><div><b>3</b><strong>Review & send</strong><p>Inspect each saved request before sending it.</p></div><div><b>4</b><strong>Track the result</strong><p>Keep the CRM reference and read back its status.</p></div></div>
 ${data.workspace.preview?'<p class="callout">Administrator preview is read-only. Configure through an authorized company account or Super Admin → Client profile → Connections & code.</p>':''}
 <form id="crm-config-form"><fieldset ${manage?'':'disabled'}><div class="form-grid">
 ${field('Connection name','name',c.name,'required maxlength="80"')}
 ${field('CRM / ERP workspace link','portal_url',c.portal_url||'','type="url" placeholder="https://crm.your-company.com/workspace" maxlength="500"')}
 <label>Connection type<select name="mode">${crm.local_sandbox_available?'<option value="sandbox" '+(c.mode==='sandbox'?'selected':'')+'>Local CRM simulator · development only</option>':''}<option value="custom" ${c.mode==='custom'?'selected':''}>Custom CRM / REST API</option></select></label>
 ${field('CRM HTTPS origin','base_url',c.base_url,'placeholder="https://crm.your-company.com" maxlength="250"')}
 ${field('Read-only health endpoint','health_path',c.health_path||'/health','required')}
 ${field('Record create / lookup endpoint','records_path',c.records_path||'/records','required')}
 ${field('Response reference field','response_id',c.response_id||'id','required')}
 ${field('Response status field','response_status',c.response_status||'status','required')}
 </div><h3>Field mapping</h3><p class="footnote">Only these selected fields leave ICORENIC. Blank means excluded. Customer details and transcripts are not included automatically.</p>
 <div class="crm-mapping">${(crm.source_fields||[]).map(src=>field(src,'map.'+src,(c.mapping||crm.default_mapping||{})[src]||'',src==='id'?'required pattern="[a-zA-Z][a-zA-Z0-9_]{0,63}"':'pattern="[a-zA-Z][a-zA-Z0-9_]{0,63}"')).join('')}</div>
 <label class="crm-toggle"><input type="checkbox" name="enabled" ${c.enabled?'checked':''}> Enable reviewed exports</label>
 <p class="callout">API keys are configured by your setup team on the server. Saving an endpoint does not grant access. A custom CRM must support Idempotency-Key to prevent duplicate records.</p>
 <div class="actions"><button class="button primary" type="submit">Save connection</button><button class="button" type="button" data-crm-action="test" ${row?'':'disabled'}>Test saved connection</button></div></fieldset>
 <p data-crm-error role="status"></p></form>
 <div class="crm-test-result"><strong>${esc(row?.test_status||'Not tested')}</strong><span>Last tested: ${esc(stamp(row?.tested_at))} · Sri Lanka time</span><p>A reachable endpoint is not proof of a completed business action. Saving changes requires another test.</p></div></section>
 <section class="panel"><div class="section-head"><div><h2>Send a saved request</h2><p>Requests, bookings, orders and follow-ups share the mapped record contract.</p></div>${admin?'<a class="text-link" href="#operations">Open requests →</a>':'<a class="text-link" href="#calls">View call history →</a>'}</div>
 ${saved.length?`<div class="crm-export"><label>Saved customer request<select id="crm-record">${saved.map(r=>`<option value="${esc(r.id)}">${esc(r.payload.reference)} · ${esc(r.payload.title)}</option>`).join('')}</select></label><button class="button" data-crm-action="preview" ${manage&&row?'':'disabled'}>Review export</button></div>`:'<p>No saved handover records in this view. Your setup team can prepare records in Super Admin. Fictional examples cannot be sent.</p>'}
 <p class="footnote">Sending is manual in this milestone. No bulk database import, automatic agent actions, outbound calls or messages are enabled.</p></section>
 <section class="panel"><div class="section-head"><div><h2>CRM sync history</h2><p>Latest 100 delivery records. “Synced” means CRM receipt, not a completed sale or appointment.</p></div></div>
 ${jobs.length?`<div class="table-wrap"><table><thead><tr><th>Request / revision</th><th>Delivery</th><th>CRM reference / status</th><th>Last update</th><th>Details</th><th></th></tr></thead><tbody>${jobs.map(j=>`<tr><td>${esc(saved.find(r=>r.id===j.record_id)?.payload.reference||j.record_id)}<small class="table-note">Revision ${j.record_revision} · attempt ${j.attempts}</small></td><td><span class="work-status ${j.state==='Synced'?'work-completed':'work-needs-attention'}">${esc(j.state)}</span></td><td>${esc(j.remote_id||'Awaiting acknowledgement')}<small class="table-note">${esc(j.remote_status||'')}</small></td><td>${esc(stamp(j.updated))}</td><td>${esc(j.message)}</td><td>${manage&&j.state==='Synced'&&j.connection_revision===row?.revision?`<button class="button" data-crm-action="refresh" data-id="${esc(j.id)}">Read CRM status</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:'<p>No records sent yet.</p>'}</section>`;
}
export function createCRMController({getData,request,show,reload,notice,close,admin=false}){
 let busy=false,review=null;
 const path=()=>(admin?'/v1/client-workspaces/':'/v1/client-portal/')+encodeURIComponent(getData().workspace.org_id)+'/crm';
 async function run(fn){if(busy)return;busy=true;try{await fn();}catch(e){notice(e.message);const el=document.querySelector('[data-crm-error]');if(el)el.textContent=e.message;}finally{busy=false;}}
 return {
 isBusy:()=>busy,
 async submit(e){
  if(e.target.id!=='crm-config-form')return;e.preventDefault();if(!editable(getData()))return;
  const values=Object.fromEntries(new FormData(e.target)),mapping={};
  for(const [k,v] of Object.entries(values))if(k.startsWith('map.')){if(v.trim())mapping[k.slice(4)]=v.trim();delete values[k];}
  await run(async()=>{await request(path(),'PUT',{...values,enabled:values.enabled==='on',mapping,expected_revision:getData().crm?.connection?.revision||0});await reload();notice('Connection saved. Test it before exporting.');});
 },
 async click(e){
  const b=e.target.closest('[data-crm-action]');if(!b||!editable(getData()))return;
  await run(async()=>{
   if(b.dataset.crmAction==='test'){const r=await request(path()+'/test','POST',{});await reload();notice(r.ok?'Connection test passed.':r.status);}
   if(b.dataset.crmAction==='preview'){
    const id=document.querySelector('#crm-record')?.value;if(!id)return;
    review={id,...await request(path()+'/records/'+encodeURIComponent(id)+'/preview')};
    show('Review CRM export',`<p>${review.mode==='sandbox'?'Destination: local CRM simulator. No external company system is contacted.':'Destination: the approved company CRM. Only the fields below will be sent.'}</p><pre class="crm-payload">${esc(JSON.stringify(review.payload,null,2))}</pre><p>Acknowledgement creates a CRM reference; it does not mark the business request completed.</p><button class="button primary" data-crm-action="send">Send reviewed request</button>`);
   }
   if(b.dataset.crmAction==='send'&&review){const r=await request(path()+'/records/'+encodeURIComponent(review.id)+'/send','POST',{fingerprint:review.fingerprint});review=null;await reload();close();notice(r.state+': '+r.message);}
   if(b.dataset.crmAction==='refresh'){await request(path()+'/syncs/'+encodeURIComponent(b.dataset.id)+'/refresh','POST',{});await reload();notice('CRM status refreshed.');}
  });
 }
 };
}


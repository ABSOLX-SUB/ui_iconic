import {esc} from './model.js';
import '../Main Web/config.js';
import {authConfigured,getAuthClient} from '../Main Web/assets/platform-ui/auth-client.js';

const roleNames={workspace_admin:'Workspace administrator',supervisor:'Team supervisor',viewer:'Read-only viewer'};
const deliveryNames={prepared:'Prepared',preview:'Preview only · not sent',sending:'Sending',sent:'Sent to mail server',delivery_uncertain:'Delivery unconfirmed'};
const stamp=n=>new Date(n*1000).toLocaleString();

export function createClientInvitations({getOrganizations,guard}) {
  let panel,csrf='',capabilities,rows=[],busy=false;
  const q=s=>panel?.querySelector(s);
  const status=(text,error=false)=>{const el=q('[data-invite-status]');if(el){el.textContent=text;el.className=error?'form-error':'form-note';}};
  async function api(path='',method='GET',body){
    let authorization={};
    if(authConfigured()){const client=await getAuthClient();const {data,error}=await client.auth.getSession();if(error||!data.session)throw Error('Sign in with your ICORENIC platform administrator account first.');authorization={Authorization:'Bearer '+data.session.access_token};}
    const response=await fetch('/api/voice'+path,{method,credentials:'same-origin',headers:{'Content-Type':'application/json','X-Voice-Client':'super-admin',...authorization,...(csrf?{'X-Voice-CSRF':csrf}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
    const value=await response.json();
    if(!response.ok)throw Error(value.error?.message||'Invitation request failed.');
    return value;
  }
  function controls(){
    if(!panel)return;
    for(const el of panel.querySelectorAll('button,input,select'))el.disabled=busy;
    q('[type=submit]').disabled=busy||!capabilities||(!capabilities.preview_only&&!capabilities.send_enabled);
    q('[type=submit]').textContent=capabilities?.send_enabled?'Send email invitation':'Prepare email preview';
  }
  function draw(){
    q('[data-invite-list]').innerHTML=rows.length?rows.map(r=>`<article class="invite-record"><div><strong>${esc(r.name)}</strong><small>${esc(r.email)}${r.title?' · '+esc(r.title):''}</small><small>${esc(roleNames[r.role])} · Expires ${esc(stamp(r.expires))}</small></div><span class="subtle-tag">${esc(r.state==='pending'?deliveryNames[r.delivery]:r.state==='accepted'?'Accepted':r.state==='expired'?'Expired':'Revoked')}</span>${r.state==='pending'||r.state==='expired'?`<div class="actions"><button type="button" class="button" data-invite-action="deliver" data-id="${esc(r.id)}">${capabilities?.preview_only?'New email preview':r.delivery==='prepared'?'Send email':'Resend email'}</button><button type="button" class="button" data-invite-action="revoke" data-id="${esc(r.id)}">Revoke invite</button></div>`:''}${r.state==='accepted'?'<small>Joined the client workspace. Member access is managed separately.</small>':''}</article>`).join(''):'<div class="empty-state"><h3>No invitations yet</h3><p>Invite the client’s CEO, Head of IT or an authorized team member.</p></div>';
  }
  async function refresh(){
    rows=(await api('/v1/client-invitations?org_id='+encodeURIComponent(q('[name=org_id]').value))).items;
    const config=await api('/v1/client-workspaces/'+encodeURIComponent(q('[name=org_id]').value));
    q('[data-invite-departments]').innerHTML=config.departments.map(d=>'<label style="display:flex;gap:8px"><input type="checkbox" name="department" value="'+esc(d.id)+'" style="width:auto">'+esc(d.name)+'</label>').join('')||'<small>Configure departments in Branding & access first.</small>';
    draw();
  }
  async function deliver(id){
    q('[data-email-preview]').hidden=true;
    q('[data-email-body]').textContent='';
    const result=await api(`/v1/client-invitations/${encodeURIComponent(id)}/deliver`,'POST',{});
    if(result.email_preview){
      const m=result.email_preview;
      q('[data-email-preview]').hidden=false;
      q('[data-email-meta]').textContent=`To: ${m.to}\nSubject: ${m.subject}`;
      q('[data-email-body]').textContent=m.body;
      status(m.notice);
    }else status(result.message,!result.sent);
    await refresh();
  }
  async function run(action){
    if(busy)return;busy=true;controls();panel?.setAttribute('aria-busy','true');
    try{await action();}catch(error){status(error.message,true);}
    finally{busy=false;panel?.removeAttribute('aria-busy');controls();}
  }
  function close(){if(busy)return;panel?.close();panel?.remove();panel=null;csrf='';rows=[];}
  async function open(orgId=''){
    guard();if(panel?.open){panel.focus();return;}
    const orgs=getOrganizations().filter(o=>o.status!=='Suspended');
    if(!orgs.length)throw Error('Onboard an active client organization before inviting someone.');
    const selected=orgs.find(o=>o.id===orgId)||orgs[0];
    capabilities=null;csrf='';rows=[];
    panel=document.createElement('dialog');panel.className='client-invite-dialog';panel.setAttribute('aria-labelledby','client-invite-title');
    panel.innerHTML=`<div class="modal-top"><div><span class="eyebrow">ICORENIC · CLIENT WORKSPACE ACCESS</span><h2 id="client-invite-title">Invite your client</h2><p>Give the right people access to their organization’s dashboard.</p></div><button type="button" class="icon-button" data-invite-action="close" aria-label="Close client invitations">×</button></div>
      <div class="modal-content"><div class="invite-journey"><span><b>1</b> Email invitation</span><span><b>2</b> Account & activation key</span><span><b>3</b> Welcome & product tour</span></div>
      <p data-invite-status role="status" aria-live="polite">Connecting to the invitation service…</p>
      <p class="muted small">The separate Client Dashboard is available locally. Verified sign-in and email delivery must be configured before inviting real clients. Local mode prepares email previews only. Each invitation includes a single-use workspace activation licence key. It is separate from the company’s calling plan and production service licence.</p>
      <p><a class="button" href="../Client%20Dashboard/index.html?welcome=1" target="_blank" rel="noopener">View welcome screens ↗</a></p><div class="invite-columns"><form id="client-invitation-form"><h3>Recipient & access</h3>
      <label>Client organization<select name="org_id">${orgs.map(o=>`<option value="${esc(o.id)}" ${o.id===selected.id?'selected':''}>${esc(o.name)}</option>`).join('')}</select></label>
      <label>Full name<input name="name" maxlength="120" required minlength="2" autocomplete="off" placeholder="Recipient’s full name"></label>
      <label>Business email<input type="email" name="email" required maxlength="254" autocomplete="off" placeholder="name@company.com"></label>
      <label>Position / title<input name="title" maxlength="120" placeholder="e.g. CEO or Head of IT"></label>
      <label>Client workspace role<select name="role">${Object.entries(roleNames).map(([key,label])=>`<option value="${key}" ${key==='viewer'?'selected':''}>${label}</option>`).join('')}</select></label>
      <p class="small muted" data-role-note>Read calls, reports and enquiry details in this organization.</p>
      <label>Department access<select name="department_mode"><option value="selected">Selected departments only</option><option value="all">All departments, including future departments</option></select></label><fieldset><legend>Assigned departments</legend><div data-invite-departments></div></fieldset><label>Invitation expires after<select name="expires_hours"><option value="24">24 hours</option><option value="48" selected>48 hours</option><option value="72">72 hours</option><option value="168">7 days</option></select></label>
      <p class="form-note">The recipient chooses their own password on the activation page. The one-time link and activation key are tied to their email and organization. After joining, they choose a workspace username and see the welcome screens and product tour. Client roles never grant ICORENIC Super Admin access.</p>
      <button class="button primary" type="submit" disabled>Prepare email preview</button></form>
      <section><div class="panel-heading"><div><h3>Invitation history</h3><p>Saved on the server for this organization.</p></div><button class="button" type="button" data-invite-action="refresh">Refresh</button></div><div data-invite-list></div></section></div>
      <section data-email-preview class="invite-email" hidden><span class="eyebrow">EMAIL PREVIEW · NOT SENT</span><h3>Your client’s invitation email</h3><p data-email-meta></p><pre data-email-body></pre><p class="muted small">The link appears only in this preview. It is not stored in browser storage. A new preview or resend invalidates the previous link.</p></section></div>`;
    panel.addEventListener('cancel',e=>{e.preventDefault();close();});
    panel.addEventListener('click',e=>{const b=e.target.closest('[data-invite-action]');if(!b)return;const action=b.dataset.inviteAction;if(action==='close'){close();return;}void run(async()=>{guard();if(action==='refresh'){await refresh();status('Invitation history updated.');}if(action==='deliver')await deliver(b.dataset.id);if(action==='revoke'){await api(`/v1/client-invitations/${encodeURIComponent(b.dataset.id)}/revoke`,'POST',{});q('[data-email-preview]').hidden=true;q('[data-email-body]').textContent='';await refresh();status('Invitation revoked. Its link can no longer be accepted.');}});});
    panel.addEventListener('change',e=>{if(e.target.name==='org_id')void run(async()=>{q('[data-email-preview]').hidden=true;q('[data-email-body]').textContent='';await refresh();status(capabilities.message);});if(e.target.name==='role')q('[data-role-note]').textContent=({viewer:'Read calls, reports and enquiry details in this organization.',supervisor:'Manage enquiries and team follow-ups in this organization.',workspace_admin:'Manage this organization’s client settings and team access. No platform administration.'})[e.target.value];});
    panel.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);const v=Object.fromEntries(f);v.department_ids=v.department_mode==='all'?null:f.getAll('department');delete v.department_mode;delete v.department;void run(async()=>{guard();const org=getOrganizations().find(o=>o.id===v.org_id&&o.status!=='Suspended');if(!org)throw Error('This client is unavailable or suspended.');const record=await api('/v1/client-invitations','POST',{...v,org_name:org.name,expires_hours:Number(v.expires_hours)});await refresh();await deliver(record.id);});});
    document.body.append(panel);panel.showModal();draw();
    await run(async()=>{if(!authConfigured()){const session=await api('/v1/dev/session','POST',{});csrf=session.csrf;}capabilities=await api('/v1/client-invitations/capabilities');status(capabilities.message);await refresh();});
  }
  return {open};
}

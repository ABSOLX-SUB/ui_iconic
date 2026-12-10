import {connect,request} from '../Client Dashboard/api.js';
import {esc,saveConnectionPlan} from './model.js';

function prepareCommunicationPlans(data,o,policy){
 const deptId=o.industryServices?.modules?.clinic?.deptId;
 if(!deptId)return;
 [
  ['Verified recipient & preferences','Read only','Hospital-held WhatsApp number or email, masked destination, verified contact token, guardian authorization where relevant, preferred language, confirmation permission, separate reminder-call permission and opt-out version'],
  ['Appointment confirmation messages','Confirmed request write','Hospital booking reference and revision, caller-selected permitted channel, verified recipient token, approved message template, secure booking-management link, idempotency key and provider delivery receipt'],
  ['Appointment reminder call jobs','Confirmed request write','Active hospital-confirmed booking reference, revision, verified phone token, explicit reminder-call permission, timezone, due time, quiet hours, expiry and delivery idempotency key'],
  ['Appointment changes & delivery events','Read only','Signed hospital booking event, monotonic revision, cancellation or check-in state; signed provider queued, accepted, delivered, failed, answered or no-answer event. Tenant and event-ID deduplication required']
 ].forEach(([name,access,allowedFields],i)=>{
  const id=o.id+'-appointment-communications-'+i;
  if(o.dataConnections?.some(c=>c.id===id))return;
  saveConnectionPlan(data,o.id,id,{name,deptId,kind:'Client API gateway',access,purpose:name,allowedFields,verification:'Verify tenant, booking ownership, contact authorization, channel consent and current revision before every attempt. Keep real destinations inside hospital infrastructure.',owner:'Hospital IT and appointment team to assign',failure:'Do not claim delivery. Use an idempotent delivery ledger; check uncertain results before retry. Suppress stale, cancelled, expired and opted-out jobs. Route failures to staff.',contractRef:'Hospital scheduling and communication contracts required'});
 });
 const marker='[Appointment communication policy]';
 for(const agent of data.agents.filter(a=>a.orgId===o.id&&a.deptId===deptId)){
  const original=String(agent.instructions||'').split(marker)[0].trim();
  agent.instructions=original+'\n\n'+marker+' After hospital confirmation, ask for the patient’s preferred '+policy.confirmation_channels.join(' or ')+' contact. Read it back and store it through the hospital contact gateway, not in dashboard notes. Obtain separate permission for the confirmation message and reminder calls. Use the saved appointment journey for timing. Never claim a message was delivered without a provider receipt. Rescheduling invalidates old jobs; cancellation, check-in or opt-out stops reminders. Failed delivery and missed calls go to '+policy.staff_team+'.';
 }
}

export function createAppointmentActions({getData,getOrgId,guard,commit,render,toast}){
 let dialog,busy=false;
 const field=(label,name,value,type='time')=>`<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" required></label>`;
 const check=(label,name,checked)=>`<label class="appointment-check"><input type="checkbox" name="${name}" ${checked?'checked':''}>${label}</label>`;
 async function open(mode){
  guard();if(dialog?.open)return;const o=getData().orgs.find(o=>o.id===getOrgId());if(!o?.healthcare)throw Error('Choose a healthcare workspace.');
  const path='/v1/client-workspaces/'+encodeURIComponent(o.id);
  dialog=document.createElement('dialog');dialog.className='client-invite-dialog';dialog.innerHTML='<div class="modal-content">Loading appointment policy…</div>';document.body.append(dialog);dialog.showModal();
  try{
   await connect();const config=await request(path);const p=config.appointment_journey;
   const tomorrow=new Date(Date.now()+2*86400000).toLocaleDateString('en-CA',{timeZone:'Asia/Colombo'});
   dialog.innerHTML=`<div class="modal-top"><div><span class="eyebrow">${esc(o.name)}</span><h2>${mode==='policy'?'Appointment communication rules':'Preview an appointment schedule'}</h2><p>${mode==='policy'?'Save the hospital’s preferred communication journey.':'Use fictional booking inputs. Nothing will be queued, sent or called.'}</p></div><button type="button" class="icon-button" data-close aria-label="Close appointment workflow">×</button></div><form class="modal-content"><div class="form-grid">${mode==='policy'?`
    <fieldset class="wide"><legend>Confirmation channel options</legend>${check('WhatsApp','whatsapp',p.confirmation_channels.includes('whatsapp'))}${check('Email','email',p.confirmation_channels.includes('email'))}</fieldset>
    ${check('Day-before reminder call','day_before',p.day_before)}${field('Day-before time · Sri Lanka','day_before_time',p.day_before_time)}${check('Appointment-morning reminder call','same_day',p.same_day)}${field('Morning time · Sri Lanka','same_day_time',p.same_day_time)}${field('Quiet hours start','quiet_start',p.quiet_start)}${field('Quiet hours end','quiet_end',p.quiet_end)}${field('Minimum minutes before appointment','minimum_lead_minutes',p.minimum_lead_minutes,'number')}${field('Staff exception team','staff_team',p.staff_team,'text')}`:`
    ${field('Fictional appointment date','date',tomorrow,'date')}${field('Appointment time · Sri Lanka','time','10:30')}<label>Hospital booking state<select name="booking_state"><option value="confirmed">Confirmed</option><option value="requested">Requested · not confirmed</option><option value="rescheduled">Rescheduled · confirmed change</option><option value="cancelled">Cancelled</option><option value="completed">Completed / checked in</option><option value="no_show">Missed visit</option></select></label><label>Patient’s selected channel<select name="channel"><option value="whatsapp">WhatsApp</option><option value="email">Email</option></select></label>${check('Example: hospital verified the recipient','contact_verified',true)}${check('Example: permission to send confirmation','confirmation_consent',true)}${check('Example: permission for reminder calls','reminder_call_consent',true)}${check('Example: patient opted out','opted_out',false)}
    <p class="form-note wide">No phone number, email address or patient record is needed for this rehearsal. The connected hospital must store and verify real contact details.</p>`}</div><p class="form-note">Booking confirmation comes from the hospital. Communications need recorded permission; reminder calls respect quiet hours. No production service is activated here.</p><p role="status"></p><div class="modal-actions"><button type="button" class="button" data-close>Close</button><button type="submit" class="button primary">${mode==='policy'?'Save rules':'Calculate schedule'}</button></div></form><div class="modal-content" data-result></div>`;
   dialog.addEventListener('click',e=>{if(e.target.closest('[data-close]')&&!busy){dialog.close();dialog.remove();}});
   dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();else dialog.remove();});
   dialog.querySelector('form').addEventListener('submit',async e=>{
    e.preventDefault();if(busy)return;busy=true;const status=dialog.querySelector('[role=status]'),submit=dialog.querySelector('[type=submit]');submit.disabled=true;status.textContent='Checking…';
    try{guard();const v=new FormData(e.target);
     if(mode==='policy'){
      const body={confirmation_channels:['whatsapp','email'].filter(c=>v.has(c)),day_before:v.has('day_before'),same_day:v.has('same_day'),day_before_time:v.get('day_before_time'),same_day_time:v.get('same_day_time'),quiet_start:v.get('quiet_start'),quiet_end:v.get('quiet_end'),minimum_lead_minutes:Number(v.get('minimum_lead_minutes')),staff_team:v.get('staff_team')};
      const saved=await request(path+'/appointment-journey','PUT',body);commit('Appointment communication rules saved',o.name,o.id,()=>{o.healthcare.journey=saved;prepareCommunicationPlans(getData(),o,saved);});render();status.textContent='Rules saved on the server. No messages or calls activated.';toast('Appointment rules saved.');
     }else{
      const body={appointment_at:v.get('date')+'T'+v.get('time')+':00+05:30',booking_state:v.get('booking_state'),channel:v.get('channel'),contact_verified:v.has('contact_verified'),confirmation_consent:v.has('confirmation_consent'),reminder_call_consent:v.has('reminder_call_consent'),opted_out:v.has('opted_out')};
      const result=await request(path+'/appointment-journey/preview','POST',body);
      dialog.querySelector('[data-result]').innerHTML=`<h3>Calculated schedule · rehearsal only</h3><div class="appointment-plan">${result.items.map(item=>`<article><span class="badge ${item.state==='Suppressed'?'amber':'blue'}">${esc(item.state)}</span><h3>${{confirmation:'Booking confirmation',day_before:'Day-before reminder',appointment_morning:'Appointment-morning reminder'}[item.kind]}</h3><p>${esc(item.channel==='voice_call'?'Voice call':item.channel==='whatsapp'?'WhatsApp':'Email')} · ${esc(new Date(item.at).toLocaleString('en-GB',{timeZone:'Asia/Colombo'}))} · Sri Lanka</p><p>${esc(item.reason)}</p></article>`).join('')}</div><p class="form-note">${esc(result.on_change)}</p>`;status.textContent='0 messages sent · 0 calls placed · 0 jobs queued';
     }
    }catch(error){status.textContent=error.message;}finally{busy=false;submit.disabled=false;}
   });
  }catch(error){dialog.innerHTML=`<div class="modal-content"><p>${esc(error.message)}</p><button class="button" data-close>Close</button></div>`;dialog.querySelector('[data-close]').onclick=()=>{dialog.close();dialog.remove();};}
 }
 return {'appointment-policy':()=>open('policy'),'appointment-preview':()=>open('preview')};
}

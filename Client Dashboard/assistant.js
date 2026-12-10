import {soulMascot} from './soul.js';
import {request} from './api.js';
import {esc} from './model.js';
import {icon} from './views.js';

export function createAssistant(){
 const host=document.createElement('div');host.className='assistant-widget';document.body.append(host);
 let context=null,key='',opened=false,messages=[],pending=false,generation=0,draft='',replyTimer;
 function mood(value){host.dataset.state=value;}
 function resting(){mood(pending?'thinking':draft?'typing':'idle');}
 function prompts(){return context?.outcome_focus==='healthcare'?['How many appointments were confirmed?','How do appointment reminders work?','How are report requests handled?']:context?.outcome_focus==='service'?['How are calls going today?','Which answers need review?','Which referrals need follow-up?']:['How many calls converted to sales?','Which follow-ups are overdue?','How did cold calls perform today?'];}
 function paint(focus=false){
  if(!context){host.hidden=true;return;}host.hidden=false;resting();
  host.innerHTML=`<button class="assistant-launcher" aria-label="Chat with Soul" aria-expanded="${opened}" aria-controls="workspace-assistant"><span class="soul-launcher-label"><strong>Ask Soul</strong><small>Your workspace guide</small></span>${soulMascot('launcher')}</button>${opened?`<section id="workspace-assistant" class="assistant-panel" role="dialog" aria-modal="false" aria-labelledby="assistant-title"><header><span class="assistant-symbol soul-symbol">${soulMascot('header')}</span><div><h2 id="assistant-title">Soul</h2><p>${esc(context.branding.short_name)} · ${context.sample?'Sample workspace':'Workspace information'}</p></div><button class="icon-button" data-chat="clear" aria-label="Clear conversation" ${pending?'disabled':''}>${icon('refresh')}</button><button class="icon-button" data-chat="close" aria-label="Close assistant">${icon('close')}</button></header><div class="assistant-conversation" role="log" aria-live="polite" aria-relevant="additions text">${messages.length?messages.map((m,i)=>`<article class="assistant-message ${m.role}"><small>${m.role==='user'?'You':'Soul'}</small><div>${esc(m.text)}</div>${m.cards?.length?`<div class="soul-insights">${m.cards.map(c=>`<div><strong>${esc(c.value)}</strong><span>${esc(c.label)}</span></div>`).join('')}</div>`:''}${i===messages.length-1&&m.followups?.length?`<div class="soul-followups" aria-label="Suggested questions">${m.followups.map(q=>`<button data-question="${esc(q)}" ${pending?'disabled':''}>${esc(q)}</button>`).join('')}</div>`:''}${m.notice?`<p class="assistant-mode">${esc(m.notice)}</p>`:''}${m.sources?.length?`<nav aria-label="Answer sources">${m.sources.map(s=>`<a href="#${esc(s.route)}">${esc(s.title)} ${icon('arrow')}</a>`).join('')}</nav>`:''}</article>`).join(''):`<div class="assistant-welcome"><span class="soul-welcome-art">${soulMascot('welcome')}</span><h3>Hi, I’m Soul.</h3><p>Your daily briefing, a question away. Ask about calls, service outcomes and what needs your attention.</p><small>Local information lookup is available now. AI-generated conversations require a configured provider.</small></div><div class="assistant-prompts">${prompts().map(q=>`<button data-question="${esc(q)}">${esc(q)} ${icon('arrow')}</button>`).join('')}</div>`}${pending?'<p class="assistant-thinking" role="status">Soul is checking your workspace<span class="soul-thinking-dots" aria-hidden="true"><i></i><i></i><i></i></span></p>':''}</div><form class="assistant-composer"><label class="sr-only" for="assistant-question">Your question</label><textarea id="assistant-question" name="question" maxlength="1500" rows="2" placeholder="Ask Soul about your workspace…" required ${pending?'disabled':''}>${esc(draft)}</textarea><button type="submit" aria-label="Send message" ${pending?'disabled':''}>${icon('send')}</button></form><footer>Only your permitted workspace information. Don’t enter passwords or customer account details.</footer></section>`:''}`;
  const log=host.querySelector('.assistant-conversation');if(log){const last=log.querySelector('.assistant-message:last-of-type');log.scrollTop=pending?log.scrollHeight:last?last.getBoundingClientRect().top-log.getBoundingClientRect().top+log.scrollTop-16:0;}
  if(focus&&!pending)host.querySelector('textarea')?.focus();
 }
 async function ask(value){
  const message=value.trim();if(!message||pending||!context)return;
  if(messages.length>=40){messages.push({role:'assistant',text:'Please clear this conversation to start a new one.'});paint();return;}
  const current=++generation,org=context.workspace.org_id;
  const previous_question=messages.filter(m=>m.role==='user').at(-1)?.text||'';
  clearTimeout(replyTimer);messages.push({role:'user',text:message});draft='';pending=true;paint();
  try{
   const data=await request((context.workspace.preview?'/v1/client-workspaces/':'/v1/client-portal/')+encodeURIComponent(org)+(context.workspace.preview?'/assistant-preview':'/assistant'),'POST',{message,previous_question,department:context.workspace.department||'',sample:!!context.sample});
   if(current!==generation)return;
   messages.push({role:'assistant',text:data.answer,notice:data.notice,sources:data.sources,cards:data.cards,followups:data.followups});
  }catch(e){if(current!==generation)return;messages.push({role:'assistant',text:'I couldn’t get an answer. '+e.message});draft=message;}
  finally{if(current===generation){pending=false;paint(opened);mood('reply');replyTimer=setTimeout(resting,1800);}}
 }
 host.addEventListener('click',e=>{
  if(e.target.closest('.assistant-launcher')){opened=!opened;paint(opened);return;}
  const action=e.target.closest('[data-chat]')?.dataset.chat;
  if(action==='close'){opened=false;paint();host.querySelector('.assistant-launcher')?.focus();}
  if(action==='clear'&&!pending){messages=[];draft='';paint(true);}
  const question=e.target.closest('[data-question]')?.dataset.question;if(question)void ask(question);
 });
 host.addEventListener('input',e=>{if(e.target.name==='question'){draft=e.target.value;resting();}});
 host.addEventListener('submit',e=>{e.preventDefault();void ask(draft);});
 host.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened){e.preventDefault();opened=false;paint();host.querySelector('.assistant-launcher')?.focus();}if(e.target.name==='question'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();void ask(draft);}});
 return {update(data){const next=data?[data.workspace.org_id,data.workspace.department,!!data.sample,JSON.stringify(data.workspace.access)].join('|'):'';if(next!==key){clearTimeout(replyTimer);generation++;messages=[];draft='';pending=false;key=next;}context=data;paint();}};
}

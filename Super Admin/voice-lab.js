// Backend-backed test console. Never imports client databases or stores auth tokens.
const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={en:'English',si:'Sinhala',ta:'Tamil','si-en':'Sinhala + English','ta-en':'Tamil + English'};
const key=()=>crypto.randomUUID();

export function createVoiceLab() {
  let csrf='',panel,source={},agent=null,call=null,cursor=0,timer,pollVersion=0,history=[],provider,sessionKey='',turnKey='',lastTurn='',busy=false,dirty=false,savedAgents=[];
  const transcripts=new Map();
  const q=selector=>panel?.querySelector(selector);
  async function api(path,method='GET',body) {
    const response=await fetch('/api/voice'+path,{method,credentials:'same-origin',headers:{'Content-Type':'application/json','X-Voice-Client':'super-admin',...(csrf?{'X-Voice-CSRF':csrf}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
    const value=await response.json();
    if(!response.ok)throw Error(value.error?.message||'Voice service request failed.');
    return value;
  }
  function message(text,error=false){const el=q('[data-message]');if(el){el.textContent=text;el.className=error?'form-error':'form-note';}}
  function active(){return call&&['connecting','active'].includes(call.state);}
  function controls(){
    if(!panel)return;
    q('[data-lab=save]').disabled=busy||!csrf||active();
    q('[data-lab=publish]').disabled=busy||!agent||dirty||active();
    q('[data-lab=start]').disabled=busy||!agent?.published||dirty||active();
    q('[data-lab=send]').disabled=busy||call?.state!=='active';
    q('[data-lab=interrupt]').disabled=busy||call?.state!=='active';
    q('[data-lab=end]').disabled=busy||!active();
    q('[data-lab=connect]').disabled=busy||active();
    q('[data-lab=history]').disabled=busy||!csrf;
    q('[data-saved]').disabled=busy||active();
    for(const el of panel.querySelectorAll('[name=name],[name=greeting],[name=instructions]'))el.disabled=busy||active();
    q('[data-revision]').textContent=dirty?'Unsaved changes — save before publishing or starting':agent?`Saved revision ${agent.revision} · Published ${agent.published||'not yet'}`:'No server revision saved';
    q('[data-status]').textContent=call?`${call.mode} · ${call.state} · revision ${call.revision}`:'No active test';
  }
  async function refreshHistory(){history=(await api('/v1/calls?tenant_id=local-voice-lab')).items;drawHistory();}
  function drawHistory(){q('[data-history]').innerHTML=history.length?history.map(c=>`<article class="voice-history-row"><div><strong>${escape(c.id.slice(0,17))}</strong><small>${escape(new Date(c.created*1000).toLocaleString())} · ${escape(labels[c.language])} · revision ${c.revision} · ${escape(c.state)}</small></div><button class="button" data-lab="inspect" data-call="${escape(c.id)}">${['connecting','active'].includes(c.state)?'Resume':'Transcript'}</button></article>`).join(''):'<p class="muted">No server test calls yet.</p>';}
  function drawTranscript(){q('[data-transcript]').innerHTML=[...transcripts.values()].map(t=>`<article><strong>${t.role==='caller'?'You':'Agent'}${t.stopped?' · '+escape(t.stopped):t.final?'':' · responding'}</strong><p>${escape(t.text)}</p></article>`).join('')||'<p class="muted">Your test conversation will appear here.</p>';}
  function resetConversation(){
    clearTimeout(timer);pollVersion++;cursor=0;transcripts.clear();turnKey='';lastTurn='';
    q('[data-timing]').textContent='Audible response latency: not measured.';
    q('[name=turn]').value='';drawTranscript();
  }
  async function poll(){
    if(!call||!panel?.isConnected)return;
    clearTimeout(timer);
    const polledCall=call.id,version=++pollVersion;
    try {
      const value=await api(`/v1/calls/${encodeURIComponent(polledCall)}/events?after=${cursor}`);
      if(!panel?.isConnected||call?.id!==polledCall||version!==pollVersion)return;
      cursor=value.cursor;call.state=value.state;
      for(const event of value.items){const p=event.payload;
        if(event.type==='transcript')transcripts.set(p.turn_id+':'+p.role,p);
        if(event.type==='timing')q('[data-timing]').textContent=`Queue ${Math.round(p.queue_ms)} ms · first scripted text ${Math.round(p.worker_first_text_ms)} ms · worker ${Math.round(p.worker_total_ms)} ms. Audible latency: not measured.`;
        if(event.type==='tool')message(`Test action saved: ${p.reference}. No external action was taken.`);
        if(event.type==='interrupted'){for(const t of transcripts.values())if(!t.final)t.stopped='interrupted';message('Response interrupted. You can send the next turn.');}
        if(event.type==='status'&&['completed','failed'].includes(p.state)){for(const t of transcripts.values())if(!t.final&&!t.stopped)t.stopped='stopped';message(p.reason?`Call ended: ${p.reason}`:'Test ended. Transcript saved in server history.',p.state==='failed');}
      }
      drawTranscript();controls();
      if(active()||value.items.length===200)timer=setTimeout(poll,250);
      else await refreshHistory();
    }catch(error){if(panel?.isConnected&&call?.id===polledCall&&version===pollVersion)message(error.message+' Use Resume from history to reconnect.',true);}
  }
  async function connect(){
    const session=await api('/v1/dev/session','POST',{});csrf=session.csrf;
    const me=await api('/v1/me');if(!me.workspaces.some(w=>w.id==='local-voice-lab'))throw Error('Local voice workspace membership is missing.');
    provider=await api('/v1/providers');
    q('[data-provider]').textContent=provider.mock_worker_ready?'Local worker connected. Real speech providers are not verified.':'Local API connected. Start the separate voice worker before testing.';
    q('[data-capabilities]').innerHTML=provider.languages.map(l=>`<tr><td>${escape(labels[l.language])}</td><td>${escape(l.documented)}</td><td>${escape(l.tested)}</td></tr>`).join('');
    savedAgents=(await api('/v1/agents?tenant_id=local-voice-lab')).items;
    drawSaved();
    await refreshHistory();message('Connected to the local test workspace. Client records are not imported.');
  }
  function drawSaved(){
    const sel=q('[data-saved]');sel.innerHTML='<option value="">New test agent</option>'+savedAgents.map(a=>`<option value="${escape(a.id)}">${escape(a.name)} · v${a.revision}</option>`).join('');
    sel.value=agent?.id||'';
    sel.onchange=()=>{agent=savedAgents.find(a=>a.id===sel.value)||null;dirty=false;for(const f of ['name','greeting','instructions'])q(`[name=${f}]`).value=agent?.draft[f]||source[f]||({name:'Local browser agent',greeting:'Hello. How can I help?',instructions:'Use approved knowledge only.'})[f];controls();};
  }
  const actions={
    connect,
    save:async()=>{const config={name:q('[name=name]').value.trim(),greeting:q('[name=greeting]').value.trim(),instructions:q('[name=instructions]').value.trim(),languages:Object.keys(labels),voice:'default'};
      if(!config.name||!config.greeting||!config.instructions)throw Error('Enter an agent name, greeting and instructions.');
      const result=await api('/v1/agents'+(agent?'/'+agent.id:''),agent?'PUT':'POST',{tenant_id:'local-voice-lab',config,expected_revision:agent?.revision});
      agent={...result,name:config.name,draft:config,published:null};dirty=false;savedAgents=savedAgents.filter(a=>a.id!==agent.id);savedAgents.push(agent);drawSaved();sessionKey='';message('Draft saved in the backend. Validate and publish it for local testing.');},
    publish:async()=>{await api(`/v1/agents/${agent.id}/validate`,'POST',{});const result=await api(`/v1/agents/${agent.id}/publish`,'POST',{expected_revision:agent.revision});agent.published=result.published_revision;sessionKey='';message('Immutable revision published for testing. This does not activate a client service.');},
    start:async()=>{sessionKey ||=key();call=await api('/v1/voice/sessions','POST',{agent_id:agent.id,language:q('[name=language]').value,mode:'mock',key:sessionKey});sessionKey='';resetConversation();await poll();message('Local text simulation started. No microphone, LLM, audio recording or customer credit charge.');},
    send:async()=>{const text=q('[name=turn]').value.trim(),language=q('[name=language]').value;if(!text)throw Error('Type a test message.');const content=JSON.stringify({text,language});if(content!==lastTurn){turnKey=key();lastTurn=content;}await api(`/v1/calls/${call.id}/turns`,'POST',{text,language,key:turnKey});turnKey='';lastTurn='';q('[name=turn]').value='';},
    interrupt:async()=>{await api(`/v1/calls/${call.id}/interrupt`,'POST',{});},
    end:async()=>{await api(`/v1/calls/${call.id}/end`,'POST',{});clearTimeout(timer);await poll();},
    history:refreshHistory,
    inspect:async button=>{if(active()&&call.id!==button.dataset.call)throw Error('End the current test before opening another transcript.');call=history.find(c=>c.id===button.dataset.call);resetConversation();q('[name=language]').value=call.language;await poll();},
  };
  async function close(){if(busy){message('Wait for the current request to finish.');return;}if(active()){try{await actions.end();}catch(error){message('Could not confirm hang-up. '+error.message,true);return;}}clearTimeout(timer);pollVersion++;panel?.close();panel?.remove();panel=null;}
  async function open(value={}){
    if(panel?.open){panel.focus();return;}
    source=value;dirty=false;savedAgents=[];agent=null;call=null;csrf='';cursor=0;transcripts.clear();history=[];sessionKey='';
    panel=document.createElement('dialog');panel.className='voice-lab';panel.setAttribute('aria-labelledby','voice-lab-title');
    panel.innerHTML=`<div class="modal-top"><div><span class="eyebrow">ICORENIC · LOCAL VOICE LAB</span><h2 id="voice-lab-title">Browser test</h2><p>Test the server workflow before connecting speech providers.</p></div><button class="icon-button" data-lab="close" aria-label="Close browser test">×</button></div>
      <div class="modal-content"><p class="form-note"><strong>Local text simulation.</strong> Scripted responses validate the software flow. No speech recognition, synthesized speech, customer database access, recording or billing is performed.</p>
      <div class="actions"><button class="button primary" data-lab="connect">Connect local workspace</button><span data-provider>API not connected</span></div>
      <p data-message role="status" aria-live="polite"></p>
      <div class="voice-lab-grid"><section><h3>1. Agent configuration</h3><label>Saved test agent<select data-saved><option>Connect to load saved agents</option></select></label>
      <label>Agent name<input name="name" maxlength="120" value="${escape(source.name||'Local browser agent')}"></label><label>Greeting<textarea name="greeting" maxlength="1000" rows="2">${escape(source.greeting||'Hello. How can I help with this local test?')}</textarea></label><label>Instructions<textarea name="instructions" maxlength="5000" rows="3">${escape(source.instructions||'Answer only from approved information. Ask before creating a callback. Never invent prices or eligibility.')}</textarea></label><p class="muted">The mock uses fixed replies; these instructions are saved for future provider integration.</p>
      <div class="actions"><button class="button" data-lab="save" disabled>Save test draft</button><button class="button" data-lab="publish" disabled>Validate & publish</button></div><p data-revision class="muted"></p>
      </section><section><h3>2. Conversation</h3><label>Test language<select name="language">${Object.entries(labels).map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></label><div class="actions"><button class="button primary" data-lab="start" disabled>Start simulation</button><button class="button" disabled title="Providers are not configured">Microphone call unavailable</button></div><p data-status role="status"></p>
      <div data-transcript class="transcript voice-transcript"></div><label>Test message<textarea name="turn" rows="2" maxlength="2000" placeholder="Ask about a loan, or request a callback"></textarea></label><div class="actions"><button class="button primary" data-lab="send" disabled>Send message</button><button class="button" data-lab="interrupt" disabled>Interrupt</button><button class="button" data-lab="end" disabled>End test</button></div><p data-timing class="muted">Audible response latency: not measured.</p></section></div>
      <h3>Saved server test history</h3><button class="button" data-lab="history" disabled>Refresh history</button><div data-history></div>
      <details><summary>Provider capability evidence</summary><div class="table-scroll"><table><thead><tr><th>Language</th><th>Supplied provider documentation</th><th>Real audio test</th></tr></thead><tbody data-capabilities></tbody></table></div></details></div>`;
    panel.addEventListener('input',event=>{if(['name','greeting','instructions'].includes(event.target.name)){dirty=true;controls();}});
    panel.addEventListener('cancel',event=>{event.preventDefault();void close();});
    panel.addEventListener('click',async event=>{const b=event.target.closest('[data-lab]');if(!b)return;if(b.dataset.lab==='close'){await close();return;}if(busy)return;busy=true;controls();panel.setAttribute('aria-busy','true');try{await actions[b.dataset.lab]?.(b);}catch(error){message(error.message,true);}finally{busy=false;if(panel){panel.removeAttribute('aria-busy');controls();}}});
    document.body.append(panel);panel.showModal();drawTranscript();controls();
  }
  return {open};
}

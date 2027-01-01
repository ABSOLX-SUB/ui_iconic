import {readBilling,formatTokens,serviceName,refreshBilling,updateCreditDisplay} from './billing-client.js';
import {platformRequest} from './auth-client.js';
import {sendContactRequest} from './public-request-client.js';
import {bindAuthPage} from './auth-pages.js';
import {mountSiteShell} from '../editorial/site-shell.js';
import {esc,link,button,field,select,notice,intro,table} from './components.js';
import {publicRoutes,publicNav,wrap,samples,auth,docs,quickstart,callCenter,demo,legal,plans} from './public-pages.js';
import {validateSheet,searchKnowledge,demoAgents,demoReply} from './model.js';
import {voiceTestView,bindVoiceTest} from './voice-test.js';
import {bindVoicePreviews} from '../editorial/voice-previews.js';


const titles={'voice-samples':'Voice samples',docs:'Documentation',quickstart:'Quick start',terms:'Terms',privacy:'Privacy','acceptable-use':'Acceptable use','sign-in':'Sign in','sign-up':'Sign up','sign-out':'Sign out','reset-password':'Password reset','update-password':'New password','api-keys':'API keys',balance:'Balance & top-up',usage:'Usage','try-voice':'Voice to voice','call-center':'AI Call Agents','call-demo':'Agent demo','demo-result':'Demo result','buy-call-center':'Choose call center',buyers:'Call-center buyers','product-sheets':'Product sheets','knowledge-test':'Knowledge test',documents:'Document upload'};
const localNotice='Local preview · records stay in this browser and are not a secure cloud workspace.';
export function initSuite(ctx){
  const storageKey='icorenic.website-additions.v1'+'.'+(ctx.accountScope||'guest');
  const {state,save,render,modal,closeModal,toast,copy,download}=ctx;
  let data={keys:[],sheets:[],buyers:[],usage:[]},cleanup=()=>{},controller;
  try{const saved=JSON.parse(localStorage.getItem(storageKey)||'null');if(saved)data={keys:Array.isArray(saved.keys)?saved.keys:[],sheets:Array.isArray(saved.sheets)?saved.sheets:[],buyers:Array.isArray(saved.buyers)?saved.buyers:[],usage:Array.isArray(saved.usage)?saved.usage:[]};}catch{}
  const persist=next=>{try{localStorage.setItem(storageKey,JSON.stringify(next));data=next;return true;}catch{toast('Browser storage is unavailable or full. Nothing was saved.');return false;}};
  const $=s=>document.querySelector(s);
  const store=ctx.recordStore,SHEETS='product-sheets',cloud=Boolean(store?.handles(SHEETS));
  const sheets=()=>cloud?store.items(SHEETS):data.sheets;
  const sheetNotice=()=>{
    if(!cloud)return notice(localNotice);
    store.ensure(SHEETS);
    if(store.status(SHEETS)==='loading')return notice('Loading product sheets from your account…');
    if(store.status(SHEETS)==='error')return notice('Product sheets could not be loaded. '+store.error(SHEETS))+button('Try again','reload-sheets');
    return notice('Saved in your account and shared with your workspace.')+(data.sheets.length?notice(`${data.sheets.length} older product sheet(s) are saved only in this browser.`)+button('Move to my account','import-sheets'):'');
  };

  let serverKeys = [];
  let keyError = '';
  let keyLoadVersion = 0;

  async function refreshKeys() {
    const version = ++keyLoadVersion;

    try {
      const result = await platformRequest('/v1/api-keys');

      if (version !== keyLoadVersion) return false;

      serverKeys = result.items.map(k => ({
        id: k.id,
        name: k.name,
        mode: 'live',
        scopes: ['Workspace API access'],
        prefix: k.maskedKey,
        created: k.createdAt,
        revoked: false
      }));

      keyError = '';
      return true;
    } catch (error) {
      if (version !== keyLoadVersion) return false;
      serverKeys = [];
      keyError = error.message;
      return false;
    }
  }
  const money=n=>`LKR ${Number(n).toLocaleString('en-LK',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
  const shell=(tag,title,desc,content)=>`<div class="suite-page">${intro(tag,title,desc)}${content}</div>`;
  const keyView=()=>shell('DEVELOPER WORKSPACE','Keys to your next idea.','Manage names, scopes and test access before connecting your API.',notice('Sandbox demonstration. These preview keys do not authenticate with any service. Live keys must be issued and revoked by your backend.')+`<div class="suite-actions">${button('Create preview key','new-key')}${link('API reference','docs')}</div>`+table(['Name','Mode / scopes','Key prefix','Created','Status',''],data.keys.map(k=>[esc(k.name),`${esc(k.mode)}<br><small>${esc(k.scopes.join(', '))}</small>`,`<code>${esc(k.prefix)}…</code>`,esc(new Date(k.created).toLocaleDateString()),esc(k.revoked?'Revoked locally':'Preview only'),k.revoked?'':button('Revoke','revoke-key',`data-id="${esc(k.id)}"`)]),'No preview keys yet. Create one to review the show-once flow.'));
  const billingStatus=()=> {
    const b = readBilling();

    return b.loaded
      ? ''
      : notice(esc(b.error || 'Billing data is unavailable.'));
  };

  const billingRows=()=>readBilling().items.map(item=>[
    esc(new Date(item.createdAt).toLocaleString('en-LK')),
    esc(serviceName(item.service)),
    esc(formatTokens(item.tokensUsed))
  ]);

  const balanceView=()=> {
    const b = readBilling();

    return shell(
      'BILLING',
      'A little more room to create.',
      'Your Platform token wallet.',
      billingStatus() +
      `<div class="suite-two">
        <section class="panel">
          <span class="eyebrow">AVAILABLE BALANCE</span>
          <div class="suite-stat">${esc(formatTokens(b.balance))}</div>
          <p>Available tokens in your workspace.</p>
          <span class="suite-tag">Unit: tokens</span>
        </section>

        <section class="panel">
          <h2>Top up your balance</h2>
          <p>Token purchases and PayHere checkout are not enabled yet.</p>
          <button class="btn dark" type="button" disabled>Top up unavailable</button>
        </section>
      </div>

      <div class="suite-actions section-gap">
        ${button('Refresh balance','refresh-billing')}
        ${link('Usage history','usage')}
      </div>

      <section class="section-gap">
        <h2>Recent token usage</h2>
        ${table(
          ['Date','Service','Tokens used'],
          billingRows(),
          b.loaded ? 'No recorded token deductions yet.' : 'Usage unavailable.'
        )}
      </section>`
    );
  };

  const usageView=()=> {
    const b = readBilling();
    const total = b.items.reduce((n,item)=>n+item.tokensUsed,0);

    const services = [
      'voice_agent',
      'text_to_speech',
      'speech_to_text'
    ];

    return shell(
      'WORKSPACE ACTIVITY',
      'See where your voice takes you.',
      'Recent token deductions recorded by Platform.',
      billingStatus() +
      `<div class="suite-grid">

        <section class="panel">
          <span class="eyebrow">AVAILABLE TOKENS</span>
          <div class="suite-stat">${esc(formatTokens(b.balance))}</div>
        </section>

        <section class="panel">
          <span class="eyebrow">RECENT USAGE RECORDS</span>
          <div class="suite-stat">${b.loaded?b.items.length:'Unavailable'}</div>
        </section>

        <section class="panel">
          <span class="eyebrow">RECENT TOKENS USED</span>
          <div class="suite-stat">${b.loaded?formatTokens(total):'Unavailable'}</div>
        </section>

      </div>

      <section class="section-gap">
        <h2>Usage by service</h2>

        ${table(
          ['Service','Tokens used'],
          services.map(service=>[
            serviceName(service),
            b.loaded
              ? formatTokens(b.items
                  .filter(item=>item.service===service)
                  .reduce((n,item)=>n+item.tokensUsed,0))
              : 'Unavailable'
          ]),
          'No usage available.'
        )}

      </section>

      <div class="suite-actions section-gap">
        ${button('Refresh usage','refresh-billing')}
        ${button('Export recorded usage','export-billing')}
        ${link('Balance','balance')}
      </div>

      <section class="section-gap">
        <h2>Recent usage history</h2>
        <p>Showing up to 100 recent token deductions, not lifetime consumption.</p>

        ${table(
          ['Time','Service','Tokens used'],
          billingRows(),
          b.loaded?'No recorded token deductions yet.':'Usage unavailable.'
        )}
      </section>`
    );
  };
  const sheetsView=()=>shell('CALL CENTER','The details behind every answer.','Keep your product rates and validity dates ready for an agent.',sheetNotice()+`<div class="suite-actions">${button('Add product sheet','new-sheet')}${link('Knowledge test','knowledge-test')}</div>`+table(['Product','Rate','Valid dates','Details',''],sheets().map(s=>[esc(s.name),money(s.rate),`${esc(s.from)} → ${esc(s.to)}`,esc(s.description),`${button('Edit','edit-sheet',`data-id="${esc(s.id)}"`)} ${button('Delete','delete-sheet',`data-id="${esc(s.id)}"`)}`]),'No product sheets yet.'));
  const documentView=()=>shell('KNOWLEDGE','Give your agent the right context.','Upload business information to your existing knowledge library.',notice('Plain text and Markdown only, up to 400 KB and 100,000 characters per file. PDF extraction and semantic indexing are not supported.')+`<div class="suite-two"><section class="panel"><h2>Add documents</h2><label class="field suite-file"><span>Choose .txt or .md documents</span><input id="suite-documents" type="file" accept=".txt,.md,text/plain,text/markdown" multiple></label><p id="suite-upload-status" class="suite-status" role="status"></p><small>Document text is saved in your authenticated Platform workspace.</small></section><section class="panel"><h2>Your knowledge library</h2><p>${state.knowledge.length} saved sources. Edit or delete them in the existing knowledge library.</p><div class="suite-actions">${link('Open library','knowledge')}${link('Test knowledge','knowledge-test')}</div></section></div>`);
  const knowledgeView=()=>{if(cloud)store.ensure(SHEETS);return shell('KNOWLEDGE TEST','Check the answer before the conversation.','Find relevant passages in your saved documents and product sheets.',notice('Local keyword matching, not an AI answer. Results show source excerpts so you can check what information is available.')+`<section class="panel"><form id="suite-knowledge-form">${field('Question or keywords','query',{extra:'maxlength="200"',value:''})}<button class="btn dark" type="submit">Find matching sources →</button></form><div id="suite-knowledge-results" aria-live="polite"></div></section><div class="suite-actions">${link('Upload documents','documents')}${link('Product sheets','product-sheets')}</div>`);};
  let demoTurns=[],demoAgent='support',lastResult=null;
  const demoResult=()=>wrap(intro('DEMO RESULT','A conversation, made clearer.','Review what happened in your fictional example.')+(lastResult?`<div class="suite-two"><section class="panel"><h2>${esc(lastResult.name)}</h2><p>${esc(lastResult.outcome)}</p><span class="suite-tag">${lastResult.turns.length} message${lastResult.turns.length===1?'':'s'} · scripted demo</span><p class="section-gap">No real customer records, payment, order or handoff was created.</p><div class="suite-actions">${link('Try another demo','call-demo')}${link('Explore plans','call-center')}</div></section><section class="panel"><h2>Conversation summary</h2>${lastResult.turns.map(t=>`<div class="suite-results"><strong>You</strong><p>${esc(t.question)}</p><strong>Demo agent</strong><p>${esc(t.reply)}</p></div>`).join('')}</section></div>`:notice('No demo result yet. Start a demo to see a conversation summary.')+link('Start demo','call-demo')));
  const buyView=()=>{const plan=plans.find(p=>p.id===location.hash.split('/')[1])||plans[0];return wrap(intro('CALL CENTER','Make room for better conversations.','Send your plan request to our team. No subscription or charge is created.')+`<div class="suite-two"><section class="panel"><span class="suite-tag">${plan.name}</span><h2 class="section-gap">${plan.description}</h2><ul>${plan.items.map(i=>`<li>${i}</li>`).join('')}</ul>${notice('Your request goes to the ICORENIC team, who will confirm the price with you.')}</section><section class="panel"><form id="suite-buy-form"><input type="hidden" name="plan" value="${plan.id}">${field('Business name','business',{extra:'maxlength="100"'})}${field('Contact name','contact',{extra:'maxlength="80"'})}${field('Work email','email',{type:'email',extra:'maxlength="150"'})}${select('Expected monthly conversations','volume',[['under-1000','Under 1,000'],['1000-10000','1,000–10,000'],['over-10000','Over 10,000']])}<button class="btn dark" type="submit">Review request →</button></form></section></div>`);};
  const buyersView=()=>shell('CALL CENTER REQUESTS','Your next conversations, in one place.','Plan requests sent from this browser.',notice('A copy of what you sent. The ICORENIC team replies by email.')+`<label class="field"><span>Search business or plan</span><input id="suite-buyers-search" placeholder="Search requests"></label><div id="suite-buyers-results">${buyersTable(data.buyers)}</div><div class="suite-actions">${link('Explore plans','call-center')}</div>`);
  const buyersTable=rows=>table(['Business','Plan','Contact','Created','Status'],rows.map(b=>[esc(b.business),esc(plans.find(p=>p.id===b.plan)?.name||b.plan),`${esc(b.contact)}<br>${esc(b.email)}`,esc(new Date(b.at).toLocaleDateString()),b.sent?'Sent to ICORENIC':'Draft · not submitted']),'No saved requests yet.');
  const views={'voice-samples':samples,docs,quickstart,terms:()=>legal('terms'),privacy:()=>legal('privacy'),'acceptable-use':()=>legal('acceptable-use'),...Object.fromEntries(['sign-in','sign-up','sign-out','reset-password','update-password'].map(k=>[k,()=>auth(k)])),'api-keys':keyView,balance:balanceView,usage:usageView,'try-voice':voiceTestView,'call-center':callCenter,'call-demo':demo,'demo-result':demoResult,'buy-call-center':buyView,buyers:buyersView,'product-sheets':sheetsView,documents:documentView,'knowledge-test':knowledgeView};

  function openKey() {
    modal(
      'Create an API key',
      'This key grants access to your workspace APIs. Keep it secure.',
      `<form id="suite-key-form">
        ${field('Key name','name',{extra:'maxlength="100"'})}
        <p class="suite-status" id="suite-key-status" role="status"></p>
        <button class="btn dark" type="submit">Create API key</button>
      </form>`
    );

    $('#suite-key-form').onsubmit = async event => {
      event.preventDefault();

      const form = event.currentTarget;
      const name = String(new FormData(form).get('name') || '').trim();
      const submit = form.querySelector('button[type=submit]');
      const status = $('#suite-key-status');

      if (!name) {
        status.textContent = 'Enter a key name.';
        return;
      }

      submit.disabled = true;
      status.textContent = 'Creating your key...';

      try {
        const created = await platformRequest('/v1/api-keys', {
          method: 'POST',
          body: {name}
        });

        if (typeof created.key !== 'string') {
          throw new Error('The server did not return an API key.');
        }

        if (!form.isConnected || !$('#modal').open) {
          await refreshKeys();
          toast('Key created. Revoke it if you did not save the secret.');
          return;
        }

        modal(
          'Your API key is ready.',
          'Copy your key now. The full secret will not be shown again.',
          `<code class="suite-key" id="suite-once-key">${esc(created.key)}</code>
           <div class="suite-actions">
             ${button('Copy API key','copy-key')}
             ${button('I have saved it','key-done')}
           </div>
           <small>Keep this key private. Never publish it in frontend code.</small>`
        );

        $('#modal').addEventListener('close', () => {
          $('#modal-body').replaceChildren();

          refreshKeys().then(() => {
            if (location.hash.split('/')[0] === '#api-keys') {
              render();
            }
          });
        }, {once:true});

      } catch (error) {
        if (form.isConnected) {
          status.textContent = error.message;
          submit.disabled = false;
        }
      }
    };
  }
  function editSheet(id){const s=sheets().find(x=>x.id===id)||{id:crypto.randomUUID(),name:'',rate:'',from:'',to:'',description:''};modal(id?'Edit product sheet':'A product your agent can explain.',cloud?'Rates are entered in LKR. Saved in your account.':'Rates are entered in LKR. Save a draft on this device.',`<form id="suite-sheet-form">${field('Product name','name',{value:s.name,extra:'maxlength="100"'})}${field('Rate in LKR','rate',{type:'number',value:s.rate,extra:'min="0" step="0.01"'})}<div class="form-grid">${field('Valid from','from',{type:'date',value:s.from})}${field('Valid until','to',{type:'date',value:s.to})}</div><label class="field"><span>Product details</span><textarea name="description" maxlength="3000">${esc(s.description)}</textarea></label><p class="suite-status" id="suite-sheet-status" role="alert"></p><button class="btn dark" type="submit">Save product sheet</button></form>`);$('#suite-sheet-form').onsubmit=async e=>{e.preventDefault();const item={id:s.id,...Object.fromEntries(new FormData(e.currentTarget))};const error=validateSheet(item);if(error){$('#suite-sheet-status').textContent=error;return;}item.name=item.name.trim();item.rate=Number(item.rate);if(cloud){const form=e.currentTarget,submit=form.querySelector('[type=submit]'),status=$('#suite-sheet-status');submit.disabled=true;status.textContent='Saving…';try{await store.save(SHEETS,item,id);if(form.isConnected)closeModal();render();toast('Product sheet saved in your account.');}catch(error){if(form.isConnected){status.textContent=error.status===403?'Only the workspace owner or an admin can change product sheets.':error.message;submit.disabled=false;}else toast('Product sheet was not saved. '+error.message);}return;}if(persist({...data,sheets:[item,...data.sheets.filter(x=>x.id!==item.id)]})){closeModal();render();toast('Product sheet saved on this device.');}};}
  function afterRender(route){
    cleanup();cleanup=()=>{};controller?.abort();controller=new AbortController();const signal=controller.signal;
    const known=Object.hasOwn(views,route),pub=publicRoutes.includes(route);
    document.body.classList.toggle('suite-view',route!=='website');
    if(pub){document.body.classList.add('public-view');document.body.classList.remove('motion-home');$('#public-nav').innerHTML=publicNav();}
    if(known){document.title=`${titles[route]} — ICORENIC`;$('#route-announcement').textContent=titles[route]+' loaded';}
    // Keep existing tools and saved state; add useful paths without replacing their forms.
    const toolLinks={settings:[['Sign in','sign-in'],['Sign out','sign-out'],['Privacy','privacy']],home:[['Account','sign-in'],['Voice samples','voice-samples'],['Voice to voice','try-voice'],['Balance','balance'],['Docs','docs']],agents:[['Demo agents','call-demo'],['Product sheets','product-sheets'],['Call-center plans','call-center']],knowledge:[['Upload documents','documents'],['Test knowledge','knowledge-test'],['Product sheets','product-sheets']],analytics:[['Usage','usage'],['Tickets','records/tickets'],['Leads','records/leads']],records:[['Agents','agents'],['Call logs','analytics'],['Tickets','records/tickets'],['Leads','records/leads']], 'developer-hub':[['API keys','api-keys'],['Usage','usage'],['Documentation','docs']]};
    if(route==='product'&&location.hash.endsWith('/agents')&&!$('#main').querySelector('.ap-page'))$('#main').insertAdjacentHTML('afterbegin',`<nav class="suite-subnav" aria-label="Call center"><a href="#call-center">Plans</a><a href="#call-demo">Demo agents</a><a href="#buy-call-center">Prepare a request</a></nav>`);
    if(toolLinks[route])$('#main').insertAdjacentHTML('afterbegin',`<nav class="suite-subnav" aria-label="Related tools">${toolLinks[route].map(([l,h])=>`<a href="#${h}">${l}</a>`).join('')}</nav>`);
    mountSiteShell(route);
    if(route==='voice-samples'&&$('[data-voice-sample]')){const root=$('.suite-page'),player=bindVoicePreviews(root);root.addEventListener('click',e=>{const card=e.target.closest('[data-voice-sample]');if(card)player.play(card);},{signal});cleanup=player.destroy;}
    if(route==='try-voice')cleanup=bindVoiceTest($('#main'),entry=>persist({...data,usage:[entry,...data.usage].slice(0,200)}));
    bindAuthPage(document.querySelector('#main'),signal);
    if($('#suite-topup'))$('#suite-topup').onsubmit=e=>{e.preventDefault();const amount=Number(new FormData(e.currentTarget).get('amount'));if(!Number.isFinite(amount)||amount<100||amount>100000)return;$('#suite-topup-status').textContent=`${money(amount)} selected. PayHere is not connected, so checkout is unavailable and no charge was made.`;};
    if($('#suite-buyers-search'))$('#suite-buyers-search').oninput=e=>{const q=e.target.value.toLowerCase();$('#suite-buyers-results').innerHTML=buyersTable(data.buyers.filter(b=>(b.business+' '+b.plan).toLowerCase().includes(q)));};
    if($('#suite-knowledge-form'))$('#suite-knowledge-form').onsubmit=e=>{e.preventDefault();const q=new FormData(e.currentTarget).get('query');const sources=[...state.knowledge,...sheets().map(s=>({id:s.id,name:s.name,text:`${s.name}. ${money(s.rate)}. Valid ${s.from} to ${s.to}. ${s.description}`}))];const matches=searchKnowledge(sources,q);$('#suite-knowledge-results').innerHTML=matches.length?matches.map(m=>`<section class="suite-results"><h3>${esc(m.name)}</h3><p>${esc(m.excerpt)}</p><small>Source excerpt · keyword match</small></section>`).join(''):'<p class="suite-status">No matching source found. Add information or try different keywords.</p>';};
    if($('#suite-documents'))$('#suite-documents').onchange=async e=>{
      const input=e.target;
      const files=[...input.files];
      const status=$('#suite-upload-status');

      if(files.length>5){
        status.textContent='Choose up to 5 documents at a time.';
        return;
      }

      input.disabled=true;
      status.textContent='Saving documents to Platform...';

      let added=0;
      const issues=[];

      try{
        for(const file of files){
          if(signal.aborted)break;

          if(!/\.(txt|md)$/i.test(file.name)||file.size>400000){
            issues.push(`${file.name}: use TXT or Markdown under 400 KB.`);
            continue;
          }

          try{
            const text=await file.text();

            if(signal.aborted)break;

            await ctx.knowledgePersistence.saveSource({
              name:file.name,
              content:text
            });

            added++;
          }catch{
            issues.push(`${file.name}: could not be saved.`);
          }
        }

        if(!signal.aborted){
          status.textContent=`${added} document(s) saved to Platform. ${issues.join(' ')}`;
        }
      }finally{
        input.disabled=false;
        input.value='';
      }
    };
    if($('#suite-buy-form'))$('#suite-buy-form').onsubmit=e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));if(!values.business.trim()||!values.contact.trim())return;modal('Review your call-center request.','This sends your request to ICORENIC. It does not start a subscription or take a payment.',`<div class="suite-page"><p><strong>${esc(values.business)}</strong></p><p>${esc(values.contact)} · ${esc(values.email)}</p><p>Plan: ${esc(plans.find(p=>p.id===values.plan)?.name)}<br>Monthly conversations: ${esc(values.volume)}</p><p>Price: to be confirmed</p>${button('Send request','send-buyer')}<p class="suite-status" id="suite-buy-status" role="status"></p></div>`);$('[data-suite=send-buyer]').onclick=async click=>{const send=click.currentTarget,status=$('#suite-buy-status');send.disabled=true;status.textContent='Sending your request…';const planName=plans.find(p=>p.id===values.plan)?.name||values.plan;try{await sendContactRequest({name:values.contact.trim(),email:values.email.trim(),company:values.business.trim(),service:'Call center plan: '+planName,message:`Plan request: ${planName}\nExpected monthly conversations: ${values.volume}`});persist({...data,buyers:[{...values,id:crypto.randomUUID(),at:new Date().toISOString(),sent:true},...data.buyers]});if(status.isConnected)status.textContent='Thank you. Your request has been sent to ICORENIC.';else toast('Your plan request has been sent.');}catch(error){send.disabled=false;status.textContent='Your request was not sent. '+error.message;}};};
    if(route==='call-demo'){demoTurns=[];demoAgent='support';$('#suite-demo-agent').onchange=e=>{demoAgent=e.target.value;demoTurns=[];const a=demoAgents.find(x=>x.id===demoAgent);$('#suite-demo-company').textContent=a.company;$('#suite-demo-form [name=question]').value=a.question;$('#suite-demo-transcript').textContent='Your conversation will appear here.';$('#suite-demo-status').textContent='';};$('#suite-demo-form').onsubmit=e=>{e.preventDefault();const question=String(new FormData(e.currentTarget).get('question')).trim();if(!question)return;if(demoTurns.length>=5){$('#suite-demo-status').textContent='Demo limit reached. End the demo to review your result.';return;}const answer=demoReply(demoAgent,question);demoTurns.push({question,...answer});$('#suite-demo-transcript').textContent=demoTurns.map(t=>`You: ${t.question}\nDemo agent: ${t.reply}`).join('\n\n');$('#suite-demo-status').textContent=`${demoTurns.length} of 5 messages used${answer.fallback?' · fallback response':''}.`;e.currentTarget.querySelector('input').value='';};}
    document.addEventListener('click',async e=>{
      const anchor=e.target.closest('[data-doc-anchor]');if(anchor){e.preventDefault();document.getElementById(anchor.dataset.docAnchor)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});return;}
      const target=e.target.closest('[data-suite]');if(!target)return;const id=target.dataset.id;
      switch(target.dataset.suite){
        case 'refresh-billing': {
          target.disabled = true;
          try {
            const ok = await refreshBilling();
            render();
            updateCreditDisplay();
            toast(ok ? 'Billing refreshed.' : 'Billing is unavailable.');
          } finally {
            target.disabled = false;
          }
          break;
        }

        case 'export-billing': {
          const b = readBilling();

          if (!b.loaded) {
            toast('Billing data is unavailable.');
            break;
          }

          download(
            JSON.stringify({
              unit:'tokens',
              balance:b.balance,
              records:b.items
            },null,2),
            'icorenic-token-usage.json'
          );

          break;
        }

        case 'new-key':openKey();break;
        case 'copy-key':await copy($('#suite-once-key').textContent);break;
        case 'key-done':closeModal();break;
        case 'revoke-key':{const key=serverKeys.find(k=>k.id===id);if(!key)return;modal('Revoke this API key?',`“${esc(key.name)}” will no longer be able to authenticate with the API.`,button('Revoke API key','confirm-revoke',`data-id="${esc(id)}"`));break;}
        case 'confirm-revoke': {
          target.disabled = true;
          try {
            const result = await platformRequest(
              '/v1/api-keys/' + encodeURIComponent(id),
              {method:'DELETE'}
            );

            if (!result.success) {
              throw new Error('Key revocation failed.');
            }

            await refreshKeys();
            closeModal();
            render();
            toast('API key revoked.');
          } catch (error) {
            target.disabled = false;
            toast(error.message);
          }
          break;
        }
        case 'new-sheet':editSheet();break;
        case 'edit-sheet':editSheet(id);break;
        case 'delete-sheet':modal('Delete this product sheet?',cloud?'This removes it from your account.':'This removes the saved local draft.',button('Delete sheet','confirm-delete-sheet',`data-id="${esc(id)}"`));break;
        case 'reload-sheets':store.refresh(SHEETS);render();break;
        case 'import-sheets':{const old=data.sheets;target.disabled=true;const failed=await store.importLocal(SHEETS,old);persist({...data,sheets:failed.map(f=>f.record)});render();toast(failed.length?`${old.length-failed.length} moved. ${failed.length} could not be moved: ${failed[0].error.message}`:`${old.length} product sheet(s) moved to your account.`);break;}
        case 'confirm-delete-sheet':if(cloud){target.disabled=true;try{await store.remove(SHEETS,id);closeModal();render();toast('Product sheet deleted.');}catch(error){target.disabled=false;toast(error.status===403?'Only the workspace owner or an admin can delete product sheets.':error.message);}break;}if(persist({...data,sheets:data.sheets.filter(s=>s.id!==id)})){closeModal();render();}break;
        case 'export-usage':download(JSON.stringify({environment:'local-preview',records:data.usage},null,2),'icorenic-preview-usage.json');break;
        case 'copy-example':await copy(document.getElementById(target.dataset.target).textContent);break;
        case 'demo-example':$('#suite-demo-form [name=question]').value=demoAgents.find(a=>a.id===demoAgent).question;break;
        case 'demo-end':if(!demoTurns.length){$('#suite-demo-status').textContent='Send a question first to create a demo result.';return;}lastResult={name:demoAgents.find(a=>a.id===demoAgent).name,turns:[...demoTurns],outcome:demoTurns.at(-1).outcome};location.hash='demo-result';break;
      }
    },{signal});
  }
  const routes=[['voices','Voice library','library',''],['try-voice','Voice to voice','mic',''],['api-keys','API keys','code','ACCOUNT & USAGE'],['balance','Balance & top-up','chart',''],['usage','Usage','chart',''],['product-sheets','Product sheets','book','CALL CENTER TOOLS'],['documents','Document upload','upload',''],['knowledge-test','Knowledge test','search',''],['records/tickets','Tickets','book',''],['records/leads','Leads','agent',''],['buyers','Plan requests','book',''],['docs','Documentation','code','RESOURCES'],['quickstart','Quick start','spark',''],['sign-in','Sign in','shield','']];
  return {views,afterRender,routes,refreshKeys,getKeyError:()=>keyError,readApiKeys:()=>serverKeys.map(({id,name,mode,scopes,prefix,created,revoked})=>({id,name,mode,scopes:[...scopes],prefix,created,revoked}))};
}

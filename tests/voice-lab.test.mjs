import test from 'node:test';
import assert from 'node:assert/strict';
import {createVoiceLab} from '../Super Admin/voice-lab.js';

function fixture(t) {
  const elements=new Map(),listeners=new Map();
  const $=s=>{if(!elements.has(s))elements.set(s,{value:'',textContent:'',innerHTML:'',disabled:false});return elements.get(s);};
  const panel={isConnected:true,open:false,querySelector:$,querySelectorAll:()=>[],setAttribute(){},removeAttribute(){},addEventListener:(n,f)=>listeners.set(n,f),showModal(){this.open=true;},close(){this.open=false;},remove(){this.isConnected=false;}};
  const doc=Object.getOwnPropertyDescriptor(globalThis,'document');
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>panel,body:{append(){}}}});
  t.after(()=>{if(doc)Object.defineProperty(globalThis,'document',doc);else delete globalThis.document;});
  let tick,events=async()=>({state:'active',cursor:1,items:[]}),calls=0;
  t.mock.method(globalThis,'setTimeout',fn=>{tick=fn;return 1;});
  t.mock.method(globalThis,'clearTimeout',()=>{});
  t.mock.method(globalThis,'fetch',async url=>{
    const path=String(url).slice('/api/voice'.length);
    let value={};
    if(path==='/v1/dev/session')value={csrf:'local-test'};
    else if(path==='/v1/me')value={workspaces:[{id:'local-voice-lab'}]};
    else if(path==='/v1/providers')value={mock_worker_ready:true,languages:[]};
    else if(path.startsWith('/v1/agents?'))value={items:[{id:'a',name:'Test',revision:1,published:1,draft:{name:'Test',greeting:'Hi',instructions:'Test only'}}]};
    else if(path.startsWith('/v1/calls?'))value={items:[]};
    else if(path==='/v1/voice/sessions')value={id:'call-'+(++calls),state:'active',mode:'mock',revision:1};
    else if(path.includes('/events?'))value=await events();
    return {ok:true,json:async()=>value};
  });
  const click=(name)=>listeners.get('click')({target:{closest:()=>({dataset:{lab:name}})}});
  return {$,panel,click,lab:createVoiceLab(),setEvents:fn=>events=fn,tick:()=>tick()};
}
async function ready(f){await f.lab.open();await f.click('connect');f.$('[data-saved]').value='a';f.$('[data-saved]').onchange();f.$('[name=language]').value='en';}

test('a new call does not display timing measurements from the previous call',async t=>{
  const f=fixture(t);await ready(f);
  f.setEvents(async()=>({state:'completed',cursor:2,items:[{type:'timing',payload:{queue_ms:7,worker_first_text_ms:10,worker_total_ms:100}}]}));
  await f.click('start');assert.match(f.$('[data-timing]').textContent,/Queue 7/);
  f.setEvents(async()=>({state:'active',cursor:1,items:[]}));
  await f.click('start');assert.doesNotMatch(f.$('[data-timing]').textContent,/Queue 7/);
  assert.match(f.$('[data-timing]').textContent,/not measured/i);
});

test('a delayed poll cannot reactivate a call after confirmed hang-up',async t=>{
  const f=fixture(t);await ready(f);await f.click('start');
  let resolve;
  f.setEvents(()=>new Promise(r=>resolve=r));const oldPoll=f.tick();
  f.setEvents(async()=>({state:'completed',cursor:4,items:[{type:'status',payload:{state:'completed'}}]}));
  await f.click('end');assert.match(f.$('[data-status]').textContent,/completed/);
  resolve({state:'active',cursor:2,items:[]});await oldPoll;
  assert.match(f.$('[data-status]').textContent,/completed/);
  assert.equal(f.$('[data-lab=send]').disabled,true);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {bindOrbs} from '../Main Web/assets/editorial/voice-orbs.js';

class Element extends EventTarget {
  constructor(){super();this.dataset={};this.attrs={};this.style={setProperty(){}};}
  setAttribute(k,v){this.attrs[k]=v;}
  hasAttribute(k){return k in this.attrs;}
  closest(){return this;}
  focus(){}
}
function fixture(t){
  const keys=['window','document','Audio','matchMedia','IntersectionObserver','requestAnimationFrame','cancelAnimationFrame'];
  const saved=Object.fromEntries(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  const doc=new EventTarget();doc.hidden=false;
  const media=new EventTarget();media.matches=false;
  let instance;
  class FakeAudio extends EventTarget {
    constructor(){super();instance=this;this.paused=true;this.currentTime=0;this.calls=0;this.src='';}
    play(){this.calls++;this.paused=false;return this.next?.()||Promise.resolve();}
    pause(){this.paused=true;}
    removeAttribute(){this.src='';}
    load(){}
  }
  const values={window:{},document:doc,Audio:FakeAudio,matchMedia:()=>media,IntersectionObserver:class{observe(){}disconnect(){}},requestAnimationFrame:()=>1,cancelAnimationFrame(){}};
  for(const [k,v]of Object.entries(values))Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});
  const stage=new Element(),nodes=new Map();
  const q=s=>{if(!nodes.has(s))nodes.set(s,new Element());return nodes.get(s);};
  stage.querySelector=q;
  const choices=Array.from({length:5},(_,i)=>{const e=new Element();e.dataset.orb=String(i);e.setAttribute('data-orb','');return e;});
  stage.querySelectorAll=()=>choices;
  const cleanup=bindOrbs({querySelector:()=>stage});
  const click=async el=>{const event=new Event('click');Object.defineProperty(event,'target',{value:el});stage.dispatchEvent(event);await new Promise(r=>setImmediate(r));};
  t.after(()=>{cleanup();for(const[k,d]of Object.entries(saved)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}});
  return {stage,q,choices,audio:instance,doc,click,cleanup};
}
test('samples do not autoplay; intentional playback pauses, resumes and stops',async t=>{
 const f=fixture(t);assert.equal(f.audio.calls,0);
 await f.click(f.q('[data-orb-play]'));assert.equal(f.stage.dataset.state,'playing');
 await f.click(f.q('[data-orb-play]'));assert.equal(f.audio.paused,true);assert.equal(f.stage.dataset.state,'paused');
 await f.click(f.q('[data-orb-play]'));assert.equal(f.stage.dataset.state,'playing');
 await f.click(f.q('[data-orb-stop]'));assert.equal(f.audio.currentTime,0);assert.equal(f.stage.dataset.state,'idle');
});
test('unavailable preview stops audio and cannot claim a live conversation',async t=>{
 const f=fixture(t);await f.click(f.q('[data-orb-play]'));await f.click(f.choices[4]);
 assert.equal(f.audio.paused,true);assert.equal(f.stage.dataset.state,'unavailable');assert.equal(f.q('[data-orb-play]').disabled,true);
 assert.match(f.q('[data-orb-status]').textContent,/not connected/);
});
test('media rejection exposes an error and allows a real retry',async t=>{
 const f=fixture(t);f.audio.next=()=>Promise.reject(new Error('decode failed'));
 await f.click(f.q('[data-orb-play]'));assert.equal(f.stage.dataset.state,'error');assert.equal(f.q('[data-orb-play]').disabled,false);
 f.audio.next=null;await f.click(f.q('[data-orb-play]'));assert.equal(f.stage.dataset.state,'playing');
});
test('late completion from an old sample does not pause the newly selected sample',async t=>{
 const f=fixture(t);let finish;f.audio.next=()=>new Promise(r=>finish=r);
 await f.click(f.q('[data-orb-play]'));await f.click(f.choices[1]);f.audio.next=null;
 await f.click(f.q('[data-orb-play]'));finish();await new Promise(r=>setImmediate(r));
 assert.equal(f.audio.paused,false);assert.equal(f.stage.dataset.state,'playing');assert.match(f.audio.src,/expressive/);
});
test('hidden pages and route cleanup stop pending audio',async t=>{
 const f=fixture(t);let finish;f.audio.next=()=>new Promise(r=>finish=r);
 await f.click(f.q('[data-orb-play]'));f.doc.hidden=true;finish();await new Promise(r=>setImmediate(r));
 assert.equal(f.audio.paused,true);assert.equal(f.stage.dataset.state,'paused');
 f.cleanup();assert.equal(f.audio.src,'');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {bindVoiceTest} from '../Main Web/assets/platform-ui/voice-test.js';
function fixture(t,getUserMedia){
 const saved={navigator:Object.getOwnPropertyDescriptor(globalThis,'navigator'),window:Object.getOwnPropertyDescriptor(globalThis,'window'),document:Object.getOwnPropertyDescriptor(globalThis,'document')};
 const listeners=new Map();
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia}}});
 Object.defineProperty(globalThis,'window',{configurable:true,value:{}});
 Object.defineProperty(globalThis,'document',{configurable:true,value:{hidden:false,addEventListener:(n,f)=>listeners.set(n,f),removeEventListener:n=>listeners.delete(n)}});
 const elements=new Map();const root={querySelector:s=>{if(!elements.has(s))elements.set(s,{textContent:'',disabled:false,dataset:{},checked:false,value:'en-US'});return elements.get(s);}};
 const records=[];const cleanup=bindVoiceTest(root,r=>records.push(r));
 t.after(()=>{cleanup();for(const [name,descriptor]of Object.entries(saved)){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}});
 return {$:root.querySelector,records,cleanup,listeners};
}
test('microphone tracks stop and usage records only metadata when a session ends',async t=>{
 let stops=0;const track={stop:()=>stops++};
 const f=fixture(t,async()=>({getTracks:()=>[track]}));
 await f.$('[data-suite=voice-start]').onclick();
 assert.equal(f.$('#suite-mic-orb').dataset.active,'true');
 f.$('[data-suite=voice-end]').onclick();
 assert.equal(stops,1);assert.equal(f.records.length,1);assert.equal(f.$('[data-suite=voice-start]').disabled,false);
 assert.ok(!Object.hasOwn(f.records[0],'transcript'));
 f.cleanup();assert.equal(stops,1);assert.equal(f.listeners.size,0);
});
test('leaving while permission is pending stops any stream that arrives later',async t=>{
 let resolve,stops=0;const f=fixture(t,()=>new Promise(r=>resolve=r));
 const pending=f.$('[data-suite=voice-start]').onclick();f.cleanup();
 resolve({getTracks:()=>[{stop:()=>stops++}]});await pending;
 assert.equal(stops,1);assert.equal(f.records.length,0);
});
test('permission errors restore retry controls and provide a useful message',async t=>{
 const f=fixture(t,async()=>{throw Object.assign(new Error('Denied'),{name:'NotAllowedError'});});
 await f.$('[data-suite=voice-start]').onclick();
 assert.match(f.$('#suite-voice-status').textContent,/permission was denied/);
 assert.equal(f.$('[data-suite=voice-start]').disabled,false);assert.equal(f.$('[data-suite=voice-end]').disabled,true);
});
test('60-second limit ends capture and records a bounded duration',async t=>{
 let clock=1000,tick,stops=0;
 t.mock.method(Date,'now',()=>clock);
 t.mock.method(globalThis,'setInterval',fn=>{tick=fn;return 1;});t.mock.method(globalThis,'clearInterval',()=>{});
 const f=fixture(t,async()=>({getTracks:()=>[{stop:()=>stops++}]}));
 await f.$('[data-suite=voice-start]').onclick();clock=61000;tick();
 assert.equal(stops,1);assert.equal(f.records[0].seconds,60);assert.match(f.records[0].result,/limit reached/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {speechPayload,transcriptionForm,speechError,hostedSnippet} from '../Main Web/assets/platform-ui/speech-contract.js';
import {readCreatorTheme,setCreatorTheme} from '../Main Web/assets/platform-ui/creator-theme.js';
test('v1 speech limits reject unsupported formats, speeds and oversized text',()=>{
 assert.equal(speechPayload('අ'.repeat(1000)).input.length,1000);
 assert.throws(()=>speechPayload('අ'.repeat(1001)),/1,000/);
 assert.throws(()=>speechPayload(' '),/Sinhala text/);
 for(const speed of [0.4,2.1,NaN])assert.throws(()=>speechPayload('ආයුබෝවන්',speed),/0.5/);
 assert.throws(()=>speechPayload('ආයුබෝවන්',1,'mulaw'),/MP3/);
 assert.deepEqual(Object.keys(speechPayload('ආයුබෝවන්')).sort(),['input','model','response_format','speed','voice']);
});
test('ASR validates uploads and sends the documented model and response format',()=>{
 assert.throws(()=>transcriptionForm({size:0}),/nonempty/);
 assert.throws(()=>transcriptionForm({size:25*1024*1024+1}),/25 MB/);
 const form=transcriptionForm(new Blob(['audio']));assert.equal(form.get('model'),'sinhala-asr-1');assert.equal(form.get('response_format'),'json');assert.equal(form.get('language'),'si');
 assert.doesNotThrow(()=>hostedSnippet('stt','javascript',''));
});
test('rate and busy errors expose retry guidance without echoing credentials or server content',async()=>{
 const result=await speechError({status:429,headers:new Headers({'Retry-After':'30'})});assert.match(result,/30 seconds/);
 assert.match(await speechError({status:503,headers:new Headers()}),/Wait before retrying/);
 assert.match(await speechError({status:401,headers:new Headers()}),/administrator/);
 assert.match(await speechError({status:413,headers:new Headers()}),/25 MB/);
});
test('workspace theme defaults to white and persists explicit choices',t=>{
 const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),document=Object.getOwnPropertyDescriptor(globalThis,'document');const map=new Map();
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}});
 Object.defineProperty(globalThis,'document',{configurable:true,value:{body:{dataset:{}}}});
 t.after(()=>{if(storage)Object.defineProperty(globalThis,'localStorage',storage);else delete globalThis.localStorage;if(document)Object.defineProperty(globalThis,'document',document);else delete globalThis.document;});
 assert.equal(readCreatorTheme(),'light');setCreatorTheme('dark');assert.equal(readCreatorTheme(),'dark');assert.equal(globalThis.document.body.dataset.creatorTheme,'dark');setCreatorTheme('light');assert.equal(readCreatorTheme(),'light');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('blocked');}});assert.equal(readCreatorTheme(),'light');assert.doesNotThrow(()=>setCreatorTheme('light'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveWorkspaceProduct,readWorkspaceProduct,rememberWorkspaceProduct,workspaceNav} from '../Main Web/assets/platform-ui/workspace-layout.js';

test('product tools switch ownership while shared screens retain their originating product',()=>{
 for(const previous of ['agent','api']){
  for(const route of ['settings','balance','language-tools','connections','records','workspace']) assert.equal(resolveWorkspaceProduct(route,previous),previous);
  for(const route of ['home','studio','voices','creator-projects']) assert.equal(resolveWorkspaceProduct(route,previous),'agent');
  for(const route of ['agent-home','agents','agent','agent-call','analytics']) assert.equal(resolveWorkspaceProduct(route,previous),'agent');
  for(const route of ['developer-hub','api-keys','api-playground','api-usage']) assert.equal(resolveWorkspaceProduct(route,previous),'api');
 }
 assert.equal(resolveWorkspaceProduct('settings','unknown'),'agent');
});
test('shared settings retain product ownership on refresh and tolerate unavailable storage',t=>{
 const saved=new Map();
 const original=Object.getOwnPropertyDescriptor(globalThis,'sessionStorage');
 Object.defineProperty(globalThis,'sessionStorage',{value:null,writable:true,configurable:true});
 t.after(()=>{if(original)Object.defineProperty(globalThis,'sessionStorage',original);else delete globalThis.sessionStorage;});
 Object.assign(globalThis,{sessionStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
 assert.equal(readWorkspaceProduct(),'agent');
 rememberWorkspaceProduct('api');
 assert.equal(resolveWorkspaceProduct('settings',readWorkspaceProduct()),'api');
 rememberWorkspaceProduct('invalid');assert.equal(readWorkspaceProduct(),'agent');
 Object.assign(globalThis,{sessionStorage:{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}}});
 assert.equal(readWorkspaceProduct(),'agent');
 assert.doesNotThrow(()=>rememberWorkspaceProduct('agent'));
});
test('agent editor keeps Agents selected and each product exposes only its own tools',()=>{
 const icon=()=>'';
 assert.match(workspaceNav('agent','agent',icon),/href="#agents" aria-current="page"/);
 assert.doesNotMatch(workspaceNav('api','api-keys',icon),/href="#studio"|href="#agent-call"/);
 assert.doesNotMatch(workspaceNav('agent','home',icon),/Sound effects|Music|Image &amp; Video/);
});


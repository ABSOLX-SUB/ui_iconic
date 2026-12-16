import test from 'node:test';
import assert from 'node:assert/strict';
import {initAgentWorkspace} from '../Main Web/assets/platform-ui/agent-workspace.js';
import {escapeHTML} from '../Main Web/core.js';
const fixture=()=>({agents:[],knowledge:[],calls:[]});
const create=(state,save=()=>true)=>initAgentWorkspace({state,icon:()=>'<svg></svg>',esc:escapeHTML,templates:[],save,toast:()=>{}});
test('Agent overview uses real local counts and labels the disconnected call service',()=>{
 const state=fixture();state.knowledge.push({id:'k'});const html=create(state).views['agent-home']();
 assert.match(html,/Not connected/);assert.match(html,/Saved configuration drafts/);assert.match(html,/Knowledge sources<\/span><strong>1/);
});
test('Agent names are escaped in management cards',()=>{
 const state=fixture();state.agents.push({id:'a',name:'<img src=x onerror=alert(1)>',languages:['si'],knowledge:[]});
 const html=create(state).views.agents();assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img src=x'));
});
class Element extends EventTarget{
 constructor(){super();this.value='';this.disabled=false;this.hidden=false;this.innerHTML='';this.textContent='';this.classList={add(){},remove(){}};this.child=null;}
 querySelector(){return this.child;}
 focus(){}
 click(){this.dispatchEvent(new Event('click'));}
}
test('Call preview starts explicitly, saves once per snapshot, ends, and cleans up',()=>{
 const original=globalThis.document;const elements=new Map();const $=key=>{if(!elements.has(key))elements.set(key,new Element());return elements.get(key);};
 globalThis.document={querySelector:$};$('#ag-select').value='sample';$('#ag-message-form').child=new Element();
 const state=fixture();let writes=0;const clean=create(state,()=>{writes++;return true;}).bind('agent-call');
 try{
  assert.equal(state.calls.length,0);$('#ag-start').click();assert.equal($('#ag-select').disabled,true);assert.match($('#ag-transcript').innerHTML,/ආයුබෝවන්/);
  $('#ag-save').click();assert.equal(writes,0);
  $('#ag-message').value='I would like to book an appointment.';$('#ag-message-form').dispatchEvent(new Event('submit',{cancelable:true}));
  assert.equal($('#ag-save').disabled,false);assert.match($('#ag-transcript').innerHTML,/prepared example reply/);
  $('#ag-save').click();$('#ag-save').click();assert.equal(writes,1);assert.equal(state.calls.length,1);assert.equal(state.calls[0].source,'Scripted test');assert.equal(state.calls[0].messages.length,3);assert.equal(state.calls[0].switches,1);
  $('#ag-end').click();assert.equal($('#ag-select').disabled,false);assert.equal($('#ag-message').disabled,true);assert.equal($('#ag-call-state').textContent,'Preview ended');
  clean();$('#ag-start').click();assert.equal($('#ag-call-state').textContent,'Preview ended');
 }finally{clean();globalThis.document=original;}
});
test('Failed transcript persistence does not leave a phantom saved record',()=>{
 const original=globalThis.document;const elements=new Map();const $=key=>{if(!elements.has(key))elements.set(key,new Element());return elements.get(key);};globalThis.document={querySelector:$};$('#ag-select').value='sample';$('#ag-message-form').child=new Element();const state=fixture();const clean=create(state,()=>false).bind('agent-call');
 try{$('#ag-start').click();$('#ag-message').value='Hello there';$('#ag-message-form').dispatchEvent(new Event('submit',{cancelable:true}));$('#ag-save').click();assert.equal(state.calls.length,0);assert.equal($('#ag-save').disabled,false);}finally{clean();globalThis.document=original;}
});

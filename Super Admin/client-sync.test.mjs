import test from 'node:test';
import assert from 'node:assert/strict';
import {createClientSync} from './client-sync.js';

const blank=()=>({name:'Your organization',short_name:'Your organization',monogram:'YO',departments:[],services:[],brand_color:'#222222'});
function backend(){
  const saved=new Map(),writes=[],notices=[];let offline=false;
  const sync=createClientSync({
    connect:async()=>{if(offline)throw Error('offline');},
    request:async(path,method='GET',body)=>{const id=path.split('/').pop();if(method==='PUT'){writes.push(id);saved.set(id,structuredClone(body));}return structuredClone(saved.get(id)||blank());},
    notice:text=>notices.push(text),
  });
  return {sync,saved,writes,notices,setOffline:value=>{offline=value;}};
}
const company=(name='Test Company',departments=['Service'])=>({orgs:[{id:'org-1',name,initials:'TC'}],departments:departments.map((n,i)=>({id:'d'+i,orgId:'org-1',name:n}))});
const none={orgs:[],departments:[]};

test('a new client reaches the shared backend with its departments',async()=>{
  const b=backend();await b.sync.saved(none,company(),'org-1');
  assert.equal(b.saved.get('org-1').name,'Test Company');
  assert.deepEqual(b.saved.get('org-1').departments,[{id:'d0',name:'Service',description:''}]);
});
test('unrelated saves do not write again',async()=>{
  const b=backend(),data=company();await b.sync.saved(none,data,'org-1');await b.sync.saved(data,data,'org-1');
  assert.equal(b.writes.length,1);
});
test('renames and added departments keep branding set on the server',async()=>{
  const b=backend(),first=company();await b.sync.saved(none,first,'org-1');
  b.saved.set('org-1',{...b.saved.get('org-1'),brand_color:'#123456'});
  await b.sync.saved(first,company('New Name',['Support','Sales']),'org-1');
  const value=b.saved.get('org-1');
  assert.equal(value.name,'New Name');assert.equal(value.brand_color,'#123456');
  assert.deepEqual(value.departments.map(d=>d.name),['Support','Sales']);
});
test('a client saved while the backend is off is sent with the next save',async()=>{
  const b=backend(),data=company();b.setOffline(true);await b.sync.saved(none,data,'org-1');
  assert.equal(b.writes.length,0);assert.match(b.notices[0],/Client Dashboard was not updated/);
  b.setOffline(false);await b.sync.saved(data,data,'org-1');
  assert.equal(b.saved.get('org-1').name,'Test Company');
});
test('example companies are never sent',async()=>{
  const b=backend(),data=company();data.orgs[0].example=true;await b.sync.saved(none,data,'org-1');
  assert.equal(b.writes.length,0);
});

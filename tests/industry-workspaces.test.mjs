import test from 'node:test';
import assert from 'node:assert/strict';
import {seedData,SECTORS} from '../Super Admin/data.js';
import {addOrganization,createNsbmProfile} from '../Super Admin/model.js';
import {createNaturalsProfile} from '../Super Admin/salon.js';
import {createJetwingProfile} from '../Super Admin/hospitality.js';
import {INDUSTRY_SERVICES,enabledIndustries,recommendedIndustry,configureIndustries,industryState,saveIndustrySettings,saveIndustryItem,saveIndustryRequest,industryCheck,industryStats,renderIndustryDesk,selectionFromForm} from '../Super Admin/industry-workspaces.js';
import {clientWorkspace,button,empty} from '../Super Admin/views.js';
const fresh=()=>{const d=seedData();d.orgs=[];for(const k of ['departments','agents','calls','inquiries','knowledge','codes','audit'])d[k]=[];return d;};
const org=(d,id='one',sector='Vehicle dealerships')=>addOrganization(d,{name:'Client '+id,sector,limit:1000,owner:'Owner',contact:'owner@example.com'},id);
const fields=defs=>Object.fromEntries(defs.map(f=>[f.key,f.type.startsWith('select:')?f.type.slice(7).split('|')[0]:f.type==='number'?100:f.type==='integer'?1:/Ref$/.test(f.key)?'REF-001':'Client value']));
const itemFor=m=>({name:'Approved entry',source:'CLIENT-SOURCE-1',guidance:'Reviewed guidance',owner:'Owner',approvedBy:'Reviewer',effectiveFrom:'2026-01-01',reviewBy:'2027-01-01',status:'Approved',...fields(m.fields)});
const requestFor=m=>({reference:'REQ-123',kind:m.requests[0],language:'Sinhala',status:'New',...fields(m.requestFields)});

test('all ten industry services onboard with isolated drafts, connection plans and no fabricated activity',()=>{
 assert.equal(INDUSTRY_SERVICES.length,10);const d=fresh();
 for(const m of INDUSTRY_SERVICES){assert.ok(SECTORS[m.sector]);const o=org(d,m.id,m.sector);configureIndustries(d,o.id,[m.id],m.id);assert.deepEqual(enabledIndustries(o),[m.id]);assert.equal(o.dataConnections.length,3);assert.ok(o.dataConnections.every(c=>c.orgId===o.id&&c.status.includes('disconnected')));assert.equal(d.agents.filter(a=>a.orgId===o.id).length,1);assert.equal(d.agents.find(a=>a.orgId===o.id).status,'Draft');assert.equal(industryStats(o,m.id).total,0);assert.equal(o.workspace.activation,'Blocked');}
 assert.equal(d.calls.length,0);assert.equal(d.inquiries.length,0);assert.equal(d.codes.length,0);
});
test('service recommendations preserve banking/government and support specific business types',()=>{
 for(const m of INDUSTRY_SERVICES)assert.equal(recommendedIndustry(m.sector),m.id,m.sector);
 for(const sector of ['Banking','Insurance','Government','Leasing & vehicle finance'])assert.equal(recommendedIndustry(sector),'');
 assert.equal(recommendedIndustry('Air-conditioning services'),'repair');assert.equal(recommendedIndustry('Bakeries'),'restaurant');
 const v=new FormData();v.set('industryPrimary','auto');v.append('industryExtra','restaurant');assert.deepEqual(selectionFromForm(v,'Hotels'),{ids:['hotel','restaurant'],primary:'hotel'});
});
test('combined modules retain records and customized drafts when disabled and restored',()=>{
 const d=fresh(),o=org(d);configureIndustries(d,o.id,['vehicle','repair'],'vehicle');const a=d.agents.find(a=>a.industryModule==='vehicle');a.instructions='Client customization';
 saveIndustryItem(d,o.id,'vehicle','entry',itemFor(INDUSTRY_SERVICES.find(m=>m.id==='vehicle')));
 const count=d.agents.length;configureIndustries(d,o.id,['repair'],'repair');assert.equal(a.status,'Paused');assert.throws(()=>industryState(d,o.id,'vehicle'),/not enabled/);
 configureIndustries(d,o.id,['vehicle','repair'],'vehicle');assert.equal(a.status,'Draft');assert.equal(a.instructions,'Client customization');assert.equal(d.agents.length,count);assert.equal(o.industryServices.modules.vehicle.catalogue.length,1);
 assert.throws(()=>configureIndustries(d,o.id,['unknown'],'unknown'));assert.throws(()=>configureIndustries(d,o.id,['vehicle'],'repair'));
});
test('existing education, salon and hotel clients keep their catalogues and legacy routes',()=>{
 const d=fresh();for(const [make,id,key] of [[createNsbmProfile,'education','education'],[createNaturalsProfile,'salon','salon'],[createJetwingProfile,'hotel','hospitality']]){const o=make(d),before=structuredClone(o[key]);assert.deepEqual(enabledIndustries(o),[id]);configureIndustries(d,o.id,[id,'restaurant'],id);assert.deepEqual(o[key],before);const html=clientWorkspace({data:d,scope:{},query:'',filter:'',profileTab:'dashboard'},o.id);assert.match(html,/Customize services/);assert.match(html,/Restaurant orders/);}
});
test('seven new catalogues and queues validate type-specific data and avoid false transaction success',()=>{
 for(const m of INDUSTRY_SERVICES.filter(m=>!['education','salon','hotel'].includes(m.id))){const d=fresh(),o=org(d,'one',m.sector);configureIndustries(d,o.id,[m.id],m.id);const row=saveIndustryItem(d,o.id,m.id,'item',itemFor(m));assert.equal(row.orgId,o.id);const req=saveIndustryRequest(d,o.id,m.id,'request',{...requestFor(m),itemId:'item'});assert.equal(req.systemConfirmed,false);assert.equal(industryStats(o,m.id).open,1);assert.throws(()=>saveIndustryRequest(d,o.id,m.id,'duplicate',requestFor(m)),/already/);assert.throws(()=>saveIndustryRequest(d,o.id,m.id,'bad',{...requestFor(m),status:'Confirmed'}),/valid/);assert.throws(()=>saveIndustryRequest(d,o.id,m.id,'bad',{...requestFor(m),itemId:'foreign-item'}),/workspace/);assert.throws(()=>saveIndustryRequest(d,o.id,m.id,'bad',{...requestFor(m),preferredDate:'2026-02-30'}),/valid/);assert.throws(()=>saveIndustryItem(d,o.id,m.id,'bad',{...itemFor(m),approvedBy:''}),/Approval/);assert.equal(industryCheck(d,o.id,m.id,'Booking / order action').status,'System not connected');assert.equal(industryCheck(d,o.id,m.id,'Public information','item','2026-12-09').status,'Reviewed guidance');assert.equal(industryCheck(d,o.id,m.id,'Public information','item','2027-02-01').status,'Review required');}
});
test('tenant and module boundaries, reminders, private data and staff resolution remain explicit',()=>{
 const d=fresh(),a=org(d,'a'),b=org(d,'b');configureIndustries(d,a.id,['vehicle','repair'],'vehicle');configureIndustries(d,b.id,['vehicle'],'vehicle');const m=INDUSTRY_SERVICES.find(m=>m.id==='vehicle');saveIndustryItem(d,a.id,m.id,'a-item',itemFor(m));assert.throws(()=>industryCheck(d,b.id,m.id,'Public information','a-item'),/client catalogue/);
 assert.throws(()=>saveIndustryRequest(d,b.id,m.id,'r',{...requestFor(m),itemId:'a-item'}),/workspace/);
 assert.throws(()=>saveIndustryRequest(d,a.id,m.id,'r',{...requestFor(m),reference:'0771234567'}),/opaque/);
 assert.throws(()=>saveIndustryRequest(d,a.id,m.id,'r',{...requestFor(m),status:'Resolved by staff',owner:'Staff'}),/resolved/);
 const r=saveIndustryRequest(d,a.id,m.id,'r',{...requestFor(m),status:'Resolved by staff',owner:'Staff',resolution:'Client team handled the request'});assert.equal(r.systemConfirmed,false);assert.equal(industryStats(a,m.id).resolved,1);
 assert.equal(industryCheck(d,a.id,m.id,'Private record').status,'Verification required');assert.equal(industryCheck(d,a.id,m.id,'Reminder').status,'Not sent');
 assert.throws(()=>saveIndustrySettings(d,a.id,m.id,{goal:'Goal',handoff:'Staff',hours:'08–17',followupMinutes:-1,latencyMs:1500}),/target/);
});
test('new industry views render distinct fields and safely escape client-owned content',()=>{
 const d=fresh(),o=org(d);configureIndustries(d,o.id,['vehicle','restaurant'],'vehicle');saveIndustryItem(d,o.id,'vehicle','x',{...itemFor(INDUSTRY_SERVICES.find(m=>m.id==='vehicle')),name:'<img src=x onerror=alert(1)>'});
 const html=renderIndustryDesk({data:d,query:'',filter:''},o,'vehicle',{button,empty});assert.ok(!html.includes('<img src=x'));assert.match(html,/&lt;img/);assert.match(html,/Vehicle &amp; service catalogue/);assert.match(html,/System not connected|Client system not connected/);
 for(const m of INDUSTRY_SERVICES){configureIndustries(d,o.id,[m.id],m.id);const page=clientWorkspace({data:d,scope:{},query:'',filter:'',profileTab:m.route},o.id);assert.ok(!page.includes('Page not found'));assert.match(page,/Client configuration workspace/);}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData,STORAGE_KEY,addOrganization} from './model.js';
import {organizations,onboarding,overview,shell} from './views.js';

test('old demo storage is removed and new workspace starts empty',()=>{
 const values=new Map([['icorenic.super-admin.demo.v1','{"orgs":[{"name":"Asiri"}]}']]);
 const storage={getItem:k=>values.get(k)||null,removeItem:k=>values.delete(k)};
 const data=loadData(storage);
 assert.equal(values.has('icorenic.super-admin.demo.v1'),false);
 for(const key of ['orgs','departments','agents','calls','inquiries','knowledge','codes','audit'])assert.deepEqual(data[key],[]);
 const ctx={data,query:'',filter:'',scope:{},client:null};
 for(const html of [organizations(ctx),onboarding(ctx)]){
  assert.doesNotMatch(html,/Asiri workspace|Naturals workspace|Jetwing workspace|NSBM workspace|GIC onboarding|Capital Leasing example/);
  assert.match(html,/Onboard client/);
 }
 const homeCtx={...ctx,days:7,dark:false,sampleMode:false,page:'overview'};
 const home=shell(homeCtx,overview(homeCtx));
 assert.doesNotMatch(home,/Explore sample|Demo workspace|Demo data|sample call records|Fictional data/);
 assert.match(home,/Services await connection/);
 addOrganization(data,{name:'New actual client',sector:'Banking',limit:10000},'new-client');
 values.set(STORAGE_KEY,JSON.stringify(data));
 assert.equal(loadData(storage).orgs[0].name,'New actual client');
});
